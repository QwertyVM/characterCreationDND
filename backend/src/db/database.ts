import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DatabaseSync } from 'node:sqlite';
import { CharacterLevelRow, CharacterRow } from '../types/character';

export class CharacterDatabase {
  private readonly db: DatabaseSync;

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath || path.resolve(__dirname, '../../data/characters.db');
    if (resolvedPath !== ':memory:') {
      fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    }
    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (resolvedPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.initSchema();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS characters (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        alignment TEXT NOT NULL DEFAULT 'Neutral',
        appearance TEXT NOT NULL DEFAULT '',
        personality TEXT NOT NULL DEFAULT '',
        backstory TEXT NOT NULL DEFAULT '',
        trinket TEXT NOT NULL DEFAULT '',
        xp INTEGER NOT NULL DEFAULT 0,
        ability_method TEXT NOT NULL,
        base_abilities_json TEXT NOT NULL,
        background_id TEXT NOT NULL,
        background_choices_json TEXT NOT NULL,
        species_id TEXT NOT NULL,
        species_choices_json TEXT NOT NULL,
        languages_json TEXT NOT NULL,
        inventory_json TEXT NOT NULL,
        combat_state_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS character_levels (
        id TEXT PRIMARY KEY,
        character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        total_level INTEGER NOT NULL,
        class_id TEXT NOT NULL,
        class_level INTEGER NOT NULL,
        hp_method TEXT NOT NULL,
        hp_roll INTEGER NOT NULL,
        choices_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(character_id, total_level)
      );

      CREATE INDEX IF NOT EXISTS idx_character_levels_char ON character_levels(character_id, total_level);
    `);
  }

  createCharacterWithLevel1(
    charRow: Omit<CharacterRow, 'id' | 'created_at' | 'updated_at'>,
    level1: Omit<CharacterLevelRow, 'id' | 'character_id' | 'created_at'>
  ): { character: CharacterRow; levels: CharacterLevelRow[] } {
    const now = new Date().toISOString();
    const charId = crypto.randomUUID();
    const lvlId = crypto.randomUUID();

    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          `INSERT INTO characters (
            id, name, alignment, appearance, personality, backstory, trinket, xp,
            ability_method, base_abilities_json, background_id, background_choices_json,
            species_id, species_choices_json, languages_json, inventory_json, combat_state_json,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          charId,
          charRow.name,
          charRow.alignment,
          charRow.appearance,
          charRow.personality,
          charRow.backstory,
          charRow.trinket,
          charRow.xp,
          charRow.ability_method,
          charRow.base_abilities_json,
          charRow.background_id,
          charRow.background_choices_json,
          charRow.species_id,
          charRow.species_choices_json,
          charRow.languages_json,
          charRow.inventory_json,
          charRow.combat_state_json,
          now,
          now
        );

      this.db
        .prepare(
          `INSERT INTO character_levels (
            id, character_id, total_level, class_id, class_level, hp_method, hp_roll, choices_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          lvlId,
          charId,
          level1.total_level,
          level1.class_id,
          level1.class_level,
          level1.hp_method,
          level1.hp_roll,
          level1.choices_json,
          now
        );

      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getCharacterWithLevels(charId)!;
  }

  listCharactersWithLevels(): { character: CharacterRow; levels: CharacterLevelRow[] }[] {
    const chars = this.db
      .prepare('SELECT * FROM characters ORDER BY updated_at DESC')
      .all() as unknown as CharacterRow[];
    const stmt = this.db.prepare(
      'SELECT * FROM character_levels WHERE character_id = ? ORDER BY total_level ASC'
    );
    return chars.map(character => ({
      character,
      levels: stmt.all(character.id) as unknown as CharacterLevelRow[],
    }));
  }

  getCharacterWithLevels(
    id: string
  ): { character: CharacterRow; levels: CharacterLevelRow[] } | null {
    const character = this.db
      .prepare('SELECT * FROM characters WHERE id = ?')
      .get(id) as unknown as CharacterRow | undefined;
    if (!character) return null;
    const levels = this.db
      .prepare(
        'SELECT * FROM character_levels WHERE character_id = ? ORDER BY total_level ASC'
      )
      .all(id) as unknown as CharacterLevelRow[];
    return { character, levels };
  }

  appendLevel(
    characterId: string,
    level: Omit<CharacterLevelRow, 'id' | 'character_id' | 'created_at'>,
    updatedXp?: number,
    updatedCombatStateJson?: string
  ): { character: CharacterRow; levels: CharacterLevelRow[] } {
    const now = new Date().toISOString();
    const lvlId = crypto.randomUUID();
    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          `INSERT INTO character_levels (
            id, character_id, total_level, class_id, class_level, hp_method, hp_roll, choices_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          lvlId,
          characterId,
          level.total_level,
          level.class_id,
          level.class_level,
          level.hp_method,
          level.hp_roll,
          level.choices_json,
          now
        );

      if (updatedXp !== undefined && updatedCombatStateJson !== undefined) {
        this.db
          .prepare('UPDATE characters SET xp = ?, combat_state_json = ?, updated_at = ? WHERE id = ?')
          .run(updatedXp, updatedCombatStateJson, now, characterId);
      } else {
        this.db
          .prepare('UPDATE characters SET updated_at = ? WHERE id = ?')
          .run(now, characterId);
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    return this.getCharacterWithLevels(characterId)!;
  }

  deleteLastLevel(characterId: string): { character: CharacterRow; levels: CharacterLevelRow[] } | null {
    const existing = this.getCharacterWithLevels(characterId);
    if (!existing) return null;
    if (existing.levels.length <= 1) {
      throw new Error('No se puede deshacer el nivel 1 de un personaje.');
    }
    const last = existing.levels[existing.levels.length - 1];
    const now = new Date().toISOString();
    this.db.exec('BEGIN');
    try {
      this.db.prepare('DELETE FROM character_levels WHERE id = ?').run(last.id);
      this.db.prepare('UPDATE characters SET updated_at = ? WHERE id = ?').run(now, characterId);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    return this.getCharacterWithLevels(characterId);
  }

  updateCharacterFields(
    characterId: string,
    patch: Partial<{
      name: string;
      alignment: string;
      appearance: string;
      personality: string;
      backstory: string;
      xp: number;
      inventory_json: string;
      combat_state_json: string;
    }>
  ) {
    const sets: string[] = [];
    const values: (string | number)[] = [];
    for (const [k, v] of Object.entries(patch)) {
      if (v !== undefined) {
        sets.push(`${k} = ?`);
        values.push(v);
      }
    }
    if (sets.length === 0) return this.getCharacterWithLevels(characterId);
    sets.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(characterId);
    this.db.prepare(`UPDATE characters SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.getCharacterWithLevels(characterId);
  }

  deleteCharacter(characterId: string): boolean {
    const res = this.db.prepare('DELETE FROM characters WHERE id = ?').run(characterId);
    return Number(res.changes) > 0;
  }

  close() {
    this.db.close();
  }
}
