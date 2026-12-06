import { compendium } from '../compendium/repository';
import { AbilityKey, AbilityScores, SkillId } from '../types/compendium';
import {
  ComputedCharacterSheet,
  LevelUpChoicePrompt,
  LevelUpInput,
  LevelUpPlan,
} from '../types/character';
import { ABILITY_KEYS, ABILITY_LABELS } from './abilities';
import { getProficiencyBonus } from './dice';
import { checkFeatEligibility } from './featValidator';
import { evaluateMulticlassEligibility, getMaxSpellLevelForClass } from './multiclass';

function extractAbilities(sheet: ComputedCharacterSheet): AbilityScores {
  return {
    str: sheet.abilities.str.score,
    dex: sheet.abilities.dex.score,
    con: sheet.abilities.con.score,
    int: sheet.abilities.int.score,
    wis: sheet.abilities.wis.score,
    cha: sheet.abilities.cha.score,
  };
}

export function getLevelUpClassOptions(sheet: ComputedCharacterSheet) {
  const abilities = extractAbilities(sheet);
  const currentClassIds = sheet.classes.map(c => c.classId);

  return compendium.data.classes.map(cls => {
    const existing = sheet.classes.find(c => c.classId === cls.id);
    const check = evaluateMulticlassEligibility(currentClassIds, abilities, cls.id);
    return {
      classId: cls.id,
      name: cls.name,
      hitDie: cls.hitDie,
      fixedHpPerLevel: cls.fixedHpPerLevel,
      primaryAbilities: cls.primaryAbilities,
      currentClassLevel: existing?.level || 0,
      nextClassLevel: (existing?.level || 0) + 1,
      isCurrentClass: Boolean(existing),
      isMulticlass: check.isMulticlass,
      eligible: check.eligible,
      ineligibleReasons: check.reasons,
    };
  });
}

