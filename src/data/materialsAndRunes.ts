import { EquipSlotId, ForgeMaterial, PenitentRune, PlayerBuild } from '../types';

export const EQUIP_SLOTS: { id: EquipSlotId; label: string }[] = [
  { id: 'weapon', label: 'Mea Culpa' },
  { id: 'helm', label: 'Capirote' },
  { id: 'shoulders', label: 'Hombreras' },
  { id: 'chest', label: 'Coraza' },
  { id: 'gloves', label: 'Guantes' },
  { id: 'legs', label: 'Grebas' },
  { id: 'boots', label: 'Botas' },
  { id: 'look', label: 'Aspecto' },
];

// Material banks 0..4 are world banks (default, grass, stone, boss, emissive/water)
// Banks 5..16 are the 12 forgeable armor materials!
export const WORLD_BANK = {
  DEFAULT: 0,
  GRASS: 1,
  STONE: 2,
  BOSS_FLESH: 3,
  EMISSIVE: 4,
  WATER: 5,
  CYPRESS: 6,
} as const;

export const FORGE_MATERIALS: ForgeMaterial[] = [
  {
    id: 'as_forged',
    name: 'forjado',
    tag: '.:#',
    bankIndex: 7,
    colorHex: 0xb7b2aa,
    emissiveHex: 0x160b0a,
    accentCss: '#c9c2b8',
    ramp: ' .:-=+*#%@',
    bonusLabel: 'Equilibrio Penitente',
    damageMult: 1.0,
    defenseMult: 1.0,
    fervourRegen: 1.0,
  },
  {
    id: 'iron',
    name: 'Hierro',
    tag: '##.',
    bankIndex: 8,
    colorHex: 0x8e969e,
    emissiveHex: 0x0c0e12,
    accentCss: '#9aa4ae',
    ramp: ' .,:;=##H@',
    bonusLabel: '+12% Defensa',
    damageMult: 1.0,
    defenseMult: 1.12,
    fervourRegen: 1.0,
  },
  {
    id: 'steel',
    name: 'Acero',
    tag: '@%.',
    bankIndex: 9,
    colorHex: 0xcbd5e1,
    emissiveHex: 0x111824,
    accentCss: '#dbe4f0',
    ramp: ' .:;+*%%@@',
    bonusLabel: '+8% Daño · +6% Def',
    damageMult: 1.08,
    defenseMult: 1.06,
    fervourRegen: 1.0,
  },
  {
    id: 'bronze',
    name: 'Bronce',
    tag: '&&.',
    bankIndex: 10,
    colorHex: 0xc28b4e,
    emissiveHex: 0x221204,
    accentCss: '#d99e5b',
    ramp: ' .,:;&&88@',
    bonusLabel: '+15% Fervor',
    damageMult: 1.04,
    defenseMult: 1.04,
    fervourRegen: 1.15,
  },
  {
    id: 'silver',
    name: 'Plata',
    tag: '$$.',
    bankIndex: 11,
    colorHex: 0xe6edf5,
    emissiveHex: 0x1c2430,
    accentCss: '#f1f5f9',
    ramp: ' .:-=$$$S@',
    bonusLabel: '+14% Fervor · Luz',
    damageMult: 1.06,
    defenseMult: 1.05,
    fervourRegen: 1.14,
  },
  {
    id: 'gold',
    name: 'Custodia',
    tag: '@@.',
    bankIndex: 12,
    colorHex: 0xe6b84c,
    emissiveHex: 0x382205,
    accentCss: '#f4c95d',
    ramp: ' .:-*@@@@W',
    bonusLabel: '+12% Daño · +20% Fervor',
    damageMult: 1.12,
    defenseMult: 1.02,
    fervourRegen: 1.2,
  },
  {
    id: 'moonsteel',
    name: 'Luna',
    tag: 'O*.',
    bankIndex: 13,
    colorHex: 0x89b8d4,
    emissiveHex: 0x0d2133,
    accentCss: '#9cd2f0',
    ramp: ' .,:o*OO0@',
    bonusLabel: '+25% Fervor',
    damageMult: 1.05,
    defenseMult: 1.05,
    fervourRegen: 1.25,
  },
  {
    id: 'nightglass',
    name: 'Vigilia',
    tag: 'N/',
    bankIndex: 14,
    colorHex: 0x7a6ca8,
    emissiveHex: 0x1a0f2e,
    accentCss: '#a493db',
    ramp: ' ./\\|xNNM#',
    bonusLabel: '+18% Daño Crítico',
    damageMult: 1.16,
    defenseMult: 0.94,
    fervourRegen: 1.12,
  },
  {
    id: 'bloodiron',
    name: 'Sangre',
    tag: 'BB:',
    bankIndex: 15,
    colorHex: 0xc23535,
    emissiveHex: 0x380606,
    accentCss: '#e04848',
    ramp: ' .,:;bBBB@',
    bonusLabel: '+20% Daño Mea Culpa',
    damageMult: 1.2,
    defenseMult: 0.96,
    fervourRegen: 1.08,
  },
  {
    id: 'ossite',
    name: 'Hueso',
    tag: '--.',
    bankIndex: 16,
    colorHex: 0xd8cdb8,
    emissiveHex: 0x1a160f,
    accentCss: '#e6dcc8',
    ramp: ' .:--==II#',
    bonusLabel: '+18% Defensa',
    damageMult: 1.02,
    defenseMult: 1.18,
    fervourRegen: 1.05,
  },
  {
    id: 'emberstone',
    name: 'Brasa',
    tag: '++.',
    bankIndex: 17,
    colorHex: 0xe86c2c,
    emissiveHex: 0x451203,
    accentCss: '#ff8547',
    ramp: ' .,:++++#@',
    bonusLabel: '+16% Daño · Fuego',
    damageMult: 1.16,
    defenseMult: 1.0,
    fervourRegen: 1.16,
  },
  {
    id: 'seraphscale',
    name: 'Serafín',
    tag: 'V^.',
    bankIndex: 18,
    colorHex: 0xd44b42,
    emissiveHex: 0x401208,
    accentCss: '#f5765c',
    ramp: ' .,:^vVVW@',
    bonusLabel: '+22% Daño · +12% Def',
    damageMult: 1.22,
    defenseMult: 1.12,
    fervourRegen: 1.15,
  },
  {
    id: 'miracle_ascendant',
    name: 'Milagro',
    tag: '†§.',
    bankIndex: 19,
    colorHex: 0xfff0c2,
    emissiveHex: 0x5c3a0e,
    accentCss: '#fff3b8',
    ramp: ' .:*+†§#@W',
    bonusLabel: 'Reliquia Suprema · +30% Daño · +20% Def',
    damageMult: 1.3,
    defenseMult: 1.2,
    fervourRegen: 1.3,
  },
];

