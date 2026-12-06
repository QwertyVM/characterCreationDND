import { useEffect, useState } from 'react';
import { X, Dices, Sparkles, Lock, Check, ArrowUpCircle } from 'lucide-react';
import { api } from '../api/client';
import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  ABILITY_SHORT,
  AbilityKey,
  ComputedCharacterSheet,
  LevelUpClassOption,
  LevelUpPlan,
} from '../types/api';

interface LevelUpModalProps {
  sheet: ComputedCharacterSheet;
  onClose: () => void;
  onLeveledUp: (updated: ComputedCharacterSheet) => void;
}

export function LevelUpModal({ sheet, onClose, onLeveledUp }: LevelUpModalProps) {
  const [classOptions, setClassOptions] = useState<LevelUpClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(sheet.classes[0]?.classId || 'guerrero');
  const [plan, setPlan] = useState<LevelUpPlan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);

  // HP
  const [hpMethod, setHpMethod] = useState<'fixed' | 'rolled'>('fixed');
  const [rolledHp, setRolledHp] = useState<number | null>(null);
  const [rollingHp, setRollingHp] = useState(false);

  // Dynamic choices state
  const [subclassId, setSubclassId] = useState<string>('');
  const [fightingStyleId, setFightingStyleId] = useState<string>('');
  const [classOrder, setClassOrder] = useState<string>('');
  const [multiclassSkill, setMulticlassSkill] = useState<string>('');
  const [skills, setSkills] = useState<string[]>([]);
  const [weaponMasteries, setWeaponMasteries] = useState<string[]>([]);
  const [expertise, setExpertise] = useState<string[]>([]);
  const [eldritchInvocations, setEldritchInvocations] = useState<string[]>([]);
  const [metamagic, setMetamagic] = useState<string[]>([]);
  const [maneuvers, setManeuvers] = useState<string[]>([]);
  const [cantripsAdded, setCantripsAdded] = useState<string[]>([]);
  const [spellsAdded, setSpellsAdded] = useState<string[]>([]);

  // ASI or Feat state
  const [asiMode, setAsiMode] = useState<'asi' | 'feat'>('asi');
  const [asiBonuses, setAsiBonuses] = useState<Partial<Record<AbilityKey, number>>>({});
  const [selectedFeatId, setSelectedFeatId] = useState<string>('');
  const [featAbilityChoice, setFeatAbilityChoice] = useState<AbilityKey | ''>('');
  const [featSearch, setFeatSearch] = useState('');
  const [spellFilter, setSpellFilter] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load class eligibility list
  useEffect(() => {
    api.getLevelUpClasses(sheet.id).then(res => {
      setClassOptions(res.classes);
    });
  }, [sheet.id]);

  // Reset choices when changing target class
  function selectClass(cid: string) {
    setSelectedClassId(cid);
    setSubclassId('');
    setFightingStyleId('');
    setClassOrder('');
    setMulticlassSkill('');
    setSkills([]);
    setWeaponMasteries([]);
    setExpertise([]);
    setEldritchInvocations([]);
    setMetamagic([]);
    setManeuvers([]);
    setCantripsAdded([]);
    setSpellsAdded([]);
    setAsiBonuses({});
    setSelectedFeatId('');
    setFeatAbilityChoice('');
    setRolledHp(null);
    setHpMethod('fixed');
    setError(null);
  }

  // Fetch dynamic level-up plan whenever classId or level-3 subclassId changes
  useEffect(() => {
    setLoadingPlan(true);
    api
      .getLevelUpOptions(sheet.id, selectedClassId, subclassId || undefined)
      .then(p => {
        setPlan(p);
        if (p.isEpicPost20) setAsiMode('feat');
      })
      .catch(e => setError((e as Error).message))
      .finally(() => setLoadingPlan(false));
  }, [sheet.id, selectedClassId, subclassId]);

  async function handleRollHp() {
    setRollingHp(true);
    try {
      const res = await api.rollLevelUpHp(sheet.id, selectedClassId);
      setHpMethod('rolled');
      setRolledHp(res.roll);
    } finally {
      setRollingHp(false);
    }
  }

  function toggleMulti(arr: string[], id: string, max: number, setter: (v: string[]) => void) {
    if (arr.includes(id)) setter(arr.filter(x => x !== id));
    else if (arr.length < max) setter([...arr, id]);
  }

  function adjustAsi(ab: AbilityKey, delta: number) {
    const currentScore = sheet.abilities[ab].score;
    const curAdd = asiBonuses[ab] || 0;
    const totalAdded = Object.values(asiBonuses).reduce((a, b) => a + (b || 0), 0);
    const nextAdd = curAdd + delta;
    if (nextAdd < 0 || nextAdd > 2) return;
    if (delta > 0 && totalAdded >= 2) return;
    if (currentScore + nextAdd > 20) return;
    const next = { ...asiBonuses, [ab]: nextAdd };
    if (nextAdd === 0) delete next[ab];
    setAsiBonuses(next);
  }

  async function handleConfirm() {
    if (!plan) return;
    setSubmitting(true);
    setError(null);

    const choices: Record<string, unknown> = {};
    for (const pr of plan.choices) {
      if (pr.type === 'subclass') choices.subclassId = subclassId;
      else if (pr.type === 'fighting_style') choices.fightingStyleId = fightingStyleId;
      else if (pr.type === 'class_order') choices.classOrder = classOrder;
      else if (pr.type === 'multiclass_skill' && pr.key === 'multiclassSkill') choices.multiclassSkill = multiclassSkill;
      else if (pr.type === 'multiclass_skill') choices.skills = skills;
      else if (pr.type === 'weapon_mastery') choices.weaponMasteries = weaponMasteries;
      else if (pr.type === 'expertise') choices.expertise = expertise;
      else if (pr.type === 'eldritch_invocation') choices.eldritchInvocations = eldritchInvocations;
      else if (pr.type === 'metamagic') choices.metamagic = metamagic;
      else if (pr.type === 'maneuver') choices.maneuvers = maneuvers;
      else if (pr.type === 'cantrips') choices.cantripsAdded = cantripsAdded;
      else if (pr.type === 'prepared_spells') choices.spellsAdded = spellsAdded;
      else if (pr.type === 'asi_or_feat') {
        choices.asiOrFeat =
          asiMode === 'asi'
            ? { mode: 'asi', asiBonuses }
            : {
                mode: 'feat',
                featId: selectedFeatId,
                featAbilityChoice: featAbilityChoice || undefined,
              };
      }
    }

    try {
      const updated = await api.applyLevelUp(sheet.id, {
        classId: selectedClassId,
        hpMethod: plan.isEpicPost20 ? 'fixed' : hpMethod,
        hpRoll: hpMethod === 'rolled' ? rolledHp : undefined,
        choices,
      });
      onLeveledUp(updated);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const asiTotal = Object.values(asiBonuses).reduce((a, b) => a + (b || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-500/30 bg-stone-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-800 bg-stone-950/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ArrowUpCircle className="h-6 w-6 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-amber-100">
                Subir de Nivel: {sheet.name} → Nivel {sheet.totalLevel + 1}
              </h2>
              <p className="text-xs text-stone-400">
                Todas las elecciones, prerrequisitos y cálculos se validan en tiempo real por el motor de reglas 2024.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* 1. Class Selection (Current + Multiclass) */}
          {!plan?.isEpicPost20 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                1. Clase para el Nivel {sheet.totalLevel + 1} (Continuar o Multiclase)
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {classOptions.map(opt => {
                  const active = opt.classId === selectedClassId;
                  return (
                    <button
                      key={opt.classId}
                      disabled={!opt.eligible}
                      onClick={() => selectClass(opt.classId)}
                      title={opt.ineligibleReasons.join(' ')}
                      className={`relative rounded-xl border p-3 text-left transition ${
                        !opt.eligible
                          ? 'cursor-not-allowed border-stone-800/60 bg-stone-950/30 opacity-45'
                          : active
                            ? 'cursor-pointer border-amber-400 bg-amber-500/15'
                            : 'cursor-pointer border-stone-800 bg-stone-950/70 hover:border-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-stone-100">{opt.name}</span>
                        {!opt.eligible ? (
                          <Lock className="h-3.5 w-3.5 text-stone-500" />
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-300">
                            Nv.{opt.nextClassLevel}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-[10px] text-stone-400">
                        {opt.isCurrentClass ? 'Clase actual' : opt.eligible ? 'Multiclase disponible' : opt.ineligibleReasons[0]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {loadingPlan || !plan ? (
            <div className="py-10 text-center text-sm text-stone-400">Calculando opciones del nivel...</div>
          ) : (
            <>
              {/* 2. HP Gain */}
              {!plan.isEpicPost20 && (
                <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                    2. Puntos de Golpe (Dado d{plan.hpOptions.hitDie}, mod. CON {plan.hpOptions.conMod >= 0 ? `+${plan.hpOptions.conMod}` : plan.hpOptions.conMod})
                  </h3>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => setHpMethod('fixed')}
                      className={`cursor-pointer rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                        hpMethod === 'fixed'
                          ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                          : 'border-stone-700 bg-stone-900 text-stone-300'
                      }`}
                    >
                      Valor establecido: +{plan.hpOptions.fixedTotalGain} PG ({plan.hpOptions.fixedRoll} + CON)
                    </button>
                    <button
                      onClick={handleRollHp}
                      disabled={rollingHp}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                        hpMethod === 'rolled'
                          ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                          : 'border-stone-700 bg-stone-900 text-stone-300 hover:border-stone-500'
                      }`}
                    >
                      <Dices className="h-4 w-4 text-amber-400" />
                      {rolledHp !== null
                        ? `Tirada: ${rolledHp} (+${Math.max(1, rolledHp + plan.hpOptions.conMod)} PG) — Repetir`
                        : `Tirar 1d${plan.hpOptions.hitDie} en servidor`}
                    </button>
                  </div>
                </div>
              )}

              {/* 3. Unlocked Features */}
              {plan.newFeatures.length > 0 && (
                <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    Nuevos Rasgos Desbloqueados
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {plan.newFeatures.map((f, i) => (
                      <div key={i} className="text-xs">
                        <span className="font-semibold text-stone-100">{f.name}</span>{' '}
                        <span className="text-[11px] text-amber-400/80">({f.source})</span>:{' '}
                        <span className="text-stone-400">{f.summary}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Dynamic Backend-Driven Choices */}
              {plan.choices.map(prompt => (
                <div
                  key={prompt.key}
                  className="rounded-xl border border-amber-500/25 bg-stone-950/80 p-4 space-y-3"
                >
                  <div>
                    <h3 className="text-sm font-bold text-amber-200">{prompt.label}</h3>
                    <p className="text-xs text-stone-400">{prompt.description}</p>
                  </div>

                  {/* SUBCLASS */}
                  {prompt.type === 'subclass' && (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {prompt.options.map(opt => (
                        <button
                          key={opt.id}
                          onClick={() => setSubclassId(opt.id)}
                          className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                            subclassId === opt.id
                              ? 'border-amber-400 bg-amber-500/15'
                              : 'border-stone-800 bg-stone-900/70 hover:border-stone-600'
                          }`}
                        >
                          <div className="text-sm font-bold text-stone-100">{opt.name}</div>
                          <p className="mt-1 text-xs text-stone-400">{opt.summary}</p>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* ASI OR FEAT */}
                  {prompt.type === 'asi_or_feat' && (
                    <div className="space-y-4">
                      {!plan.isEpicPost20 && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setAsiMode('asi')}
                            className={`cursor-pointer rounded-lg border px-4 py-2 text-xs font-semibold ${
                              asiMode === 'asi'
                                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                                : 'border-stone-700 bg-stone-900 text-stone-400'
                            }`}
                          >
                            Mejora de Característica (+2 puntos)
                          </button>
                          <button
                            onClick={() => setAsiMode('feat')}
                            className={`cursor-pointer rounded-lg border px-4 py-2 text-xs font-semibold ${
                              asiMode === 'feat'
                                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                                : 'border-stone-700 bg-stone-900 text-stone-400'
                            }`}
                          >
                            Elegir una Dote ({prompt.options.filter(o => o.eligible).length} elegibles)
                          </button>
                        </div>
                      )}

                      {asiMode === 'asi' && !plan.isEpicPost20 ? (
                        <div>
                          <div className="mb-2 text-xs text-stone-300">
                            Puntos asignados: <strong className="text-amber-300">{asiTotal} / 2</strong> (tope 20). Si subes Constitución a un número par, tus PG máximos se recalcularán retroactivamente.
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                            {ABILITY_KEYS.map(ab => {
                              const cur = sheet.abilities[ab].score;
                              const add = asiBonuses[ab] || 0;
                              return (
                                <div
                                  key={ab}
                                  className="flex items-center justify-between rounded-lg border border-stone-800 bg-stone-900/70 px-3 py-2"
                                >
                                  <div>
                                    <div className="text-xs font-bold text-stone-200">{ABILITY_NAMES[ab]}</div>
                                    <div className="text-[11px] text-stone-400">
                                      {cur} → <strong className="text-amber-300">{cur + add}</strong>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => adjustAsi(ab, -1)}
                                      className="h-6 w-6 cursor-pointer rounded border border-stone-700 bg-stone-950 text-xs font-bold text-stone-200"
                                    >
                                      -
                                    </button>
                                    <span className="w-5 text-center text-xs font-bold text-emerald-400">+{add}</span>
                                    <button
                                      onClick={() => adjustAsi(ab, 1)}
                                      className="h-6 w-6 cursor-pointer rounded border border-stone-700 bg-stone-950 text-xs font-bold text-stone-200"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={featSearch}
                            onChange={e => setFeatSearch(e.target.value)}
                            placeholder="Buscar dote por nombre o categoría (Origen, General, Don épico)..."
                            className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-stone-100 outline-none focus:border-amber-400"
                          />
                          <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                            {prompt.options
                              .filter(o => {
                                const q = featSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  o.name.toLowerCase().includes(q) ||
                                  (o.category || '').toLowerCase().includes(q) ||
                                  (o.summary || '').toLowerCase().includes(q)
                                );
                              })
                              .sort((a, b) => Number(b.eligible) - Number(a.eligible))
                              .map(opt => {
                                const active = selectedFeatId === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    disabled={!opt.eligible}
                                    onClick={() => {
                                      setSelectedFeatId(opt.id);
                                      setFeatAbilityChoice(opt.abilityOptions?.[0] || '');
                                    }}
                                    className={`rounded-lg border p-2.5 text-left text-xs ${
                                      !opt.eligible
                                        ? 'cursor-not-allowed border-stone-800/50 bg-stone-950/30 opacity-45'
                                        : active
                                          ? 'cursor-pointer border-amber-400 bg-amber-500/15'
                                          : 'cursor-pointer border-stone-800 bg-stone-900/60 hover:border-stone-600'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-bold text-stone-100">{opt.name}</span>
                                      <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                                        {opt.category === 'epic_boon'
                                          ? 'Don épico'
                                          : opt.category === 'fighting_style'
                                            ? 'Estilo'
                                            : opt.category === 'origin'
                                              ? 'Origen'
                                              : 'General'}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-stone-400 line-clamp-2">
                                      {opt.eligible ? opt.summary : opt.ineligibleReason}
                                    </p>
                                  </button>
                                );
                              })}
                          </div>

                          {/* Ability choice granted by selected Feat */}
                          {(() => {
                            const sel = prompt.options.find(o => o.id === selectedFeatId);
                            if (!sel?.abilityOptions?.length) return null;
                            return (
                              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs">
                                <span className="font-semibold text-emerald-300">
                                  Esta dote otorga +{sel.abilityIncreaseAmount || 1} (máx. {sel.maxScore || 20}) a elegir:
                                </span>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {sel.abilityOptions.map(ab => (
                                    <button
                                      key={ab}
                                      onClick={() => setFeatAbilityChoice(ab)}
                                      className={`cursor-pointer rounded-md border px-3 py-1 font-semibold ${
                                        featAbilityChoice === ab
                                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                          : 'border-stone-700 bg-stone-900 text-stone-300'
                                      }`}
                                    >
                                      {ABILITY_SHORT[ab]} ({sheet.abilities[ab].score} →{' '}
                                      {Math.min(sel.maxScore || 20, sheet.abilities[ab].score + (sel.abilityIncreaseAmount || 1))})
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SINGLE SELECT TYPES: fighting_style, class_order, multiclassSkill */}
                  {(prompt.type === 'fighting_style' ||
                    prompt.type === 'class_order' ||
                    (prompt.type === 'multiclass_skill' && prompt.key === 'multiclassSkill')) && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {prompt.options.map(opt => {
                        const cur =
                          prompt.type === 'fighting_style'
                            ? fightingStyleId
                            : prompt.type === 'class_order'
                              ? classOrder
                              : multiclassSkill;
                        const setter =
                          prompt.type === 'fighting_style'
                            ? setFightingStyleId
                            : prompt.type === 'class_order'
                              ? setClassOrder
                              : setMulticlassSkill;
                        return (
                          <button
                            key={opt.id}
                            disabled={opt.eligible === false}
                            onClick={() => setter(opt.id)}
                            className={`rounded-lg border p-2.5 text-left text-xs ${
                              opt.eligible === false
                                ? 'cursor-not-allowed border-stone-800 opacity-40'
                                : cur === opt.id
                                  ? 'cursor-pointer border-amber-400 bg-amber-500/15'
                                  : 'cursor-pointer border-stone-800 bg-stone-900/60 hover:border-stone-600'
                            }`}
                          >
                            <div className="font-semibold text-stone-100">{opt.name}</div>
                            {opt.summary && <p className="mt-0.5 text-[11px] text-stone-400 line-clamp-2">{opt.summary}</p>}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* MULTI SELECT TYPES */}
                  {(prompt.type === 'weapon_mastery' ||
                    prompt.type === 'expertise' ||
                    prompt.type === 'eldritch_invocation' ||
                    prompt.type === 'metamagic' ||
                    prompt.type === 'maneuver' ||
                    (prompt.type === 'multiclass_skill' && prompt.key === 'skills') ||
                    prompt.type === 'cantrips' ||
                    prompt.type === 'prepared_spells') && (() => {
                    const stateMap: Record<string, [string[], (v: string[]) => void]> = {
                      weaponMasteries: [weaponMasteries, setWeaponMasteries],
                      expertise: [expertise, setExpertise],
                      eldritchInvocations: [eldritchInvocations, setEldritchInvocations],
                      metamagic: [metamagic, setMetamagic],
                      maneuvers: [maneuvers, setManeuvers],
                      skills: [skills, setSkills],
                      cantripsAdded: [cantripsAdded, setCantripsAdded],
                      spellsAdded: [spellsAdded, setSpellsAdded],
                    };
                    const [arr, setter] = stateMap[prompt.key] || [[], () => {}];
                    const isSpellList = prompt.type === 'cantrips' || prompt.type === 'prepared_spells';
                    const opts = isSpellList && spellFilter
                      ? prompt.options.filter(o => o.name.toLowerCase().includes(spellFilter.toLowerCase()))
                      : prompt.options;

                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-amber-300">
                            Seleccionados: {arr.length} / {prompt.count}
                          </span>
                          {isSpellList && (
                            <input
                              type="text"
                              value={spellFilter}
                              onChange={e => setSpellFilter(e.target.value)}
                              placeholder="Filtrar por nombre..."
                              className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs text-stone-100 outline-none"
                            />
                          )}
                        </div>
                        <div className="grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                          {opts.map(opt => {
                            const picked = arr.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                disabled={opt.eligible === false}
                                onClick={() => toggleMulti(arr, opt.id, prompt.count, setter)}
                                className={`rounded-lg border p-2.5 text-left text-xs ${
                                  opt.eligible === false
                                    ? 'cursor-not-allowed border-stone-800 opacity-40'
                                    : picked
                                      ? 'cursor-pointer border-amber-400 bg-amber-500/15 text-amber-100'
                                      : 'cursor-pointer border-stone-800 bg-stone-900/60 text-stone-300 hover:border-stone-600'
                                }`}
                              >
                                <div className="font-semibold">{opt.name}</div>
                                {opt.summary && (
                                  <div className="mt-0.5 text-[11px] text-stone-400 line-clamp-2">
                                    {opt.eligible === false ? opt.ineligibleReason : opt.summary}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ))}
            </>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-800 bg-stone-950/80 px-6 py-4">
          <button
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-stone-700 px-4 py-2 text-xs font-semibold text-stone-300 hover:bg-stone-800"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={submitting || loadingPlan || !plan?.eligible}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-stone-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {submitting ? 'Aplicando...' : `Confirmar Nivel ${sheet.totalLevel + 1}`}
          </button>
        </div>
      </div>
    </div>
  );
}
