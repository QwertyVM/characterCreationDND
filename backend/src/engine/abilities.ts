import { AbilityKey, AbilityScores, BackgroundDefinition } from '../types/compendium';
import { AbilityGenerationMethod } from '../types/character';

export const ABILITY_KEYS: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  str: 'Fuerza',
  dex: 'Destreza',
  con: 'Constitución',
  int: 'Inteligencia',
  wis: 'Sabiduría',
  cha: 'Carisma',
};

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function validateBaseAbilities(
  method: AbilityGenerationMethod,
  scores: AbilityScores
): string[] {
  const errors: string[] = [];
  const vals = ABILITY_KEYS.map(k => scores[k]);

  if (vals.some(v => typeof v !== 'number' || !Number.isInteger(v))) {
    return ['Todas las puntuaciones de característica deben ser números enteros.'];
  }

  if (method === 'standard_array') {
    const sorted = [...vals].sort((a, b) => b - a);
    const matches = sorted.every((v, i) => v === STANDARD_ARRAY[i]);
    if (!matches) {
      errors.push('El conjunto estándar debe asignar exactamente los valores 15, 14, 13, 12, 10 y 8.');
    }
  } else if (method === 'point_buy') {
    let totalCost = 0;
    for (const k of ABILITY_KEYS) {
      const v = scores[k];
      if (v < 8 || v > 15) {
        errors.push(`${ABILITY_LABELS[k]} debe estar entre 8 y 15 en el método de compra de puntos.`);
      } else {
        totalCost += POINT_BUY_COSTS[v];
      }
    }
    if (totalCost > 27) {
      errors.push(`Has gastado ${totalCost} puntos; el límite de compra de puntos es 27.`);
    }
  } else if (method === 'rolled') {
    for (const k of ABILITY_KEYS) {
      if (scores[k] < 3 || scores[k] > 18) {
        errors.push(`${ABILITY_LABELS[k]} debe estar entre 3 y 18 en generación aleatoria.`);
      }
    }
  } else {
    errors.push(`Método de generación de características inválido: ${method}`);
  }

  return errors;
}

export function validateBackgroundBonuses(
  background: BackgroundDefinition,
  baseAbilities: AbilityScores,
  bonuses: Partial<Record<AbilityKey, number>>
): string[] {
  const errors: string[] = [];
  const allowed = new Set(background.abilityOptions);
  const nonZeroEntries = Object.entries(bonuses).filter(([, val]) => (val || 0) > 0) as [AbilityKey, number][];

  for (const [key, val] of nonZeroEntries) {
    if (!allowed.has(key)) {
      errors.push(
        `El trasfondo ${background.name} solo permite mejorar ${background.abilityOptions.map(k => ABILITY_LABELS[k]).join(', ')}.`
      );
    }
    if (!Number.isInteger(val) || val < 1 || val > 2) {
      errors.push(`Cada bono de trasfondo debe ser +1 o +2 (recibido +${val} en ${ABILITY_LABELS[key]}).`);
    }
    if (baseAbilities[key] + val > 20) {
      errors.push(`El bono de trasfondo en ${ABILITY_LABELS[key]} no puede superar 20.`);
    }
  }

  const valuesSorted = nonZeroEntries.map(([, v]) => v).sort((a, b) => b - a);
  const isTwoOne = valuesSorted.length === 2 && valuesSorted[0] === 2 && valuesSorted[1] === 1;
  const isOneOneOne = valuesSorted.length === 3 && valuesSorted.every(v => v === 1);

  if (!isTwoOne && !isOneOneOne) {
    errors.push('Los bonos del trasfondo deben distribuirse como +2/+1 en dos características distintas o +1/+1/+1 en las tres permitidas.');
  }

  return errors;
}
