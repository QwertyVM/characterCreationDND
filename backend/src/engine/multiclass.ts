import { compendium } from '../compendium/repository';
import { AbilityScores, ClassDefinition } from '../types/compendium';
import { ABILITY_LABELS } from './abilities';

// Tabla oficial "Lanzador de conjuros multiclase: espacios de conjuro por cada nivel" (Manual p. 45)
export const MULTICLASS_SPELL_SLOTS: Record<number, number[]> = {
  1:  [2, 0, 0, 0, 0, 0, 0, 0, 0],
  2:  [3, 0, 0, 0, 0, 0, 0, 0, 0],
  3:  [4, 2, 0, 0, 0, 0, 0, 0, 0],
  4:  [4, 3, 0, 0, 0, 0, 0, 0, 0],
  5:  [4, 3, 2, 0, 0, 0, 0, 0, 0],
  6:  [4, 3, 3, 0, 0, 0, 0, 0, 0],
  7:  [4, 3, 3, 1, 0, 0, 0, 0, 0],
  8:  [4, 3, 3, 2, 0, 0, 0, 0, 0],
  9:  [4, 3, 3, 3, 1, 0, 0, 0, 0],
  10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
  11: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  13: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  15: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

// Magia del Pacto de Brujo (niveles 1-20)
export const WARLOCK_PACT_SLOTS: Record<number, { slots: number; slotLevel: number }> = {
  1:  { slots: 1, slotLevel: 1 },
  2:  { slots: 2, slotLevel: 1 },
  3:  { slots: 2, slotLevel: 2 },
  4:  { slots: 2, slotLevel: 2 },
  5:  { slots: 2, slotLevel: 3 },
  6:  { slots: 2, slotLevel: 3 },
  7:  { slots: 2, slotLevel: 4 },
  8:  { slots: 2, slotLevel: 4 },
  9:  { slots: 2, slotLevel: 5 },
  10: { slots: 2, slotLevel: 5 },
  11: { slots: 3, slotLevel: 5 },
  12: { slots: 3, slotLevel: 5 },
  13: { slots: 3, slotLevel: 5 },
  14: { slots: 3, slotLevel: 5 },
  15: { slots: 3, slotLevel: 5 },
  16: { slots: 3, slotLevel: 5 },
  17: { slots: 4, slotLevel: 5 },
  18: { slots: 4, slotLevel: 5 },
  19: { slots: 4, slotLevel: 5 },
  20: { slots: 4, slotLevel: 5 },
};

function meetsClassPrereq(cls: ClassDefinition, abilities: AbilityScores): { ok: boolean; reason?: string } {
  if (cls.primaryAbilityRequirementMode === 'any') {
    const ok = cls.primaryAbilities.some(ab => abilities[ab] >= 13);
    if (!ok) {
      return {
        ok: false,
        reason: `${cls.name} requiere al menos 13 en ${cls.primaryAbilities.map(a => ABILITY_LABELS[a]).join(' o ')}.`,
      };
    }
    return { ok: true };
  }
  const missing = cls.primaryAbilities.filter(ab => abilities[ab] < 13);
  if (missing.length > 0) {
    return {
      ok: false,
      reason: `${cls.name} requiere 13+ en ${missing.map(a => `${ABILITY_LABELS[a]} (actual ${abilities[a]})`).join(' y ')}.`,
    };
  }
  return { ok: true };
}

export function evaluateMulticlassEligibility(
  currentClassIds: string[],
  abilities: AbilityScores,
  targetClassId: string
): { eligible: boolean; isMulticlass: boolean; reasons: string[] } {
  const isNewClass = !currentClassIds.includes(targetClassId);
  if (!isNewClass) {
    return { eligible: true, isMulticlass: false, reasons: [] };
  }

  const targetClass = compendium.getClass(targetClassId);
  if (!targetClass) {
    return { eligible: false, isMulticlass: true, reasons: [`Clase desconocida: ${targetClassId}`] };
  }

  const reasons: string[] = [];
  // Debe cumplir requisitos de sus clases actuales
  for (const cid of currentClassIds) {
    const curCls = compendium.getClass(cid);
    if (curCls) {
      const check = meetsClassPrereq(curCls, abilities);
      if (!check.ok && check.reason) {
        reasons.push(`Para multiclasear saliendo de tu clase actual: ${check.reason}`);
      }
    }
  }
  // Y de la clase nueva
  const targetCheck = meetsClassPrereq(targetClass, abilities);
  if (!targetCheck.ok && targetCheck.reason) {
    reasons.push(`Para entrar en la nueva clase: ${targetCheck.reason}`);
  }

  return { eligible: reasons.length === 0, isMulticlass: true, reasons };
}

export function getMaxSpellLevelForClass(classId: string, classLevel: number, subclassId?: string): number {
  const cls = compendium.getClass(classId);
  if (!cls) return 0;
  if (cls.spellcasting) {
    if (cls.spellcasting.casterType === 'full') {
      return Math.min(9, Math.ceil(classLevel / 2));
    }
    if (cls.spellcasting.casterType === 'half') {
      // D&D 2024: Explorador y Paladín lanzan desde nivel 1 (redondeo arriba)
      return Math.min(5, Math.ceil(classLevel / 4));
    }
    if (cls.spellcasting.casterType === 'pact') {
      return WARLOCK_PACT_SLOTS[Math.min(20, classLevel)]?.slotLevel || 1;
    }
  }
  if (subclassId) {
    const sub = compendium.getSubclass(subclassId);
    if (sub?.grantsSpellcasting && classLevel >= 3) {
      if (classLevel >= 19) return 4;
      if (classLevel >= 13) return 3;
      if (classLevel >= 7) return 2;
      return 1;
    }
  }
  return 0;
}

export function computeSpellSlots(
  classLevels: { classId: string; level: number; subclassId?: string }[]
): {
  spellSlots: Record<number, number>;
  pactMagic: { slots: number; slotLevel: number } | null;
} {
  let effectiveCasterLevel = 0;
  let pactMagic: { slots: number; slotLevel: number } | null = null;
  let nonPactCasters = 0;

  for (const cl of classLevels) {
    const cls = compendium.getClass(cl.classId);
    if (!cls) continue;
    if (cls.spellcasting?.casterType === 'pact') {
      pactMagic = WARLOCK_PACT_SLOTS[Math.min(20, cl.level)] || null;
      continue;
    }
    if (cls.spellcasting?.casterType === 'full') {
      effectiveCasterLevel += cl.level;
      nonPactCasters++;
    } else if (cls.spellcasting?.casterType === 'half') {
      // Manual 2024 p. 45: "La mitad de tus niveles de explorador y paladín (redondeando hacia arriba)"
      effectiveCasterLevel += Math.ceil(cl.level / 2);
      nonPactCasters++;
    } else if (cl.subclassId) {
      const sub = compendium.getSubclass(cl.subclassId);
      if (sub?.grantsSpellcasting && cl.level >= 3) {
        // Un tercio redondeando abajo (salvo si es lanzador único nv 3-20 donde es ceil(lvl/3) en tabla 1/3)
        effectiveCasterLevel += Math.max(1, Math.floor(cl.level / 3));
        nonPactCasters++;
      }
    }
  }

  const spellSlots: Record<number, number> = {};
  if (nonPactCasters > 0 && effectiveCasterLevel > 0) {
    const row = MULTICLASS_SPELL_SLOTS[Math.min(20, effectiveCasterLevel)] || [];
    for (let i = 0; i < row.length; i++) {
      if (row[i] > 0) spellSlots[i + 1] = row[i];
    }
  }

  return { spellSlots, pactMagic };
}
