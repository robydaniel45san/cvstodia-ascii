import type { HeroRoleId } from './data/heroRoles';
import type { ShrineBuffKind, ZoneId } from './data/worldLore';

export type WeatherMode = 'rain' | 'blood_storm' | 'embers';

export type EquipSlotId =
  | 'weapon'
  | 'helm'
  | 'shoulders'
  | 'chest'
  | 'gloves'
  | 'legs'
  | 'boots'
  | 'look';

export interface ForgeMaterial {
  id: string;
  name: string;
  tag: string; // e.g. '##.', '@%.', 'BB:'
  bankIndex: number; // Row in glyph atlas
  colorHex: number;
  emissiveHex: number;
  accentCss: string;
  ramp: string; // 10 chars dark -> bright
  bonusLabel: string;
  damageMult: number;
  defenseMult: number;
  fervourRegen: number;
}

export interface PenitentRune {
  id: string;
  glyph: string;
  name: string;
  description: string;
  color: string;
  statKey: 'damage' | 'crit' | 'fervour' | 'parry' | 'speed' | 'vitality';
  value: number;
}

export interface PlayerBuild {
  selectedSlot: EquipSlotId;
  materialId: string;
  haloColor: string;
  cloakColor: string;
  socketedRunes: (string | null)[]; // 4 slots
}

export interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  scale: number;
  vy: number;
}

export interface TelegraphZone {
  id: number;
  x: number;
  z: number;
  radius: number;
  age: number;
  duration: number;
  color: string;
  kind: 'censer_bomb' | 'debla_pillar' | 'shockwave_ring' | 'sacred_sigil';
  triggered: boolean;
  damage: number;
  owner: 'boss' | 'player' | 'ally';
}

export interface ShockwaveRing {
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  age: number;
  maxAge: number;
  color: string;
  glyphs: string;
}

export interface AsciiParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  char: string;
  color: string;
  age: number;
  maxAge: number;
  size: number;
  gravity: number;
  glow: boolean;
}

export interface LightningArc {
  points: { x: number; y: number; z: number }[];
  age: number;
  maxAge: number;
  color: string;
}

export interface VerticalBeam {
  x: number;
  z: number;
  radius: number;
  age: number;
  maxAge: number;
  color: string;
  crossWidth: number;
}

export interface SlashArcEffect {
  x: number;
  z: number;
  angle: number;
  arcSpread: number;
  radius: number;
  age: number;
  maxAge: number;
  color: string;
  direction: number;
}

export interface CrossSlashEffect {
  x: number;
  y: number;
  z: number;
  size: number;
  age: number;
  maxAge: number;
  color: string;
}

export interface AfterimageGhost {
  x: number;
  z: number;
  facingLeft: boolean;
  age: number;
  maxAge: number;
  color: string;
  glyph: string;
}

export type StyleRankLetter = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export interface Projectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  damage: number;
  age: number;
  maxAge: number;
  owner: 'player' | 'ally' | 'boss';
  color: string;
  glyph: string;
  piercing: boolean;
  hitIds: Set<string>;
}

export interface NameplateInfo {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isPlayer: boolean;
  subtitle?: string;
}

export interface HudSnapshot {
  activeHeroId: HeroRoleId;
  activeHeroRoleLabel: string;
  activeHeroColor: string;
  playerName: string;
  playerX: number;
  playerZ: number;
  zoneId: ZoneId;
  hp: number;
  maxHp: number;
  fervour: number;
  maxFervour: number;
  level: number;
  tears: number;
  flasks: number;
  maxFlasks: number;
  mounted: boolean;
  partyEnabled: boolean;
  zoneName: string;
  weather: WeatherMode;
  crtEnabled: boolean;
  brightnessMode: 'normal' | 'bright' | 'torch';
  muted: boolean;
  dashCharges: number;
  maxDashCharges: number;
  parryActive: boolean;
  riposteWindow: number;
  nearAltar: boolean;
  nearNpcName: string | null;
  nearRelicName: string | null;
  canExecuteBoss: boolean;
  bossActive: boolean;
  bossId: 'seraph' | 'charred_lady' | 'ten_piedad' | 'escribar' | null;
  bossName: string;
  bossSubtitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  bossStagger: number;
  bossMaxStagger: number;
  bossDefeated: boolean;
  defeatedBossIds: ('seraph' | 'charred_lady' | 'ten_piedad' | 'escribar')[];
  collectedRelicIds: string[];
  totalRelics: number;
  upgrades: {
    meaCulpa: number;
    vitality: number;
    fervour: number;
    flasks: number;
  };
  campaignCompleted: boolean;
  escribarActive: boolean;
  escribarDefeated: boolean;
  hasSaveData: boolean;
  playerDead: boolean;
  // Story Mode Campaign State
  gameMode: 'story' | 'free';
  storyStep: string;
  storyChapterNum: number;
  storyChapterName: string;
  storyObjectiveText: string;
  storyHintText: string;
  storyTargetZone: ZoneId;
  gracePoints: number;
  tormentPoints: number;
  endingUnlocked: 'none' | 'grace' | 'torment';
  pendingChoiceModal: 'wax_choice' | 'censer_choice' | null;
  // Giant Diablo World Exploration: Fog-of-War, Chests, Shrines, Automap Overlay
  openedChestIds: string[];
  totalChests: number;
  usedShrineIds: string[];
  activeShrineBuff: { kind: ShrineBuffKind; label: string; remaining: number; color: string } | null;
  exploredPct: number;
  diabloAutomapOpen: boolean;
  // Blistering Combat Style, Blood Pact, Charge & Ultimate states
  styleRank: StyleRankLetter;
  styleTitle: string;
  styleMeter: number; // 0..100
  comboHits: number;
  chargeRatio: number; // 0..1 when holding LMB
  bloodPactTimer: number; // >0 when Filo Sangriento active
  ultimateCharge: number; // 0..100 (ready at 100!)
  minimapRows: string[];
  cooldowns: {
    dash: number;
    dashMax: number;
    lunge: number;
    lungeMax: number;
    parry: number;
    parryMax: number;
    saeta: number;
    saetaMax: number;
    debla: number;
    deblaMax: number;
    sigil: number;
    sigilMax: number;
    cantico: number;
    canticoMax: number;
    bloodPact: number;
    bloodPactMax: number;
  };
  party: {
    id: HeroRoleId;
    hotkey: string;
    name: string;
    role: string;
    color: string;
    hp: number;
    maxHp: number;
    alive: boolean;
    active: boolean;
  }[];
  combatLog: string[];
}
