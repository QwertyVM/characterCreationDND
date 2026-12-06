import {
  AlertCircle,
  ArrowUpRight,
  Coins,
  Footprints,
  Heart,
  Scale,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  ABILITY_KEYS,
  ABILITY_SHORT,
  ComputedCharacterSheet,
  StepErrorsMap,
  WizardStepKey,
} from '../../types/api';
import { WIZARD_STEPS } from './wizardMeta';

interface LiveCharacterPreviewProps {
  name: string;
  className: string;
  speciesName: string;
  backgroundName: string;
  valid: boolean;
  stepErrors: StepErrorsMap;
  sheet: ComputedCharacterSheet | null;
  onJumpToStep: (step: WizardStepKey) => void;
}

export function LiveCharacterPreview({
  name,
  className,
  speciesName,
  backgroundName,
  valid,
  stepErrors,
  sheet,
  onJumpToStep,
}: LiveCharacterPreviewProps) {
  const pendingByStep = WIZARD_STEPS.map(s => ({
    step: s,
    errors: stepErrors[s.key] || [],
  })).filter(x => x.errors.length > 0);

  return (
    <div className="sticky top-20 rounded-2xl border border-stone-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-[#1B1F29]/95">
      <div className="flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Resumen en Vivo
          </h3>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            valid
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
          }`}
        >
          {valid ? 'Listo para forjar' : `${pendingByStep.reduce((a, b) => a + b.errors.length, 0)} pendientes`}
        </span>
      </div>

      {sheet && (
        <div className="mt-4 space-y-4">
          {/* Identity headline */}
          <div>
            <div className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {name.trim() || 'Aventurero sin nombre'}
            </div>
            <div className="mt-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-300">
              {className} Nv. 1 · {speciesName} · {backgroundName}
            </div>
          </div>

          {/* Primary combat KPIs */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-rose-200/70 bg-rose-50/70 p-2.5 dark:border-rose-400/20 dark:bg-rose-500/10">
              <Heart className="mx-auto h-3.5 w-3.5 text-rose-500 dark:text-rose-300" />
              <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {sheet.combat.maxHp}
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">PG Máx</div>
            </div>
            <div className="rounded-xl border border-sky-200/70 bg-sky-50/70 p-2.5 dark:border-sky-400/20 dark:bg-sky-500/10">
              <Shield className="mx-auto h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
              <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {sheet.combat.armorClass}
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">CA</div>
            </div>
            <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-2.5 dark:border-amber-400/20 dark:bg-amber-500/10">
              <Swords className="mx-auto h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {sheet.combat.initiative >= 0 ? `+${sheet.combat.initiative}` : sheet.combat.initiative}
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Iniciativa</div>
            </div>
          </div>

          {/* Secondary metrics strip (Speed, Gold, Weight) */}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-lg border border-stone-200/80 bg-[#FAF8F5] px-2 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center justify-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                <Footprints className="h-3 w-3 text-emerald-500" />
                {sheet.combat.speed} m
              </div>
              <div className="text-[9px] text-slate-500">Velocidad</div>
            </div>
            <div className="rounded-lg border border-stone-200/80 bg-[#FAF8F5] px-2 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center justify-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                <Coins className="h-3 w-3" />
                {sheet.inventory.goldGp} po
              </div>
              <div className="text-[9px] text-slate-500">Oro inicial</div>
            </div>
            <div className="rounded-lg border border-stone-200/80 bg-[#FAF8F5] px-2 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center justify-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                <Scale className="h-3 w-3 text-indigo-400" />
                {sheet.combat.totalWeightKg} kg
              </div>
              <div className="text-[9px] text-slate-500">de {sheet.combat.carryingCapacityKg} kg</div>
            </div>
          </div>

          {/* Mini 6 abilities */}
          <div className="grid grid-cols-6 gap-1.5 text-center">
            {ABILITY_KEYS.map(k => {
              const ab = sheet.abilities[k];
              return (
                <div
                  key={k}
                  className="rounded-lg border border-stone-200/80 bg-[#FAF8F5] py-1.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="text-[9px] font-bold text-slate-500 dark:text-slate-400">
                    {ABILITY_SHORT[k]}
                  </div>
                  <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {ab.modifier >= 0 ? `+${ab.modifier}` : ab.modifier}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{ab.score}</div>
                </div>
              );
            })}
          </div>

          {/* Passives */}
          <div className="flex items-center justify-between rounded-lg border border-stone-200/70 bg-[#FAF8F5] px-3 py-1.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <span>Percepción <strong>{sheet.combat.passivePerception}</strong></span>
            <span>Investigación <strong>{sheet.combat.passiveInvestigation}</strong></span>
            <span>Perspicacia <strong>{sheet.combat.passiveInsight}</strong></span>
          </div>

          {/* Feats */}
          {sheet.feats.length > 0 && (
            <div className="text-xs">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Dotes activas
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {sheet.feats.map((f, i) => (
                  <span
                    key={i}
                    className="rounded-lg border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800 dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-200"
                  >
                    {f.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clickable per-step pending validation checklist */}
      {pendingByStep.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-200/90 bg-amber-50/70 p-3 dark:border-amber-400/25 dark:bg-amber-500/10">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            Pendientes por paso
          </div>
          <div className="mt-2 space-y-2">
            {pendingByStep.map(({ step, errors }) => (
              <div key={step.key} className="text-[11px]">
                <button
                  type="button"
                  onClick={() => onJumpToStep(step.key)}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                >
                  Paso {step.number}: {step.label}
                  <ArrowUpRight className="h-3 w-3" />
                </button>
                <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-amber-900/90 dark:text-amber-200/85">
                  {errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
