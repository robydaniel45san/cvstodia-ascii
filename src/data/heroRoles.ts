import type { HeroRoleId } from '../rendering/blasphemousSprites';

export type { HeroRoleId };

export interface HeroRoleDef {
  id: HeroRoleId;
  hotkey: string;
  name: string;
  roleLabel: string;
  roleTag: string;
  accentColor: string;
  hpMult: number;
  dmgMult: number;
  defMult: number;
  speedMult: number;
  critBonus: number;
  staggerMult: number;
  cadenceMult: number;
  asciiPortrait: string;
  dockLabels: {
    lmb: string;
    lunge: string;
    parry: string;
    saeta: string;
    debla: string;
    sigil: string;
    cantico: string;
    bloodPact: string;
    ult: string;
  };
}

export const HERO_ROLE_ORDER: HeroRoleId[] = ['penitent', 'crisanta', 'viridiana', 'redento'];

export const HERO_ROLES: Record<HeroRoleId, HeroRoleDef> = {
  penitent: {
    id: 'penitent',
    hotkey: '1',
    name: 'El Penitente',
    roleLabel: 'Penitente · DPS',
    roleTag: 'Equilibrado',
    accentColor: '#f5d06e',
    hpMult: 1.0,
    dmgMult: 1.0,
    defMult: 1.0,
    speedMult: 1.0,
    critBonus: 0,
    staggerMult: 1.0,
    cadenceMult: 1.0,
    asciiPortrait: '  ^\n (o)\n /#\\\n| § |\n /|\\\n / \\',
    dockLabels: {
      lmb: 'Combo 4x',
      lunge: 'Estocada',
      parry: 'Parry',
      saeta: 'Saeta',
      debla: 'Debla',
      sigil: 'Sigilo',
      cantico: 'Cántico',
      bloodPact: 'Sangre',
      ult: 'Juicio',
    },
  },
  crisanta: {
    id: 'crisanta',
    hotkey: '2',
    name: 'Crisanta',
    roleLabel: 'Vanguardia · Veloz',
    roleTag: 'Asesina',
    accentColor: '#ff6b78',
    hpMult: 0.92,
    dmgMult: 1.15,
    defMult: 0.96,
    speedMult: 1.22,
    critBonus: 0.18,
    staggerMult: 1.05,
    cadenceMult: 0.76,
    asciiPortrait: '  ^\n =|=\n~/#\\~\n| † |\n /|\\\n / \\',
    dockLabels: {
      lmb: 'Filo Veloz',
      lunge: 'Corte Fant.',
      parry: 'Parry+',
      saeta: '3 Lanzas',
      debla: 'Tormenta',
      sigil: 'Velo Agon.',
      cantico: 'Cruz Esc.',
      bloodPact: 'Frenesí',
      ult: 'Excomunión',
    },
  },
  viridiana: {
    id: 'viridiana',
    hotkey: '3',
    name: 'Viridiana',
    roleLabel: 'Oráculo · SANADORA',
    roleTag: 'Sanadora',
    accentColor: '#7ef2c2',
    hpMult: 0.94,
    dmgMult: 0.88,
    defMult: 1.08,
    speedMult: 1.08,
    critBonus: 0.08,
    staggerMult: 0.95,
    cadenceMult: 0.92,
    asciiPortrait: ' /~\\\n( o )*\n /§\\|\n| + |\n / \\\n ~~~',
    dockLabels: {
      lmb: 'Incienso',
      lunge: 'Paso Luz',
      parry: 'Escudo',
      saeta: 'Bálsamo',
      debla: 'Gran Cura',
      sigil: 'Santuario',
      cantico: 'Nova Luz',
      bloodPact: 'Plegaria',
      ult: 'Resurrecc.',
    },
  },
  redento: {
    id: 'redento',
    hotkey: '4',
    name: 'Redento',
    roleLabel: 'Peregrino · TANQUE',
    roleTag: 'Tanque',
    accentColor: '#ffb85c',
    hpMult: 1.48,
    dmgMult: 1.08,
    defMult: 1.45,
    speedMult: 0.96,
    critBonus: 0.05,
    staggerMult: 1.55,
    cadenceMult: 1.08,
    asciiPortrait: ' _^_\n(o_o)\n(†)#|\n|###|\n /|\\\n / \\',
    dockLabels: {
      lmb: 'Martillo',
      lunge: 'Carga',
      parry: 'Muro',
      saeta: 'Cadena',
      debla: 'Rueda',
      sigil: 'Voto Pied.',
      cantico: 'Seísmo',
      bloodPact: 'Martirio',
      ult: 'Coloso',
    },
  },
};
