import { useState } from 'react';
import { BookOpen, CheckCircle2, Search, Sparkles } from 'lucide-react';
import {
  ABILITY_NAMES,
  CompendiumBootstrap,
  ComputedCharacterSheet,
  SpellDto,
} from '../../types/api';

interface StepSpellsProps {
  selectedClass: CompendiumBootstrap['classes'][number];
  classOrder: string;
  classSpellsPool: SpellDto[];
  cantripsAdded: string[];
  onChangeCantripsAdded: (next: string[]) => void;
  spellbookAdded: string[];
  onChangeSpellbookAdded: (next: string[]) => void;
  spellsAdded: string[];
  onChangeSpellsAdded: (next: string[]) => void;
  previewSheet: ComputedCharacterSheet | null;
}

function toggleArray(list: string[], id: string, max: number): string[] {
  if (list.includes(id)) return list.filter(x => x !== id);
  if (list.length < max) return [...list, id];
  return list;
}

export function StepSpells({
  selectedClass,
  classOrder,
  classSpellsPool,
  cantripsAdded,
  onChangeCantripsAdded,
  spellbookAdded,
  onChangeSpellbookAdded,
  spellsAdded,
  onChangeSpellsAdded,
  previewSheet,
}: StepSpellsProps) {
  const [spellSearch, setSpellSearch] = useState('');

  const requiredCantrips =
    (selectedClass.spellcasting?.cantripsByLevel?.[0] || 0) +
    ((selectedClass.id === 'clerigo' && classOrder === 'taumaturgo') ||
    (selectedClass.id === 'druida' && classOrder === 'mago_druida')
      ? 1
      : 0);
  const requiredPreparedSpells = selectedClass.spellcasting?.preparedSpellsByLevel?.[0] || 0;
  const needsClassSpells = requiredCantrips > 0 || requiredPreparedSpells > 0;

  const filteredCantrips = classSpellsPool.filter(
    s => s.level === 0 && (!spellSearch || s.name.toLowerCase().includes(spellSearch.toLowerCase()))
  );
  const filteredLevel1Spells = classSpellsPool.filter(
    s => s.level === 1 && (!spellSearch || s.name.toLowerCase().includes(spellSearch.toLowerCase()))
  );

  const innateGroups = previewSheet?.spellcasting.innateGroups || [];
  const alwaysPreparedNote =
    selectedClass.id === 'druida'
      ? 'Druídico: tienes siempre preparado Hablar con los animales (no consume tu límite de preparados).'
      : selectedClass.id === 'explorador'
        ? 'Enemigo predilecto: tienes siempre preparado Marca del cazador (no consume tu límite de preparados).'
        : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Paso 5 · Magia y Conjuros
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {needsClassSpells
              ? `Elige los trucos y conjuros iniciales de ${selectedClass.name}.`
              : `${selectedClass.name} no requiere elegir conjuros de clase en Nivel 1.`}
          </p>
        </div>

        {needsClassSpells && (
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={spellSearch}
              onChange={e => setSpellSearch(e.target.value)}
              placeholder="Filtrar por nombre..."
              className="w-48 rounded-xl border border-stone-200 bg-[#FAF8F5] py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none focus:border-violet-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {!needsClassSpells ? (
        <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/55 p-6 text-center dark:border-emerald-500/25 dark:bg-emerald-500/10">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500 dark:text-emerald-300" />
          <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Sin conjuros de clase en Nivel 1
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">
            Tu clase <strong>{selectedClass.name}</strong> no prepara conjuros al nivel 1. Puedes continuar directamente al paso de Equipo y Oro.
          </p>
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-violet-200/80 bg-violet-50/35 p-5 dark:border-violet-400/20 dark:bg-violet-950/15">
          {alwaysPreparedNote && (
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
              {alwaysPreparedNote}
            </div>
          )}

          {/* Cantrips */}
          {requiredCantrips > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Trucos de {selectedClass.name}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    cantripsAdded.length === requiredCantrips
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  }`}
                >
                  {cantripsAdded.length} / {requiredCantrips}
                </span>
              </div>
              <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                {filteredCantrips.map(sp => {
                  const picked = cantripsAdded.includes(sp.id);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() =>
                        onChangeCantripsAdded(toggleArray(cantripsAdded, sp.id, requiredCantrips))
                      }
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${
                        picked
                          ? 'border-violet-400 bg-violet-100 text-violet-950 dark:border-violet-400/70 dark:bg-violet-500/25 dark:text-violet-100'
                          : 'border-stone-200 bg-white text-slate-700 hover:border-violet-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                      }`}
                    >
                      <div className="truncate font-semibold">{sp.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{sp.school}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Wizard Spellbook (6) -> Prepared (4) */}
          {selectedClass.id === 'mago' && (
            <div className="space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <BookOpen className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                    1. Libro de conjuros (elige 6 conjuros de Nivel 1)
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      spellbookAdded.length === 6
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {spellbookAdded.length} / 6
                  </span>
                </div>
                <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                  {filteredLevel1Spells.map(sp => {
                    const inBook = spellbookAdded.includes(sp.id);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          if (inBook) {
                            onChangeSpellbookAdded(spellbookAdded.filter(x => x !== sp.id));
                            onChangeSpellsAdded(spellsAdded.filter(x => x !== sp.id));
                          } else if (spellbookAdded.length < 6) {
                            onChangeSpellbookAdded([...spellbookAdded, sp.id]);
                            if (spellsAdded.length < requiredPreparedSpells) {
                              onChangeSpellsAdded([...spellsAdded, sp.id]);
                            }
                          }
                        }}
                        className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${
                          inBook
                            ? 'border-amber-400 bg-amber-100/80 text-amber-950 dark:border-amber-400/70 dark:bg-amber-500/20 dark:text-amber-100'
                            : 'border-stone-200 bg-white text-slate-700 hover:border-amber-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                        }`}
                      >
                        <div className="truncate font-semibold">{sp.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {sp.school}
                          {sp.ritual ? ' · Ritual' : ''}
                          {sp.concentration ? ' · Conc.' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {spellbookAdded.length > 0 && (
                <div className="rounded-xl border border-indigo-200/80 bg-white/85 p-3.5 dark:border-indigo-400/25 dark:bg-slate-950/60">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      2. Preparados hoy desde tu Libro
                    </span>
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      {spellsAdded.length} / {requiredPreparedSpells}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {spellbookAdded.map(sid => {
                      const sp = classSpellsPool.find(x => x.id === sid);
                      if (!sp) return null;
                      const prep = spellsAdded.includes(sid);
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() =>
                            onChangeSpellsAdded(toggleArray(spellsAdded, sid, requiredPreparedSpells))
                          }
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            prep
                              ? 'border-indigo-400 bg-indigo-100 text-indigo-950 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                              : 'border-stone-200 bg-[#FAF8F5] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                          }`}
                        >
                          {sp.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Non-Wizard Prepared Level 1 Spells */}
          {selectedClass.id !== 'mago' && requiredPreparedSpells > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Conjuros preparados de Nivel 1
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    spellsAdded.length === requiredPreparedSpells
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  }`}
                >
                  {spellsAdded.length} / {requiredPreparedSpells}
                </span>
              </div>
              <div className="grid max-h-60 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                {filteredLevel1Spells.map(sp => {
                  const picked = spellsAdded.includes(sp.id);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() =>
                        onChangeSpellsAdded(toggleArray(spellsAdded, sp.id, requiredPreparedSpells))
                      }
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${
                        picked
                          ? 'border-violet-400 bg-violet-100 text-violet-950 dark:border-violet-400/70 dark:bg-violet-500/25 dark:text-violet-100'
                          : 'border-stone-200 bg-white text-slate-700 hover:border-violet-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                      }`}
                    >
                      <div className="truncate font-semibold">{sp.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {sp.school}
                        {sp.ritual ? ' · Ritual' : ''}
                        {sp.concentration ? ' · Conc.' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Innate / Magic Initiate Summary from Backend Preview */}
      {innateGroups.length > 0 && (
        <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/85 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Magia innata y de dotes (calculada automáticamente)
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {innateGroups.map(g => (
              <div
                key={g.source}
                className="rounded-xl border border-emerald-200/80 bg-white p-3 text-xs dark:border-emerald-500/25 dark:bg-slate-950/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-800 dark:text-emerald-200">{g.source}</span>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {ABILITY_NAMES[g.ability]} · CD {g.spellSaveDc}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {g.cantrips.map(c => (
                    <span
                      key={c.id}
                      className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200"
                    >
                      {c.name}
                    </span>
                  ))}
                  {g.spells.map(sp => (
                    <span
                      key={sp.id}
                      className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-800 dark:bg-violet-500/15 dark:text-violet-200"
                    >
                      {sp.name} (Nv.{sp.level})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
