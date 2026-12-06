import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { compendium } from '../compendium/repository';
import { createApp } from '../app';
import { CreateCharacterInput, ComputedCharacterSheet, LevelUpPlan } from '../types/character';

async function startTestServer() {
  const { app, db } = createApp(':memory:');
  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, db, baseUrl };
}

async function reqJson(baseUrl: string, method: string, path: string, body?: unknown) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('Compendio D&D 2024', () => {
  it('contiene todas las clases, subclases, trasfondos, especies, dotes, equipo y conjuros', () => {
    const summary = compendium.getSummary();
    assert.equal(summary.counts.classes, 12);
    assert.equal(summary.counts.subclasses, 48);
    assert.equal(summary.counts.backgrounds, 16);
    assert.equal(summary.counts.species, 10);
    assert.ok(summary.counts.feats >= 70);
    assert.equal(summary.counts.weapons, 38);
    assert.equal(summary.counts.armors, 13);
    assert.ok(summary.counts.spells >= 350);
  });
});

describe('API y Motor de Reglas D&D 2024 (Nivel 1 → 20+ y Multiclase)', async () => {
  const { server, db, baseUrl } = await startTestServer();
  after(() => {
    server.close();
    db.close();
  });

  it('rechaza asignaciones inválidas en creación Nivel 1 (compra > 27 pts o bono fuera de trasfondo)', async () => {
    const badInput: CreateCharacterInput = {
      name: 'Inválido',
      classId: 'guerrero',
      abilityMethod: 'point_buy',
      baseAbilities: { str: 15, dex: 15, con: 15, int: 15, wis: 8, cha: 8 }, // 36 pts > 27
      backgroundId: 'soldado', // STR/DEX/CON
      backgroundChoices: {
        abilityBonuses: { int: 2, wis: 1 }, // No permitidas por Soldado
        toolChoice: 'Dados',
        equipmentChoice: 'A',
      },
      speciesId: 'humano',
      speciesChoices: { size: 'Mediano', extraSkill: 'perception', extraOriginFeatId: 'duro' },
      languages: ['Común', 'Elfo', 'Enano'],
      level1Choices: {
        skills: ['acrobatics', 'survival'],
        equipmentChoice: 'A',
        fightingStyleId: 'defensa',
        weaponMasteries: ['espadon', 'mangual', 'jabalina'],
      },
    };

    const res = await reqJson(baseUrl, 'POST', '/api/characters', badInput);
    assert.equal(res.status, 400);
    assert.ok(Array.isArray(res.data.details));
    assert.ok(res.data.details.length >= 2);
  });

  it('crea Guerrero Humano Soldado Nv.1 y sube continuamente Nv.1 → 6 verificando Subclase, recálculo retroactivo de CON y Undo', async () => {
    const fighterInput: CreateCharacterInput = {
      name: 'Kaelen Vanguardia',
      alignment: 'Legal bueno',
      classId: 'guerrero',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 15, dex: 14, con: 13, int: 8, wis: 10, cha: 12 },
      backgroundId: 'soldado',
      backgroundChoices: {
        abilityBonuses: { str: 2, con: 1 }, // STR 17 (+3), CON 14 (+2)
        toolChoice: 'Dados',
        equipmentChoice: 'A',
      },
      speciesId: 'humano',
      speciesChoices: {
        size: 'Mediano',
        extraSkill: 'perception',
        extraOriginFeatId: 'duro', // +2 PG por nivel
      },
      languages: ['Común', 'Enano', 'Gigante'],
      level1Choices: {
        skills: ['acrobatics', 'survival'],
        equipmentChoice: 'A', // Cota de malla (CA 16) + Espadón + Mangual + Jabalina
        fightingStyleId: 'defensa', // +1 CA con armadura => 17
        weaponMasteries: ['espadon', 'mangual', 'jabalina'],
      },
    };

    // Crear Nivel 1
    const createRes = await reqJson(baseUrl, 'POST', '/api/characters', fighterInput);
    assert.equal(createRes.status, 201);
    const l1 = createRes.data as ComputedCharacterSheet;
    assert.equal(l1.totalLevel, 1);
    assert.equal(l1.abilities.str.score, 17);
    assert.equal(l1.abilities.con.score, 14);
    // HP nivel 1: 10 (d10) + 2 (CON) + 2 (Duro) = 14
    assert.equal(l1.combat.maxHp, 14);
    // CA: Cota de malla (16) + Defensa (+1) = 17
    assert.equal(l1.combat.armorClass, 17);
    // Espadón equipado con Maestría Rozar activa
    const espadonAtk = l1.attacks.find(a => a.weaponId === 'espadon');
    assert.ok(espadonAtk);
    assert.equal(espadonAtk.attackBonus, 5); // +3 STR +2 PB
    assert.equal(espadonAtk.masteryActive, true);
    assert.equal(espadonAtk.masteryName, 'Rozar');

    // Nivel 2: Guerrero
    const l2Res = await reqJson(baseUrl, 'POST', `/api/characters/${l1.id}/level-up`, {
      classId: 'guerrero',
      hpMethod: 'fixed',
      choices: {},
    });
    assert.equal(l2Res.status, 201);
    const l2 = l2Res.data as ComputedCharacterSheet;
    assert.equal(l2.totalLevel, 2);
    // HP nivel 2: 14 + (6 + 2 CON) + 2 Duro = 24
    assert.equal(l2.combat.maxHp, 24);

    // Nivel 3: Subclase Maestro del Combate (pide 3 maniobras dinámicamente!)
    const l3PlanRes = await reqJson(
      baseUrl,
      'GET',
      `/api/characters/${l1.id}/level-up/options?classId=guerrero&subclassId=maestro_combate`
    );
    assert.equal(l3PlanRes.status, 200);
    const l3Plan = l3PlanRes.data as LevelUpPlan;
    assert.ok(l3Plan.choices.some(c => c.type === 'subclass'));
    assert.ok(l3Plan.choices.some(c => c.type === 'maneuver' && c.count === 3));

    const l3Res = await reqJson(baseUrl, 'POST', `/api/characters/${l1.id}/level-up`, {
      classId: 'guerrero',
      hpMethod: 'fixed',
      choices: {
        subclassId: 'maestro_combate',
        maneuvers: ['ataque_de_precision', 'ataque_de_derribo', 'contraataque'],
      },
    });
    assert.equal(l3Res.status, 201);
    const l3 = l3Res.data as ComputedCharacterSheet;
    assert.equal(l3.classes[0].subclassName, 'Maestro del combate');
    assert.equal(l3.combat.maxHp, 34); // 24 + 8 + 2

    // Nivel 4: ASI (+2 CON -> CON pasa de 14 (+2) a 16 (+3), +1 PG retroactivo por cada uno de los 4 niveles!) + 4ª maestría de armas
    const l4Res = await reqJson(baseUrl, 'POST', `/api/characters/${l1.id}/level-up`, {
      classId: 'guerrero',
      hpMethod: 'fixed',
      choices: {
        weaponMasteries: ['espada_larga'],
        asiOrFeat: { mode: 'asi', asiBonuses: { con: 2 } },
      },
    });
    assert.equal(l4Res.status, 201);
    const l4 = l4Res.data as ComputedCharacterSheet;
    assert.equal(l4.abilities.con.score, 16);
    assert.equal(l4.abilities.con.modifier, 3);
    // HP nivel 4 con CON +3 retroactivo:
    // Base rolls: 10 + 6 + 6 + 6 = 28; CON: +3*4 = 12; Duro: +2*4 = 8 => 48!
    assert.equal(l4.combat.maxHp, 48);
    assert.equal(l4.weaponMasteries.length, 4);

    // Nivel 5: Bonificador de competencia sube a +3
    const l5Res = await reqJson(baseUrl, 'POST', `/api/characters/${l1.id}/level-up`, {
      classId: 'guerrero',
      hpMethod: 'fixed',
      choices: {},
    });
    assert.equal(l5Res.status, 201);
    const l5 = l5Res.data as ComputedCharacterSheet;
    assert.equal(l5.proficiencyBonus, 3);
    assert.equal(l5.combat.maxHp, 59); // 48 + (6+3) + 2

    // Nivel 6: ASI extra de Guerrero -> Dote General (Atleta +1 STR -> 18)
    const l6Res = await reqJson(baseUrl, 'POST', `/api/characters/${l1.id}/level-up`, {
      classId: 'guerrero',
      hpMethod: 'fixed',
      choices: {
        asiOrFeat: { mode: 'feat', featId: 'atleta', featAbilityChoice: 'str' },
      },
    });
    assert.equal(l6Res.status, 201);
    const l6 = l6Res.data as ComputedCharacterSheet;
    assert.equal(l6.totalLevel, 6);
    assert.equal(l6.abilities.str.score, 18);

    // Undo nivel 6 -> vuelve exactamente a nivel 5
    const undoRes = await reqJson(baseUrl, 'POST', `/api/characters/${l1.id}/level-up/undo`);
    assert.equal(undoRes.status, 200);
    const afterUndo = undoRes.data as ComputedCharacterSheet;
    assert.equal(afterUndo.totalLevel, 5);
    assert.equal(afterUndo.abilities.str.score, 17);
    assert.equal(afterUndo.combat.maxHp, 59);
  });

  it('valida Multiclase (>=13), espacios de conjuro multiclase y Magia del Pacto en Paladín 3 / Brujo 2 / Hechicero 2', async () => {
    const palSpells = compendium.searchSpells({ classId: 'paladin', level: 1 }).slice(0, 6).map(s => s.id);
    const warCantrips = compendium.searchSpells({ classId: 'brujo', level: 0 }).slice(0, 4).map(s => s.id);
    const warSpells = compendium.searchSpells({ classId: 'brujo', level: 1 }).slice(0, 5).map(s => s.id);
    const sorcCantrips = compendium.searchSpells({ classId: 'hechicero', level: 0 }).slice(0, 5).map(s => s.id);
    const sorcSpells = compendium.searchSpells({ classId: 'hechicero', level: 1 }).slice(0, 5).map(s => s.id);

    const palInput: CreateCharacterInput = {
      name: 'Seraphina del Pacto',
      classId: 'paladin',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 14, dex: 10, con: 13, int: 8, wis: 12, cha: 15 },
      backgroundId: 'noble', // STR/INT/CHA
      backgroundChoices: {
        abilityBonuses: { str: 1, cha: 2 }, // STR 15, CHA 17, INT 8 (no elegible para Mago!)
        toolChoice: 'Ajedrez de dragón',
        equipmentChoice: 'A',
        originFeatChoices: {
          skilledSkills: ['deception', 'insight', 'intimidation'],
        },
      },
      speciesId: 'aasimar',
      speciesChoices: { size: 'Mediano' },
      languages: ['Común', 'Dracónico', 'Elfo'],
      level1Choices: {
        skills: ['athletics', 'religion'],
        equipmentChoice: 'A',
        weaponMasteries: ['espada_larga', 'jabalina'],
        spellsAdded: palSpells.slice(0, 2),
      },
    };

    const createRes = await reqJson(baseUrl, 'POST', '/api/characters', palInput);
    assert.equal(createRes.status, 201);
    const charId = createRes.data.id as string;

    // Verificar que Mago está bloqueado por INT 8 < 13, pero Brujo y Hechicero están habilitados (STR 15, CHA 17)
    const clsOptsRes = await reqJson(baseUrl, 'GET', `/api/characters/${charId}/level-up/classes`);
    assert.equal(clsOptsRes.status, 200);
    const magoOpt = clsOptsRes.data.classes.find((c: { classId: string }) => c.classId === 'mago');
    const brujoOpt = clsOptsRes.data.classes.find((c: { classId: string }) => c.classId === 'brujo');
    assert.equal(magoOpt.eligible, false);
    assert.equal(brujoOpt.eligible, true);

    // Subir Paladín a Nv.2 y Nv.3 (Juramento de venganza)
    const p2 = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
      classId: 'paladin',
      hpMethod: 'fixed',
      choices: { fightingStyleId: 'duelo', spellsAdded: [palSpells[2]] },
    });
    assert.equal(p2.status, 201);

    const p3 = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
      classId: 'paladin',
      hpMethod: 'fixed',
      choices: { subclassId: 'juramento_venganza', spellsAdded: [palSpells[3]] },
    });
    assert.equal(p3.status, 201);

    // Multiclasear a Brujo Nv.1 y Nv.2
    const w1 = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
      classId: 'brujo',
      hpMethod: 'fixed',
      choices: {
        eldritchInvocations: ['pacto_del_filo'],
        cantripsAdded: warCantrips.slice(0, 2),
        spellsAdded: warSpells.slice(0, 2),
      },
    });
    assert.equal(w1.status, 201);

    const w2 = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
      classId: 'brujo',
      hpMethod: 'fixed',
      choices: {
        eldritchInvocations: ['descarga_agonizante', 'mente_sobrenatural'],
        spellsAdded: [warSpells[2]],
      },
    });
    assert.equal(w2.status, 201);

    // Multiclasear a Hechicero Nv.1 y Nv.2
    const s1 = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
      classId: 'hechicero',
      hpMethod: 'fixed',
      choices: {
        cantripsAdded: sorcCantrips.slice(0, 4),
        spellsAdded: sorcSpells.slice(0, 2),
      },
    });
    assert.equal(s1.status, 201);

    const s2 = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
      classId: 'hechicero',
      hpMethod: 'fixed',
      choices: {
        metamagic: ['conjuro_acelerado', 'conjuro_sutil'],
        spellsAdded: sorcSpells.slice(2, 4),
      },
    });
    assert.equal(s2.status, 201);

    const sheet = s2.data as ComputedCharacterSheet;
    assert.equal(sheet.totalLevel, 7);
    assert.equal(sheet.classes.length, 3);
    // Dados de golpe: 3d10 + 2d8 + 2d6
    assert.equal(sheet.combat.hitDice.find(h => h.die === 'd10')?.total, 3);
    assert.equal(sheet.combat.hitDice.find(h => h.die === 'd8')?.total, 2);
    assert.equal(sheet.combat.hitDice.find(h => h.die === 'd6')?.total, 2);
    // Espacios multiclase: Paladín 3 -> ceil(3/2)=2 + Hechicero 2 -> 2 = Lanzador nivel 4 => 4 espacios nv.1, 3 espacios nv.2
    assert.equal(sheet.spellcasting.spellSlots[1].total, 4);
    assert.equal(sheet.spellcasting.spellSlots[2].total, 3);
    // Magia del Pacto independiente (Brujo 2): 2 espacios de nivel 1
    assert.deepEqual(sheet.spellcasting.pactMagic, { slots: 2, used: 0, slotLevel: 1 });

    // Probar descanso corto/largo y gasto de espacio vía PATCH /state
    const spend = await reqJson(baseUrl, 'PATCH', `/api/characters/${charId}/state`, {
      togglePactSlot: { delta: 1 },
      currentHp: 10,
    });
    assert.equal(spend.status, 200);
    assert.equal(spend.data.spellcasting.pactMagic.used, 1);
    assert.equal(spend.data.combat.currentHp, 10);

    const rest = await reqJson(baseUrl, 'PATCH', `/api/characters/${charId}/state`, {
      action: 'long_rest',
    });
    assert.equal(rest.status, 200);
    assert.equal(rest.data.spellcasting.pactMagic.used, 0);
    assert.equal(rest.data.combat.currentHp, rest.data.combat.maxHp);
  });

  it('soporta progresión completa hasta Nivel 20 y Don Épico en 19+ (tope > 20 y capstone Bárbaro 20)', async () => {
    const barbInput: CreateCharacterInput = {
      name: 'Grommash el Inmortal',
      classId: 'barbaro',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 },
      backgroundId: 'campesino', // STR/CON/WIS + Duro
      backgroundChoices: {
        abilityBonuses: { str: 2, con: 1 }, // STR 17, CON 15
        equipmentChoice: 'A',
      },
      speciesId: 'enano', // +1 PG/nivel
      speciesChoices: { size: 'Mediano' },
      languages: ['Común', 'Enano', 'Gigante'],
      level1Choices: {
        skills: ['athletics', 'intimidation'],
        equipmentChoice: 'A',
        weaponMasteries: ['hacha_a_dos_manos', 'hacha_de_mano'],
      },
    };

    const createRes = await reqJson(baseUrl, 'POST', '/api/characters', barbInput);
    assert.equal(createRes.status, 201);
    const charId = createRes.data.id as string;

    const masteryPool = ['espadon', 'martillo_de_guerra', 'lanza', 'jabalina'];
    let wmIdx = 0;

    for (let nextLvl = 2; nextLvl <= 20; nextLvl++) {
      const planRes = await reqJson(baseUrl, 'GET', `/api/characters/${charId}/level-up/options?classId=barbaro`);
      assert.equal(planRes.status, 200);
      const plan = planRes.data as LevelUpPlan;

      const choices: Record<string, unknown> = {};
      for (const ch of plan.choices) {
        if (ch.type === 'subclass') choices.subclassId = 'senda_berserker';
        else if (ch.type === 'multiclass_skill') {
          const opt = ch.options.find(o => o.eligible);
          if (opt) choices.skills = [opt.id];
        } else if (ch.type === 'weapon_mastery') {
          choices.weaponMasteries = [masteryPool[wmIdx++]];
        } else if (ch.type === 'asi_or_feat') {
          if (nextLvl === 4) choices.asiOrFeat = { mode: 'asi', asiBonuses: { str: 2 } }; // STR 19
          else if (nextLvl === 8) choices.asiOrFeat = { mode: 'asi', asiBonuses: { str: 1, con: 1 } }; // STR 20, CON 16
          else if (nextLvl === 12) choices.asiOrFeat = { mode: 'asi', asiBonuses: { con: 2 } }; // CON 18
          else if (nextLvl === 16) choices.asiOrFeat = { mode: 'asi', asiBonuses: { con: 2 } }; // CON 20
          else if (nextLvl === 19) {
            const epic = ch.options.find(o => o.category === 'epic_boon' && o.eligible);
            assert.ok(epic, 'Debe haber dotes de Don épico elegibles en nivel 19');
            choices.asiOrFeat = { mode: 'feat', featId: epic.id, featAbilityChoice: 'str' }; // STR 21!
          }
        }
      }

      const upRes = await reqJson(baseUrl, 'POST', `/api/characters/${charId}/level-up`, {
        classId: 'barbaro',
        hpMethod: 'fixed',
        choices,
      });
      assert.equal(upRes.status, 201, `Falló nivel ${nextLvl}: ${JSON.stringify(upRes.data)}`);
    }

    const lvl20Res = await reqJson(baseUrl, 'GET', `/api/characters/${charId}`);
    const s20 = lvl20Res.data as ComputedCharacterSheet;
    assert.equal(s20.totalLevel, 20);
    assert.equal(s20.proficiencyBonus, 6);
    // STR 20 + 1 (Don épico en nv.19 -> 21) + 4 (Campeón primigenio nv.20 -> 25)
    assert.equal(s20.abilities.str.score, 25);
    // CON 20 + 4 (Campeón primigenio nv.20 -> 24, mod +7)
    assert.equal(s20.abilities.con.score, 24);
    assert.equal(s20.levelHistory.length, 20);
  });
});
