import {
  ArmorDefinition,
  SkillDefinition,
  WeaponDefinition,
  WeaponMasteryDef,
} from '../../src/types/compendium';

export const SKILLS: SkillDefinition[] = [
  { id: 'acrobatics', name: 'Acrobacias', ability: 'dex' },
  { id: 'athletics', name: 'Atletismo', ability: 'str' },
  { id: 'arcana', name: 'Conocimiento arcano', ability: 'int' },
  { id: 'deception', name: 'Engaño', ability: 'cha' },
  { id: 'history', name: 'Historia', ability: 'int' },
  { id: 'performance', name: 'Interpretación', ability: 'cha' },
  { id: 'intimidation', name: 'Intimidación', ability: 'cha' },
  { id: 'investigation', name: 'Investigación', ability: 'int' },
  { id: 'sleight_of_hand', name: 'Juego de manos', ability: 'dex' },
  { id: 'medicine', name: 'Medicina', ability: 'wis' },
  { id: 'nature', name: 'Naturaleza', ability: 'int' },
  { id: 'perception', name: 'Percepción', ability: 'wis' },
  { id: 'insight', name: 'Perspicacia', ability: 'wis' },
  { id: 'persuasion', name: 'Persuasión', ability: 'cha' },
  { id: 'religion', name: 'Religión', ability: 'int' },
  { id: 'stealth', name: 'Sigilo', ability: 'dex' },
  { id: 'survival', name: 'Supervivencia', ability: 'wis' },
  { id: 'animal_handling', name: 'Trato con animales', ability: 'wis' },
];

export const LANGUAGES = {
  standard: [
    'Común',
    'Dracónico',
    'Elfo',
    'Enano',
    'Gigante',
    'Gnomo',
    'Goblin',
    'Lenguaje de signos común',
    'Mediano',
    'Orco',
  ],
  rare: [
    'Abisal',
    'Celestial',
    'Druídico',
    'Habla de las profundidades',
    'Infernal',
    'Infracomún',
    'Jerga de ladrones',
    'Primordial',
    'Silvano',
  ],
};

export const ALIGNMENTS = [
  'Legal bueno',
  'Neutral bueno',
  'Caótico bueno',
  'Legal neutral',
  'Neutral',
  'Caótico neutral',
  'Legal malvado',
  'Neutral malvado',
  'Caótico malvado',
];

export const TOOLS = {
  artisan: [
    'Herramientas de albañil',
    'Herramientas de alfarero',
    'Herramientas de carpintero',
    'Herramientas de cartógrafo',
    'Herramientas de ebanista',
    'Herramientas de herrero',
    'Herramientas de joyero',
    'Herramientas de manitas',
    'Herramientas de peletero',
    'Herramientas de soplador de vidrio',
    'Herramientas de tejedor',
    'Herramientas de zapatero',
    'Suministros de alquimista',
    'Suministros de calígrafo',
    'Suministros de cervecero',
    'Suministros de pintor',
    'Utensilios de cocinero',
  ],
  musical: [
    'Chirimía',
    'Cuerno',
    'Dulcimer',
    'Flauta',
    'Flauta de pan',
    'Gaita',
    'Laúd',
    'Lira',
    'Tambor',
    'Viola',
  ],
  gaming: [
    'Ajedrez de dragón',
    'Dados',
    'Juego de los Tres Dragones',
    'Naipes',
  ],
  other: [
    'Herramientas de ladrón',
    'Herramientas de navegante',
    'Útiles de herborista',
    'Útiles para disfrazarse',
    'Útiles para envenenar',
    'Útiles para falsificar',
  ],
};

