export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export type AbilityScores = Record<AbilityKey, number>;

export type WizardStepKey =
  | 'class'
  | 'species'
  | 'background'
  | 'abilities'
  | 'spells'
  | 'equipment'
  | 'identity';

export type StepErrorsMap = Record<WizardStepKey, string[]>;

export const ABILITY_KEYS: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABILITY_SHORT: Record<AbilityKey, string> = {
  str: 'FUE',
  dex: 'DES',
  con: 'CON',
  int: 'INT',
  wis: 'SAB',
  cha: 'CAR',
};
export const ABILITY_NAMES: Record<AbilityKey, string> = {
  str: 'Fuerza',
  dex: 'Destreza',
  con: 'Constitución',
  int: 'Inteligencia',
  wis: 'Sabiduría',
  cha: 'Carisma',
};

export interface CompendiumBootstrap {
  skills: { id: string; name: string; ability: AbilityKey }[];
  languages: { standard: string[]; rare: string[] };
  alignments: string[];
  tools: { artisan: string[]; musical: string[]; gaming: string[]; other: string[] };
  weaponMasteries: { id: string; name: string; description: string }[];
  weapons: {
    id: string;
    name: string;
    category: string;
    rangeType: string;
    damage: string;
    damageType: string;
    properties: string[];
    masteryId: string;
    costGp: number;
  }[];
  armors: {
    id: string;
    name: string;
    category: string;
    baseAc: number;
    addDex: boolean;
    dexCap: number | null;
    strRequirement: number | null;
    stealthDisadvantage: boolean;
    weightKg?: number;
    costGp: number;
  }[];
  equipmentPacks?: {
    id: string;
    name: string;
    costGp: number;
    items: { name: string; quantity: number; weightKg: number }[];
  }[];
  eldritchInvocations: { id: string; name: string; minWarlockLevel: number; summary: string }[];
  metamagicOptions: { id: string; name: string; summary: string }[];
  battleMasterManeuvers: { id: string; name: string; summary: string }[];
  classes: {
    id: string;
    name: string;
    hitDie: number;
    fixedHpPerLevel: number;
    primaryAbilities: AbilityKey[];
    complexity: string;
    roleSummary: string;
    recommendedStandardArray: AbilityScores;
    savingThrows: AbilityKey[];
    armorTraining: string[];
    weaponProficiencies: string[];
    toolProficiencies?: string[];
    toolChoice?: {
      count: number;
      categories: ('artisan' | 'musical' | 'gaming')[];
      label: string;
    };
    skillChoices: { count: number; options: string[] };
    startingEquipment: { code: 'A' | 'B' | 'C'; label: string; goldGp: number; items: string[] }[];
    weaponMasteriesByLevel?: number[];
    spellcasting?: {
      ability: AbilityKey;
      casterType: string;
      cantripsByLevel?: number[];
      preparedSpellsByLevel?: number[];
      spellListId: string;
    };
    features: {
      id: string;
      level: number;
      name: string;
      summary: string;
      choices?: { id: string; type: string; label: string; count: number; options?: { id: string; name: string; description?: string }[] }[];
    }[];
  }[];
  subclasses: { id: string; classId: string; name: string; summary: string; bookPage: number }[];
  backgrounds: {
    id: string;
    name: string;
    summary: string;
    abilityOptions: AbilityKey[];
    originFeatId: string;
    skills: string[];
    toolProficiency: { fixed?: string; chooseFromCategory?: 'artisan' | 'musical' | 'gaming'; label: string };
    equipmentOptionA: { label: string; goldGp: number; items: string[] };
    goldOptionB: number;
  }[];
  species: {
    id: string;
    name: string;
    summary: string;
    creatureType: string;
    sizeOptions: ('Pequeño' | 'Mediano')[];
    speed: number;
    darkvision: number;
    innateSpellcasting?: {
      fixedAbility?: AbilityKey;
      chooseAbility?: boolean;
      grants: { minLevel: number; spellId: string; fallbackName: string; isCantrip: boolean; lineageId?: string }[];
    };
    traits: { name: string; summary: string }[];
    choices?: { id: string; type: string; label: string; count: number; options?: { id: string; name: string; description?: string }[] }[];
  }[];
  feats: {
    id: string;
    name: string;
    category: 'origin' | 'general' | 'fighting_style' | 'epic_boon';
    repeatable: boolean;
    summary: string;
    description: string;
    abilityIncrease?: { options: AbilityKey[]; amount: number; maxScore: number };
  }[];
}

export interface SpellDto {
  id: string;
  name: string;
  level: number;
  school: string;
  classes: string[];
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  bookPage: number | null;
}

export interface CharacterSummary {
  id: string;
  name: string;
  totalLevel: number;
  classesLabel: string;
  speciesName: string;
  backgroundName: string;
  maxHp: number;
  armorClass: number;
  updatedAt: string;
}