export function buildLevelUpPlan(
  sheet: ComputedCharacterSheet,
  classId: string,
  previewSubclassId?: string
): LevelUpPlan {
  const cls = compendium.getClass(classId);
  if (!cls) {
    throw new Error(`Clase no encontrada: ${classId}`);
  }

  const abilities = extractAbilities(sheet);
  const currentClassIds = sheet.classes.map(c => c.classId);
  const existingClass = sheet.classes.find(c => c.classId === classId);
  const nextTotalLevel = sheet.totalLevel + 1;
  const isEpicPost20 = sheet.totalLevel >= 20;
  const nextClassLevel = isEpicPost20 ? existingClass?.level || 1 : (existingClass?.level || 0) + 1;

  const eligibility = isEpicPost20
    ? { eligible: true, isMulticlass: false, reasons: [] }
    : evaluateMulticlassEligibility(currentClassIds, abilities, classId);

  const conMod = sheet.abilities.con.modifier;
  const choices: LevelUpChoicePrompt[] = [];
  const newFeatures: { source: string; name: string; summary: string }[] = [];

  const existingFeatIds = sheet.feats.map(f => f.id);
  const hasFightingStyleFeature =
    sheet.classes.some(c => c.classId === 'guerrero') ||
    sheet.classes.some(c => (c.classId === 'paladin' || c.classId === 'explorador') && c.level >= 2) ||
    classId === 'guerrero' ||
    ((classId === 'paladin' || classId === 'explorador') && nextClassLevel >= 2);
  const hasSpellcasting = sheet.spellcasting.hasSpellcasting || Boolean(cls.spellcasting);

  // Post-20 Epic Bonus Feat (Manual p. 43: cada 30,000 PX sobre 355,000 otorga 1 dote adicional)
  if (isEpicPost20) {
    newFeatures.push({
      source: 'Progresión Nivel 20+',
      name: 'Dote adicional en el nivel 20',
      summary: 'Obtienes una dote adicional (recomendado: Don épico) por superar los 355 000 PX.',
    });
    const featOptions = compendium.data.feats.map(f => {
      const ev = checkFeatEligibility(f, {
        targetTotalLevel: nextTotalLevel,
        abilities,
        existingFeatIds,
        hasSpellcasting,
        hasFightingStyleFeature,
      });
      return {
        id: f.id,
        name: f.name,
        summary: f.summary,
        category: f.category,
        eligible: ev.eligible,
        ineligibleReason: ev.reason,
        abilityOptions: f.abilityIncrease?.options,
        abilityIncreaseAmount: f.abilityIncrease?.amount,
        maxScore: f.abilityIncrease?.maxScore,
      };
    });
    choices.push({
      key: 'asiOrFeat',
      type: 'asi_or_feat',
      label: 'Dote adicional (Nivel 20+)',
      description: 'Elige cualquier dote para la que cumplas los requisitos (los Dones épicos pueden subir características hasta 30).',
      count: 1,
      required: true,
      options: featOptions,
    });

    return {
      characterId: sheet.id,
      currentTotalLevel: sheet.totalLevel,
      nextTotalLevel,
      classId: cls.id,
      className: cls.name,
      nextClassLevel,
      isMulticlass: false,
      isEpicPost20: true,
      eligible: true,
      ineligibleReasons: [],
      hpOptions: { hitDie: cls.hitDie, fixedRoll: 0, conMod, fixedTotalGain: 0 },
      newProficiencyBonus: 6,
      newFeatures,
      choices,
    };
  }

  // Normal level 2..20
  const isNewMulticlass = !existingClass;
  const multiclassGains = isNewMulticlass
    ? {
        armorTraining: cls.multiclassProficiencies.armorTraining,
        weaponProficiencies: cls.multiclassProficiencies.weaponProficiencies,
        tools: cls.multiclassProficiencies.tools || [],
      }
    : undefined;

  // Multiclass bonus skill if class grants one (Bardo, Explorador, Pícaro)
  if (isNewMulticlass && cls.multiclassProficiencies.skillCount) {
    const ownedSkills = new Set(sheet.skills.filter(s => s.proficient).map(s => s.id));
    const allowed = cls.multiclassProficiencies.skillOptions || compendium.data.skills.map(s => s.id);
    choices.push({
      key: 'multiclassSkill',
      type: 'multiclass_skill',
      label: `Habilidad por multiclase en ${cls.name}`,
      description: `Elige ${cls.multiclassProficiencies.skillCount} habilidad adicional en la que aún no seas competente.`,
      count: cls.multiclassProficiencies.skillCount,
      required: true,
      options: compendium.data.skills
        .filter(sk => allowed.includes(sk.id))
        .map(sk => ({
          id: sk.id,
          name: sk.name,
          eligible: !ownedSkills.has(sk.id),
          ineligibleReason: ownedSkills.has(sk.id) ? 'Ya eres competente en esta habilidad.' : undefined,
        })),
    });
  }

  // Class features at nextClassLevel
  const unlockedClassFeatures = cls.features.filter(f => f.level === nextClassLevel);
  for (const f of unlockedClassFeatures) {
    newFeatures.push({ source: `${cls.name} Nv.${nextClassLevel}`, name: f.name, summary: f.summary });
  }

  // Subclass features if subclass already chosen (or previewed during level 3 selection)
  const resolvedSubclassId = existingClass?.subclassId || (nextClassLevel === cls.subclassLevel ? previewSubclassId : undefined);
  const activeSubclass = resolvedSubclassId ? compendium.getSubclass(resolvedSubclassId) : undefined;
  const unlockedSubFeatures = activeSubclass
    ? activeSubclass.features.filter(f => f.level === nextClassLevel)
    : [];
  for (const sf of unlockedSubFeatures) {
    newFeatures.push({ source: `${activeSubclass!.name} Nv.${nextClassLevel}`, name: sf.name, summary: sf.summary });
  }

  // 1. Subclass choice at level 3
  if (nextClassLevel === cls.subclassLevel && !existingClass?.subclassId) {
    const subs = compendium.getSubclassesForClass(cls.id);
    choices.push({
      key: 'subclassId',
      type: 'subclass',
      label: `Elige tu ${cls.subclassLabel}`,
      description: `En nivel ${cls.subclassLevel} de ${cls.name} seleccionas tu subclase permanente.`,
      count: 1,
      required: true,
      options: subs.map(s => ({ id: s.id, name: s.name, summary: s.summary, eligible: true })),
    });
  }

  // 2. Weapon Mastery increases
  if (cls.weaponMasteriesByLevel) {
    const prevMasteries = existingClass ? cls.weaponMasteriesByLevel[existingClass.level - 1] || 0 : 0;
    const nextMasteries = cls.weaponMasteriesByLevel[nextClassLevel - 1] || 0;
    const delta = nextMasteries - prevMasteries;
    if (delta > 0) {
      const ownedMasteries = new Set(sheet.weaponMasteries.map(m => m.weaponId));
      choices.push({
        key: 'weaponMasteries',
        type: 'weapon_mastery',
        label: `Maestría con armas (+${delta})`,
        description: `Selecciona ${delta} arma(s) nueva(s) para dominar su propiedad de maestría.`,
        count: delta,
        required: true,
        options: compendium.data.weapons.map(w => {
          const m = compendium.getMastery(w.masteryId);
          return {
            id: w.id,
            name: `${w.name} (${m?.name || w.masteryId})`,
            summary: `${w.damage} ${w.damageType} · ${m?.description || ''}`,
            eligible: !ownedMasteries.has(w.id),
            ineligibleReason: ownedMasteries.has(w.id) ? 'Ya tienes esta maestría.' : undefined,
          };
        }),
      });
    }
  }

  // 3. Feature-driven choices (Fighting Style, Class Order, Expertise, Invocations, Metamagic, Maneuvers)
  const allFeatureChoices = [
    ...unlockedClassFeatures.flatMap(f => f.choices || []),
    ...unlockedSubFeatures.flatMap(f => f.choices || []),
  ];

  for (const ch of allFeatureChoices) {
    if (ch.type === 'fighting_style') {
      const styles = compendium.getFeatsByCategory('fighting_style');
      choices.push({
        key: 'fightingStyleId',
        type: 'fighting_style',
        label: ch.label,
        description: 'Elige una dote de Estilo de combate.',
        count: ch.count,
        required: true,
        options: styles.map(st => ({
          id: st.id,
          name: st.name,
          summary: st.summary,
          eligible: !existingFeatIds.includes(st.id),
          ineligibleReason: existingFeatIds.includes(st.id) ? 'Ya posees este estilo.' : undefined,
        })),
      });
    } else if (ch.type === 'class_order') {
      choices.push({
        key: 'classOrder',
        type: 'class_order',
        label: ch.label,
        description: 'Elige tu especialización de nivel 1.',
        count: 1,
        required: true,
        options: (ch.options || []).map(o => ({ id: o.id, name: o.name, summary: o.description, eligible: true })),
      });
    } else if (ch.type === 'expertise') {
      const profSkills = sheet.skills.filter(s => s.proficient);
      choices.push({
        key: 'expertise',
        type: 'expertise',
        label: ch.label,
        description: `Duplica tu bonificador por competencia en ${ch.count} habilidad(es) donde ya seas competente.`,
        count: ch.count,
        required: true,
        options: profSkills.map(s => ({
          id: s.id,
          name: s.name,
          eligible: !s.expertise,
          ineligibleReason: s.expertise ? 'Ya tienes Pericia en esta habilidad.' : undefined,
        })),
      });
    } else if (ch.type === 'eldritch_invocation') {
      const ownedNames = new Set(sheet.features.map(f => f.name));
      choices.push({
        key: 'eldritchInvocations',
        type: 'eldritch_invocation',
        label: ch.label,
        description: `Selecciona ${ch.count} invocación(es) sobrenatural(es) disponibles para Brujo Nv.${nextClassLevel}.`,
        count: ch.count,
        required: true,
        options: compendium.data.eldritchInvocations.map(inv => {
          const levelOk = nextClassLevel >= inv.minWarlockLevel;
          const already = ownedNames.has(inv.name);
          return {
            id: inv.id,
            name: inv.name,
            summary: inv.summary,
            eligible: levelOk && !already,
            ineligibleReason: !levelOk
              ? `Requiere Brujo nivel ${inv.minWarlockLevel}+.`
              : already
                ? 'Ya posees esta invocación.'
                : undefined,
          };
        }),
      });
    } else if (ch.type === 'metamagic') {
      const ownedNames = new Set(sheet.features.map(f => f.name));
      choices.push({
        key: 'metamagic',
        type: 'metamagic',
        label: ch.label,
        description: `Elige ${ch.count} opción(es) de Metamagia.`,
        count: ch.count,
        required: true,
        options: compendium.data.metamagicOptions.map(mm => ({
          id: mm.id,
          name: mm.name,
          summary: mm.summary,
          eligible: !ownedNames.has(mm.name),
          ineligibleReason: ownedNames.has(mm.name) ? 'Ya conoces esta metamagia.' : undefined,
        })),
      });
    } else if (ch.type === 'maneuver') {
      const ownedNames = new Set(sheet.features.map(f => f.name));
      choices.push({
        key: 'maneuvers',
        type: 'maneuver',
        label: ch.label,
        description: `Elige ${ch.count} maniobra(s) de Maestro del combate.`,
        count: ch.count,
        required: true,
        options: compendium.data.battleMasterManeuvers.map(m => ({
          id: m.id,
          name: m.name,
          summary: m.summary,
          eligible: !ownedNames.has(m.name),
          ineligibleReason: ownedNames.has(m.name) ? 'Ya conoces esta maniobra.' : undefined,
        })),
      });
    } else if (ch.type === 'skills') {
      const ownedSkills = new Set(sheet.skills.filter(s => s.proficient).map(s => s.id));
      choices.push({
        key: 'skills',
        type: 'multiclass_skill',
        label: ch.label,
        description: `Elige ${ch.count} habilidad(es) adicional(es).`,
        count: ch.count,
        required: true,
        options: compendium.data.skills
          .filter(s => cls.skillChoices.options.includes(s.id))
          .map(s => ({
            id: s.id,
            name: s.name,
            eligible: !ownedSkills.has(s.id),
            ineligibleReason: ownedSkills.has(s.id) ? 'Ya eres competente.' : undefined,
          })),
      });
    }
  }

  // 4. ASI or Feat at ASI levels (4, 8, 12, 16, 19 + 6/14 Fighter + 10 Rogue)
  if (cls.asiLevels.includes(nextClassLevel)) {
    const isEpicLevel = nextClassLevel === 19 || nextTotalLevel >= 19;
    const featOptions = compendium.data.feats.map(f => {
      const ev = checkFeatEligibility(f, {
        targetTotalLevel: nextTotalLevel,
        abilities,
        existingFeatIds,
        hasSpellcasting,
        hasFightingStyleFeature,
      });
      return {
        id: f.id,
        name: f.name,
        summary: f.summary,
        category: f.category,
        eligible: ev.eligible,
        ineligibleReason: ev.reason,
        abilityOptions: f.abilityIncrease?.options,
        abilityIncreaseAmount: f.abilityIncrease?.amount,
        maxScore: f.abilityIncrease?.maxScore,
      };
    });

    choices.push({
      key: 'asiOrFeat',
      type: 'asi_or_feat',
      label: isEpicLevel ? 'Don Épico o Mejora de Característica' : 'Mejora de Característica o Dote',
      description: isEpicLevel
        ? 'En nivel 19 se desbloquean las Dotes de Don Épico (hasta 30 en una característica), o puedes elegir +2 puntos de característica / otra dote.'
        : 'Elige aumentar características (+2 en una o +1/+1 en dos, tope 20) O seleccionar una dote para la que cumplas los requisitos.',
      count: 1,
      required: true,
      options: featOptions,
    });
  }

  // 5. New Cantrips & Prepared Spells for spellcasting classes
  const sc = cls.spellcasting || (activeSubclass?.grantsSpellcasting && nextClassLevel >= 3 ? activeSubclass.grantsSpellcasting : null);
  if (sc) {
    const existingCaster = sheet.spellcasting.classes.find(c => c.classId === cls.id);
    const prevCantripsCount = existingCaster?.cantrips.length || 0;
    const prevPreparedCount = existingCaster?.preparedSpells.length || 0;

    const nextCantripsMax = sc.cantripsByLevel?.[nextClassLevel - 1] || 0;
    const nextPreparedMax = sc.preparedSpellsByLevel?.[nextClassLevel - 1] || 0;
    const maxSpellLevel = getMaxSpellLevelForClass(cls.id, nextClassLevel, activeSubclass?.id);

    const deltaCantrips = Math.max(0, nextCantripsMax - prevCantripsCount);
    const deltaPrepared = Math.max(0, nextPreparedMax - prevPreparedCount);

    // Bard level 10+ Secretos mágicos allows bardo/clerigo/druida/mago
    const allowedLists =
      cls.id === 'bardo' && nextClassLevel >= 10
        ? ['bardo', 'clerigo', 'druida', 'mago']
        : [sc.spellListId];

    if (deltaCantrips > 0) {
      const knownCantrips = new Set((existingCaster?.cantrips || []).map(c => c.id));
      const pool = compendium.data.spells.filter(
        s => s.level === 0 && s.classes.some(c => allowedLists.includes(c))
      );
      choices.push({
        key: 'cantripsAdded',
        type: 'cantrips',
        label: `Nuevos trucos de ${cls.name} (+${deltaCantrips})`,
        description: `Elige ${deltaCantrips} truco(s) nuevo(s).`,
        count: deltaCantrips,
        required: true,
        maxSpellLevel: 0,
        options: pool.map(s => ({
          id: s.id,
          name: s.name,
          summary: `${s.school} · ${s.castingTime} · ${s.range}`,
          level: 0,
          school: s.school,
          eligible: !knownCantrips.has(s.id),
          ineligibleReason: knownCantrips.has(s.id) ? 'Ya conoces este truco.' : undefined,
        })),
      });
    }

    if (deltaPrepared > 0 && maxSpellLevel >= 1) {
      const knownSpells = new Set((existingCaster?.preparedSpells || []).map(sp => sp.id));
      const pool = compendium.data.spells.filter(
        s => s.level >= 1 && s.level <= maxSpellLevel && s.classes.some(c => allowedLists.includes(c))
      );
      choices.push({
        key: 'spellsAdded',
        type: 'prepared_spells',
        label: `Nuevos conjuros de ${cls.name} (+${deltaPrepared}, hasta Nv.${maxSpellLevel})`,
        description: `Prepara ${deltaPrepared} conjuro(s) nuevo(s) de nivel 1 a ${maxSpellLevel}.`,
        count: deltaPrepared,
        required: true,
        maxSpellLevel,
        options: pool.map(s => ({
          id: s.id,
          name: s.name,
          summary: `Nv.${s.level} ${s.school} · ${s.castingTime} · ${s.range}`,
          level: s.level,
          school: s.school,
          eligible: !knownSpells.has(s.id),
          ineligibleReason: knownSpells.has(s.id) ? 'Ya tienes preparado este conjuro.' : undefined,
        })),
      });
    }
  }

  return {
    characterId: sheet.id,
    currentTotalLevel: sheet.totalLevel,
    nextTotalLevel,
    classId: cls.id,
    className: cls.name,
    nextClassLevel,
    isMulticlass: isNewMulticlass,
    isEpicPost20: false,
    eligible: eligibility.eligible,
    ineligibleReasons: eligibility.reasons,
    hpOptions: {
      hitDie: cls.hitDie,
      fixedRoll: cls.fixedHpPerLevel,
      conMod,
      fixedTotalGain: Math.max(1, cls.fixedHpPerLevel + conMod),
    },
    newProficiencyBonus: getProficiencyBonus(nextTotalLevel),
    multiclassGains,
    newFeatures,
    choices,
  };
}

