export type ZoneId =
  | 'cypress_road'
  | 'crossroads'
  | 'atrio'
  | 'ossuary'
  | 'thorn_garden'
  | 'ash_crypt'
  | 'martyr_cloister';

export type BossId = 'seraph' | 'charred_lady' | 'ten_piedad' | 'escribar';

export type ShrineBuffKind = 'fury' | 'fervour' | 'blood' | 'fortune';

export const WORLD_BOUNDS = {
  minX: -160,
  maxX: 160,
  minZ: -130,
  maxZ: 140,
  width: 320,
  height: 270,
};

export interface LoreRelicDef {
  id: string;
  name: string;
  zone: ZoneId;
  x: number;
  z: number;
  glyph: string;
  color: string;
  bonusText: string;
  bonusType: 'damage' | 'hp' | 'fervour' | 'crit' | 'tears' | 'speed';
  bonusValue: number;
  inscription: string;
}

export interface DiabloChestDef {
  id: string;
  name: string;
  zone: ZoneId;
  x: number;
  z: number;
  tears: number;
  tier: 'reliquary' | 'gilded' | 'cursed';
}

export interface DiabloShrineDef {
  id: string;
  name: string;
  zone: ZoneId;
  x: number;
  z: number;
  kind: ShrineBuffKind;
  color: string;
  desc: string;
  duration: number;
}

export interface NpcDef {
  id: 'deogracias' | 'tirso';
  name: string;
  title: string;
  zone: ZoneId;
  x: number;
  z: number;
  role: 'deogracias' | 'tirso';
}

export interface AltarUpgradeLevels {
  meaCulpa: number; // 0..5
  vitality: number; // 0..5
  fervour: number; // 0..5
  flasks: number; // 0..3
}

export interface ZoneWaypoint {
  id: ZoneId;
  name: string;
  subtitle: string;
  spawnX: number;
  spawnZ: number;
  bossId?: BossId;
  bossLabel?: string;
}

export const ALTAR_LOCATIONS: { zone: ZoneId; x: number; z: number; label: string }[] = [
  { zone: 'cypress_road', x: -8.0, z: 108.0, label: 'Reclinatorio Sur' },
  { zone: 'crossroads', x: -10.0, z: 16.0, label: 'Reclinatorio de Albero' },
  { zone: 'ossuary', x: -72.0, z: 16.0, label: 'Reclinatorio del Osario' },
  { zone: 'thorn_garden', x: 72.0, z: -14.0, label: 'Reclinatorio de Espinas' },
  { zone: 'atrio', x: -14.0, z: -56.0, label: 'Reclinatorio del Atrio' },
  { zone: 'ash_crypt', x: -96.0, z: 98.0, label: 'Reclinatorio de la Cripta' },
  { zone: 'martyr_cloister', x: 96.0, z: 98.0, label: 'Reclinatorio del Claustro' },
];

export const ZONE_WAYPOINTS: ZoneWaypoint[] = [
  {
    id: 'atrio',
    name: 'Atrio del Milagro',
    subtitle: 'Calzada Real y Catedral · Llaga Norte',
    spawnX: 0,
    spawnZ: -52,
    bossId: 'seraph',
    bossLabel: 'Serafín del Milagro',
  },
  {
    id: 'ossuary',
    name: 'Osario de la Faz Denegrida',
    subtitle: 'Catacumbas de Cera · Llaga Oeste',
    spawnX: -70,
    spawnZ: 6,
    bossId: 'charred_lady',
    bossLabel: 'Nuestra Señora de la Faz Denegrida',
  },
  {
    id: 'thorn_garden',
    name: 'Jardín de las Espinas Pétreas',
    subtitle: 'Coliseo de Raíces · Llaga Este',
    spawnX: 68,
    spawnZ: 6,
    bossId: 'ten_piedad',
    bossLabel: 'Ten Piedad de las Espinas',
  },
  {
    id: 'crossroads',
    name: 'Encrucijada de Albero',
    subtitle: 'Plaza Central y Puente del Calvario',
    spawnX: 0,
    spawnZ: 14,
  },
  {
    id: 'cypress_road',
    name: 'Camino de los Cipreses',
    subtitle: 'Senda del Peregrino · Deogracias',
    spawnX: 0,
    spawnZ: 114,
  },
  {
    id: 'ash_crypt',
    name: 'Cripta de las Cenizas',
    subtitle: 'Mazmorra Suroeste · Campeones y Cofres',
    spawnX: -96,
    spawnZ: 86,
  },
  {
    id: 'martyr_cloister',
    name: 'Claustro de los Mártires',
    subtitle: 'Abadía Sureste · Inquisidores y Cofres',
    spawnX: 96,
    spawnZ: 86,
  },
];

