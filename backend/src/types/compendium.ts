export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type AbilityScores = Record<AbilityKey, number>;

export type SkillId =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival';

export interface SkillDefinition {
  id: SkillId;
  name: string;
  ability: AbilityKey;
}

export type ChoiceType =
  | 'subclass'
  | 'asi_or_feat'
  | 'epic_boon'
  | 'fighting_style'
  | 'weapon_mastery'
  | 'expertise'
  | 'eldritch_invocation'
  | 'metamagic'
  | 'maneuver'
  | 'class_order'
  | 'cantrips'
  | 'prepared_spells'
  | 'skills'
  | 'tool'
  | 'lineage'
  | 'origin_feat';

export interface FeatureChoiceSpec {
  id: string;
  type: ChoiceType;
  label: string;
  description?: string;
  count: number;
  options?: { id: string; name: string; description?: string; minClassLevel?: number }[];
}

export interface ClassFeatureDef {
  id: string;
  level: number;
  name: string;
  summary: string;
  choices?: FeatureChoiceSpec[];
}

export type CasterType = 'none' | 'full' | 'half' | 'pact' | 'third';

export interface SpellcastingConfig {
  ability: AbilityKey;
  casterType: CasterType;
  cantripsByLevel?: number[];      // index 0 = level 1 .. index 19 = level 20
  preparedSpellsByLevel?: number[]; // index 0 = level 1 .. index 19 = level 20
  spellListId: string;             // e.g. 'mago', 'clerigo', 'bardo'
}

export interface StartingWeaponEntry {
  weaponId: string;
  quantity: number;
}

export interface StartingArmorEntry {
  armorId: string;
  quantity: number;
}

export interface StartingGearItem {
  name: string;
  quantity: number;
  weightKg: number;
  usesChosenTool?: boolean;
}

export interface EquipmentPackDef {
  id: string;
  name: string;
  costGp: number;
  items: { name: string; quantity: number; weightKg: number }[];
}

export interface StartingEquipmentOption {
  code: 'A' | 'B' | 'C';
  label: string;
  goldGp: number;
  weaponIds?: string[];
  armorIds?: string[];
  weaponEntries?: StartingWeaponEntry[];
  armorEntries?: StartingArmorEntry[];
  packId?: string;
  gearItems?: StartingGearItem[];
  items: string[];
}

export interface ClassDefinition {
  id: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  fixedHpPerLevel: 4 | 5 | 6 | 7;
  primaryAbilities: AbilityKey[];
  primaryAbilityRequirementMode: 'all' | 'any'; // Fighter is 'any' (STR or DEX >= 13), Monk/Paladin/Ranger are 'all'
  complexity: 'Baja' | 'Media' | 'Alta';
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
  skillChoices: {
    count: number;
    options: SkillId[];
  };
  startingEquipment: StartingEquipmentOption[];
  multiclassProficiencies: {
    armorTraining: string[];
    weaponProficiencies: string[];
    skillCount?: number;
    skillOptions?: SkillId[];
    tools?: string[];
  };
  subclassLevel: number;
  subclassLabel: string;
  asiLevels: number[];
  weaponMasteriesByLevel?: number[];
  spellcasting?: SpellcastingConfig;
  features: ClassFeatureDef[];
  bookPages: string;
}

export interface SubclassFeatureDef {
  level: number;
  name: string;
  summary: string;
  choices?: FeatureChoiceSpec[];
}

export interface SubclassDefinition {
  id: string;
  classId: string;
  name: string;
  summary: string;
  grantsSpellcasting?: {
    ability: AbilityKey;
    casterType: 'third';
    spellListId: string;
    cantripsByLevel: number[];
    preparedSpellsByLevel: number[];
  };
  bonusSpells?: Record<number, string[]>;
  features: SubclassFeatureDef[];
  bookPage: number;
}

export interface BackgroundDefinition {
  id: string;
  name: string;
  summary: string;
  abilityOptions: AbilityKey[]; // Always 3 abilities (+2/+1 or +1/+1/+1)
  originFeatId: string;
  skills: SkillId[];
  toolProficiency: {
    fixed?: string;
    chooseFromCategory?: 'artisan' | 'musical' | 'gaming';
    label: string;
  };
  equipmentOptionA: {
    label: string;
    goldGp: number;
    weaponEntries?: StartingWeaponEntry[];
    gearItems?: StartingGearItem[];
    items: string[];
  };
  goldOptionB: number; // Always 50 po in D&D 2024
  bookPage: number;
}

