import * as THREE from 'three';
import {
  AfterimageGhost,
  AsciiParticle,
  CrossSlashEffect,
  FloatingText,
  HudSnapshot,
  LightningArc,
  NameplateInfo,
  PlayerBuild,
  Projectile,
  ShockwaveRing,
  SlashArcEffect,
  StyleRankLetter,
  TelegraphZone,
  VerticalBeam,
  WeatherMode,
} from '../types';
import { computeBuildStats, DEFAULT_BUILD } from '../data/materialsAndRunes';
import { HERO_ROLE_ORDER, HERO_ROLES, HeroRoleId } from '../data/heroRoles';
import {
  ALTAR_LOCATIONS,
  AltarUpgradeLevels,
  BossId,
  DIABLO_CHESTS,
  DIABLO_SHRINES,
  DiabloChestDef,
  DiabloShrineDef,
  getNpcDialogue,
  getUpgradeCost,
  getZoneDisplayName,
  getZoneForPosition,
  LORE_RELICS,
  LoreRelicDef,
  NpcDef,
  ShrineBuffKind,
  WORLD_BOUNDS,
  WORLD_NPCS,
  ZONE_WAYPOINTS,
  ZoneId,
} from '../data/worldLore';
import {
  GameMode,
  getStoryObjective,
  STORY_CHOICES,
  STORY_CUTSCENES,
  StoryChoiceModalData,
  StoryCutscene,
  StoryStepId,
} from '../data/storyCampaign';
import { AsciiRenderPipeline } from '../rendering/asciiPipeline';
import {
  buildCvstodiaWorld,
  createPenitentRig,
  PenitentRig,
  WorldPropsResult,
} from '../rendering/models3d';
import { AsciiOverlayRenderer } from '../rendering/overlay2d';
import { GothicSoundEngine } from '../audio/soundEngine';

interface AllyEntity {
  id: string;
  name: string;
  role: HeroRoleId;
  roleLabel: string;
  x: number;
  z: number;
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  reviveTimer: number;
  attackCd: number;
  specialCd: number;
  coneChannelTimer: number;
  swingAnim: number;
}

interface EnemyEntity {
  id: string;
  kind: 'flagellant' | 'thorn_knight' | 'wax_acolyte';
  name: string;
  zone: ZoneId;
  isElite: boolean;
  x: number;
  z: number;
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  attackCd: number;
  swingAnim: number;
  flash: number;
  homeX: number;
  homeZ: number;
  tearsReward: number;
  kbVx: number;
  kbVz: number;
  hitStun: number;
}

interface BossEntity {
  id: BossId;
  name: string;
  subtitle: string;
  zone: ZoneId;
  arenaCenterX: number;
  arenaCenterZ: number;
  arenaRadius: number;
  x: number;
  z: number;
  spawnX: number;
  spawnZ: number;
  angle: number;
  hp: number;
  maxHp: number;
  stagger: number;
  maxStagger: number;
  phase: number;
  state: 'idle' | 'chase' | 'windup' | 'lunge' | 'cast_bombs' | 'breath' | 'staggered' | 'dead';
  stateTimer: number;
  attackCd: number;
  lungeDirX: number;
  lungeDirZ: number;
  flash: number;
  defeated: boolean;
  phase2Triggered: boolean;
  phase3Triggered: boolean;
  tearsReward: number;
  light: THREE.PointLight;
}

const SAVE_KEY = 'cvstodia_ascii_save_v1';

interface SavedProgress {
  level: number;
  tears: number;
  defeatedBossIds: BossId[];
  collectedRelicIds: string[];
  openedChestIds?: string[];
  usedShrineIds?: string[];
  exploredHex?: string;
  upgrades: AltarUpgradeLevels;
  tirsoGiftClaimed: boolean;
  escribarDefeated: boolean;
  build: PlayerBuild;
  gameMode?: GameMode;
  storyStep?: StoryStepId;
  cypressPurgedCount?: number;
  gracePoints?: number;
  tormentPoints?: number;
  waxChoice?: 'grace' | 'torment' | null;
  censerChoice?: 'grace' | 'torment' | null;
  endingUnlocked?: 'none' | 'grace' | 'torment';
}

const STYLE_TIERS: { min: number; letter: StyleRankLetter; title: string; dmgBonus: number; critBonus: number }[] = [
  { min: 0, letter: 'D', title: 'CULPA', dmgBonus: 0, critBonus: 0 },
  { min: 120, letter: 'C', title: 'PENITENCIA', dmgBonus: 0.05, critBonus: 0.03 },
  { min: 260, letter: 'B', title: 'FLAGELO', dmgBonus: 0.1, critBonus: 0.06 },
  { min: 420, letter: 'A', title: 'MARTIRIO', dmgBonus: 0.16, critBonus: 0.1 },
  { min: 600, letter: 'S', title: 'EXCOMULGADO', dmgBonus: 0.24, critBonus: 0.14 },
  { min: 780, letter: 'SS', title: 'MILAGRO SANGRIENTO', dmgBonus: 0.32, critBonus: 0.2 },
  { min: 920, letter: 'SSS', title: 'MEA CULPA SUPREMA †', dmgBonus: 0.42, critBonus: 0.28 },
];

export interface EngineCallbacks {
  onHudUpdate?: (snap: HudSnapshot) => void;
  onBanner?: (title: string, subtitle: string, tone: 'crimson' | 'gold' | 'bone') => void;
  onDialogue?: (
    payload: { speaker: string; title: string; lines: string[]; grantFlask?: boolean },
    onClose?: () => void
  ) => void;
  onRelicFound?: (relic: LoreRelicDef) => void;
  onAltarOpen?: () => void;
  onCutscene?: (scene: StoryCutscene, onDone?: () => void) => void;
  onStoryChoice?: (choice: StoryChoiceModalData) => void;
}

export class CvstodiaGameEngine {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly pipeline: AsciiRenderPipeline;
  public readonly overlay: AsciiOverlayRenderer;
  public readonly sound: GothicSoundEngine;

  public build: PlayerBuild = structuredClone(DEFAULT_BUILD);
  public gameStarted = false;
  public pausedForModal = false;
  public activeHeroId: HeroRoleId = 'penitent';

  private readonly world: WorldPropsResult;
  private readonly playerRig: PenitentRig;
  private readonly allies: AllyEntity[] = [];
  private readonly enemies: EnemyEntity[] = [];
  private readonly bosses: BossEntity[] = [];

  // Lighting (Moonlit Cathedral + Warm Diablo Player Torch + 6 Dynamic Pooled Torchlights!)
  private readonly dirLight: THREE.DirectionalLight;
  private readonly playerLight: THREE.PointLight;
  private readonly dynamicTorchLights: THREE.PointLight[] = [];
  private brightnessMode: 'normal' | 'bright' | 'torch' = 'bright';

  // Player state (Starts framing Atrio Cathedral Sanctum behind Title Screen!)
  private playerX = 0;
  private playerZ = -78.0;
  private playerVelX = 0;
  private playerVelZ = 0;
  private playerAngle = Math.PI;
  private playerFacingLeft = false;
  private playerMoving = false;
  private playerHp = 1620;
  private playerMaxHp = 1620;
  private playerFervour = 110;
  private playerMaxFervour = 134;
  private playerLevel = 13;
  private tears = 2728;
  private flasks = 3;
  private maxFlasks = 3;
  private mounted = false;
  private partyEnabled = true;
  private playerDead = false;
  private lastZone: ZoneId = 'atrio';

  // Story, Progression, Relics & Altar Upgrades
  public readonly defeatedBossIds = new Set<BossId>();
  public readonly collectedRelicIds = new Set<string>();
  public readonly openedChestIds = new Set<string>();
  public readonly usedShrineIds = new Set<string>();
  public upgrades: AltarUpgradeLevels = {
    meaCulpa: 0,
    vitality: 0,
    fervour: 0,
    flasks: 0,
  };
  private tirsoGiftClaimed = false;
  private campaignCompleted = false;
  private escribarSummoned = false;
  private escribarDefeated = false;
  public hasSaveData = false;

  // Giant Diablo World Fog-of-War & Shrine Buff State
  public readonly fogCols = 44;
  public readonly fogRows = 36;
  public readonly exploredGrid = new Uint8Array(44 * 36);
  public exploredPct = 0;
  public diabloAutomapOpen = false;
  private activeShrineBuff: { kind: ShrineBuffKind; label: string; remaining: number; color: string } | null = null;

  // Story Mode Campaign State (with race-free queued transitions!)
  public gameMode: GameMode = 'story';
  public storyStep: StoryStepId = 'ch1_talk_deogracias';
  private cypressPurgedCount = 0;
  private gracePoints = 0;
  private tormentPoints = 0;
  private waxChoice: 'grace' | 'torment' | null = null;
  private censerChoice: 'grace' | 'torment' | null = null;
  private endingUnlocked: 'none' | 'grace' | 'torment' = 'none';
  private pendingStoryEvent: { delay: number; run: () => void } | null = null;

  // Blistering Combat: Style Rank, Charged Heavy, Blood Pact, Just-Dodge Slow-Mo & Ultimate
  private styleScore = 0;
  private comboHits = 0;
  private comboDecayTimer = 0;
  private chargeHoldTime = 0;
  private isChargingLmb = false;
  private bloodPactTimer = 0;
  private bloodPactCd = 0;
  private ultimateCharge = 45; // Starts partially charged so players quickly feel it!
  private ultimateRainTimer = 0;
  private ultimatePulseAcc = 0;
  private slowMoTimer = 0;

  // Combat timers + Hades/Diablo Input Buffer + 2-Charge Dash + Instant Shift Estocada
  private comboStep = 0;
  private comboResetTimer = 0;
  private attackLockTimer = 0;
  private swingAnimTimer = 0;
  private dashTimer = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private dashCd = 0;
  private dashCharges = 2;
  private readonly maxDashCharges = 2;
  private dashRechargeTimer = 0;
  private lungeCd = 0;
  private bufferedAction: {
    kind: 'attack' | 'dash' | 'parry' | 'lunge' | 'saeta' | 'debla' | 'sigil' | 'cantico';
    timer: number;
  } | null = null;
  private parryTimer = 0;
  private parryCd = 0;
  private riposteWindow = 0;
  private invulnTimer = 0;
  private saetaCd = 0;
  private deblaCd = 0;
  private sigilCd = 0;
  private canticoCd = 0;
  private hoofSplashTimer = 0;

  // Weather & Camera
  private weather: WeatherMode = 'rain';
  private cameraZoom = 21.5;
  private targetCameraZoom = 21.5;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private screenFlash = 0;
  private screenFlashColor = '#ffffff';
  private elapsedTime = 0;
  private telegraphIdSeq = 1;

  // Input state
  private readonly keys = new Set<string>();
  private mouseNdc = new THREE.Vector2(0, 0);
  private mouseScreenX = 640;
  private mouseScreenY = 300;
  private mouseDownLeft = false;
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly aimWorldPos = new THREE.Vector3(0, 0, -8);

  // VFX pools
  private readonly telegraphs: TelegraphZone[] = [];
  private readonly shockwaves: ShockwaveRing[] = [];
  private readonly particles: AsciiParticle[] = [];
  private readonly lightningArcs: LightningArc[] = [];
  private readonly verticalBeams: VerticalBeam[] = [];
  private readonly slashArcs: SlashArcEffect[] = [];
  private readonly crossSlashes: CrossSlashEffect[] = [];
  private readonly afterimages: AfterimageGhost[] = [];
  private readonly projectiles: Projectile[] = [];
  private readonly floatingTexts: FloatingText[] = [];
  private readonly combatLog: string[] = [
    '† Tres Llagas sangran en Cvstodia: Norte, Oeste y Este.',
    'Pulsa [TAB] para abrir el Mapa ASCII o [L] para el Códice.',
  ];

  private callbacks: EngineCallbacks;
  private hudThrottle = 0;
  private rafId = 0;
  private lastTs = 0;

