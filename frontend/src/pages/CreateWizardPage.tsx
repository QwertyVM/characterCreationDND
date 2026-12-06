import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { api } from '../api/client';
import {
  ABILITY_KEYS,
  AbilityKey,
  AbilityScores,
  CompendiumBootstrap,
  ComputedCharacterSheet,
  SpellDto,
  StepErrorsMap,
  WizardStepKey,
} from '../types/api';
import { OriginFeatChoicesState } from '../components/OriginFeatChoicesPanel';
import { EMPTY_STEP_ERRORS, WIZARD_STEPS } from '../components/wizard/wizardMeta';
import { WizardStepper } from '../components/wizard/WizardStepper';
import { LiveCharacterPreview } from '../components/wizard/LiveCharacterPreview';
import { StepClass } from '../components/wizard/StepClass';
import { StepSpecies } from '../components/wizard/StepSpecies';
import { StepBackground } from '../components/wizard/StepBackground';
import { StepAbilities } from '../components/wizard/StepAbilities';
import { StepSpells } from '../components/wizard/StepSpells';
import { StepEquipment } from '../components/wizard/StepEquipment';
import { StepIdentity } from '../components/wizard/StepIdentity';

interface CreateWizardPageProps {
  compendium: CompendiumBootstrap;
  onCancel: () => void;
  onCreated: (sheet: ComputedCharacterSheet) => void;
}