export const WEAPON_MASTERIES: WeaponMasteryDef[] = [
  {
    id: 'agil',
    name: 'Ágil',
    description:
      'Cuando haces el ataque adicional de la propiedad Ligera, puedes hacerlo como parte de la acción de Atacar en lugar de como acción adicional (una vez por turno).',
  },
  {
    id: 'debilitar',
    name: 'Debilitar',
    description:
      'Si aciertas a una criatura con esta arma, esa criatura tiene desventaja en su siguiente tirada de ataque antes del inicio de tu siguiente turno.',
  },
  {
    id: 'derribar',
    name: 'Derribar',
    description:
      'Si aciertas a una criatura, puedes obligarla a hacer una tirada de salvación de Constitución (CD 8 + mod. de ataque + BC); si falla, cae derribada.',
  },
  {
    id: 'empujar',
    name: 'Empujar',
    description:
      'Si aciertas a una criatura de tamaño Grande o menor, puedes empujarla hasta 3 m en línea recta alejándola de ti.',
  },
  {
    id: 'hendir',
    name: 'Hendir',
    description:
      'Si aciertas un ataque cuerpo a cuerpo, puedes hacer un ataque cuerpo a cuerpo contra una segunda criatura a 1,5 m de la primera dentro de tu alcance (sin sumar modificador al daño salvo que sea negativo; 1/turno).',
  },
  {
    id: 'hostigar',
    name: 'Hostigar',
    description:
      'Si aciertas y causas daño a una criatura, tienes ventaja en tu siguiente tirada de ataque contra ella antes del final de tu siguiente turno.',
  },
  {
    id: 'ralentizar',
    name: 'Ralentizar',
    description:
      'Si aciertas y causas daño a una criatura, reduces su velocidad en 3 m hasta el inicio de tu siguiente turno.',
  },
  {
    id: 'rozar',
    name: 'Rozar',
    description:
      'Si fallas una tirada de ataque con esta arma, aun así causas al objetivo daño igual al modificador de característica usado para el ataque (mismo tipo de daño).',
  },
];