export const LORE_RELICS: LoreRelicDef[] = [
  {
    id: 'relic_thorn_vow',
    name: 'Espina del Primer Voto',
    zone: 'cypress_road',
    x: 31.0,
    z: 96.0,
    glyph: '†',
    color: '#e85d5d',
    bonusText: '+8% Daño de Mea Culpa',
    bonusType: 'damage',
    bonusValue: 0.08,
    inscription:
      '«Cuando el Milagro lloró ceniza sobre los cipreses, la Hermandad del Lamento Mudo juró no pronunciar palabra hasta que el último incensario dejase de arder.»',
  },
  {
    id: 'relic_ash_tear',
    name: 'Lágrima Petrificada de Albero',
    zone: 'cypress_road',
    x: -33.0,
    z: 82.0,
    glyph: '§',
    color: '#f2c96b',
    bonusText: '+160 Vitalidad Máxima',
    bonusType: 'hp',
    bonusValue: 160,
    inscription:
      '«Bajo el Puente del Calvario corre agua gris de velas derretidas. Quien bebe sin arrepentimiento convierte su sangre en piedra.»',
  },
  {
    id: 'relic_charred_veil',
    name: 'Velo de Cera Ardiente',
    zone: 'ossuary',
    x: -82.0,
    z: -24.0,
    glyph: '¤',
    color: '#ffb454',
    bonusText: '+20% Regeneración de Fervor',
    bonusType: 'fervour',
    bonusValue: 0.2,
    inscription:
      '«Áurea era su faz, demasiado hermosa para la culpa. Ella misma vertió aceite hirviendo sobre sus mejillas para ser digna del convento; el Milagro coronó su cicatriz en fuego perpetuo.»',
  },
  {
    id: 'relic_bone_rosary',
    name: 'Cuenta del Osario Silente',
    zone: 'ossuary',
    x: -145.0,
    z: -24.0,
    glyph: '*',
    color: '#e6dcc8',
    bonusText: '+8% Probabilidad Crítica',
    bonusType: 'crit',
    bonusValue: 0.08,
    inscription:
      '«Cien monjas sostienen las velas del Osario incluso después de la muerte. Sus manos de oro siguen rezando en el aire cada vez que un penitente cruza el umbral.»',
  },
  {
    id: 'relic_root_crown',
    name: 'Corona de Raíz Sangrante',
    zone: 'thorn_garden',
    x: 86.0,
    z: 26.0,
    glyph: '‡',
    color: '#c94c4c',
    bonusText: '+12% Velocidad de Paso',
    bonusType: 'speed',
    bonusValue: 0.12,
    inscription:
      '«El coloso de piedra dormía arrodillado pidiendo clemencia. Las zarzas brotaron de sus costillas hasta alzarlo de nuevo, condenado a golpear la tierra por toda la eternidad.»',
  },
  {
    id: 'relic_seraph_feather',
    name: 'Pluma de Hueso del Atrio',
    zone: 'atrio',
    x: 28.0,
    z: -108.0,
    glyph: '^',
    color: '#f4e6d2',
    bonusText: '+10% Daño · +15% Lágrimas',
    bonusType: 'damage',
    bonusValue: 0.1,
    inscription:
      '«Del campanario derruido descendió un serafín con forma de sierpe alada. En su pecho no late un corazón, sino el incensario mayor de toda Cvstodia.»',
  },
  {
    id: 'relic_crypt_chalice',
    name: 'Cáliz de las Cenizas Olvidadas',
    zone: 'ash_crypt',
    x: -138.0,
    z: 112.0,
    glyph: 'U',
    color: '#b894ff',
    bonusText: '+220 Vitalidad · +15% Fervor',
    bonusType: 'hp',
    bonusValue: 220,
    inscription:
      '«En la cripta más honda al suroeste de Albero se apilan los yelmos de mil penitentes que buscaron el trono antes que tú.»',
  },
  {
    id: 'relic_cloister_blade',
    name: 'Filo Partido del Claustro',
    zone: 'martyr_cloister',
    x: 136.0,
    z: 112.0,
    glyph: '†',
    color: '#ff7062',
    bonusText: '+12% Daño · +6% Crítico',
    bonusType: 'damage',
    bonusValue: 0.12,
    inscription:
      '«Los inquisidores del Claustro de los Mártires rompían sus propias espadas sobre el altar para forjar púas con las que azotar a los herejes.»',
  },
];

