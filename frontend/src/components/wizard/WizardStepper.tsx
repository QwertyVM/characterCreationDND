import { Check } from 'lucide-react';
import { StepErrorsMap, WizardStepKey } from '../../types/api';
import { WIZARD_STEPS } from './wizardMeta';

interface WizardStepperProps {
  currentStep: WizardStepKey;
  stepErrors: StepErrorsMap;
  visitedSteps: Set<WizardStepKey>;
  onSelectStep: (step: WizardStepKey) => void;
}

export function WizardStepper({
  currentStep,
  stepErrors,
  visitedSteps,
  onSelectStep,
}: WizardStepperProps) {
  const completedCount = WIZARD_STEPS.filter(
    s => (stepErrors[s.key]?.length || 0) === 0 && (s.key !== 'identity' || visitedSteps.has('identity'))
  ).length;
  const progressPct = Math.round((completedCount / WIZARD_STEPS.length) * 100);

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-3 shadow-xs backdrop-blur-sm dark:border-slate-800 dark:bg-[#1B1F29]/90">
      <div className="mb-2.5 flex items-center justify-between px-1 text-[11px]">
        <span className="font-semibold text-slate-600 dark:text-slate-300">
          Progreso de creación
        </span>
        <span className="font-semibold text-indigo-600 dark:text-indigo-300">
          {completedCount} / {WIZARD_STEPS.length} pasos listos ({progressPct}%)
        </span>
      </div>

      {/* Progress track */}
      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 7 interactive step pills */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
        {WIZARD_STEPS.map(s => {
          const isCurrent = s.key === currentStep;
          const errCount = stepErrors[s.key]?.length || 0;
          const isOk = errCount === 0 && (s.key !== 'identity' || visitedSteps.has('identity'));

          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onSelectStep(s.key)}
              className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition ${
                isCurrent
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-900 shadow-xs dark:border-indigo-400/70 dark:bg-indigo-500/20 dark:text-indigo-100'
                  : isOk
                    ? 'border-emerald-200/80 bg-emerald-50/60 text-emerald-900 hover:border-emerald-300 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200'
                    : errCount > 0
                      ? 'border-amber-200/90 bg-amber-50/70 text-amber-900 hover:border-amber-300 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200'
                      : 'border-stone-200/80 bg-[#FAF8F5] text-slate-600 hover:border-stone-300 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    isCurrent
                      ? 'bg-indigo-500 text-white dark:bg-indigo-400 dark:text-slate-950'
                      : isOk
                        ? 'bg-emerald-500 text-white dark:bg-emerald-400 dark:text-slate-950'
                        : errCount > 0
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-stone-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {isOk && !isCurrent ? <Check className="h-3 w-3" /> : s.number}
                </span>
                <span className="truncate">{s.shortLabel}</span>
              </span>
              {errCount > 0 && (
                <span className="shrink-0 rounded-full bg-amber-200/90 px-1.5 py-0.5 text-[10px] font-bold text-amber-950 dark:bg-amber-400/25 dark:text-amber-200">
                  {errCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
