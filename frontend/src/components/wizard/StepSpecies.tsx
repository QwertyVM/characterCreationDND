import { useMemo } from 'react';
import { Eye, Footprints } from 'lucide-react';
import { ABILITY_NAMES, CompendiumBootstrap } from '../../types/api';
import {
  OriginFeatChoicesPanel,
  OriginFeatChoicesState,
} from '../OriginFeatChoicesPanel';

interface StepSpeciesProps {
  compendium: CompendiumBootstrap;
  speciesId: string;
  onSelectSpecies: (id: string) => void;
  speciesSize: 'Pequeño' | 'Mediano';
  onChangeSpeciesSize: (s: 'Pequeño' | 'Mediano') => void;
  speciesLineage: string;
  onChangeSpeciesLineage: (v: string) => void;
  speciesSpellAbility: 'int' | 'wis' | 'cha';
  onChangeSpeciesSpellAbility: (v: 'int' | 'wis' | 'cha') => void;
  speciesExtraSkill: string;
  onChangeSpeciesExtraSkill: (v: string) => void;
  speciesExtraFeatId: string;
  onChangeSpeciesExtraFeatId: (v: string) => void;
  speciesExtraFeatChoices: OriginFeatChoicesState;
  onChangeSpeciesExtraFeatChoices: (v: OriginFeatChoicesState) => void;
  backgroundOriginFeatId: string;
}

export function StepSpecies({
  compendium,
  speciesId,
  onSelectSpecies,
  speciesSize,
  onChangeSpeciesSize,
  speciesLineage,
  onChangeSpeciesLineage,
  speciesSpellAbility,
  onChangeSpeciesSpellAbility,
  speciesExtraSkill,
  onChangeSpeciesExtraSkill,
  speciesExtraFeatId,
  onChangeSpeciesExtraFeatId,
  speciesExtraFeatChoices,
  onChangeSpeciesExtraFeatChoices,
  backgroundOriginFeatId,
}: StepSpeciesProps) {
  const selectedSpecies = useMemo(
    () => compendium.species.find(s => s.id === speciesId)!,
    [compendium.species, speciesId]
  );

  const lineageChoice = selectedSpecies.choices?.find(c => c.id === 'lineage');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Paso 2 · Elige tu Especie
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          En D&amp;D 2024 tu especie define velocidad, tamaño, visión, linaje y rasgos innatos (sin restringir tus características).
        </p>
      </div>

      {/* 10 Official Species Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {compendium.species.map(sp => {
          const active = sp.id === speciesId;
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => onSelectSpecies(sp.id)}
              className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-indigo-400 bg-indigo-50/80 shadow-xs dark:border-indigo-400/70 dark:bg-indigo-500/15'
                  : 'border-stone-200/90 bg-[#FAF8F5]/70 hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
              }`}
            >
              <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {sp.name}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-0.5">
                  <Footprints className="h-3 w-3 text-emerald-500" />
                  {sp.speed}m
                </span>
                {sp.darkvision > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <Eye className="h-3 w-3 text-indigo-400" />
                    {sp.darkvision}m
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Species Details & Choices */}
      <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/80 p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200/80 pb-3 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {selectedSpecies.name}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{selectedSpecies.summary}</p>
          </div>
          {selectedSpecies.sizeOptions.length > 1 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tamaño:</span>
              {selectedSpecies.sizeOptions.map(sz => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChangeSpeciesSize(sz)}
                  className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    speciesSize === sz
                      ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                      : 'border-stone-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Lineage / Ancestry Cards */}
        {lineageChoice && (
          <div>
            <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              {lineageChoice.label}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {lineageChoice.options?.map(opt => {
                const active = speciesLineage === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSpeciesLineage(opt.id)}
                    className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition ${
                      active
                        ? 'border-indigo-400 bg-indigo-100/75 dark:border-indigo-400/70 dark:bg-indigo-500/20'
                        : 'border-stone-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-slate-100">{opt.name}</div>
                    {opt.description && (
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {opt.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Innate Spellcasting Ability (Elf, Gnome, Tiefling) */}
        {selectedSpecies.innateSpellcasting?.chooseAbility && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-200/80 bg-violet-50/50 px-4 py-3 dark:border-violet-400/25 dark:bg-violet-950/20">
            <span className="text-xs font-semibold text-violet-900 dark:text-violet-200">
              Aptitud mágica innata de {selectedSpecies.name}:
            </span>
            <div className="flex gap-1.5">
              {(['int', 'wis', 'cha'] as const).map(ab => (
                <button
                  key={ab}
                  type="button"
                  onClick={() => onChangeSpeciesSpellAbility(ab)}
                  className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    speciesSpellAbility === ab
                      ? 'border-violet-400 bg-violet-100 text-violet-900 dark:border-violet-400 dark:bg-violet-500/25 dark:text-violet-100'
                      : 'border-stone-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {ABILITY_NAMES[ab]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Elf / Human extra skill */}
        {(selectedSpecies.id === 'humano' || selectedSpecies.id === 'elfo') && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
              {selectedSpecies.id === 'humano'
                ? 'Habilidoso — 1 habilidad adicional a tu elección:'
                : 'Sentidos agudos — elige 1 habilidad:'}
            </label>
            <select
              value={speciesExtraSkill}
              onChange={e => onChangeSpeciesExtraSkill(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {(selectedSpecies.id === 'elfo'
                ? compendium.skills.filter(s => ['perception', 'insight', 'survival'].includes(s.id))
                : compendium.skills
              ).map(sk => (
                <option key={sk.id} value={sk.id}>
                  {sk.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Human Versatile 2nd Origin Feat */}
        {selectedSpecies.id === 'humano' && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
              Versátil — 2ª Dote de Origen:
            </label>
            <select
              value={speciesExtraFeatId}
              onChange={e => {
                onChangeSpeciesExtraFeatId(e.target.value);
                onChangeSpeciesExtraFeatChoices({});
              }}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {compendium.feats
                .filter(f => f.category === 'origin' && (f.repeatable || f.id !== backgroundOriginFeatId))
                .map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.summary.slice(0, 95)}
                  </option>
                ))}
            </select>
            <OriginFeatChoicesPanel
              featId={speciesExtraFeatId}
              label="Humano (Versátil)"
              compendium={compendium}
              value={speciesExtraFeatChoices}
              onChange={onChangeSpeciesExtraFeatChoices}
            />
          </div>
        )}

        {/* Traits */}
        <div className="border-t border-stone-200/80 pt-3 dark:border-slate-800">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Rasgos de especie
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {selectedSpecies.traits.map(tr => (
              <div
                key={tr.name}
                className="rounded-lg border border-stone-200/70 bg-white/80 p-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-950/50"
              >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{tr.name}:</span>{' '}
                <span className="text-slate-600 dark:text-slate-400">{tr.summary}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
