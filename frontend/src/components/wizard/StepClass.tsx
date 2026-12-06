import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { ABILITY_SHORT, CompendiumBootstrap } from '../../types/api';

type ClassFilter = 'all' | 'martial' | 'caster' | 'half';

interface StepClassProps {
  compendium: CompendiumBootstrap;
  classId: string;
  onSelectClass: (id: string) => void;
  selectedBgSkills: string[];
  skills: string[];
  onChangeSkills: (next: string[]) => void;
  classOrder: string;
  onChangeClassOrder: (v: string) => void;
  fightingStyleId: string;
  onChangeFightingStyleId: (v: string) => void;
  weaponMasteries: string[];
  onChangeWeaponMasteries: (next: string[]) => void;
  eldritchInvocations: string[];
  onChangeEldritchInvocations: (next: string[]) => void;
  expertise: string[];
  onChangeExpertise: (next: string[]) => void;
  allProficientSkillsSoFar: Set<string>;
  classToolChoices: string[];
  onChangeClassToolChoices: (next: string[]) => void;
  rogueExtraLanguage: string;
  onChangeRogueExtraLanguage: (v: string) => void;
  extraLanguages: string[];
}

function toggleArray(list: string[], id: string, max: number): string[] {
  if (list.includes(id)) return list.filter(x => x !== id);
  if (list.length < max) return [...list, id];
  return list;
}