export function validateLevelUpInput(
  sheet: ComputedCharacterSheet,
  input: LevelUpInput
): { plan: LevelUpPlan; hpRoll: number; errors: string[] } {
  const plan = buildLevelUpPlan(sheet, input.classId, input.choices?.subclassId);
  const errors: string[] = [];

  if (!plan.eligible) {
    errors.push(...plan.ineligibleReasons);
    return { plan, hpRoll: 0, errors };
  }

  let hpRoll = 0;
  if (!plan.isEpicPost20) {
    if (input.hpMethod === 'fixed') {
      hpRoll = plan.hpOptions.fixedRoll;
    } else if (input.hpMethod === 'rolled') {
      if (
        typeof input.hpRoll !== 'number' ||
        !Number.isInteger(input.hpRoll) ||
        input.hpRoll < 1 ||
        input.hpRoll > plan.hpOptions.hitDie
      ) {
        errors.push(`La tirada de dado de golpe debe estar entre 1 y ${plan.hpOptions.hitDie}.`);
      } else {
        hpRoll = input.hpRoll;
      }
    } else {
      errors.push('Método de puntos de golpe inválido (usa fixed o rolled).');
    }
  }

  const ch = input.choices || {};
  const abilities = extractAbilities(sheet);

  for (const prompt of plan.choices) {
    if (!prompt.required) continue;

    if (prompt.type === 'subclass') {
      if (!ch.subclassId || !prompt.options.some(o => o.id === ch.subclassId)) {
        errors.push(`Debes elegir una subclase válida para ${plan.className}.`);
      }
    } else if (prompt.type === 'asi_or_feat') {
      const af = ch.asiOrFeat;
      if (!af) {
        errors.push(`Debes completar la elección: ${prompt.label}.`);
      } else if (af.mode === 'asi') {
        if (plan.isEpicPost20) {
          errors.push('En nivel 20+ la recompensa adicional debe ser una Dote.');
        } else {
          const entries = Object.entries(af.asiBonuses || {}).filter(([, v]) => (v || 0) > 0) as [AbilityKey, number][];
          const sum = entries.reduce((acc, [, v]) => acc + v, 0);
          if (sum !== 2) {
            errors.push('La Mejora de característica debe distribuir exactamente +2 puntos (+2 en una o +1/+1 en dos).');
          }
          for (const [k, v] of entries) {
            if (!ABILITY_KEYS.includes(k)) errors.push(`Característica inválida: ${k}`);
            else if (abilities[k] + v > 20) {
              errors.push(`La mejora de característica no puede superar 20 en ${ABILITY_LABELS[k]}.`);
            }
          }
        }
      } else if (af.mode === 'feat') {
        const opt = prompt.options.find(o => o.id === af.featId);
        if (!opt) {
          errors.push('Debes seleccionar una dote válida.');
        } else if (!opt.eligible) {
          errors.push(`No cumples los requisitos de ${opt.name}: ${opt.ineligibleReason}`);
        } else if (opt.abilityOptions && opt.abilityOptions.length > 0) {
          if (!af.featAbilityChoice || !opt.abilityOptions.includes(af.featAbilityChoice)) {
            errors.push(
              `La dote ${opt.name} requiere elegir una característica a aumentar entre: ${opt.abilityOptions.map(a => ABILITY_LABELS[a]).join(', ')}.`
            );
          }
        }
      } else {
        errors.push('Modo de Mejora de característica/Dote inválido.');
      }
    } else if (prompt.type === 'fighting_style') {
      const opt = prompt.options.find(o => o.id === ch.fightingStyleId);
      if (!opt || !opt.eligible) {
        errors.push('Debes elegir un Estilo de combate válido.');
      }
    } else if (prompt.type === 'class_order') {
      if (!ch.classOrder || !prompt.options.some(o => o.id === ch.classOrder)) {
        errors.push(`Debes elegir una opción válida para ${prompt.label}.`);
      }
    } else if (prompt.type === 'weapon_mastery') {
      const arr = ch.weaponMasteries || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes seleccionar exactamente ${prompt.count} maestría(s) de armas.`);
      }
    } else if (prompt.type === 'expertise') {
      const arr = ch.expertise || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes seleccionar exactamente ${prompt.count} habilidad(es) para Pericia.`);
      }
    } else if (prompt.type === 'eldritch_invocation') {
      const arr = ch.eldritchInvocations || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes seleccionar exactamente ${prompt.count} invocación(es) sobrenatural(es).`);
      }
      for (const id of arr) {
        const opt = prompt.options.find(o => o.id === id);
        if (!opt || !opt.eligible) errors.push(`Invocación no elegible: ${id}`);
      }
    } else if (prompt.type === 'metamagic') {
      const arr = ch.metamagic || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes seleccionar exactamente ${prompt.count} opción(es) de Metamagia.`);
      }
    } else if (prompt.type === 'maneuver') {
      const arr = ch.maneuvers || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes seleccionar exactamente ${prompt.count} maniobra(s).`);
      }
    } else if (prompt.type === 'multiclass_skill') {
      if (prompt.key === 'multiclassSkill') {
        const opt = prompt.options.find(o => o.id === ch.multiclassSkill);
        if (!opt || !opt.eligible) errors.push('Debes elegir una habilidad válida por multiclase.');
      } else {
        const arr = (ch.skills || []) as SkillId[];
        if (new Set(arr).size !== prompt.count) errors.push(`Debes elegir ${prompt.count} habilidad(es).`);
      }
    } else if (prompt.type === 'cantrips') {
      const arr = ch.cantripsAdded || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes elegir exactamente ${prompt.count} truco(s) nuevo(s).`);
      }
    } else if (prompt.type === 'prepared_spells') {
      const arr = ch.spellsAdded || [];
      if (new Set(arr).size !== prompt.count) {
        errors.push(`Debes elegir exactamente ${prompt.count} conjuro(s) nuevo(s).`);
      }
    }
  }

  return { plan, hpRoll, errors };
}
