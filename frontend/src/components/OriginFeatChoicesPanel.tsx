import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { ABILITY_NAMES, CompendiumBootstrap, SpellDto } from '../types/api';

export interface OriginFeatChoicesState {
  skilledSkills?: string[];
  skilledTools?: string[];
  musicianInstruments?: string[];
  crafterTools?: string[];
  magicInitiateAbility?: 'int' | 'wis' | 'cha';
  magicInitiateCantrips?: string[];
  magicInitiateSpell?: string;
}

interface OriginFeatChoicesPanelProps {
  featId: string;
  label: string;
  compendium: CompendiumBootstrap;
  value: OriginFeatChoicesState;
  onChange: (next: OriginFeatChoicesState) => void;
}

export function getMagicInitiateList(featId: string): string | null {
  if (featId === 'iniciado_en_la_magia_clerigo') return 'clerigo';
  if (featId === 'iniciado_en_la_magia_druida') return 'druida';
  if (featId === 'iniciado_en_la_magia_mago') return 'mago';
  return null;
}

export function OriginFeatChoicesPanel({
  featId,
  label,
  compendium,
  value,
  onChange,
}: OriginFeatChoicesPanelProps) {
  const spellListId = getMagicInitiateList(featId);
  const [pool, setPool] = useState<SpellDto[]>([]);

  useEffect(() => {
    if (!spellListId) {
      setPool([]);
      return;
    }
    api
      .searchSpells({ classId: spellListId, maxLevel: 1 })
      .then(list => setPool(list))
      .catch(() => setPool([]));
  }, [spellListId]);

  const toggleItem = (arr: string[], item: string, max: number) => {
    if (arr.includes(item)) return arr.filter(x => x !== item);
    if (arr.length < max) return [...arr, item];
    return arr;
  };

  if (featId === 'habilidoso') {
    const sk = value.skilledSkills || [];
    const tl = value.skilledTools || [];
    const total = sk.length + tl.length;
    const allTools = [
      ...compendium.tools.artisan,
      ...compendium.tools.musical,
      ...compendium.tools.gaming,
      ...compendium.tools.other,
    ];
    return (
      <div className="mt-4 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 space-y-3 dark:border-indigo-400/25 dark:bg-indigo-950/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            {label} — Dote Habilidoso
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              total === 3
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            {total} / 3 elegidas
          </span>
        </div>
        <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Habilidades:</div>
        <div className="flex flex-wrap gap-1.5">
          {compendium.skills.map(s => {
            const picked = sk.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (picked) {
                    onChange({ ...value, skilledSkills: sk.filter(x => x !== s.id) });
                  } else if (total < 3) {
                    onChange({ ...value, skilledSkills: [...sk, s.id] });
                  }
                }}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  picked
                    ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                    : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
        <div className="pt-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">O herramientas:</div>
        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
          {allTools.map(t => {
            const picked = tl.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  if (picked) {
                    onChange({ ...value, skilledTools: tl.filter(x => x !== t) });
                  } else if (total < 3) {
                    onChange({ ...value, skilledTools: [...tl, t] });
                  }
                }}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  picked
                    ? 'border-emerald-400 bg-emerald-100 text-emerald-900 dark:border-emerald-400/70 dark:bg-emerald-500/25 dark:text-emerald-100'
                    : 'border-stone-200 bg-white text-slate-600 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (featId === 'musico') {
    const pickedList = value.musicianInstruments || [];
    return (
      <div className="mt-4 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 space-y-2.5 dark:border-indigo-400/25 dark:bg-indigo-950/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            {label} — Dote Músico (3 instrumentos musicales)
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              pickedList.length === 3
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            {pickedList.length} / 3
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {compendium.tools.musical.map(inst => {
            const picked = pickedList.includes(inst);
            return (
              <button
                key={inst}
                type="button"
                onClick={() => onChange({ ...value, musicianInstruments: toggleItem(pickedList, inst, 3) })}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  picked
                    ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                    : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300'
                }`}
              >
                {inst}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (featId === 'fabricante') {
    const pickedList = value.crafterTools || [];
    return (
      <div className="mt-4 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 space-y-2.5 dark:border-indigo-400/25 dark:bg-indigo-950/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            {label} — Dote Fabricante (3 herramientas de artesano)
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              pickedList.length === 3
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            {pickedList.length} / 3
          </span>
        </div>
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
          {compendium.tools.artisan.map(tl => {
            const picked = pickedList.includes(tl);
            return (
              <button
                key={tl}
                type="button"
                onClick={() => onChange({ ...value, crafterTools: toggleItem(pickedList, tl, 3) })}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  picked
                    ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                    : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300'
                }`}
              >
                {tl}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (spellListId) {
    const cantrips = pool.filter(s => s.level === 0);
    const lvl1 = pool.filter(s => s.level === 1);
    const chosenCantrips = value.magicInitiateCantrips || [];
    const chosenSpell = value.magicInitiateSpell || '';
    const ability = value.magicInitiateAbility || (spellListId === 'mago' ? 'int' : 'wis');

    return (
      <div className="mt-4 rounded-xl border border-violet-200/80 bg-violet-50/50 p-4 space-y-3 dark:border-violet-400/25 dark:bg-violet-950/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-violet-900 dark:text-violet-200">
            {label} — Iniciado en la magia ({spellListId})
          </span>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Aptitud:</span>
            {(['int', 'wis', 'cha'] as const).map(ab => (
              <button
                key={ab}
                type="button"
                onClick={() => onChange({ ...value, magicInitiateAbility: ab })}
                className={`cursor-pointer rounded-md border px-2 py-0.5 font-semibold transition ${
                  ability === ab
                    ? 'border-violet-400 bg-violet-100 text-violet-900 dark:border-violet-400 dark:bg-violet-500/25 dark:text-violet-100'
                    : 'border-stone-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {ABILITY_NAMES[ab].slice(0, 3).toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
            2 Trucos ({chosenCantrips.length} / 2):
          </div>
          <div className="grid max-h-32 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
            {cantrips.map(c => {
              const picked = chosenCantrips.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      magicInitiateAbility: ability,
                      magicInitiateCantrips: toggleItem(chosenCantrips, c.id, 2),
                    })
                  }
                  className={`cursor-pointer truncate rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
                    picked
                      ? 'border-violet-400 bg-violet-100 text-violet-900 dark:border-violet-400/70 dark:bg-violet-500/25 dark:text-violet-100'
                      : 'border-stone-200 bg-white text-slate-700 hover:border-violet-300 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300">
            1 Conjuro de Nivel 1 (1/descanso largo sin espacio):
          </label>
          <select
            value={chosenSpell}
            onChange={e =>
              onChange({ ...value, magicInitiateAbility: ability, magicInitiateSpell: e.target.value })
            }
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-violet-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="">— Selecciona un conjuro de nivel 1 —</option>
            {lvl1.map(sp => (
              <option key={sp.id} value={sp.id}>
                {sp.name} ({sp.school})
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return null;
}
