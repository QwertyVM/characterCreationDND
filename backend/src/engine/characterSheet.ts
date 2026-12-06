import crypto from 'crypto';
import { compendium } from '../compendium/repository';
import {
  AbilityKey,
  AbilityScores,
  SkillId,
} from '../types/compendium';
import {
  BackgroundChoicesInput,
  CharacterInventory,
  CharacterLevelRow,
  CharacterRow,
  CharacterSummary,
  CombatState,
  ComputedAttack,
  ComputedCharacterSheet,
  ComputedSpellcastingClass,
  CreateCharacterInput,
  InventoryItem,
  LevelChoicesInput,
  SpeciesChoicesInput,
} from '../types/character';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  getAbilityModifier,
  validateBackgroundBonuses,
  validateBaseAbilities,
} from './abilities';
import { getNextLevelXp, getProficiencyBonus } from './dice';
import { computeSpellSlots, getMaxSpellLevelForClass } from './multiclass';

export function buildInitialInventory(input: CreateCharacterInput): CharacterInventory {
  const cls = compendium.getClass(input.classId)!;
  const bg = compendium.getBackground(input.backgroundId)!;

  let goldGp = 0;
  const items: InventoryItem[] = [];

  const eqCode = input.level1Choices.equipmentChoice || 'A';
  const classEq = cls.startingEquipment.find(e => e.code === eqCode) || cls.startingEquipment[0];
  goldGp += classEq.goldGp;

  let armorEquipped = false;
  let shieldEquipped = false;

  for (const wid of classEq.weaponIds || []) {
    const w = compendium.getWeapon(wid);
    if (w) {
      items.push({
        id: crypto.randomUUID(),
        name: w.name,
        kind: 'weapon',
        refId: w.id,
        quantity: 1,
        equipped: true,
      });
    }
  }
  for (const aid of classEq.armorIds || []) {
    const a = compendium.getArmor(aid);
    if (a) {
      const isShield = a.category === 'Escudo';
      items.push({
        id: crypto.randomUUID(),
        name: a.name,
        kind: isShield ? 'shield' : 'armor',
        refId: a.id,
        quantity: 1,
        equipped: isShield ? !shieldEquipped : !armorEquipped,
      });
      if (isShield) shieldEquipped = true;
      else armorEquipped = true;
    }
  }

  // Remaining generic class gear items (avoid duplicating weapon/armor names)
  const knownEquipNames = new Set(items.map(i => i.name.toLowerCase()));
  for (const label of classEq.items) {
    if (!knownEquipNames.has(label.toLowerCase())) {
      items.push({
        id: crypto.randomUUID(),
        name: label,
        kind: 'gear',
        quantity: 1,
        equipped: false,
      });
    }
  }

  // Background equipment
  if (input.backgroundChoices.equipmentChoice === 'B') {
    goldGp += bg.goldOptionB;
  } else {
    goldGp += bg.equipmentOptionA.goldGp;
    for (const label of bg.equipmentOptionA.items) {
      items.push({
        id: crypto.randomUUID(),
        name: label,
        kind: 'gear',
        quantity: 1,
        equipped: false,
      });
    }
  }

  return { goldGp, silverSp: 0, copperCp: 0, items };
}

export function createDefaultCombatState(): CombatState {
  return {
    currentHp: null,
    tempHp: 0,
    hitDiceUsed: {},
    spellSlotsUsed: {},
    pactSlotsUsed: 0,
    heroicInspiration: false,
    notes: '',
  };
}

