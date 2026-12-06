import { useMemo, useState } from 'react';
import { Globe, Search } from 'lucide-react';
import { ABILITY_SHORT, CompendiumBootstrap } from '../../types/api';
import {
  OriginFeatChoicesPanel,
  OriginFeatChoicesState,
} from '../OriginFeatChoicesPanel';

interface StepBackgroundProps {
  compendium: CompendiumBootstrap;
  backgroundId: string;
  onSelectBackground: (id: string) => void;
  bgToolChoice: string;
  onChangeBgToolChoice: (v: string) => void;
  bgOriginFeatChoices: OriginFeatChoicesState;
  onChangeBgOriginFeatChoices: (v: OriginFeatChoicesState) => void;
  extraLanguages: string[];
  onChangeExtraLanguages: (next: string[]) => void;
  duplicateSkillsNeeded: number;
  uniqueBaseSkills: Set<string>;
  replacementSkills: string[];
  onChangeReplacementSkills: (next: string[]) => void;
  duplicateToolsNeeded: number;
  uniqueToolsSoFar: Set<string>;
  replacementTools: string[];
  onChangeReplacementTools: (next: string[]) => void;
}

function toggleArray(list: string[], id: string, max: number): string[] {
  if (list.includes(id)) return list.filter(x => x !== id);
  if (list.length < max) return [...list, id];
  return list;
}