export interface SpeciesTraitDef {
  name: string;
  summary: string;
}

export interface SpeciesInnateSpellGrant {
  minLevel: number;
  spellId: string;
  fallbackName: string;
  isCantrip: boolean;
  lineageId?: string;
}

export interface SpeciesDefinition {
  id: string;
  name: string;
  summary: string;
  creatureType: string;
  sizeOptions: ('Pequeño' | 'Mediano')[];
  speed: number; // in meters (e.g. 9, 10.5)
  darkvision: number; // in meters (0, 18, 36)
  hpBonusPerLevel?: number; // e.g. Enano (+1 PG/nivel)
  innateSpellcasting?: {
    fixedAbility?: AbilityKey;
    chooseAbility?: boolean; // INT, WIS or CHA in D&D 2024
    grants: SpeciesInnateSpellGrant[];
  };
  traits: SpeciesTraitDef[];
  choices?: FeatureChoiceSpec[];
  bookPage: number;
}

export type FeatCategory = 'origin' | 'general' | 'fighting_style' | 'epic_boon';

export interface FeatPrerequisites {
  minLevel?: number;
  abilitiesAny?: { ability: AbilityKey; min: number }[];
  requiresSpellcasting?: boolean;
  requiresFightingStyle?: boolean;
  requiresArmorTraining?: string;
}

export interface FeatDefinition {
  id: string;
  name: string;
  category: FeatCategory;
  repeatable: boolean;
  prerequisites?: FeatPrerequisites;
  abilityIncrease?: {
    options: AbilityKey[];
    amount: number;
    maxScore: number; // 20 for General, 30 for Epic Boon
  };
  hpBonusPerLevel?: number; // e.g. Duro (+2 PG/nivel)
  initiativeProficiency?: boolean; // e.g. Alerta (+PB to initiative)
  speedBonus?: number; // e.g. Veloz (+3m) or Don de la velocidad (+9m)
  acBonus?: number; // e.g. Defensa (+1 CA con armadura)
  summary: string;
  description: string;
  bookPage: number;
}

export interface WeaponMasteryDef {
  id: string;
  name: string;
  description: string;
}

export interface WeaponDefinition {
  id: string;
  name: string;
  category: 'Sencilla' | 'Marcial';
  rangeType: 'Cuerpo a cuerpo' | 'A distancia';
  damage: string;
  damageType: string;
  properties: string[];
  masteryId: string;
  weightKg: number;
  costGp: number;
}

export interface ArmorDefinition {
  id: string;
  name: string;
  category: 'Ligera' | 'Media' | 'Pesada' | 'Escudo';
  baseAc: number; // for shield this is +2 bonus
  addDex: boolean;
  dexCap: number | null;
  strRequirement: number | null;
  stealthDisadvantage: boolean;
  weightKg: number;
  costGp: number;
}

export interface SpellDefinition {
  id: string;
  name: string;
  level: number; // 0 = Truco, 1..9
  school: string;
  classes: string[]; // class IDs
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  bookPage: number | null;
}

export interface CompendiumData {
  skills: SkillDefinition[];
  languages: {
    standard: string[];
    rare: string[];
  };
  alignments: string[];
  trinkets: { roll: number; text: string }[];
  weaponMasteries: WeaponMasteryDef[];
  weapons: WeaponDefinition[];
  armors: ArmorDefinition[];
  equipmentPacks: EquipmentPackDef[];
  tools: {
    artisan: string[];
    musical: string[];
    gaming: string[];
    other: string[];
  };
  eldritchInvocations: { id: string; name: string; minWarlockLevel: number; summary: string }[];
  metamagicOptions: { id: string; name: string; summary: string }[];
  battleMasterManeuvers: { id: string; name: string; summary: string }[];
  classes: ClassDefinition[];
  subclasses: SubclassDefinition[];
  backgrounds: BackgroundDefinition[];
  species: SpeciesDefinition[];
  feats: FeatDefinition[];
  spells: SpellDefinition[];
}
