import crypto from 'crypto';
import { compendium } from '../compendium/repository';

export const XP_BY_LEVEL: Record<number, number> = {
  1: 0,
  2: 300,
  3: 900,
  4: 2700,
  5: 6500,
  6: 14000,
  7: 23000,
  8: 34000,
  9: 48000,
  10: 64000,
  11: 85000,
  12: 100000,
  13: 120000,
  14: 140000,
  15: 165000,
  16: 195000,
  17: 225000,
  18: 265000,
  19: 305000,
  20: 355000,
};

export function getProficiencyBonus(totalLevel: number): number {
  if (totalLevel <= 4) return 2;
  if (totalLevel <= 8) return 3;
  if (totalLevel <= 12) return 4;
  if (totalLevel <= 16) return 5;
  return 6;
}

export function getNextLevelXp(totalLevel: number): number | null {
  if (totalLevel < 20) return XP_BY_LEVEL[totalLevel + 1];
  // Dotes adicionales en nivel 20: +30,000 PX cada vez (p. 43)
  return 355000 + (totalLevel - 19) * 30000;
}

export function rollDie(sides: number): number {
  return crypto.randomInt(1, sides + 1);
}

export function roll4d6DropLowest(): { scores: number[]; details: { rolls: number[]; dropped: number; total: number }[] } {
  const details: { rolls: number[]; dropped: number; total: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const rolls = [rollDie(6), rollDie(6), rollDie(6), rollDie(6)];
    const sorted = [...rolls].sort((a, b) => a - b);
    const dropped = sorted[0];
    const total = sorted[1] + sorted[2] + sorted[3];
    details.push({ rolls, dropped, total });
  }
  const scores = details.map(d => d.total).sort((a, b) => b - a);
  return { scores, details };
}

export function rollTrinket(): { roll: number; text: string } {
  const list = compendium.data.trinkets;
  if (list.length === 0) return { roll: 1, text: 'Una moneda antigua de origen desconocido.' };
  const idx = crypto.randomInt(0, list.length);
  return list[idx];
}