export function StepBackground({
  compendium,
  backgroundId,
  onSelectBackground,
  bgToolChoice,
  onChangeBgToolChoice,
  bgOriginFeatChoices,
  onChangeBgOriginFeatChoices,
  extraLanguages,
  onChangeExtraLanguages,
  duplicateSkillsNeeded,
  uniqueBaseSkills,
  replacementSkills,
  onChangeReplacementSkills,
  duplicateToolsNeeded,
  uniqueToolsSoFar,
  replacementTools,
  onChangeReplacementTools,
}: StepBackgroundProps) {
  const [query, setQuery] = useState('');

  const selectedBg = useMemo(
    () => compendium.backgrounds.find(b => b.id === backgroundId)!,
    [compendium.backgrounds, backgroundId]
  );

  const filteredBgs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return compendium.backgrounds;
    return compendium.backgrounds.filter(
      b =>
        b.name.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q) ||
        b.abilityOptions.some(a => ABILITY_SHORT[a].toLowerCase().includes(q))
    );
  }, [compendium.backgrounds, query]);

  const originFeat = compendium.feats.find(f => f.id === selectedBg.originFeatId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Paso 3 · Trasfondo e Idiomas
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tu trasfondo otorga tus 3 características mejorables, una Dote de origen, 2 habilidades y una herramienta.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Filtrar trasfondo o stat..."
            className="w-48 rounded-xl border border-stone-200 bg-[#FAF8F5] py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* 16 Backgrounds Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {filteredBgs.map(bg => {
          const active = bg.id === backgroundId;
          const featName = compendium.feats.find(f => f.id === bg.originFeatId)?.name;
          return (
            <button
              key={bg.id}
              type="button"
              onClick={() => onSelectBackground(bg.id)}
              className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-indigo-400 bg-indigo-50/80 shadow-xs dark:border-indigo-400/70 dark:bg-indigo-500/15'
                  : 'border-stone-200/90 bg-[#FAF8F5]/70 hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{bg.name}</div>
              <div className="mt-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                {bg.abilityOptions.map(a => ABILITY_SHORT[a]).join(' · ')}
              </div>
              {featName && (
                <div className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {featName}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Background Details */}
      <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/80 p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900/60">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {selectedBg.name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{selectedBg.summary}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200/80 bg-white/85 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-semibold uppercase text-slate-400">Dote de origen</div>
            <div className="mt-1 font-bold text-indigo-700 dark:text-indigo-300">{originFeat?.name}</div>
          </div>
          <div className="rounded-xl border border-stone-200/80 bg-white/85 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-semibold uppercase text-slate-400">Habilidades</div>
            <div className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
              {selectedBg.skills.map(sid => compendium.skills.find(s => s.id === sid)?.name).join(', ')}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200/80 bg-white/85 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-semibold uppercase text-slate-400">Herramienta</div>
            <div className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
              {selectedBg.toolProficiency.fixed || bgToolChoice || selectedBg.toolProficiency.label}
            </div>
          </div>
        </div>

        {selectedBg.toolProficiency.chooseFromCategory && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
              {selectedBg.toolProficiency.label}:
            </label>
            <select
              value={bgToolChoice}
              onChange={e => onChangeBgToolChoice(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {compendium.tools[selectedBg.toolProficiency.chooseFromCategory].map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}

        <OriginFeatChoicesPanel
          featId={selectedBg.originFeatId}
          label={`Trasfondo (${selectedBg.name})`}
          compendium={compendium}
          value={bgOriginFeatChoices}
          onChange={onChangeBgOriginFeatChoices}
        />

        {/* Dynamic PHB 2024 Duplicate Skill Replacement */}
        {duplicateSkillsNeeded > 0 && (
          <div className="rounded-xl border border-amber-300/80 bg-amber-50/75 p-4 dark:border-amber-400/30 dark:bg-amber-500/10">
            <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Regla PHB 2024 · Reemplazo de habilidad duplicada ({replacementSkills.length} / {duplicateSkillsNeeded})
            </div>
            <p className="mt-0.5 text-[11px] text-amber-800/90 dark:text-amber-200/80">
              Una habilidad de tu trasfondo coincide con tu clase o especie: elige otra habilidad libre.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {compendium.skills
                .filter(s => !uniqueBaseSkills.has(s.id))
                .map(s => {
                  const picked = replacementSkills.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        onChangeReplacementSkills(toggleArray(replacementSkills, s.id, duplicateSkillsNeeded))
                      }
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        picked
                          ? 'border-amber-500 bg-amber-200/80 text-amber-950 dark:border-amber-400 dark:bg-amber-400/25 dark:text-amber-100'
                          : 'border-stone-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Dynamic PHB 2024 Duplicate Tool Replacement */}
        {duplicateToolsNeeded > 0 && (
          <div className="rounded-xl border border-amber-300/80 bg-amber-50/75 p-4 dark:border-amber-400/30 dark:bg-amber-500/10">
            <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Regla PHB 2024 · Reemplazo de herramienta duplicada ({replacementTools.length} / {duplicateToolsNeeded})
            </div>
            <p className="mt-0.5 text-[11px] text-amber-800/90 dark:text-amber-200/80">
              Tu trasfondo y tu clase otorgan la misma herramienta: elige otra herramienta en su lugar.
            </p>
            <div className="mt-2.5 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {[
                ...compendium.tools.artisan,
                ...compendium.tools.musical,
                ...compendium.tools.gaming,
                ...compendium.tools.other,
              ]
                .filter(t => !uniqueToolsSoFar.has(t))
                .map(t => {
                  const picked = replacementTools.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        onChangeReplacementTools(toggleArray(replacementTools, t, duplicateToolsNeeded))
                      }
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        picked
                          ? 'border-amber-500 bg-amber-200/80 text-amber-950 dark:border-amber-400 dark:bg-amber-400/25 dark:text-amber-100'
                          : 'border-stone-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Languages */}
      <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/80 p-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-emerald-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Idiomas iniciales (Común + {extraLanguages.length} / 2 estándar)
            </h3>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg border border-emerald-300 bg-emerald-100/80 px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200">
            Común (fijo)
          </span>
          {compendium.languages.standard
            .filter(l => l !== 'Común')
            .map(lang => {
              const selected = extraLanguages.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeExtraLanguages(toggleArray(extraLanguages, lang, 2))}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/20 dark:text-indigo-100'
                      : 'border-stone-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
