import crypto from 'crypto';
import { Router } from 'express';
import { compendium } from '../compendium/repository';
import { CharacterDatabase } from '../db/database';
import {
  CharacterInventory,
  CharacterLevelRow,
  CharacterRow,
  CombatState,
  CreateCharacterInput,
  LevelUpInput,
} from '../types/character';
import {
  buildCharacterSummary,
  buildInitialInventory,
  computeCharacterSheet,
  createDefaultCombatState,
  validateLevel1ByStep,
  validateLevel1Input,
} from '../engine/characterSheet';
import { roll4d6DropLowest, rollDie, rollTrinket, XP_BY_LEVEL } from '../engine/dice';
import {
  buildLevelUpPlan,
  getLevelUpClassOptions,
  validateLevelUpInput,
} from '../engine/levelUpPlanner';

export function createCharactersRouter(db: CharacterDatabase) {
  const router = Router();

  // List all saved characters (computed summary)
  router.get('/', (_req, res) => {
    const rows = db.listCharactersWithLevels();
    const summaries = rows.map(r => buildCharacterSummary(computeCharacterSheet(r.character, r.levels)));
    res.json(summaries);
  });

  // Backend dice helpers (all logic lives in backend)
  router.post('/roll-abilities', (_req, res) => {
    res.json(roll4d6DropLowest());
  });

  router.post('/roll-trinket', (_req, res) => {
    res.json(rollTrinket());
  });

  // Live preview of a Level 1 character without persisting (returns step-by-step errors)
  router.post('/preview-level1', (req, res) => {
    const input = req.body as CreateCharacterInput;
    const stepErrors = validateLevel1ByStep(input);
    const errors = Object.values(stepErrors).flat();
    const cls = compendium.getClass(input.classId);
    const bg = compendium.getBackground(input.backgroundId);
    const sp = compendium.getSpecies(input.speciesId);

    if (!cls || !bg || !sp) {
      return res.json({ valid: false, errors, stepErrors, sheet: null });
    }

    const now = new Date().toISOString();
    const fakeChar: CharacterRow = {
      id: 'preview',
      name: input.name?.trim() || 'Sin nombre',
      alignment: input.alignment || 'Neutral',
      appearance: input.appearance || '',
      personality: input.personality || '',
      backstory: input.backstory || '',
      trinket: input.trinket || '',
      xp: 0,
      ability_method: input.abilityMethod,
      base_abilities_json: JSON.stringify(input.baseAbilities),
      background_id: input.backgroundId,
      background_choices_json: JSON.stringify(input.backgroundChoices || {}),
      species_id: input.speciesId,
      species_choices_json: JSON.stringify(input.speciesChoices || { size: sp.sizeOptions[0] }),
      languages_json: JSON.stringify(input.languages || ['Común']),
      inventory_json: JSON.stringify(buildInitialInventory(input)),
      combat_state_json: JSON.stringify(createDefaultCombatState()),
      created_at: now,
      updated_at: now,
    };
    const fakeLvl1: CharacterLevelRow = {
      id: 'preview-l1',
      character_id: 'preview',
      total_level: 1,
      class_id: cls.id,
      class_level: 1,
      hp_method: 'max_level1',
      hp_roll: cls.hitDie,
      choices_json: JSON.stringify(input.level1Choices || {}),
      created_at: now,
    };

    const sheet = computeCharacterSheet(fakeChar, [fakeLvl1]);
    res.json({ valid: errors.length === 0, errors, stepErrors, sheet });
  });

  // Create Level 1 character
  router.post('/', (req, res) => {
    const input = req.body as CreateCharacterInput;
    const errors = validateLevel1Input(input);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validación fallida al crear el personaje.', details: errors });
    }

    const cls = compendium.getClass(input.classId)!;
    const inventory = buildInitialInventory(input);
    const combatState = createDefaultCombatState();

    const saved = db.createCharacterWithLevel1(
      {
        name: input.name.trim(),
        alignment: input.alignment || 'Neutral',
        appearance: input.appearance || '',
        personality: input.personality || '',
        backstory: input.backstory || '',
        trinket: input.trinket || '',
        xp: 0,
        ability_method: input.abilityMethod,
        base_abilities_json: JSON.stringify(input.baseAbilities),
        background_id: input.backgroundId,
        background_choices_json: JSON.stringify(input.backgroundChoices),
        species_id: input.speciesId,
        species_choices_json: JSON.stringify(input.speciesChoices),
        languages_json: JSON.stringify(Array.from(new Set(input.languages))),
        inventory_json: JSON.stringify(inventory),
        combat_state_json: JSON.stringify(combatState),
      },
      {
        total_level: 1,
        class_id: cls.id,
        class_level: 1,
        hp_method: 'max_level1',
        hp_roll: cls.hitDie,
        choices_json: JSON.stringify(input.level1Choices || {}),
      }
    );

    const sheet = computeCharacterSheet(saved.character, saved.levels);
    res.status(201).json(sheet);
  });

  // Get full computed character sheet
  router.get('/:id', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    res.json(computeCharacterSheet(record.character, record.levels));
  });

  // Export character JSON
  router.get('/:id/export', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    const sheet = computeCharacterSheet(record.character, record.levels);
    res.json({ exportedAt: new Date().toISOString(), sheet });
  });

  // Delete character
  router.delete('/:id', (req, res) => {
    const deleted = db.deleteCharacter(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Personaje no encontrado.' });
    res.json({ deleted: true });
  });

  // Level-up: list eligible classes (current + multiclass validation)
  router.get('/:id/level-up/classes', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    const sheet = computeCharacterSheet(record.character, record.levels);
    res.json({
      currentTotalLevel: sheet.totalLevel,
      nextTotalLevel: sheet.totalLevel + 1,
      isEpicPost20: sheet.totalLevel >= 20,
      classes: getLevelUpClassOptions(sheet),
    });
  });

  // Level-up: get dynamic choices required for chosen class (+ optional level 3 subclass preview)
  router.get('/:id/level-up/options', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    const classId = typeof req.query.classId === 'string' ? req.query.classId : record.levels[0].class_id;
    const subclassId = typeof req.query.subclassId === 'string' && req.query.subclassId ? req.query.subclassId : undefined;
    const sheet = computeCharacterSheet(record.character, record.levels);
    try {
      const plan = buildLevelUpPlan(sheet, classId, subclassId);
      res.json(plan);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Level-up: roll Hit Die in backend
  router.post('/:id/level-up/roll-hp', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    const classId = req.body?.classId as string;
    const cls = compendium.getClass(classId);
    if (!cls) return res.status(400).json({ error: 'Clase no válida para tirar dado de golpe.' });
    const sheet = computeCharacterSheet(record.character, record.levels);
    const roll = rollDie(cls.hitDie);
    const conMod = sheet.abilities.con.modifier;
    res.json({
      hitDie: cls.hitDie,
      roll,
      conMod,
      totalGain: Math.max(1, roll + conMod),
    });
  });

  // Level-up: apply next level (2..20+)
  router.post('/:id/level-up', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    const sheetBefore = computeCharacterSheet(record.character, record.levels);
    const input = req.body as LevelUpInput;

    const { plan, hpRoll, errors } = validateLevelUpInput(sheetBefore, input);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validación fallida al subir de nivel.', details: errors });
    }

    const minXpForNext = plan.nextTotalLevel <= 20 ? XP_BY_LEVEL[plan.nextTotalLevel] : 355000 + (plan.nextTotalLevel - 20) * 30000;
    const updatedXp = Math.max(record.character.xp, minXpForNext);

    // Adjust current HP by maxHp delta if player had custom currentHp
    const combatState: CombatState = JSON.parse(record.character.combat_state_json);
    const saved = db.appendLevel(
      record.character.id,
      {
        total_level: plan.nextTotalLevel,
        class_id: plan.classId,
        class_level: plan.nextClassLevel,
        hp_method: plan.isEpicPost20 ? 'fixed' : input.hpMethod,
        hp_roll: hpRoll,
        choices_json: JSON.stringify(input.choices || {}),
      },
      updatedXp,
      JSON.stringify(combatState)
    );

    const sheetAfter = computeCharacterSheet(saved.character, saved.levels);
    // Heal gained maxHp automatically when leveling up
    if (combatState.currentHp !== null) {
      const hpDelta = Math.max(0, sheetAfter.combat.maxHp - sheetBefore.combat.maxHp);
      combatState.currentHp = Math.min(sheetAfter.combat.maxHp, combatState.currentHp + hpDelta);
      const patched = db.updateCharacterFields(record.character.id, {
        combat_state_json: JSON.stringify(combatState),
      })!;
      return res.status(201).json(computeCharacterSheet(patched.character, patched.levels));
    }

    res.status(201).json(sheetAfter);
  });

  // Undo last level (if totalLevel > 1)
  router.post('/:id/level-up/undo', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    if (record.levels.length <= 1) {
      return res.status(400).json({ error: 'El personaje ya está en nivel 1; no hay niveles para deshacer.' });
    }
    const updated = db.deleteLastLevel(record.character.id)!;
    res.json(computeCharacterSheet(updated.character, updated.levels));
  });

  // Update in-play state (HP, rests, spell slots, equipment equip/add/remove, gold, XP, notes)
  router.patch('/:id/state', (req, res) => {
    const record = db.getCharacterWithLevels(req.params.id);
    if (!record) return res.status(404).json({ error: 'Personaje no encontrado.' });
    const sheet = computeCharacterSheet(record.character, record.levels);
    const combatState: CombatState = JSON.parse(record.character.combat_state_json);
    const inventory: CharacterInventory = JSON.parse(record.character.inventory_json);

    const body = req.body || {};

    // Long rest / Short rest actions handled by backend
    if (body.action === 'long_rest') {
      combatState.currentHp = sheet.combat.maxHp;
      combatState.tempHp = 0;
      combatState.spellSlotsUsed = {};
      combatState.pactSlotsUsed = 0;
      // Recover half of spent hit dice (min 1)
      for (const hd of sheet.combat.hitDice) {
        const recover = Math.max(1, Math.floor(hd.total / 2));
        combatState.hitDiceUsed[hd.die] = Math.max(0, (combatState.hitDiceUsed[hd.die] || 0) - recover);
      }
      if (sheet.species.id === 'humano') {
        combatState.heroicInspiration = true;
      }
    } else if (body.action === 'short_rest') {
      combatState.pactSlotsUsed = 0;
      if (typeof body.spendHitDie === 'string') {
        const hdInfo = sheet.combat.hitDice.find(h => h.die === body.spendHitDie);
        if (hdInfo && hdInfo.used < hdInfo.total) {
          const sides = Number(hdInfo.die.slice(1));
          const heal = Math.max(1, rollDie(sides) + sheet.abilities.con.modifier);
          combatState.hitDiceUsed[hdInfo.die] = hdInfo.used + 1;
          const cur = combatState.currentHp === null ? sheet.combat.maxHp : combatState.currentHp;
          combatState.currentHp = Math.min(sheet.combat.maxHp, cur + heal);
        }
      }
    }

    if (typeof body.currentHp === 'number') {
      combatState.currentHp = Math.max(0, Math.min(sheet.combat.maxHp, Math.round(body.currentHp)));
    }
    if (typeof body.tempHp === 'number') {
      combatState.tempHp = Math.max(0, Math.round(body.tempHp));
    }
    if (typeof body.heroicInspiration === 'boolean') {
      combatState.heroicInspiration = body.heroicInspiration;
    }
    if (typeof body.notes === 'string') {
      combatState.notes = body.notes;
    }
    if (body.toggleSpellSlot && typeof body.toggleSpellSlot.level === 'number') {
      const lvl = body.toggleSpellSlot.level;
      const slotInfo = sheet.spellcasting.spellSlots[lvl];
      if (slotInfo) {
        const delta = body.toggleSpellSlot.delta === -1 ? -1 : 1;
        combatState.spellSlotsUsed[lvl] = Math.max(0, Math.min(slotInfo.total, (combatState.spellSlotsUsed[lvl] || 0) + delta));
      }
    }
    if (body.togglePactSlot && sheet.spellcasting.pactMagic) {
      const delta = body.togglePactSlot.delta === -1 ? -1 : 1;
      combatState.pactSlotsUsed = Math.max(
        0,
        Math.min(sheet.spellcasting.pactMagic.slots, (combatState.pactSlotsUsed || 0) + delta)
      );
    }

    // Inventory actions
    if (body.toggleEquipItemId) {
      const target = inventory.items.find(i => i.id === body.toggleEquipItemId);
      if (target) {
        const nextEquipped = !target.equipped;
        if (nextEquipped && (target.kind === 'armor' || target.kind === 'shield')) {
          // Only one armor or one shield equipped at a time
          for (const it of inventory.items) {
            if (it.kind === target.kind) it.equipped = false;
          }
        }
        target.equipped = nextEquipped;
      }
    }
    if (body.addWeaponId) {
      const w = compendium.getWeapon(body.addWeaponId);
      if (w) {
        inventory.items.push({
          id: crypto.randomUUID(),
          name: w.name,
          kind: 'weapon',
          refId: w.id,
          quantity: 1,
          weightKg: w.weightKg,
          equipped: true,
        });
      }
    }
    if (body.addArmorId) {
      const a = compendium.getArmor(body.addArmorId);
      if (a) {
        inventory.items.push({
          id: crypto.randomUUID(),
          name: a.name,
          kind: a.category === 'Escudo' ? 'shield' : 'armor',
          refId: a.id,
          quantity: 1,
          weightKg: a.weightKg,
          equipped: false,
        });
      }
    }
    if (body.addGearName && typeof body.addGearName === 'string' && body.addGearName.trim()) {
      inventory.items.push({
        id: crypto.randomUUID(),
        name: body.addGearName.trim(),
        kind: 'gear',
        quantity: 1,
        equipped: false,
      });
    }
    if (body.removeItemId) {
      inventory.items = inventory.items.filter(i => i.id !== body.removeItemId);
    }
    if (typeof body.goldGp === 'number') inventory.goldGp = Math.max(0, Math.round(body.goldGp));
    if (typeof body.silverSp === 'number') inventory.silverSp = Math.max(0, Math.round(body.silverSp));
    if (typeof body.copperCp === 'number') inventory.copperCp = Math.max(0, Math.round(body.copperCp));

    const updated = db.updateCharacterFields(record.character.id, {
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : undefined,
      alignment: typeof body.alignment === 'string' ? body.alignment : undefined,
      appearance: typeof body.appearance === 'string' ? body.appearance : undefined,
      personality: typeof body.personality === 'string' ? body.personality : undefined,
      backstory: typeof body.backstory === 'string' ? body.backstory : undefined,
      xp: typeof body.xp === 'number' ? Math.max(0, Math.round(body.xp)) : undefined,
      combat_state_json: JSON.stringify(combatState),
      inventory_json: JSON.stringify(inventory),
    })!;

    res.json(computeCharacterSheet(updated.character, updated.levels));
  });

  return router;
}