export const PENITENT_RUNES: PenitentRune[] = [
  {
    id: 'cross_thorns',
    glyph: '†',
    name: 'Cruz de Espinas',
    description: '+15% daño de Mea Culpa',
    color: '#e85d5d',
    statKey: 'damage',
    value: 0.15,
  },
  {
    id: 'sanctus',
    glyph: '§',
    name: 'Sello del Milagro',
    description: '+25% regeneración de Fervor',
    color: '#f5c96b',
    statKey: 'fervour',
    value: 0.25,
  },
  {
    id: 'star_amber',
    glyph: '*',
    name: 'Estrella de Ámbar',
    description: '+12% probabilidad de golpe crítico',
    color: '#ffb454',
    statKey: 'crit',
    value: 0.12,
  },
  {
    id: 'plus_grace',
    glyph: '+',
    name: 'Cuenta de Gracia',
    description: '+220 Vitalidad máxima',
    color: '#e2d8c3',
    statKey: 'vitality',
    value: 220,
  },
  {
    id: 'crown_peak',
    glyph: '^',
    name: 'Púa del Capirote',
    description: '+0.12s ventana de Parry perfecto',
    color: '#9fd4f2',
    statKey: 'parry',
    value: 0.12,
  },
  {
    id: 'bolt_zeal',
    glyph: 'z',
    name: 'Rayo de Vigilia',
    description: '+12% velocidad de paso y esquive',
    color: '#ff964f',
    statKey: 'speed',
    value: 0.12,
  },
  {
    id: 'wave_ash',
    glyph: '~',
    name: 'Onda de Ceniza',
    description: '+18% regeneración de Fervor',
    color: '#8cc9b6',
    statKey: 'fervour',
    value: 0.18,
  },
  {
    id: 'arrow_penance',
    glyph: '>',
    name: 'Saeta de Penitencia',
    description: '+10% daño y +8% velocidad',
    color: '#d4b2ff',
    statKey: 'damage',
    value: 0.1,
  },
  {
    id: 'slash_guilt',
    glyph: '/',
    name: 'Filo de Culpa',
    description: '+10% crítico de espada',
    color: '#f08675',
    statKey: 'crit',
    value: 0.1,
  },
  {
    id: 'martyr_x',
    glyph: 'x',
    name: 'Estigma Cruzado',
    description: '+18% daño con Plegarias',
    color: '#ff6e6e',
    statKey: 'damage',
    value: 0.18,
  },
  {
    id: 'chalice_v',
    glyph: 'v',
    name: 'Cáliz de Bilis',
    description: '+180 Vitalidad máxima',
    color: '#c94c4c',
    statKey: 'vitality',
    value: 180,
  },
  {
    id: 'tear_dot',
    glyph: '.',
    name: 'Lágrima Silente',
    description: '+0.08s ventana de Parry',
    color: '#cfd8e3',
    statKey: 'parry',
    value: 0.08,
  },
];

export const DEFAULT_BUILD: PlayerBuild = {
  selectedSlot: 'look',
  materialId: 'as_forged',
  haloColor: '#ff9d3b',
  cloakColor: '#8c1d24',
  socketedRunes: ['cross_thorns', 'sanctus', null, null],
};

export function getMaterialById(id: string): ForgeMaterial {
  return FORGE_MATERIALS.find((m) => m.id === id) ?? FORGE_MATERIALS[0];
}

export function getRuneById(id: string | null): PenitentRune | null {
  if (!id) return null;
  return PENITENT_RUNES.find((r) => r.id === id) ?? null;
}

export function computeBuildStats(build: PlayerBuild) {
  const mat = getMaterialById(build.materialId);
  let damageMult = mat.damageMult;
  let defenseMult = mat.defenseMult;
  let fervourRegen = mat.fervourRegen;
  let critChance = 0.14;
  let parryBonus = 0;
  let speedMult = 1.0;
  let bonusHp = 0;

  for (const rId of build.socketedRunes) {
    const rune = getRuneById(rId);
    if (!rune) continue;
    switch (rune.statKey) {
      case 'damage':
        damageMult += rune.value;
        break;
      case 'crit':
        critChance += rune.value;
        break;
      case 'fervour':
        fervourRegen += rune.value;
        break;
      case 'parry':
        parryBonus += rune.value;
        break;
      case 'speed':
        speedMult += rune.value;
        break;
      case 'vitality':
        bonusHp += rune.value;
        break;
    }
  }

  return {
    material: mat,
    damageMult,
    defenseMult,
    fervourRegen,
    critChance: Math.min(0.65, critChance),
    parryBonus,
    speedMult,
    bonusHp,
  };
}