export function validateLevel1Input(input: CreateCharacterInput): string[] {
  const errors: string[] = [];

  if (!input.name || !input.name.trim()) {
    errors.push('El personaje debe tener un nombre.');
  }

  const cls = compendium.getClass(input.classId);
  if (!cls) errors.push(`Clase no encontrada: ${input.classId}`);

  const bg = compendium.getBackground(input.backgroundId);
  if (!bg) errors.push(`Trasfondo no encontrado: ${input.backgroundId}`);

  const species = compendium.getSpecies(input.speciesId);
  if (!species) errors.push(`Especie no encontrada: ${input.speciesId}`);

  if (!cls || !bg || !species) return errors;

  // Validate abilities & background bonuses
  errors.push(...validateBaseAbilities(input.abilityMethod, input.baseAbilities));
  errors.push(
    ...validateBackgroundBonuses(bg, input.baseAbilities, input.backgroundChoices?.abilityBonuses || {})
  );

  // Validate species choices
  if (!input.speciesChoices?.size || !species.sizeOptions.includes(input.speciesChoices.size)) {
    errors.push(`Tamaño inválido para ${species.name}. Opciones válidas: ${species.sizeOptions.join(', ')}.`);
  }
  const lineageChoice = species.choices?.find(c => c.id === 'lineage');
  if (lineageChoice) {
    const validIds = new Set((lineageChoice.options || []).map(o => o.id));
    if (!input.speciesChoices.lineage || !validIds.has(input.speciesChoices.lineage)) {
      errors.push(`Debes elegir ${lineageChoice.label} para la especie ${species.name}.`);
    }
  }
  if (species.id === 'humano') {
    if (!input.speciesChoices.extraSkill) {
      errors.push('Humano (Habilidoso) debe elegir 1 habilidad adicional.');
    }
    if (!input.speciesChoices.extraOriginFeatId) {
      errors.push('Humano (Versátil) debe elegir 1 dote de origen adicional.');
    } else {
      const f = compendium.getFeat(input.speciesChoices.extraOriginFeatId);
      if (!f || f.category !== 'origin') {
        errors.push('La dote adicional de Humano (Versátil) debe ser una Dote de origen.');
      } else if (!f.repeatable && f.id === bg.originFeatId) {
        errors.push(`No puedes repetir la dote de origen ${f.name} que ya otorga tu trasfondo.`);
      }
    }
  }
  if (species.id === 'elfo') {
    const valid = ['perception', 'insight', 'survival'];
    if (!input.speciesChoices.extraSkill || !valid.includes(input.speciesChoices.extraSkill)) {
      errors.push('Elfo (Sentidos agudos) debe elegir Percepción, Perspicacia o Supervivencia.');
    }
  }

  // Validate class skills
  const chosenSkills = input.level1Choices?.skills || [];
  const uniqueSkills = new Set(chosenSkills);
  if (uniqueSkills.size !== cls.skillChoices.count) {
    errors.push(`${cls.name} debe elegir exactamente ${cls.skillChoices.count} habilidades distintas.`);
  }
  for (const sk of chosenSkills) {
    if (!cls.skillChoices.options.includes(sk)) {
      errors.push(`La habilidad '${sk}' no está disponible en la lista de ${cls.name}.`);
    }
  }

  // Validate languages (Común + at least 2 others)
  const langs = input.languages || [];
  if (!langs.includes('Común')) {
    errors.push('Todo personaje debe conocer el idioma Común.');
  }
  if (new Set(langs).size < 3) {
    errors.push('Debes elegir Común y al menos otros 2 idiomas estándar.');
  }

  // Validate level 1 class-specific choices
  const lvl1Masteries = cls.weaponMasteriesByLevel?.[0] || 0;
  if (lvl1Masteries > 0) {
    const wm = input.level1Choices?.weaponMasteries || [];
    if (new Set(wm).size !== lvl1Masteries) {
      errors.push(`${cls.name} debe elegir ${lvl1Masteries} armas para Maestría con armas en nivel 1.`);
    }
  }

  const lvl1Features = cls.features.filter(f => f.level === 1);
  for (const feat of lvl1Features) {
    for (const ch of feat.choices || []) {
      if (ch.type === 'fighting_style') {
        const fsId = input.level1Choices?.fightingStyleId;
        const fsFeat = fsId ? compendium.getFeat(fsId) : null;
        if (!fsFeat || fsFeat.category !== 'fighting_style') {
          errors.push(`${cls.name} debe elegir una dote de Estilo de combate en nivel 1.`);
        }
      } else if (ch.type === 'class_order') {
        const ord = input.level1Choices?.classOrder;
        if (!ord || !(ch.options || []).some(o => o.id === ord)) {
          errors.push(`${cls.name} debe elegir ${ch.label} en nivel 1.`);
        }
      } else if (ch.type === 'eldritch_invocation') {
        const invs = input.level1Choices?.eldritchInvocations || [];
        if (new Set(invs).size !== ch.count) {
          errors.push(`${cls.name} debe elegir ${ch.count} invocación sobrenatural en nivel 1.`);
        }
      } else if (ch.type === 'expertise') {
        const exp = input.level1Choices?.expertise || [];
        if (new Set(exp).size !== ch.count) {
          errors.push(`${cls.name} debe elegir ${ch.count} habilidades para Pericia en nivel 1.`);
        }
      }
    }
  }

  // Validate level 1 spells/cantrips if caster
  if (cls.spellcasting) {
    const reqCantrips = cls.spellcasting.cantripsByLevel?.[0] || 0;
    const bonusCantrip =
      (cls.id === 'clerigo' && input.level1Choices?.classOrder === 'taumaturgo') ||
      (cls.id === 'druida' && input.level1Choices?.classOrder === 'mago_druida')
        ? 1
        : 0;
    const totalCantrips = reqCantrips + bonusCantrip;
    if (totalCantrips > 0) {
      const chosen = input.level1Choices?.cantripsAdded || [];
      if (new Set(chosen).size !== totalCantrips) {
        errors.push(`${cls.name} debe elegir ${totalCantrips} trucos en nivel 1.`);
      }
    }

    const reqPrepared = cls.spellcasting.preparedSpellsByLevel?.[0] || 0;
    if (reqPrepared > 0) {
      const chosen = input.level1Choices?.spellsAdded || [];
      if (new Set(chosen).size !== reqPrepared) {
        errors.push(`${cls.name} debe preparar ${reqPrepared} conjuros de nivel 1.`);
      }
    }
  }

  return errors;
}

