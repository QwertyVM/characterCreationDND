import { Dices, Sparkles } from 'lucide-react';
import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  AbilityKey,
  AbilityScores,
  CompendiumBootstrap,
} from '../../types/api';

const STANDARD_VALUES = [15, 14, 13, 12, 10, 8];
const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

interface StepAbilitiesProps {
  selectedClass: CompendiumBootstrap['classes'][number];
  selectedBg: CompendiumBootstrap['backgrounds'][number];
  abilityMethod: 'standard_array' | 'point_buy' | 'rolled';
  onChangeAbilityMethod: (m: 'standard_array' | 'point_buy' | 'rolled') => void;
  baseAbilities: AbilityScores;
  onChangeBaseAbilities: (next: AbilityScores) => void;
  backgroundBonuses: Partial<Record<AbilityKey, number>>;
  bgAbilityMode: '2-1' | '1-1-1';
  onChangeBgAbilityMode: (m: '2-1' | '1-1-1') => void;
  bgPlus2: AbilityKey;
  onChangeBgPlus2: (k: AbilityKey) => void;
  bgPlus1: AbilityKey;
  onChangeBgPlus1: (k: AbilityKey) => void;
  rolledPool: number[] | null;
  rolling: boolean;
  onRollAbilities: () => void;
}

export function StepAbilities({
  selectedClass,
  selectedBg,
  abilityMethod,
  onChangeAbilityMethod,
  baseAbilities,
  onChangeBaseAbilities,
  backgroundBonuses,
  bgAbilityMode,
  onChangeBgAbilityMode,
  bgPlus2,
  onChangeBgPlus2,
  bgPlus1,
  onChangeBgPlus1,
  rolledPool,
  rolling,
  onRollAbilities,
}: StepAbilitiesProps) {
  const pointBuyUsed = ABILITY_KEYS.reduce((acc, k) => acc + (POINT_BUY_COSTS[baseAbilities[k]] ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Paso 4 · Puntuaciones de Característica
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Asigna tus 6 puntuaciones base y distribuye los bonos de <strong>{selectedBg.name}</strong> (máximo 20).
        </p>
      </div>

      {/* Generation Method Tabs */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          { id: 'standard_array' as const, title: 'Conjunto estándar', desc: '15, 14, 13, 12, 10, 8' },
          { id: 'point_buy' as const, title: 'Compra de puntos', desc: '27 puntos (rango 8–15)' },
          { id: 'rolled' as const, title: 'Tirar 4d6', desc: 'Descarta el menor (servidor)' },
        ].map(m => {
          const active = abilityMethod === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onChangeAbilityMethod(m.id);
                if (m.id === 'standard_array') onChangeBaseAbilities(selectedClass.recommendedStandardArray);
                if (m.id === 'point_buy')
                  onChangeBaseAbilities({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
              }}
              className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-indigo-400 bg-indigo-50/85 shadow-xs dark:border-indigo-400/70 dark:bg-indigo-500/15'
                  : 'border-stone-200/90 bg-[#FAF8F5]/70 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/50'
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{m.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{m.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Contextual Helper Bar */}
      {abilityMethod === 'standard_array' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
          <span className="text-slate-600 dark:text-slate-300">
            Al elegir un valor ya usado, se intercambia automáticamente con la otra característica.
          </span>
          <button
            type="button"
            onClick={() => onChangeBaseAbilities(selectedClass.recommendedStandardArray)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-100 px-3 py-1.5 font-semibold text-indigo-800 transition hover:bg-indigo-200/80 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sugerencia para {selectedClass.name}
          </button>
        </div>
      )}

      {abilityMethod === 'point_buy' && (
        <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
          <span className="text-slate-600 dark:text-slate-300">Presupuesto de compra de puntos:</span>
          <span
            className={`rounded-full px-3 py-0.5 text-xs font-bold ${
              pointBuyUsed > 27
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                : pointBuyUsed === 27
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            {27 - pointBuyUsed} / 27 restantes
          </span>
        </div>
      )}

      {abilityMethod === 'rolled' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-slate-600 dark:text-slate-300">
            {rolledPool
              ? `Última tirada (backend): ${rolledPool.join(', ')}`
              : 'Lanza 4d6 (descartando el menor) × 6 directamente en el servidor.'}
          </div>
          <button
            type="button"
            onClick={onRollAbilities}
            disabled={rolling}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-1.5 font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50 dark:bg-indigo-400 dark:text-slate-950"
          >
            <Dices className="h-4 w-4" />
            {rolling ? 'Tirando...' : 'Tirar 4d6 en servidor'}
          </button>
        </div>
      )}

      {/* Background Bonus Distributor */}
      <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
              Bonos de Trasfondo ({selectedBg.name})
            </h3>
            <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
              Características permitidas: {selectedBg.abilityOptions.map(a => ABILITY_NAMES[a]).join(', ')}
            </p>
          </div>
          <div className="flex gap-1.5">
            {(['2-1', '1-1-1'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeBgAbilityMode(mode)}
                className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                  bgAbilityMode === mode
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100'
                    : 'border-stone-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {mode === '2-1' ? '+2 / +1' : '+1 / +1 / +1'}
              </button>
            ))}
          </div>
        </div>

        {bgAbilityMode === '2-1' && (
          <div className="mt-3 flex flex-wrap gap-4 text-xs">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Asignar +2 a:
              </label>
              <select
                value={bgPlus2}
                onChange={e => {
                  const next2 = e.target.value as AbilityKey;
                  onChangeBgPlus2(next2);
                  if (next2 === bgPlus1) {
                    const alt = selectedBg.abilityOptions.find(a => a !== next2)!;
                    onChangeBgPlus1(alt);
                  }
                }}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-slate-800 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {selectedBg.abilityOptions.map(a => (
                  <option key={a} value={a}>
                    {ABILITY_NAMES[a]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Asignar +1 a:
              </label>
              <select
                value={bgPlus1}
                onChange={e => onChangeBgPlus1(e.target.value as AbilityKey)}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-slate-800 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {selectedBg.abilityOptions
                  .filter(a => a !== bgPlus2)
                  .map(a => (
                    <option key={a} value={a}>
                      {ABILITY_NAMES[a]}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 6 Ability Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ABILITY_KEYS.map(key => {
          const base = baseAbilities[key];
          const bonus = backgroundBonuses[key] || 0;
          const finalScore = base + bonus;
          const mod = Math.floor((finalScore - 10) / 2);
          const isPrimary = selectedClass.primaryAbilities.includes(key);
          const overCap = finalScore > 20;

          return (
            <div
              key={key}
              className={`rounded-2xl border p-4 transition ${
                overCap
                  ? 'border-rose-400 bg-rose-50/70 dark:border-rose-500/60 dark:bg-rose-950/30'
                  : isPrimary
                    ? 'border-indigo-300/90 bg-indigo-50/45 dark:border-indigo-400/35 dark:bg-indigo-500/10'
                    : 'border-stone-200/90 bg-[#FAF8F5]/75 dark:border-slate-800 dark:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  {ABILITY_NAMES[key]}
                </span>
                {isPrimary && (
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] font-bold text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200">
                    Principal
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                {abilityMethod === 'standard_array' ? (
                  <select
                    value={base}
                    onChange={e => {
                      const newVal = Number(e.target.value);
                      const next = { ...baseAbilities };
                      const otherKey = ABILITY_KEYS.find(k => k !== key && next[k] === newVal);
                      if (otherKey) next[otherKey] = base;
                      next[key] = newVal;
                      onChangeBaseAbilities(next);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-base font-bold text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {STANDARD_VALUES.map(v => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeBaseAbilities({
                          ...baseAbilities,
                          [key]: Math.max(abilityMethod === 'point_buy' ? 8 : 3, base - 1),
                        })
                      }
                      className="h-7 w-7 cursor-pointer rounded-lg border border-stone-200 bg-white text-sm font-bold text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      −
                    </button>
                    <span className="w-7 text-center text-base font-bold text-slate-900 dark:text-slate-100">
                      {base}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeBaseAbilities({
                          ...baseAbilities,
                          [key]: Math.min(abilityMethod === 'point_buy' ? 15 : 18, base + 1),
                        })
                      }
                      className="h-7 w-7 cursor-pointer rounded-lg border border-stone-200 bg-white text-sm font-bold text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      +
                    </button>
                  </div>
                )}

                <div className="text-right">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Total <strong className="text-slate-900 dark:text-slate-100">{finalScore}</strong>
                    {bonus > 0 && (
                      <span className="ml-1 font-semibold text-emerald-600 dark:text-emerald-300">
                        (+{bonus})
                      </span>
                    )}
                  </div>
                  <div className="text-xl font-bold text-indigo-600 dark:text-indigo-300">
                    {mod >= 0 ? `+${mod}` : mod}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