export const WEAPONS: WeaponDefinition[] = [
  // Armas sencillas cuerpo a cuerpo
  { id: 'baston', name: 'Bastón', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'contundente', properties: ['Versátil (1d8)'], masteryId: 'derribar', weightKg: 2, costGp: 0.2 },
  { id: 'clava', name: 'Clava', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d4', damageType: 'contundente', properties: ['Ligera'], masteryId: 'ralentizar', weightKg: 1, costGp: 0.1 },
  { id: 'daga', name: 'Daga', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d4', damageType: 'perforante', properties: ['Sutil', 'Ligera', 'Arrojadiza (6/18 m)'], masteryId: 'agil', weightKg: 0.5, costGp: 2 },
  { id: 'garrote_grande', name: 'Garrote grande', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'contundente', properties: ['A dos manos'], masteryId: 'empujar', weightKg: 5, costGp: 0.2 },
  { id: 'hacha_de_mano', name: 'Hacha de mano', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'cortante', properties: ['Ligera', 'Arrojadiza (6/18 m)'], masteryId: 'hostigar', weightKg: 1, costGp: 5 },
  { id: 'hoz', name: 'Hoz', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d4', damageType: 'cortante', properties: ['Ligera'], masteryId: 'agil', weightKg: 1, costGp: 1 },
  { id: 'jabalina', name: 'Jabalina', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'perforante', properties: ['Arrojadiza (9/36 m)'], masteryId: 'ralentizar', weightKg: 1, costGp: 0.5 },
  { id: 'lanza', name: 'Lanza', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'perforante', properties: ['Arrojadiza (6/18 m)', 'Versátil (1d8)'], masteryId: 'debilitar', weightKg: 1.5, costGp: 1 },
  { id: 'martillo_ligero', name: 'Martillo ligero', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d4', damageType: 'contundente', properties: ['Ligera', 'Arrojadiza (6/18 m)'], masteryId: 'agil', weightKg: 1, costGp: 2 },
  { id: 'maza', name: 'Maza', category: 'Sencilla', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'contundente', properties: [], masteryId: 'debilitar', weightKg: 2, costGp: 5 },
  // Armas sencillas a distancia
  { id: 'arco_corto', name: 'Arco corto', category: 'Sencilla', rangeType: 'A distancia', damage: '1d6', damageType: 'perforante', properties: ['Munición (24/96 m)', 'A dos manos'], masteryId: 'hostigar', weightKg: 1, costGp: 25 },
  { id: 'ballesta_ligera', name: 'Ballesta ligera', category: 'Sencilla', rangeType: 'A distancia', damage: '1d8', damageType: 'perforante', properties: ['Munición (24/96 m)', 'Recarga', 'A dos manos'], masteryId: 'ralentizar', weightKg: 2.5, costGp: 25 },
  { id: 'dardo', name: 'Dardo', category: 'Sencilla', rangeType: 'A distancia', damage: '1d4', damageType: 'perforante', properties: ['Sutil', 'Arrojadiza (6/18 m)'], masteryId: 'hostigar', weightKg: 0.125, costGp: 0.05 },
  { id: 'honda', name: 'Honda', category: 'Sencilla', rangeType: 'A distancia', damage: '1d4', damageType: 'contundente', properties: ['Munición (9/36 m)'], masteryId: 'ralentizar', weightKg: 0, costGp: 0.1 },
  // Armas marciales cuerpo a cuerpo
  { id: 'alabarda', name: 'Alabarda', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d10', damageType: 'cortante', properties: ['Pesada', 'Gran alcance', 'A dos manos'], masteryId: 'hendir', weightKg: 3, costGp: 20 },
  { id: 'cimitarra', name: 'Cimitarra', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'cortante', properties: ['Sutil', 'Ligera'], masteryId: 'agil', weightKg: 1.5, costGp: 25 },
  { id: 'espada_corta', name: 'Espada corta', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d6', damageType: 'perforante', properties: ['Sutil', 'Ligera'], masteryId: 'hostigar', weightKg: 1, costGp: 10 },
  { id: 'espada_larga', name: 'Espada larga', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'cortante', properties: ['Versátil (1d10)'], masteryId: 'debilitar', weightKg: 1.5, costGp: 15 },
  { id: 'espadon', name: 'Espadón', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '2d6', damageType: 'cortante', properties: ['Pesada', 'A dos manos'], masteryId: 'rozar', weightKg: 3, costGp: 50 },
  { id: 'estoque', name: 'Estoque', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'perforante', properties: ['Sutil'], masteryId: 'hostigar', weightKg: 1, costGp: 25 },
  { id: 'guja', name: 'Guja', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d10', damageType: 'cortante', properties: ['Pesada', 'Gran alcance', 'A dos manos'], masteryId: 'rozar', weightKg: 3, costGp: 20 },
  { id: 'hacha_a_dos_manos', name: 'Hacha a dos manos', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d12', damageType: 'cortante', properties: ['Pesada', 'A dos manos'], masteryId: 'hendir', weightKg: 3.5, costGp: 30 },
  { id: 'hacha_de_batalla', name: 'Hacha de batalla', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'cortante', properties: ['Versátil (1d10)'], masteryId: 'derribar', weightKg: 2, costGp: 10 },
  { id: 'lanza_de_caballeria', name: 'Lanza de caballería', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d10', damageType: 'perforante', properties: ['Pesada', 'Gran alcance', 'A dos manos (salvo montado)'], masteryId: 'derribar', weightKg: 3, costGp: 10 },
  { id: 'latigo', name: 'Látigo', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d4', damageType: 'cortante', properties: ['Sutil', 'Gran alcance'], masteryId: 'ralentizar', weightKg: 1.5, costGp: 2 },
  { id: 'lucero_del_alba', name: 'Lucero del alba', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'perforante', properties: [], masteryId: 'debilitar', weightKg: 2, costGp: 15 },
  { id: 'mangual', name: 'Mangual', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'contundente', properties: [], masteryId: 'debilitar', weightKg: 1, costGp: 10 },
  { id: 'martillo_de_guerra', name: 'Martillo de guerra', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'contundente', properties: ['Versátil (1d10)'], masteryId: 'empujar', weightKg: 1, costGp: 15 },
  { id: 'maza_a_dos_manos', name: 'Maza a dos manos', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '2d6', damageType: 'contundente', properties: ['Pesada', 'A dos manos'], masteryId: 'derribar', weightKg: 5, costGp: 10 },
  { id: 'pica', name: 'Pica', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d10', damageType: 'perforante', properties: ['Pesada', 'Gran alcance', 'A dos manos'], masteryId: 'empujar', weightKg: 9, costGp: 5 },
  { id: 'pico_de_guerra', name: 'Pico de guerra', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'perforante', properties: ['Versátil (1d10)'], masteryId: 'debilitar', weightKg: 1, costGp: 5 },
  { id: 'tridente', name: 'Tridente', category: 'Marcial', rangeType: 'Cuerpo a cuerpo', damage: '1d8', damageType: 'perforante', properties: ['Arrojadiza (6/18 m)', 'Versátil (1d10)'], masteryId: 'derribar', weightKg: 2, costGp: 5 },
  // Armas marciales a distancia
  { id: 'arco_largo', name: 'Arco largo', category: 'Marcial', rangeType: 'A distancia', damage: '1d8', damageType: 'perforante', properties: ['Munición (45/180 m)', 'Pesada', 'A dos manos'], masteryId: 'ralentizar', weightKg: 1, costGp: 50 },
  { id: 'ballesta_de_mano', name: 'Ballesta de mano', category: 'Marcial', rangeType: 'A distancia', damage: '1d6', damageType: 'perforante', properties: ['Munición (9/36 m)', 'Ligera', 'Recarga'], masteryId: 'hostigar', weightKg: 1.5, costGp: 75 },
  { id: 'ballesta_pesada', name: 'Ballesta pesada', category: 'Marcial', rangeType: 'A distancia', damage: '1d10', damageType: 'perforante', properties: ['Munición (30/120 m)', 'Pesada', 'Recarga', 'A dos manos'], masteryId: 'empujar', weightKg: 9, costGp: 50 },
  { id: 'cerbatana', name: 'Cerbatana', category: 'Marcial', rangeType: 'A distancia', damage: '1', damageType: 'perforante', properties: ['Munición (7,5/30 m)', 'Recarga'], masteryId: 'hostigar', weightKg: 0.5, costGp: 10 },
  { id: 'mosquete', name: 'Mosquete', category: 'Marcial', rangeType: 'A distancia', damage: '1d12', damageType: 'perforante', properties: ['Munición (12/36 m)', 'Recarga', 'A dos manos'], masteryId: 'ralentizar', weightKg: 5, costGp: 500 },
  { id: 'pistola', name: 'Pistola', category: 'Marcial', rangeType: 'A distancia', damage: '1d10', damageType: 'perforante', properties: ['Munición (9/27 m)', 'Recarga'], masteryId: 'hostigar', weightKg: 1.5, costGp: 250 },
];

export const ARMORS: ArmorDefinition[] = [
  // Armaduras ligeras
  { id: 'acolchada', name: 'Armadura acolchada', category: 'Ligera', baseAc: 11, addDex: true, dexCap: null, strRequirement: null, stealthDisadvantage: true, weightKg: 4, costGp: 5 },
  { id: 'cuero', name: 'Armadura de cuero', category: 'Ligera', baseAc: 11, addDex: true, dexCap: null, strRequirement: null, stealthDisadvantage: false, weightKg: 5, costGp: 10 },
  { id: 'cuero_tachonado', name: 'Armadura de cuero tachonado', category: 'Ligera', baseAc: 12, addDex: true, dexCap: null, strRequirement: null, stealthDisadvantage: false, weightKg: 6.5, costGp: 45 },
  // Armaduras medias
  { id: 'pieles', name: 'Armadura de pieles', category: 'Media', baseAc: 12, addDex: true, dexCap: 2, strRequirement: null, stealthDisadvantage: false, weightKg: 6, costGp: 10 },
  { id: 'camisote_de_mallas', name: 'Camisote de mallas', category: 'Media', baseAc: 13, addDex: true, dexCap: 2, strRequirement: null, stealthDisadvantage: false, weightKg: 10, costGp: 50 },
  { id: 'cota_de_escamas', name: 'Cota de escamas', category: 'Media', baseAc: 14, addDex: true, dexCap: 2, strRequirement: null, stealthDisadvantage: true, weightKg: 22.5, costGp: 50 },
  { id: 'coraza', name: 'Coraza', category: 'Media', baseAc: 14, addDex: true, dexCap: 2, strRequirement: null, stealthDisadvantage: false, weightKg: 10, costGp: 400 },
  { id: 'semiarmadura_de_placas', name: 'Semiarmadura de placas', category: 'Media', baseAc: 15, addDex: true, dexCap: 2, strRequirement: null, stealthDisadvantage: true, weightKg: 20, costGp: 750 },
  // Armaduras pesadas
  { id: 'cota_de_anillas', name: 'Cota de anillas', category: 'Pesada', baseAc: 14, addDex: false, dexCap: 0, strRequirement: null, stealthDisadvantage: true, weightKg: 20, costGp: 30 },
  { id: 'cota_de_malla', name: 'Cota de malla', category: 'Pesada', baseAc: 16, addDex: false, dexCap: 0, strRequirement: 13, stealthDisadvantage: true, weightKg: 27.5, costGp: 75 },
  { id: 'armadura_de_bandas', name: 'Armadura de bandas', category: 'Pesada', baseAc: 17, addDex: false, dexCap: 0, strRequirement: 15, stealthDisadvantage: true, weightKg: 30, costGp: 200 },
  { id: 'armadura_de_placas', name: 'Armadura de placas', category: 'Pesada', baseAc: 18, addDex: false, dexCap: 0, strRequirement: 15, stealthDisadvantage: true, weightKg: 32.5, costGp: 1500 },
  // Escudo
  { id: 'escudo', name: 'Escudo', category: 'Escudo', baseAc: 2, addDex: false, dexCap: null, strRequirement: null, stealthDisadvantage: false, weightKg: 3, costGp: 10 },
];

export const ELDRITCH_INVOCATIONS = [
  { id: 'armadura_de_sombras', name: 'Armadura de sombras', minWarlockLevel: 1, summary: 'Puedes lanzar armadura de mago sobre ti mismo a voluntad sin gastar espacio de conjuro.' },
  { id: 'mente_sobrenatural', name: 'Mente sobrenatural', minWarlockLevel: 1, summary: 'Tienes ventaja en las tiradas de salvación de Constitución para mantener la concentración en conjuros.' },
  { id: 'pacto_de_la_cadena', name: 'Pacto de la cadena', minWarlockLevel: 1, summary: 'Aprendes encontrar familiar con formas especiales (diablillo, pseudodragón, quasit, duendecillo, esfinge, esqueleto, etc.).' },
  { id: 'pacto_del_filo', name: 'Pacto del filo', minWarlockLevel: 1, summary: 'Conjuras o vinculas un arma de pacto con la que eres competente y puedes usar Carisma para ataque y daño (necrótico/psíquico/radiante).' },
  { id: 'pacto_del_tomo', name: 'Pacto del tomo', minWarlockLevel: 1, summary: 'Recibes el Libro de las Sombras con 3 trucos adicionales y 2 conjuros rituales de nivel 1 de cualquier lista.' },
  { id: 'lecciones_de_los_primigenios', name: 'Lecciones de los Primigenios', minWarlockLevel: 2, summary: 'Obtienes una dote de origen de tu elección (repetible eligiendo otra dote de origen).' },
  { id: 'descarga_agonizante', name: 'Descarga agonizante', minWarlockLevel: 2, summary: 'Sumas tu modificador por Carisma a las tiradas de daño de uno de tus trucos de brujo que cause daño.' },
  { id: 'descarga_repelente', name: 'Descarga repelente', minWarlockLevel: 2, summary: 'Al impactar con el truco de brujo elegido, empujas a una criatura Grande o menor hasta 3 m.' },
  { id: 'lanza_sobrenatural', name: 'Lanza sobrenatural', minWarlockLevel: 2, summary: 'Aumentas el alcance del truco de brujo elegido en 9 m por nivel de brujo.' },
  { id: 'mascara_de_muchos_rostros', name: 'Máscara de muchos rostros', minWarlockLevel: 2, summary: 'Puedes lanzar disfrazarse a voluntad sin gastar espacio de conjuro.' },
  { id: 'vista_del_diablo', name: 'Vista del diablo', minWarlockLevel: 2, summary: 'Ves con normalidad en oscuridad mágica y normal hasta 36 m.' },
  { id: 'vigor_infernal', name: 'Vigor infernal', minWarlockLevel: 2, summary: 'Lanzas vida falsa sobre ti a voluntad obteniendo automáticamente el máximo resultado en el dado.' },
  { id: 'vision_mistica', name: 'Visión mística', minWarlockLevel: 2, summary: 'Puedes lanzar detectar magia a voluntad sin gastar espacio de conjuro.' },
  { id: 'paso_de_otro_mundo', name: 'Paso de otro mundo', minWarlockLevel: 2, summary: 'Puedes lanzar salto sobre ti mismo a voluntad sin gastar espacio de conjuro.' },
  { id: 'filo_sediento', name: 'Filo sediento', minWarlockLevel: 5, summary: 'Puedes atacar dos veces (en lugar de una) cuando realizas la acción de Atacar con tu arma de pacto.' },
  { id: 'castigo_sobrenatural', name: 'Castigo sobrenatural', minWarlockLevel: 5, summary: 'Gastas un espacio de Magia del pacto al impactar con tu arma de pacto para añadir 1d8 + 1d8/nivel de daño de fuerza y derribar.' },
  { id: 'uno_con_las_sombras', name: 'Uno con las sombras', minWarlockLevel: 5, summary: 'En luz tenue u oscuridad puedes lanzar invisibilidad sobre ti mismo sin gastar espacio.' },
  { id: 'don_de_las_profundidades', name: 'Don de las profundidades', minWarlockLevel: 5, summary: 'Respiras bajo el agua, tienes velocidad de nado igual a tu velocidad y lanzas respiración acuática 1/descanso largo.' },
  { id: 'paso_ascendente', name: 'Paso ascendente', minWarlockLevel: 5, summary: 'Puedes lanzar levitar sobre ti mismo a voluntad.' },
  { id: 'bebedor_de_vidas', name: 'Bebedor de vidas', minWarlockLevel: 9, summary: '1/turno al impactar con tu arma de pacto causas 1d6 extra (necrótico/psíquico/radiante) y puedes gastar 1 Dado de Golpe para curarte.' },
  { id: 'susurros_de_la_tumba', name: 'Susurros de la tumba', minWarlockLevel: 7, summary: 'Puedes lanzar hablar con los muertos a voluntad.' },
  { id: 'filo_devorador', name: 'Filo devorador', minWarlockLevel: 12, summary: 'Tu Filo sediento te permite realizar 3 ataques con tu arma de pacto al usar la acción de Atacar.' },
  { id: 'ojo_de_brujo', name: 'Ojo de brujo', minWarlockLevel: 15, summary: 'Obtienes visión verdadera hasta 9 m.' },
];

export const METAMAGIC_OPTIONS = [
  { id: 'conjuro_acelerado', name: 'Conjuro acelerado', summary: '2 pts: Cambia el tiempo de lanzamiento de 1 acción a 1 acción adicional.' },
  { id: 'conjuro_alargado', name: 'Conjuro alargado', summary: '1 pt: Duplica la duración de un conjuro (hasta 24 h) y da ventaja a salvaciones de concentración.' },
  { id: 'conjuro_buscador', name: 'Conjuro buscador', summary: '1 pt: Si fallas una tirada de ataque de conjuro, repites el d20.' },
  { id: 'conjuro_cuidadoso', name: 'Conjuro cuidadoso', summary: '1 pt: Hasta mod. CAR aliados superan automáticamente la salvación del conjuro y no sufren daño si el éxito reduce a la mitad.' },
  { id: 'conjuro_distante', name: 'Conjuro distante', summary: '1 pt: Duplica el alcance de un conjuro (o convierte Toque en 9 m).' },
  { id: 'conjuro_duplicado', name: 'Conjuro duplicado', summary: '1 pt: Aumenta en 1 nivel efectivo un conjuro que gana objetivos adicionales al lanzarlo en un nivel superior.' },
  { id: 'conjuro_intensificado', name: 'Conjuro intensificado', summary: '2 pts: Impone desventaja a las salvaciones de un objetivo contra el conjuro.' },
  { id: 'conjuro_potenciado', name: 'Conjuro potenciado', summary: '1 pt: Repites hasta mod. CAR dados de daño de un conjuro (puede combinarse con otra metamagia).' },
  { id: 'conjuro_sutil', name: 'Conjuro sutil', summary: '1 pt: Lanzas un conjuro sin componentes verbales, somáticos ni materiales sin coste/consumo.' },
  { id: 'conjuro_transmutado', name: 'Conjuro transmutado', summary: '1 pt: Cambia el tipo de daño elemental (ácido, frío, fuego, relámpago, veneno o trueno) por otro de esa lista.' },
];

export const BATTLE_MASTER_MANEUVERS = [
  { id: 'ataque_amenazador', name: 'Ataque amenazador', summary: 'Añades dado de superioridad al daño y el objetivo debe superar salvación de SAB o quedar asustado.' },
  { id: 'ataque_de_barrido', name: 'Ataque de barrido', summary: 'Golpeas a una segunda criatura a 1,5 m con daño igual al dado de superioridad.' },
  { id: 'ataque_de_derribo', name: 'Ataque de derribo', summary: 'Añades dado de superioridad al daño y objetivo Grande o menor hace salvación de FUE o cae derribado.' },
  { id: 'ataque_de_desarme', name: 'Ataque de desarme', summary: 'Añades dado de superioridad al daño y el objetivo hace salvación de FUE o suelta un objeto.' },
  { id: 'ataque_de_distraccion', name: 'Ataque de distracción', summary: 'Añades dado de superioridad al daño y el siguiente ataque aliado contra el objetivo tiene ventaja.' },
  { id: 'ataque_de_empuje', name: 'Ataque de empuje', summary: 'Añades dado de superioridad al daño y empujas al objetivo hasta 4,5 m si falla salvación de FUE.' },
  { id: 'ataque_de_finta', name: 'Ataque de finta', summary: 'Acción adicional para ganar ventaja y añadir dado de superioridad al daño del siguiente ataque.' },
  { id: 'ataque_de_maniobra', name: 'Ataque de maniobra', summary: 'Permites a un aliado moverse hasta la mitad de su velocidad sin provocar ataques de oportunidad.' },
  { id: 'ataque_de_precision', name: 'Ataque de precisión', summary: 'Sumas el dado de superioridad a una tirada de ataque.' },
  { id: 'ataque_de_provocacion', name: 'Ataque de provocación', summary: 'Objetivo hace salvación de SAB o tiene desventaja al atacar a objetivos distintos de ti.' },
  { id: 'contraataque', name: 'Contraataque', summary: 'Reacción cuando te fallan cuerpo a cuerpo para atacar y sumar el dado de superioridad al daño.' },
  { id: 'emboscada', name: 'Emboscada', summary: 'Sumas el dado de superioridad a una prueba de Sigilo o tirada de Iniciativa.' },
  { id: 'estocada', name: 'Estocada', summary: 'Aumentas el alcance de tu ataque cuerpo a cuerpo en 1,5 m y sumas el dado al daño.' },
  { id: 'golpe_del_comandante', name: 'Golpe del comandante', summary: 'Cedes un ataque para que un aliado ataque como reacción sumando tu dado de superioridad.' },
  { id: 'parada', name: 'Parada', summary: 'Reacción al recibir daño cuerpo a cuerpo para reducirlo en dado de superioridad + mod. DES.' },
  { id: 'reagrupar', name: 'Reagrupar', summary: 'Acción adicional para otorgar PG temporales iguales al dado de superioridad + mitad de nivel de guerrero a un aliado.' },
  { id: 'valoracion_tactica', name: 'Valoración táctica', summary: 'Sumas el dado de superioridad a pruebas de Historia, Investigación o Perspicacia.' },
];
