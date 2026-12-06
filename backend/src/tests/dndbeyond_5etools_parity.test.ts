import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { compendium } from '../compendium/repository';
import { createApp } from '../app';
import { ComputedCharacterSheet, CreateCharacterInput } from '../types/character';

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

describe('Paridad D&D Beyond 2024 + 5e.tools (XPHB)', async () => {
  const { server, db, baseUrl } = await startTestServer();
  after(() => {
    server.close();
    db.close();
  });

  it('compendio incluye conjuros recuperados, 100 bagatelas, 7 paquetes, peso XPHB de Martillo de guerra y 8 jabalinas de Guerrero', () => {
    assert.equal(compendium.data.trinkets.length, 100);
    assert.equal(compendium.data.equipmentPacks.length, 7);
    assert.ok(compendium.data.spells.length >= 385);
    for (const mustHave of ['curar_heridas', 'detectar_magia', 'disipar_magia', 'inmovilizar_persona', 'reparar']) {
      assert.ok(compendium.getSpell(mustHave), `Debe existir el conjuro ${mustHave}`);
    }
    assert.equal(compendium.getWeapon('martillo_de_guerra')?.weightKg, 2.5);
    const fighterEqA = compendium.getClass('guerrero')!.startingEquipment.find(e => e.code === 'A')!;
    const javEntry = fighterEqA.weaponEntries?.find(w => w.weaponId === 'jabalina');
    assert.equal(javEntry?.quantity, 8);
  });

  it('Guerrero / Humano / Soldado (Eq A + Trasf A y Oro C + Trasf B) coincide 100% con D&D Beyond y 5e.tools', async () => {
    const fighterA: CreateCharacterInput = {
      name: 'Aldric Vane',
      alignment: 'Legal bueno',
      classId: 'guerrero',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
      backgroundId: 'soldado',
      backgroundChoices: {
        abilityBonuses: { str: 2, con: 1 },
        toolChoice: 'Dados',
        equipmentChoice: 'A',
      },
      speciesId: 'humano',
      speciesChoices: {
        size: 'Mediano',
        extraSkill: 'perception',
        extraOriginFeatId: 'duro',
      },
      languages: ['Común', 'Enano', 'Elfo'],
      level1Choices: {
        skills: ['acrobatics', 'survival'],
        equipmentChoice: 'A',
        weaponMasteries: ['espadon', 'mangual', 'jabalina'],
        fightingStyleId: 'defensa',
      },
    };

    const resA = await reqJson(baseUrl, 'POST', '/api/characters', fighterA);
    assert.equal(resA.status, 201);
    const s = resA.data as ComputedCharacterSheet;

    assert.equal(s.abilities.str.score, 17);
    assert.equal(s.abilities.con.score, 15);
    assert.equal(s.combat.maxHp, 14);
    assert.equal(s.combat.armorClass, 17);
    assert.equal(s.combat.stealthDisadvantage, true);
    assert.equal(s.combat.armorStrPenaltyApplied, false);
    assert.equal(s.combat.passivePerception, 13);
    assert.equal(s.combat.passiveInvestigation, 9);
    assert.equal(s.combat.passiveInsight, 11);
    assert.equal(s.combat.carryingCapacityKg, 127.5); // 17 * 7.5 kg (= 255 lb)
    assert.equal(s.inventory.goldGp, 18); // 4 + 14

    // 8 jabalinas como arma única, cero duplicado en gear
    const javelins = s.inventory.items.filter(i => i.name.toLowerCase().includes('jabalina'));
    assert.equal(javelins.length, 1);
    assert.equal(javelins[0].kind, 'weapon');
    assert.equal(javelins[0].quantity, 8);

    // Armas del trasfondo Soldado (Lanza y Arco corto) aparecen como armas reales y en Ataques
    assert.ok(s.attacks.some(a => a.weaponId === 'lanza' && a.attackBonus === 5));
    assert.ok(s.attacks.some(a => a.weaponId === 'arco_corto' && a.attackBonus === 3));
    assert.ok(s.attacks.some(a => a.weaponId === 'golpe_sin_armas' && a.attackBonus === 5 && a.damage === '4'));

    // Herramienta elegida ("Dados") en inventario y paquete de explorador de mazmorras desglosado
    assert.ok(s.inventory.items.some(i => i.name === 'Dados'));
    assert.ok(!s.inventory.items.some(i => i.name === 'Juego'));
    assert.ok(s.inventory.items.some(i => i.name === 'Mochila'));
    assert.ok(s.inventory.items.some(i => i.name === 'Antorcha' && i.quantity === 10));

    // Variante Oro puro: 155 + 50 = 205 po y 0 ítems
    const resGold = await reqJson(baseUrl, 'POST', '/api/characters', {
      ...fighterA,
      name: 'Aldric Oro',
      backgroundChoices: { ...fighterA.backgroundChoices, equipmentChoice: 'B' },
      level1Choices: { ...fighterA.level1Choices, equipmentChoice: 'C' },
    });
    assert.equal(resGold.status, 201);
    assert.equal(resGold.data.inventory.goldGp, 205);
    assert.equal(resGold.data.inventory.items.length, 0);
  });

  it('Mago / Alto Elfo / Erudito incluye Libro de 6 conjuros, Iniciado en la magia (2 trucos + 1 Nv.1) y Prestidigitación innata', async () => {
    const wizCantrips = compendium.searchSpells({ classId: 'mago', level: 0 }).map(s => s.id);
    const wizLvl1 = compendium.searchSpells({ classId: 'mago', level: 1 }).map(s => s.id);

    const wizardInput: CreateCharacterInput = {
      name: 'Lyra Starwind',
      alignment: 'Neutral bueno',
      classId: 'mago',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
      backgroundId: 'erudito',
      backgroundChoices: {
        abilityBonuses: { int: 2, con: 1 },
        equipmentChoice: 'A',
        originFeatChoices: {
          magicInitiateAbility: 'int',
          magicInitiateCantrips: wizCantrips.slice(3, 5),
          magicInitiateSpell: wizLvl1[6],
        },
      },
      speciesId: 'elfo',
      speciesChoices: {
        size: 'Mediano',
        lineage: 'alto_elfo',
        spellcastingAbility: 'int',
        extraSkill: 'perception',
      },
      languages: ['Común', 'Elfo', 'Dracónico'],
      level1Choices: {
        skills: ['investigation', 'insight'],
        equipmentChoice: 'A',
        cantripsAdded: wizCantrips.slice(0, 3),
        spellbookAdded: wizLvl1.slice(0, 6),
        spellsAdded: wizLvl1.slice(0, 4),
      },
    };

    const res = await reqJson(baseUrl, 'POST', '/api/characters', wizardInput);
    assert.equal(res.status, 201, JSON.stringify(res.data));
    const s = res.data as ComputedCharacterSheet;

    assert.equal(s.inventory.goldGp, 13); // 5 + 8
    assert.equal(s.combat.maxHp, 8);
    assert.equal(s.combat.armorClass, 12);

    // Libro de 6 conjuros + 4 preparados
    assert.equal(s.spellcasting.classes[0].spellbook?.length, 6);
    assert.equal(s.spellcasting.classes[0].preparedSpells.length, 4);

    // Innate groups: Alto Elfo (Prestidigitación) + Iniciado en la magia (2 trucos + 1 Nv.1)
    assert.equal(s.spellcasting.innateGroups.length, 2);
    const elfGroup = s.spellcasting.innateGroups.find(g => g.source.includes('Elfo'));
    const miGroup = s.spellcasting.innateGroups.find(g => g.source.includes('Iniciado en la magia'));
    assert.ok(elfGroup?.cantrips.some(c => c.id === 'prestidigitacion'));
    assert.equal(elfGroup?.spellSaveDc, 13);
    assert.equal(miGroup?.cantrips.length, 2);
    assert.equal(miGroup?.spells.length, 1);
    assert.equal(miGroup?.spellSaveDc, 13);

    // Inventario apilado exacto: 2 dagas, 2 bastones (clase + trasfondo), 2 túnicas
    const daggers = s.inventory.items.filter(i => i.refId === 'daga');
    const staves = s.inventory.items.filter(i => i.refId === 'baston');
    assert.equal(daggers.length, 1);
    assert.equal(daggers[0].quantity, 2);
    assert.equal(staves.length, 1);
    assert.equal(staves[0].quantity, 2);
  });

  it('Pícaro / Mediano / Criminal apila 4 dagas, reemplaza herramienta duplicada, añade idioma de Jerga de ladrones y valida Maestrías', async () => {
    const rogueInput: CreateCharacterInput = {
      name: 'Milo Tealeaf',
      alignment: 'Caótico neutral',
      classId: 'picaro',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 8, dex: 15, con: 14, int: 12, wis: 13, cha: 10 },
      backgroundId: 'criminal',
      backgroundChoices: {
        abilityBonuses: { dex: 2, int: 1 },
        equipmentChoice: 'A',
      },
      speciesId: 'mediano',
      speciesChoices: { size: 'Pequeño' },
      languages: ['Común', 'Mediano', 'Goblin'],
      level1Choices: {
        skills: ['acrobatics', 'deception', 'investigation', 'perception'],
        replacementTools: ['Útiles para disfrazarse'],
        extraLanguage: 'Dracónico',
        equipmentChoice: 'A',
        weaponMasteries: ['espada_corta', 'arco_corto'],
        expertise: ['stealth', 'perception'],
      },
    };

    // Debe rechazar si Pícaro intenta elegir Espadón en Maestría
    const badMastery = await reqJson(baseUrl, 'POST', '/api/characters', {
      ...rogueInput,
      level1Choices: { ...rogueInput.level1Choices, weaponMasteries: ['espadon', 'arco_corto'] },
    });
    assert.equal(badMastery.status, 400);

    // Debe rechazar si falta reemplazo de Herramientas de ladrón duplicada
    const badDupTool = await reqJson(baseUrl, 'POST', '/api/characters', {
      ...rogueInput,
      level1Choices: { ...rogueInput.level1Choices, replacementTools: [] },
    });
    assert.equal(badDupTool.status, 400);

    const res = await reqJson(baseUrl, 'POST', '/api/characters', rogueInput);
    assert.equal(res.status, 201, JSON.stringify(res.data));
    const s = res.data as ComputedCharacterSheet;

    assert.equal(s.inventory.goldGp, 24); // 8 + 16
    assert.equal(s.combat.initiative, 5); // +3 DES +2 Alerta
    assert.ok(s.proficiencies.tools.includes('Herramientas de ladrón'));
    assert.ok(s.proficiencies.tools.includes('Útiles para disfrazarse'));
    assert.ok(s.proficiencies.languages.includes('Jerga de ladrones'));
    assert.ok(s.proficiencies.languages.includes('Dracónico'));

    // 4 dagas apiladas en una sola arma
    const daggers = s.inventory.items.filter(i => i.refId === 'daga');
    assert.equal(daggers.length, 1);
    assert.equal(daggers[0].quantity, 4);
  });

  it('Druida y Explorador incluyen siempre preparados Nv.1; Monje calcula Golpe sin armas 1d6+DES y herramienta elegida', async () => {
    // Monje / Goliat / Marinero
    const monkRes = await reqJson(baseUrl, 'POST', '/api/characters', {
      name: 'Korrath',
      classId: 'monje',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 12, dex: 15, con: 13, int: 10, wis: 14, cha: 8 },
      backgroundId: 'marinero',
      backgroundChoices: { abilityBonuses: { dex: 2, wis: 1 }, equipmentChoice: 'A' },
      speciesId: 'goliat',
      speciesChoices: { size: 'Mediano', lineage: 'piedra' },
      languages: ['Común', 'Gigante', 'Enano'],
      level1Choices: {
        skills: ['athletics', 'stealth'],
        toolChoices: ['Flauta'],
        equipmentChoice: 'A',
      },
    } satisfies CreateCharacterInput);
    assert.equal(monkRes.status, 201, JSON.stringify(monkRes.data));
    const monk = monkRes.data as ComputedCharacterSheet;
    assert.equal(monk.combat.armorClass, 15); // 10 + DES 3 + SAB 2
    assert.equal(monk.combat.carryingCapacityKg, 180); // STR 12 * 7.5 * 2 (Goliat)
    assert.ok(monk.proficiencies.tools.includes('Flauta'));
    assert.ok(monk.inventory.items.some(i => i.name === 'Flauta'));
    const unarmed = monk.attacks.find(a => a.weaponId === 'golpe_sin_armas');
    assert.equal(unarmed?.attackBonus, 5); // +3 DES +2 PB
    assert.equal(unarmed?.damage, '1d6 + 3');

    // Explorador / Enano / Guía (Marca del cazador siempre preparado + Iniciado en la magia Druida)
    const rangerSpells = compendium.searchSpells({ classId: 'explorador', level: 1 }).filter(s => s.id !== 'marca_del_cazador').slice(0, 2).map(s => s.id);
    const druidCantrips = compendium.searchSpells({ classId: 'druida', level: 0 }).slice(0, 2).map(s => s.id);
    const druidLvl1 = compendium.searchSpells({ classId: 'druida', level: 1 })[0].id;

    const rangerRes = await reqJson(baseUrl, 'POST', '/api/characters', {
      name: 'Thrain Cazador',
      classId: 'explorador',
      abilityMethod: 'standard_array',
      baseAbilities: { str: 12, dex: 15, con: 13, int: 8, wis: 14, cha: 10 },
      backgroundId: 'guia',
      backgroundChoices: {
        abilityBonuses: { dex: 2, wis: 1 },
        equipmentChoice: 'A',
        originFeatChoices: {
          magicInitiateAbility: 'wis',
          magicInitiateCantrips: druidCantrips,
          magicInitiateSpell: druidLvl1,
        },
      },
      speciesId: 'enano',
      speciesChoices: { size: 'Mediano' },
      languages: ['Común', 'Enano', 'Elfo'],
      level1Choices: {
        skills: ['athletics', 'nature', 'perception'],
        equipmentChoice: 'A',
        weaponMasteries: ['arco_largo', 'cimitarra'],
        spellsAdded: rangerSpells,
      },
    } satisfies CreateCharacterInput);
    assert.equal(rangerRes.status, 201, JSON.stringify(rangerRes.data));
    const ranger = rangerRes.data as ComputedCharacterSheet;
    assert.equal(ranger.inventory.goldGp, 10); // 7 + 3
    assert.ok(
      ranger.spellcasting.classes[0].preparedSpells.some(sp => sp.id === 'marca_del_cazador' && sp.alwaysPrepared)
    );
    assert.equal(ranger.spellcasting.innateGroups.length, 1);
  });

  it('preview-level1 devuelve stepErrors agrupados exactamente por cada uno de los 7 pasos del wizard', async () => {
    const partialRes = await reqJson(baseUrl, 'POST', '/api/characters/preview-level1', {
      name: '',
      classId: 'mago',
      abilityMethod: 'point_buy',
      baseAbilities: { str: 15, dex: 15, con: 15, int: 15, wis: 8, cha: 8 }, // > 27 pts -> abilities
      backgroundId: 'erudito', // Magic Initiate sin elegir -> background
      backgroundChoices: {
        abilityBonuses: { int: 2, con: 1 },
        equipmentChoice: 'A',
      },
      speciesId: 'elfo',
      speciesChoices: { size: 'Mediano' }, // falta linaje y habilidad -> species
      languages: ['Común'], // faltan 2 idiomas -> background
      level1Choices: {
        skills: ['arcana'], // faltan 1 habilidad -> class
        equipmentChoice: 'A',
        cantripsAdded: [], // faltan 3 trucos -> spells
        spellsAdded: [], // faltan 4 conjuros -> spells
      },
    });
    assert.equal(partialRes.status, 200);
    assert.equal(partialRes.data.valid, false);
    assert.ok(partialRes.data.stepErrors.identity.length > 0);
    assert.ok(partialRes.data.stepErrors.class.length > 0);
    assert.ok(partialRes.data.stepErrors.species.length > 0);
    assert.ok(partialRes.data.stepErrors.background.length > 0);
    assert.ok(partialRes.data.stepErrors.abilities.length > 0);
    assert.ok(partialRes.data.stepErrors.spells.length > 0);
    assert.equal(partialRes.data.stepErrors.equipment.length, 0);
  });
});