export const DIABLO_CHESTS: DiabloChestDef[] = [
  { id: 'chest_cypress_grave', name: 'Arcón del Cementerio', zone: 'cypress_road', x: -30, z: 72, tears: 850, tier: 'reliquary' },
  { id: 'chest_cypress_chapel', name: 'Relicario de la Ermita', zone: 'cypress_road', x: 34, z: 104, tears: 900, tier: 'reliquary' },
  { id: 'chest_ossuary_vault', name: 'Cofre Dorado de Cera', zone: 'ossuary', x: -92, z: -28, tears: 1250, tier: 'gilded' },
  { id: 'chest_thorn_glade', name: 'Cofre de las Zarzas', zone: 'thorn_garden', x: 96, z: 24, tears: 1250, tier: 'gilded' },
  { id: 'chest_atrio_nave', name: 'Arca del Campanario', zone: 'atrio', x: 26, z: -42, tears: 1450, tier: 'gilded' },
  { id: 'chest_crypt_north', name: 'Cofre Maldito del Osario Sur', zone: 'ash_crypt', x: -134, z: 68, tears: 1650, tier: 'cursed' },
  { id: 'chest_crypt_deep', name: 'Tesoro del Guardián de Ceniza', zone: 'ash_crypt', x: -116, z: 122, tears: 1900, tier: 'cursed' },
  { id: 'chest_cloister_deep', name: 'Tesoro del Inquisidor Mayor', zone: 'martyr_cloister', x: 122, z: 118, tears: 1900, tier: 'cursed' },
];

export const DIABLO_SHRINES: DiabloShrineDef[] = [
  {
    id: 'shrine_fortune_hub',
    name: 'Altar de la Fortuna',
    zone: 'crossroads',
    x: 20,
    z: 20,
    kind: 'fortune',
    color: '#ffe078',
    desc: '+100% Lágrimas y carga rápida de Juicio (40s)',
    duration: 40,
  },
  {
    id: 'shrine_fervour_ossuary',
    name: 'Altar de Fervor Inextinguible',
    zone: 'ossuary',
    x: -74,
    z: -24,
    kind: 'fervour',
    color: '#78c5ff',
    desc: '+250% Regeneración de Fervor y plegarias veloces (35s)',
    duration: 35,
  },
  {
    id: 'shrine_blood_thorn',
    name: 'Altar de Sangre Frenética',
    zone: 'thorn_garden',
    x: 80,
    z: 18,
    kind: 'blood',
    color: '#ff4d5a',
    desc: '+35% Crítico y robo de vida por golpe (35s)',
    duration: 35,
  },
  {
    id: 'shrine_fury_crypt',
    name: 'Altar de la Furia Penitente',
    zone: 'ash_crypt',
    x: -118,
    z: 78,
    kind: 'fury',
    color: '#ff853b',
    desc: '+45% Daño y +25% Velocidad de combate (35s)',
    duration: 35,
  },
  {
    id: 'shrine_fury_cloister',
    name: 'Altar de la Inquisición',
    zone: 'martyr_cloister',
    x: 112,
    z: 74,
    kind: 'fury',
    color: '#ff7043',
    desc: '+45% Daño y +25% Velocidad de combate (35s)',
    duration: 35,
  },
];

export const WORLD_NPCS: NpcDef[] = [
  {
    id: 'deogracias',
    name: 'Deogracias',
    title: 'Testigo de los Milagros',
    zone: 'cypress_road',
    x: -14.5,
    z: 106.0,
    role: 'deogracias',
  },
  {
    id: 'tirso',
    name: 'Tirso',
    title: 'Sanador de la Orden de los Besadores de Llagas',
    zone: 'thorn_garden',
    x: 62.0,
    z: 10.0,
    role: 'tirso',
  },
];

