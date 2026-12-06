import { ArrowUpRight, CheckCircle2, Dices, AlertCircle } from 'lucide-react';
import { CompendiumBootstrap, StepErrorsMap, WizardStepKey } from '../../types/api';
import { WIZARD_STEPS } from './wizardMeta';

interface StepIdentityProps {
  compendium: CompendiumBootstrap;
  name: string;
  onChangeName: (v: string) => void;
  alignment: string;
  onChangeAlignment: (v: string) => void;
  trinket: string;
  onChangeTrinket: (v: string) => void;
  onRollTrinket: () => void;
  appearance: string;
  onChangeAppearance: (v: string) => void;
  backstory: string;
  onChangeBackstory: (v: string) => void;
  stepErrors: StepErrorsMap;
  onJumpToStep: (step: WizardStepKey) => void;
  submitError: string | null;
}

export function StepIdentity({
  compendium,
  name,
  onChangeName,
  alignment,
  onChangeAlignment,
  trinket,
  onChangeTrinket,
  onRollTrinket,
  appearance,
  onChangeAppearance,
  backstory,
  onChangeBackstory,
  stepErrors,
  onJumpToStep,
  submitError,
}: StepIdentityProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Paso 7 · Identidad y Revisión Final
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Dale nombre y personalidad a tu aventurero, tira una bagatela oficial 1d100 y verifica que los 7 pasos estén en verde.
        </p>
      </div>

      {/* Name + Alignment */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
            Nombre del personaje *
          </label>
          <input
            type="text"
            value={name}
            onChange={e => onChangeName(e.target.value)}
            placeholder="Ej. Lyra Vientoestelar"
            className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
            Alineamiento
          </label>
          <select
            value={alignment}
            onChange={e => onChangeAlignment(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {compendium.alignments.map(a => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Trinket */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Bagatela oficial (opcional · 100 entradas)
          </label>
          <button
            type="button"
            onClick={onRollTrinket}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-200/80 dark:bg-indigo-500/20 dark:text-indigo-200"
          >
            <Dices className="h-3.5 w-3.5" />
            Tirar 1d100
          </button>
        </div>
        <input
          type="text"
          value={trinket}
          onChange={e => onChangeTrinket(e.target.value)}
          placeholder="Pulsa Tirar 1d100 o escribe un objeto misterioso..."
          className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Appearance & Backstory */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
            Apariencia
          </label>
          <textarea
            rows={3}
            value={appearance}
            onChange={e => onChangeAppearance(e.target.value)}
            placeholder="Rasgos físicos, vestimenta, cicatrices..."
            className="w-full rounded-xl border border-stone-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
            Personalidad / Historia
          </label>
          <textarea
            rows={3}
            value={backstory}
            onChange={e => onChangeBackstory(e.target.value)}
            placeholder="Motivaciones, vínculos y origen..."
            className="w-full rounded-xl border border-stone-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* 7-Step Final Checklist */}
      <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/85 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Verificación de los 7 pasos
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {WIZARD_STEPS.map(s => {
            const errs = stepErrors[s.key] || [];
            const ok = errs.length === 0 && (s.key !== 'identity' || name.trim().length > 0);
            return (
              <div
                key={s.key}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                  ok
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200'
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  {ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                  )}
                  {s.number}. {s.label}
                </span>
                {!ok && s.key !== 'identity' && (
                  <button
                    type="button"
                    onClick={() => onJumpToStep(s.key)}
                    className="inline-flex cursor-pointer items-center gap-0.5 text-[11px] font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                  >
                    Corregir
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {submitError && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200">
          {submitError}
        </div>
      )}
    </div>
  );
}