export function computeCharacterSheet(
  charRow: CharacterRow,
  levelRows: CharacterLevelRow[]
): ComputedCharacterSheet {
  const baseAbilities: AbilityScores = JSON.parse(charRow.base_abilities_json);
  const bgChoices: BackgroundChoicesInput = JSON.parse(charRow.background_choices_json);
  const spChoices: SpeciesChoicesInput = JSON.parse(charRow.species_choices_json);
  const languages: string[] = JSON.parse(charRow.languages_json);
  const inventory: CharacterInventory = JSON.parse(charRow.inventory_json);
  const combatState: CombatState = JSON.parse(charRow.combat_state_json);

  const bg = compendium.getBackground(charRow.background_id)!;
  const species = compendium.getSpecies(charRow.species_id)!;

  // 1. Abilities accumulation
  const abilities: AbilityScores = { ...baseAbilities };
  for (const k of ABILITY_KEYS) {
    abilities[k] += bgChoices.abilityBonuses?.[k] || 0;
  }

  const totalLevel = levelRows.length;
  const effectiveLevelForProf = Math.min(20, totalLevel);
  const proficiencyBonus = getProficiencyBonus(effectiveLevelForProf);

  const classLevelsMap = new Map<string, number>();
  const subclassByClass = new Map<string, string>();
  const classOrderByClass = new Map<string, string>();

  const saveProficiencies = new Set<AbilityKey>();
  const skillProficiencies = new Set<SkillId>(bg.skills);
  const expertiseSkills = new Set<SkillId>();
  const armorProficiencies = new Set<string>();
  const weaponProficiencies = new Set<string>();
  const toolProficiencies = new Set<string>();
  const allLanguages = new Set<string>(languages);

  const featsList: { id: string; name: string; category: string; summary: string; source: string }[] = [];
  const featuresList: { source: string; level: number; name: string; summary: string }[] = [];
  const weaponMasteryIds = new Set<string>();
  const invocations: string[] = [];
  const metamagicIds: string[] = [];
  const maneuverIds: string[] = [];

  const cantripsByClass = new Map<string, Set<string>>();
  const preparedByClass = new Map<string, Set<string>>();

  // Tool from background
  if (bg.toolProficiency.fixed) toolProficiencies.add(bg.toolProficiency.fixed);
  else if (bgChoices.toolChoice) toolProficiencies.add(bgChoices.toolChoice);

  // Origin feat from background
  const bgFeat = compendium.getFeat(bg.originFeatId);
  if (bgFeat) {
    featsList.push({
      id: bgFeat.id,
      name: bgFeat.name,
      category: bgFeat.category,
      summary: bgFeat.summary,
      source: `Trasfondo: ${bg.name}`,
    });
  }

  // Species choices
  if (spChoices.extraSkill) skillProficiencies.add(spChoices.extraSkill);
  if (spChoices.extraOriginFeatId) {
    const spFeat = compendium.getFeat(spChoices.extraOriginFeatId);
    if (spFeat) {
      featsList.push({
        id: spFeat.id,
        name: spFeat.name,
        category: spFeat.category,
        summary: spFeat.summary,
        source: `Especie: ${species.name}`,
      });
    }
  }

  // Walk through all levels in exact chronological order
  const sortedLevels = [...levelRows].sort((a, b) => a.total_level - b.total_level);
  const levelHighlightsMap = new Map<number, string[]>();

  for (const lvlRow of sortedLevels) {
    const cls = compendium.getClass(lvlRow.class_id)!;
    const choices: LevelChoicesInput = JSON.parse(lvlRow.choices_json);
    const highlights: string[] = [];

    const prevClassLevel = classLevelsMap.get(cls.id) || 0;
    const newClassLevel = lvlRow.class_level;
    classLevelsMap.set(cls.id, Math.max(prevClassLevel, newClassLevel));

    // Level 1 total = primary class proficiencies
    if (lvlRow.total_level === 1) {
      cls.savingThrows.forEach(s => saveProficiencies.add(s));
      cls.armorTraining.forEach(a => armorProficiencies.add(a));
      cls.weaponProficiencies.forEach(w => weaponProficiencies.add(w));
      (cls.toolProficiencies || []).forEach(t => toolProficiencies.add(t));
      if (cls.id === 'druida') allLanguages.add('Druídico');
      if (cls.id === 'picaro') allLanguages.add('Jerga de ladrones');
    } else if (prevClassLevel === 0 && newClassLevel === 1) {
      // Multiclass into a new class!
      cls.multiclassProficiencies.armorTraining.forEach(a => armorProficiencies.add(a));
      cls.multiclassProficiencies.weaponProficiencies.forEach(w => weaponProficiencies.add(w));
      (cls.multiclassProficiencies.tools || []).forEach(t => toolProficiencies.add(t));
      if (choices.multiclassSkill) {
        skillProficiencies.add(choices.multiclassSkill);
        const skDef = compendium.getSkill(choices.multiclassSkill);
        if (skDef) highlights.push(`Habilidad multiclase: ${skDef.name}`);
      }
      highlights.push(`Multiclase en ${cls.name}`);
    }

    // Class skills chosen at this level
    for (const sk of choices.skills || []) {
      skillProficiencies.add(sk);
    }

    // Class order (Clérigo Protector/Taumaturgo, Druida Guardián/Mago)
    if (choices.classOrder) {
      classOrderByClass.set(cls.id, choices.classOrder);
      if (choices.classOrder === 'protector') {
        armorProficiencies.add('Armaduras pesadas');
        weaponProficiencies.add('Armas marciales');
        highlights.push('Orden divina: Protector');
      } else if (choices.classOrder === 'taumaturgo') {
        highlights.push('Orden divina: Taumaturgo');
      } else if (choices.classOrder === 'guardian') {
        armorProficiencies.add('Armaduras medias');
        weaponProficiencies.add('Armas marciales');
        highlights.push('Orden primigenia: Guardián');
      } else if (choices.classOrder === 'mago_druida') {
        highlights.push('Orden primigenia: Mago');
      }
    }

    // Subclass selection
    if (choices.subclassId) {
      const sub = compendium.getSubclass(choices.subclassId);
      if (sub) {
        subclassByClass.set(cls.id, sub.id);
        highlights.push(`Subclase: ${sub.name}`);
        if (sub.id === 'colegio_valor') {
          armorProficiencies.add('Armaduras medias');
          armorProficiencies.add('Escudos');
          weaponProficiencies.add('Armas marciales');
        }
      }
    }

    // Weapon masteries
    for (const wid of choices.weaponMasteries || []) {
      weaponMasteryIds.add(wid);
      const w = compendium.getWeapon(wid);
      if (w) highlights.push(`Maestría: ${w.name}`);
    }

    // Fighting style feat
    if (choices.fightingStyleId) {
      const f = compendium.getFeat(choices.fightingStyleId);
      if (f) {
        featsList.push({
          id: f.id,
          name: f.name,
          category: f.category,
          summary: f.summary,
          source: `${cls.name} Nv.${newClassLevel}`,
        });
        highlights.push(`Estilo de combate: ${f.name}`);
      }
    }

    // Expertise
    for (const ex of choices.expertise || []) {
      expertiseSkills.add(ex);
      const sk = compendium.getSkill(ex);
      if (sk) highlights.push(`Pericia: ${sk.name}`);
    }

    // Invocations, Metamagic, Maneuvers
    for (const invId of choices.eldritchInvocations || []) {
      invocations.push(invId);
      const inv = compendium.data.eldritchInvocations.find(i => i.id === invId);
      if (inv) {
        featuresList.push({
          source: `Invocación (${cls.name} Nv.${newClassLevel})`,
          level: lvlRow.total_level,
          name: inv.name,
          summary: inv.summary,
        });
        highlights.push(`Invocación: ${inv.name}`);
      }
    }
    for (const mmId of choices.metamagic || []) {
      metamagicIds.push(mmId);
      const mm = compendium.data.metamagicOptions.find(m => m.id === mmId);
      if (mm) {
        featuresList.push({
          source: `Metamagia (${cls.name} Nv.${newClassLevel})`,
          level: lvlRow.total_level,
          name: mm.name,
          summary: mm.summary,
        });
        highlights.push(`Metamagia: ${mm.name}`);
      }
    }
    for (const manId of choices.maneuvers || []) {
      maneuverIds.push(manId);
      const man = compendium.data.battleMasterManeuvers.find(m => m.id === manId);
      if (man) {
        featuresList.push({
          source: `Maniobra (${cls.name} Nv.${newClassLevel})`,
          level: lvlRow.total_level,
          name: man.name,
          summary: man.summary,
        });
        highlights.push(`Maniobra: ${man.name}`);
      }
    }

    // ASI or Feat
    if (choices.asiOrFeat) {
      if (choices.asiOrFeat.mode === 'asi' && choices.asiOrFeat.asiBonuses) {
        const parts: string[] = [];
        for (const [k, v] of Object.entries(choices.asiOrFeat.asiBonuses) as [AbilityKey, number][]) {
          if (v > 0) {
            abilities[k] = Math.min(20, abilities[k] + v);
            parts.push(`+${v} ${ABILITY_LABELS[k]}`);
          }
        }
        if (parts.length) highlights.push(`Mejora de característica: ${parts.join(', ')}`);
      } else if (choices.asiOrFeat.mode === 'feat' && choices.asiOrFeat.featId) {
        const feat = compendium.getFeat(choices.asiOrFeat.featId);
        if (feat) {
          featsList.push({
            id: feat.id,
            name: feat.name,
            category: feat.category,
            summary: feat.summary,
            source: lvlRow.total_level > 20 ? `Don épico (Nv.20+)` : `${cls.name} Nv.${newClassLevel}`,
          });
          let detail = `Dote: ${feat.name}`;
          if (feat.abilityIncrease && choices.asiOrFeat.featAbilityChoice) {
            const ab = choices.asiOrFeat.featAbilityChoice;
            abilities[ab] = Math.min(feat.abilityIncrease.maxScore, abilities[ab] + feat.abilityIncrease.amount);
            detail += ` (+${feat.abilityIncrease.amount} ${ABILITY_LABELS[ab]})`;
          }
          highlights.push(detail);
        }
      }
    }

    // Spells & Cantrips added/removed at this level
    if (!cantripsByClass.has(cls.id)) cantripsByClass.set(cls.id, new Set());
    if (!preparedByClass.has(cls.id)) preparedByClass.set(cls.id, new Set());
    for (const cid of choices.cantripsAdded || []) {
      cantripsByClass.get(cls.id)!.add(cid);
    }
    for (const sid of choices.spellsRemoved || []) {
      preparedByClass.get(cls.id)!.delete(sid);
    }
    for (const sid of choices.spellsAdded || []) {
      preparedByClass.get(cls.id)!.add(sid);
    }
    if ((choices.cantripsAdded?.length || 0) + (choices.spellsAdded?.length || 0) > 0) {
      highlights.push(
        `Magia: +${choices.cantripsAdded?.length || 0} trucos, +${choices.spellsAdded?.length || 0} conjuros`
      );
    }

    // Class features unlocked at this exact class level (only for levels <= 20)
    if (lvlRow.total_level <= 20) {
      for (const cf of cls.features.filter(f => f.level === newClassLevel)) {
        featuresList.push({
          source: `${cls.name} Nv.${newClassLevel}`,
          level: lvlRow.total_level,
          name: cf.name,
          summary: cf.summary,
        });
      }

      // Subclass features unlocked at this exact class level
      const activeSubId = subclassByClass.get(cls.id);
      if (activeSubId) {
        const sub = compendium.getSubclass(activeSubId);
        if (sub) {
          for (const sf of sub.features.filter(f => f.level === newClassLevel)) {
            featuresList.push({
              source: `${sub.name} (${cls.name} Nv.${newClassLevel})`,
              level: lvlRow.total_level,
              name: sf.name,
              summary: sf.summary,
            });
          }
        }
      }

      // Monk level 14: Disciplined Survivor (all saves)
      if (cls.id === 'monje' && newClassLevel === 14) {
        ABILITY_KEYS.forEach(a => saveProficiencies.add(a));
      }
      // Rogue level 15: Slippery Mind (WIS & CHA saves)
      if (cls.id === 'picaro' && newClassLevel === 15) {
        saveProficiencies.add('wis');
        saveProficiencies.add('cha');
      }
      // Gloom Stalker level 7: Iron Mind (WIS save)
      if (cls.id === 'explorador' && activeSubId === 'acechador_penumbra' && newClassLevel === 7) {
        saveProficiencies.add('wis');
      }
      // Capstones at level 20
      if (cls.id === 'barbaro' && newClassLevel === 20) {
        abilities.str = Math.min(25, abilities.str + 4);
        abilities.con = Math.min(25, abilities.con + 4);
      }
      if (cls.id === 'monje' && newClassLevel === 20) {
        abilities.dex = Math.min(25, abilities.dex + 4);
        abilities.wis = Math.min(25, abilities.wis + 4);
      }
    }

    levelHighlightsMap.set(lvlRow.total_level, highlights);
  }

  // 2. Compute final ability modifiers & saving throws
  const abilitiesComputed = {} as ComputedCharacterSheet['abilities'];
  for (const k of ABILITY_KEYS) {
    const mod = getAbilityModifier(abilities[k]);
    const saveProficient = saveProficiencies.has(k);
    abilitiesComputed[k] = {
      score: abilities[k],
      modifier: mod,
      saveProficient,
      savingThrow: mod + (saveProficient ? proficiencyBonus : 0),
    };
  }

  // 3. Compute Max HP with retroactive Constitution modifier rule (p. 42)
  const finalConMod = abilitiesComputed.con.modifier;
  let maxHp = 0;
  const hitDiceTotals = new Map<string, number>();

  const levelHistory = sortedLevels.map(lvlRow => {
    const cls = compendium.getClass(lvlRow.class_id)!;
    let hpGained = 0;
    if (lvlRow.total_level <= 20) {
      hpGained = Math.max(1, lvlRow.hp_roll + finalConMod);
      maxHp += hpGained;
      const dieKey = `d${cls.hitDie}`;
      hitDiceTotals.set(dieKey, (hitDiceTotals.get(dieKey) || 0) + 1);
    }
    return {
      totalLevel: lvlRow.total_level,
      classId: cls.id,
      className: cls.name,
      classLevel: lvlRow.class_level,
      hpMethod: lvlRow.hp_method,
      hpRoll: lvlRow.hp_roll,
      hpGained,
      highlights: levelHighlightsMap.get(lvlRow.total_level) || [],
    };
  });

  // Flat per-level HP bonuses (Enano +1/nv, Duro +2/nv, Hechicería Dracónica +1/nv hechicero)
  const hpLevelCap = Math.min(20, totalLevel);
  if (species.hpBonusPerLevel) {
    maxHp += species.hpBonusPerLevel * hpLevelCap;
  }
  for (const f of featsList) {
    const fDef = compendium.getFeat(f.id);
    if (fDef?.hpBonusPerLevel) {
      maxHp += fDef.hpBonusPerLevel * hpLevelCap;
    }
  }
  const sorcLevel = classLevelsMap.get('hechicero') || 0;
  if (sorcLevel >= 3 && subclassByClass.get('hechicero') === 'hechiceria_draconica') {
    maxHp += sorcLevel;
  }

  const currentHp =
    combatState.currentHp === null ? maxHp : Math.min(maxHp, Math.max(0, combatState.currentHp));

  // 4. Compute Armor Class (no stacking base AC formulas, p. 44)
  const equippedArmorItem = inventory.items.find(i => i.kind === 'armor' && i.equipped && i.refId);
  const equippedArmor = equippedArmorItem?.refId ? compendium.getArmor(equippedArmorItem.refId) : undefined;
  const hasShield = inventory.items.some(i => i.kind === 'shield' && i.equipped);
  const shieldBonus = hasShield ? 2 : 0;
  const hasDefenseStyle = featsList.some(f => f.id === 'defensa');

  const dexMod = abilitiesComputed.dex.modifier;
  let armorClass = 10 + dexMod;
  let acFormula = `Sin armadura (10 + DES ${dexMod >= 0 ? '+' : ''}${dexMod})`;

  if (equippedArmor) {
    let dexAdd = 0;
    if (equippedArmor.addDex) {
      dexAdd = equippedArmor.dexCap !== null ? Math.min(equippedArmor.dexCap, dexMod) : dexMod;
    }
    armorClass = equippedArmor.baseAc + dexAdd + shieldBonus + (hasDefenseStyle ? 1 : 0);
    acFormula = `${equippedArmor.name} (${equippedArmor.baseAc}${equippedArmor.addDex ? ` + DES ${dexAdd}` : ''}${hasShield ? ' + Escudo 2' : ''}${hasDefenseStyle ? ' + Defensa 1' : ''})`;
  } else {
    const candidates: { ac: number; label: string }[] = [
      { ac: 10 + dexMod + shieldBonus, label: `Sin armadura (10 + DES${hasShield ? ' + Escudo' : ''})` },
    ];
    if ((classLevelsMap.get('barbaro') || 0) >= 1) {
      candidates.push({
        ac: 10 + dexMod + finalConMod + shieldBonus,
        label: `Defensa sin armadura Bárbaro (10 + DES + CON${hasShield ? ' + Escudo' : ''})`,
      });
    }
    if ((classLevelsMap.get('monje') || 0) >= 1 && !hasShield) {
      candidates.push({
        ac: 10 + dexMod + abilitiesComputed.wis.modifier,
        label: 'Defensa sin armadura Monje (10 + DES + SAB)',
      });
    }
    if ((classLevelsMap.get('bardo') || 0) >= 3 && subclassByClass.get('bardo') === 'colegio_danza' && !hasShield) {
      candidates.push({
        ac: 10 + dexMod + abilitiesComputed.cha.modifier,
        label: 'Elegancia deslumbrante Bardo (10 + DES + CAR)',
      });
    }
    if (sorcLevel >= 3 && subclassByClass.get('hechicero') === 'hechiceria_draconica') {
      candidates.push({
        ac: 10 + dexMod + abilitiesComputed.cha.modifier + shieldBonus,
        label: `Resistencia dracónica (10 + DES + CAR${hasShield ? ' + Escudo' : ''})`,
      });
    }
    candidates.sort((a, b) => b.ac - a.ac);
    armorClass = candidates[0].ac;
    acFormula = candidates[0].label;
  }

  // 5. Speed & Initiative
  let speed = species.speed;
  if (species.id === 'elfo' && spChoices.lineage === 'elfo_bosques') speed = 10.5;
  const wearingHeavyArmor = equippedArmor?.category === 'Pesada';
  if ((classLevelsMap.get('barbaro') || 0) >= 5 && !wearingHeavyArmor) speed += 3;
  if ((classLevelsMap.get('explorador') || 0) >= 6 && !wearingHeavyArmor) speed += 3;
  const monkLvl = classLevelsMap.get('monje') || 0;
  if (monkLvl >= 2 && !equippedArmor && !hasShield) {
    if (monkLvl >= 18) speed += 9;
    else if (monkLvl >= 14) speed += 7.5;
    else if (monkLvl >= 10) speed += 6;
    else if (monkLvl >= 6) speed += 4.5;
    else speed += 3;
  }
  for (const f of featsList) {
    const fDef = compendium.getFeat(f.id);
    if (fDef?.speedBonus) speed += fDef.speedBonus;
  }

  let initiative = dexMod;
  if (featsList.some(f => compendium.getFeat(f.id)?.initiativeProficiency)) {
    initiative += proficiencyBonus;
  }
  if ((classLevelsMap.get('explorador') || 0) >= 3 && subclassByClass.get('explorador') === 'acechador_penumbra') {
    initiative += abilitiesComputed.wis.modifier;
  }

  // 6. Skills
  const hasJackOfAllTrades = (classLevelsMap.get('bardo') || 0) >= 2;
  const thaumaturgeBonus =
    classOrderByClass.get('clerigo') === 'taumaturgo' ? Math.max(1, abilitiesComputed.wis.modifier) : 0;
  const druidMagicianBonus =
    classOrderByClass.get('druida') === 'mago_druida' ? Math.max(1, abilitiesComputed.wis.modifier) : 0;

  const skillsComputed = compendium.data.skills.map(sk => {
    const proficient = skillProficiencies.has(sk.id);
    const expertise = proficient && expertiseSkills.has(sk.id);
    let bonus = abilitiesComputed[sk.ability].modifier;
    if (expertise) bonus += proficiencyBonus * 2;
    else if (proficient) bonus += proficiencyBonus;
    else if (hasJackOfAllTrades) bonus += Math.floor(proficiencyBonus / 2);

    if (thaumaturgeBonus && (sk.id === 'arcana' || sk.id === 'religion')) bonus += thaumaturgeBonus;
    if (druidMagicianBonus && (sk.id === 'arcana' || sk.id === 'nature')) bonus += druidMagicianBonus;

    return {
      id: sk.id,
      name: sk.name,
      ability: sk.ability,
      proficient,
      expertise,
      bonus,
    };
  });

  const perceptionSkill = skillsComputed.find(s => s.id === 'perception')!;
  const passivePerception = 10 + perceptionSkill.bonus;

  // 7. Weapon Attacks & Masteries
  const hasArchery = featsList.some(f => f.id === 'tiro_con_arco');
  const hasPactOfBlade = invocations.includes('pacto_del_filo');
  const attacks: ComputedAttack[] = [];

  for (const item of inventory.items.filter(i => i.kind === 'weapon' && i.equipped && i.refId)) {
    const w = compendium.getWeapon(item.refId!);
    if (!w) continue;
    const isFinesse = w.properties.some(p => p.toLowerCase().includes('sutil'));
    const isLight = w.properties.some(p => p.toLowerCase().includes('ligera'));
    const isRanged = w.rangeType === 'A distancia';

    let mod = abilitiesComputed.str.modifier;
    if (isRanged) {
      mod = dexMod;
    } else if (isFinesse || (monkLvl >= 1 && (w.category === 'Sencilla' || isLight))) {
      mod = Math.max(abilitiesComputed.str.modifier, dexMod);
    }
    if (hasPactOfBlade) {
      mod = Math.max(mod, abilitiesComputed.cha.modifier);
    }

    const isProf =
      (w.category === 'Sencilla' && weaponProficiencies.has('Armas sencillas')) ||
      (w.category === 'Marcial' && weaponProficiencies.has('Armas marciales')) ||
      (w.category === 'Marcial' &&
        (isFinesse || isLight) &&
        Array.from(weaponProficiencies).some(wp => wp.toLowerCase().includes('ligera') || wp.toLowerCase().includes('sutil')));

    const attackBonus = mod + (isProf ? proficiencyBonus : 0) + (isRanged && hasArchery ? 2 : 0);
    const dmgModStr = mod === 0 ? '' : mod > 0 ? ` + ${mod}` : ` - ${Math.abs(mod)}`;
    const masteryActive = weaponMasteryIds.has(w.id);
    const masteryDef = compendium.getMastery(w.masteryId);

    attacks.push({
      weaponId: w.id,
      name: w.name,
      attackBonus,
      damage: `${w.damage}${dmgModStr}`,
      damageType: w.damageType,
      properties: w.properties,
      masteryActive,
      masteryName: masteryDef?.name,
      masteryDescription: masteryDef?.description,
    });
  }

  const weaponMasteriesList = Array.from(weaponMasteryIds)
    .map(wid => {
      const w = compendium.getWeapon(wid);
      if (!w) return null;
      const m = compendium.getMastery(w.masteryId);
      return {
        weaponId: w.id,
        weaponName: w.name,
        masteryName: m?.name || w.masteryId,
        masteryDescription: m?.description || '',
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  // 8. Spellcasting & Multiclass Slots
  const classesSummary = Array.from(classLevelsMap.entries()).map(([cid, lvl]) => {
    const cls = compendium.getClass(cid)!;
    const subId = subclassByClass.get(cid);
    const sub = subId ? compendium.getSubclass(subId) : undefined;
    return {
      classId: cid,
      className: cls.name,
      level: lvl,
      hitDie: cls.hitDie,
      subclassId: sub?.id,
      subclassName: sub?.name,
    };
  });

  const { spellSlots: rawSlots, pactMagic: rawPact } = computeSpellSlots(classesSummary);
  const spellSlots: Record<number, { total: number; used: number }> = {};
  for (const [lvlStr, total] of Object.entries(rawSlots)) {
    const lvlNum = Number(lvlStr);
    spellSlots[lvlNum] = {
      total,
      used: Math.min(total, combatState.spellSlotsUsed?.[lvlNum] || 0),
    };
  }

  const spellcastingClasses: ComputedSpellcastingClass[] = [];
  for (const cs of classesSummary) {
    const cls = compendium.getClass(cs.classId)!;
    const sub = cs.subclassId ? compendium.getSubclass(cs.subclassId) : undefined;
    const sc = cls.spellcasting || (sub?.grantsSpellcasting && cs.level >= 3 ? sub.grantsSpellcasting : null);
    if (!sc) continue;

    const abMod = abilitiesComputed[sc.ability].modifier;
    const idx = Math.min(19, cs.level - 1);
    const bonusCantrip =
      (cls.id === 'clerigo' && classOrderByClass.get('clerigo') === 'taumaturgo') ||
      (cls.id === 'druida' && classOrderByClass.get('druida') === 'mago_druida')
        ? 1
        : 0;
    const cantripsMax = (sc.cantripsByLevel?.[idx] || 0) + bonusCantrip;
    const preparedMax = sc.preparedSpellsByLevel?.[idx] || 0;
    const maxSpellLevel = getMaxSpellLevelForClass(cs.classId, cs.level, cs.subclassId);

    const cantrips = Array.from(cantripsByClass.get(cs.classId) || [])
      .map(id => compendium.getSpell(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map(s => ({ id: s.id, name: s.name, school: s.school, castingTime: s.castingTime, range: s.range }));

    const preparedSpells = Array.from(preparedByClass.get(cs.classId) || [])
      .map(id => compendium.getSpell(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es'))
      .map(s => ({
        id: s.id,
        name: s.name,
        level: s.level,
        school: s.school,
        castingTime: s.castingTime,
        range: s.range,
        concentration: s.concentration,
        ritual: s.ritual,
      }));

    spellcastingClasses.push({
      classId: cs.classId,
      className: cs.className,
      ability: sc.ability,
      spellSaveDc: 8 + proficiencyBonus + abMod,
      spellAttackBonus: proficiencyBonus + abMod,
      cantripsMax,
      preparedMax,
      maxSpellLevel,
      cantrips,
      preparedSpells,
    });
  }

  const darkvision =
    species.id === 'elfo' && spChoices.lineage === 'drow' ? 36 : species.darkvision;

  const lineageOptionName = spChoices.lineage
    ? species.choices?.find(c => c.id === 'lineage')?.options?.find(o => o.id === spChoices.lineage)?.name ||
      spChoices.lineage
    : undefined;

  return {
    id: charRow.id,
    name: charRow.name,
    totalLevel,
    xp: charRow.xp,
    nextLevelXp: getNextLevelXp(totalLevel),
    proficiencyBonus,
    alignment: charRow.alignment,
    appearance: charRow.appearance,
    personality: charRow.personality,
    backstory: charRow.backstory,
    trinket: charRow.trinket,
    species: {
      id: species.id,
      name: species.name,
      size: spChoices.size,
      creatureType: species.creatureType,
      lineage: lineageOptionName,
      darkvision,
      traits: species.traits,
    },
    background: {
      id: bg.id,
      name: bg.name,
      abilityBonuses: bgChoices.abilityBonuses,
    },
    classes: classesSummary,
    abilities: abilitiesComputed,
    skills: skillsComputed,
    combat: {
      maxHp,
      currentHp,
      tempHp: combatState.tempHp || 0,
      armorClass,
      acFormula,
      initiative,
      speed,
      passivePerception,
      hitDice: Array.from(hitDiceTotals.entries()).map(([die, total]) => ({
        die,
        total,
        used: Math.min(total, combatState.hitDiceUsed?.[die] || 0),
      })),
      heroicInspiration: Boolean(combatState.heroicInspiration),
    },
    proficiencies: {
      armor: Array.from(armorProficiencies),
      weapons: Array.from(weaponProficiencies),
      tools: Array.from(toolProficiencies),
      languages: Array.from(allLanguages),
    },
    weaponMasteries: weaponMasteriesList,
    attacks,
    features: featuresList,
    feats: featsList,
    spellcasting: {
      hasSpellcasting: spellcastingClasses.length > 0,
      spellSlots,
      pactMagic: rawPact
        ? {
            slots: rawPact.slots,
            used: Math.min(rawPact.slots, combatState.pactSlotsUsed || 0),
            slotLevel: rawPact.slotLevel,
          }
        : null,
      classes: spellcastingClasses,
    },
    inventory,
    combatNotes: combatState.notes || '',
    levelHistory,
    createdAt: charRow.created_at,
    updatedAt: charRow.updated_at,
  };
}

export function buildCharacterSummary(sheet: ComputedCharacterSheet): CharacterSummary {
  const classesLabel = sheet.classes
    .map(c => `${c.className} ${c.level}${c.subclassName ? ` (${c.subclassName})` : ''}`)
    .join(' / ');
  return {
    id: sheet.id,
    name: sheet.name,
    totalLevel: sheet.totalLevel,
    classesLabel,
    speciesName: sheet.species.name,
    backgroundName: sheet.background.name,
    maxHp: sheet.combat.maxHp,
    armorClass: sheet.combat.armorClass,
    updatedAt: sheet.updatedAt,
  };
}
