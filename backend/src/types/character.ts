import { AbilityKey, AbilityScores, SkillId } from './compendium';

export type AbilityGenerationMethod = 'standard_array' | 'point_buy' | 'rolled';

export interface BackgroundChoicesInput {
  abilityBonuses: Partial<Record<AbilityKey, number>>; // +2/+1 or +1/+1/+1
  toolChoice?: string;
  equipmentChoice: 'A' | 'B';
  originFeatChoices?: Record<string, string[]>;
}

export interface SpeciesChoicesInput {
  size: 'Pequeño' | 'Mediano';
  lineage?: string;
  extraSkill?: SkillId;
  extraOriginFeatId?: string;
  extraOriginFeatChoices?: Record<string, string[]>;
}

export interface AsiOrFeatChoice {
  mode: 'asi' | 'feat';
  asiBonuses?: Partial<Record<AbilityKey, number>>; // +2 or +1/+1
  featId?: string;
  featAbilityChoice?: AbilityKey;
  featExtraChoices?: Record<string, string[]>;
}

export interface LevelChoicesInput {
  subclassId?: string;
  skills?: SkillId[];
  equipmentChoice?: 'A' | 'B' | 'C';
  weaponMasteries?: string[];
  fightingStyleId?: string;
  classOrder?: string;
  expertise?: SkillId[];
  eldritchInvocations?: string[];
  metamagic?: string[];
  maneuvers?: string[];
  asiOrFeat?: AsiOrFeatChoice;
  cantripsAdded?: string[];
  spellsAdded?: string[];
  spellsRemoved?: string[];
  multiclassSkill?: SkillId;
}

export interface CreateCharacterInput {
  name: string;
  alignment?: string;
  appearance?: string;
  personality?: string;
  backstory?: string;
  trinket?: string;
  classId: string;
  abilityMethod: AbilityGenerationMethod;
  baseAbilities: AbilityScores;
  backgroundId: string;
  backgroundChoices: BackgroundChoicesInput;
  speciesId: string;
  speciesChoices: SpeciesChoicesInput;
  languages: string[];
  level1Choices: LevelChoicesInput;
}

export interface LevelUpInput {
  classId: string;
  hpMethod: 'fixed' | 'rolled';
  hpRoll?: number;
  choices: LevelChoicesInput;
}

export interface InventoryItem {
  id: string;
  name: string;
  kind: 'weapon' | 'armor' | 'shield' | 'gear';
  refId?: string; // weaponId or armorId
  quantity: number;
  equipped: boolean;
}

export interface CharacterInventory {
  goldGp: number;
  silverSp: number;
  copperCp: number;
  items: InventoryItem[];
}

export interface CombatState {
  currentHp: number | null; // null => full maxHp
  tempHp: number;
  hitDiceUsed: Record<string, number>; // e.g. { "d10": 1 }
  spellSlotsUsed: Record<number, number>; // level 1..9 -> used count
  pactSlotsUsed: number;
  heroicInspiration: boolean;
  notes: string;
}

export interface CharacterRow {
  id: string;
  name: string;
  alignment: string;
  appearance: string;
  personality: string;
  backstory: string;
  trinket: string;
  xp: number;
  ability_method: AbilityGenerationMethod;
  base_abilities_json: string;
  background_id: string;
  background_choices_json: string;
  species_id: string;
  species_choices_json: string;
  languages_json: string;
  inventory_json: string;
  combat_state_json: string;
  created_at: string;
  updated_at: string;
}

export interface CharacterLevelRow {
  id: string;
  character_id: string;
  total_level: number;
  class_id: string;
  class_level: number;
  hp_method: 'max_level1' | 'fixed' | 'rolled';
  hp_roll: number;
  choices_json: string;
  created_at: string;
}

export interface ComputedAttack {
  weaponId: string;
  name: string;
  attackBonus: number;
  damage: string;
  damageType: string;
  properties: string[];
  masteryActive: boolean;
  masteryName?: string;
  masteryDescription?: string;
}

export interface ComputedSpellcastingClass {
  classId: string;
  className: string;
  ability: AbilityKey;
  spellSaveDc: number;
  spellAttackBonus: number;
  cantripsMax: number;
  preparedMax: number;
  maxSpellLevel: number;
  cantrips: { id: string; name: string; school: string; castingTime: string; range: string }[];
  preparedSpells: { id: string; name: string; level: number; school: string; castingTime: string; range: string; concentration: boolean; ritual: boolean }[];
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
    id: SkillId;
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
  attacks: ComputedAttack[];
  features: { source: string; level: number; name: string; summary: string }[];
  feats: { id: string; name: string; category: string; summary: string; source: string }[];
  spellcasting: {
    hasSpellcasting: boolean;
    spellSlots: Record<number, { total: number; used: number }>;
    pactMagic: { slots: number; used: number; slotLevel: number } | null;
    classes: ComputedSpellcastingClass[];
  };
  inventory: CharacterInventory;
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
