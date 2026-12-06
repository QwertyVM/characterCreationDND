import { AbilityScores, FeatDefinition } from '../types/compendium';
import { ABILITY_LABELS } from './abilities';

export interface FeatEligibilityContext {
  targetTotalLevel: number;
  abilities: AbilityScores;
  existingFeatIds: string[];
  hasSpellcasting: boolean;
  hasFightingStyleFeature: boolean;
}

export function checkFeatEligibility(
  feat: FeatDefinition,
  ctx: FeatEligibilityContext
): { eligible: boolean; reason?: string } {
  if (!feat.repeatable && ctx.existingFeatIds.includes(feat.id)) {
    return { eligible: false, reason: 'Ya posees esta dote (no es repetible).' };
  }

  const pre = feat.prerequisites;
  if (!pre) return { eligible: true };

  if (pre.minLevel && ctx.targetTotalLevel < pre.minLevel) {
    return { eligible: false, reason: `Requiere nivel total ${pre.minLevel} o superior.` };
  }

  if (pre.requiresSpellcasting && !ctx.hasSpellcasting) {
    return { eligible: false, reason: 'Requiere el rasgo Lanzamiento de conjuros o Magia del pacto.' };
  }

  if (pre.requiresFightingStyle && !ctx.hasFightingStyleFeature) {
    return { eligible: false, reason: 'Requiere el rasgo Estilo de combate.' };
  }

  if (pre.abilitiesAny && pre.abilitiesAny.length > 0) {
    const meetsAny = pre.abilitiesAny.some(req => ctx.abilities[req.ability] >= req.min);
    if (!meetsAny) {
      const desc = pre.abilitiesAny.map(r => `${ABILITY_LABELS[r.ability]} ${r.min}+`).join(' o ');
      return { eligible: false, reason: `Requiere ${desc}.` };
    }
  }

  return { eligible: true };
}
