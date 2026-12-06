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
      <div className="mt-3 rounded-lg border border-amber-500/25 bg-stone-900/70 p-3 space-y-2.5">
        <div className="text-xs font-semibold text-amber-200">
          {label} — Habilidoso: elige 3 competencias ({total} / 3)
        </div>
        <div className="text-[11px] text-stone-400">Habilidades:</div>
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
                className={`cursor-pointer rounded border px-2 py-1 text-[11px] ${
                  picked
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-stone-700 bg-stone-950 text-stone-300'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-stone-400 pt-1">O herramientas:</div>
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
                className={`cursor-pointer rounded border px-2 py-1 text-[11px] ${
                  picked
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : 'border-stone-700 bg-stone-950 text-stone-400'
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
      <div className="mt-3 rounded-lg border border-amber-500/25 bg-stone-900/70 p-3 space-y-2">
        <div className="text-xs font-semibold text-amber-200">
          {label} — Músico: elige 3 instrumentos musicales ({pickedList.length} / 3)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {compendium.tools.musical.map(inst => {
            const picked = pickedList.includes(inst);
            return (
              <button
                key={inst}
                type="button"
                onClick={() =>
                  onChange({ ...value, musicianInstruments: toggleItem(pickedList, inst, 3) })
                }
                className={`cursor-pointer rounded border px-2 py-1 text-[11px] ${
                  picked
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-stone-700 bg-stone-950 text-stone-300'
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
      <div className="mt-3 rounded-lg border border-amber-500/25 bg-stone-900/70 p-3 space-y-2">
        <div className="text-xs font-semibold text-amber-200">
          {label} — Fabricante: elige 3 herramientas de artesano ({pickedList.length} / 3)
        </div>
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
          {compendium.tools.artisan.map(tl => {
            const picked = pickedList.includes(tl);
            return (
              <button
                key={tl}
                type="button"
                onClick={() =>
                  onChange({ ...value, crafterTools: toggleItem(pickedList, tl, 3) })
                }
                className={`cursor-pointer rounded border px-2 py-1 text-[11px] ${
                  picked
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-stone-700 bg-stone-950 text-stone-300'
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
      <div className="mt-3 rounded-lg border border-indigo-500/30 bg-indigo-950/20 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-indigo-200">
            {label} — Iniciado en la magia ({spellListId})
          </span>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-stone-400">Aptitud:</span>
            {(['int', 'wis', 'cha'] as const).map(ab => (
              <button
                key={ab}
                type="button"
                onClick={() => onChange({ ...value, magicInitiateAbility: ab })}
                className={`cursor-pointer rounded border px-2 py-0.5 font-semibold ${
                  ability === ab
                    ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
                    : 'border-stone-700 bg-stone-900 text-stone-400'
                }`}
              >
                {ABILITY_NAMES[ab].slice(0, 3).toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-[11px] text-stone-300">
            2 Trucos ({chosenCantrips.length} / 2):
          </div>
          <div className="grid max-h-28 grid-cols-2 gap-1 overflow-y-auto pr-1 sm:grid-cols-3">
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
                  className={`cursor-pointer truncate rounded border px-2 py-1 text-left text-[11px] ${
                    picked
                      ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
                      : 'border-stone-800 bg-stone-950 text-stone-300'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1 text-[11px] text-stone-300">1 Conjuro de Nivel 1:</div>
          <select
            value={chosenSpell}
            onChange={e =>
              onChange({ ...value, magicInitiateAbility: ability, magicInitiateSpell: e.target.value })
            }
            className="w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-100"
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