export interface ComputedCharacterSheet {
  id: string;
  name: string;
  totalLevel: number;
  xp: number;
  nextLevelXp: number | null;
  proficiencyBonus: number;
  alignment: string;
  appearance: string;
  personality: string;
  backstory: string;
  trinket: string;
  species: {
    id: string;
    name: string;
    size: string;
    creatureType: string;
    lineage?: string;
    darkvision: number;
    traits: { name: string; summary: string }[];
  };
  background: {
    id: string;
    name: string;
    abilityBonuses: Partial<Record<AbilityKey, number>>;
  };
  classes: {
    classId: string;
    className: string;
    level: number;
    hitDie: number;
    subclassId?: string;
    subclassName?: string;
  }[];
  abilities: Record<AbilityKey, { score: number; modifier: number; savingThrow: number; saveProficient: boolean }>;
  skills: {
    id: string;
    name: string;
    ability: AbilityKey;
    proficient: boolean;
    expertise: boolean;
    bonus: number;
  }[];
  combat: {
    maxHp: number;
    currentHp: number;
    tempHp: number;
    armorClass: number;
    acFormula: string;
    initiative: number;
    speed: number;
    passivePerception: number;
    passiveInvestigation: number;
    passiveInsight: number;
    stealthDisadvantage: boolean;
    armorStrPenaltyApplied: boolean;
    totalWeightKg: number;
    carryingCapacityKg: number;
    hitDice: { die: string; total: number; used: number }[];
    heroicInspiration: boolean;
  };
  proficiencies: {
    armor: string[];
    weapons: string[];
    tools: string[];
    languages: string[];
  };
  weaponMasteries: { weaponId: string; weaponName: string; masteryName: string; masteryDescription: string }[];
  attacks: {
    weaponId: string;
    name: string;
    attackBonus: number;
    damage: string;
    damageType: string;
    properties: string[];
    masteryActive: boolean;
    masteryName?: string;
    masteryDescription?: string;
  }[];
  features: { source: string; level: number; name: string; summary: string }[];
  feats: { id: string; name: string; category: string; summary: string; source: string }[];
  spellcasting: {
    hasSpellcasting: boolean;
    spellSlots: Record<number, { total: number; used: number }>;
    pactMagic: { slots: number; used: number; slotLevel: number } | null;
    classes: {
      classId: string;
      className: string;
      ability: AbilityKey;
      spellSaveDc: number;
      spellAttackBonus: number;
      cantripsMax: number;
      preparedMax: number;
      maxSpellLevel: number;
      cantrips: { id: string; name: string; school: string; castingTime: string; range: string }[];
      preparedSpells: {
        id: string;
        name: string;
        level: number;
        school: string;
        castingTime: string;
        range: string;
        concentration: boolean;
        ritual: boolean;
        alwaysPrepared?: boolean;
        note?: string;
      }[];
      spellbook?: {
        id: string;
        name: string;
        level: number;
        school: string;
        castingTime: string;
        range: string;
        concentration: boolean;
        ritual: boolean;
      }[];
    }[];
    innateGroups?: {
      source: string;
      ability: AbilityKey;
      spellSaveDc: number;
      spellAttackBonus: number;
      cantrips: { id: string; name: string; school: string; castingTime: string; range: string }[];
      spells: {
        id: string;
        name: string;
        level: number;
        school: string;
        castingTime: string;
        range: string;
        concentration: boolean;
        ritual: boolean;
        alwaysPrepared?: boolean;
        note?: string;
      }[];
    }[];
  };
  inventory: {
    goldGp: number;
    silverSp: number;
    copperCp: number;
    items: {
      id: string;
      name: string;
      kind: 'weapon' | 'armor' | 'shield' | 'gear';
      refId?: string;
      quantity: number;
      weightKg?: number;
      source?: string;
      equipped: boolean;
    }[];
  };
  combatNotes: string;
  levelHistory: {
    totalLevel: number;
    classId: string;
    className: string;
    classLevel: number;
    hpMethod: string;
    hpRoll: number;
    hpGained: number;
    highlights: string[];
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface LevelUpClassOption {
  classId: string;
  name: string;
  hitDie: number;
  fixedHpPerLevel: number;
  primaryAbilities: AbilityKey[];
  currentClassLevel: number;
  nextClassLevel: number;
  isCurrentClass: boolean;
  isMulticlass: boolean;
  eligible: boolean;
  ineligibleReasons: string[];
}

export interface LevelUpChoicePrompt {
  key: string;
  type:
    | 'subclass'
    | 'asi_or_feat'
    | 'fighting_style'
    | 'weapon_mastery'
    | 'expertise'
    | 'eldritch_invocation'
    | 'metamagic'
    | 'maneuver'
    | 'class_order'
    | 'cantrips'
    | 'prepared_spells'
    | 'multiclass_skill';
  label: string;
  description: string;
  count: number;
  required: boolean;
  maxSpellLevel?: number;
  options: {
    id: string;
    name: string;
    summary?: string;
    category?: string;
    level?: number;
    school?: string;
    eligible?: boolean;
    ineligibleReason?: string;
    abilityOptions?: AbilityKey[];
    abilityIncreaseAmount?: number;
    maxScore?: number;
  }[];
}

export interface LevelUpPlan {
  characterId: string;
  currentTotalLevel: number;
  nextTotalLevel: number;
  classId: string;
  className: string;
  nextClassLevel: number;
  isMulticlass: boolean;
  isEpicPost20: boolean;
  eligible: boolean;
  ineligibleReasons: string[];
  hpOptions: {
    hitDie: number;
    fixedRoll: number;
    conMod: number;
    fixedTotalGain: number;
  };
  newProficiencyBonus: number;
  multiclassGains?: {
    armorTraining: string[];
    weaponProficiencies: string[];
    tools: string[];
  };
  newFeatures: { source: string; name: string; summary: string }[];
  choices: LevelUpChoicePrompt[];
}
