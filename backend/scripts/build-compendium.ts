import fs from 'fs';
import path from 'path';
import {
  AbilityKey,
  CompendiumData,
  FeatCategory,
  FeatDefinition,
  FeatPrerequisites,
  SpellDefinition,
} from '../src/types/compendium';
import {
  ALIGNMENTS,
  ARMORS,
  BATTLE_MASTER_MANEUVERS,
  ELDRITCH_INVOCATIONS,
  EQUIPMENT_PACKS,
  LANGUAGES,
  METAMAGIC_OPTIONS,
  OFFICIAL_TRINKETS,
  SKILLS,
  TOOLS,
  WEAPON_MASTERIES,
  WEAPONS,
} from './data/core-rules';
import { BACKGROUNDS, SPECIES } from './data/origins';
import { CLASSES_PART1, SUBCLASSES_PART1 } from './data/classes-part1';
import { CLASSES_PART2, SUBCLASSES_PART2 } from './data/classes-part2';

const MANUAL_DIR = path.resolve(__dirname, '../../manual_jugador_2024');
const OUT_DIR = path.resolve(__dirname, '../src/compendium/data');

function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function titleCaseSpanish(str: string): string {
  const minor = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'en', 'a', 'con', 'por', 'para', 'y', 'o', 'e', 'un', 'una']);
  const words = str.trim().toLowerCase().split(/\s+/);
  return words
    .map((w, i) => {
      if (i > 0 && minor.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

const ABILITY_NAME_MAP: Record<string, AbilityKey> = {
  fuerza: 'str',
  destreza: 'dex',
  constitucion: 'con',
  inteligencia: 'int',
  sabiduria: 'wis',
  carisma: 'cha',
};

function parseAbilitiesFromText(txt: string): AbilityKey[] {
  const norm = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (
    norm.includes('cualquier caracteristica') ||
    norm.includes('una puntuacion de caracteristica') ||
    norm.includes('una caracteristica de tu eleccion')
  ) {
    return ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  }
  const found: AbilityKey[] = [];
  for (const [es, key] of Object.entries(ABILITY_NAME_MAP)) {
    if (new RegExp(`\\b${es}\\b`).test(norm) && !found.includes(key)) {
      found.push(key);
    }
  }
  return found;
}

function parseFeats(): FeatDefinition[] {
  const files = [
    path.join(MANUAL_DIR, '05_dotes/01_dotes_origen.md'),
    path.join(MANUAL_DIR, '05_dotes/02_dotes_generales.md'),
    path.join(MANUAL_DIR, '05_dotes/03_dotes_combate_y_epicos.md'),
  ];

  const categoryLineRe = /^(Dote\s+de\s+origen|Dote\s+general|Dote\s+de\s+estilo\s+de\s+combate|Dote\s+de\s+don\s+[ée]pico)\b(.*)$/i;
  const feats: FeatDefinition[] = [];
  const seenIds = new Set<string>();

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    let curPage = 200;

    // Collect indices of all feat category lines
    const starts: { nameLineIdx: number; catLineIdx: number; name: string; catRaw: string; reqRaw: string; page: number }[] = [];

    for (let i = 0; i < lines.length; i++) {
      const pMatch = lines[i].match(/<!-- Página del libro: (\d+)/);
      if (pMatch) curPage = parseInt(pMatch[1], 10);

      const m = lines[i].trim().match(categoryLineRe);
      if (m) {
        // Walk backwards to get the feat title line(s)
        let j = i - 1;
        while (j >= 0 && (!lines[j].trim() || lines[j].trim().startsWith('<!--') || lines[j].trim() === '---')) {
          j--;
        }
        if (j < 0) continue;
        let name = lines[j].trim();
        // Check if previous line is also part of a 2-line ALL CAPS title
        if (
          j - 1 >= 0 &&
          /^[A-ZÁÉÍÓÚÑ\s]+$/.test(lines[j - 1].trim()) &&
          lines[j - 1].trim().length >= 3 &&
          lines[j - 1].trim().length <= 32 &&
          !/^DOTES\s+DE|^DOTES\s+GENERALES/.test(lines[j - 1].trim())
        ) {
          name = `${lines[j - 1].trim()} ${name}`;
        }
        // Clean stray OCR artifacts
        name = name.replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/, '').trim();
        let reqRaw = m[2].trim();
        // Handle wrapped requirement line ending with ')'
        if (reqRaw.includes('(') && !reqRaw.includes(')') && i + 1 < lines.length) {
          reqRaw += ' ' + lines[i + 1].trim();
        }
        starts.push({ nameLineIdx: j, catLineIdx: i, name: titleCaseSpanish(name), catRaw: m[1].toLowerCase(), reqRaw, page: curPage });
      }
    }

    for (let sIdx = 0; sIdx < starts.length; sIdx++) {
      const st = starts[sIdx];
      const nextStart = sIdx + 1 < starts.length ? starts[sIdx + 1].nameLineIdx : lines.length;
      const descLines = lines
        .slice(st.catLineIdx + 1, nextStart)
        .filter(l => !l.trim().startsWith('<!--') && l.trim() !== '---')
        .filter(l => !/^DOTES\s+DE\s+(ESTILO|DON)|^Estas dotes pertenecen a la categor/i.test(l.trim()));

      // If req wrapped onto first desc line, drop it from desc
      if (descLines.length > 0 && st.reqRaw.endsWith(descLines[0].trim()) && descLines[0].trim().endsWith(')')) {
        descLines.shift();
      }

      const description = descLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      let category: FeatCategory = 'general';
      if (st.catRaw.includes('origen')) category = 'origin';
      else if (st.catRaw.includes('estilo')) category = 'fighting_style';
      else if (st.catRaw.includes('pico')) category = 'epic_boon';

      const id = slugify(st.name);
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const prerequisites: FeatPrerequisites = {};
      if (category === 'general') prerequisites.minLevel = 4;
      if (category === 'epic_boon') prerequisites.minLevel = 19;
      if (category === 'fighting_style') prerequisites.requiresFightingStyle = true;

      const reqNorm = st.reqRaw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const lvlM = reqNorm.match(/nivel\s+(\d+)/);
      if (lvlM) prerequisites.minLevel = parseInt(lvlM[1], 10);
      if (reqNorm.includes('lanzamiento de conjuros') || reqNorm.includes('magia del pacto')) {
        prerequisites.requiresSpellcasting = true;
      }
      if (reqNorm.includes('13 o mas')) {
        const abils = parseAbilitiesFromText(st.reqRaw);
        if (abils.length > 0) {
          prerequisites.abilitiesAny = abils.map(a => ({ ability: a, min: 13 }));
        }
      }

      // Detect ability score increase inside feat benefits
      let abilityIncrease: FeatDefinition['abilityIncrease'];
      const asiMatch = description.match(/Mejora de caracter[íi]stica\.([\s\S]*?)(?:\n|$)/i)
        || description.match(/(Aumenta (?:tu|una) puntuaci[oó]n[\s\S]*?m[áa]ximo de (?:20|30)\.?)/i);
      if (asiMatch) {
        const asiText = asiMatch[0] + ' ' + (description.slice(description.indexOf(asiMatch[0]), description.indexOf(asiMatch[0]) + 220));
        const maxScore = asiText.includes('30') || category === 'epic_boon' ? 30 : 20;
        const opts = parseAbilitiesFromText(asiText);
        if (opts.length > 0) {
          abilityIncrease = {
            options: opts,
            amount: 1,
            maxScore,
          };
        }
      }
      if (!abilityIncrease && category === 'epic_boon') {
        abilityIncrease = {
          options: ['str', 'dex', 'con', 'int', 'wis', 'cha'],
          amount: 1,
          maxScore: 30,
        };
      }

      const repeatable = /\bRepetible\./i.test(description);
      const firstSentence = description.replace(/\s+/g, ' ').slice(0, 200);

      const feat: FeatDefinition = {
        id,
        name: st.name,
        category,
        repeatable,
        prerequisites: Object.keys(prerequisites).length > 0 ? prerequisites : undefined,
        abilityIncrease,
        hpBonusPerLevel: id === 'duro' ? 2 : undefined,
        initiativeProficiency: id === 'alerta' ? true : undefined,
        speedBonus: id === 'veloz' ? 3 : id === 'don_de_la_velocidad' ? 9 : undefined,
        acBonus: id === 'defensa' ? 1 : undefined,
        summary: firstSentence + (description.length > 200 ? '…' : ''),
        description,
        bookPage: st.page,
      };
      feats.push(feat);
    }
  }

  // Replace generic Iniciado en la magia with the 3 official spell-list variants (Clérigo, Druida, Mago)
  const baseMagicInitIdx = feats.findIndex(f => f.id === 'iniciado_en_la_magia');
  if (baseMagicInitIdx !== -1) {
    const baseMagicInit = feats[baseMagicInitIdx];
    feats.splice(baseMagicInitIdx, 1);
    const variants: [string, string][] = [
      ['iniciado_en_la_magia_clerigo', 'Iniciado en la magia (Clérigo)'],
      ['iniciado_en_la_magia_druida', 'Iniciado en la magia (Druida)'],
      ['iniciado_en_la_magia_mago', 'Iniciado en la magia (Mago)'],
    ];
    for (const [vid, vname] of variants) {
      if (!seenIds.has(vid)) {
        seenIds.add(vid);
        feats.push({
          ...baseMagicInit,
          id: vid,
          name: vname,
        });
      }
    }
  }

  // Ensure Mejora de característica (ASI) is also documented cleanly
  return feats.sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function parseSpells(): SpellDefinition[] {
  const files = [
    '07_conjuros/01_conjuros_A_C.md',
    '07_conjuros/02_conjuros_D_G.md',
    '07_conjuros/03_conjuros_H_M.md',
    '07_conjuros/04_conjuros_N_R.md',
    '07_conjuros/05_conjuros_S_Z.md',
  ].map(f => path.join(MANUAL_DIR, f));

  const schoolStartRe = /^(Truco\s+de\s+([A-Za-záéíóúñ]+)|([A-Za-záéíóúñ]+)\s+de\s+nivel\s+(\d))\s*\((.*)$/i;
  const classNameToId: Record<string, string> = {
    bardo: 'bardo',
    brujo: 'brujo',
    clerigo: 'clerigo',
    druida: 'druida',
    explorador: 'explorador',
    hechicero: 'hechicero',
    mago: 'mago',
    paladin: 'paladin',
  };

  const spells: SpellDefinition[] = [];
  const seenIds = new Set<string>();

  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    let curPage: number | null = null;
    const starts: {
      nameIdx: number;
      metaEndIdx: number;
      name: string;
      level: number;
      school: string;
      classes: string[];
      page: number | null;
    }[] = [];

    for (let i = 0; i < lines.length; i++) {
      const pMatch = lines[i].match(/<!-- Página del libro: (\d+)/);
      if (pMatch) curPage = parseInt(pMatch[1], 10);

      const ln = lines[i].trim();
      const m = ln.match(schoolStartRe);
      if (m) {
        const isCantrip = Boolean(m[2]);
        const level = isCantrip ? 0 : parseInt(m[4], 10);
        const rawSchool = (m[2] || m[3] || '').trim();
        const school = rawSchool.charAt(0).toUpperCase() + rawSchool.slice(1).toLowerCase();

        // Collect class list across up to 2 wrapped lines until closing ')'
        let rest = m[5];
        let metaEndIdx = i;
        while (!rest.includes(')') && metaEndIdx + 1 < lines.length && metaEndIdx < i + 2) {
          metaEndIdx++;
          rest += ' ' + lines[metaEndIdx].trim();
        }
        const closePos = rest.indexOf(')');
        if (closePos === -1) continue;
        const classesRawStr = rest.slice(0, closePos);

        const rawClasses = classesRawStr
          .split(',')
          .map(c => c.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
          .map(c => classNameToId[c])
          .filter((c): c is string => Boolean(c));
        if (rawClasses.length === 0) continue;

        // Find spell title line above meta line
        let j = i - 1;
        while (j >= 0 && (!lines[j].trim() || lines[j].trim().startsWith('<!--') || lines[j].trim() === '---')) {
          j--;
        }
        if (j < 0) continue;
        let rawName = lines[j].trim();
        // Clean stray image caption fragments on right side if separated by 3+ spaces
        if (rawName.includes('   ')) {
          rawName = rawName.split('   ')[0].trim();
        }
        // Handle 2-line ALL CAPS title (avoiding image caption lines)
        const prevLine = j - 1 >= 0 ? lines[j - 1].trim() : '';
        if (
          prevLine &&
          /^[A-ZÁÉÍÓÚÑ\s,'’\-:]+$/.test(prevLine) &&
          prevLine.length >= 3 &&
          prevLine.length <= 28 &&
          rawName.length <= 28 &&
          !prevLine.includes('   ') &&
          !/DESCRIPCIONES|CAP[ÍI]TULO|CONJUROS|CHARLAR|CORTE VAMP|HABLAR CON/.test(prevLine)
        ) {
          rawName = `${prevLine} ${rawName}`;
        }
        rawName = rawName.replace(/\s+/g, ' ').trim();
        // Clean known OCR caption bleed into title line
        rawName = rawName.replace(/^A UNA CORTE VAMP[ÍI]RICA\s+/i, '').trim();

        const cleanName = titleCaseSpanish(rawName.replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/, ''));
        if (cleanName.length < 2) continue;
        starts.push({ nameIdx: j, metaEndIdx, name: cleanName, level, school, classes: rawClasses, page: curPage });
      }
    }

    for (let sIdx = 0; sIdx < starts.length; sIdx++) {
      const st = starts[sIdx];
      const nextIdx = sIdx + 1 < starts.length ? starts[sIdx + 1].nameIdx : lines.length;
      const bodyLines = lines
        .slice(st.metaEndIdx + 1, nextIdx)
        .filter(l => !l.trim().startsWith('<!--') && l.trim() !== '---');

      let castingTime = 'Acción';
      let range = 'Personal';
      let components = 'V, S';
      let duration = 'Instantáneo';
      const descLines: string[] = [];

      for (const bl of bodyLines) {
        const t = bl.trim();
        if (/^Tiempo de lanzamiento:/i.test(t)) {
          castingTime = t.replace(/^Tiempo de lanzamiento:\s*/i, '').trim();
        } else if (/^Alcance:/i.test(t)) {
          range = t.replace(/^Alcance:\s*/i, '').trim();
        } else if (/^Componentes:/i.test(t)) {
          components = t.replace(/^Componentes:\s*/i, '').trim();
        } else if (/^Duraci[oó]n:/i.test(t)) {
          duration = t.replace(/^Duraci[oó]n:\s*/i, '').trim();
        } else {
          descLines.push(bl);
        }
      }

      const id = slugify(st.name);
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      spells.push({
        id,
        name: st.name,
        level: st.level,
        school: st.school,
        classes: st.classes,
        castingTime,
        range,
        components,
        duration,
        concentration: /concentraci[oó]n/i.test(duration),
        ritual: /ritual/i.test(castingTime),
        description: descLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
        bookPage: st.page,
      });
    }
  }

  return spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es'));
}

function parseTrinkets(): { roll: number; text: string }[] {
  const file = path.join(MANUAL_DIR, '02_crear_personaje/02_niveles_multiclase_bagatelas.md');
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const startIdx = lines.findIndex(l => /^1d100\s+Bagatela/i.test(l.trim()));
  const trinkets: { roll: number; text: string }[] = [];
  if (startIdx === -1) return trinkets;

  let current: { roll: number; text: string } | null = null;
  for (let i = startIdx + 1; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith('<!--') || t === '---' || /^1d100\s+Bagatela/i.test(t) || /^BAGATELAS$/i.test(t)) continue;
    const m = t.match(/^(\d{2,3})\s+(.+)$/);
    if (m) {
      const roll = parseInt(m[1], 10);
      if (roll >= 1 && roll <= 100) {
        if (current) trinkets.push(current);
        current = { roll, text: m[2].trim() };
        continue;
      }
    }
    if (current) {
      current.text += ' ' + t;
    }
  }
  if (current) trinkets.push(current);
  return trinkets.sort((a, b) => a.roll - b.roll);
}

function main() {
  const classes = [...CLASSES_PART1, ...CLASSES_PART2];
  const subclasses = [...SUBCLASSES_PART1, ...SUBCLASSES_PART2];
  const feats = parseFeats();
  const spells = parseSpells();
  const trinkets = OFFICIAL_TRINKETS;

  // Referential integrity validation
  const featIds = new Set(feats.map(f => f.id));
  const masteryIds = new Set(WEAPON_MASTERIES.map(m => m.id));
  const weaponIds = new Set(WEAPONS.map(w => w.id));
  const armorIds = new Set(ARMORS.map(a => a.id));

  const errors: string[] = [];
  if (classes.length !== 12) errors.push(`Expected 12 classes, got ${classes.length}`);
  if (subclasses.length !== 48) errors.push(`Expected 48 subclasses, got ${subclasses.length}`);
  if (BACKGROUNDS.length !== 16) errors.push(`Expected 16 backgrounds, got ${BACKGROUNDS.length}`);
  if (SPECIES.length !== 10) errors.push(`Expected 10 species, got ${SPECIES.length}`);

  for (const c of classes) {
    const sc = subclasses.filter(s => s.classId === c.id);
    if (sc.length !== 4) errors.push(`Class ${c.id} has ${sc.length} subclasses (expected 4)`);
    for (const eq of c.startingEquipment) {
      for (const wid of eq.weaponIds || []) {
        if (!weaponIds.has(wid)) errors.push(`Class ${c.id} references unknown weaponId ${wid}`);
      }
      for (const aid of eq.armorIds || []) {
        if (!armorIds.has(aid)) errors.push(`Class ${c.id} references unknown armorId ${aid}`);
      }
    }
  }
  for (const bg of BACKGROUNDS) {
    if (!featIds.has(bg.originFeatId)) errors.push(`Background ${bg.id} references missing feat ${bg.originFeatId}`);
  }
  for (const w of WEAPONS) {
    if (!masteryIds.has(w.masteryId)) errors.push(`Weapon ${w.id} references missing mastery ${w.masteryId}`);
  }
  if (spells.length < 385) errors.push(`Expected >= 385 spells, got ${spells.length}`);
  if (trinkets.length !== 100) errors.push(`Expected 100 trinkets, got ${trinkets.length}`);
  if (feats.length < 60) errors.push(`Expected >= 60 feats, got ${feats.length}`);

  if (errors.length > 0) {
    console.error('COMPENDIUM VALIDATION FAILED:\n' + errors.join('\n'));
    process.exit(1);
  }

  const compendium: CompendiumData = {
    skills: SKILLS,
    languages: LANGUAGES,
    alignments: ALIGNMENTS,
    trinkets,
    weaponMasteries: WEAPON_MASTERIES,
    weapons: WEAPONS,
    armors: ARMORS,
    equipmentPacks: EQUIPMENT_PACKS,
    tools: TOOLS,
    eldritchInvocations: ELDRITCH_INVOCATIONS,
    metamagicOptions: METAMAGIC_OPTIONS,
    battleMasterManeuvers: BATTLE_MASTER_MANEUVERS,
    classes,
    subclasses,
    backgrounds: BACKGROUNDS,
    species: SPECIES,
    feats,
    spells,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'compendium.json'), JSON.stringify(compendium, null, 2), 'utf8');

  console.log('Compendium compiled and verified successfully!');
  console.log({
    classes: classes.length,
    subclasses: subclasses.length,
    backgrounds: BACKGROUNDS.length,
    species: SPECIES.length,
    feats: feats.length,
    featsByCategory: {
      origin: feats.filter(f => f.category === 'origin').length,
      general: feats.filter(f => f.category === 'general').length,
      fighting_style: feats.filter(f => f.category === 'fighting_style').length,
      epic_boon: feats.filter(f => f.category === 'epic_boon').length,
    },
    weapons: WEAPONS.length,
    armors: ARMORS.length,
    spells: spells.length,
    trinkets: trinkets.length,
  });
}

main();
