import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dices,
  Heart,
  Shield,
  Sparkles,
  Swords,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api/client';
import {
  OriginFeatChoicesPanel,
  OriginFeatChoicesState,
} from '../components/OriginFeatChoicesPanel';
import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  ABILITY_SHORT,
  AbilityKey,
  AbilityScores,
  CompendiumBootstrap,
  ComputedCharacterSheet,
  SpellDto,
} from '../types/api';

interface CreateWizardPageProps {
  compendium: CompendiumBootstrap;
  onCancel: () => void;
  onCreated: (sheet: ComputedCharacterSheet) => void;
}

const STANDARD_VALUES = [15, 14, 13, 12, 10, 8];
const POINT_BUY_COSTS: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

const STEPS = [
  { id: 1, label: 'Clase' },
  { id: 2, label: 'Origen' },
  { id: 3, label: 'Características' },
  { id: 4, label: 'Rasgos y Equipo' },
  { id: 5, label: 'Identidad' },
];

export function CreateWizardPage({ compendium, onCancel, onCreated }: CreateWizardPageProps) {
  const [step, setStep] = useState(1);

  // Core selections
  const [classId, setClassId] = useState('guerrero');
  const [backgroundId, setBackgroundId] = useState('soldado');
  const [speciesId, setSpeciesId] = useState('humano');

  // Origin sub-choices
  const [bgAbilityMode, setBgAbilityMode] = useState<'2-1' | '1-1-1'>('2-1');
  const [bgPlus2, setBgPlus2] = useState<AbilityKey>('str');
  const [bgPlus1, setBgPlus1] = useState<AbilityKey>('con');
  const [bgToolChoice, setBgToolChoice] = useState('Dados');
  const [bgEquipChoice, setBgEquipChoice] = useState<'A' | 'B'>('A');
  const [bgOriginFeatChoices, setBgOriginFeatChoices] = useState<OriginFeatChoicesState>({});

  const [speciesSize, setSpeciesSize] = useState<'Pequeño' | 'Mediano'>('Mediano');
  const [speciesLineage, setSpeciesLineage] = useState<string>('');
  const [speciesSpellAbility, setSpeciesSpellAbility] = useState<'int' | 'wis' | 'cha'>('int');
  const [speciesExtraSkill, setSpeciesExtraSkill] = useState<string>('perception');
  const [speciesExtraFeatId, setSpeciesExtraFeatId] = useState<string>('duro');
  const [speciesExtraFeatChoices, setSpeciesExtraFeatChoices] = useState<OriginFeatChoicesState>({});
  const [extraLanguages, setExtraLanguages] = useState<string[]>(['Elfo', 'Enano']);

  // Ability scores
  const [abilityMethod, setAbilityMethod] = useState<'standard_array' | 'point_buy' | 'rolled'>('standard_array');
  const [baseAbilities, setBaseAbilities] = useState<AbilityScores>({
    str: 15,
    dex: 14,
    con: 13,
    int: 8,
    wis: 10,
    cha: 12,
  });
  const [rolledPool, setRolledPool] = useState<number[] | null>(null);
  const [rolling, setRolling] = useState(false);

  // Level 1 class choices
  const [skills, setSkills] = useState<string[]>(['acrobatics', 'survival']);
  const [replacementSkills, setReplacementSkills] = useState<string[]>([]);
  const [classToolChoices, setClassToolChoices] = useState<string[]>([]);
  const [replacementTools, setReplacementTools] = useState<string[]>([]);
  const [rogueExtraLanguage, setRogueExtraLanguage] = useState<string>('Goblin');
  const [classEquipChoice, setClassEquipChoice] = useState<'A' | 'B' | 'C'>('A');
  const [weaponMasteries, setWeaponMasteries] = useState<string[]>(['espadon', 'mangual', 'jabalina']);
  const [fightingStyleId, setFightingStyleId] = useState<string>('defensa');
  const [classOrder, setClassOrder] = useState<string>('');
  const [eldritchInvocations, setEldritchInvocations] = useState<string[]>([]);
  const [expertise, setExpertise] = useState<string[]>([]);
  const [cantripsAdded, setCantripsAdded] = useState<string[]>([]);
  const [spellbookAdded, setSpellbookAdded] = useState<string[]>([]);
  const [spellsAdded, setSpellsAdded] = useState<string[]>([]);

  // Class spells pool loaded from backend
  const [classSpellsPool, setClassSpellsPool] = useState<SpellDto[]>([]);
  const [spellSearch, setSpellSearch] = useState('');

  // Identity
  const [name, setName] = useState('');
  const [alignment, setAlignment] = useState('Neutral bueno');
  const [appearance, setAppearance] = useState('');
  const [personality, setPersonality] = useState('');
  const [backstory, setBackstory] = useState('');
  const [trinket, setTrinket] = useState('');

  // Live backend preview & submission state
  const [preview, setPreview] = useState<{
    valid: boolean;
    errors: string[];
    sheet: ComputedCharacterSheet | null;
  }>({ valid: false, errors: [], sheet: null });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => compendium.classes.find(c => c.id === classId)!,
    [compendium.classes, classId]
  );
  const selectedBg = useMemo(
    () => compendium.backgrounds.find(b => b.id === backgroundId)!,
    [compendium.backgrounds, backgroundId]
  );
  const selectedSpecies = useMemo(
    () => compendium.species.find(s => s.id === speciesId)!,
    [compendium.species, speciesId]
  );

  // Reset class-specific selections cleanly when switching class
  useEffect(() => {
    setBaseAbilities(selectedClass.recommendedStandardArray);
    setClassEquipChoice('A');
    // Pick default skills avoiding background duplicates
    const bgSet = new Set(selectedBg.skills);
    const defaultSkills = selectedClass.skillChoices.options
      .filter(s => !bgSet.has(s))
      .slice(0, selectedClass.skillChoices.count);
    setSkills(defaultSkills);

    // Masteries (filtered by class eligibility: Barbarian melee-only, Rogue proficient-only)
    const wmCount = selectedClass.weaponMasteriesByLevel?.[0] || 0;
    if (wmCount > 0) {
      const eligibleWeapons = compendium.weapons.filter(w => {
        if (selectedClass.id === 'barbaro') return w.rangeType === 'Cuerpo a cuerpo';
        if (selectedClass.id === 'picaro') {
          if (w.category === 'Sencilla') return true;
          return w.properties.some(p => p.toLowerCase().includes('sutil') || p.toLowerCase().includes('ligera'));
        }
        return true;
      });
      setWeaponMasteries(eligibleWeapons.slice(0, wmCount).map(w => w.id));
    } else {
      setWeaponMasteries([]);
    }

    // Class tool choices (Bard 3 instruments, Monk 1 artisan/musical)
    if (selectedClass.toolChoice) {
      const pool = selectedClass.toolChoice.categories.flatMap(cat => compendium.tools[cat]);
      setClassToolChoices(pool.slice(0, selectedClass.toolChoice.count));
    } else {
      setClassToolChoices([]);
    }
    setReplacementSkills([]);
    setReplacementTools([]);

    // Class order defaults
    const orderChoice = selectedClass.features
      .filter(f => f.level === 1)
      .flatMap(f => f.choices || [])
      .find(c => c.type === 'class_order');
    setClassOrder(orderChoice?.options?.[0]?.id || '');

    // Fighting style default
    const hasFs = selectedClass.features
      .filter(f => f.level === 1)
      .flatMap(f => f.choices || [])
      .some(c => c.type === 'fighting_style');
    setFightingStyleId(hasFs ? 'defensa' : '');

    // Invocations default
    const hasInv = selectedClass.features
      .filter(f => f.level === 1)
      .flatMap(f => f.choices || [])
      .some(c => c.type === 'eldritch_invocation');
    setEldritchInvocations(hasInv ? ['pacto_del_filo'] : []);

    // Expertise default (Rogue)
    const expChoice = selectedClass.features
      .filter(f => f.level === 1)
      .flatMap(f => f.choices || [])
      .find(c => c.type === 'expertise');
    setExpertise(expChoice ? defaultSkills.slice(0, expChoice.count) : []);

    setCantripsAdded([]);
    setSpellbookAdded([]);
    setSpellsAdded([]);
  }, [selectedClass]);

  // Reset background sub-choices when background changes
  useEffect(() => {
    setBgPlus2(selectedBg.abilityOptions[0]);
    setBgPlus1(selectedBg.abilityOptions[1]);
    setBgOriginFeatChoices({});
    if (selectedBg.toolProficiency.chooseFromCategory) {
      const cat = selectedBg.toolProficiency.chooseFromCategory;
      setBgToolChoice(compendium.tools[cat][0] || '');
    } else {
      setBgToolChoice(selectedBg.toolProficiency.fixed || '');
    }
  }, [selectedBg, compendium.tools]);

  // Reset species sub-choices when species changes
  useEffect(() => {
    setSpeciesSize(selectedSpecies.sizeOptions[0]);
    const lin = selectedSpecies.choices?.find(c => c.id === 'lineage');
    setSpeciesLineage(lin?.options?.[0]?.id || '');
    setSpeciesExtraFeatChoices({});
    if (selectedSpecies.id === 'elfo') {
      setSpeciesExtraSkill('perception');
      setSpeciesExtraFeatId('');
    } else if (selectedSpecies.id === 'humano') {
      setSpeciesExtraSkill('perception');
      const altOriginFeat = compendium.feats.find(
        f => f.category === 'origin' && f.id !== selectedBg.originFeatId
      );
      setSpeciesExtraFeatId(altOriginFeat?.id || 'duro');
    } else {
      setSpeciesExtraSkill('');
      setSpeciesExtraFeatId('');
    }
  }, [selectedSpecies, selectedBg.originFeatId, compendium.feats]);

  // Load class spells from backend when class has spellcasting
  useEffect(() => {
    if (!selectedClass.spellcasting) {
      setClassSpellsPool([]);
      return;
    }
    api
      .searchSpells({ classId: selectedClass.spellcasting.spellListId, maxLevel: 1 })
      .then(list => setClassSpellsPool(list))
      .catch(() => setClassSpellsPool([]));
  }, [selectedClass]);

  const backgroundBonuses = useMemo(() => {
    const out: Partial<Record<AbilityKey, number>> = {};
    if (bgAbilityMode === '1-1-1') {
      for (const ab of selectedBg.abilityOptions) out[ab] = 1;
    } else {
      out[bgPlus2] = 2;
      out[bgPlus1] = 1;
    }
    return out;
  }, [bgAbilityMode, bgPlus2, bgPlus1, selectedBg]);

  const payload = useMemo(
    () => ({
      name: name.trim() || 'Nuevo Aventurero',
      alignment,
      appearance,
      personality,
      backstory,
      trinket,
      classId,
      abilityMethod,
      baseAbilities,
      backgroundId,
      backgroundChoices: {
        abilityBonuses: backgroundBonuses,
        toolChoice: bgToolChoice,
        equipmentChoice: bgEquipChoice,
        originFeatChoices: Object.keys(bgOriginFeatChoices).length ? bgOriginFeatChoices : undefined,
      },
      speciesId,
      speciesChoices: {
        size: speciesSize,
        lineage: speciesLineage || undefined,
        spellcastingAbility: selectedSpecies.innateSpellcasting?.chooseAbility ? speciesSpellAbility : undefined,
        extraSkill: speciesExtraSkill || undefined,
        extraOriginFeatId: speciesExtraFeatId || undefined,
        extraOriginFeatChoices: Object.keys(speciesExtraFeatChoices).length ? speciesExtraFeatChoices : undefined,
      },
      languages: ['Común', ...extraLanguages],
      level1Choices: {
        skills,
        replacementSkills: replacementSkills.length ? replacementSkills : undefined,
        toolChoices: classToolChoices.length ? classToolChoices : undefined,
        replacementTools: replacementTools.length ? replacementTools : undefined,
        extraLanguage: classId === 'picaro' ? rogueExtraLanguage || undefined : undefined,
        equipmentChoice: classEquipChoice,
        weaponMasteries: weaponMasteries.length ? weaponMasteries : undefined,
        fightingStyleId: fightingStyleId || undefined,
        classOrder: classOrder || undefined,
        eldritchInvocations: eldritchInvocations.length ? eldritchInvocations : undefined,
        expertise: expertise.length ? expertise : undefined,
        cantripsAdded: cantripsAdded.length ? cantripsAdded : undefined,
        spellbookAdded: classId === 'mago' && spellbookAdded.length ? spellbookAdded : undefined,
        spellsAdded: spellsAdded.length ? spellsAdded : undefined,
      },
    }),
    [
      name,
      alignment,
      appearance,
      personality,
      backstory,
      trinket,
      classId,
      abilityMethod,
      baseAbilities,
      backgroundId,
      backgroundBonuses,
      bgToolChoice,
      bgEquipChoice,
      bgOriginFeatChoices,
      speciesId,
      speciesSize,
      speciesLineage,
      speciesSpellAbility,
      speciesExtraSkill,
      speciesExtraFeatId,
      speciesExtraFeatChoices,
      extraLanguages,
      skills,
      replacementSkills,
      classToolChoices,
      replacementTools,
      rogueExtraLanguage,
      classEquipChoice,
      weaponMasteries,
      fightingStyleId,
      classOrder,
      eldritchInvocations,
      expertise,
      cantripsAdded,
      spellbookAdded,
      spellsAdded,
      selectedSpecies.innateSpellcasting?.chooseAbility,
    ]
  );

  // Live backend preview (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .previewLevel1(payload)
        .then(res => setPreview(res))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [payload]);

  const lvl1MasteriesRequired = selectedClass.weaponMasteriesByLevel?.[0] || 0;
  const lvl1ChoicesMeta = selectedClass.features.filter(f => f.level === 1).flatMap(f => f.choices || []);
  const needsFightingStyle = lvl1ChoicesMeta.some(c => c.type === 'fighting_style');
  const orderChoiceMeta = lvl1ChoicesMeta.find(c => c.type === 'class_order');
  const invocationChoiceMeta = lvl1ChoicesMeta.find(c => c.type === 'eldritch_invocation');
  const expertiseChoiceMeta = lvl1ChoicesMeta.find(c => c.type === 'expertise');

  const requiredCantrips =
    (selectedClass.spellcasting?.cantripsByLevel?.[0] || 0) +
    ((classId === 'clerigo' && classOrder === 'taumaturgo') ||
    (classId === 'druida' && classOrder === 'mago_druida')
      ? 1
      : 0);
  const requiredPreparedSpells = selectedClass.spellcasting?.preparedSpellsByLevel?.[0] || 0;

  const pointBuyUsed = ABILITY_KEYS.reduce((acc, k) => acc + (POINT_BUY_COSTS[baseAbilities[k]] ?? 0), 0);

  async function handleRollAbilities() {
    setRolling(true);
    try {
      const res = await api.rollAbilities();
      setRolledPool(res.scores);
      // Auto-assign highest rolls to class recommended priority
      const priority = [...ABILITY_KEYS].sort(
        (a, b) => selectedClass.recommendedStandardArray[b] - selectedClass.recommendedStandardArray[a]
      );
      const next = { ...baseAbilities };
      priority.forEach((k, idx) => {
        next[k] = res.scores[idx];
      });
      setBaseAbilities(next);
    } finally {
      setRolling(false);
    }
  }

  async function handleRollTrinket() {
    try {
      const res = await api.rollTrinket();
      setTrinket(`(#${res.roll}) ${res.text}`);
    } catch {}
  }

  function toggleArraySelection(list: string[], id: string, max: number, setter: (v: string[]) => void) {
    if (list.includes(id)) {
      setter(list.filter(x => x !== id));
    } else if (list.length < max) {
      setter([...list, id]);
    }
  }

  async function handleSubmit() {
    if (!name.trim()) {
      setSubmitError('Por favor ingresa un nombre para tu personaje.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await api.createCharacter({ ...payload, name: name.trim() });
      onCreated(created);
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const baseSkillSources = [
    ...selectedBg.skills,
    ...skills,
    ...(speciesExtraSkill ? [speciesExtraSkill] : []),
  ];
  const uniqueBaseSkills = new Set(baseSkillSources);
  const duplicateSkillsNeeded = baseSkillSources.length - uniqueBaseSkills.size;

  const bgToolActual = selectedBg.toolProficiency.fixed || bgToolChoice;
  const classToolSources = [...(selectedClass.toolProficiencies || []), ...classToolChoices];
  const allToolSources = [...(bgToolActual ? [bgToolActual] : []), ...classToolSources];
  const uniqueToolsSoFar = new Set(allToolSources);
  const duplicateToolsNeeded = allToolSources.length - uniqueToolsSoFar.size;

  const allProficientSkillsSoFar = new Set([
    ...selectedBg.skills,
    ...skills,
    ...replacementSkills,
    ...(bgOriginFeatChoices.skilledSkills || []),
    ...(speciesExtraFeatChoices.skilledSkills || []),
    ...(speciesExtraSkill ? [speciesExtraSkill] : []),
  ]);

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

  const filteredCantrips = classSpellsPool.filter(
    s => s.level === 0 && (!spellSearch || s.name.toLowerCase().includes(spellSearch.toLowerCase()))
  );
  const filteredLevel1Spells = classSpellsPool.filter(
    s => s.level === 1 && (!spellSearch || s.name.toLowerCase().includes(spellSearch.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Top bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-medium text-stone-300 transition hover:bg-stone-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-amber-100">
              Forjar Personaje — Nivel 1
            </h1>
            <p className="text-xs text-stone-400">Reglas oficiales del Manual del Jugador 2024</p>
          </div>
        </div>

        {/* Stepper */}
        <div className="flex flex-wrap items-center gap-1.5">
          {STEPS.map(s => (
            <button
              key={s.id}
              onClick={() => setStep(s.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                step === s.id
                  ? 'bg-amber-500 text-stone-950'
                  : step > s.id
                    ? 'border border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : 'border border-stone-800 bg-stone-900 text-stone-400 hover:text-stone-200'
              }`}
            >
              {s.id}. {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Wizard Column */}
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-6 shadow-xl">
            {/* STEP 1: CLASS */}
            {step === 1 && (
              <div>
                <h2 className="font-display text-xl font-bold text-amber-200">Paso 1: Elige tu Clase</h2>
                <p className="mt-1 text-sm text-stone-400">
                  Tu clase define tu vocación, dado de golpe, competencias, maestrías de armas o magia y toda tu progresión hasta nivel 20.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {compendium.classes.map(cls => {
                    const active = cls.id === classId;
                    return (
                      <button
                        key={cls.id}
                        onClick={() => setClassId(cls.id)}
                        className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/10 shadow-md shadow-amber-500/10'
                            : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-base font-bold text-stone-100">{cls.name}</span>
                          <span className="rounded-md bg-stone-800 px-2 py-0.5 text-xs font-semibold text-amber-300">
                            d{cls.hitDie}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-stone-400 line-clamp-2">{cls.roleSummary}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded bg-stone-800/80 px-2 py-0.5 text-stone-300">
                            Principal: {cls.primaryAbilities.map(a => ABILITY_SHORT[a]).join('/')}
                          </span>
                          <span className="rounded bg-stone-800/80 px-2 py-0.5 text-stone-400">
                            Salv: {cls.savingThrows.map(a => ABILITY_SHORT[a]).join(', ')}
                          </span>
                          {cls.spellcasting && (
                            <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-indigo-300">
                              Lanzador ({ABILITY_SHORT[cls.spellcasting.ability]})
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Class Level 1 Features Preview */}
                <div className="mt-6 rounded-xl border border-stone-800 bg-stone-950/70 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Rasgos de {selectedClass.name} en Nivel 1
                  </h3>
                  <div className="mt-3 space-y-2">
                    {selectedClass.features
                      .filter(f => f.level === 1)
                      .map(f => (
                        <div key={f.id} className="text-xs">
                          <span className="font-semibold text-stone-100">{f.name}:</span>{' '}
                          <span className="text-stone-400">{f.summary}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: ORIGIN (BACKGROUND + SPECIES + LANGUAGES) */}
            {step === 2 && (
              <div className="space-y-8">
                {/* Background */}
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-200">
                    Paso 2: Origen — Trasfondo, Especie e Idiomas
                  </h2>
                  <p className="mt-1 text-sm text-stone-400">
                    En D&amp;D 2024 tu Trasfondo define los bonos de característica (+2/+1 o +1/+1/+1), una Dote de origen, 2 habilidades y una herramienta.
                  </p>

                  <h3 className="mt-5 text-sm font-bold uppercase tracking-wider text-stone-300">
                    Trasfondo (16 oficiales)
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {compendium.backgrounds.map(bg => {
                      const active = bg.id === backgroundId;
                      return (
                        <button
                          key={bg.id}
                          onClick={() => setBackgroundId(bg.id)}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-amber-400 bg-amber-500/10'
                              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                          }`}
                        >
                          <div className="text-sm font-semibold text-stone-100">{bg.name}</div>
                          <div className="mt-1 text-[11px] text-amber-300/90">
                            {bg.abilityOptions.map(a => ABILITY_SHORT[a]).join(' · ')}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected background details */}
                  <div className="mt-4 rounded-xl border border-stone-800 bg-stone-950/70 p-4 text-xs">
                    <div className="font-semibold text-amber-200">{selectedBg.name}</div>
                    <p className="mt-1 text-stone-400">{selectedBg.summary}</p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <span className="text-stone-400">Dote de origen: </span>
                        <span className="font-semibold text-stone-100">
                          {compendium.feats.find(f => f.id === selectedBg.originFeatId)?.name}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-400">Habilidades: </span>
                        <span className="font-semibold text-stone-100">
                          {selectedBg.skills
                            .map(sid => compendium.skills.find(s => s.id === sid)?.name)
                            .join(', ')}
                        </span>
                      </div>
                    </div>

                    {selectedBg.toolProficiency.chooseFromCategory && (
                      <div className="mt-3">
                        <label className="block text-stone-300 font-medium mb-1">
                          {selectedBg.toolProficiency.label}:
                        </label>
                        <select
                          value={bgToolChoice}
                          onChange={e => setBgToolChoice(e.target.value)}
                          className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-stone-100"
                        >
                          {compendium.tools[selectedBg.toolProficiency.chooseFromCategory].map(t => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        onClick={() => setBgEquipChoice('A')}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-left text-xs ${
                          bgEquipChoice === 'A'
                            ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                            : 'border-stone-700 bg-stone-900 text-stone-400'
                        }`}
                      >
                        <strong>Opción A:</strong> {selectedBg.equipmentOptionA.label}
                      </button>
                      <button
                        onClick={() => setBgEquipChoice('B')}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs ${
                          bgEquipChoice === 'B'
                            ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                            : 'border-stone-700 bg-stone-900 text-stone-400'
                        }`}
                      >
                        <strong>Opción B:</strong> {selectedBg.goldOptionB} po
                      </button>
                    </div>

                    <OriginFeatChoicesPanel
                      featId={selectedBg.originFeatId}
                      label={`Trasfondo (${selectedBg.name})`}
                      compendium={compendium}
                      value={bgOriginFeatChoices}
                      onChange={setBgOriginFeatChoices}
                    />
                  </div>
                </div>

                {/* Species */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-300">
                    Especie (10 oficiales)
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {compendium.species.map(sp => {
                      const active = sp.id === speciesId;
                      return (
                        <button
                          key={sp.id}
                          onClick={() => setSpeciesId(sp.id)}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-amber-400 bg-amber-500/10'
                              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                          }`}
                        >
                          <div className="text-sm font-semibold text-stone-100">{sp.name}</div>
                          <div className="mt-0.5 text-[11px] text-stone-400">
                            {sp.speed} m{sp.darkvision ? ` · Osc. ${sp.darkvision}m` : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 rounded-xl border border-stone-800 bg-stone-950/70 p-4 text-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-amber-200">{selectedSpecies.name}</span>
                        <span className="ml-2 text-stone-400">{selectedSpecies.summary}</span>
                      </div>
                      {selectedSpecies.sizeOptions.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-stone-400">Tamaño:</span>
                          {selectedSpecies.sizeOptions.map(sz => (
                            <button
                              key={sz}
                              onClick={() => setSpeciesSize(sz)}
                              className={`cursor-pointer rounded-md border px-2.5 py-1 ${
                                speciesSize === sz
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                  : 'border-stone-700 bg-stone-900 text-stone-400'
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Lineage choice */}
                    {selectedSpecies.choices?.find(c => c.id === 'lineage') && (
                      <div>
                        <label className="block font-medium text-stone-300 mb-1">
                          {selectedSpecies.choices.find(c => c.id === 'lineage')!.label}:
                        </label>
                        <select
                          value={speciesLineage}
                          onChange={e => setSpeciesLineage(e.target.value)}
                          className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-stone-100"
                        >
                          {selectedSpecies.choices
                            .find(c => c.id === 'lineage')!
                            .options?.map(opt => (
                              <option key={opt.id} value={opt.id}>
                                {opt.name} — {opt.description}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}

                    {/* Elf / Human extra skill */}
                    {(selectedSpecies.id === 'humano' || selectedSpecies.id === 'elfo') && (
                      <div>
                        <label className="block font-medium text-stone-300 mb-1">
                          {selectedSpecies.id === 'humano'
                            ? 'Habilidoso (1 habilidad adicional):'
                            : 'Sentidos agudos (1 habilidad):'}
                        </label>
                        <select
                          value={speciesExtraSkill}
                          onChange={e => setSpeciesExtraSkill(e.target.value)}
                          className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-stone-100"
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

                    {/* Species innate spellcasting ability (Elf, Gnome, Tiefling) */}
                    {selectedSpecies.innateSpellcasting?.chooseAbility && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-stone-300">
                          Aptitud mágica de {selectedSpecies.name}:
                        </span>
                        {(['int', 'wis', 'cha'] as const).map(ab => (
                          <button
                            key={ab}
                            onClick={() => setSpeciesSpellAbility(ab)}
                            className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold ${
                              speciesSpellAbility === ab
                                ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                                : 'border-stone-700 bg-stone-900 text-stone-400'
                            }`}
                          >
                            {ABILITY_NAMES[ab]}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Human extra origin feat */}
                    {selectedSpecies.id === 'humano' && (
                      <div>
                        <label className="block font-medium text-stone-300 mb-1">
                          Versátil (2ª Dote de Origen):
                        </label>
                        <select
                          value={speciesExtraFeatId}
                          onChange={e => {
                            setSpeciesExtraFeatId(e.target.value);
                            setSpeciesExtraFeatChoices({});
                          }}
                          className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-stone-100"
                        >
                          {compendium.feats
                            .filter(
                              f =>
                                f.category === 'origin' &&
                                (f.repeatable || f.id !== selectedBg.originFeatId)
                            )
                            .map(f => (
                              <option key={f.id} value={f.id}>
                                {f.name} — {f.summary.slice(0, 90)}
                              </option>
                            ))}
                        </select>
                        <OriginFeatChoicesPanel
                          featId={speciesExtraFeatId}
                          label="Humano (Versátil)"
                          compendium={compendium}
                          value={speciesExtraFeatChoices}
                          onChange={setSpeciesExtraFeatChoices}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2 pt-2 border-t border-stone-800 sm:grid-cols-2">
                      {selectedSpecies.traits.map(tr => (
                        <div key={tr.name}>
                          <span className="font-semibold text-stone-200">{tr.name}:</span>{' '}
                          <span className="text-stone-400">{tr.summary}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Languages */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-300">
                    Idiomas (Común + 2 estándar)
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200">
                      Común (fijo)
                    </span>
                    {compendium.languages.standard
                      .filter(l => l !== 'Común')
                      .map(lang => {
                        const selected = extraLanguages.includes(lang);
                        return (
                          <button
                            key={lang}
                            onClick={() => toggleArraySelection(extraLanguages, lang, 2, setExtraLanguages)}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs transition ${
                              selected
                                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                                : 'border-stone-700 bg-stone-900 text-stone-400 hover:border-stone-600'
                            }`}
                          >
                            {lang}
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: ABILITY SCORES */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-200">
                    Paso 3: Puntuaciones de Característica
                  </h2>
                  <p className="mt-1 text-sm text-stone-400">
                    Genera tus seis puntuaciones base y aplica los bonos de tu trasfondo ({selectedBg.name}).
                  </p>
                </div>

                {/* Method selector */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'standard_array' as const, label: 'Conjunto estándar (15,14,13,12,10,8)' },
                    { id: 'point_buy' as const, label: 'Compra de puntos (27 pts)' },
                    { id: 'rolled' as const, label: 'Tirar 4d6 (descarta menor)' },
                  ].map(m => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setAbilityMethod(m.id);
                        if (m.id === 'standard_array') setBaseAbilities(selectedClass.recommendedStandardArray);
                        if (m.id === 'point_buy')
                          setBaseAbilities({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
                      }}
                      className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        abilityMethod === m.id
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                          : 'border-stone-700 bg-stone-950 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {abilityMethod === 'standard_array' && (
                  <div className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs">
                    <span className="text-stone-300">
                      Asigna cada valor del conjunto estándar una sola vez: <strong>15, 14, 13, 12, 10, 8</strong>
                    </span>
                    <button
                      onClick={() => setBaseAbilities(selectedClass.recommendedStandardArray)}
                      className="cursor-pointer rounded-lg bg-stone-800 px-3 py-1.5 font-semibold text-amber-300 hover:bg-stone-700"
                    >
                      Sugerencia para {selectedClass.name}
                    </button>
                  </div>
                )}

                {abilityMethod === 'point_buy' && (
                  <div className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs">
                    <span className="text-stone-300">Rango 8–15. Puntos disponibles:</span>
                    <span
                      className={`text-sm font-bold ${
                        pointBuyUsed > 27 ? 'text-red-400' : pointBuyUsed === 27 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {27 - pointBuyUsed} / 27 restantes
                    </span>
                  </div>
                )}

                {abilityMethod === 'rolled' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs">
                    <div className="text-stone-300">
                      {rolledPool
                        ? `Última tirada (backend): ${rolledPool.join(', ')}`
                        : 'Pulsa para tirar 4d6 (descartando el menor) × 6 en el servidor.'}
                    </div>
                    <button
                      onClick={handleRollAbilities}
                      disabled={rolling}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 font-semibold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      <Dices className="h-4 w-4" />
                      {rolling ? 'Tirando...' : 'Tirar 4d6 en servidor'}
                    </button>
                  </div>
                )}

                {/* 6 Abilities Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {ABILITY_KEYS.map(key => {
                    const base = baseAbilities[key];
                    const bonus = backgroundBonuses[key] || 0;
                    const finalScore = base + bonus;
                    const mod = Math.floor((finalScore - 10) / 2);
                    const isPrimary = selectedClass.primaryAbilities.includes(key);
                    return (
                      <div
                        key={key}
                        className={`rounded-xl border p-4 ${
                          isPrimary ? 'border-amber-500/40 bg-amber-500/5' : 'border-stone-800 bg-stone-950/60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-stone-300">
                            {ABILITY_NAMES[key]}
                          </span>
                          {isPrimary && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              Principal
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          {abilityMethod === 'standard_array' ? (
                            <select
                              value={base}
                              onChange={e => {
                                const newVal = Number(e.target.value);
                                // Swap cleanly if another ability already holds newVal
                                const next = { ...baseAbilities };
                                const otherKey = ABILITY_KEYS.find(k => k !== key && next[k] === newVal);
                                if (otherKey) next[otherKey] = base;
                                next[key] = newVal;
                                setBaseAbilities(next);
                              }}
                              className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-base font-bold text-stone-100"
                            >
                              {STANDARD_VALUES.map(v => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() =>
                                  setBaseAbilities(prev => ({
                                    ...prev,
                                    [key]: Math.max(abilityMethod === 'point_buy' ? 8 : 3, prev[key] - 1),
                                  }))
                                }
                                className="h-7 w-7 cursor-pointer rounded-md border border-stone-700 bg-stone-900 text-sm font-bold text-stone-200 hover:bg-stone-800"
                              >
                                -
                              </button>
                              <span className="w-7 text-center text-base font-bold text-stone-100">{base}</span>
                              <button
                                onClick={() =>
                                  setBaseAbilities(prev => ({
                                    ...prev,
                                    [key]: Math.min(abilityMethod === 'point_buy' ? 15 : 18, prev[key] + 1),
                                  }))
                                }
                                className="h-7 w-7 cursor-pointer rounded-md border border-stone-700 bg-stone-900 text-sm font-bold text-stone-200 hover:bg-stone-800"
                              >
                                +
                              </button>
                            </div>
                          )}

                          <div className="text-right">
                            <div className="text-xs text-stone-400">
                              Total <strong className="text-amber-200">{finalScore}</strong>
                              {bonus > 0 && <span className="ml-1 text-emerald-400">(+{bonus})</span>}
                            </div>
                            <div className="text-lg font-bold text-amber-300">
                              {mod >= 0 ? `+${mod}` : mod}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Background Ability Bonus Distributor */}
                <div className="rounded-xl border border-amber-500/25 bg-stone-950/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-amber-200">
                        Bonos del Trasfondo {selectedBg.name}
                      </h3>
                      <p className="text-xs text-stone-400">
                        Permitidas: {selectedBg.abilityOptions.map(a => ABILITY_NAMES[a]).join(', ')}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setBgAbilityMode('2-1')}
                        className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold ${
                          bgAbilityMode === '2-1'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-stone-700 bg-stone-900 text-stone-400'
                        }`}
                      >
                        +2 / +1
                      </button>
                      <button
                        onClick={() => setBgAbilityMode('1-1-1')}
                        className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold ${
                          bgAbilityMode === '1-1-1'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-stone-700 bg-stone-900 text-stone-400'
                        }`}
                      >
                        +1 / +1 / +1
                      </button>
                    </div>
                  </div>

                  {bgAbilityMode === '2-1' && (
                    <div className="mt-3 flex flex-wrap gap-4 text-xs">
                      <div>
                        <label className="block text-stone-400 mb-1">Asignar +2 a:</label>
                        <select
                          value={bgPlus2}
                          onChange={e => {
                            const next2 = e.target.value as AbilityKey;
                            setBgPlus2(next2);
                            if (next2 === bgPlus1) {
                              const alt = selectedBg.abilityOptions.find(a => a !== next2)!;
                              setBgPlus1(alt);
                            }
                          }}
                          className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-stone-100"
                        >
                          {selectedBg.abilityOptions.map(a => (
                            <option key={a} value={a}>
                              {ABILITY_NAMES[a]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-stone-400 mb-1">Asignar +1 a:</label>
                        <select
                          value={bgPlus1}
                          onChange={e => setBgPlus1(e.target.value as AbilityKey)}
                          className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-stone-100"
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
              </div>
            )}

            {/* STEP 4: CLASS SKILLS, LEVEL 1 FEATURES, SPELLS & EQUIPMENT */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-200">
                    Paso 4: Elecciones de {selectedClass.name} (Nivel 1)
                  </h2>
                  <p className="mt-1 text-sm text-stone-400">
                    Configura tus competencias, rasgos iniciales, maestrías de armas, magia y equipo inicial.
                  </p>
                </div>

                {/* Class Skills */}
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-stone-200">
                      Habilidades de {selectedClass.name} ({skills.length} / {selectedClass.skillChoices.count})
                    </h3>
                    <span className="text-xs text-stone-400">
                      Ya tienes por origen:{' '}
                      {selectedBg.skills.map(id => compendium.skills.find(s => s.id === id)?.name).join(', ')}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {selectedClass.skillChoices.options.map(skId => {
                      const sk = compendium.skills.find(s => s.id === skId)!;
                      const picked = skills.includes(skId);
                      const fromBg = selectedBg.skills.includes(skId);
                      return (
                        <button
                          key={skId}
                          onClick={() =>
                            toggleArraySelection(skills, skId, selectedClass.skillChoices.count, setSkills)
                          }
                          className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                            picked
                              ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                              : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                          }`}
                        >
                          <span>
                            {sk.name} <span className="text-stone-500">({ABILITY_SHORT[sk.ability]})</span>
                          </span>
                          {fromBg && <span className="text-[10px] text-amber-400">Origen</span>}
                        </button>
                      );
                    })}
                  </div>

                  {/* Duplicate skill replacement (PHB 2024 rule) */}
                  {duplicateSkillsNeeded > 0 && (
                    <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-950/20 p-3">
                      <div className="text-xs font-semibold text-amber-200">
                        Regla PHB 2024 — Reemplazo de habilidad duplicada ({replacementSkills.length} / {duplicateSkillsNeeded})
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-400">
                        Repetiste una habilidad entre Trasfondo, Especie y Clase: elige cualquier otra habilidad libre.
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {compendium.skills
                          .filter(s => !uniqueBaseSkills.has(s.id))
                          .map(s => {
                            const picked = replacementSkills.includes(s.id);
                            return (
                              <button
                                key={s.id}
                                onClick={() =>
                                  toggleArraySelection(
                                    replacementSkills,
                                    s.id,
                                    duplicateSkillsNeeded,
                                    setReplacementSkills
                                  )
                                }
                                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs ${
                                  picked
                                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                    : 'border-stone-700 bg-stone-900 text-stone-300'
                                }`}
                              >
                                {s.name}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Class Tool Choices (Bard 3 musical instruments, Monk 1 artisan/musical) */}
                {selectedClass.toolChoice && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-200">
                      {selectedClass.toolChoice.label} ({classToolChoices.length} / {selectedClass.toolChoice.count})
                    </h3>
                    <div className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                      {selectedClass.toolChoice.categories
                        .flatMap(cat => compendium.tools[cat])
                        .map(t => {
                          const picked = classToolChoices.includes(t);
                          return (
                            <button
                              key={t}
                              onClick={() =>
                                toggleArraySelection(
                                  classToolChoices,
                                  t,
                                  selectedClass.toolChoice!.count,
                                  setClassToolChoices
                                )
                              }
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs ${
                                picked
                                  ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                                  : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Duplicate Tool Replacement (e.g. Rogue + Criminal) */}
                {duplicateToolsNeeded > 0 && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3">
                    <div className="text-xs font-semibold text-amber-200">
                      Regla PHB 2024 — Reemplazo de herramienta duplicada ({replacementTools.length} / {duplicateToolsNeeded})
                    </div>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      Tu trasfondo y tu clase otorgan la misma herramienta: elige otra herramienta en su lugar.
                    </p>
                    <div className="mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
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
                              onClick={() =>
                                toggleArraySelection(
                                  replacementTools,
                                  t,
                                  duplicateToolsNeeded,
                                  setReplacementTools
                                )
                              }
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs ${
                                picked
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                  : 'border-stone-700 bg-stone-900 text-stone-300'
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Rogue L1 Extra Language (Thieves' Cant) */}
                {selectedClass.id === 'picaro' && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-200">
                      Jerga de ladrones — Idioma adicional
                    </h3>
                    <p className="text-xs text-stone-400 mb-1.5">
                      En D&amp;D 2024, Jerga de ladrones otorga además 1 idioma adicional a tu elección.
                    </p>
                    <select
                      value={rogueExtraLanguage}
                      onChange={e => setRogueExtraLanguage(e.target.value)}
                      className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-stone-100"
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

                {/* Class Order (Cleric / Druid) */}
                {orderChoiceMeta && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-200">{orderChoiceMeta.label}</h3>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {orderChoiceMeta.options?.map(opt => (
                        <button
                          key={opt.id}
                          onClick={() => setClassOrder(opt.id)}
                          className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                            classOrder === opt.id
                              ? 'border-amber-400 bg-amber-500/15'
                              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                          }`}
                        >
                          <div className="text-sm font-semibold text-stone-100">{opt.name}</div>
                          <p className="mt-1 text-xs text-stone-400">{opt.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Fighting Style (Fighter Level 1) */}
                {needsFightingStyle && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-200">Estilo de Combate (Nivel 1)</h3>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {compendium.feats
                        .filter(f => f.category === 'fighting_style')
                        .map(fs => (
                          <button
                            key={fs.id}
                            onClick={() => setFightingStyleId(fs.id)}
                            className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition ${
                              fightingStyleId === fs.id
                                ? 'border-amber-400 bg-amber-500/15'
                                : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                            }`}
                          >
                            <div className="font-semibold text-stone-100">{fs.name}</div>
                            <p className="mt-1 text-stone-400 line-clamp-2">{fs.summary}</p>
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Weapon Masteries */}
                {lvl1MasteriesRequired > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-200">
                      Maestría con Armas ({weaponMasteries.length} / {lvl1MasteriesRequired})
                    </h3>
                    <div className="mt-2 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                      {eligibleMasteryWeapons.map(w => {
                        const m = compendium.weaponMasteries.find(x => x.id === w.masteryId);
                        const picked = weaponMasteries.includes(w.id);
                        return (
                          <button
                            key={w.id}
                            onClick={() =>
                              toggleArraySelection(weaponMasteries, w.id, lvl1MasteriesRequired, setWeaponMasteries)
                            }
                            className={`cursor-pointer rounded-lg border p-2.5 text-left text-xs transition ${
                              picked
                                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                                : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                            }`}
                          >
                            <div className="font-semibold">{w.name}</div>
                            <div className="text-[11px] text-amber-400/90">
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
                    <h3 className="text-sm font-bold text-stone-200">
                      Invocación Sobrenatural ({eldritchInvocations.length} / {invocationChoiceMeta.count})
                    </h3>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {compendium.eldritchInvocations
                        .filter(i => i.minWarlockLevel <= 1)
                        .map(inv => {
                          const picked = eldritchInvocations.includes(inv.id);
                          return (
                            <button
                              key={inv.id}
                              onClick={() =>
                                toggleArraySelection(
                                  eldritchInvocations,
                                  inv.id,
                                  invocationChoiceMeta.count,
                                  setEldritchInvocations
                                )
                              }
                              className={`cursor-pointer rounded-xl border p-3 text-left text-xs ${
                                picked
                                  ? 'border-amber-400 bg-amber-500/15'
                                  : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                              }`}
                            >
                              <div className="font-semibold text-stone-100">{inv.name}</div>
                              <p className="mt-1 text-stone-400">{inv.summary}</p>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Rogue Level 1 Expertise */}
                {expertiseChoiceMeta && (
                  <div>
                    <h3 className="text-sm font-bold text-stone-200">
                      Pericia ({expertise.length} / {expertiseChoiceMeta.count})
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Array.from(allProficientSkillsSoFar).map(skId => {
                        const sk = compendium.skills.find(s => s.id === skId);
                        if (!sk) return null;
                        const picked = expertise.includes(skId);
                        return (
                          <button
                            key={skId}
                            onClick={() =>
                              toggleArraySelection(expertise, skId, expertiseChoiceMeta.count, setExpertise)
                            }
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs ${
                              picked
                                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                                : 'border-stone-700 bg-stone-900 text-stone-300'
                            }`}
                          >
                            {sk.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Level 1 Spells & Cantrips */}
                {(requiredCantrips > 0 || requiredPreparedSpells > 0) && (
                  <div className="space-y-4 rounded-xl border border-indigo-500/30 bg-indigo-950/15 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-indigo-200">
                        Magia Inicial de {selectedClass.name}
                      </h3>
                      <input
                        type="text"
                        value={spellSearch}
                        onChange={e => setSpellSearch(e.target.value)}
                        placeholder="Filtrar conjuros..."
                        className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1 text-xs text-stone-100 outline-none focus:border-indigo-400"
                      />
                    </div>

                    {requiredCantrips > 0 && (
                      <div>
                        <div className="mb-1.5 text-xs font-semibold text-stone-300">
                          Trucos ({cantripsAdded.length} / {requiredCantrips})
                        </div>
                        <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                          {filteredCantrips.map(sp => {
                            const picked = cantripsAdded.includes(sp.id);
                            return (
                              <button
                                key={sp.id}
                                onClick={() =>
                                  toggleArraySelection(cantripsAdded, sp.id, requiredCantrips, setCantripsAdded)
                                }
                                className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs ${
                                  picked
                                    ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100'
                                    : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                                }`}
                              >
                                <div className="font-semibold truncate">{sp.name}</div>
                                <div className="text-[10px] text-stone-400">{sp.school}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {selectedClass.id === 'mago' && (
                      <div className="space-y-3">
                        <div>
                          <div className="mb-1.5 text-xs font-semibold text-amber-200">
                            Libro de conjuros — Elige 6 conjuros de Nivel 1 ({spellbookAdded.length} / 6)
                          </div>
                          <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                            {filteredLevel1Spells.map(sp => {
                              const inBook = spellbookAdded.includes(sp.id);
                              return (
                                <button
                                  key={sp.id}
                                  onClick={() => {
                                    if (inBook) {
                                      setSpellbookAdded(prev => prev.filter(x => x !== sp.id));
                                      setSpellsAdded(prev => prev.filter(x => x !== sp.id));
                                    } else if (spellbookAdded.length < 6) {
                                      setSpellbookAdded(prev => [...prev, sp.id]);
                                      if (spellsAdded.length < requiredPreparedSpells) {
                                        setSpellsAdded(prev => [...prev, sp.id]);
                                      }
                                    }
                                  }}
                                  className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs ${
                                    inBook
                                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                      : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                                  }`}
                                >
                                  <div className="font-semibold truncate">{sp.name}</div>
                                  <div className="text-[10px] text-stone-400">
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
                          <div>
                            <div className="mb-1.5 text-xs font-semibold text-indigo-200">
                              Preparados hoy de tu Libro ({spellsAdded.length} / {requiredPreparedSpells})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {spellbookAdded.map(sid => {
                                const sp = classSpellsPool.find(x => x.id === sid);
                                if (!sp) return null;
                                const prep = spellsAdded.includes(sid);
                                return (
                                  <button
                                    key={sid}
                                    onClick={() =>
                                      toggleArraySelection(spellsAdded, sid, requiredPreparedSpells, setSpellsAdded)
                                    }
                                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs ${
                                      prep
                                        ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
                                        : 'border-stone-700 bg-stone-900 text-stone-400'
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

                    {selectedClass.id !== 'mago' && requiredPreparedSpells > 0 && (
                      <div>
                        <div className="mb-1.5 text-xs font-semibold text-stone-300">
                          Conjuros preparados Nivel 1 ({spellsAdded.length} / {requiredPreparedSpells})
                        </div>
                        <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                          {filteredLevel1Spells.map(sp => {
                            const picked = spellsAdded.includes(sp.id);
                            return (
                              <button
                                key={sp.id}
                                onClick={() =>
                                  toggleArraySelection(spellsAdded, sp.id, requiredPreparedSpells, setSpellsAdded)
                                }
                                className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs ${
                                  picked
                                    ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100'
                                    : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                                }`}
                              >
                                <div className="font-semibold truncate">{sp.name}</div>
                                <div className="text-[10px] text-stone-400">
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

                {/* Starting Equipment */}
                <div>
                  <h3 className="text-sm font-bold text-stone-200">Equipo Inicial de {selectedClass.name}</h3>
                  <div className="mt-2 space-y-2">
                    {selectedClass.startingEquipment.map(eq => (
                      <button
                        key={eq.code}
                        onClick={() => setClassEquipChoice(eq.code)}
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left text-xs transition ${
                          classEquipChoice === eq.code
                            ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                            : 'border-stone-800 bg-stone-950/60 text-stone-300 hover:border-stone-700'
                        }`}
                      >
                        <strong className="text-amber-300">Opción {eq.code}:</strong> {eq.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: IDENTITY & CONFIRM */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-200">
                    Paso 5: Identidad y Confirmación
                  </h2>
                  <p className="mt-1 text-sm text-stone-400">
                    Nombra a tu personaje, elige su alineamiento y, si lo deseas, tira una bagatela oficial del manual.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-300 mb-1">
                      Nombre del personaje *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Ej. Lyra Vientoestelar"
                      className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-300 mb-1">Alineamiento</label>
                    <select
                      value={alignment}
                      onChange={e => setAlignment(e.target.value)}
                      className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-500"
                    >
                      {compendium.alignments.map(a => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-stone-300">Bagatela (opcional)</label>
                    <button
                      onClick={handleRollTrinket}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-stone-800 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-stone-700"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      Tirar 1d100
                    </button>
                  </div>
                  <input
                    type="text"
                    value={trinket}
                    onChange={e => setTrinket(e.target.value)}
                    placeholder="Pulsa Tirar 1d100 o escribe un objeto misterioso..."
                    className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2 text-xs text-stone-100 outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-300 mb-1">Apariencia</label>
                    <textarea
                      rows={3}
                      value={appearance}
                      onChange={e => setAppearance(e.target.value)}
                      className="w-full rounded-xl border border-stone-700 bg-stone-950 p-3 text-xs text-stone-100 outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-300 mb-1">Personalidad / Historia</label>
                    <textarea
                      rows={3}
                      value={backstory}
                      onChange={e => setBackstory(e.target.value)}
                      className="w-full rounded-xl border border-stone-700 bg-stone-950 p-3 text-xs text-stone-100 outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {submitError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs text-red-200">
                    {submitError}
                  </div>
                )}
              </div>
            )}

            {/* Footer Navigation */}
            <div className="mt-8 flex items-center justify-between border-t border-stone-800 pt-5">
              <button
                onClick={() => setStep(s => Math.max(1, s - 1))}
                disabled={step === 1}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-4 py-2 text-xs font-semibold text-stone-300 hover:bg-stone-800 disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                Anterior
              </button>

              {step < 5 ? (
                <button
                  onClick={() => setStep(s => Math.min(5, s + 1))}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400"
                >
                  Siguiente
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !preview.valid}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {submitting ? 'Forjando...' : 'Crear Personaje Nivel 1'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Backend Preview Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-6 rounded-2xl border border-amber-500/25 bg-stone-900/90 p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h3 className="font-display text-sm font-bold text-amber-100">Vista Previa en Vivo</h3>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  preview.valid
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {preview.valid ? 'Listo' : 'Pendiente'}
              </span>
            </div>

            {preview.sheet && (
              <div className="mt-4 space-y-4">
                <div>
                  <div className="font-display text-lg font-bold text-stone-100">
                    {name.trim() || 'Sin nombre'}
                  </div>
                  <div className="text-xs text-amber-300">
                    {selectedClass.name} Nv. 1 · {selectedSpecies.name} · {selectedBg.name}
                  </div>
                </div>

                {/* Key combat numbers */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-2.5">
                    <Heart className="mx-auto h-4 w-4 text-rose-400" />
                    <div className="mt-1 text-lg font-bold text-stone-100">{preview.sheet.combat.maxHp}</div>
                    <div className="text-[10px] text-stone-400">PG Máx</div>
                  </div>
                  <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-2.5">
                    <Shield className="mx-auto h-4 w-4 text-sky-400" />
                    <div className="mt-1 text-lg font-bold text-stone-100">{preview.sheet.combat.armorClass}</div>
                    <div className="text-[10px] text-stone-400">CA</div>
                  </div>
                  <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-2.5">
                    <Swords className="mx-auto h-4 w-4 text-amber-400" />
                    <div className="mt-1 text-lg font-bold text-stone-100">
                      {preview.sheet.combat.initiative >= 0 ? `+${preview.sheet.combat.initiative}` : preview.sheet.combat.initiative}
                    </div>
                    <div className="text-[10px] text-stone-400">Iniciativa</div>
                  </div>
                </div>

                {/* Mini 6 abilities */}
                <div className="grid grid-cols-6 gap-1.5 text-center">
                  {ABILITY_KEYS.map(k => {
                    const ab = preview.sheet!.abilities[k];
                    return (
                      <div key={k} className="rounded-lg border border-stone-800 bg-stone-950/60 py-1.5">
                        <div className="text-[10px] font-bold text-stone-400">{ABILITY_SHORT[k]}</div>
                        <div className="text-xs font-bold text-amber-200">
                          {ab.modifier >= 0 ? `+${ab.modifier}` : ab.modifier}
                        </div>
                        <div className="text-[10px] text-stone-500">{ab.score}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Feats */}
                <div className="text-xs">
                  <div className="font-semibold text-stone-300">Dotes iniciales:</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {preview.sheet.feats.map((f, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200"
                      >
                        {f.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Validation checklist from backend */}
            {preview.errors.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/30 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Falta completar ({preview.errors.length}):
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-amber-200/90">
                  {preview.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