  constructor(
    asciiCanvas: HTMLCanvasElement,
    overlayCanvas: HTMLCanvasElement,
    callbacks: EngineCallbacks = {}
  ) {
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0e14);
    this.scene.fog = new THREE.FogExp2(0x0d1118, 0.0038);

    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 210);
    this.pipeline = new AsciiRenderPipeline(asciiCanvas, {
      cellW: 5,
      cellH: 8,
      bloomStrength: 0.72,
      bgTint: 0.24,
    });
    this.overlay = new AsciiOverlayRenderer(overlayCanvas);
    this.sound = new GothicSoundEngine();

    const hemi = new THREE.HemisphereLight(0xb2cde6, 0x344432, 1.55);
    this.scene.add(hemi);

    this.dirLight = new THREE.DirectionalLight(0xfff0d8, 1.75);
    this.dirLight.position.set(16, 36, 20);
    this.scene.add(this.dirLight);

    const rimDir = new THREE.DirectionalLight(0xe68462, 0.98);
    rimDir.position.set(-22, 16, -24);
    this.scene.add(rimDir);

    this.world = buildCvstodiaWorld();
    this.scene.add(this.world.group);

    this.playerRig = createPenitentRig({ role: 'player', includeHorse: true });
    this.playerRig.root.visible = false;
    this.scene.add(this.playerRig.root);

    // Wide smooth Diablo Player Torchlight (elevated at y=6.2 so it lights surroundings evenly without white hotspots!)
    this.playerLight = new THREE.PointLight(0xffe1b5, 22, 42, 1.3);
    this.playerLight.position.set(this.playerX, 6.2, this.playerZ);
    this.scene.add(this.playerLight);

    // 6 Pooled Dynamic Local Torchlights: automatically follow the 6 closest braziers/chests/shrines around the player!
    for (let i = 0; i < 6; i++) {
      const tl = new THREE.PointLight(0xffa64d, 0, 28, 1.35);
      tl.visible = false;
      this.scene.add(tl);
      this.dynamicTorchLights.push(tl);
    }

    this.spawnAllies();
    this.spawnBosses();
    this.spawnWorldEnemies();
    this.loadSavedProgress();

    this.applyPlayerBuild(this.build);
    this.bindInput();
    this.resize(window.innerWidth, window.innerHeight);
  }

  private encodeExploredHex(): string {
    let hex = '';
    for (let i = 0; i < this.exploredGrid.length; i += 4) {
      let nib = 0;
      for (let b = 0; b < 4; b++) {
        if (i + b < this.exploredGrid.length && this.exploredGrid[i + b] > 0) nib |= 1 << b;
      }
      hex += nib.toString(16);
    }
    return hex;
  }

  private decodeExploredHex(hex: string): void {
    this.exploredGrid.fill(0);
    for (let i = 0; i < hex.length; i++) {
      const nib = parseInt(hex[i], 16);
      if (Number.isNaN(nib)) continue;
      for (let b = 0; b < 4; b++) {
        const idx = i * 4 + b;
        if (idx < this.exploredGrid.length && (nib & (1 << b)) !== 0) {
          this.exploredGrid[idx] = 1;
        }
      }
    }
    this.recalcExploredPct();
  }

  private recalcExploredPct(): void {
    let count = 0;
    for (let i = 0; i < this.exploredGrid.length; i++) {
      if (this.exploredGrid[i] > 0) count++;
    }
    this.exploredPct = Math.min(100, Math.round((count / this.exploredGrid.length) * 100));
  }

  private revealFogAround(wx: number, wz: number, worldRadius = 28): void {
    const cx = ((wx - WORLD_BOUNDS.minX) / WORLD_BOUNDS.width) * this.fogCols;
    const cz = ((wz - WORLD_BOUNDS.minZ) / WORLD_BOUNDS.height) * this.fogRows;
    const rx = (worldRadius / WORLD_BOUNDS.width) * this.fogCols;
    const rz = (worldRadius / WORLD_BOUNDS.height) * this.fogRows;
    let changed = false;
    const cMin = Math.max(0, Math.floor(cx - rx));
    const cMax = Math.min(this.fogCols - 1, Math.ceil(cx + rx));
    const rMin = Math.max(0, Math.floor(cz - rz));
    const rMax = Math.min(this.fogRows - 1, Math.ceil(cz + rz));
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const dx = (c + 0.5 - cx) / Math.max(0.5, rx);
        const dz = (r + 0.5 - cz) / Math.max(0.5, rz);
        if (dx * dx + dz * dz <= 1.05) {
          const idx = r * this.fogCols + c;
          if (this.exploredGrid[idx] === 0) {
            this.exploredGrid[idx] = 1;
            changed = true;
          }
        }
      }
    }
    if (changed) this.recalcExploredPct();
  }

  public toggleDiabloAutomap(): void {
    if (!this.gameStarted) return;
    this.diabloAutomapOpen = !this.diabloAutomapOpen;
    this.addLog(this.diabloAutomapOpen ? 'Automapa Diablo activado ([U] para ocultar).' : 'Automapa Diablo oculto.');
    this.pushHud();
  }

  private saveProgress(): void {
    try {
      const data: SavedProgress = {
        level: this.playerLevel,
        tears: this.tears,
        defeatedBossIds: Array.from(this.defeatedBossIds),
        collectedRelicIds: Array.from(this.collectedRelicIds),
        openedChestIds: Array.from(this.openedChestIds),
        usedShrineIds: Array.from(this.usedShrineIds),
        exploredHex: this.encodeExploredHex(),
        upgrades: { ...this.upgrades },
        tirsoGiftClaimed: this.tirsoGiftClaimed,
        escribarDefeated: this.escribarDefeated,
        build: this.build,
        gameMode: this.gameMode,
        storyStep: this.storyStep,
        cypressPurgedCount: this.cypressPurgedCount,
        gracePoints: this.gracePoints,
        tormentPoints: this.tormentPoints,
        waxChoice: this.waxChoice,
        censerChoice: this.censerChoice,
        endingUnlocked: this.endingUnlocked,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      this.hasSaveData = true;
    } catch {
      // ignore storage errors
    }
  }

  private loadSavedProgress(): void {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<SavedProgress>;
      this.hasSaveData = true;
      if (typeof data.level === 'number') this.playerLevel = data.level;
      if (typeof data.tears === 'number') this.tears = data.tears;
      if (data.upgrades) this.upgrades = { ...this.upgrades, ...data.upgrades };
      if (typeof data.tirsoGiftClaimed === 'boolean') this.tirsoGiftClaimed = data.tirsoGiftClaimed;
      if (typeof data.escribarDefeated === 'boolean') this.escribarDefeated = data.escribarDefeated;
      if (data.build) this.build = structuredClone(data.build);
      if (data.gameMode === 'story' || data.gameMode === 'free') this.gameMode = data.gameMode;
      if (data.storyStep) this.storyStep = data.storyStep;
      if (typeof data.cypressPurgedCount === 'number') this.cypressPurgedCount = data.cypressPurgedCount;
      if (typeof data.gracePoints === 'number') this.gracePoints = data.gracePoints;
      if (typeof data.tormentPoints === 'number') this.tormentPoints = data.tormentPoints;
      if (data.waxChoice === 'grace' || data.waxChoice === 'torment') this.waxChoice = data.waxChoice;
      if (data.censerChoice === 'grace' || data.censerChoice === 'torment') this.censerChoice = data.censerChoice;
      if (data.endingUnlocked === 'grace' || data.endingUnlocked === 'torment') this.endingUnlocked = data.endingUnlocked;
      if (typeof data.exploredHex === 'string') this.decodeExploredHex(data.exploredHex);

      if (Array.isArray(data.collectedRelicIds)) {
        for (const rId of data.collectedRelicIds) {
          this.collectedRelicIds.add(rId);
          const sh = this.world.relicShrines.get(rId);
          if (sh) {
            sh.group.visible = false;
            if (sh.light) sh.light.visible = false;
          }
        }
      }
      if (Array.isArray(data.openedChestIds)) {
        for (const cId of data.openedChestIds) {
          this.openedChestIds.add(cId);
          const cm = this.world.chestMeshes.get(cId);
          if (cm) {
            cm.lid.rotation.x = -0.9;
            cm.lid.position.set(0, 1.3, -0.45);
            cm.glow.visible = false;
          }
        }
      }
      if (Array.isArray(data.usedShrineIds)) {
        for (const sId of data.usedShrineIds) {
          this.usedShrineIds.add(sId);
          const sm = this.world.shrineMeshes.get(sId);
          if (sm) sm.crystal.visible = false;
        }
      }
      if (Array.isArray(data.defeatedBossIds)) {
        for (const bId of data.defeatedBossIds) {
          this.defeatedBossIds.add(bId);
          const boss = this.bosses.find((b) => b.id === bId);
          if (boss) {
            boss.defeated = true;
            boss.state = 'dead';
            boss.hp = 0;
            boss.light.visible = false;
          }
        }
        const coreDone = (['seraph', 'charred_lady', 'ten_piedad'] as BossId[]).every((id) =>
          this.defeatedBossIds.has(id)
        );
        if (coreDone) this.campaignCompleted = true;
      }
    } catch {
      // ignore malformed save
    }
  }

  public resetSavedProgress(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    this.hasSaveData = false;
    this.pendingStoryEvent = null;
    this.playerLevel = 13;
    this.tears = 2728;
    this.upgrades = { meaCulpa: 0, vitality: 0, fervour: 0, flasks: 0 };
    this.tirsoGiftClaimed = false;
    this.campaignCompleted = false;
    this.escribarSummoned = false;
    this.escribarDefeated = false;
    this.storyStep = 'ch1_talk_deogracias';
    this.cypressPurgedCount = 0;
    this.gracePoints = 0;
    this.tormentPoints = 0;
    this.waxChoice = null;
    this.censerChoice = null;
    this.endingUnlocked = 'none';
    this.activeShrineBuff = null;
    this.defeatedBossIds.clear();
    this.collectedRelicIds.clear();
    this.openedChestIds.clear();
    this.usedShrineIds.clear();
    this.exploredGrid.fill(0);
    this.exploredPct = 0;
    for (const sh of this.world.relicShrines.values()) {
      sh.group.visible = true;
      if (sh.light) sh.light.visible = true;
    }
    for (const cm of this.world.chestMeshes.values()) {
      cm.lid.rotation.x = 0;
      cm.lid.position.set(0, 1.08, 0);
      cm.glow.visible = true;
    }
    for (const sm of this.world.shrineMeshes.values()) {
      sm.crystal.visible = true;
    }
    this.build = structuredClone(DEFAULT_BUILD);
    this.activeHeroId = 'penitent';
    this.resetAllBosses();
    this.applyPlayerBuild(this.build);
    this.restAtAltar();
    this.playerX = 0;
    this.playerZ = -78.0;
    this.repositionAlliesNearPlayer();
    this.revealFogAround(this.playerX, this.playerZ, 30);
    this.addLog('† Nueva Penitencia iniciada desde cero.');
    this.pushHud();
  }

  public summonEscribarSecretBoss(): void {
    this.escribarSummoned = true;
    const esc = this.bosses.find((b) => b.id === 'escribar');
    if (esc) {
      esc.defeated = false;
      esc.state = 'chase';
      esc.hp = esc.maxHp;
      esc.stagger = 0;
      esc.phase = 1;
      esc.phase2Triggered = false;
      esc.phase3Triggered = false;
      esc.x = esc.spawnX;
      esc.z = esc.spawnZ;
      esc.light.visible = true;
    }
    const seraph = this.bosses.find((b) => b.id === 'seraph');
    if (seraph && !seraph.defeated) {
      seraph.defeated = true;
      seraph.state = 'dead';
      seraph.light.visible = false;
    }
    // Teleport directly to the Atrio cathedral arena steps facing Escribar!
    this.playerX = 0;
    this.playerZ = -74;
    this.lastZone = 'atrio';
    this.mounted = false;
    this.targetCameraZoom = 21.5;
    this.repositionAlliesNearPlayer();
    this.revealFogAround(0, -92, 34);
    this.telegraphs.length = 0;
    this.projectiles.length = 0;
    this.weather = 'blood_storm';
    this.sound.setWeather('blood_storm');
    this.sound.playCathedralBell();
    this.sound.playBossRoar();
    this.callbacks.onBanner?.('JEFE SECRETO — ESCRIBAR', 'EL HIJO DEL MILAGRO DESCIENDE EN LLAMAS', 'gold');
    this.addLog('† DESAFÍO SUPREMO: Escribar, el Hijo del Milagro, arde en el Atrio.');
    this.pushHud();
  }

  private spawnAllies(): void {
    this.allies.length = 0;
    const specs: {
      id: string;
      name: string;
      role: HeroRoleId;
      roleLabel: string;
      x: number;
      z: number;
      hp: number;
    }[] = [
      { id: 'hero_penitent', name: 'El Penitente', role: 'penitent', roleLabel: 'Penitente', x: 0, z: -78.0, hp: 1620 },
      { id: 'hero_crisanta', name: 'Crisanta', role: 'crisanta', roleLabel: 'Vanguardia', x: -6.2, z: -82.0, hp: 1490 },
      { id: 'hero_viridiana', name: 'Viridiana', role: 'viridiana', roleLabel: 'Sanadora', x: 6.4, z: -81.4, hp: 1520 },
      { id: 'hero_redento', name: 'Redento', role: 'redento', roleLabel: 'Tanque', x: -3.2, z: -85.5, hp: 2390 },
    ];
    for (const s of specs) {
      this.allies.push({
        id: s.id,
        name: s.name,
        role: s.role,
        roleLabel: s.roleLabel,
        x: s.x,
        z: s.z,
        angle: Math.PI,
        hp: s.hp,
        maxHp: s.hp,
        alive: true,
        reviveTimer: 0,
        attackCd: 0.6 + Math.random() * 0.8,
        specialCd: 2.0 + Math.random() * 2.5,
        coneChannelTimer: 0,
        swingAnim: 0,
      });
    }
  }

  private getActiveHero(): AllyEntity {
    return this.allies.find((a) => a.role === this.activeHeroId) ?? this.allies[0];
  }

  private syncActiveHeroFromPlayer(): void {
    const h = this.getActiveHero();
    if (!h) return;
    h.x = this.playerX;
    h.z = this.playerZ;
    h.angle = this.playerAngle;
    h.hp = Math.max(0, Math.round(this.playerHp));
    h.maxHp = this.playerMaxHp;
    h.alive = !this.playerDead && this.playerHp > 0;
  }

  public switchActiveHero(targetRole: HeroRoleId): void {
    if (!this.gameStarted) return;
    if (targetRole === this.activeHeroId) return;

    this.partyEnabled = true;
    this.syncActiveHeroFromPlayer();

    const target = this.allies.find((a) => a.role === targetRole);
    if (!target) return;
    if (!target.alive) {
      this.addLog(`† ${target.name} ha caído. Cambia a [3] Viridiana y pulsa [E] Gran Cura para revivirlo.`);
      this.pushHud();
      return;
    }

    this.activeHeroId = targetRole;
    this.playerX = target.x;
    this.playerZ = target.z;
    this.playerAngle = target.angle;
    this.playerHp = Math.max(1, target.hp);
    this.playerMaxHp = target.maxHp;
    this.playerDead = false;
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.attackLockTimer = 0;
    this.swingAnimTimer = 0;
    this.dashTimer = 0;
    this.bufferedAction = null;
    if (targetRole !== 'penitent' && this.mounted) {
      this.mounted = false;
      this.targetCameraZoom = 21.5;
    }

    const def = HERO_ROLES[targetRole];
    this.playerLight.position.set(this.playerX, 6.2, this.playerZ);
    this.sound.playSanctuaryChime();
    this.spawnRing(this.playerX, this.playerZ, 0.5, 5.2, 0.45, def.accentColor, '†§*+');
    this.spawnBurst(this.playerX, 1.8, this.playerZ, 22, def.accentColor, ['†', '§', '*', '+'], 6.5);
    this.spawnFloatingText(
      this.playerX,
      4.2,
      this.playerZ,
      `[${def.hotkey}] ${def.name.toUpperCase()} · ${def.roleTag.toUpperCase()} †`,
      def.accentColor,
      1.3
    );
    this.addLog(`† Ahora controlas a ${def.name} (${def.roleLabel}).`);
    this.pushHud();
  }

  private spawnBosses(): void {
    const defs: {
      id: BossId;
      name: string;
      subtitle: string;
      zone: ZoneId;
      cx: number;
      cz: number;
      sx: number;
      sz: number;
      radius: number;
      hp: number;
      tears: number;
      lightColor: number;
    }[] = [
      {
        id: 'seraph',
        name: 'SERAFÍN DEL MILAGRO',
        subtitle: 'El Dragón Penitente del Incensario',
        zone: 'atrio',
        cx: 0,
        cz: -96,
        sx: 0,
        sz: -98,
        radius: 22.0,
        hp: 12800,
        tears: 4500,
        lightColor: 0xe84b2c,
      },
      {
        id: 'charred_lady',
        name: 'NUESTRA SEÑORA DE LA FAZ DENEGRIDA',
        subtitle: 'Custodia del Osario de Cera',
        zone: 'ossuary',
        cx: -126,
        cz: -6,
        sx: -128,
        sz: -8,
        radius: 19.0,
        hp: 10200,
        tears: 3800,
        lightColor: 0xffb83b,
      },
      {
        id: 'ten_piedad',
        name: 'TEN PIEDAD DE LAS ESPINAS',
        subtitle: 'Coloso del Jardín Pétreo',
        zone: 'thorn_garden',
        cx: 126,
        cz: -6,
        sx: 128,
        sz: -8,
        radius: 19.0,
        hp: 11200,
        tears: 4200,
        lightColor: 0xd93838,
      },
      {
        id: 'escribar',
        name: 'ESCRIBAR, HIJO DEL MILAGRO',
        subtitle: 'Pontífice Supremo de la Ceniza',
        zone: 'atrio',
        cx: 0,
        cz: -96,
        sx: 0,
        sz: -98,
        radius: 22.0,
        hp: 16800,
        tears: 15000,
        lightColor: 0xffe484,
      },
    ];

    for (const d of defs) {
      const isSecret = d.id === 'escribar';
      const light = new THREE.PointLight(d.lightColor, 30, 30, 1.35);
      light.position.set(d.sx, 7.2, d.sz);
      light.visible = !isSecret;
      this.scene.add(light);

      this.bosses.push({
        id: d.id,
        name: d.name,
        subtitle: d.subtitle,
        zone: d.zone,
        arenaCenterX: d.cx,
        arenaCenterZ: d.cz,
        arenaRadius: d.radius,
        x: d.sx,
        z: d.sz,
        spawnX: d.sx,
        spawnZ: d.sz,
        angle: 0,
        hp: isSecret ? 0 : d.hp,
        maxHp: d.hp,
        stagger: 0,
        maxStagger: 100,
        phase: 1,
        state: isSecret ? 'dead' : 'idle',
        stateTimer: 1.5,
        attackCd: 2.0,
        lungeDirX: 0,
        lungeDirZ: 1,
        flash: 0,
        defeated: isSecret,
        phase2Triggered: false,
        phase3Triggered: false,
        tearsReward: d.tears,
        light,
      });
    }
  }

  private spawnWorldEnemies(): void {
    this.enemies.length = 0;
    // 1. Camino de los Cipreses (Sur): 3 Story Road Flagellants + Graveyard Champion + Chapel Guard
    this.addEnemy('road_f1', 'flagellant', 'Flagelante', -4.5, 96.0, 360, 260, 'cypress_road', false);
    this.addEnemy('road_f2', 'flagellant', 'Flagelante', 5.2, 86.0, 360, 260, 'cypress_road', false);
    this.addEnemy('road_f3', 'flagellant', 'Flagelante', -2.0, 74.0, 380, 280, 'cypress_road', false);
    this.addEnemy('cyp_champ', 'thorn_knight', '★ Campeón Flagelante', -28.0, 78.0, 1450, 1150, 'cypress_road', true);
    this.addEnemy('cyp_chapel', 'wax_acolyte', 'Acólito de la Ermita', 29.0, 99.0, 440, 360, 'cypress_road', false);

    // 2. Encrucijada de Albero (Centro): patrols guarding Crossroads roads
    this.addEnemy('hub_f1', 'flagellant', 'Flagelante de Albero', -18.0, 6.0, 400, 280, 'crossroads', false);
    this.addEnemy('hub_k1', 'thorn_knight', 'Centinela del Puente', 16.0, 24.0, 680, 480, 'crossroads', false);
    this.addEnemy('hub_a1', 'wax_acolyte', 'Acólito Errante', 14.0, -8.0, 450, 350, 'crossroads', false);

    // 3. Osario de la Faz Denegrida (Oeste): Wax Acolyte covens + Inquisitor Champion
    this.addEnemy('west_a1', 'wax_acolyte', 'Acólito de Cera', -50.0, 4.0, 460, 360, 'ossuary', false);
    this.addEnemy('west_f1', 'flagellant', 'Flagelante del Osario', -62.0, -4.0, 420, 300, 'ossuary', false);
    this.addEnemy('west_a2', 'wax_acolyte', 'Acólito de Cera', -76.0, -18.0, 480, 380, 'ossuary', false);
    this.addEnemy('west_champ', 'wax_acolyte', '★ Inquisidor de Cera', -86.0, -24.0, 1580, 1350, 'ossuary', true);
    this.addEnemy('west_a3', 'wax_acolyte', 'Acólito de Cera', -98.0, 8.0, 480, 380, 'ossuary', false);
    this.addEnemy('west_k1', 'thorn_knight', 'Guardia de Hueso', -106.0, -10.0, 760, 560, 'ossuary', false);

    // 4. Jardín de las Espinas Pétreas (Este): Thorn Knight squads + Executioner Champion
    this.addEnemy('east_k1', 'thorn_knight', 'Caballero de Espina', 50.0, 4.0, 720, 500, 'thorn_garden', false);
    this.addEnemy('east_f1', 'flagellant', 'Flagelante de Espina', 74.0, 14.0, 440, 320, 'thorn_garden', false);
    this.addEnemy('east_champ', 'thorn_knight', '★ Verdugo de Espina', 88.0, 25.0, 1750, 1450, 'thorn_garden', true);
    this.addEnemy('east_k2', 'thorn_knight', 'Caballero de Espina', 98.0, -6.0, 760, 540, 'thorn_garden', false);
    this.addEnemy('east_a1', 'wax_acolyte', 'Acólito de Zarzas', 104.0, 12.0, 500, 400, 'thorn_garden', false);

    // 5. Calzada Real y Atrio del Milagro (Norte): Cathedral Vanguard + Censer Paladin Champion
    this.addEnemy('atrio_k1', 'thorn_knight', 'Caballero del Atrio', -8.0, -34.0, 780, 580, 'atrio', false);
    this.addEnemy('atrio_a1', 'wax_acolyte', 'Acólito Catedralicio', 9.0, -40.0, 520, 420, 'atrio', false);
    this.addEnemy('atrio_champ', 'thorn_knight', '★ Paladín del Incensario', 20.0, -44.0, 1850, 1600, 'atrio', true);
    this.addEnemy('atrio_k2', 'thorn_knight', 'Guardia del Serafín', 6.0, -64.0, 820, 620, 'atrio', false);

    // 6. Cripta de las Cenizas Olvidadas (Suroeste — Diablo Dungeon!)
    this.addEnemy('crypt_f1', 'flagellant', 'Penitente de Ceniza', -78.0, 76.0, 520, 420, 'ash_crypt', false);
    this.addEnemy('crypt_a1', 'wax_acolyte', 'Nigromante de Cera', -108.0, 82.0, 620, 540, 'ash_crypt', false);
    this.addEnemy('crypt_k1', 'thorn_knight', 'Guardia de Obsidiana', -128.0, 74.0, 880, 720, 'ash_crypt', false);
    this.addEnemy('crypt_champ', 'thorn_knight', '★ Guardián de la Cripta', -120.0, 106.0, 2300, 2200, 'ash_crypt', true);
    this.addEnemy('crypt_a2', 'wax_acolyte', 'Acólito Abisal', -136.0, 108.0, 640, 560, 'ash_crypt', false);

    // 7. Claustro de los Mártires (Sureste — Diablo Dungeon!)
    this.addEnemy('clois_f1', 'flagellant', 'Mártir del Claustro', 76.0, 78.0, 520, 420, 'martyr_cloister', false);
    this.addEnemy('clois_k1', 'thorn_knight', 'Caballero Inquisidor', 106.0, 82.0, 880, 720, 'martyr_cloister', false);
    this.addEnemy('clois_a1', 'wax_acolyte', 'Exorcista de Sangre', 124.0, 76.0, 640, 560, 'martyr_cloister', false);
    this.addEnemy('clois_champ', 'wax_acolyte', '★ Inquisidor de Ceniza', 118.0, 106.0, 2350, 2250, 'martyr_cloister', true);
    this.addEnemy('clois_k2', 'thorn_knight', 'Verdugo del Claustro', 132.0, 108.0, 920, 760, 'martyr_cloister', false);
  }

  private addEnemy(
    id: string,
    kind: 'flagellant' | 'thorn_knight' | 'wax_acolyte',
    name: string,
    x: number,
    z: number,
    hp: number,
    tearsReward: number,
    zone: ZoneId = getZoneForPosition(x, z),
    isElite = false
  ): void {
    this.enemies.push({
      id,
      kind,
      name,
      zone,
      isElite,
      x,
      z,
      angle: 0,
      hp,
      maxHp: hp,
      alive: true,
      attackCd: 1.0 + Math.random() * 0.6,
      swingAnim: 0,
      flash: 0,
      homeX: x,
      homeZ: z,
      tearsReward,
      kbVx: 0,
      kbVz: 0,
      hitStun: 0,
    });
  }

  public getStyleTier() {
    let tier = STYLE_TIERS[0];
    for (const t of STYLE_TIERS) {
      if (this.styleScore >= t.min) tier = t;
    }
    return tier;
  }

  private addStyle(points: number, hitInc = 0, ultGain = 4): void {
    this.styleScore = Math.min(1000, this.styleScore + points);
    this.comboDecayTimer = 3.8;
    if (hitInc > 0) this.comboHits += hitInc;
    const mult = this.activeShrineBuff?.kind === 'fortune' ? 2.5 : 1.0;
    this.ultimateCharge = Math.min(100, this.ultimateCharge + ultGain * mult);
  }

  public getEffectiveStats() {
    const base = computeBuildStats(this.build);
    const tier = this.getStyleTier();
    const pactDmg = this.bloodPactTimer > 0 ? 0.35 : 0;
    const waxDmg = this.waxChoice === 'torment' ? 0.2 : 0;
    const waxFervour = this.waxChoice === 'grace' ? 0.25 : 0;
    const censerDmg = this.censerChoice === 'torment' ? 0.22 : 0;
    const censerCrit = this.censerChoice === 'torment' ? 0.15 : 0;
    const censerHp = this.censerChoice === 'grace' ? 420 : 0;

    // Active Diablo Shrine Buffs!
    const shrineKind = this.activeShrineBuff?.kind ?? null;
    const shrineDmg = shrineKind === 'fury' ? 0.45 : 0;
    const shrineSpd = shrineKind === 'fury' ? 0.25 : 0;
    const shrineFervour = shrineKind === 'fervour' ? 2.5 : 0;
    const shrineCrit = shrineKind === 'blood' ? 0.35 : 0;
    const shrineTears = shrineKind === 'fortune' ? 1.0 : 0;

    const roleDef = HERO_ROLES[this.activeHeroId];
    let damageMult =
      (base.damageMult +
        this.upgrades.meaCulpa * 0.15 +
        this.defeatedBossIds.size * 0.1 +
        tier.dmgBonus +
        pactDmg +
        waxDmg +
        censerDmg +
        shrineDmg) *
      roleDef.dmgMult;
    let bonusHp = base.bonusHp + this.upgrades.vitality * 260 + censerHp;
    let fervourRegen =
      base.fervourRegen +
      this.upgrades.fervour * 0.15 +
      waxFervour +
      shrineFervour +
      (this.activeHeroId === 'viridiana' ? 0.4 : 0) +
      (tier.letter === 'S' || tier.letter === 'SS' || tier.letter === 'SSS' ? 0.2 : 0);
    let bonusFervour = this.upgrades.fervour * 28;
    let critChance = base.critChance + tier.critBonus + censerCrit + shrineCrit + roleDef.critBonus;
    let speedMult = (base.speedMult + shrineSpd) * roleDef.speedMult;
    let defenseMult = base.defenseMult * roleDef.defMult;
    let tearsMult = 1.0 + shrineTears;

    for (const rId of this.collectedRelicIds) {
      const r = LORE_RELICS.find((x) => x.id === rId);
      if (!r) continue;
      if (r.bonusType === 'damage') damageMult += r.bonusValue;
      if (r.bonusType === 'hp') bonusHp += r.bonusValue;
      if (r.bonusType === 'fervour') fervourRegen += r.bonusValue;
      if (r.bonusType === 'crit') critChance += r.bonusValue;
      if (r.bonusType === 'speed') speedMult += r.bonusValue;
      if (r.id === 'relic_seraph_feather') tearsMult += 0.15;
      if (r.id === 'relic_crypt_chalice') fervourRegen += 0.15;
      if (r.id === 'relic_cloister_blade') critChance += 0.06;
    }

    return {
      ...base,
      damageMult,
      defenseMult,
      bonusHp,
      fervourRegen,
      bonusFervour,
      critChance: Math.min(0.82, critChance),
      speedMult,
      tearsMult,
    };
  }

  public applyPlayerBuild(newBuild: PlayerBuild): void {
    this.build = structuredClone(newBuild);
    const stats = this.getEffectiveStats();
    this.playerRig.applyBuild(stats.material, this.build.haloColor, this.build.cloakColor);

    const baseHeroHp = Math.round(1620 + stats.bonusHp);
    for (const member of this.allies) {
      const rDef = HERO_ROLES[member.role];
      const nextMax = Math.round(baseHeroHp * rDef.hpMult);
      const ratio = member.maxHp > 0 ? member.hp / member.maxHp : 1;
      member.maxHp = nextMax;
      if (member.alive) {
        member.hp = Math.min(nextMax, Math.max(1, Math.round(nextMax * ratio)));
      }
    }
    const active = this.getActiveHero();
    if (active) {
      this.playerMaxHp = active.maxHp;
      this.playerHp = Math.min(this.playerMaxHp, Math.max(this.playerDead ? 0 : 1, active.hp));
    }

    this.playerMaxFervour = Math.round(134 + stats.bonusFervour);
    this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour);
    this.maxFlasks = 3 + this.upgrades.flasks + (this.tirsoGiftClaimed ? 1 : 0) + (this.waxChoice === 'grace' ? 1 : 0);
    if (this.gameStarted) this.saveProgress();
  }

  public purchaseUpgrade(kind: keyof AltarUpgradeLevels): boolean {
    const maxLvl = kind === 'flasks' ? 3 : 5;
    const baseCost = kind === 'flasks' ? 1400 : 950;
    const cur = this.upgrades[kind];
    if (cur >= maxLvl) return false;
    const cost = getUpgradeCost(cur, baseCost);
    if (this.tears < cost) return false;

    this.tears -= cost;
    this.upgrades[kind]++;
    this.playerLevel++;
    this.applyPlayerBuild(this.build);
    this.playerHp = this.playerMaxHp;
    this.playerFervour = this.playerMaxFervour;
    this.flasks = this.maxFlasks;
    this.sound.playSanctuaryChime();
    this.sound.playCathedralBell();
    this.addLog(`† Ofrenda aceptada: mejora de ${kind} ascendida a Nivel ${this.upgrades[kind]}.`);
    this.saveProgress();
    this.pushHud();
    return true;
  }

  public start(): void {
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(rawDt);
      this.render(rawDt);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public beginPenitence(mode: GameMode = 'story', freshStory = false): void {
    this.sound.unlock();
    this.gameMode = mode;
    this.pendingStoryEvent = null;

    if (mode === 'story') {
      if (freshStory || !this.hasSaveData || this.storyStep === 'ch1_talk_deogracias') {
        if (freshStory) {
          this.resetSavedProgress();
          this.gameMode = 'story';
        }
        this.storyStep = 'ch1_talk_deogracias';
        this.cypressPurgedCount = 0;
        this.playerX = 0;
        this.playerZ = 114.0;
        this.lastZone = 'cypress_road';
        this.mounted = false;
        this.targetCameraZoom = 20.5;
        this.repositionAlliesNearPlayer();
        this.revealFogAround(this.playerX, this.playerZ, 34);
        this.gameStarted = true;
        this.sound.playCathedralBell();
        this.addLog('† MODO HISTORIA · Capítulo I: Habla con Deogracias junto al Reclinatorio.');
        this.saveProgress();
        this.pushHud();
        this.callbacks.onCutscene?.(STORY_CUTSCENES.prologue, () => {
          this.callbacks.onBanner?.('CAPÍTULO I — EL DESPERTAR', 'HABLA CON DEOGRACIAS JUNTO AL RECLINATORIO [E]', 'gold');
        });
        return;
      }

      // Resume existing Story Mode chapter cleanly in its giant Diablo target region!
      const obj = getStoryObjective(this.storyStep, this.cypressPurgedCount);
      const wp = ZONE_WAYPOINTS.find((w) => w.id === obj.targetZone) ?? ZONE_WAYPOINTS[4];
      this.playerX = obj.targetZone === 'atrio' ? 0 : wp.spawnX;
      this.playerZ = obj.targetZone === 'atrio' ? -72 : wp.spawnZ;
      this.lastZone = wp.id;
      this.repositionAlliesNearPlayer();
      this.revealFogAround(this.playerX, this.playerZ, 34);
      this.gameStarted = true;
      this.sound.playCathedralBell();
      this.addLog(`† Continúas el Modo Historia: ${obj.chapterName}.`);
      this.pushHud();
      if (!this.reconcileStoryState(0.2)) {
        this.callbacks.onBanner?.(obj.chapterName.toUpperCase(), obj.objectiveText.toUpperCase(), 'gold');
      }
      return;
    }

    // Free / Sandbox Exploration Mode (instant Atrio Cathedral entrance & all 7 giant regions open!)
    this.playerX = 0;
    this.playerZ = -74.0;
    this.lastZone = 'atrio';
    this.repositionAlliesNearPlayer();
    this.revealFogAround(this.playerX, this.playerZ, 34);
    this.gameStarted = true;
    this.sound.playCathedralBell();
    this.addLog('† Modo Libre: Explora las 7 regiones gigantes de Cvstodia (pulsa [U] para Automapa Diablo).');
    this.callbacks.onBanner?.('ATRIO DEL MILAGRO', 'MODO LIBRE · 7 REGIONES GIGANTES ABIERTAS', 'crimson');
    this.saveProgress();
    this.pushHud();
  }

  private queueStoryEvent(delay: number, run: () => void): void {
    this.pendingStoryEvent = { delay: Math.max(0, delay), run };
  }

  /**
   * Bulletproof Story Mode state reconciler — eliminates ANY possibility of Chapter I-V softlocks
   * (including defeating bosses out of order, loading a saved undecided Chapter IV, or modal overlaps).
   */
  public reconcileStoryState(delay = 0.75): boolean {
    if (this.gameMode !== 'story') return false;

    // Chapter I: Road Flagellants check
    if (this.storyStep === 'ch1_purge_cypress') {
      const roadAlive = this.enemies.filter((e) => e.id.startsWith('road_') && e.alive).length;
      if (this.cypressPurgedCount >= 3 || roadAlive === 0) {
        this.cypressPurgedCount = 3;
        this.storyStep = 'ch2_defeat_charred_lady';
        this.tears += 1200;
        this.saveProgress();
        this.pushHud();
        this.queueStoryEvent(delay, () => {
          this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter2, () => {
            if (!this.reconcileStoryState(0.15)) {
              this.callbacks.onBanner?.('CAPÍTULO II — LÁGRIMAS DE CERA', 'VIAJA AL OESTE AL OSARIO DE LA FAZ DENEGRIDA', 'gold');
            }
          });
        });
        return true;
      }
      return false;
    }

    // Chapter II: Charred Lady -> Wax Moral Choice
    if (this.storyStep === 'ch2_defeat_charred_lady') {
      if (this.defeatedBossIds.has('charred_lady')) {
        if (this.waxChoice === null) {
          this.storyStep = 'ch2_choice_wax';
          this.saveProgress();
          this.pushHud();
          this.queueStoryEvent(delay, () => this.callbacks.onStoryChoice?.(STORY_CHOICES.wax_choice));
        } else {
          this.storyStep = this.tirsoGiftClaimed ? 'ch3_defeat_ten_piedad' : 'ch3_talk_tirso';
          this.saveProgress();
          this.pushHud();
          this.queueStoryEvent(delay, () => {
            this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter3, () => {
              this.reconcileStoryState(0.15);
            });
          });
        }
        return true;
      }
      return false;
    }

    if (this.storyStep === 'ch2_choice_wax') {
      if (this.waxChoice !== null) {
        this.storyStep = this.tirsoGiftClaimed ? 'ch3_defeat_ten_piedad' : 'ch3_talk_tirso';
        this.saveProgress();
        this.pushHud();
        this.queueStoryEvent(delay, () => {
          this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter3, () => {
            this.reconcileStoryState(0.15);
          });
        });
      } else {
        this.queueStoryEvent(delay, () => this.callbacks.onStoryChoice?.(STORY_CHOICES.wax_choice));
      }
      return true;
    }

    // Chapter III: Ten Piedad -> Chapter IV Cutscene
    if (this.storyStep === 'ch3_defeat_ten_piedad' || (this.storyStep === 'ch3_talk_tirso' && this.defeatedBossIds.has('ten_piedad') && this.tirsoGiftClaimed)) {
      if (this.defeatedBossIds.has('ten_piedad')) {
        this.storyStep = 'ch4_defeat_seraph';
        this.tears += 2500;
        this.saveProgress();
        this.pushHud();
        this.queueStoryEvent(delay, () => {
          this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter4, () => {
            if (!this.reconcileStoryState(0.2)) {
              this.callbacks.onBanner?.('CAPÍTULO IV — EL SERAFÍN', 'RECORRE LA CALZADA REAL AL NORTE HASTA EL ATRIO', 'crimson');
            }
          });
        });
        return true;
      }
      return false;
    }

    // Chapter IV: Seraph -> Censer Moral Choice -> Chapter V Escribar (100% deadlock-free!)
    if (this.storyStep === 'ch4_defeat_seraph') {
      if (this.defeatedBossIds.has('seraph')) {
        if (this.censerChoice === null) {
          this.storyStep = 'ch4_choice_censer';
          this.saveProgress();
          this.pushHud();
          this.queueStoryEvent(delay, () => this.callbacks.onStoryChoice?.(STORY_CHOICES.censer_choice));
        } else {
          this.storyStep = 'ch5_defeat_escribar';
          this.saveProgress();
          this.pushHud();
          this.queueStoryEvent(delay, () => {
            this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter5, () => {
              this.summonEscribarSecretBoss();
            });
          });
        }
        return true;
      } else {
        // Guarantee Seraph is alive & ready in the Atrio if Chapter IV is active!
        const seraph = this.bosses.find((b) => b.id === 'seraph');
        if (seraph && (seraph.defeated || seraph.hp <= 0)) {
          seraph.defeated = false;
          seraph.state = 'idle';
          seraph.hp = seraph.maxHp;
          seraph.stagger = 0;
          seraph.phase = 1;
          seraph.phase2Triggered = false;
          seraph.phase3Triggered = false;
          seraph.x = seraph.spawnX;
          seraph.z = seraph.spawnZ;
          seraph.light.visible = true;
        }
      }
      return false;
    }

    if (this.storyStep === 'ch4_choice_censer') {
      if (this.censerChoice !== null) {
        this.storyStep = 'ch5_defeat_escribar';
        this.saveProgress();
        this.pushHud();
        this.queueStoryEvent(delay, () => {
          this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter5, () => {
            this.summonEscribarSecretBoss();
          });
        });
      } else {
        this.queueStoryEvent(delay, () => this.callbacks.onStoryChoice?.(STORY_CHOICES.censer_choice));
      }
      return true;
    }

    // Chapter V: Escribar -> Chapter VI Ending Cutscene!
    if (this.storyStep === 'ch5_defeat_escribar') {
      if (this.escribarDefeated || this.defeatedBossIds.has('escribar')) {
        this.storyStep = 'ch6_completed';
        this.campaignCompleted = true;
        this.endingUnlocked = this.gracePoints >= this.tormentPoints ? 'grace' : 'torment';
        const endScene =
          this.endingUnlocked === 'grace' ? STORY_CUTSCENES.ending_grace : STORY_CUTSCENES.ending_torment;
        this.saveProgress();
        this.pushHud();
        this.queueStoryEvent(delay, () => {
          this.callbacks.onCutscene?.(endScene, () => {
            this.callbacks.onBanner?.(
              this.endingUnlocked === 'grace' ? 'EL SILENCIO DEL MILAGRO' : 'SEÑOR DE CVSTODIA',
              'MODO HISTORIA COMPLETADO · MATERIAL «†§. MILAGRO» FORJADO',
              'gold'
            );
          });
        });
        return true;
      } else if (!this.escribarSummoned) {
        this.summonEscribarSecretBoss();
        return true;
      }
    }

    return false;
  }

  public triggerPendingStoryModal(): boolean {
    if (this.gameMode !== 'story') return false;
    if (this.storyStep === 'ch2_choice_wax' && this.waxChoice === null) {
      this.pendingStoryEvent = null;
      this.callbacks.onStoryChoice?.(STORY_CHOICES.wax_choice);
      return true;
    }
    if (this.storyStep === 'ch4_choice_censer' && this.censerChoice === null) {
      this.pendingStoryEvent = null;
      this.callbacks.onStoryChoice?.(STORY_CHOICES.censer_choice);
      return true;
    }
    return this.reconcileStoryState(0);
  }

  public applyStoryChoice(choiceId: 'wax_choice' | 'censer_choice', pick: 'grace' | 'torment'): void {
    this.pendingStoryEvent = null;
    if (pick === 'grace') this.gracePoints++;
    else this.tormentPoints++;

    if (choiceId === 'wax_choice') {
      this.waxChoice = pick;
      if (pick === 'torment') this.tears += 2000;
      this.applyPlayerBuild(this.build);
      this.flasks = this.maxFlasks;
      this.storyStep = this.tirsoGiftClaimed ? 'ch3_defeat_ten_piedad' : 'ch3_talk_tirso';
      this.sound.playCathedralBell();
      this.addLog(
        pick === 'grace'
          ? '† Camino de la Gracia: Absuelves la Faz Denegrida (+1 Matraz · +25% Fervor).'
          : '† Camino del Tormento: Consumes la Brasa (+20% Daño · +2000 Lágrimas).'
      );
      this.saveProgress();
      this.pushHud();
      this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter3, () => {
        if (!this.reconcileStoryState(0.2)) {
          this.callbacks.onBanner?.('CAPÍTULO III — EL CLAMOR DE LAS RAÍCES', 'VIAJA AL ESTE AL JARDÍN DE LAS ESPINAS', 'crimson');
        }
      });
      return;
    }

    if (choiceId === 'censer_choice') {
      this.censerChoice = pick;
      this.weather = pick === 'grace' ? 'embers' : 'blood_storm';
      this.sound.setWeather(this.weather);
      this.applyPlayerBuild(this.build);
      this.playerHp = this.playerMaxHp;
      this.storyStep = 'ch5_defeat_escribar';
      this.sound.playCathedralBell();
      this.addLog(
        pick === 'grace'
          ? '† Camino de la Gracia: Extingues el Incensario Mayor (+420 Vitalidad · Vigilia de Brasas).'
          : '† Camino del Tormento: Empuñas el Fuego del Milagro (+22% Daño · +15% Crítico).'
      );
      this.saveProgress();
      this.pushHud();
      this.callbacks.onCutscene?.(STORY_CUTSCENES.chapter5, () => {
        this.summonEscribarSecretBoss();
      });
    }
  }

  public getUnlockedCutsceneIds(): string[] {
    const order: StoryStepId[] = [
      'ch1_talk_deogracias',
      'ch1_purge_cypress',
      'ch2_defeat_charred_lady',
      'ch2_choice_wax',
      'ch3_talk_tirso',
      'ch3_defeat_ten_piedad',
      'ch4_defeat_seraph',
      'ch4_choice_censer',
      'ch5_defeat_escribar',
      'ch6_completed',
    ];
    const idx = order.indexOf(this.storyStep);
    const list: string[] = ['prologue'];
    if (idx >= 2) list.push('chapter2');
    if (idx >= 4) list.push('chapter3');
    if (idx >= 6) list.push('chapter4');
    if (idx >= 8) list.push('chapter5');
    if (this.endingUnlocked === 'grace') list.push('ending_grace');
    if (this.endingUnlocked === 'torment') list.push('ending_torment');
    return list;
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = Math.max(0.1, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
    this.pipeline.resize(width, height);
    this.overlay.resize(width, height);
  }

  public toggleMount(): void {
    if (!this.gameStarted || this.playerDead) return;
    if (!this.mounted && this.activeHeroId !== 'penitent') {
      const pen = this.allies.find((a) => a.role === 'penitent');
      if (pen && pen.alive) {
        this.switchActiveHero('penitent');
      } else {
        this.addLog('† Solo El Penitente puede montar el Corcel de Ceniza.');
        return;
      }
    }
    this.mounted = !this.mounted;
    this.targetCameraZoom = this.mounted ? 16.0 : 21.5;
    this.sound.playDash();
    this.spawnRing(this.playerX, this.playerZ, 0.5, 2.8, 0.35, '#cfd8e3', 'o0~.');
    this.addLog(this.mounted ? 'Montas el Corcel de Ceniza.' : 'Desmontas para empuñar Mea Culpa.');
    this.pushHud();
  }

  public toggleParty(): void {
    this.partyEnabled = !this.partyEnabled;
    this.addLog(
      this.partyEnabled
        ? 'Hermandad invocada al campo de penitencia.'
        : 'Modo Penitente Solitario activado.'
    );
    this.pushHud();
  }

  public cycleWeather(): void {
    const order: WeatherMode[] = ['rain', 'blood_storm', 'embers'];
    const idx = (order.indexOf(this.weather) + 1) % order.length;
    this.weather = order[idx];
    this.sound.setWeather(this.weather);
    const label =
      this.weather === 'rain'
        ? 'Lluvia de Ceniza'
        : this.weather === 'blood_storm'
          ? 'Tormenta de Sangre'
          : 'Vigilia de Brasas';
    this.addLog(`Clima: ${label}.`);
    this.pushHud();
  }

  public toggleCrt(): void {
    this.pipeline.crtEnabled = !this.pipeline.crtEnabled;
    this.pushHud();
  }

  public cycleBrightness(): void {
    const order: ('normal' | 'bright' | 'torch')[] = ['normal', 'bright', 'torch'];
    const idx = (order.indexOf(this.brightnessMode) + 1) % order.length;
    this.brightnessMode = order[idx];
    this.pipeline.brightness =
      this.brightnessMode === 'normal' ? 0.92 : this.brightnessMode === 'bright' ? 1.12 : 1.32;
    this.playerLight.intensity =
      this.brightnessMode === 'normal' ? 16 : this.brightnessMode === 'bright' ? 22 : 30;
    this.addLog(
      `Iluminación: ${this.brightnessMode === 'normal' ? 'Gótica' : this.brightnessMode === 'bright' ? 'Clara' : 'Antorcha Máxima'}.`
    );
    this.pushHud();
  }

  private updateDynamicTorchLights(): void {
    // Pick up to 6 closest emissive braziers/candles/chests/shrines around the player for real local lighting at 60 FPS!
    const candidates: { idx: number; d2: number; x: number; y: number; z: number; col: number }[] = [];
    for (let i = 0; i < this.world.braziers.length; i++) {
      const b = this.world.braziers[i];
      if (b.light) continue;
      if (!b.flame.visible) continue;
      const wp = b.flame.getWorldPosition(this._tmpVec);
      const dx = wp.x - this.playerX;
      const dz = wp.z - this.playerZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < 46 * 46) {
        const mat = b.flame.material as THREE.MeshBasicMaterial;
        const col = mat && mat.color ? mat.color.getHex() : 0xffa64d;
        candidates.push({ idx: i, d2, x: wp.x, y: wp.y + 0.8, z: wp.z, col });
      }
    }
    candidates.sort((a, b) => a.d2 - b.d2);
    for (let k = 0; k < this.dynamicTorchLights.length; k++) {
      const tl = this.dynamicTorchLights[k];
      const c = candidates[k];
      if (c) {
        const b = this.world.braziers[c.idx];
        const flick = Math.sin(this.elapsedTime * 7.5 + b.phase) * 0.14;
        tl.visible = true;
        tl.position.set(c.x, c.y, c.z);
        tl.color.setHex(c.col);
        tl.intensity = (15 + (this.brightnessMode === 'torch' ? 6 : 0)) * (1 + flick);
      } else {
        tl.visible = false;
      }
    }
  }

  private readonly _tmpVec = new THREE.Vector3();

  public toggleMute(): void {
    this.sound.unlock();
    this.sound.setMuted(!this.sound.muted);
    this.pushHud();
  }

  public travelToZone(zoneId: ZoneId): void {
    if (!this.gameStarted || this.playerDead) return;
    const wp = ZONE_WAYPOINTS.find((w) => w.id === zoneId) ?? ZONE_WAYPOINTS[0];
    this.playerX = wp.spawnX;
    this.playerZ = wp.spawnZ;
    this.lastZone = zoneId;
    if (zoneId === 'cypress_road' || zoneId === 'crossroads') {
      if (!this.mounted) {
        this.mounted = true;
        this.targetCameraZoom = 17.5;
      }
    } else if (this.mounted) {
      this.mounted = false;
      this.targetCameraZoom = 21.5;
    }
    this.repositionAlliesNearPlayer();
    this.revealFogAround(this.playerX, this.playerZ, 32);
    this.telegraphs.length = 0;
    this.projectiles.length = 0;
    this.spawnRing(this.playerX, this.playerZ, 0.6, 4.0, 0.45, '#f5cb6e', '†§*+');
    this.sound.playSanctuaryChime();
    this.addLog(`Viajas hacia: ${wp.name}.`);
    this.callbacks.onBanner?.(wp.name.toUpperCase(), wp.subtitle.toUpperCase(), zoneId === 'cypress_road' ? 'bone' : 'gold');
    this.reconcileStoryState(0.4);
    this.pushHud();
  }

  public quickTravelZone(): void {
    const order: ZoneId[] = ['cypress_road', 'crossroads', 'ossuary', 'thorn_garden', 'atrio', 'ash_crypt', 'martyr_cloister'];
    const cur = getZoneForPosition(this.playerX, this.playerZ);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.travelToZone(next);
  }

  public restAtAltar(): void {
    this.sound.unlock();
    this.playerDead = false;
    this.playerHp = this.playerMaxHp;
    this.playerFervour = this.playerMaxFervour;
    this.flasks = this.maxFlasks;
    this.invulnTimer = 0.8;
    for (const ally of this.allies) {
      ally.alive = true;
      ally.hp = ally.maxHp;
      ally.reviveTimer = 0;
    }
    this.spawnWorldEnemies();
    this.sound.playSanctuaryChime();
    this.spawnRing(this.playerX, this.playerZ, 0.5, 5.2, 0.65, '#f5cb6e', '†§*+');
    this.spawnFloatingText(this.playerX - 1.2, 3.4, this.playerZ, 'PENITENCIA RENOVADA †', '#f5cb6e', 1.25);
    this.addLog('Te arrodillas en el Reclinatorio. Matraces y Hermandad restaurados.');
    this.pushHud();
  }

  public resetAllBosses(): void {
    for (const b of this.bosses) {
      const isSec = b.id === 'escribar';
      b.x = b.spawnX;
      b.z = b.spawnZ;
      b.hp = isSec ? 0 : b.maxHp;
      b.stagger = 0;
      b.phase = 1;
      b.state = isSec ? 'dead' : 'idle';
      b.stateTimer = 1.4;
      b.attackCd = 2.0;
      b.defeated = isSec;
      b.phase2Triggered = false;
      b.phase3Triggered = false;
      b.light.visible = !isSec;
    }
    this.escribarSummoned = false;
    this.defeatedBossIds.clear();
    this.campaignCompleted = false;
    this.telegraphs.length = 0;
    this.projectiles.length = 0;
    this.sound.playBossRoar();
    this.addLog('† Los tres Guardianes del Milagro han resurgido en Cvstodia.');
    this.callbacks.onBanner?.('PENITENCIA RENACIDA', 'LAS TRES LLAGAS VUELVEN A SANGRAR', 'crimson');
    this.saveProgress();
    this.pushHud();
  }

  public respawnAtSanctuary(): void {
    // Respawn at the nearest Prie Dieu shrine in our giant Diablo world!
    let nearest = ALTAR_LOCATIONS[0];
    let bestD = Infinity;
    for (const alt of ALTAR_LOCATIONS) {
      const d = Math.hypot(this.playerX - alt.x, this.playerZ - alt.z);
      if (d < bestD) {
        bestD = d;
        nearest = alt;
      }
    }
    this.playerX = nearest.x + 3.5;
    this.playerZ = nearest.z + 2.0;
    this.repositionAlliesNearPlayer();
    this.restAtAltar();
    for (const b of this.bosses) {
      if (!b.defeated) {
        b.hp = b.maxHp;
        b.stagger = 0;
        b.phase = 1;
        b.phase2Triggered = false;
        b.phase3Triggered = false;
        b.x = b.spawnX;
        b.z = b.spawnZ;
        b.state = 'idle';
      }
    }
  }

  private repositionAlliesNearPlayer(): void {
    const offsets = [
      [-4.2, -1.8],
      [4.2, -1.6],
      [0.4, -4.4],
    ];
    let slot = 0;
    for (const a of this.allies) {
      if (a.role === this.activeHeroId) {
        a.x = this.playerX;
        a.z = this.playerZ;
      } else {
        const [ox, oz] = offsets[slot % offsets.length];
        slot++;
        a.x = this.playerX + ox;
        a.z = this.playerZ + oz;
      }
    }
  }

  private bindInput(): void {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const code = e.code;
      this.keys.add(code);

      if (this.pausedForModal) return;

      if (!this.gameStarted) {
        if (code === 'Enter' || code === 'Space') {
          this.beginPenitence();
        }
        return;
      }

      // Live 4-Hero Role Switching ([1] Penitente, [2] Crisanta, [3] Viridiana Sanadora, [4] Redento Tanque)
      if (code === 'Digit1') {
        this.switchActiveHero('penitent');
        return;
      } else if (code === 'Digit2') {
        this.switchActiveHero('crisanta');
        return;
      } else if (code === 'Digit3') {
        this.switchActiveHero('viridiana');
        return;
      } else if (code === 'Digit4') {
        this.switchActiveHero('redento');
        return;
      }

      if (this.playerDead) {
        if (code === 'KeyR' || code === 'Space' || code === 'Enter') {
          this.respawnAtSanctuary();
        }
        return;
      }

      if (code === 'Space') {
        e.preventDefault();
        this.requestCombatAction('dash');
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        this.requestCombatAction('lunge');
      } else if (code === 'KeyQ') {
        this.requestCombatAction('saeta');
      } else if (code === 'KeyE') {
        this.handleContextOrDebla();
      } else if (code === 'KeyR') {
        this.requestCombatAction('sigil');
      } else if (code === 'KeyX') {
        this.requestCombatAction('cantico');
      } else if (code === 'KeyB') {
        this.tryBloodPact();
      } else if (code === 'KeyG') {
        this.tryUltimateJudgment();
      } else if (code === 'KeyF') {
        this.tryDrinkBileFlask();
      } else if (code === 'KeyM') {
        this.toggleMount();
      } else if (code === 'KeyP') {
        this.toggleParty();
      } else if (code === 'KeyV') {
        this.cycleWeather();
      } else if (code === 'KeyK') {
        this.cycleBrightness();
      } else if (code === 'KeyT') {
        this.quickTravelZone();
      } else if (code === 'KeyU') {
        this.toggleDiabloAutomap();
      } else if (code === 'KeyN') {
        this.toggleMute();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('mousemove', (e) => {
      this.mouseScreenX = e.clientX;
      this.mouseScreenY = e.clientY;
      this.mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener('mousedown', (e) => {
      if (this.pausedForModal || !this.gameStarted || this.playerDead) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('#ui-layer button, .party-panel, .forge-modal, .lore-modal, .title-overlay')) return;
      this.sound.unlock();
      if (e.button === 0) {
        this.mouseDownLeft = true;
        this.requestCombatAction('attack');
      } else if (e.button === 2) {
        this.requestCombatAction('parry');
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseDownLeft = false;
        this.isChargingLmb = false;
        this.chargeHoldTime = 0;
      }
    });

    window.addEventListener('contextmenu', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.forge-modal')) {
        e.preventDefault();
      }
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (this.pausedForModal) return;
        this.targetCameraZoom = Math.max(13, Math.min(32, this.targetCameraZoom + e.deltaY * 0.012));
      },
      { passive: true }
    );
  }

  private getNearestAltar(): THREE.Vector3 | null {
    for (const ap of this.world.altarPositions) {
      if (Math.hypot(this.playerX - ap.x, this.playerZ - ap.z) < 4.2) return ap;
    }
    return null;
  }

  private getNearestNpc(): NpcDef | null {
    for (const npc of WORLD_NPCS) {
      if (Math.hypot(this.playerX - npc.x, this.playerZ - npc.z) < 4.4) return npc;
    }
    return null;
  }

  private getNearestRelic(): LoreRelicDef | null {
    for (const rel of LORE_RELICS) {
      if (this.collectedRelicIds.has(rel.id)) continue;
      if (Math.hypot(this.playerX - rel.x, this.playerZ - rel.z) < 3.8) return rel;
    }
    return null;
  }

  private getNearestChest(): DiabloChestDef | null {
    for (const ch of DIABLO_CHESTS) {
      if (this.openedChestIds.has(ch.id)) continue;
      if (Math.hypot(this.playerX - ch.x, this.playerZ - ch.z) < 4.2) return ch;
    }
    return null;
  }

  private getNearestShrine(): DiabloShrineDef | null {
    for (const sh of DIABLO_SHRINES) {
      if (this.usedShrineIds.has(sh.id)) continue;
      if (Math.hypot(this.playerX - sh.x, this.playerZ - sh.z) < 4.4) return sh;
    }
    return null;
  }

  private getActiveBoss(): BossEntity | null {
    const curZone = getZoneForPosition(this.playerX, this.playerZ);
    for (const b of this.bosses) {
      if (b.defeated) continue;
      const d = Math.hypot(this.playerX - b.arenaCenterX, this.playerZ - b.arenaCenterZ);
      if (b.zone === curZone && d < b.arenaRadius + 14) return b;
    }
    return null;
  }

  private getExecutableBoss(): BossEntity | null {
    for (const b of this.bosses) {
      if (b.defeated || b.state === 'dead') continue;
      const lowOrBroken = b.hp / b.maxHp <= 0.12 || b.state === 'staggered';
      if (lowOrBroken && Math.hypot(this.playerX - b.x, this.playerZ - b.z) < 11.5) return b;
    }
    return null;
  }

  private getExecutableEnemy(): EnemyEntity | null {
    for (const en of this.enemies) {
      if (!en.alive) continue;
      if (en.hp / en.maxHp <= 0.38 && Math.hypot(this.playerX - en.x, this.playerZ - en.z) < 7.4) {
        return en;
      }
    }
    return null;
  }

  private requestCombatAction(
    kind: 'attack' | 'dash' | 'parry' | 'lunge' | 'saeta' | 'debla' | 'sigil' | 'cantico'
  ): void {
    if (!this.tryExecuteCombatAction(kind)) {
      // Buffer action for 180ms so clicks/keypresses during recovery NEVER get dropped!
      this.bufferedAction = { kind, timer: 0.18 };
    }
  }

  private tryExecuteCombatAction(
    kind: 'attack' | 'dash' | 'parry' | 'lunge' | 'saeta' | 'debla' | 'sigil' | 'cantico'
  ): boolean {
    switch (kind) {
      case 'dash':
        return this.tryDash();
      case 'parry':
        return this.tryParry();
      case 'lunge':
        return this.tryChargedEstocada(1.0);
      case 'attack':
        return this.tryMeleeAttack();
      case 'saeta':
        return this.tryCastSaeta();
      case 'debla':
        this.tryCastDebla();
        return true;
      case 'sigil':
        return this.tryCastSigil();
      case 'cantico':
        return this.tryCastCantico();
    }
  }

  private handleContextOrDebla(): void {
    const execBoss = this.getExecutableBoss();
    if (execBoss) {
      this.executeBossFinisher(execBoss);
      return;
    }
    const execEnemy = this.getExecutableEnemy();
    if (execEnemy) {
      this.executeEliteEnemy(execEnemy);
      return;
    }
    const relic = this.getNearestRelic();
    if (relic) {
      this.collectRelic(relic);
      return;
    }
    const chest = this.getNearestChest();
    if (chest) {
      this.openChest(chest);
      return;
    }
    const shrine = this.getNearestShrine();
    if (shrine) {
      this.activateShrine(shrine);
      return;
    }
    const npc = this.getNearestNpc();
    if (npc) {
      this.interactWithNpc(npc);
      return;
    }
    const altar = this.getNearestAltar();
    if (altar) {
      this.restAtAltar();
      this.callbacks.onAltarOpen?.();
      return;
    }
    this.tryCastDebla();
  }

  private openChest(chest: DiabloChestDef): void {
    this.openedChestIds.add(chest.id);
    const cm = this.world.chestMeshes.get(chest.id);
    if (cm) {
      cm.lid.rotation.x = -0.95;
      cm.lid.position.set(0, 1.32, -0.46);
      cm.glow.visible = false;
    }
    const stats = this.getEffectiveStats();
    const reward = Math.round(chest.tears * stats.tearsMult);
    this.tears += reward;
    const heal = Math.round(this.playerMaxHp * 0.3);
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + heal);
    this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 45);
    this.ultimateCharge = Math.min(100, this.ultimateCharge + 22);
    this.sound.playSanctuaryChime();
    this.sound.playCathedralBell();
    const col = chest.tier === 'cursed' ? '#d4a3ff' : '#ffe078';
    this.spawnRing(chest.x, chest.z, 0.5, 5.8, 0.55, col, '¤*$†');
    this.spawnBurst(chest.x, 1.6, chest.z, 34, col, ['¤', '*', '§', '+', '†'], 8.5);
    this.spawnFloatingText(chest.x, 3.6, chest.z, `+${reward} LÁGRIMAS · +22% ULT ¤`, col, 1.3);
    this.addLog(`¤ Abres ${chest.name}: +${reward} Lágrimas, +${heal} HP y +22% Juicio.`);
    this.saveProgress();
    this.pushHud();
  }

  private activateShrine(shrine: DiabloShrineDef): void {
    this.usedShrineIds.add(shrine.id);
    const sm = this.world.shrineMeshes.get(shrine.id);
    if (sm) sm.crystal.visible = false;
    this.activeShrineBuff = {
      kind: shrine.kind,
      label: shrine.name,
      remaining: shrine.duration,
      color: shrine.color,
    };
    this.playerFervour = this.playerMaxFervour;
    this.sound.playDeblaBeam();
    this.sound.playSanctuaryChime();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
    this.spawnRing(shrine.x, shrine.z, 0.6, 8.5, 0.65, shrine.color, '▲†*+');
    this.spawnBurst(shrine.x, 2.2, shrine.z, 36, shrine.color, ['▲', '†', '*', '+'], 9.0);
    this.spawnFloatingText(shrine.x, 4.2, shrine.z, `${shrine.name.toUpperCase()} ▲`, shrine.color, 1.45);
    this.callbacks.onBanner?.(shrine.name.toUpperCase(), shrine.desc.toUpperCase(), 'gold');
    this.addLog(`▲ Bendición Diablo activada: ${shrine.name} (${shrine.desc}).`);
    this.saveProgress();
    this.pushHud();
  }

  private executeEliteEnemy(en: EnemyEntity): void {
    // Blink-step straight to weakened elite, cleave huge crimson X, siphon blood & fervour!
    this.spawnAfterimage(this.playerX, this.playerZ, '#ff4d4d', '†');
    this.playerX = en.x + (this.playerX < en.x ? -1.4 : 1.4);
    this.playerZ = en.z + 0.5;
    this.invulnTimer = 0.65;
    this.hitstopTimer = 0.095;
    this.shakeIntensity = 0.72;
    this.screenFlash = 0.25;
    this.screenFlashColor = '#ff3838';

    this.sound.playParryBell();
    this.sound.playChargedLunge();
    this.crossSlashes.push({ x: en.x, y: 1.8, z: en.z, size: 58, age: 0, maxAge: 0.42, color: '#ff3b3b' });
    this.spawnRing(en.x, en.z, 0.5, 6.2, 0.4, '#ff6868', '†*+');
    this.spawnBurst(en.x, 1.6, en.z, 32, '#ff3b3b', ['†', '#', '*', '/'], 9.5);

    en.alive = false;
    en.hp = 0;
    const bonusTears = Math.round((en.tearsReward + (en.isElite ? 600 : 250)) * this.getEffectiveStats().tearsMult);
    this.tears += bonusTears;
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + (en.isElite ? 380 : 240));
    this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 36);
    this.addStyle(en.isElite ? 320 : 220, 3, en.isElite ? 30 : 20);
    this.spawnFloatingText(en.x, 3.6, en.z, en.isElite ? 'CAMPEÓN EJECUTADO †' : 'EJECUCIÓN FULMINANTE †', '#ffe082', 1.45);
    this.addLog(`† Ejecutas a ${en.name} (+${bonusTears} Lágrimas).`);
    if (this.gameMode === 'story' && this.storyStep === 'ch1_purge_cypress' && (en.id.startsWith('road_') || en.zone === 'cypress_road')) {
      this.cypressPurgedCount++;
      this.reconcileStoryState(0.65);
    }
    this.saveProgress();
    this.pushHud();
  }

  private collectRelic(relic: LoreRelicDef): void {
    this.collectedRelicIds.add(relic.id);
    const shrine = this.world.relicShrines.get(relic.id);
    if (shrine) {
      shrine.group.visible = false;
      if (shrine.light) shrine.light.visible = false;
    }
    this.tears += 600;
    this.applyPlayerBuild(this.build);
    this.sound.playSanctuaryChime();
    this.sound.playCathedralBell();
    this.spawnRing(relic.x, relic.z, 0.5, 4.5, 0.55, relic.color, '†§*+');
    this.addLog(`† Reliquia hallada: ${relic.name} (${relic.bonusText}).`);
    this.saveProgress();
    this.callbacks.onRelicFound?.(relic);
    this.pushHud();
  }

  private interactWithNpc(npc: NpcDef): void {
    const dlg = getNpcDialogue(npc.id, this.defeatedBossIds, this.collectedRelicIds.size, this.tirsoGiftClaimed);
    if (dlg.grantFlask && !this.tirsoGiftClaimed) {
      this.tirsoGiftClaimed = true;
      this.applyPlayerBuild(this.build);
      this.flasks = this.maxFlasks;
      this.sound.playBileFlask();
      this.addLog('† Tirso te entrega un Matraz Biliar consagrado (+1 Matraz Máximo).');
    } else {
      this.sound.playSanctuaryChime();
    }

    let afterClose: (() => void) | undefined;
    // Story Mode NPC progression triggers (never overwrite dialogue modal!)
    if (this.gameMode === 'story') {
      if (npc.id === 'deogracias' && this.storyStep === 'ch1_talk_deogracias') {
        this.storyStep = 'ch1_purge_cypress';
        this.cypressPurgedCount = 0;
        this.tears += 400;
        this.addLog('† Capítulo I actualizado: Purga a los 3 Flagelantes del Camino de los Cipreses.');
      } else if (npc.id === 'tirso' && this.storyStep === 'ch3_talk_tirso') {
        this.storyStep = 'ch3_defeat_ten_piedad';
        this.addLog('† Capítulo III actualizado: Derrota a Ten Piedad en el Coliseo Este.');
        if (this.defeatedBossIds.has('ten_piedad')) {
          afterClose = () => {
            this.reconcileStoryState(0.15);
          };
        }
      }
    }

    this.saveProgress();
    this.callbacks.onDialogue?.(dlg, afterClose);
    this.pushHud();
  }

  private addLog(msg: string): void {
    this.combatLog.unshift(msg);
    if (this.combatLog.length > 5) this.combatLog.pop();
  }

  private healPartyMembers(
    flatAmount: number,
    percentMax = 0,
    reviveFallen = false,
    originX = this.playerX,
    originZ = this.playerZ,
    maxRange = 999
  ): number {
    this.syncActiveHeroFromPlayer();
    let healedCount = 0;
    for (const m of this.allies) {
      if (maxRange < 900 && Math.hypot(m.x - originX, m.z - originZ) > maxRange) continue;
      if (!m.alive) {
        if (!reviveFallen) continue;
        m.alive = true;
        m.reviveTimer = 0;
        m.hp = Math.round(m.maxHp * 0.65);
        healedCount++;
        this.spawnRing(m.x, m.z, 0.5, 4.6, 0.55, '#7ef2c2', '†+§*');
        this.spawnFloatingText(m.x, 4.0, m.z, `¡${m.name.toUpperCase()} REVIVIDO! †`, '#9cf8d2', 1.3);
        continue;
      }
      const amt = Math.round(flatAmount + m.maxHp * percentMax);
      if (amt <= 0) continue;
      const before = m.hp;
      m.hp = Math.min(m.maxHp, m.hp + amt);
      if (m.role === this.activeHeroId) {
        this.playerHp = m.hp;
      }
      if (m.hp > before) {
        healedCount++;
        this.spawnFloatingText(m.x - 1.1, 3.6, m.z, `+${m.hp - before} †`, '#7ef2c2', 1.05);
        this.spawnBurst(m.x, 1.6, m.z, 8, '#7ef2c2', ['+', '†', '*'], 4.2);
      }
    }
    return healedCount;
  }

  private tryMeleeAttack(): boolean {
    if (this.attackLockTimer > 0 || this.dashTimer > 0) return false;
    if (this.mounted) {
      this.mounted = false;
      this.targetCameraZoom = 21.5;
    }

    const roleDef = HERO_ROLES[this.activeHeroId];
    const stats = this.getEffectiveStats();
    let dx = this.aimWorldPos.x - this.playerX;
    let dz = this.aimWorldPos.z - this.playerZ;
    let aimAng = Math.atan2(dz, dx);

    // Subtle magnetic aim-assist toward nearest enemy/boss within ±42° of cursor!
    let bestSnapDist = this.activeHeroId === 'viridiana' ? 15.0 : 6.5;
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const ex = en.x - this.playerX;
      const ez = en.z - this.playerZ;
      const d = Math.hypot(ex, ez);
      if (d < bestSnapDist && d > 0.2) {
        const ang = Math.atan2(ez, ex);
        const diff = Math.abs(Math.atan2(Math.sin(ang - aimAng), Math.cos(ang - aimAng)));
        if (diff < 0.72) {
          bestSnapDist = d;
          aimAng = ang;
          dx = ex;
          dz = ez;
        }
      }
    }
    for (const b of this.bosses) {
      if (b.defeated || b.state === 'dead') continue;
      const bx = b.x - this.playerX;
      const bz = b.z - this.playerZ;
      const d = Math.hypot(bx, bz);
      if (d < (this.activeHeroId === 'viridiana' ? 18.0 : 8.5) && d > 0.2) {
        const ang = Math.atan2(bz, bx);
        const diff = Math.abs(Math.atan2(Math.sin(ang - aimAng), Math.cos(ang - aimAng)));
        if (diff < 0.72) {
          aimAng = ang;
          dx = bx;
          dz = bz;
        }
      }
    }

    this.playerAngle = Math.atan2(dx, dz);
    if (Math.abs(dx) > 0.15) this.playerFacingLeft = dx < 0;

    // VIRIDIANA (SANADORA) PRIMARY LMB: Ranged Sacred Incense Bolts + Splash Healing to Nearby Allies!
    if (this.activeHeroId === 'viridiana') {
      const step = this.comboStep;
      const isFinisher = step === 3;
      this.comboStep = (this.comboStep + 1) % 4;
      this.comboResetTimer = 1.2;
      this.attackLockTimer = (isFinisher ? 0.26 : 0.18) * roleDef.cadenceMult;
      this.swingAnimTimer = 0.22;

      this.sound.playSlash(isFinisher ? 2 : 1);
      const count = isFinisher ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : (i - 1) * 0.22;
        const a = aimAng + spread;
        this.projectiles.push({
          x: this.playerX + Math.cos(a) * 1.3,
          y: 1.6,
          z: this.playerZ + Math.sin(a) * 1.3,
          vx: Math.cos(a) * 24,
          vz: Math.sin(a) * 24,
          radius: isFinisher ? 1.6 : 1.3,
          damage: Math.round((isFinisher ? 145 : 105) * stats.damageMult),
          age: 0,
          maxAge: 0.95,
          owner: 'player',
          color: isFinisher ? '#7ef2c2' : '#ffe082',
          glyph: isFinisher ? '§' : '*',
          piercing: isFinisher,
          hitIds: new Set(),
        });
      }
      this.spawnBurst(this.playerX + Math.cos(aimAng) * 1.4, 1.8, this.playerZ + Math.sin(aimAng) * 1.4, 8, '#7ef2c2', ['+', '*', '§'], 5);
      // Every 2nd/4th Incense cast gently splashes Sacred Balm healing to nearby party members!
      if (step % 2 === 1) {
        this.healPartyMembers(isFinisher ? 78 : 42, 0, false, this.playerX, this.playerZ, 12.5);
        this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 7 * stats.fervourRegen);
      }
      return true;
    }

    const isRiposte = this.riposteWindow > 0;
    const step = this.comboStep;
    const isFinisher = step === 3;
    this.comboStep = (this.comboStep + 1) % 4;
    this.comboResetTimer = 1.15;
    // Role-tuned snappy cadence (Crisanta is 24% faster!)
    this.attackLockTimer = (isFinisher ? 0.25 : step === 2 ? 0.19 : 0.15) * roleDef.cadenceMult;
    this.swingAnimTimer = isFinisher ? 0.24 : 0.19;

    // Smooth micro-step forward into slash (bigger blink-step on Riposte/Finisher)
    if (isRiposte) {
      this.spawnAfterimage(this.playerX, this.playerZ, '#ffe699', '†');
    }
    const lungeStep = isRiposte ? 2.6 : isFinisher ? 1.35 : this.activeHeroId === 'crisanta' ? 0.72 : 0.55;
    const moved = this.resolveWorldBoundsAndCollisions(
      this.playerX + Math.cos(aimAng) * lungeStep,
      this.playerZ + Math.sin(aimAng) * lungeStep,
      0.75
    );
    this.playerX = moved.x;
    this.playerZ = moved.z;

    this.sound.playSlash(Math.min(2, step));

    const reachBonus = this.activeHeroId === 'redento' ? 1.5 : this.activeHeroId === 'crisanta' ? 0.5 : 0;
    const arcRadius = (isRiposte ? 6.2 : isFinisher ? 5.8 : step === 2 ? 5.0 : 4.5) + reachBonus;
    const arcColor = isRiposte
      ? '#fff2c2'
      : this.bloodPactTimer > 0
        ? '#ff3838'
        : this.activeHeroId === 'crisanta'
          ? '#ff5e7a'
          : this.activeHeroId === 'redento'
            ? '#ffb85c'
            : isFinisher
              ? '#ff5959'
              : '#e8dfd1';
    this.slashArcs.push({
      x: this.playerX,
      z: this.playerZ,
      angle: aimAng,
      arcSpread: (isFinisher ? 2.85 : step === 2 ? 2.25 : 1.85) + (this.activeHeroId === 'redento' ? 0.5 : 0),
      radius: arcRadius,
      age: 0,
      maxAge: 0.21,
      color: arcColor,
      direction: step % 2 === 0 ? 1 : -1,
    });
    // Crisanta draws a twin intersecting scarlet arc on every hit!
    if (this.activeHeroId === 'crisanta') {
      this.slashArcs.push({
        x: this.playerX,
        z: this.playerZ,
        angle: aimAng + 0.12,
        arcSpread: 1.75,
        radius: arcRadius * 0.85,
        age: 0,
        maxAge: 0.17,
        color: '#ffe0e6',
        direction: step % 2 === 0 ? -1 : 1,
      });
    }
    // Redento creates seismic shockwaves on 3rd & 4th hits!
    if (this.activeHeroId === 'redento' && step >= 2) {
      this.spawnRing(this.playerX + Math.cos(aimAng) * 2.5, this.playerZ + Math.sin(aimAng) * 2.5, 0.8, 7.6, 0.36, '#ffb85c', 'O#†*');
    }

    if (isFinisher) {
      this.spawnRing(this.playerX, this.playerZ, 0.7, 6.4, 0.32, arcColor, '†/+*');
      this.crossSlashes.push({
        x: this.playerX + Math.cos(aimAng) * 2.4,
        y: 1.6,
        z: this.playerZ + Math.sin(aimAng) * 2.4,
        size: 48,
        age: 0,
        maxAge: 0.3,
        color: arcColor,
      });
    }

    // Filo Sangriento (Blood Pact) shoots a piercing Crimson Blood Crescent Wave on EVERY slash!
    if (this.bloodPactTimer > 0) {
      this.projectiles.push({
        x: this.playerX + Math.cos(aimAng) * 1.4,
        y: 1.4,
        z: this.playerZ + Math.sin(aimAng) * 1.4,
        vx: Math.cos(aimAng) * 25,
        vz: Math.sin(aimAng) * 25,
        radius: 1.45,
        damage: Math.round(135 * stats.damageMult),
        age: 0,
        maxAge: 0.65,
        owner: 'player',
        color: '#ff3b3b',
        glyph: '»',
        piercing: true,
        hitIds: new Set(),
      });
    }

    const baseDmg = (isRiposte ? 420 : isFinisher ? 245 : step === 2 ? 145 : 108) * stats.damageMult;
    const stagMult = roleDef.staggerMult;
    const kbPower = this.activeHeroId === 'redento' ? 15 : isFinisher || isRiposte ? 13 : 7.5;
    let landedHit = false;
    let totalDealt = 0;
    const styleRank = this.getStyleTier().letter;
    const arcLightningOnCrit = styleRank === 'S' || styleRank === 'SS' || styleRank === 'SSS';

    for (const b of this.bosses) {
      if (b.defeated || b.state === 'dead') continue;
      const bdx = b.x - this.playerX;
      const bdz = b.z - this.playerZ;
      const bDist = Math.hypot(bdx, bdz);
      if (bDist < arcRadius + 3.8) {
        const angleToBoss = Math.atan2(bdz, bdx);
        const angDiff = Math.abs(Math.atan2(Math.sin(angleToBoss - aimAng), Math.cos(angleToBoss - aimAng)));
        if (angDiff < 1.45 || bDist < 4.6) {
          const isCrit = isRiposte || isFinisher || Math.random() < stats.critChance;
          const dmg = Math.round(baseDmg * (isCrit ? 1.68 : 1.0) * (0.92 + Math.random() * 0.16));
          this.damageBoss(b, dmg, isCrit, Math.round((isRiposte ? 30 : isFinisher ? 14 : step === 2 ? 7 : 4) * stagMult));
          if (isRiposte) {
            this.crossSlashes.push({ x: b.x, y: 2.6, z: b.z, size: 68, age: 0, maxAge: 0.42, color: '#ffe599' });
          }
          if (isCrit && arcLightningOnCrit) {
            this.spawnLightning(this.playerX, 1.8, this.playerZ, b.x, 2.8, b.z, '#ffcf66');
          }
          totalDealt += dmg;
          landedHit = true;
        }
      }
    }

    for (const en of this.enemies) {
      if (!en.alive) continue;
      if (Math.hypot(en.x - this.playerX, en.z - this.playerZ) < arcRadius + 1.6) {
        const isCrit = isRiposte || isFinisher || Math.random() < stats.critChance;
        const dmg = Math.round(baseDmg * (isCrit ? 1.68 : 1.0));
        this.damageEnemy(en, dmg, isCrit, kbPower);
        if (isRiposte) {
          this.crossSlashes.push({ x: en.x, y: 1.8, z: en.z, size: 54, age: 0, maxAge: 0.36, color: '#ffe599' });
        }
        totalDealt += dmg;
        landedHit = true;
      }
    }

    if (landedHit) {
      this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 10 * stats.fervourRegen);
      this.addStyle(isRiposte ? 170 : isFinisher ? 95 : 42, 1, isRiposte ? 14 : isFinisher ? 8 : 4);
      if ((this.bloodPactTimer > 0 || this.activeShrineBuff?.kind === 'blood') && totalDealt > 0) {
        const leech = Math.max(8, Math.round(totalDealt * 0.055));
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + leech);
      }
      this.sound.playHit(isRiposte || isFinisher);
      if (isRiposte) {
        this.riposteWindow = 0;
        this.hitstopTimer = 0.055;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
        this.screenFlash = 0.2;
        this.screenFlashColor = '#fff2c4';
        this.spawnRing(this.playerX, this.playerZ, 0.8, 7.2, 0.38, '#fff0c4', '†*+');
        this.spawnFloatingText(this.playerX + 1.2, 3.8, this.playerZ, 'CONTRAGOLPE FULMINANTE †', '#ffe599', 1.4);
      } else if (isFinisher) {
        this.hitstopTimer = 0.025;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
      }
    }
    return true;
  }

  private tryChargedEstocada(power: number): boolean {
    if (this.lungeCd > 0) return false;
    this.attackLockTimer = 0.16;
    this.dashTimer = 0;
    this.lungeCd = this.activeHeroId === 'crisanta' ? 1.55 : 2.0;
    if (this.mounted) {
      this.mounted = false;
      this.targetCameraZoom = 21.5;
    }

    const stats = this.getEffectiveStats();
    const roleDef = HERO_ROLES[this.activeHeroId];
    const dx = this.aimWorldPos.x - this.playerX;
    const dz = this.aimWorldPos.z - this.playerZ;
    const d = Math.hypot(dx, dz) || 1;
    const dirX = dx / d;
    const dirZ = dz / d;
    this.playerFacingLeft = dirX < 0;

    const startX = this.playerX;
    const startZ = this.playerZ;
    const dist = this.activeHeroId === 'crisanta' ? 14.5 : 7.5 + power * 4.5;
    const ghostCol = roleDef.accentColor;

    for (let i = 0; i < (this.activeHeroId === 'crisanta' ? 5 : 4); i++) {
      const f = i / 4;
      this.spawnAfterimage(startX + dirX * dist * f, startZ + dirZ * dist * f, ghostCol, '†');
    }

    const dest = this.resolveWorldBoundsAndCollisions(startX + dirX * dist, startZ + dirZ * dist, 0.75);
    this.playerX = dest.x;
    this.playerZ = dest.z;
    this.playerVelX = dirX * 9.5;
    this.playerVelZ = dirZ * 9.5;
    this.invulnTimer = 0.45;
    this.swingAnimTimer = 0.25;
    this.hitstopTimer = 0.04;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
    this.screenFlash = 0.16;
    this.screenFlashColor = ghostCol;

    this.sound.playChargedLunge();
    this.spawnRing(dest.x, dest.z, 0.7, 7.8, 0.4, ghostCol, '†=+*');
    this.crossSlashes.push({ x: dest.x, y: 1.8, z: dest.z, size: 64, age: 0, maxAge: 0.38, color: ghostCol });

    const label =
      this.activeHeroId === 'viridiana'
        ? 'PASO DE GRACIA † (+CURA)'
        : this.activeHeroId === 'crisanta'
          ? 'CORTE FANTASMA †'
          : this.activeHeroId === 'redento'
            ? 'CARGA DEL MÁRTIR †'
            : 'ESTOCADA DEL MILAGRO †';
    this.spawnFloatingText(dest.x + 1.2, 3.8, dest.z, label, ghostCol, 1.35);

    // Viridiana's Paso de Gracia heals allies along & around the path!
    if (this.activeHeroId === 'viridiana') {
      this.healPartyMembers(190, 0, false, dest.x, dest.z, 14);
    }

    const dmg = Math.round((330 + power * 240) * stats.damageMult);
    for (const b of this.bosses) {
      if (b.defeated || b.state === 'dead') continue;
      if (this.pointToSegDist(b.x, b.z, startX, startZ, dest.x, dest.z) < 5.0) {
        this.damageBoss(b, dmg, true, Math.round(24 * roleDef.staggerMult));
        this.addStyle(150, 2, 16);
      }
    }
    for (const en of this.enemies) {
      if (!en.alive) continue;
      if (this.pointToSegDist(en.x, en.z, startX, startZ, dest.x, dest.z) < 3.6) {
        this.damageEnemy(en, dmg, true, this.activeHeroId === 'redento' ? 22 : 16);
        this.addStyle(90, 1, 10);
      }
    }
    return true;
  }

  private pointToSegDist(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
    const vx = x2 - x1;
    const vz = z2 - z1;
    const len2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / len2));
    return Math.hypot(px - (x1 + vx * t), pz - (z1 + vz * t));
  }

  private tryBloodPact(): void {
    if (this.bloodPactCd > 0) return;
    const sacrifice = Math.round(this.playerMaxHp * 0.14);
    if (this.playerHp <= sacrifice + 40) {
      this.addLog('Tu sangre es demasiado débil para el Pacto.');
      return;
    }
    this.playerHp = Math.max(1, this.playerHp - sacrifice);
    this.syncActiveHeroFromPlayer();
    this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 68);
    this.bloodPactTimer = 8.5;
    this.bloodPactCd = 11.0;
    this.shakeIntensity = 0.45;
    this.screenFlash = 0.24;
    this.screenFlashColor = '#b8141c';
    this.sound.playBloodPact();
    this.spawnRing(this.playerX, this.playerZ, 0.5, 6.2, 0.45, '#ff3333', '†B*+');
    this.spawnBurst(this.playerX, 1.5, this.playerZ, 30, '#ff3838', ['†', 'B', ':', '*'], 7.5);
    this.spawnFloatingText(this.playerX - 1.2, 3.8, this.playerZ, 'FILO SANGRIENTO † (+68 FV)', '#ff5959', 1.3);
    this.addStyle(110, 0, 12);
    this.addLog('† Pacto de Sangre: Mea Culpa lanza ondas carmesí y drena vida.');
    this.pushHud();
  }

  private tryUltimateJudgment(): void {
    if (this.ultimateCharge < 100) {
      this.addLog(`Definitiva al ${Math.round(this.ultimateCharge)}% (carga peleando/sanando/parry).`);
      return;
    }
    this.ultimateCharge = 0;
    this.ultimateRainTimer = 1.55;
    this.ultimatePulseAcc = 0;
    this.invulnTimer = 1.65;
    this.shakeIntensity = 1.05;
    this.screenFlash = 0.36;
    this.screenFlashColor = this.activeHeroId === 'viridiana' ? '#b8ffe0' : '#fff0c4';
    this.sound.playUltimateJudgment();
    this.addStyle(250, 0, 0);

    if (this.activeHeroId === 'viridiana') {
      // VIRIDIANA ULTIMATE: Full Party 100% Heal + Revive ALL Fallen Heroes + Golden Sanctuary Beams!
      this.healPartyMembers(0, 1.0, true);
      this.spawnRing(this.playerX, this.playerZ, 1.0, 20.0, 0.85, '#7ef2c2', '+§†*');
      this.callbacks.onBanner?.('MILAGRO DE RESURRECCIÓN', 'VIRIDIANA SANA Y REVIVE AL 100% A TODA LA HERMANDAD', 'gold');
      this.addLog('† ¡MILAGRO DE RESURRECCIÓN! Toda la Hermandad restaurada al 100%.');
    } else {
      this.spawnRing(this.playerX, this.playerZ, 1.0, 18.0, 0.75, '#ffe082', '†§*#@');
      this.callbacks.onBanner?.('JUICIO DEL MILAGRO', 'SIETE COLUMNAS DE LUZ DESCIENDEN SOBRE CVSTODIA', 'gold');
      this.addLog('† ¡JUICIO DEL MILAGRO DESATADO!');
    }
    this.pushHud();
  }

  private spawnAfterimage(x: number, z: number, color: string, glyph = '†'): void {
    this.afterimages.push({
      x,
      z,
      facingLeft: this.playerFacingLeft,
      age: 0,
      maxAge: 0.42,
      color,
      glyph,
    });
  }

  private tryParry(): boolean {
    if (this.parryCd > 0) return false;
    this.attackLockTimer = 0;
    this.dashTimer = 0;
    const stats = this.getEffectiveStats();
    const roleBonus =
      this.activeHeroId === 'redento' ? 0.28 : this.activeHeroId === 'viridiana' ? 0.22 : this.activeHeroId === 'crisanta' ? 0.16 : 0;
    this.parryTimer = 0.42 + stats.parryBonus + roleBonus;
    this.parryCd = 0.72;
    this.sound.playSlash(2);
    this.spawnRing(this.playerX, this.playerZ, 0.4, 2.6, 0.25, HERO_ROLES[this.activeHeroId].accentColor, '()|+');
    return true;
  }

  private tryDash(): boolean {
    if (this.dashCharges <= 0 || this.dashTimer > 0.08) return false;

    // Instant animation cancel out of melee swing recovery!
    this.attackLockTimer = 0;
    this.swingAnimTimer = 0;
    this.dashCharges--;
    if (this.dashRechargeTimer <= 0) this.dashRechargeTimer = 0.82;

    // Check for Just-Dodge ("ESQUIVE MILAGROSO") through imminent danger!
    let imminentDanger = false;
    for (const pr of this.projectiles) {
      if (pr.owner === 'boss' && Math.hypot(pr.x - this.playerX, pr.z - this.playerZ) < 4.4) imminentDanger = true;
    }
    for (const tg of this.telegraphs) {
      if (tg.owner === 'boss' && tg.age / tg.duration > 0.56 && Math.hypot(tg.x - this.playerX, tg.z - this.playerZ) < tg.radius + 1.4) {
        imminentDanger = true;
      }
    }
    for (const b of this.bosses) {
      if (!b.defeated && b.state === 'lunge' && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 7.6) imminentDanger = true;
    }

    const move = this.getMoveVector();
    if (move.len > 0.05) {
      this.dashDirX = move.x;
      this.dashDirZ = move.z;
    } else {
      const dx = this.aimWorldPos.x - this.playerX;
      const dz = this.aimWorldPos.z - this.playerZ;
      const d = Math.hypot(dx, dz) || 1;
      this.dashDirX = dx / d;
      this.dashDirZ = dz / d;
    }
    if (Math.abs(this.dashDirX) > 0.1) this.playerFacingLeft = this.dashDirX < 0;

    this.spawnAfterimage(this.playerX, this.playerZ, imminentDanger ? '#ffe082' : '#d64545', imminentDanger ? '§' : '†');
    this.dashTimer = 0.19;
    this.invulnTimer = imminentDanger ? 0.54 : 0.36;
    this.dashCd = imminentDanger ? 0.25 : 0.4;
    this.playerVelX = this.dashDirX * 26;
    this.playerVelZ = this.dashDirZ * 26;

    if (imminentDanger) {
      this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges + 1); // Refund dash on Just-Dodge!
      this.slowMoTimer = 0.28;
      this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 26);
      this.addStyle(160, 0, 16);
      this.sound.playJustDodge();
      this.screenFlash = 0.18;
      this.screenFlashColor = '#ffe9a8';
      this.spawnRing(this.playerX, this.playerZ, 0.6, 6.2, 0.36, '#ffe082', '§*+');
      this.spawnFloatingText(this.playerX - 1.2, 3.6, this.playerZ, 'ESQUIVE MILAGROSO †', '#ffe082', 1.3);
      for (const en of this.enemies) {
        if (en.alive && Math.hypot(en.x - this.playerX, en.z - this.playerZ) < 6.4) {
          this.damageEnemy(en, Math.round(145 * this.getEffectiveStats().damageMult), true, 12);
        }
      }
    } else {
      this.sound.playDash();
    }
    this.spawnBurst(this.playerX, 1.0, this.playerZ, 12, '#c73c3c', ['/', '\\', '†', '.'], 4.5);
    return true;
  }

  private tryCastSaeta(): boolean {
    if (this.saetaCd > 0 || this.playerFervour < 18) return false;
    const stats = this.getEffectiveStats();
    this.playerFervour -= 18;
    this.saetaCd = 1.15;

    const dx = this.aimWorldPos.x - this.playerX;
    const dz = this.aimWorldPos.z - this.playerZ;
    const d = Math.hypot(dx, dz) || 1;
    const baseAng = Math.atan2(dz, dx);
    this.playerAngle = Math.atan2(dx, dz);

    if (this.activeHeroId === 'viridiana') {
      // VIRIDIANA [Q] ORBE DE BÁLSAMO: heals every ally near the beam (+260 HP) & pierces enemies!
      const tx = this.playerX + (dx / d) * 18;
      const tz = this.playerZ + (dz / d) * 18;
      this.spawnLightning(this.playerX, 1.8, this.playerZ, tx, 1.8, tz, '#7ef2c2');
      for (const m of this.allies) {
        if (!m.alive) continue;
        if (this.pointToSegDist(m.x, m.z, this.playerX, this.playerZ, tx, tz) < 5.2) {
          this.healPartyMembers(260, 0, false, m.x, m.z, 2.0);
        }
      }
      this.projectiles.push({
        x: this.playerX + (dx / d) * 1.1,
        y: 1.5,
        z: this.playerZ + (dz / d) * 1.1,
        vx: (dx / d) * 26,
        vz: (dz / d) * 26,
        radius: 1.8,
        damage: Math.round(180 * stats.damageMult),
        age: 0,
        maxAge: 1.2,
        owner: 'player',
        color: '#7ef2c2',
        glyph: '+',
        piercing: true,
        hitIds: new Set(),
      });
      this.sound.playSanctuaryChime();
      this.addLog('† Viridiana lanza Orbe de Bálsamo (+260 HP a aliados en línea).');
      return true;
    }

    if (this.activeHeroId === 'crisanta') {
      // CRISANTA [Q] TRÍADA CARMESÍ: 3-lance crimson fan!
      for (const off of [-0.22, 0, 0.22]) {
        const a = baseAng + off;
        this.projectiles.push({
          x: this.playerX + Math.cos(a) * 1.1,
          y: 1.4,
          z: this.playerZ + Math.sin(a) * 1.1,
          vx: Math.cos(a) * 30,
          vz: Math.sin(a) * 30,
          radius: 1.35,
          damage: Math.round(165 * stats.damageMult),
          age: 0,
          maxAge: 1.25,
          owner: 'player',
          color: '#ff5274',
          glyph: '†',
          piercing: true,
          hitIds: new Set(),
        });
      }
      this.sound.playSlash(2);
      return true;
    }

    if (this.activeHeroId === 'redento') {
      // REDENTO [Q] CADENA DE MARTIRIO: stunning golden lightning chain!
      const tx = this.playerX + (dx / d) * 15;
      const tz = this.playerZ + (dz / d) * 15;
      this.spawnLightning(this.playerX, 2.0, this.playerZ, tx, 2.0, tz, '#ffb85c');
      this.spawnRing(tx, tz, 0.8, 6.2, 0.45, '#ffb85c', 'O†*');
      const dmg = Math.round(240 * stats.damageMult);
      for (const b of this.bosses) {
        if (!b.defeated && this.pointToSegDist(b.x, b.z, this.playerX, this.playerZ, tx, tz) < 5.5) {
          this.damageBoss(b, dmg, true, 22);
        }
      }
      for (const en of this.enemies) {
        if (en.alive && this.pointToSegDist(en.x, en.z, this.playerX, this.playerZ, tx, tz) < 4.5) {
          this.damageEnemy(en, dmg, true, 12);
          en.hitStun = 0.8;
        }
      }
      this.sound.playParryBell();
      return true;
    }

    this.projectiles.push({
      x: this.playerX + (dx / d) * 1.1,
      y: 1.4,
      z: this.playerZ + (dz / d) * 1.1,
      vx: (dx / d) * 28,
      vz: (dz / d) * 28,
      radius: 1.5,
      damage: Math.round(225 * stats.damageMult),
      age: 0,
      maxAge: 1.45,
      owner: 'player',
      color: '#ff5252',
      glyph: '¤',
      piercing: true,
      hitIds: new Set(),
    });
    this.sound.playSlash(2);
    this.spawnBurst(this.playerX, 1.4, this.playerZ, 10, '#ff6e6e', ['*', '+', '†'], 5);
    return true;
  }

  private tryCastDebla(): void {
    if (this.deblaCd > 0 || this.playerFervour < 34) return;
    const stats = this.getEffectiveStats();
    this.playerFervour -= 34;
    this.deblaCd = this.activeHeroId === 'viridiana' ? 3.8 : 4.2;

    // VIRIDIANA [E] GRAN CURA (BENDICIÓN DE LA HERMANDAD): Massive Team Heal + Revives Fallen Allies!
    if (this.activeHeroId === 'viridiana') {
      this.healPartyMembers(240, 0.42, true);
      this.verticalBeams.push({
        x: this.playerX,
        z: this.playerZ,
        radius: 5.5,
        age: 0,
        maxAge: 0.9,
        color: '#7ef2c2',
        crossWidth: 7.5,
      });
      this.spawnRing(this.playerX, this.playerZ, 1.0, 14.5, 0.65, '#7ef2c2', '+§†*');
      this.sound.playSanctuaryChime();
      this.sound.playCathedralBell();
      this.addStyle(140, 0, 14);
      this.addLog('† Viridiana: GRAN CURA (+42% HP y resurrección a toda la Hermandad).');
      this.pushHud();
      return;
    }

    const tx = this.aimWorldPos.x;
    const tz = this.aimWorldPos.z;
    const beamCol = this.activeHeroId === 'crisanta' ? '#ff6b8b' : this.activeHeroId === 'redento' ? '#ffbe66' : '#e8f4ff';
    this.verticalBeams.push({
      x: tx,
      z: tz,
      radius: this.activeHeroId === 'redento' ? 5.6 : 4.0,
      age: 0,
      maxAge: 0.78,
      color: beamCol,
      crossWidth: 5.5,
    });
    this.spawnRing(tx, tz, 0.8, this.activeHeroId === 'redento' ? 9.5 : 6.8, 0.55, beamCol, '|†*+');
    this.spawnBurst(tx, 1.6, tz, 28, beamCol, ['†', '*', '+', '|', ':'], 8.5);
    if (this.activeHeroId === 'crisanta') {
      this.crossSlashes.push({ x: tx, y: 2.2, z: tz, size: 78, age: 0, maxAge: 0.45, color: '#ff4d6d' });
    }
    this.sound.playDeblaBeam();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
    this.screenFlash = 0.2;
    this.screenFlashColor = beamCol;

    const dmg = Math.round((this.activeHeroId === 'crisanta' ? 560 : 480) * stats.damageMult);
    const stag = this.activeHeroId === 'redento' ? 34 : 16;
    const hitR = this.activeHeroId === 'redento' ? 9.2 : 7.4;
    for (const b of this.bosses) {
      if (!b.defeated && Math.hypot(b.x - tx, b.z - tz) < hitR) {
        this.damageBoss(b, dmg, true, stag);
      }
    }
    for (const en of this.enemies) {
      if (en.alive && Math.hypot(en.x - tx, en.z - tz) < hitR - 1.5) {
        this.damageEnemy(en, dmg, true, this.activeHeroId === 'redento' ? 18 : 10);
      }
    }
    this.addLog(
      this.activeHeroId === 'redento'
        ? '† Redento: Juicio de la Rueda quiebra la postura enemiga.'
        : this.activeHeroId === 'crisanta'
          ? '† Crisanta: Tormenta de Agonía desgarra el área.'
          : '† Plegaria: Debla de las Luces desciende del cielo.'
    );
  }

  private tryCastSigil(): boolean {
    if (this.sigilCd > 0 || this.playerFervour < 28) return false;
    const stats = this.getEffectiveStats();
    this.playerFervour -= 28;
    this.sigilCd = 7.2;
    const isHealer = this.activeHeroId === 'viridiana';

    this.telegraphs.push({
      id: this.telegraphIdSeq++,
      x: this.playerX,
      z: this.playerZ,
      radius: isHealer ? 7.6 : 5.4,
      age: 0,
      duration: isHealer ? 7.5 : 5.4,
      color: isHealer ? '#7ef2c2' : this.activeHeroId === 'crisanta' ? '#ff6b8b' : '#f5c451',
      kind: 'sacred_sigil',
      triggered: false,
      damage: Math.round(55 * stats.damageMult),
      owner: 'player',
    });
    if (isHealer) this.healPartyMembers(120, 0, false, this.playerX, this.playerZ, 9.0);
    this.sound.playSanctuaryChime();
    this.spawnBurst(this.playerX, 0.5, this.playerZ, 22, isHealer ? '#7ef2c2' : '#ffd269', ['*', '+', '§', '†'], 4.8);
    this.addLog(
      isHealer
        ? '§ Santuario de Viridiana: gran círculo sagrado de sanación continua.'
        : '§ Consagración del Incensario: sigilo dorado trazado.'
    );
    return true;
  }

  private tryCastCantico(): boolean {
    if (this.canticoCd > 0 || this.playerFervour < 30) return false;
    const stats = this.getEffectiveStats();
    this.playerFervour -= 30;
    this.canticoCd = 5.6;

    if (this.activeHeroId === 'viridiana') {
      // VIRIDIANA [X] NOVA DE LUZ: heals ALL allies + blasts & pushes enemies back!
      this.healPartyMembers(210, 0.14, false);
      this.spawnRing(this.playerX, this.playerZ, 1.0, 12.0, 0.55, '#7ef2c2', '+§*†');
      const dmg = Math.round(230 * stats.damageMult);
      for (const en of this.enemies) {
        if (en.alive && Math.hypot(en.x - this.playerX, en.z - this.playerZ) < 11.5) {
          this.damageEnemy(en, dmg, true, 18);
        }
      }
      for (const b of this.bosses) {
        if (!b.defeated && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 12.5) {
          this.damageBoss(b, dmg, true, 12);
        }
      }
      this.sound.playDeblaBeam();
      this.addLog('† Viridiana: Nova de Luz purificadora sana a la Hermandad.');
      return true;
    }

    const count = this.activeHeroId === 'crisanta' ? 12 : 10;
    const dmg = Math.round(210 * stats.damageMult);
    const mainCol = this.activeHeroId === 'crisanta' ? '#ff5274' : this.activeHeroId === 'redento' ? '#ffb85c' : '#ffd266';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + this.elapsedTime * 0.5;
      this.projectiles.push({
        x: this.playerX + Math.cos(a) * 1.2,
        y: 1.5,
        z: this.playerZ + Math.sin(a) * 1.2,
        vx: Math.cos(a) * 20,
        vz: Math.sin(a) * 20,
        radius: 1.4,
        damage: dmg,
        age: 0,
        maxAge: 1.15,
        owner: 'player',
        color: i % 2 === 0 ? mainCol : '#ff6b4a',
        glyph: i % 2 === 0 ? '§' : '†',
        piercing: true,
        hitIds: new Set(),
      });
    }
    this.spawnRing(this.playerX, this.playerZ, 0.8, 9.6, 0.45, mainCol, '§†*+');
    this.sound.playDeblaBeam();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
    this.addLog('¤ Plegaria radial desatada en cruz.');
    return true;
  }

  private tryDrinkBileFlask(): void {
    if (this.flasks <= 0 || this.playerHp >= this.playerMaxHp) return;
    this.flasks--;
    const heal = Math.round(this.playerMaxHp * 0.48);
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + heal);
    this.syncActiveHeroFromPlayer();
    if (this.activeHeroId === 'viridiana') {
      this.healPartyMembers(0, 0.22, false, this.playerX, this.playerZ, 16);
    }
    this.sound.playBileFlask();
    this.spawnRing(this.playerX, this.playerZ, 0.5, 3.4, 0.42, '#e04040', '+†*.');
    this.spawnBurst(this.playerX, 1.4, this.playerZ, 22, '#ff4d4d', ['+', '†', ':', '.'], 5.2);
    this.spawnFloatingText(this.playerX - 1.3, 3.5, this.playerZ, `+${heal} HP`, '#ff6b6b', 1.2);
    this.addLog(
      this.activeHeroId === 'viridiana'
        ? `Viridiana comparte un Matraz Biliar (+${heal} HP y +22% a la Hermandad).`
        : `Rompes un Matraz Biliar (+${heal} HP).`
    );
    this.pushHud();
  }

  private executeBossFinisher(boss: BossEntity): void {
    boss.state = 'dead';
    boss.defeated = true;
    boss.hp = 0;
    boss.light.visible = false;
    this.defeatedBossIds.add(boss.id);

    const stats = this.getEffectiveStats();
    const reward = Math.round(boss.tearsReward * stats.tearsMult);
    this.tears += reward;
    this.playerLevel++;
    this.applyPlayerBuild(this.build);

    this.hitstopTimer = 0.14;
    this.shakeIntensity = 1.2;
    this.screenFlash = 0.42;
    this.screenFlashColor = '#fff2d6';

    this.sound.playDeblaBeam();
    this.sound.playCathedralBell();

    for (let i = -1; i <= 1; i++) {
      this.verticalBeams.push({
        x: boss.x + i * 2.4,
        z: boss.z,
        radius: 4.5,
        age: 0,
        maxAge: 1.35,
        color: i === 0 ? '#ffffff' : '#ff9f43',
        crossWidth: 7.5,
      });
    }
    this.spawnRing(boss.x, boss.z, 1.0, 18.0, 0.95, '#ffdf9e', '†§*#@');
    this.spawnBurst(boss.x, 3.5, boss.z, 85, '#ff6b4a', ['†', '#', '@', '*', '^', 'V'], 14);
    this.spawnFloatingText(boss.x, 6.2, boss.z, 'EJECUCIÓN PERFECTA †', '#fff0c4', 1.65);

    if (boss.id === 'escribar') {
      this.escribarDefeated = true;
      this.build.materialId = 'miracle_ascendant';
      this.applyPlayerBuild(this.build);
      this.addLog('† ¡ESCRIBAR HA CAÍDO! Material Supremo desbloqueado: †§. Milagro (+15000 Lágrimas).');

      if (this.gameMode === 'story') {
        this.reconcileStoryState(0.85);
      } else {
        this.callbacks.onBanner?.(
          'SEÑOR DE CVSTODIA',
          'ESCRIBAR ABATIDO · MATERIAL SUPREMO «†§. MILAGRO» FORJADO',
          'gold'
        );
      }
    } else {
      const coreDefeated = (['seraph', 'charred_lady', 'ten_piedad'] as BossId[]).filter((id) =>
        this.defeatedBossIds.has(id)
      ).length;

      if (coreDefeated >= 3 && !this.campaignCompleted) {
        this.campaignCompleted = true;
        this.tears += 10000;
        this.addLog('† ¡LAS TRES LLAGAS HAN SIDO SELLADAS! Escribar desciende sobre el Atrio.');
        this.callbacks.onBanner?.(
          'PENITENCIA CUMPLIDA',
          'EL SILENCIO DEL MILAGRO REINA · JEFE SECRETO DESBLOQUEADO',
          'gold'
        );
      } else {
        this.addLog(`† ${boss.name} HA CAÍDO (+${reward} Lágrimas · +10% Bendición de Llaga).`);
        this.callbacks.onBanner?.(
          'EXEMPLARIS EXCOMUNICATIONIS',
          `${boss.name} HA CAÍDO · ${coreDefeated}/3 LLAGAS SELLADAS`,
          'gold'
        );
      }

      // Trigger race-free Story Mode chapter progression / moral choice!
      if (this.gameMode === 'story') {
        this.reconcileStoryState(0.95);
      }
    }
    this.addStyle(320, 1, 30);
    this.saveProgress();
    this.pushHud();
  }

  private damageBoss(boss: BossEntity, dmg: number, isCrit: boolean, staggerGain: number): void {
    if (boss.defeated || boss.state === 'dead') return;
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.flash = 1.0;
    boss.stagger = Math.min(boss.maxStagger, boss.stagger + staggerGain);

    this.spawnFloatingText(
      boss.x + (Math.random() - 0.5) * 3.5,
      4.8 + Math.random() * 1.8,
      boss.z + (Math.random() - 0.5) * 3.5,
      isCrit ? `${dmg}†` : `${dmg}`,
      isCrit ? '#ffe17d' : '#f2ece4',
      isCrit ? 1.35 : 1.0
    );
    this.spawnBurst(boss.x, 2.8, boss.z, isCrit ? 14 : 7, '#e8523f', ['*', ':', '.', '^'], 6.5);

    const hpPct = boss.hp / boss.maxHp;
    if (hpPct <= 0.6 && !boss.phase2Triggered) {
      boss.phase2Triggered = true;
      boss.phase = 2;
      this.sound.playBossRoar();
      this.shakeIntensity = 0.85;
      this.spawnRing(boss.x, boss.z, 1.5, 16, 0.8, '#ff5959', '†#*^');

      if (boss.id === 'seraph') {
        this.weather = 'blood_storm';
        this.sound.setWeather('blood_storm');
        this.addEnemy(`s_add_a_${Date.now()}`, 'flagellant', 'Flagelante', boss.x - 8, boss.z + 5, 400, 220);
        this.addEnemy(`s_add_b_${Date.now()}`, 'flagellant', 'Flagelante', boss.x + 8, boss.z + 5, 400, 220);
        this.callbacks.onBanner?.('FASE II — LLUVIA DE SANGRE', 'EL SERAFÍN CONVOCA FLAGELANTES', 'crimson');
      } else if (boss.id === 'charred_lady') {
        this.addEnemy(`c_add_a_${Date.now()}`, 'wax_acolyte', 'Acólito de Cera', boss.x - 7, boss.z + 6, 380, 260);
        this.addEnemy(`c_add_b_${Date.now()}`, 'wax_acolyte', 'Acólito de Cera', boss.x + 7, boss.z + 6, 380, 260);
        this.callbacks.onBanner?.('FASE II — LÁGRIMAS DE CERA', 'EL OSARIO ARDE EN ORO FUNDIDO', 'gold');
      } else {
        this.addEnemy(`t_add_a_${Date.now()}`, 'thorn_knight', 'Caballero de Espina', boss.x - 7, boss.z + 6, 560, 340);
        this.callbacks.onBanner?.('FASE II — RAÍCES SANGRANTES', 'TEN PIEDAD DESGARRA EL COLISEO', 'crimson');
      }
    } else if (hpPct <= 0.3 && !boss.phase3Triggered) {
      boss.phase3Triggered = true;
      boss.phase = 3;
      this.sound.playBossRoar();
      this.sound.playCathedralBell();
      this.shakeIntensity = 0.95;
      this.spawnRing(boss.x, boss.z, 1.5, 18, 0.9, '#ffd066', '†§@#');
      this.callbacks.onBanner?.('FASE III — EL MILAGRO DOLOROSO', `${boss.name} DESATA SU FURIA FINAL`, 'gold');
    }

    if (boss.stagger >= boss.maxStagger && boss.state !== 'staggered' && boss.hp > 0) {
      boss.state = 'staggered';
      boss.stateTimer = 5.5;
      boss.stagger = 0;
      this.sound.playCathedralBell();
      this.spawnFloatingText(boss.x, 6.2, boss.z, 'QUEBRANTADO!', '#ffd875', 1.45);
      this.addLog(`† ${boss.name} cae quebrantado — ¡acércate y pulsa [E]!`);
    }

    if (boss.hp <= 0) {
      this.executeBossFinisher(boss);
    }
  }

  private damageEnemy(en: EnemyEntity, dmg: number, isCrit: boolean, knockback = 5.5): void {
    en.hp -= dmg;
    en.flash = 1.0;
    // Physical hit-reaction: crisp knockback + brief hitstun so enemies stagger realistically!
    const kdx = en.x - this.playerX;
    const kdz = en.z - this.playerZ;
    const kd = Math.hypot(kdx, kdz) || 1;
    const kbResist = en.isElite ? 0.35 : 1.0;
    en.kbVx += (kdx / kd) * knockback * kbResist;
    en.kbVz += (kdz / kd) * knockback * kbResist;
    en.hitStun = Math.max(en.hitStun, en.isElite ? 0.08 : 0.24);
    this.spawnFloatingText(en.x, 2.8, en.z, isCrit ? `${dmg}†` : `${dmg}`, isCrit ? '#ffe17d' : '#f2ece4', isCrit ? 1.2 : 0.95);
    this.spawnBurst(en.x, 1.4, en.z, 9, '#d94848', ['*', ':', '.'], 5);
    if (en.hp <= 0) {
      en.alive = false;
      const reward = Math.round(en.tearsReward * this.getEffectiveStats().tearsMult);
      this.tears += reward;
      this.spawnBurst(en.x, 1.4, en.z, 20, '#ff684a', ['†', '*', '#', '.'], 6.5);
      this.spawnFloatingText(en.x, 3.0, en.z, `+${reward} Lágrimas`, '#f2c96b', 1.05);

      if (en.isElite) {
        this.addStyle(280, 2, 26);
        this.spawnRing(en.x, en.z, 0.6, 7.5, 0.55, '#ffe078', '★†*+');
        this.addLog(`★ ¡Campeón abatido: ${en.name} (+${reward} Lágrimas · +26% Juicio)!`);
      }

      // Chapter I Story Trigger: Purging the 3 Flagellants on Camino de los Cipreses!
      if (this.gameMode === 'story' && this.storyStep === 'ch1_purge_cypress' && (en.id.startsWith('road_') || en.zone === 'cypress_road')) {
        this.cypressPurgedCount++;
        this.addLog(`† Flagelantes purgados en el Camino: ${Math.min(3, this.cypressPurgedCount)}/3.`);
        this.reconcileStoryState(0.65);
      }
    }
  }

  private damagePlayer(rawDmg: number, sourceX: number, sourceZ: number, parryable = true): void {
    if (this.playerDead || !this.gameStarted) return;

    if (parryable && this.parryTimer > 0) {
      this.parryTimer = 0;
      this.riposteWindow = 2.0;
      this.invulnTimer = 0.55;
      this.hitstopTimer = 0.085;
      this.shakeIntensity = 0.65;
      this.screenFlash = 0.24;
      this.screenFlashColor = '#fff3cf';
      this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 32);

      this.sound.playParryBell();
      this.addStyle(180, 0, 18);
      this.spawnRing(this.playerX, this.playerZ, 0.5, 8.2, 0.45, '#fff6d6', '†*+|');
      this.spawnBurst(this.playerX, 1.5, this.playerZ, 26, '#ffe599', ['*', '+', '†', '|'], 9);
      if (this.activeHeroId === 'viridiana') {
        this.healPartyMembers(125, 0, false, this.playerX, this.playerZ, 18);
        this.spawnFloatingText(this.playerX + 1.2, 3.6, this.playerZ, 'ESCUDO SANADOR † (+125 HP)', '#7ef2c2', 1.4);
        this.addLog('† Escudo de Viridiana: Parry Perfecto sana +125 HP a la Hermandad.');
      } else {
        this.spawnFloatingText(this.playerX + 1.2, 3.6, this.playerZ, 'PARRY PERFECTO †', '#fff0b3', 1.45);
        this.addLog('† ¡Parry perfecto! Ventana de Contragolpe abierta.');
      }

      for (const b of this.bosses) {
        if (!b.defeated && Math.hypot(b.x - sourceX, b.z - sourceZ) < 14) {
          b.stagger = Math.min(b.maxStagger, b.stagger + 28);
        }
      }
      return;
    }

    if (this.invulnTimer > 0) return;

    const stats = this.getEffectiveStats();
    const dmg = Math.max(12, Math.round(rawDmg / stats.defenseMult));
    this.playerHp = Math.max(0, this.playerHp - dmg);
    this.syncActiveHeroFromPlayer();
    this.styleScore = Math.max(0, this.styleScore - 220);
    this.comboHits = 0;
    this.invulnTimer = 0.42;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
    this.screenFlash = 0.22;
    this.screenFlashColor = '#a81818';
    this.sound.playHit(true);

    this.spawnFloatingText(this.playerX + 1.35, 3.6, this.playerZ, `-${dmg}`, '#ff5c5c', 1.15);
    this.spawnBurst(this.playerX, 1.3, this.playerZ, 12, '#cf2a2a', ['*', ':', '.'], 5);

    if (this.playerHp <= 0) {
      this.playerDead = true;
      this.syncActiveHeroFromPlayer();
      const anyLiving = this.allies.some((a) => a.role !== this.activeHeroId && a.alive);
      this.sound.playCathedralBell();
      this.addLog(
        anyLiving
          ? `† ${HERO_ROLES[this.activeHeroId].name} ha caído. Pulsa [1-4] para cambiar a un aliado vivo (Viridiana [3] puede revivir) o [R] Reclinatorio.`
          : '† Has caído en penitencia. Pulsa [R] para despertar en el Reclinatorio.'
      );
      this.callbacks.onBanner?.(
        'MORS PENITENTIAE',
        anyLiving
          ? 'PULSA [1-4] PARA CAMBIAR DE HÉROE O [R] RECLINATORIO'
          : 'PULSA [R] PARA DESPERTAR EN EL RECLINATORIO',
        'crimson'
      );
      this.pushHud();
    }
  }

  private getMoveVector(): { x: number; z: number; len: number } {
    let x = 0;
    let z = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    const len = Math.hypot(x, z);
    if (len > 0) {
      x /= len;
      z /= len;
    }
    return { x, z, len };
  }

  private resolveWorldBoundsAndCollisions(x: number, z: number, radius = 0.7): { x: number; z: number } {
    let nx = Math.max(WORLD_BOUNDS.minX + 2, Math.min(WORLD_BOUNDS.maxX - 2, x));
    let nz = Math.max(WORLD_BOUNDS.minZ + 2, Math.min(WORLD_BOUNDS.maxZ - 2, z));

    // Ash River crossing constraint (z in [39.2, 46.8] and |x| < 52 requires Puente del Calvario |x| <= 6.2)
    if (nz > 39.2 && nz < 46.8 && Math.abs(nx) < 52 && Math.abs(nx) > 6.2) {
      if (Math.abs(nz - 39.2) < Math.abs(nz - 46.8)) nz = 39.2;
      else nz = 46.8;
    }

    for (const c of this.world.colliders) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = radius + c.r;
      if (dist < minD && dist > 0.001) {
        const push = (minD - dist) / dist;
        nx += dx * push;
        nz += dz * push;
      }
    }
    return { x: nx, z: nz };
  }

  private update(rawDt: number): void {
    if (this.pausedForModal) return;

    // Brief cinematic time-dilation on Esquive Milagroso (Just-Dodge)!
    let dt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      dt = rawDt * 0.36;
    }

    this.elapsedTime += dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      return;
    }

    // Tick queued Story Mode transition cleanly ONLY when active & unpaused (never collides with modals!)
    if (this.pendingStoryEvent && this.gameStarted && !this.playerDead) {
      this.pendingStoryEvent.delay -= rawDt;
      if (this.pendingStoryEvent.delay <= 0) {
        const run = this.pendingStoryEvent.run;
        this.pendingStoryEvent = null;
        run();
        if (this.pausedForModal) return;
      }
    }

    // Active Diablo Buff Shrine countdown
    if (this.activeShrineBuff) {
      this.activeShrineBuff.remaining = Math.max(0, this.activeShrineBuff.remaining - dt);
      if (this.activeShrineBuff.remaining <= 0) {
        this.addLog(`▲ La bendición de ${this.activeShrineBuff.label} se desvanece.`);
        this.activeShrineBuff = null;
      }
    }

    // Style rank decay & Charged LMB buildup & Blood Pact & Ultimate Judgment barrage
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer = Math.max(0, this.comboDecayTimer - dt);
    } else {
      this.styleScore = Math.max(0, this.styleScore - dt * 115);
      if (this.styleScore === 0) this.comboHits = 0;
    }
    if (this.isChargingLmb && this.gameStarted && !this.playerDead) {
      this.chargeHoldTime += rawDt;
    }
    this.bloodPactTimer = Math.max(0, this.bloodPactTimer - dt);
    this.bloodPactCd = Math.max(0, this.bloodPactCd - dt);

    if (this.ultimateRainTimer > 0) {
      this.ultimateRainTimer = Math.max(0, this.ultimateRainTimer - dt);
      this.ultimatePulseAcc += dt;
      if (this.ultimatePulseAcc >= 0.21) {
        this.ultimatePulseAcc -= 0.21;
        const activeB = this.getActiveBoss();
        const tx = activeB ? activeB.x + (Math.random() - 0.5) * 6 : this.playerX + (Math.random() - 0.5) * 14;
        const tz = activeB ? activeB.z + (Math.random() - 0.5) * 6 : this.playerZ + (Math.random() - 0.5) * 14;
        this.verticalBeams.push({
          x: tx,
          z: tz,
          radius: 4.4,
          age: 0,
          maxAge: 0.72,
          color: Math.random() < 0.5 ? '#fff2be' : '#ff6e54',
          crossWidth: 6.0,
        });
        this.spawnLightning(this.playerX, 2.2, this.playerZ, tx, 2.5, tz, '#ffe082');
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
        this.sound.playHit(true);
        const dmg = Math.round(320 * this.getEffectiveStats().damageMult);
        for (const b of this.bosses) {
          if (!b.defeated && Math.hypot(b.x - tx, b.z - tz) < 8.5) this.damageBoss(b, dmg, true, 10);
        }
        for (const en of this.enemies) {
          if (en.alive && Math.hypot(en.x - tx, en.z - tz) < 7.0) this.damageEnemy(en, dmg, true);
        }
      }
    }

    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.aimWorldPos);

    for (const b of this.world.braziers) {
      const flick = Math.sin(this.elapsedTime * 7.5 + b.phase) * 0.18 + Math.cos(this.elapsedTime * 13 + b.phase) * 0.1;
      if (b.light) b.light.intensity = b.baseIntensity * (1 + flick);
      b.flame.scale.set(1 + flick * 0.3, 1 + flick * 0.5, 1 + flick * 0.3);
      b.flame.rotation.y = this.elapsedTime * 1.8 + b.phase;
    }

    const cdTick = this.activeShrineBuff?.kind === 'fervour' ? dt * 2.1 : dt;
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer === 0) this.comboStep = 0;
    this.attackLockTimer = Math.max(0, this.attackLockTimer - dt);
    this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);
    this.dashCd = Math.max(0, this.dashCd - cdTick);
    this.lungeCd = Math.max(0, this.lungeCd - cdTick);
    if (this.dashCharges < this.maxDashCharges) {
      this.dashRechargeTimer -= cdTick;
      if (this.dashRechargeTimer <= 0) {
        this.dashCharges++;
        this.dashRechargeTimer = this.dashCharges < this.maxDashCharges ? 0.82 : 0;
      }
    }
    this.parryCd = Math.max(0, this.parryCd - cdTick);
    this.riposteWindow = Math.max(0, this.riposteWindow - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.saetaCd = Math.max(0, this.saetaCd - cdTick);
    this.deblaCd = Math.max(0, this.deblaCd - cdTick);
    this.sigilCd = Math.max(0, this.sigilCd - cdTick);
    this.canticoCd = Math.max(0, this.canticoCd - cdTick);
    this.parryTimer = Math.max(0, this.parryTimer - dt);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.4);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 1.8);

    const stats = this.getEffectiveStats();
    if (!this.playerDead) {
      this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + dt * 5.2 * stats.fervourRegen);
    }

    if (this.gameStarted && !this.playerDead) {
      this.updatePlayer(dt, stats.speedMult);
      this.syncActiveHeroFromPlayer();
      this.revealFogAround(this.playerX, this.playerZ, 30);

      // Flush buffered combat action immediately on the first available frame!
      if (this.bufferedAction) {
        this.bufferedAction.timer -= rawDt;
        if (this.tryExecuteCombatAction(this.bufferedAction.kind) || this.bufferedAction.timer <= 0) {
          this.bufferedAction = null;
        }
      }
      // Silky-smooth continuous Diablo/Hades Hold-LMB combo flow!
      if (this.mouseDownLeft && this.attackLockTimer <= 0 && this.dashTimer <= 0) {
        this.tryMeleeAttack();
      }
      // Zone Discovery Banner when riding seamlessly into a new biome!
      const newZone = getZoneForPosition(this.playerX, this.playerZ);
      if (newZone !== this.lastZone) {
        this.lastZone = newZone;
        const wp = ZONE_WAYPOINTS.find((w) => w.id === newZone);
        if (wp) {
          this.callbacks.onBanner?.(wp.name.toUpperCase(), wp.subtitle.toUpperCase(), newZone === 'ossuary' ? 'gold' : 'crimson');
          this.addLog(`† Entras en ${wp.name}.`);
        }
      }
    }

    this.updateDynamicTorchLights();
    this.updateAllies(dt);
    this.updateBosses(dt);
    this.updateEnemies(dt);
    this.updateVfxAndProjectiles(dt);
    this.updateCamera(dt);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.pushHud();
    }
  }

  private updatePlayer(dt: number, speedMult: number): void {
    const move = this.getMoveVector();
    let targetVx = 0;
    let targetVz = 0;

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.playerVelX = this.dashDirX * 27.5;
      this.playerVelZ = this.dashDirZ * 27.5;
      if (Math.random() < 0.72) {
        this.particles.push({
          x: this.playerX,
          y: 1.1,
          z: this.playerZ,
          vx: (Math.random() - 0.5) * 1.5,
          vy: 0.8,
          vz: (Math.random() - 0.5) * 1.5,
          char: '†',
          color: '#e04a4a',
          age: 0,
          maxAge: 0.26,
          size: 13,
          gravity: 0,
          glow: true,
        });
      }
    } else {
      if (move.len > 0.01) {
        const baseSpeed = this.mounted ? 17.5 : 10.6;
        // High strafe fluidity while slashing (0.72x instead of sluggish 0.42x!)
        const swingMove = this.attackLockTimer > 0 ? 0.72 : 1.0;
        targetVx = move.x * baseSpeed * speedMult * swingMove;
        targetVz = move.z * baseSpeed * speedMult * swingMove;
      }
      // Silky responsive acceleration & momentum carryover after dashing
      const accel = move.len > 0.01 ? 18.0 : 14.0;
      const blend = Math.min(1, dt * accel);
      this.playerVelX += (targetVx - this.playerVelX) * blend;
      this.playerVelZ += (targetVz - this.playerVelZ) * blend;
    }

    const vx = this.playerVelX;
    const vz = this.playerVelZ;

    const next = this.resolveWorldBoundsAndCollisions(this.playerX + vx * dt, this.playerZ + vz * dt, 0.75);
    this.playerX = next.x;
    this.playerZ = next.z;

    if (this.mounted && move.len > 0.05) {
      this.playerAngle = Math.atan2(move.x, move.z);
      if (Math.abs(move.x) > 0.1) this.playerFacingLeft = move.x < 0;
    } else if (this.attackLockTimer <= 0) {
      const dx = this.aimWorldPos.x - this.playerX;
      const dz = this.aimWorldPos.z - this.playerZ;
      if (Math.hypot(dx, dz) > 0.3) {
        this.playerAngle = Math.atan2(dx, dz);
        if (Math.abs(dx) > 0.25) this.playerFacingLeft = dx < 0;
      }
    }

    const moving = Math.hypot(vx, vz) > 0.5;
    this.playerMoving = moving;
    if (this.mounted && moving) {
      this.hoofSplashTimer += dt;
      if (this.hoofSplashTimer > 0.14) {
        this.hoofSplashTimer = 0;
        this.particles.push({
          x: this.playerX + (Math.random() - 0.5) * 0.8,
          y: 0.15,
          z: this.playerZ + (Math.random() - 0.5) * 0.8,
          vx: -vx * 0.1,
          vy: 1.5,
          vz: -vz * 0.1,
          char: Math.random() < 0.5 ? '0' : 'Q',
          color: '#9ec9d6',
          age: 0,
          maxAge: 0.35,
          size: 12,
          gravity: 3.5,
          glow: false,
        });
      }
    }

    this.playerLight.position.set(this.playerX, 6.2, this.playerZ);
  }

  private updateAllies(dt: number): void {
    const activeBoss = this.getActiveBoss();

    for (let idx = 0; idx < this.allies.length; idx++) {
      const ally = this.allies[idx];
      if (ally.role === this.activeHeroId) continue;
      if (!this.partyEnabled) continue;
      if (!ally.alive) {
        ally.reviveTimer -= dt;
        if (ally.reviveTimer <= 0) {
          ally.alive = true;
          ally.hp = Math.round(ally.maxHp * 0.65);
          this.spawnRing(ally.x, ally.z, 0.4, 2.8, 0.4, '#f2d072', '+†*');
        }
        continue;
      }

      // Catch-up tether if player rode far ahead on Corcel de Ceniza
      if (Math.hypot(ally.x - this.playerX, ally.z - this.playerZ) > 30) {
        ally.x = this.playerX + (idx - 1) * 3.2;
        ally.z = this.playerZ + 2.5;
      }

      ally.attackCd = Math.max(0, ally.attackCd - dt);
      ally.specialCd = Math.max(0, ally.specialCd - dt);
      ally.swingAnim = Math.max(0, ally.swingAnim - dt);

      let targetX = this.playerX + Math.cos(idx * 2.1) * 3.8;
      let targetZ = this.playerZ + Math.sin(idx * 2.1) * 3.8;
      let hasCombatTarget = false;
      let targetBoss: BossEntity | null = null;
      let targetEnemy: EnemyEntity | null = null;

      if (activeBoss && Math.hypot(activeBoss.x - this.playerX, activeBoss.z - this.playerZ) < 28) {
        targetX = activeBoss.x;
        targetZ = activeBoss.z;
        hasCombatTarget = true;
        targetBoss = activeBoss;
      } else {
        let bestD = 18;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const d = Math.hypot(en.x - ally.x, en.z - ally.z);
          if (d < bestD) {
            bestD = d;
            targetX = en.x;
            targetZ = en.z;
            hasCombatTarget = true;
            targetEnemy = en;
          }
        }
      }

      let dodgeX = 0;
      let dodgeZ = 0;
      for (const tg of this.telegraphs) {
        if (tg.owner !== 'boss') continue;
        const dx = ally.x - tg.x;
        const dz = ally.z - tg.z;
        const d = Math.hypot(dx, dz);
        if (d < tg.radius + 1.4 && d > 0.01) {
          dodgeX += (dx / d) * 1.8;
          dodgeZ += (dz / d) * 1.8;
        }
      }

      const desiredRange =
        ally.role === 'viridiana' ? 11.2 : ally.role === 'redento' ? 6.4 : ally.role === 'penitent' ? 5.2 : 5.6;
      const toX = targetX - ally.x;
      const toZ = targetZ - ally.z;
      const dist = Math.hypot(toX, toZ) || 1;

      let moveX = dodgeX;
      let moveZ = dodgeZ;

      if (Math.hypot(dodgeX, dodgeZ) < 0.2) {
        if (hasCombatTarget) {
          const orbitAngle = Math.atan2(ally.z - targetZ, ally.x - targetX) + dt * (idx % 2 === 0 ? 0.52 : -0.52);
          const idealX = targetX + Math.cos(orbitAngle) * desiredRange;
          const idealZ = targetZ + Math.sin(orbitAngle) * desiredRange;
          const ix = idealX - ally.x;
          const iz = idealZ - ally.z;
          const iLen = Math.hypot(ix, iz);
          if (iLen > 0.6) {
            moveX = ix / iLen;
            moveZ = iz / iLen;
          }
        } else if (dist > 3.5) {
          moveX = toX / dist;
          moveZ = toZ / dist;
        }
      }

      for (let j = 0; j < this.allies.length; j++) {
        if (j === idx || !this.allies[j].alive || this.allies[j].role === this.activeHeroId) continue;
        const sdx = ally.x - this.allies[j].x;
        const sdz = ally.z - this.allies[j].z;
        const sd = Math.hypot(sdx, sdz);
        if (sd < 4.5 && sd > 0.01) {
          moveX += (sdx / sd) * 1.1;
          moveZ += (sdz / sd) * 1.1;
        }
      }

      // Keep allies from crowding directly on top of the player sprite for crisp readability!
      const pdx = ally.x - this.playerX;
      const pdz = ally.z - this.playerZ;
      const pd = Math.hypot(pdx, pdz);
      if (pd < 4.2 && pd > 0.01) {
        moveX += (pdx / pd) * 1.25;
        moveZ += (pdz / pd) * 1.25;
      }

      const mLen = Math.hypot(moveX, moveZ);
      if (mLen > 0.05) {
        const next = this.resolveWorldBoundsAndCollisions(
          ally.x + (moveX / mLen) * 7.8 * dt,
          ally.z + (moveZ / mLen) * 7.8 * dt,
          0.65
        );
        ally.x = next.x;
        ally.z = next.z;
      }

      ally.angle = Math.atan2(toX, toZ);

      if (ally.coneChannelTimer > 0) {
        ally.coneChannelTimer -= dt;
        const cAngle = Math.atan2(toZ, toX);
        for (let p = 0; p < 5; p++) {
          const spread = (Math.random() - 0.5) * 0.58;
          const spd = 11 + Math.random() * 11;
          const chs = ['*', ':', '.', '+', '§', 'o'];
          this.particles.push({
            x: ally.x + Math.cos(cAngle) * 1.1,
            y: 1.5 + (Math.random() - 0.5) * 0.5,
            z: ally.z + Math.sin(cAngle) * 1.1,
            vx: Math.cos(cAngle + spread) * spd,
            vy: (Math.random() - 0.3) * 1.8,
            vz: Math.sin(cAngle + spread) * spd,
            char: chs[Math.floor(Math.random() * chs.length)],
            color: Math.random() < 0.45 ? '#fff1a8' : Math.random() < 0.8 ? '#f5b942' : '#e8782c',
            age: 0,
            maxAge: 0.42 + Math.random() * 0.25,
            size: 11 + Math.random() * 5,
            gravity: -0.4,
            glow: true,
          });
        }
      }

      if (hasCombatTarget && ally.attackCd <= 0) {
        const dmgScale = this.gameStarted ? 1 : 0;
        if (ally.role === 'penitent' && dist < 8.6) {
          ally.attackCd = 1.25;
          ally.swingAnim = 0.24;
          this.slashArcs.push({
            x: ally.x,
            z: ally.z,
            angle: Math.atan2(toZ, toX),
            arcSpread: 2.1,
            radius: 4.5,
            age: 0,
            maxAge: 0.22,
            color: '#f5d06e',
            direction: 1,
          });
          if (dmgScale > 0) {
            const d = Math.round(78 + Math.random() * 34);
            if (targetBoss) this.damageBoss(targetBoss, d, false, 4);
            else if (targetEnemy) this.damageEnemy(targetEnemy, d, false);
          }
        } else if (ally.role === 'viridiana' && dist < 16) {
          ally.attackCd = 2.6;
          ally.coneChannelTimer = 1.15;
          if (dmgScale > 0) {
            const d = Math.round(45 + Math.random() * 25);
            if (targetBoss) this.damageBoss(targetBoss, d, false, 2);
            else if (targetEnemy) this.damageEnemy(targetEnemy, d, false);
          }
        } else if (ally.role === 'crisanta' && dist < 8.5) {
          ally.attackCd = 1.35;
          ally.swingAnim = 0.25;
          this.slashArcs.push({
            x: ally.x,
            z: ally.z,
            angle: Math.atan2(toZ, toX),
            arcSpread: 1.8,
            radius: 4.0,
            age: 0,
            maxAge: 0.22,
            color: '#ff6b8b',
            direction: 1,
          });
          if (dmgScale > 0) {
            const d = Math.round(58 + Math.random() * 28);
            if (targetBoss) this.damageBoss(targetBoss, d, false, 3);
            else if (targetEnemy) this.damageEnemy(targetEnemy, d, false);
          }
        } else if (ally.role === 'redento' && dist < 11.5) {
          ally.attackCd = 1.9;
          ally.swingAnim = 0.22;
          this.spawnLightning(ally.x, 1.5, ally.z, targetX, 2.5, targetZ, '#ffb85c');
          if (dmgScale > 0) {
            const d = Math.round(48 + Math.random() * 24);
            if (targetBoss) this.damageBoss(targetBoss, d, false, 5);
            else if (targetEnemy) this.damageEnemy(targetEnemy, d, false);
          }
        }
      }

      if (ally.role === 'viridiana' && ally.specialCd <= 0) {
        // AI Viridiana scans ALL living party members (including the active controlled hero!) and heals whoever is lowest!
        this.syncActiveHeroFromPlayer();
        let lowest: AllyEntity | null = null;
        let lowestRatio = 0.78;
        for (const member of this.allies) {
          if (!member.alive || member.maxHp <= 0) continue;
          const r = member.hp / member.maxHp;
          if (r < lowestRatio) {
            lowestRatio = r;
            lowest = member;
          }
        }
        if (lowest) {
          ally.specialCd = 8.5;
          const heal = Math.round(lowest.maxHp * 0.16);
          lowest.hp = Math.min(lowest.maxHp, lowest.hp + heal);
          if (lowest.role === this.activeHeroId) {
            this.playerHp = lowest.hp;
          }
          this.spawnLightning(ally.x, 2.0, ally.z, lowest.x, 2.0, lowest.z, '#7ef2c2');
          this.spawnRing(lowest.x, lowest.z, 0.5, 3.8, 0.42, '#7ef2c2', '+†*');
          this.spawnFloatingText(lowest.x - 1.4, 3.8, lowest.z, `+${heal} VIRIDIANA †`, '#7ef2c2', 1.15);
        }
      }

      if (hasCombatTarget && ally.specialCd <= 0) {
        if (ally.role === 'penitent') {
          ally.specialCd = 7.8;
          this.crossSlashes.push({ x: targetX, y: 1.8, z: targetZ, size: 52, age: 0, maxAge: 0.35, color: '#ff5252' });
          this.spawnRing(targetX, targetZ, 0.6, 6.2, 0.4, '#f5d06e', '†*+');
          if (this.gameStarted) {
            if (targetBoss) this.damageBoss(targetBoss, 130, true, 8);
            else if (targetEnemy) this.damageEnemy(targetEnemy, 130, true);
          }
        } else if (ally.role === 'viridiana') {
          ally.specialCd = 11.5;
          this.telegraphs.push({
            id: this.telegraphIdSeq++,
            x: this.playerX + (Math.random() - 0.5) * 3,
            z: this.playerZ + (Math.random() - 0.5) * 3,
            radius: 4.8,
            age: 0,
            duration: 5.0,
            color: '#7ef2c2',
            kind: 'sacred_sigil',
            triggered: false,
            damage: 34,
            owner: 'ally',
          });
        } else if (ally.role === 'crisanta' && dist < 10) {
          ally.specialCd = 7.5;
          this.spawnRing(ally.x, ally.z, 0.7, 7.6, 0.45, '#ff6b8b', '*-+');
          if (this.gameStarted && targetBoss) this.damageBoss(targetBoss, 96, true, 6);
        } else if (ally.role === 'redento') {
          ally.specialCd = 8.5;
          this.spawnLightning(ally.x, 1.8, ally.z, targetX, 3.0, targetZ, '#ffb35c');
        }
      }
    }
  }

  private updateBosses(dt: number): void {
    for (const boss of this.bosses) {
      if (boss.defeated || boss.state === 'dead') continue;
      boss.flash = Math.max(0, boss.flash - dt * 4.5);

      const distToPlayer = Math.hypot(this.playerX - boss.x, this.playerZ - boss.z);
      const playerInArena = Math.hypot(this.playerX - boss.arenaCenterX, this.playerZ - boss.arenaCenterZ) < boss.arenaRadius + 9;

      if (!this.gameStarted || this.playerDead || !playerInArena) {
        boss.light.position.set(boss.x, 7.2, boss.z);
        continue;
      }

      boss.stateTimer -= dt;
      boss.attackCd -= dt;

      const toPX = this.playerX - boss.x;
      const toPZ = this.playerZ - boss.z;
      const d = distToPlayer || 1;

      if (boss.state === 'staggered') {
        if (boss.stateTimer <= 0) {
          boss.state = 'chase';
          boss.attackCd = 1.1;
        }
        continue;
      }

      if (boss.state === 'windup') {
        if (boss.stateTimer <= 0) {
          boss.state = 'lunge';
          boss.stateTimer = boss.id === 'ten_piedad' ? 0.65 : 0.55;
          this.sound.playBossRoar();
          this.spawnRing(boss.x, boss.z, 1.4, 12.5, 0.55, boss.id === 'charred_lady' ? '#ffd266' : '#ff6644', 'V^*+');
          if (boss.id === 'ten_piedad') {
            // Ten Piedad Seismic Triple Shockwave Slam!
            this.shakeIntensity = 0.8;
            if (distToPlayer < 11.5) {
              this.damagePlayer(220 + boss.phase * 30, boss.x, boss.z, true);
            }
          }
        }
      } else if (boss.state === 'lunge') {
        if (boss.id !== 'charred_lady') {
          boss.x += boss.lungeDirX * (boss.id === 'ten_piedad' ? 18 : 22) * dt;
          boss.z += boss.lungeDirZ * (boss.id === 'ten_piedad' ? 18 : 22) * dt;
          const adx = boss.x - boss.arenaCenterX;
          const adz = boss.z - boss.arenaCenterZ;
          const ad = Math.hypot(adx, adz);
          if (ad > boss.arenaRadius - 2) {
            boss.x = boss.arenaCenterX + (adx / ad) * (boss.arenaRadius - 2);
            boss.z = boss.arenaCenterZ + (adz / ad) * (boss.arenaRadius - 2);
          }
          if (Math.hypot(this.playerX - boss.x, this.playerZ - boss.z) < 5.2) {
            this.damagePlayer(230 + boss.phase * 30, boss.x, boss.z, true);
          }
        }
        if (boss.stateTimer <= 0) {
          boss.state = 'chase';
          boss.attackCd = boss.phase === 3 ? 1.5 : 2.2;
          this.spawnRing(boss.x, boss.z, 1.2, 10.0, 0.45, '#f2d9b8', '*-+');
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
        }
      } else if (boss.state === 'cast_bombs') {
        if (boss.stateTimer <= 0) {
          boss.state = 'chase';
          boss.attackCd = boss.phase === 3 ? 1.6 : 2.3;
        }
      } else if (boss.state === 'breath') {
        if (boss.id === 'charred_lady') {
          // Spiral Bullet-Hell Golden Wax Orbs!
          if (Math.random() < 0.55) {
            const baseA = this.elapsedTime * 3.8;
            for (let k = 0; k < 2; k++) {
              const a = baseA + k * Math.PI;
              this.projectiles.push({
                x: boss.x + Math.cos(a) * 2.8,
                y: 2.0,
                z: boss.z + Math.sin(a) * 2.8,
                vx: Math.cos(a) * 13.5,
                vz: Math.sin(a) * 13.5,
                radius: 1.15,
                damage: 140 + boss.phase * 20,
                age: 0,
                maxAge: 2.5,
                owner: 'boss',
                color: '#ffd25c',
                glyph: '¤',
                piercing: false,
                hitIds: new Set(),
              });
            }
          }
        } else if (Math.random() < 0.45) {
          const spread = (Math.random() - 0.5) * 0.9;
          const a = Math.atan2(toPZ, toPX) + spread;
          this.projectiles.push({
            x: boss.x + Math.cos(a) * 3.2,
            y: 1.8,
            z: boss.z + Math.sin(a) * 3.2,
            vx: Math.cos(a) * 16.5,
            vz: Math.sin(a) * 16.5,
            radius: 1.15,
            damage: 145 + boss.phase * 20,
            age: 0,
            maxAge: 2.1,
            owner: 'boss',
            color: boss.id === 'ten_piedad' ? '#e0483e' : '#ff6e3b',
            glyph: boss.id === 'ten_piedad' ? '†' : '*',
            piercing: false,
            hitIds: new Set(),
          });
        }
        if (boss.stateTimer <= 0) {
          boss.state = 'chase';
          boss.attackCd = 2.0;
        }
      } else {
        // Movement behavior per boss
        const desiredDist = boss.id === 'charred_lady' ? 11.0 : 7.8;
        if (distToPlayer > desiredDist) {
          const spd = (boss.id === 'charred_lady' ? 3.2 : 4.5) + boss.phase * 0.75;
          boss.x += (toPX / d) * spd * dt;
          boss.z += (toPZ / d) * spd * dt;
          const adx = boss.x - boss.arenaCenterX;
          const adz = boss.z - boss.arenaCenterZ;
          const ad = Math.hypot(adx, adz);
          if (ad > boss.arenaRadius - 2.5) {
            boss.x = boss.arenaCenterX + (adx / ad) * (boss.arenaRadius - 2.5);
            boss.z = boss.arenaCenterZ + (adz / ad) * (boss.arenaRadius - 2.5);
          }
        }

        if (boss.attackCd <= 0) {
          this.chooseBossAttack(boss, toPX, toPZ, d);
        }
      }

      boss.light.position.set(boss.x, 7.2, boss.z);
    }
  }

  private chooseBossAttack(boss: BossEntity, toPX: number, toPZ: number, dist: number): void {
    const roll = Math.random();

    if (boss.id === 'escribar') {
      if (roll < 0.38) {
        // Pontifical Judgment: 4 crisscrossing Debla pillars + crimson lightning!
        boss.state = 'cast_bombs';
        boss.stateTimer = 1.15;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + this.elapsedTime;
          const r = i === 0 ? 0 : 6.5;
          this.telegraphs.push({
            id: this.telegraphIdSeq++,
            x: this.playerX + Math.cos(a) * r,
            z: this.playerZ + Math.sin(a) * r,
            radius: 3.6,
            age: 0,
            duration: 1.2 - boss.phase * 0.08,
            color: '#ffe082',
            kind: 'debla_pillar',
            triggered: false,
            damage: 240 + boss.phase * 25,
            owner: 'boss',
          });
        }
        this.spawnLightning(boss.x, 4.5, boss.z, this.playerX, 1.5, this.playerZ, '#ffe082');
        this.sound.playCathedralBell();
      } else {
        // Fan of Flaming Sacred Swords (all Parry-Deflectable!)
        boss.state = 'breath';
        boss.stateTimer = 1.25;
        const baseA = Math.atan2(toPZ, toPX);
        for (let k = -3; k <= 3; k++) {
          const a = baseA + k * 0.22;
          this.projectiles.push({
            x: boss.x + Math.cos(a) * 3.0,
            y: 2.0,
            z: boss.z + Math.sin(a) * 3.0,
            vx: Math.cos(a) * 17.5,
            vz: Math.sin(a) * 17.5,
            radius: 1.25,
            damage: 175 + boss.phase * 20,
            age: 0,
            maxAge: 2.4,
            owner: 'boss',
            color: '#fff0a8',
            glyph: '†',
            piercing: false,
            hitIds: new Set(),
          });
        }
        this.sound.playBossRoar();
      }
      return;
    }

    if (boss.id === 'charred_lady') {
      if (roll < 0.42) {
        // Golden Wax Beam Judgment Pillars
        boss.state = 'cast_bombs';
        boss.stateTimer = 1.25;
        const count = boss.phase === 3 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          this.telegraphs.push({
            id: this.telegraphIdSeq++,
            x: i === 0 ? this.playerX : this.playerX + (Math.random() - 0.5) * 14,
            z: i === 0 ? this.playerZ : this.playerZ + (Math.random() - 0.5) * 12,
            radius: 3.5,
            age: 0,
            duration: 1.35 - boss.phase * 0.1,
            color: '#ffd25c',
            kind: 'debla_pillar',
            triggered: false,
            damage: 205 + boss.phase * 25,
            owner: 'boss',
          });
        }
        this.sound.playSanctuaryChime();
      } else {
        boss.state = 'breath';
        boss.stateTimer = 1.45;
        this.sound.playBossRoar();
      }
      return;
    }

    if (boss.id === 'ten_piedad') {
      if (roll < 0.45) {
        // Chasing Line of Crimson Thorn Eruptions!
        boss.state = 'cast_bombs';
        boss.stateTimer = 1.2;
        const dirX = toPX / dist;
        const dirZ = toPZ / dist;
        for (let i = 1; i <= 4; i++) {
          this.telegraphs.push({
            id: this.telegraphIdSeq++,
            x: boss.x + dirX * i * 4.2,
            z: boss.z + dirZ * i * 4.2,
            radius: 3.6,
            age: -i * 0.14,
            duration: 1.2,
            color: '#ff4f4f',
            kind: 'censer_bomb',
            triggered: false,
            damage: 215 + boss.phase * 25,
            owner: 'boss',
          });
        }
        this.sound.playBossRoar();
      } else if (roll < 0.8) {
        // Parryable Seismic Slam & Charge!
        boss.state = 'windup';
        boss.stateTimer = 0.72;
        boss.lungeDirX = toPX / dist;
        boss.lungeDirZ = toPZ / dist;
        this.spawnRing(boss.x, boss.z, 2.0, 7.5, 0.55, '#ff4d4d', '!†!');
        this.spawnFloatingText(boss.x, 6.4, boss.z, '¡GOLPE SÍSMICO — PARRY [RMB]!', '#ff9666', 1.15);
      } else {
        boss.state = 'breath';
        boss.stateTimer = 1.0;
        this.sound.playBossRoar();
      }
      return;
    }

    // Serafín del Milagro (Original Dragon Boss)
    if (roll < 0.36) {
      boss.state = 'cast_bombs';
      boss.stateTimer = 1.2;
      const count = boss.phase === 3 ? 5 : boss.phase === 2 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        this.telegraphs.push({
          id: this.telegraphIdSeq++,
          x: i === 0 ? this.playerX : this.playerX + (Math.random() - 0.5) * 16,
          z: i === 0 ? this.playerZ : Math.min(6, this.playerZ + (Math.random() - 0.5) * 14),
          radius: 3.6 + (boss.phase === 3 ? 0.6 : 0),
          age: 0,
          duration: 1.45 - boss.phase * 0.12,
          color: '#ff9442',
          kind: boss.phase >= 2 && i % 2 === 1 ? 'debla_pillar' : 'censer_bomb',
          triggered: false,
          damage: 210 + boss.phase * 30,
          owner: 'boss',
        });
      }
      this.sound.playBossRoar();
    } else if (roll < 0.68) {
      boss.state = 'windup';
      boss.stateTimer = 0.72;
      boss.lungeDirX = toPX / dist;
      boss.lungeDirZ = toPZ / dist;
      this.spawnRing(boss.x, boss.z, 2.0, 6.2, 0.55, '#ff4d4d', '!†!');
      this.spawnFloatingText(boss.x, 6.4, boss.z, '¡EMBATE — PARRY [RMB]!', '#ff9666', 1.15);
    } else {
      boss.state = 'breath';
      boss.stateTimer = 1.05;
      this.sound.playBossRoar();
      if (boss.phase >= 2) {
        this.spawnLightning(boss.x, 4.2, boss.z, this.playerX, 1.5, this.playerZ, '#ff7733');
        this.telegraphs.push({
          id: this.telegraphIdSeq++,
          x: this.playerX,
          z: this.playerZ,
          radius: 3.4,
          age: 0,
          duration: 1.2,
          color: '#ff6644',
          kind: 'debla_pillar',
          triggered: false,
          damage: 230,
          owner: 'boss',
        });
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const en of this.enemies) {
      if (!en.alive) continue;
      en.attackCd = Math.max(0, en.attackCd - dt);
      en.swingAnim = Math.max(0, en.swingAnim - dt);
      en.flash = Math.max(0, en.flash - dt * 5);
      en.hitStun = Math.max(0, en.hitStun - dt);

      // Smooth physical knockback impulse & damping!
      if (Math.hypot(en.kbVx, en.kbVz) > 0.25) {
        const pushed = this.resolveWorldBoundsAndCollisions(en.x + en.kbVx * dt, en.z + en.kbVz * dt, 0.6);
        en.x = pushed.x;
        en.z = pushed.z;
        const damp = Math.exp(-10.5 * dt);
        en.kbVx *= damp;
        en.kbVz *= damp;
      } else {
        en.kbVx = 0;
        en.kbVz = 0;
      }
      if (en.hitStun > 0) continue;

      const dx = this.playerX - en.x;
      const dz = this.playerZ - en.z;
      const dist = Math.hypot(dx, dz);

      if (this.gameStarted && !this.playerDead && dist < 21) {
        en.angle = Math.atan2(dx, dz);

        if (en.kind === 'wax_acolyte') {
          // Ranged wax fire caster
          if (dist > 9.5) {
            const next = this.resolveWorldBoundsAndCollisions(en.x + (dx / dist) * 4.0 * dt, en.z + (dz / dist) * 4.0 * dt, 0.55);
            en.x = next.x;
            en.z = next.z;
          }
          if (en.attackCd <= 0 && dist < 15.5) {
            en.attackCd = 2.4;
            en.swingAnim = 0.25;
            this.projectiles.push({
              x: en.x,
              y: 1.5,
              z: en.z,
              vx: (dx / dist) * 12.5,
              vz: (dz / dist) * 12.5,
              radius: 1.0,
              damage: 115,
              age: 0,
              maxAge: 2.2,
              owner: 'boss',
              color: '#ffd166',
              glyph: '*',
              piercing: false,
              hitIds: new Set(),
            });
          }
        } else {
          // Melee Flagelante or Caballero de Espina
          const spd = en.kind === 'thorn_knight' ? 4.2 : 5.1;
          const reach = en.kind === 'thorn_knight' ? 3.1 : 2.3;
          if (dist > reach) {
            const next = this.resolveWorldBoundsAndCollisions(en.x + (dx / dist) * spd * dt, en.z + (dz / dist) * spd * dt, 0.6);
            en.x = next.x;
            en.z = next.z;
          } else if (en.attackCd <= 0) {
            en.attackCd = en.kind === 'thorn_knight' ? 2.0 : 1.65;
            en.swingAnim = 0.32;
            this.damagePlayer(en.kind === 'thorn_knight' ? 165 : 115, en.x, en.z, true);
          }
        }
      }
    }
  }

  private updateVfxAndProjectiles(dt: number): void {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.age += dt;
      if (tg.age < 0) continue;

      if (tg.kind === 'sacred_sigil') {
        if (Math.floor((tg.age - dt) * 2) < Math.floor(tg.age * 2)) {
          const isHealerZone = tg.color === '#7ef2c2';
          if (Math.hypot(this.playerX - tg.x, this.playerZ - tg.z) <= tg.radius + 0.8 && !this.playerDead) {
            const heal = isHealerZone ? 82 : 55;
            this.playerHp = Math.min(this.playerMaxHp, this.playerHp + heal);
            if (isHealerZone) {
              this.playerFervour = Math.min(this.playerMaxFervour, this.playerFervour + 6);
            }
            this.syncActiveHeroFromPlayer();
            this.spawnFloatingText(this.playerX - 1.35, 3.4, this.playerZ, `+${heal}`, '#7ef2c2', 0.9);
          }
          for (const ally of this.allies) {
            if (ally.role === this.activeHeroId) continue;
            if (ally.alive && Math.hypot(ally.x - tg.x, ally.z - tg.z) <= tg.radius + 1.0) {
              ally.hp = Math.min(ally.maxHp, ally.hp + (isHealerZone ? 95 : 60));
            }
          }
          for (const b of this.bosses) {
            if (!b.defeated && Math.hypot(b.x - tg.x, b.z - tg.z) <= tg.radius + 3.2) {
              this.damageBoss(b, tg.damage, false, 2);
            }
          }
        }
        if (tg.age >= tg.duration) this.telegraphs.splice(i, 1);
        continue;
      }

      if (tg.age >= tg.duration) {
        if (tg.kind === 'debla_pillar') {
          this.verticalBeams.push({
            x: tg.x,
            z: tg.z,
            radius: tg.radius,
            age: 0,
            maxAge: 0.65,
            color: tg.color === '#ffd25c' ? '#fff0b3' : '#ffe8cc',
            crossWidth: 4.2,
          });
          this.sound.playDeblaBeam();
        } else {
          this.spawnRing(tg.x, tg.z, 0.6, tg.radius * 1.25, 0.38, tg.color, '+*†#');
          this.spawnBurst(tg.x, 1.0, tg.z, 26, tg.color, ['+', '*', '†', '#', ':'], 8.5);
          this.sound.playHit(true);
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);

        if (Math.hypot(this.playerX - tg.x, this.playerZ - tg.z) <= tg.radius + 0.4) {
          this.damagePlayer(tg.damage, tg.x, tg.z, true);
        }
        for (const ally of this.allies) {
          if (ally.role === this.activeHeroId) continue;
          if (ally.alive && Math.hypot(ally.x - tg.x, ally.z - tg.z) <= tg.radius) {
            ally.hp -= Math.round(tg.damage * 0.55);
            if (ally.hp <= 0) {
              ally.alive = false;
              ally.reviveTimer = 9.0;
            }
          }
        }
        this.telegraphs.splice(i, 1);
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      pr.x += pr.vx * dt;
      pr.z += pr.vz * dt;
      if (pr.age >= pr.maxAge) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.owner === 'player') {
        for (const b of this.bosses) {
          if (!b.defeated && !pr.hitIds.has(b.id) && Math.hypot(b.x - pr.x, b.z - pr.z) < pr.radius + 3.2) {
            pr.hitIds.add(b.id);
            this.damageBoss(b, pr.damage, true, 6);
            this.sound.playHit(false);
            if (!pr.piercing) {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
        for (const en of this.enemies) {
          if (en.alive && !pr.hitIds.has(en.id) && Math.hypot(en.x - pr.x, en.z - pr.z) < pr.radius + 1.1) {
            pr.hitIds.add(en.id);
            this.damageEnemy(en, pr.damage, false);
          }
        }
      } else if (pr.owner === 'boss') {
        if (Math.hypot(this.playerX - pr.x, this.playerZ - pr.z) < pr.radius + 1.05) {
          if (this.parryTimer > 0) {
            // DEFLECT PROJECTILE RIGHT BACK AT 2.2x SPEED!!
            pr.owner = 'player';
            pr.vx = -pr.vx * 2.2;
            pr.vz = -pr.vz * 2.2;
            pr.damage = Math.round(420 * this.getEffectiveStats().damageMult);
            pr.color = '#fff4c2';
            pr.glyph = '†';
            pr.age = 0;
            pr.maxAge = 2.0;
            pr.piercing = true;
            pr.hitIds.clear();
            this.parryTimer = 0;
            this.riposteWindow = 1.8;
            this.invulnTimer = 0.45;
            this.hitstopTimer = 0.06;
            this.shakeIntensity = 0.5;
            this.screenFlash = 0.2;
            this.screenFlashColor = '#fff3cf';
            this.sound.playDeflectZing();
            this.addStyle(200, 1, 22);
            this.spawnRing(this.playerX, this.playerZ, 0.5, 6.4, 0.35, '#fff4c2', '†*+');
            this.spawnFloatingText(this.playerX + 1.2, 3.6, this.playerZ, '¡DEVUELTO †!', '#fff0b3', 1.4);
            this.addLog('† ¡Proyectil devuelto con Parry Perfecto!');
          } else {
            this.damagePlayer(pr.damage, pr.x, pr.z, true);
            this.projectiles.splice(i, 1);
          }
        }
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].age += dt;
      if (this.shockwaves[i].age >= this.shockwaves[i].maxAge) this.shockwaves.splice(i, 1);
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].age += dt;
      if (this.slashArcs[i].age >= this.slashArcs[i].maxAge) this.slashArcs.splice(i, 1);
    }
    for (let i = this.crossSlashes.length - 1; i >= 0; i--) {
      this.crossSlashes[i].age += dt;
      if (this.crossSlashes[i].age >= this.crossSlashes[i].maxAge) this.crossSlashes.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].age += dt;
      if (this.afterimages[i].age >= this.afterimages[i].maxAge) this.afterimages.splice(i, 1);
    }
    for (let i = this.verticalBeams.length - 1; i >= 0; i--) {
      this.verticalBeams[i].age += dt;
      if (this.verticalBeams[i].age >= this.verticalBeams[i].maxAge) this.verticalBeams.splice(i, 1);
    }
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].age += dt;
      if (this.lightningArcs[i].age >= this.lightningArcs[i].maxAge) this.lightningArcs.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= p.gravity * dt;
      if (p.age >= p.maxAge) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      ft.y += ft.vy * dt;
      if (ft.age >= ft.maxAge) this.floatingTexts.splice(i, 1);
    }
  }

  private updateCamera(dt: number): void {
    this.cameraZoom += (this.targetCameraZoom - this.cameraZoom) * Math.min(1, dt * 7);
    const activeBoss = this.getActiveBoss();

    // Subtle smooth aim-lead toward cursor when fighting/exploring so sightlines feel super fluid!
    const aimDx = this.aimWorldPos.x - this.playerX;
    const aimDz = this.aimWorldPos.z - this.playerZ;
    const aimLen = Math.hypot(aimDx, aimDz) || 1;
    const leadAmt = this.gameStarted && !activeBoss ? Math.min(1.6, aimLen * 0.12) : 0;
    const leadX = (aimDx / aimLen) * leadAmt;
    const leadZ = (aimDz / aimLen) * leadAmt;

    const focusX = activeBoss ? this.playerX * 0.72 + activeBoss.x * 0.28 : this.playerX + leadX;
    const focusZ = activeBoss ? this.playerZ * 0.68 + activeBoss.z * 0.32 : this.playerZ + leadZ;

    const shakeX = (Math.random() - 0.5) * this.shakeIntensity * 1.1;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.8;

    const targetCamX = focusX + shakeX;
    const targetCamY = this.cameraZoom * 1.05 + shakeY;
    const targetCamZ = focusZ + this.cameraZoom * 0.86;

    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, dt * 8.5);
    this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1, dt * 8.5);
    this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, dt * 8.5);
    this.camera.lookAt(focusX, 1.4, focusZ - 1.5);
  }

  private render(dt: number): void {
    this.pipeline.render(this.scene, this.camera, this.elapsedTime);
    const stats = this.getEffectiveStats();

    const activeHeroDef = HERO_ROLES[this.activeHeroId];
    const nameplates: NameplateInfo[] = [
      {
        id: 'player',
        name: `[${activeHeroDef.hotkey}] ${activeHeroDef.name}`,
        x: this.playerX,
        y: this.mounted ? 5.6 : 4.4,
        z: this.playerZ,
        hp: this.playerHp,
        maxHp: this.playerMaxHp,
        isBoss: false,
        isPlayer: true,
      },
    ];

    if (this.partyEnabled) {
      for (const ally of this.allies) {
        if (ally.role === this.activeHeroId || !ally.alive) continue;
        nameplates.push({
          id: ally.id,
          name: ally.name,
          x: ally.x,
          y: 4.2,
          z: ally.z,
          hp: ally.hp,
          maxHp: ally.maxHp,
          isBoss: false,
          isPlayer: false,
        });
      }
    }

    for (const b of this.bosses) {
      if (b.defeated || b.state === 'dead') continue;
      if (Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 42) {
        nameplates.push({
          id: b.id,
          name: b.name,
          x: b.x,
          y: 8.2,
          z: b.z,
          hp: b.hp,
          maxHp: b.maxHp,
          isBoss: true,
          isPlayer: false,
        });
      }
    }

    for (const en of this.enemies) {
      if (!en.alive) continue;
      if (Math.hypot(en.x - this.playerX, en.z - this.playerZ) < 28) {
        nameplates.push({
          id: en.id,
          name: en.name,
          x: en.x,
          y: en.kind === 'thorn_knight' ? 4.2 : 3.6,
          z: en.z,
          hp: en.hp,
          maxHp: en.maxHp,
          isBoss: false,
          isPlayer: false,
        });
      }
    }

    for (const npc of WORLD_NPCS) {
      if (Math.hypot(npc.x - this.playerX, npc.z - this.playerZ) < 26) {
        nameplates.push({
          id: npc.id,
          name: `† ${npc.name}`,
          x: npc.x,
          y: 4.3,
          z: npc.z,
          hp: 100,
          maxHp: 100,
          isBoss: false,
          isPlayer: true,
        });
      }
    }

    // Priority contextual `[E]` badge (Boss/Elite Exec, Relic, Diablo Chest, Buff Shrine, NPC, Prie Dieu)
    let promptBadge: { x: number; y: number; z: number; label: string; color: string } | null = null;
    if (this.gameStarted && !this.pausedForModal) {
      const execB = this.getExecutableBoss();
      const execE = this.getExecutableEnemy();
      const rel = this.getNearestRelic();
      const ch = this.getNearestChest();
      const sh = this.getNearestShrine();
      const npc = this.getNearestNpc();
      const alt = this.getNearestAltar();
      if (execB) {
        promptBadge = { x: execB.x, y: 7.4, z: execB.z, label: `[E] EJECUTAR A ${execB.name} †`, color: '#ff5959' };
      } else if (execE) {
        promptBadge = { x: execE.x, y: 4.4, z: execE.z, label: `[E] EJECUTAR ${execE.name.toUpperCase()} †`, color: '#ff5959' };
      } else if (rel) {
        promptBadge = { x: rel.x, y: 3.4, z: rel.z, label: `[E] RECOGER RELIQUIA: ${rel.name.toUpperCase()}`, color: rel.color };
      } else if (ch) {
        promptBadge = {
          x: ch.x,
          y: 3.2,
          z: ch.z,
          label: `[E] ABRIR ${ch.name.toUpperCase()} (¤)`,
          color: ch.tier === 'cursed' ? '#d4a3ff' : '#ffe078',
        };
      } else if (sh) {
        promptBadge = {
          x: sh.x,
          y: 4.4,
          z: sh.z,
          label: `[E] ACTIVAR ${sh.name.toUpperCase()} (▲)`,
          color: sh.color,
        };
      } else if (npc) {
        promptBadge = { x: npc.x, y: 4.8, z: npc.z, label: `[E] HABLAR CON ${npc.name.toUpperCase()}`, color: '#f5cb6e' };
      } else if (alt) {
        promptBadge = { x: alt.x, y: 3.8, z: alt.z, label: '[E] RECLINATORIO · MEJORAR Y DESCANSAR', color: '#f5cb6e' };
      }
    }

    // Live Story Mode Golden Compass pointing toward current objective!
    let storyCompass: { targetX: number; targetZ: number; glyph: string; label: string } | null = null;
    if (this.gameStarted && !this.pausedForModal && this.gameMode === 'story' && this.storyStep !== 'ch6_completed') {
      const obj = getStoryObjective(this.storyStep, this.cypressPurgedCount);
      storyCompass = {
        targetX: obj.targetX,
        targetZ: obj.targetZ,
        glyph: obj.targetGlyph,
        label: obj.chapterName,
      };
    }

    const curZone = getZoneForPosition(this.playerX, this.playerZ);

    this.overlay.render(dt, {
      time: this.elapsedTime,
      camera: this.camera,
      playerPos: new THREE.Vector3(this.playerX, 0, this.playerZ),
      aimWorldPos: this.aimWorldPos,
      mouseScreenX: this.mouseScreenX,
      mouseScreenY: this.mouseScreenY,
      weather: this.weather,
      mounted: this.mounted,
      promptBadge,
      storyCompass,
      playerVis: {
        activeRole: this.activeHeroId,
        x: this.playerX,
        z: this.playerZ,
        facingLeft: this.playerFacingLeft,
        moving: this.playerMoving && this.gameStarted,
        swingProgress: this.swingAnimTimer > 0 ? 1 - this.swingAnimTimer / 0.24 : 0,
        comboStep: this.comboStep,
        parryActive: this.parryTimer > 0,
        riposteReady: this.riposteWindow > 0,
        dashing: this.dashTimer > 0,
        mounted: this.mounted,
        bloodPactActive: this.bloodPactTimer > 0,
        chargeRatio: this.isChargingLmb ? Math.min(1, this.chargeHoldTime / 0.72) : 0,
        material: stats.material,
        haloColor: this.build.haloColor,
        cloakColor: this.build.cloakColor,
        dead: this.playerDead,
      },
      alliesVis: this.partyEnabled
        ? this.allies
            .filter((a) => a.role !== this.activeHeroId)
            .map((a) => ({
              role: a.role,
              x: a.x,
              z: a.z,
              facingLeft: Math.sin(a.angle) < 0,
              moving: this.gameStarted,
              swingProgress: a.swingAnim > 0 ? 1 - a.swingAnim / 0.25 : 0,
              channeling: a.coneChannelTimer > 0,
              alive: a.alive,
              material: stats.material,
              cloakColor: this.build.cloakColor,
              haloColor: this.build.haloColor,
            }))
        : [],
      flagellantsVis: this.enemies.map((e) => ({
        kind: e.kind,
        x: e.x,
        z: e.z,
        facingLeft: Math.sin(e.angle) < 0,
        swingProgress: e.swingAnim > 0 ? 1 - e.swingAnim / 0.3 : 0,
        flash: e.flash,
        alive: e.alive,
        isElite: e.isElite,
      })),
      npcsVis: WORLD_NPCS.map((n) => ({ role: n.role, name: n.name, x: n.x, z: n.z })),
      relicsVis: LORE_RELICS.filter((r) => !this.collectedRelicIds.has(r.id)).map((r) => ({
        id: r.id,
        name: r.name,
        glyph: r.glyph,
        color: r.color,
        x: r.x,
        z: r.z,
      })),
      chestsVis: DIABLO_CHESTS.map((c) => ({
        id: c.id,
        x: c.x,
        z: c.z,
        tier: c.tier,
        opened: this.openedChestIds.has(c.id),
      })),
      shrinesVis: DIABLO_SHRINES.map((s) => ({
        id: s.id,
        x: s.x,
        z: s.z,
        color: s.color,
        used: this.usedShrineIds.has(s.id),
      })),
      bossesVis: this.bosses.map((b) => ({
        bossId: b.id,
        x: b.x,
        z: b.z,
        phase: b.phase,
        state: b.state,
        flash: b.flash,
        hpRatio: b.hp / b.maxHp,
        alive: !b.defeated && b.state !== 'dead',
      })),
      diabloAutomap:
        this.gameStarted && !this.pausedForModal && this.diabloAutomapOpen
          ? {
              open: true,
              cols: this.fogCols,
              rows: this.fogRows,
              explored: this.exploredGrid,
              playerX: this.playerX,
              playerZ: this.playerZ,
              bosses: this.bosses
                .filter((b) => b.id !== 'escribar' || this.escribarSummoned)
                .map((b) => ({ x: b.x, z: b.z, dead: b.defeated })),
              chests: DIABLO_CHESTS.map((c) => ({ x: c.x, z: c.z, opened: this.openedChestIds.has(c.id) })),
              shrines: DIABLO_SHRINES.map((s) => ({
                x: s.x,
                z: s.z,
                used: this.usedShrineIds.has(s.id),
                color: s.color,
              })),
              relics: LORE_RELICS.map((r) => ({
                x: r.x,
                z: r.z,
                collected: this.collectedRelicIds.has(r.id),
              })),
              elites: this.enemies.filter((e) => e.isElite).map((e) => ({ x: e.x, z: e.z, alive: e.alive })),
              storyTarget: storyCompass ? { x: storyCompass.targetX, z: storyCompass.targetZ } : null,
              exploredPct: this.exploredPct,
              zoneName: getZoneDisplayName(curZone),
            }
          : null,
      telegraphs: this.telegraphs,
      shockwaves: this.shockwaves,
      particles: this.particles,
      lightningArcs: this.lightningArcs,
      verticalBeams: this.verticalBeams,
      slashArcs: this.slashArcs,
      crossSlashes: this.crossSlashes,
      afterimages: this.afterimages,
      projectiles: this.projectiles,
      floatingTexts: this.floatingTexts,
      nameplates,
      screenFlash: this.screenFlash,
      screenFlashColor: this.screenFlashColor,
      showCursor: this.gameStarted && !this.pausedForModal,
    });
  }

  private spawnRing(
    x: number,
    z: number,
    startR: number,
    maxR: number,
    maxAge: number,
    color: string,
    glyphs: string
  ): void {
    this.shockwaves.push({ x, z, radius: startR, maxRadius: maxR, age: 0, maxAge, color, glyphs });
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    color: string,
    chars: string[],
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * speed * 0.55,
        vz: Math.sin(a) * spd,
        char: chars[i % chars.length],
        color,
        age: 0,
        maxAge: 0.32 + Math.random() * 0.32,
        size: 11 + Math.random() * 5,
        gravity: 9.0,
        glow: true,
      });
    }
  }

  private spawnLightning(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    color: string
  ): void {
    const pts: { x: number; y: number; z: number }[] = [];
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const jitter = i === 0 || i === steps ? 0 : 1.35;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 0.6,
        z: z1 + (z2 - z1) * t + (Math.random() - 0.5) * jitter,
      });
    }
    this.lightningArcs.push({ points: pts, age: 0, maxAge: 0.28, color });
  }

  private spawnFloatingText(x: number, y: number, z: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({ x, y, z, text, color, age: 0, maxAge: 0.95, scale, vy: 2.3 });
  }

  private buildLiveMinimap(): string[] {
    const cols = 17;
    const rows = 9;
    const grid: string[][] = Array.from({ length: rows }, () => Array(cols).fill('·'));
    const halfC = Math.floor(cols / 2);
    const halfR = Math.floor(rows / 2);
    const scale = 5.4; // wider Diablo-scale local radar!

    const mark = (wx: number, wz: number, ch: string) => {
      const c = Math.round(halfC + (wx - this.playerX) / scale);
      const r = Math.round(halfR + (wz - this.playerZ) / scale);
      if (c >= 0 && c < cols && r >= 0 && r < rows) grid[r][c] = ch;
    };

    for (const ap of this.world.altarPositions) mark(ap.x, ap.z, '§');
    for (const rel of LORE_RELICS) if (!this.collectedRelicIds.has(rel.id)) mark(rel.x, rel.z, '*');
    for (const ch of DIABLO_CHESTS) if (!this.openedChestIds.has(ch.id)) mark(ch.x, ch.z, '¤');
    for (const sh of DIABLO_SHRINES) if (!this.usedShrineIds.has(sh.id)) mark(sh.x, sh.z, '▲');
    for (const npc of WORLD_NPCS) mark(npc.x, npc.z, '?');
    for (const en of this.enemies) if (en.alive) mark(en.x, en.z, en.isElite ? 'E' : 'e');
    for (const b of this.bosses) if (!b.defeated) mark(b.x, b.z, '†');
    grid[halfR][halfC] = '@';
    return grid.map((r) => r.join(''));
  }

  public getHudSnapshot(): HudSnapshot {
    this.syncActiveHeroFromPlayer();
    const activeHeroDef = HERO_ROLES[this.activeHeroId];
    const zoneId = getZoneForPosition(this.playerX, this.playerZ);
    const activeBoss = this.getActiveBoss();
    const nearNpc = this.getNearestNpc();
    const nearRelic = this.getNearestRelic();
    const tier = this.getStyleTier();
    const storyObj = getStoryObjective(this.storyStep, this.cypressPurgedCount);
    const pendingChoiceModal: 'wax_choice' | 'censer_choice' | null =
      this.gameMode === 'story' && this.storyStep === 'ch2_choice_wax' && this.waxChoice === null
        ? 'wax_choice'
        : this.gameMode === 'story' && this.storyStep === 'ch4_choice_censer' && this.censerChoice === null
          ? 'censer_choice'
          : null;

    return {
      playerName: activeHeroDef.name,
      activeHeroId: this.activeHeroId,
      activeHeroRoleLabel: activeHeroDef.roleLabel,
      activeHeroColor: activeHeroDef.accentColor,
      playerX: this.playerX,
      playerZ: this.playerZ,
      zoneId,
      hp: Math.round(this.playerHp),
      maxHp: this.playerMaxHp,
      fervour: Math.round(this.playerFervour),
      maxFervour: this.playerMaxFervour,
      level: this.playerLevel,
      tears: this.tears,
      flasks: this.flasks,
      maxFlasks: this.maxFlasks,
      mounted: this.mounted,
      partyEnabled: this.partyEnabled,
      zoneName: getZoneDisplayName(zoneId),
      weather: this.weather,
      crtEnabled: this.pipeline.crtEnabled,
      brightnessMode: this.brightnessMode,
      muted: this.sound.muted,
      dashCharges: this.dashCharges,
      maxDashCharges: this.maxDashCharges,
      parryActive: this.parryTimer > 0,
      riposteWindow: this.riposteWindow,
      nearAltar: this.getNearestAltar() !== null,
      nearNpcName: nearNpc?.name ?? null,
      nearRelicName: nearRelic?.name ?? null,
      canExecuteBoss: this.getExecutableBoss() !== null || this.getExecutableEnemy() !== null,
      bossActive: activeBoss !== null,
      bossId: activeBoss?.id ?? null,
      bossName: activeBoss?.name ?? '',
      bossSubtitle: activeBoss?.subtitle ?? '',
      bossHp: activeBoss ? Math.round(activeBoss.hp) : 0,
      bossMaxHp: activeBoss ? activeBoss.maxHp : 1,
      bossPhase: activeBoss ? activeBoss.phase : 1,
      bossStagger: activeBoss ? Math.round(activeBoss.stagger) : 0,
      bossMaxStagger: activeBoss ? activeBoss.maxStagger : 100,
      bossDefeated: this.campaignCompleted,
      defeatedBossIds: Array.from(this.defeatedBossIds),
      collectedRelicIds: Array.from(this.collectedRelicIds),
      totalRelics: LORE_RELICS.length,
      upgrades: { ...this.upgrades },
      campaignCompleted: this.campaignCompleted,
      escribarActive: this.escribarSummoned && !this.escribarDefeated,
      escribarDefeated: this.escribarDefeated,
      hasSaveData: this.hasSaveData,
      playerDead: this.playerDead,
      gameMode: this.gameMode,
      storyStep: this.storyStep,
      storyChapterNum: storyObj.chapterNum,
      storyChapterName: storyObj.chapterName,
      storyObjectiveText: storyObj.objectiveText,
      storyHintText: storyObj.hintText,
      storyTargetZone: storyObj.targetZone,
      gracePoints: this.gracePoints,
      tormentPoints: this.tormentPoints,
      endingUnlocked: this.endingUnlocked,
      pendingChoiceModal,
      openedChestIds: Array.from(this.openedChestIds),
      totalChests: DIABLO_CHESTS.length,
      usedShrineIds: Array.from(this.usedShrineIds),
      activeShrineBuff: this.activeShrineBuff ? { ...this.activeShrineBuff } : null,
      exploredPct: this.exploredPct,
      diabloAutomapOpen: this.diabloAutomapOpen,
      styleRank: tier.letter,
      styleTitle: tier.title,
      styleMeter: Math.min(100, Math.round((this.styleScore / 1000) * 100)),
      comboHits: this.comboHits,
      chargeRatio: this.isChargingLmb ? Math.min(1, this.chargeHoldTime / 0.72) : 0,
      bloodPactTimer: this.bloodPactTimer,
      ultimateCharge: Math.round(this.ultimateCharge),
      minimapRows: this.buildLiveMinimap(),
      cooldowns: {
        dash: this.dashCharges > 0 ? 0 : this.dashRechargeTimer,
        dashMax: 0.82,
        lunge: this.lungeCd,
        lungeMax: 2.0,
        parry: this.parryCd,
        parryMax: 0.72,
        saeta: this.saetaCd,
        saetaMax: 1.15,
        debla: this.deblaCd,
        deblaMax: 4.2,
        sigil: this.sigilCd,
        sigilMax: 7.2,
        cantico: this.canticoCd,
        canticoMax: 5.6,
        bloodPact: this.bloodPactCd,
        bloodPactMax: 11.0,
      },
      party: HERO_ROLE_ORDER.map((roleId) => {
        const def = HERO_ROLES[roleId];
        const a = this.allies.find((m) => m.role === roleId);
        return {
          id: roleId,
          hotkey: def.hotkey,
          name: def.name,
          role: def.roleTag,
          color: def.accentColor,
          hp: a ? Math.max(0, Math.round(a.hp)) : 0,
          maxHp: a ? a.maxHp : 1000,
          alive: a ? a.alive : false,
          active: roleId === this.activeHeroId,
        };
      }),
      combatLog: [...this.combatLog],
    };
  }

  private pushHud(): void {
    this.callbacks.onHudUpdate?.(this.getHudSnapshot());
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.pipeline.dispose();
  }
}
