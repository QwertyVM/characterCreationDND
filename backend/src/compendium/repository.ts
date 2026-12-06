import fs from 'fs';
import path from 'path';
import {
  ArmorDefinition,
  BackgroundDefinition,
  ClassDefinition,
  CompendiumData,
  EquipmentPackDef,
  FeatCategory,
  FeatDefinition,
  SkillDefinition,
  SkillId,
  SpeciesDefinition,
  SpellDefinition,
  SubclassDefinition,
  WeaponDefinition,
  WeaponMasteryDef,
} from '../types/compendium';

class CompendiumRepository {
  public readonly data: CompendiumData;
  private readonly classMap = new Map<string, ClassDefinition>();
  private readonly subclassMap = new Map<string, SubclassDefinition>();
  private readonly backgroundMap = new Map<string, BackgroundDefinition>();
  private readonly speciesMap = new Map<string, SpeciesDefinition>();
  private readonly featMap = new Map<string, FeatDefinition>();
  private readonly weaponMap = new Map<string, WeaponDefinition>();
  private readonly armorMap = new Map<string, ArmorDefinition>();
  private readonly packMap = new Map<string, EquipmentPackDef>();
  private readonly masteryMap = new Map<string, WeaponMasteryDef>();
  private readonly spellMap = new Map<string, SpellDefinition>();
  private readonly skillMap = new Map<SkillId, SkillDefinition>();

  constructor() {
    const candidates = [
      path.resolve(__dirname, 'data/compendium.json'),
      path.resolve(__dirname, '../../src/compendium/data/compendium.json'),
    ];
    const jsonPath = candidates.find(p => fs.existsSync(p));
    if (!jsonPath) {
      throw new Error(`No se encontró compendium.json en: ${candidates.join(', ')}`);
    }
    this.data = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as CompendiumData;

    for (const c of this.data.classes) this.classMap.set(c.id, c);
    for (const s of this.data.subclasses) this.subclassMap.set(s.id, s);
    for (const b of this.data.backgrounds) this.backgroundMap.set(b.id, b);
    for (const sp of this.data.species) this.speciesMap.set(sp.id, sp);
    for (const f of this.data.feats) this.featMap.set(f.id, f);
    for (const w of this.data.weapons) this.weaponMap.set(w.id, w);
    for (const a of this.data.armors) this.armorMap.set(a.id, a);
    for (const p of this.data.equipmentPacks || []) this.packMap.set(p.id, p);
    for (const m of this.data.weaponMasteries) this.masteryMap.set(m.id, m);
    for (const sp of this.data.spells) this.spellMap.set(sp.id, sp);
    for (const sk of this.data.skills) this.skillMap.set(sk.id, sk);
  }

  getClass(id: string) {
    return this.classMap.get(id);
  }
  getSubclass(id: string) {
    return this.subclassMap.get(id);
  }
  getSubclassesForClass(classId: string) {
    return this.data.subclasses.filter(s => s.classId === classId);
  }
  getBackground(id: string) {
    return this.backgroundMap.get(id);
  }
  getSpecies(id: string) {
    return this.speciesMap.get(id);
  }
  getFeat(id: string) {
    return this.featMap.get(id);
  }
  getFeatsByCategory(category?: FeatCategory) {
    if (!category) return this.data.feats;
    return this.data.feats.filter(f => f.category === category);
  }
  getWeapon(id: string) {
    return this.weaponMap.get(id);
  }
  getArmor(id: string) {
    return this.armorMap.get(id);
  }
  getEquipmentPack(id: string) {
    return this.packMap.get(id);
  }
  getMastery(id: string) {
    return this.masteryMap.get(id);
  }
  getSpell(id: string) {
    return this.spellMap.get(id);
  }
  getSkill(id: SkillId) {
    return this.skillMap.get(id);
  }

  searchSpells(filters: { classId?: string; level?: number; maxLevel?: number; school?: string; q?: string }) {
    let list = this.data.spells;
    if (filters.classId) {
      list = list.filter(s => s.classes.includes(filters.classId!));
    }
    if (filters.level !== undefined) {
      list = list.filter(s => s.level === filters.level);
    }
    if (filters.maxLevel !== undefined) {
      list = list.filter(s => s.level <= filters.maxLevel!);
    }
    if (filters.school) {
      const norm = filters.school.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      list = list.filter(s =>
        s.school.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(norm)
      );
    }
    if (filters.q) {
      const qNorm = filters.q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      list = list.filter(
        s =>
          s.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(qNorm) ||
          s.description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(qNorm)
      );
    }
    return list;
  }

  getSummary() {
    return {
      source: 'Manual del Jugador 2024 (D&D 5.5e)',
      counts: {
        classes: this.data.classes.length,
        subclasses: this.data.subclasses.length,
        backgrounds: this.data.backgrounds.length,
        species: this.data.species.length,
        feats: this.data.feats.length,
        weapons: this.data.weapons.length,
        armors: this.data.armors.length,
        spells: this.data.spells.length,
        skills: this.data.skills.length,
        trinkets: this.data.trinkets.length,
      },
    };
  }
}

export const compendium = new CompendiumRepository();