export function StepClass({
  compendium,
  classId,
  onSelectClass,
  selectedBgSkills,
  skills,
  onChangeSkills,
  classOrder,
  onChangeClassOrder,
  fightingStyleId,
  onChangeFightingStyleId,
  weaponMasteries,
  onChangeWeaponMasteries,
  eldritchInvocations,
  onChangeEldritchInvocations,
  expertise,
  onChangeExpertise,
  allProficientSkillsSoFar,
  classToolChoices,
  onChangeClassToolChoices,
  rogueExtraLanguage,
  onChangeRogueExtraLanguage,
  extraLanguages,
}: StepClassProps) {
  const [filter, setFilter] = useState<ClassFilter>('all');
  const [query, setQuery] = useState('');

  const selectedClass = useMemo(
    () => compendium.classes.find(c => c.id === classId)!,
    [compendium.classes, classId]
  );

  const filteredClasses = useMemo(() => {
    return compendium.classes.filter(c => {
      if (filter === 'martial' && c.spellcasting) return false;
      if (filter === 'caster' && (!c.spellcasting || c.spellcasting.casterType === 'half')) return false;
      if (filter === 'half' && c.spellcasting?.casterType !== 'half') return false;
      if (query.trim() && !c.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
      return true;
    });
  }, [compendium.classes, filter, query]);

  const lvl1MasteriesRequired = selectedClass.weaponMasteriesByLevel?.[0] || 0;
  const lvl1ChoicesMeta = selectedClass.features.filter(f => f.level === 1).flatMap(f => f.choices || []);
  const needsFightingStyle = lvl1ChoicesMeta.some(c => c.type === 'fighting_style');
  const orderChoiceMeta = lvl1ChoicesMeta.find(c => c.type === 'class_order');
  const invocationChoiceMeta = lvl1ChoicesMeta.find(c => c.type === 'eldritch_invocation');
  const expertiseChoiceMeta = lvl1ChoicesMeta.find(c => c.type === 'expertise');

  const eligibleMasteryWeapons = useMemo(
    () =>
      compendium.weapons.filter(w => {
        if (selectedClass.id === 'barbaro') return w.rangeType === 'Cuerpo a cuerpo';
        if (selectedClass.id === 'picaro') {
          if (w.category === 'Sencilla') return true;
          return w.properties.some(p => p.toLowerCase().includes('sutil') || p.toLowerCase().includes('ligera'));
        }
        return true;
      }),
    [compendium.weapons, selectedClass.id]
  );

  return (
    <div className="space-y-6">
      {/* Header + Filter Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Paso 1 · Elige tu Clase
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Define tu dado de golpe, salvaciones, competencias, maestrías o magia de Nivel 1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar clase..."
              className="w-36 rounded-xl border border-stone-200 bg-[#FAF8F5] py-1.5 pr-2.5 pl-8 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex rounded-xl border border-stone-200 bg-[#FAF8F5] p-0.5 text-[11px] dark:border-slate-800 dark:bg-slate-900">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'martial', label: 'Marciales' },
                { id: 'caster', label: 'Magos' },
                { id: 'half', label: 'Híbridas' },
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 font-medium transition ${
                  filter === t.id
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 12 Class Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredClasses.map(cls => {
          const active = cls.id === classId;
          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => onSelectClass(cls.id)}
              className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-indigo-400 bg-indigo-50/75 shadow-xs dark:border-indigo-400/70 dark:bg-indigo-500/15'
                  : 'border-stone-200/90 bg-[#FAF8F5]/70 hover:border-indigo-300/80 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  {cls.name}
                </span>
                <span className="rounded-md bg-amber-100/90 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
                  d{cls.hitDie}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {cls.roleSummary}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1 text-[10px]">
                <span className="rounded-md bg-stone-200/70 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {cls.primaryAbilities.map(a => ABILITY_SHORT[a]).join('/')}
                </span>
                <span className="rounded-md bg-stone-200/70 px-1.5 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  Salv: {cls.savingThrows.map(a => ABILITY_SHORT[a]).join(', ')}
                </span>
                {cls.spellcasting && (
                  <span className="rounded-md bg-violet-100 px-1.5 py-0.5 font-medium text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                    Magia ({ABILITY_SHORT[cls.spellcasting.ability]})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Class Level 1 Configuration Panel */}
      <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/80 p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 pb-3 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Configuración de {selectedClass.name} · Nivel 1
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Armaduras: {selectedClass.armorTraining.length ? selectedClass.armorTraining.join(', ') : 'Ninguna'} ·
              Armas: {selectedClass.weaponProficiencies.join(', ')}
            </p>
          </div>
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
            Dado de golpe d{selectedClass.hitDie}
          </span>
        </div>

        {/* Class Skills */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Habilidades de clase ({skills.length} / {selectedClass.skillChoices.count})
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Las marcadas como "Trasfondo" activan reemplazo libre en el Paso 3
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {selectedClass.skillChoices.options.map(skId => {
              const sk = compendium.skills.find(s => s.id === skId)!;
              const picked = skills.includes(skId);
              const fromBg = selectedBgSkills.includes(skId);
              return (
                <button
                  key={skId}
                  type="button"
                  onClick={() => onChangeSkills(toggleArray(skills, skId, selectedClass.skillChoices.count))}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                    picked
                      ? 'border-indigo-400 bg-indigo-100/80 text-indigo-950 dark:border-indigo-400/70 dark:bg-indigo-500/20 dark:text-indigo-100'
                      : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    {picked && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" />}
                    <span className="truncate">{sk.name}</span>
                    <span className="text-[10px] text-slate-400">({ABILITY_SHORT[sk.ability]})</span>
                  </span>
                  {fromBg && (
                    <span className="ml-1 shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      Trasfondo
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Class Order (Cleric / Druid) */}
        {orderChoiceMeta && (
          <div>
            <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              {orderChoiceMeta.label}
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {orderChoiceMeta.options?.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeClassOrder(opt.id)}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                    classOrder === opt.id
                      ? 'border-indigo-400 bg-indigo-100/70 dark:border-indigo-400/70 dark:bg-indigo-500/20'
                      : 'border-stone-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{opt.name}</div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">{opt.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Fighting Style (Fighter L1) */}
        {needsFightingStyle && (
          <div>
            <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              Estilo de combate (Nivel 1)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {compendium.feats
                .filter(f => f.category === 'fighting_style')
                .map(fs => (
                  <button
                    key={fs.id}
                    type="button"
                    onClick={() => onChangeFightingStyleId(fs.id)}
                    className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition ${
                      fightingStyleId === fs.id
                        ? 'border-indigo-400 bg-indigo-100/70 dark:border-indigo-400/70 dark:bg-indigo-500/20'
                        : 'border-stone-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-slate-100">{fs.name}</div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {fs.summary}
                    </p>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Weapon Masteries (filtered by class eligibility) */}
        {lvl1MasteriesRequired > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Maestría con armas ({weaponMasteries.length} / {lvl1MasteriesRequired})
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedClass.id === 'barbaro'
                  ? 'Solo armas cuerpo a cuerpo'
                  : selectedClass.id === 'picaro'
                    ? 'Solo armas con competencia de Pícaro'
                    : 'Todas las armas disponibles'}
              </span>
            </div>
            <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {eligibleMasteryWeapons.map(w => {
                const m = compendium.weaponMasteries.find(x => x.id === w.masteryId);
                const picked = weaponMasteries.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      onChangeWeaponMasteries(toggleArray(weaponMasteries, w.id, lvl1MasteriesRequired))
                    }
                    className={`cursor-pointer rounded-lg border p-2.5 text-left text-xs transition ${
                      picked
                        ? 'border-indigo-400 bg-indigo-100/80 text-indigo-950 dark:border-indigo-400/70 dark:bg-indigo-500/20 dark:text-indigo-100'
                        : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{w.name}</div>
                    <div className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                      {m?.name} · {w.damage}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Warlock Level 1 Invocation */}
        {invocationChoiceMeta && (
          <div>
            <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              Invocación sobrenatural ({eldritchInvocations.length} / {invocationChoiceMeta.count})
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {compendium.eldritchInvocations
                .filter(i => i.minWarlockLevel <= 1)
                .map(inv => {
                  const picked = eldritchInvocations.includes(inv.id);
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() =>
                        onChangeEldritchInvocations(
                          toggleArray(eldritchInvocations, inv.id, invocationChoiceMeta.count)
                        )
                      }
                      className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition ${
                        picked
                          ? 'border-violet-400 bg-violet-100/70 dark:border-violet-400/70 dark:bg-violet-500/20'
                          : 'border-stone-200 bg-white hover:border-violet-300 dark:border-slate-800 dark:bg-slate-950/60'
                      }`}
                    >
                      <div className="font-bold text-slate-900 dark:text-slate-100">{inv.name}</div>
                      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">{inv.summary}</p>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Rogue Level 1 Expertise & Extra Language */}
        {expertiseChoiceMeta && (
          <div>
            <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              Pericia — duplica tu BC ({expertise.length} / {expertiseChoiceMeta.count})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from(allProficientSkillsSoFar).map(skId => {
                const sk = compendium.skills.find(s => s.id === skId);
                if (!sk) return null;
                const picked = expertise.includes(skId);
                return (
                  <button
                    key={skId}
                    type="button"
                    onClick={() => onChangeExpertise(toggleArray(expertise, skId, expertiseChoiceMeta.count))}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      picked
                        ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                        : 'border-stone-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300'
                    }`}
                  >
                    {sk.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {selectedClass.id === 'picaro' && (
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
              Jerga de ladrones — Idioma adicional
            </label>
            <select
              value={rogueExtraLanguage}
              onChange={e => onChangeRogueExtraLanguage(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {[...compendium.languages.standard, ...compendium.languages.rare]
                .filter(l => l !== 'Común' && l !== 'Jerga de ladrones' && !extraLanguages.includes(l))
                .map(l => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
            </select>
          </div>
        )}

        {/* Bard / Monk Tool Choices */}
        {selectedClass.toolChoice && (
          <div>
            <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              {selectedClass.toolChoice.label} ({classToolChoices.length} / {selectedClass.toolChoice.count})
            </div>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {selectedClass.toolChoice.categories
                .flatMap(cat => compendium.tools[cat])
                .map(t => {
                  const picked = classToolChoices.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        onChangeClassToolChoices(
                          toggleArray(classToolChoices, t, selectedClass.toolChoice!.count)
                        )
                      }
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        picked
                          ? 'border-indigo-400 bg-indigo-100 text-indigo-900 dark:border-indigo-400/70 dark:bg-indigo-500/25 dark:text-indigo-100'
                          : 'border-stone-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Compact Level 1 Features Reference */}
        <div className="border-t border-stone-200/80 pt-3 dark:border-slate-800">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Rasgos de {selectedClass.name} en Nivel 1
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {selectedClass.features
              .filter(f => f.level === 1)
              .map(f => (
                <div
                  key={f.id}
                  className="rounded-lg border border-stone-200/70 bg-white/80 p-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{f.name}:</span>{' '}
                  <span className="text-slate-600 dark:text-slate-400">{f.summary}</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