export function CreateWizardPage({ compendium, onCancel, onCreated }: CreateWizardPageProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [visitedSteps, setVisitedSteps] = useState<Set<WizardStepKey>>(() => new Set(['class']));
  const currentStepMeta = WIZARD_STEPS[stepIdx];

  // Core selections
  const [classId, setClassId] = useState('guerrero');
  const [speciesId, setSpeciesId] = useState('humano');
  const [backgroundId, setBackgroundId] = useState('soldado');

  // Species choices
  const [speciesSize, setSpeciesSize] = useState<'Pequeño' | 'Mediano'>('Mediano');
  const [speciesLineage, setSpeciesLineage] = useState<string>('');
  const [speciesSpellAbility, setSpeciesSpellAbility] = useState<'int' | 'wis' | 'cha'>('int');
  const [speciesExtraSkill, setSpeciesExtraSkill] = useState<string>('perception');
  const [speciesExtraFeatId, setSpeciesExtraFeatId] = useState<string>('duro');
  const [speciesExtraFeatChoices, setSpeciesExtraFeatChoices] = useState<OriginFeatChoicesState>({});

  // Background & language choices
  const [bgAbilityMode, setBgAbilityMode] = useState<'2-1' | '1-1-1'>('2-1');
  const [bgPlus2, setBgPlus2] = useState<AbilityKey>('str');
  const [bgPlus1, setBgPlus1] = useState<AbilityKey>('con');
  const [bgToolChoice, setBgToolChoice] = useState('Dados');
  const [bgEquipChoice, setBgEquipChoice] = useState<'A' | 'B'>('A');
  const [bgOriginFeatChoices, setBgOriginFeatChoices] = useState<OriginFeatChoicesState>({});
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

  // Class Level 1 choices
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
  const [classSpellsPool, setClassSpellsPool] = useState<SpellDto[]>([]);

  // Identity
  const [name, setName] = useState('');
  const [alignment, setAlignment] = useState('Neutral bueno');
  const [appearance, setAppearance] = useState('');
  const [backstory, setBackstory] = useState('');
  const [trinket, setTrinket] = useState('');

  // Live backend preview
  const [preview, setPreview] = useState<{
    valid: boolean;
    errors: string[];
    stepErrors: StepErrorsMap;
    sheet: ComputedCharacterSheet | null;
  }>({ valid: false, errors: [], stepErrors: EMPTY_STEP_ERRORS, sheet: null });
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

  function goToStepKey(key: WizardStepKey) {
    const idx = WIZARD_STEPS.findIndex(s => s.key === key);
    if (idx !== -1) {
      setStepIdx(idx);
      setVisitedSteps(prev => new Set(prev).add(key));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function goToStepIndex(idx: number) {
    const clamped = Math.max(0, Math.min(WIZARD_STEPS.length - 1, idx));
    setStepIdx(clamped);
    setVisitedSteps(prev => new Set(prev).add(WIZARD_STEPS[clamped].key));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Reset class-specific selections cleanly when switching class
  useEffect(() => {
    setBaseAbilities(selectedClass.recommendedStandardArray);
    setClassEquipChoice('A');
    const bgSet = new Set(selectedBg.skills);
    const defaultSkills = selectedClass.skillChoices.options
      .filter(s => !bgSet.has(s))
      .slice(0, selectedClass.skillChoices.count);
    setSkills(defaultSkills);

    const wmCount = selectedClass.weaponMasteriesByLevel?.[0] || 0;
    if (wmCount > 0) {
      const eligible = compendium.weapons.filter(w => {
        if (selectedClass.id === 'barbaro') return w.rangeType === 'Cuerpo a cuerpo';
        if (selectedClass.id === 'picaro') {
          if (w.category === 'Sencilla') return true;
          return w.properties.some(p => p.toLowerCase().includes('sutil') || p.toLowerCase().includes('ligera'));
        }
        return true;
      });
      setWeaponMasteries(eligible.slice(0, wmCount).map(w => w.id));
    } else {
      setWeaponMasteries([]);
    }

    if (selectedClass.toolChoice) {
      const pool = selectedClass.toolChoice.categories.flatMap(cat => compendium.tools[cat]);
      setClassToolChoices(pool.slice(0, selectedClass.toolChoice.count));
    } else {
      setClassToolChoices([]);
    }

    const lvl1Choices = selectedClass.features.filter(f => f.level === 1).flatMap(f => f.choices || []);
    const orderChoice = lvl1Choices.find(c => c.type === 'class_order');
    setClassOrder(orderChoice?.options?.[0]?.id || '');

    setFightingStyleId(lvl1Choices.some(c => c.type === 'fighting_style') ? 'defensa' : '');
    setEldritchInvocations(lvl1Choices.some(c => c.type === 'eldritch_invocation') ? ['pacto_del_filo'] : []);

    const expChoice = lvl1Choices.find(c => c.type === 'expertise');
    setExpertise(expChoice ? defaultSkills.slice(0, expChoice.count) : []);

    setReplacementSkills([]);
    setReplacementTools([]);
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

  // Fetch class spells pool from backend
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
      name: name.trim(),
      alignment,
      appearance,
      personality: '',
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
        .previewLevel1({ ...payload, name: payload.name || 'Borrador' })
        .then(res => {
          // Keep identity step error accurate if user hasn't entered a real name yet
          const stepErrors: StepErrorsMap = {
            ...(res.stepErrors || EMPTY_STEP_ERRORS),
            identity: name.trim() ? res.stepErrors?.identity || [] : ['Ingresa un nombre para tu personaje.'],
          };
          const allErrors = Object.values(stepErrors).flat();
          setPreview({
            valid: allErrors.length === 0,
            errors: allErrors,
            stepErrors,
            sheet: res.sheet,
          });
        })
        .catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [payload, name]);

  async function handleRollAbilities() {
    setRolling(true);
    try {
      const res = await api.rollAbilities();
      setRolledPool(res.scores);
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-[#1B1F29] dark:text-slate-200 dark:hover:border-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-100">
              Forjar Personaje · Nivel 1
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flujo oficial D&amp;D 2024 (5.5e) · Paridad con D&amp;D Beyond y 5e.tools
            </p>
          </div>
        </div>
      </div>

      {/* 7-Step Progress Stepper */}
      <WizardStepper
        currentStep={currentStepMeta.key}
        stepErrors={preview.stepErrors}
        visitedSteps={visitedSteps}
        onSelectStep={goToStepKey}
      />

      {/* Main Content + Sticky Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-stone-200/90 bg-white/95 p-6 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-[#1B1F29]/95">
            {currentStepMeta.key === 'class' && (
              <StepClass
                compendium={compendium}
                classId={classId}
                onSelectClass={setClassId}
                selectedBgSkills={selectedBg.skills}
                skills={skills}
                onChangeSkills={setSkills}
                classOrder={classOrder}
                onChangeClassOrder={setClassOrder}
                fightingStyleId={fightingStyleId}
                onChangeFightingStyleId={setFightingStyleId}
                weaponMasteries={weaponMasteries}
                onChangeWeaponMasteries={setWeaponMasteries}
                eldritchInvocations={eldritchInvocations}
                onChangeEldritchInvocations={setEldritchInvocations}
                expertise={expertise}
                onChangeExpertise={setExpertise}
                allProficientSkillsSoFar={allProficientSkillsSoFar}
                classToolChoices={classToolChoices}
                onChangeClassToolChoices={setClassToolChoices}
                rogueExtraLanguage={rogueExtraLanguage}
                onChangeRogueExtraLanguage={setRogueExtraLanguage}
                extraLanguages={extraLanguages}
              />
            )}

            {currentStepMeta.key === 'species' && (
              <StepSpecies
                compendium={compendium}
                speciesId={speciesId}
                onSelectSpecies={setSpeciesId}
                speciesSize={speciesSize}
                onChangeSpeciesSize={setSpeciesSize}
                speciesLineage={speciesLineage}
                onChangeSpeciesLineage={setSpeciesLineage}
                speciesSpellAbility={speciesSpellAbility}
                onChangeSpeciesSpellAbility={setSpeciesSpellAbility}
                speciesExtraSkill={speciesExtraSkill}
                onChangeSpeciesExtraSkill={setSpeciesExtraSkill}
                speciesExtraFeatId={speciesExtraFeatId}
                onChangeSpeciesExtraFeatId={setSpeciesExtraFeatId}
                speciesExtraFeatChoices={speciesExtraFeatChoices}
                onChangeSpeciesExtraFeatChoices={setSpeciesExtraFeatChoices}
                backgroundOriginFeatId={selectedBg.originFeatId}
              />
            )}

            {currentStepMeta.key === 'background' && (
              <StepBackground
                compendium={compendium}
                backgroundId={backgroundId}
                onSelectBackground={setBackgroundId}
                bgToolChoice={bgToolChoice}
                onChangeBgToolChoice={setBgToolChoice}
                bgOriginFeatChoices={bgOriginFeatChoices}
                onChangeBgOriginFeatChoices={setBgOriginFeatChoices}
                extraLanguages={extraLanguages}
                onChangeExtraLanguages={setExtraLanguages}
                duplicateSkillsNeeded={duplicateSkillsNeeded}
                uniqueBaseSkills={uniqueBaseSkills}
                replacementSkills={replacementSkills}
                onChangeReplacementSkills={setReplacementSkills}
                duplicateToolsNeeded={duplicateToolsNeeded}
                uniqueToolsSoFar={uniqueToolsSoFar}
                replacementTools={replacementTools}
                onChangeReplacementTools={setReplacementTools}
              />
            )}

            {currentStepMeta.key === 'abilities' && (
              <StepAbilities
                selectedClass={selectedClass}
                selectedBg={selectedBg}
                abilityMethod={abilityMethod}
                onChangeAbilityMethod={setAbilityMethod}
                baseAbilities={baseAbilities}
                onChangeBaseAbilities={setBaseAbilities}
                backgroundBonuses={backgroundBonuses}
                bgAbilityMode={bgAbilityMode}
                onChangeBgAbilityMode={setBgAbilityMode}
                bgPlus2={bgPlus2}
                onChangeBgPlus2={setBgPlus2}
                bgPlus1={bgPlus1}
                onChangeBgPlus1={setBgPlus1}
                rolledPool={rolledPool}
                rolling={rolling}
                onRollAbilities={handleRollAbilities}
              />
            )}

            {currentStepMeta.key === 'spells' && (
              <StepSpells
                selectedClass={selectedClass}
                classOrder={classOrder}
                classSpellsPool={classSpellsPool}
                cantripsAdded={cantripsAdded}
                onChangeCantripsAdded={setCantripsAdded}
                spellbookAdded={spellbookAdded}
                onChangeSpellbookAdded={setSpellbookAdded}
                spellsAdded={spellsAdded}
                onChangeSpellsAdded={setSpellsAdded}
                previewSheet={preview.sheet}
              />
            )}

            {currentStepMeta.key === 'equipment' && (
              <StepEquipment
                selectedClass={selectedClass}
                selectedBg={selectedBg}
                classEquipChoice={classEquipChoice}
                onChangeClassEquipChoice={setClassEquipChoice}
                bgEquipChoice={bgEquipChoice}
                onChangeBgEquipChoice={setBgEquipChoice}
                previewSheet={preview.sheet}
              />
            )}

            {currentStepMeta.key === 'identity' && (
              <StepIdentity
                compendium={compendium}
                name={name}
                onChangeName={setName}
                alignment={alignment}
                onChangeAlignment={setAlignment}
                trinket={trinket}
                onChangeTrinket={setTrinket}
                onRollTrinket={handleRollTrinket}
                appearance={appearance}
                onChangeAppearance={setAppearance}
                backstory={backstory}
                onChangeBackstory={setBackstory}
                stepErrors={preview.stepErrors}
                onJumpToStep={goToStepKey}
                submitError={submitError}
              />
            )}

            {/* Footer Navigation */}
            <div className="mt-8 flex items-center justify-between border-t border-stone-200/80 pt-5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => goToStepIndex(stepIdx - 1)}
                disabled={stepIdx === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Anterior
              </button>

              <span className="hidden text-xs text-slate-400 sm:inline">
                Paso {currentStepMeta.number} de {WIZARD_STEPS.length} · {currentStepMeta.label}
              </span>

              {stepIdx < WIZARD_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToStepIndex(stepIdx + 1)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-500 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-600 dark:bg-indigo-400 dark:text-slate-950 dark:hover:bg-indigo-300"
                >
                  Siguiente: {WIZARD_STEPS[stepIdx + 1].shortLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || !preview.valid}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300"
                >
                  <Check className="h-4 w-4" />
                  {submitting ? 'Forjando...' : 'Crear Personaje Nivel 1'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Live Preview */}
        <div className="lg:col-span-4">
          <LiveCharacterPreview
            name={name}
            className={selectedClass.name}
            speciesName={selectedSpecies.name}
            backgroundName={selectedBg.name}
            valid={preview.valid}
            stepErrors={preview.stepErrors}
            sheet={preview.sheet}
            onJumpToStep={goToStepKey}
          />
        </div>
      </div>
    </div>
  );
}