export function getNpcDialogue(
  npcId: 'deogracias' | 'tirso',
  defeatedBosses: Set<BossId>,
  relicCount: number,
  tirsoGiftClaimed: boolean
): { speaker: string; title: string; lines: string[]; grantFlask?: boolean } {
  const coreCount = (['seraph', 'charred_lady', 'ten_piedad'] as BossId[]).filter((id) =>
    defeatedBosses.has(id)
  ).length;

  if (npcId === 'deogracias') {
    if (coreCount === 0) {
      return {
        speaker: 'Deogracias',
        title: 'Testigo de los Milagros',
        lines: [
          '«Doloroso y retorcido es el camino del Milagro, Penitente. Siete vastas comarcas se extienden desde este camino hasta la catedral en ruinas.»',
          '«Purga primero a los Flagelantes de la calzada sur. Luego cruza el Puente del Calvario hacia la Encrucijada de Albero: al Oeste arde el Osario, al Este ruge Ten Piedad, al Norte espera el Serafín, y al Suroeste y Sureste yacen la Cripta y el Claustro repletos de cofres y campeones.»',
          '«Monta tu Corcel [M] para galopar por el mapa gigante, pulsa [U] para el Automapa Diablo traslúcido o [TAB] para la Cartografía completa y Viaje Rápido.»',
        ],
      };
    }
    if (coreCount < 3) {
      const remaining: string[] = [];
      if (!defeatedBosses.has('charred_lady')) remaining.push('Nuestra Señora de la Faz Denegrida (Oeste)');
      if (!defeatedBosses.has('ten_piedad')) remaining.push('Ten Piedad de las Espinas (Este)');
      if (!defeatedBosses.has('seraph')) remaining.push('el Serafín del Milagro (Norte)');
      return {
        speaker: 'Deogracias',
        title: 'Testigo de los Milagros',
        lines: [
          `«Has sellado ${coreCount} de las 3 Llagas del Milagro y reunido ${relicCount} de ${LORE_RELICS.length} reliquias. Tu paso resuena por toda Cvstodia.»`,
          `«Aún claman penitencia: ${remaining.join(' y ')}. Que tu Mea Culpa no vacile en la tormenta.»`,
        ],
      };
    }
    return {
      speaker: 'Deogracias',
      title: 'Testigo de los Milagros',
      lines: [
        '«¡Silencio al fin! Las tres llagas han sido cerradas por tu acero y tu devoción. Incluso el incensario del Serafín yace apagado en el polvo.»',
        '«Tu nombre quedará grabado en caracteres eternos sobre los muros de Cvstodia. Arrodíllate en cualquier Reclinatorio para revocar a los guardianes o explorar las mazmorras del Sur.»',
      ],
    };
  }

  // Tirso in Jardín de las Espinas Pétreas
  if (!tirsoGiftClaimed) {
    return {
      speaker: 'Tirso',
      title: 'Sanador de los Besadores de Llagas',
      lines: [
        '«¡Un hermano de la Hermandad ha cruzado la Encrucijada hasta el Jardín de las Espinas! Las raíces vivas cercan el coliseo oriental donde ruge Ten Piedad.»',
        '«Toma este Matraz Biliar consagrado de nuestra orden. Si buscas más poder antes del duelo, explora el Bosque de Zarzas al sur o el Claustro de los Mártires para hallar cofres y altares de sangre.»',
      ],
      grantFlask: true,
    };
  }
  if (defeatedBosses.has('ten_piedad')) {
    return {
      speaker: 'Tirso',
      title: 'Sanador de los Besadores de Llagas',
      lines: [
        '«Las zarzas han dejado de crecer gracias a tu valor. Por primera vez en años escuchamos la lluvia caer sin los lamentos del coloso.»',
        '«Que el bálsamo de Albero te acompañe hacia la Calzada Real y el Atrio del Milagro al Norte.»',
      ],
    };
  }
  return {
    speaker: 'Tirso',
    title: 'Sanador de los Besadores de Llagas',
    lines: [
      '«Ten Piedad golpea la tierra desatando ondas de espinas al fondo del Coliseo Este. Alza tu Mea Culpa con [RMB] justo al impacto para quebrantarlo.»',
      '«También encontrarás la Corona de Raíz Sangrante y un Altar de Sangre hacia el sur del jardín.»',
    ],
  };
}

export function getUpgradeCost(currentLevel: number, baseCost: number): number {
  return Math.round(baseCost * Math.pow(1.55, currentLevel));
}

export function getZoneForPosition(x: number, z: number): ZoneId {
  if (z >= 44) {
    if (x < -52) return 'ash_crypt';
    if (x > 52) return 'martyr_cloister';
    return 'cypress_road';
  }
  if (z <= -24 && Math.abs(x) <= 64) return 'atrio';
  if (x < -36) return 'ossuary';
  if (x > 36) return 'thorn_garden';
  return 'crossroads';
}

export function getZoneDisplayName(zone: ZoneId): string {
  switch (zone) {
    case 'cypress_road':
      return 'Camino de los Cipreses';
    case 'crossroads':
      return 'Encrucijada de Albero';
    case 'ossuary':
      return 'Osario de la Faz Denegrida';
    case 'thorn_garden':
      return 'Jardín de las Espinas';
    case 'atrio':
      return 'Atrio del Milagro';
    case 'ash_crypt':
      return 'Cripta de las Cenizas';
    case 'martyr_cloister':
      return 'Claustro de los Mártires';
  }
}
