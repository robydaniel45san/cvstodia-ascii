import * as THREE from 'three';
import { ALTAR_LOCATIONS, WORLD_BOUNDS, WORLD_NPCS } from '../data/worldLore';
import {
  AfterimageGhost,
  AsciiParticle,
  CrossSlashEffect,
  FloatingText,
  ForgeMaterial,
  LightningArc,
  NameplateInfo,
  Projectile,
  ShockwaveRing,
  SlashArcEffect,
  TelegraphZone,
  VerticalBeam,
  WeatherMode,
} from '../types';
import {
  drawAllySprite,
  drawFlagellantSprite,
  drawNpcSprite,
  drawPenitentSprite,
  drawSeraphBossSprite,
  HeroRoleId,
} from './blasphemousSprites';

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  char: string;
}

interface RainSplash {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  glyph: string;
}

export interface PlayerVisualInfo {
  activeRole: HeroRoleId;
  x: number;
  z: number;
  facingLeft: boolean;
  moving: boolean;
  swingProgress: number;
  comboStep: number;
  parryActive: boolean;
  riposteReady: boolean;
  dashing: boolean;
  mounted: boolean;
  bloodPactActive: boolean;
  chargeRatio: number;
  material: ForgeMaterial;
  haloColor: string;
  cloakColor: string;
  dead: boolean;
}

export interface AllyVisualInfo {
  role: HeroRoleId;
  x: number;
  z: number;
  facingLeft: boolean;
  moving: boolean;
  swingProgress: number;
  channeling: boolean;
  alive: boolean;
  material?: ForgeMaterial;
  cloakColor?: string;
  haloColor?: string;
}

export interface FlagellantVisualInfo {
  kind: 'flagellant' | 'thorn_knight' | 'wax_acolyte';
  x: number;
  z: number;
  facingLeft: boolean;
  swingProgress: number;
  flash: number;
  alive: boolean;
  isElite?: boolean;
}

export interface ChestVisualInfo {
  id: string;
  x: number;
  z: number;
  tier: 'reliquary' | 'gilded' | 'cursed';
  opened: boolean;
}

export interface ShrineVisualInfo {
  id: string;
  x: number;
  z: number;
  color: string;
  used: boolean;
}

export interface DiabloAutomapData {
  open: boolean;
  cols: number;
  rows: number;
  explored: Uint8Array;
  playerX: number;
  playerZ: number;
  bosses: { x: number; z: number; dead: boolean }[];
  chests: { x: number; z: number; opened: boolean }[];
  shrines: { x: number; z: number; used: boolean; color: string }[];
  relics: { x: number; z: number; collected: boolean }[];
  elites: { x: number; z: number; alive: boolean }[];
  storyTarget: { x: number; z: number } | null;
  exploredPct: number;
  zoneName: string;
}

export interface NpcVisualInfo {
  role: 'deogracias' | 'tirso';
  name: string;
  x: number;
  z: number;
}

export interface RelicVisualInfo {
  id: string;
  name: string;
  glyph: string;
  color: string;
  x: number;
  z: number;
}

export interface BossVisualInfo {
  bossId: 'seraph' | 'charred_lady' | 'ten_piedad' | 'escribar';
  x: number;
  z: number;
  phase: number;
  state: string;
  flash: number;
  hpRatio: number;
  alive: boolean;
}

export interface OverlayRenderState {
  time: number;
  camera: THREE.PerspectiveCamera;
  playerPos: THREE.Vector3;
  aimWorldPos: THREE.Vector3;
  mouseScreenX: number;
  mouseScreenY: number;
  weather: WeatherMode;
  mounted: boolean;
  promptBadge: { x: number; y: number; z: number; label: string; color: string } | null;
  storyCompass: { targetX: number; targetZ: number; glyph: string; label: string } | null;
  playerVis: PlayerVisualInfo;
  alliesVis: AllyVisualInfo[];
  flagellantsVis: FlagellantVisualInfo[];
  npcsVis: NpcVisualInfo[];
  relicsVis: RelicVisualInfo[];
  chestsVis: ChestVisualInfo[];
  shrinesVis: ShrineVisualInfo[];
  bossesVis: BossVisualInfo[];
  diabloAutomap: DiabloAutomapData | null;
  telegraphs: TelegraphZone[];
  shockwaves: ShockwaveRing[];
  particles: AsciiParticle[];
  lightningArcs: LightningArc[];
  verticalBeams: VerticalBeam[];
  slashArcs: SlashArcEffect[];
  crossSlashes: CrossSlashEffect[];
  afterimages: AfterimageGhost[];
  projectiles: Projectile[];
  floatingTexts: FloatingText[];
  nameplates: NameplateInfo[];
  screenFlash: number;
  screenFlashColor: string;
  showCursor: boolean;
}

export class AsciiOverlayRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private readonly projVec = new THREE.Vector3();
  private readonly rainDrops: RainDrop[] = [];
  private readonly splashes: RainSplash[] = [];
  private splashTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.seedRain(160);
  }

  private seedRain(count: number): void {
    this.rainDrops.length = 0;
    const chars = ['/', '/', '|', '\\', "'"];
    for (let i = 0; i < count; i++) {
      this.rainDrops.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: 440 + Math.random() * 420,
        len: 1 + Math.floor(Math.random() * 2),
        char: chars[i % chars.length],
      });
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.seedRain(Math.min(220, Math.max(110, Math.floor((this.width * this.height) / 5500))));
  }

  private project(
    x: number,
    y: number,
    z: number,
    camera: THREE.PerspectiveCamera
  ): { x: number; y: number; dist: number; visible: boolean } {
    this.projVec.set(x, y, z);
    const dist = this.projVec.distanceTo(camera.position);
    this.projVec.project(camera);
    const visible = this.projVec.z >= -1 && this.projVec.z <= 1;
    return {
      x: (this.projVec.x * 0.5 + 0.5) * this.width,
      y: (-this.projVec.y * 0.5 + 0.5) * this.height,
      dist,
      visible,
    };
  }

  public render(dt: number, state: OverlayRenderState): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Ground Telegraph Circles & Sacred Sigils (underneath characters)
    for (const tg of state.telegraphs) {
      this.drawTelegraph(ctx, tg, state.camera);
    }

    // 2. Expanding ASCII Shockwave Rings
    for (const ring of state.shockwaves) {
      this.drawShockwaveRing(ctx, ring, state.camera);
    }

    // 3. Curved Aim Arc from Player to Crosshair
    if (state.showCursor) {
      this.drawAimArc(ctx, state);
    }

    // 3b. Glowing Pure-ASCII Phantom Afterimages (Just-Dodge / Charged Lunge / Blink Riposte!)
    for (const gh of state.afterimages) {
      this.drawAfterimageGhost(ctx, gh, state.camera);
    }

    // 4. Depth-Sorted Crisp Blasphemous Characters, Mount, Enemies & Boss!
    this.drawDepthSortedActors(ctx, state);

    // 5. Sweeping Sword Slash Arcs & Giant Blistering 'X' Cross-Slashes!
    for (const sl of state.slashArcs) {
      this.drawSlashArc(ctx, sl, state.camera);
    }
    for (const cs of state.crossSlashes) {
      this.drawCrossSlash(ctx, cs, state.camera);
    }

    // 6. Projectiles (Saeta de Sangre spinning thorn rings & Boss fire orbs)
    for (const pr of state.projectiles) {
      const sp = this.project(pr.x, pr.y, pr.z, state.camera);
      if (!sp.visible) continue;
      ctx.save();
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = pr.color;
      ctx.fillText(pr.glyph, sp.x, sp.y);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fff5e4';
      ctx.fillText('+', sp.x, sp.y);
      ctx.restore();
    }

    // 7. Pure-ASCII Combat Particles (Golden Flame Cone, Fiery Cross Sparks, Crimson Blood)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of state.particles) {
      const sp = this.project(p.x, p.y, p.z, state.camera);
      if (!sp.visible) continue;
      const alpha = Math.max(0, 1 - p.age / p.maxAge);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(p.size)}px "JetBrains Mono", monospace`;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 9;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = p.color;
      ctx.fillText(p.char, sp.x, sp.y);
    }
    ctx.restore();

    // 8. Jagged Lightning / Energy Tethers
    for (const arc of state.lightningArcs) {
      this.drawLightningArc(ctx, arc, state.camera);
    }

    // 9. Tall Luminous Vertical Debla de las Luces Cross-Beams
    for (const beam of state.verticalBeams) {
      this.drawVerticalBeam(ctx, beam, state.camera);
    }

    // 10. Atmospheric Rain Streaks & Surface Splash Ripples (0, Q, (o), ~)
    this.updateAndDrawWeather(ctx, dt, state.weather, state.mounted);

    // 11. World-Space Nameplates & Mini Boss Bar
    this.drawNameplates(ctx, state.nameplates, state.camera);

    // 12. Contextual Interaction Prompt (Prie Dieu Altar / NPC / Lore Relic / Boss Execution)
    if (state.promptBadge) {
      const pp = this.project(state.promptBadge.x, state.promptBadge.y, state.promptBadge.z, state.camera);
      if (pp.visible) {
        this.drawPromptBadge(ctx, pp.x, pp.y, state.promptBadge.label, state.promptBadge.color);
      }
    }

    // 12b. Subtle Story Mode Golden ASCII Compass Pointer toward current chapter objective!
    if (state.storyCompass) {
      this.drawStoryCompass(ctx, state.playerPos, state.storyCompass, state.camera);
    }

    // 13. Floating Monospace Damage Numbers
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of state.floatingTexts) {
      const sp = this.project(ft.x, ft.y, ft.z, state.camera);
      if (!sp.visible) continue;
      const t = ft.age / ft.maxAge;
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.font = `700 ${Math.round(14 * ft.scale)}px "JetBrains Mono", monospace`;
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sp.x, sp.y);
    }
    ctx.restore();

    // 14. Translucent Diablo-Style Live Automap Overlay ([U]) — keep playing while navigating!
    if (state.diabloAutomap?.open) {
      this.drawDiabloAutomapOverlay(ctx, state.diabloAutomap, state.time);
    }

    // 15. White '+' Free-Aim Reticle
    if (state.showCursor) {
      ctx.save();
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(255,220,160,0.6)';
      ctx.shadowBlur = 6;
      ctx.fillText('+', state.mouseScreenX, state.mouseScreenY);
      ctx.restore();
    }

    // 16. Brief Screen Flash
    if (state.screenFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, state.screenFlash);
      ctx.fillStyle = state.screenFlashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  private drawDepthSortedActors(ctx: CanvasRenderingContext2D, state: OverlayRenderState): void {
    type DrawItem = { zSort: number; draw: () => void };
    const items: DrawItem[] = [];

    const scaleFromDist = (dist: number, baseFactor = 32) =>
      Math.max(0.55, Math.min(1.85, baseFactor / Math.max(10, dist)));

    // Player
    if (!state.playerVis.dead) {
      const sp = this.project(state.playerVis.x, 0, state.playerVis.z, state.camera);
      if (sp.visible) {
        const sc = scaleFromDist(sp.dist, 34);
        items.push({
          zSort: state.playerVis.z,
          draw: () =>
            drawPenitentSprite(ctx, {
              activeRole: state.playerVis.activeRole,
              x: sp.x,
              y: sp.y,
              scale: sc,
              facingLeft: state.playerVis.facingLeft,
              time: state.time,
              moving: state.playerVis.moving,
              swingProgress: state.playerVis.swingProgress,
              comboStep: state.playerVis.comboStep,
              parryActive: state.playerVis.parryActive,
              riposteReady: state.playerVis.riposteReady,
              dashing: state.playerVis.dashing,
              mounted: state.playerVis.mounted,
              bloodPactActive: state.playerVis.bloodPactActive,
              chargeRatio: state.playerVis.chargeRatio,
              material: state.playerVis.material,
              haloColor: state.playerVis.haloColor,
              cloakColor: state.playerVis.cloakColor,
            }),
        });
      }
    }

    // Hermandad Party Allies
    for (const ally of state.alliesVis) {
      if (!ally.alive) continue;
      const sp = this.project(ally.x, 0, ally.z, state.camera);
      if (!sp.visible) continue;
      const sc = scaleFromDist(sp.dist, 33);
      items.push({
        zSort: ally.z,
        draw: () =>
          drawAllySprite(ctx, {
            role: ally.role,
            x: sp.x,
            y: sp.y,
            scale: sc,
            facingLeft: ally.facingLeft,
            time: state.time,
            moving: ally.moving,
            swingProgress: ally.swingProgress,
            channeling: ally.channeling,
            material: ally.material,
            cloakColor: ally.cloakColor,
            haloColor: ally.haloColor,
          }),
      });
    }

    // Enemies (Flagelante, Caballero de Espina, Acolito de Cera + Diablo Elite Champions!)
    for (const fl of state.flagellantsVis) {
      if (!fl.alive) continue;
      const sp = this.project(fl.x, 0, fl.z, state.camera);
      if (!sp.visible || sp.dist > 58) continue;
      const sc = scaleFromDist(sp.dist, fl.isElite ? 37 : 31);
      items.push({
        zSort: fl.z,
        draw: () => {
          if (fl.isElite) {
            ctx.save();
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffd86b';
            ctx.shadowColor = '#ff9838';
            ctx.shadowBlur = 10;
            for (let k = 0; k < 8; k++) {
              const a = state.time * 2.2 + (k / 8) * Math.PI * 2;
              ctx.fillText(k % 2 === 0 ? '†' : '*', sp.x + Math.cos(a) * 28 * sc, sp.y - 4 + Math.sin(a) * 11 * sc);
            }
            ctx.restore();
          }
          drawFlagellantSprite(ctx, {
            kind: fl.kind,
            x: sp.x,
            y: sp.y,
            scale: sc,
            facingLeft: fl.facingLeft,
            time: state.time,
            swingProgress: fl.swingProgress,
            flash: fl.flash,
          });
        },
      });
    }

    // Diablo Loot Chests ([¤]) floating ASCII glimmer!
    for (const ch of state.chestsVis) {
      if (ch.opened) continue;
      const sp = this.project(ch.x, 2.2 + Math.sin(state.time * 3.5 + ch.x) * 0.2, ch.z, state.camera);
      if (!sp.visible || sp.dist > 56) continue;
      const col = ch.tier === 'cursed' ? '#d4a3ff' : ch.tier === 'gilded' ? '#ffe074' : '#f2c166';
      items.push({
        zSort: ch.z,
        draw: () => {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = col;
          ctx.shadowBlur = 14;
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = col;
          ctx.fillText('[¤]', sp.x, sp.y);
          ctx.restore();
        },
      });
    }

    // Diablo Buff Shrines ([▲]) floating ASCII pillar rune!
    for (const sh of state.shrinesVis) {
      if (sh.used) continue;
      const sp = this.project(sh.x, 3.6 + Math.sin(state.time * 3.2 + sh.z) * 0.24, sh.z, state.camera);
      if (!sp.visible || sp.dist > 58) continue;
      items.push({
        zSort: sh.z,
        draw: () => {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = sh.color;
          ctx.shadowBlur = 16;
          ctx.font = '700 18px "JetBrains Mono", monospace';
          ctx.fillStyle = sh.color;
          ctx.fillText('▲', sp.x, sp.y);
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#fff5dc';
          const a = state.time * 2.8;
          ctx.fillText('+', sp.x + Math.cos(a) * 16, sp.y + Math.sin(a) * 8);
          ctx.fillText('*', sp.x - Math.cos(a) * 16, sp.y - Math.sin(a) * 8);
          ctx.restore();
        },
      });
    }

    // Pure-ASCII NPCs (Deogracias & Tirso)
    for (const npc of state.npcsVis) {
      const sp = this.project(npc.x, 0, npc.z, state.camera);
      if (!sp.visible || sp.dist > 54) continue;
      const sc = scaleFromDist(sp.dist, 33);
      items.push({
        zSort: npc.z,
        draw: () =>
          drawNpcSprite(ctx, {
            role: npc.role,
            x: sp.x,
            y: sp.y,
            scale: sc,
            time: state.time,
          }),
      });
    }

    // Glowing Collectible Lore Relics floating in pure ASCII!
    for (const rel of state.relicsVis) {
      const sp = this.project(rel.x, 2.0 + Math.sin(state.time * 3 + rel.x) * 0.25, rel.z, state.camera);
      if (!sp.visible || sp.dist > 54) continue;
      items.push({
        zSort: rel.z,
        draw: () => {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = rel.color;
          ctx.shadowBlur = 16;
          ctx.font = '700 20px "JetBrains Mono", monospace';
          ctx.fillStyle = '#fff5d8';
          ctx.fillText(rel.glyph, sp.x, sp.y);
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = rel.color;
          const a = state.time * 2.4;
          ctx.fillText('*', sp.x + Math.cos(a) * 14, sp.y + Math.sin(a) * 8);
          ctx.fillText('·', sp.x - Math.cos(a) * 14, sp.y - Math.sin(a) * 8);
          ctx.restore();
        },
      });
    }

    // All 3 Colossal Bosses (Serafín del Milagro, Nuestra Señora de la Faz Denegrida, Ten Piedad!)
    for (const bv of state.bossesVis) {
      if (!bv.alive) continue;
      const sp = this.project(bv.x, 0, bv.z, state.camera);
      if (!sp.visible || sp.dist > 62) continue;
      const sc = scaleFromDist(sp.dist, 42);
      items.push({
        zSort: bv.z,
        draw: () =>
          drawSeraphBossSprite(ctx, {
            bossId: bv.bossId,
            x: sp.x,
            y: sp.y,
            scale: sc,
            time: state.time,
            phase: bv.phase,
            state: bv.state,
            flash: bv.flash,
            hpRatio: bv.hpRatio,
          }),
      });
    }

    // Painter's algorithm: furthest north (-Z) drawn first, closest south (+Z) drawn in front
    items.sort((a, b) => a.zSort - b.zSort);
    for (const item of items) {
      item.draw();
    }
  }

  private drawTelegraph(ctx: CanvasRenderingContext2D, tg: TelegraphZone, camera: THREE.PerspectiveCamera): void {
    const progress = Math.min(1, tg.age / tg.duration);
    const segments = tg.kind === 'sacred_sigil' ? 32 : 28;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = tg.color;
    ctx.shadowBlur = tg.kind === 'sacred_sigil' ? 12 : 7;

    if (tg.kind === 'sacred_sigil') {
      const alpha = Math.min(1, (1 - progress) * 2.5);
      ctx.globalAlpha = alpha * 0.92;
      const runes = ['*', '+', '†', '§', '·', 'o'];
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = tg.color;

      for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2 + tg.age * 0.65;
        const wx = tg.x + Math.cos(a) * tg.radius;
        const wz = tg.z + Math.sin(a) * tg.radius;
        const sp = this.project(wx, 0.14, wz, camera);
        if (!sp.visible) continue;
        ctx.fillText(runes[i % runes.length], sp.x, sp.y);
      }

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - tg.age * 1.1;
        const r = tg.radius * (0.35 + 0.25 * Math.sin(tg.age * 3 + i));
        const sp = this.project(tg.x + Math.cos(a) * r, 0.16, tg.z + Math.sin(a) * r, camera);
        if (!sp.visible) continue;
        ctx.fillStyle = i % 2 === 0 ? '#fff2be' : tg.color;
        ctx.fillText(i % 3 === 0 ? '†' : '*', sp.x, sp.y);
      }
      ctx.restore();
      return;
    }

    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = tg.color;
    ctx.globalAlpha = 0.72 + progress * 0.28;

    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2 + tg.age * 0.4;
      const wx = tg.x + Math.cos(a) * tg.radius;
      const wz = tg.z + Math.sin(a) * tg.radius;
      const sp = this.project(wx, 0.12, wz, camera);
      if (!sp.visible) continue;
      ctx.fillText(i % 4 === 0 ? '+' : '·', sp.x, sp.y);
    }

    const innerR = tg.radius * progress;
    ctx.globalAlpha = 0.35 + progress * 0.55;
    ctx.fillStyle = progress > 0.78 ? '#ffeed4' : tg.color;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sp = this.project(tg.x + Math.cos(a) * innerR, 0.14, tg.z + Math.sin(a) * innerR, camera);
      if (!sp.visible) continue;
      ctx.fillText(progress > 0.8 ? '*' : '.', sp.x, sp.y);
    }

    const cp = this.project(tg.x, 0.15, tg.z, camera);
    if (cp.visible) {
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillStyle = progress > 0.75 ? '#ffffff' : tg.color;
      ctx.fillText('†', cp.x, cp.y);
    }
    ctx.restore();
  }

  private drawShockwaveRing(ctx: CanvasRenderingContext2D, ring: ShockwaveRing, camera: THREE.PerspectiveCamera): void {
    const t = ring.age / ring.maxAge;
    const r = ring.radius + (ring.maxRadius - ring.radius) * (1 - Math.pow(1 - t, 2));
    const count = Math.max(20, Math.round(r * 7));

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ring.color;
    ctx.shadowColor = ring.color;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= count; i++) {
      const a = (i / count) * Math.PI * 2;
      const sp = this.project(ring.x + Math.cos(a) * r, 0.35, ring.z + Math.sin(a) * r, camera);
      if (!sp.visible) continue;
      if (!started) {
        ctx.moveTo(sp.x, sp.y);
        started = true;
      } else {
        ctx.lineTo(sp.x, sp.y);
      }
    }
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    for (let i = 0; i < count; i += 2) {
      const a = (i / count) * Math.PI * 2;
      const sp = this.project(ring.x + Math.cos(a) * r, 0.35, ring.z + Math.sin(a) * r, camera);
      if (!sp.visible) continue;
      const ch = ring.glyphs[i % ring.glyphs.length] ?? '*';
      ctx.fillText(ch, sp.x, sp.y);
    }
    ctx.restore();
  }

  private drawAimArc(ctx: CanvasRenderingContext2D, state: OverlayRenderState): void {
    const dx = state.aimWorldPos.x - state.playerPos.x;
    const dz = state.aimWorldPos.z - state.playerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.2) return;

    const aimAngle = Math.atan2(dz, dx);
    const arcRadius = Math.min(7.5, Math.max(3.6, dist * 0.58));
    const spread = 0.85;

    ctx.save();
    ctx.beginPath();
    let started = false;
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const a = aimAngle - spread + (i / steps) * spread * 2;
      const wx = state.playerPos.x + Math.cos(a) * arcRadius;
      const wz = state.playerPos.z + Math.sin(a) * arcRadius;
      const sp = this.project(wx, 0.25, wz, state.camera);
      if (!sp.visible) continue;
      if (!started) {
        ctx.moveTo(sp.x, sp.y);
        started = true;
      } else {
        ctx.lineTo(sp.x, sp.y);
      }
    }
    ctx.strokeStyle = 'rgba(235, 228, 214, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  private drawSlashArc(ctx: CanvasRenderingContext2D, sl: SlashArcEffect, camera: THREE.PerspectiveCamera): void {
    const t = sl.age / sl.maxAge;
    const glyphs = ['/', '\\', '*', '+', '†', '='];
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = sl.color;
    ctx.shadowColor = sl.color;
    ctx.shadowBlur = 12;

    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const a = sl.angle + (frac - 0.5) * sl.arcSpread * sl.direction;
      const r = sl.radius * (0.75 + 0.35 * t);
      const sp = this.project(sl.x + Math.cos(a) * r, 1.35, sl.z + Math.sin(a) * r, camera);
      if (!sp.visible) continue;
      ctx.fillText(glyphs[i % glyphs.length], sp.x, sp.y);
    }
    ctx.restore();
  }

  private drawCrossSlash(ctx: CanvasRenderingContext2D, cs: CrossSlashEffect, camera: THREE.PerspectiveCamera): void {
    const sp = this.project(cs.x, cs.y, cs.z, camera);
    if (!sp.visible) return;
    const t = cs.age / cs.maxAge;
    const fade = Math.max(0, 1 - t * t);
    const span = cs.size * (0.65 + 0.55 * t);

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = cs.color;
    ctx.shadowBlur = 18;
    ctx.font = '700 16px "JetBrains Mono", monospace';

    const steps = 9;
    for (let i = -steps; i <= steps; i++) {
      const d = (i / steps) * span;
      ctx.fillStyle = Math.abs(i) <= 2 ? '#ffffff' : cs.color;
      ctx.fillText(i === 0 ? '†' : '/', sp.x + d, sp.y - d * 0.72);
      ctx.fillText(i === 0 ? '†' : '\\', sp.x + d, sp.y + d * 0.72);
    }
    ctx.restore();
  }

  private drawAfterimageGhost(ctx: CanvasRenderingContext2D, gh: AfterimageGhost, camera: THREE.PerspectiveCamera): void {
    const sp = this.project(gh.x, 0, gh.z, camera);
    if (!sp.visible) return;
    const alpha = Math.max(0, (1 - gh.age / gh.maxAge) * 0.75);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = gh.color;
    ctx.shadowColor = gh.color;
    ctx.shadowBlur = 12;
    const rows = ['  ^  ', ' /#\\ ', '/~†~\\', ' /|\\ ', ' / \\ '];
    rows.forEach((line, idx) => {
      ctx.fillText(line.replace('#', gh.glyph), sp.x, sp.y - 54 + idx * 11);
    });
    ctx.restore();
  }

  private drawLightningArc(ctx: CanvasRenderingContext2D, arc: LightningArc, camera: THREE.PerspectiveCamera): void {
    if (arc.points.length < 2) return;
    const t = arc.age / arc.maxAge;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 2.0;
    ctx.shadowColor = arc.color;
    ctx.shadowBlur = 14;

    ctx.beginPath();
    let started = false;
    for (const pt of arc.points) {
      const sp = this.project(pt.x, pt.y, pt.z, camera);
      if (!sp.visible) continue;
      if (!started) {
        ctx.moveTo(sp.x, sp.y);
        started = true;
      } else {
        ctx.lineTo(sp.x, sp.y);
      }
    }
    ctx.stroke();

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fff0d0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const boltChars = ['z', 'Z', '/', '\\', '*', '+'];
    for (let i = 0; i < arc.points.length; i++) {
      const sp = this.project(arc.points[i].x, arc.points[i].y, arc.points[i].z, camera);
      if (!sp.visible) continue;
      ctx.fillText(boltChars[i % boltChars.length], sp.x, sp.y);
    }
    ctx.restore();
  }

  private drawVerticalBeam(ctx: CanvasRenderingContext2D, beam: VerticalBeam, camera: THREE.PerspectiveCamera): void {
    const t = beam.age / beam.maxAge;
    const fade = Math.max(0, 1 - t * t);
    const base = this.project(beam.x, 0.2, beam.z, camera);
    const top = this.project(beam.x, 19.5, beam.z, camera);
    if (!base.visible && !top.visible) return;

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = beam.color;
    ctx.shadowBlur = 20;

    const colChars = ['|', '!', '†', '#', 'I', ':', '*', '+'];
    const heightPx = Math.max(120, Math.abs(base.y - top.y));
    const rows = Math.min(44, Math.floor(heightPx / 10));
    const colWidthPx = Math.max(14, beam.radius * 12 * (1 - t * 0.45));

    for (let r = 0; r < rows; r++) {
      const frac = r / rows;
      const py = base.y - frac * heightPx;
      const px = base.x + (top.x - base.x) * frac;

      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(colChars[(r + Math.floor(beam.age * 30)) % colChars.length], px, py);

      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = beam.color;
      ctx.fillText('|', px - colWidthPx * 0.45, py);
      ctx.fillText('|', px + colWidthPx * 0.45, py);
      if (r % 2 === 0) {
        ctx.fillText(':', px - colWidthPx * 0.85, py);
        ctx.fillText(':', px + colWidthPx * 0.85, py);
      }
    }

    const crossY = base.y - heightPx * 0.28;
    const crossSpan = beam.crossWidth * 26 * (1 - t * 0.35);
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fff9eb';
    for (let x = -crossSpan; x <= crossSpan; x += 12) {
      const ch = Math.abs(x) < 18 ? '†' : Math.abs(x) < crossSpan * 0.55 ? '=' : '-';
      ctx.fillText(ch, base.x + x, crossY);
    }

    ctx.restore();
  }

  private updateAndDrawWeather(
    ctx: CanvasRenderingContext2D,
    dt: number,
    weather: WeatherMode,
    mounted: boolean
  ): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (weather === 'embers') {
      ctx.font = '600 12px "JetBrains Mono", monospace';
      for (const drop of this.rainDrops) {
        drop.y -= drop.speed * 0.08 * dt;
        drop.x += Math.sin(drop.y * 0.02) * 28 * dt;
        if (drop.y < -20) {
          drop.y = this.height + 20;
          drop.x = Math.random() * this.width;
        }
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#f2b857';
        ctx.fillText(drop.len === 1 ? '.' : '*', drop.x, drop.y);
      }
      ctx.restore();
      return;
    }

    const isBlood = weather === 'blood_storm';
    const windX = isBlood ? -210 : -135;
    const speedMult = (isBlood ? 1.38 : 1.0) * (mounted ? 1.18 : 1.0);

    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = isBlood ? 'rgba(218, 92, 92, 0.52)' : 'rgba(155, 198, 212, 0.44)';
    for (const drop of this.rainDrops) {
      drop.x += windX * dt;
      drop.y += drop.speed * speedMult * dt;
      if (drop.y > this.height + 20 || drop.x < -20) {
        drop.x = Math.random() * (this.width + 240);
        drop.y = -15 - Math.random() * 80;
      }
      ctx.fillText('/', drop.x, drop.y);
      if (drop.len > 1) {
        ctx.fillText('/', drop.x + 4, drop.y - 11);
      }
    }

    this.splashTimer += dt * (isBlood ? 48 : 30);
    const splashChars = ['0', 'Q', 'o', '(o)', '~'];
    while (this.splashTimer >= 1) {
      this.splashTimer -= 1;
      if (this.splashes.length < 75) {
        this.splashes.push({
          x: Math.random() * this.width,
          y: 80 + Math.random() * (this.height - 140),
          age: 0,
          maxAge: 0.28 + Math.random() * 0.25,
          glyph: splashChars[Math.floor(Math.random() * splashChars.length)],
        });
      }
    }

    ctx.font = '700 12px "JetBrains Mono", monospace';
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i];
      sp.age += dt;
      if (sp.age >= sp.maxAge) {
        this.splashes.splice(i, 1);
        continue;
      }
      const alpha = (1 - sp.age / sp.maxAge) * 0.56;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isBlood ? '#e07a7a' : '#a8d1dc';
      ctx.fillText(sp.glyph, sp.x, sp.y);
    }

    ctx.restore();
  }

  private drawNameplates(
    ctx: CanvasRenderingContext2D,
    nameplates: NameplateInfo[],
    camera: THREE.PerspectiveCamera
  ): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    for (const np of nameplates) {
      const sp = this.project(np.x, np.y, np.z, camera);
      if (!sp.visible) continue;

      ctx.font = np.isBoss
        ? '700 12px "JetBrains Mono", monospace'
        : '600 11px "JetBrains Mono", monospace';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 5;
      ctx.fillStyle = np.isBoss ? '#f6d4c4' : np.isPlayer ? '#f4f0e8' : '#d5dce2';
      ctx.fillText(np.name, sp.x, sp.y - 4);

      if (np.isBoss || np.hp < np.maxHp) {
        const bw = np.isBoss ? 76 : 44;
        const bh = np.isBoss ? 4 : 3;
        const bx = sp.x - bw * 0.5;
        const by = sp.y - 1;
        ctx.fillStyle = 'rgba(10, 8, 12, 0.85)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        const pct = Math.max(0, Math.min(1, np.hp / np.maxHp));
        ctx.fillStyle = np.isBoss ? '#c93434' : np.isPlayer ? '#d44242' : '#7ba882';
        ctx.fillRect(bx, by, bw * pct, bh);
      }
    }
    ctx.restore();
  }

  private drawStoryCompass(
    ctx: CanvasRenderingContext2D,
    playerPos: THREE.Vector3,
    target: { targetX: number; targetZ: number; glyph: string; label: string },
    camera: THREE.PerspectiveCamera
  ): void {
    const dist = Math.hypot(target.targetX - playerPos.x, target.targetZ - playerPos.z);
    if (dist < 4.8) return;

    const pScreen = this.project(playerPos.x, 1.8, playerPos.z, camera);
    const tScreen = this.project(target.targetX, 1.8, target.targetZ, camera);
    const dx = tScreen.x - pScreen.x;
    const dy = tScreen.y - pScreen.y;
    const ang = Math.atan2(dy, dx);

    const orbitR = Math.min(138, Math.max(76, dist * 4.5));
    const cx = Math.max(110, Math.min(this.width - 110, pScreen.x + Math.cos(ang) * orbitR));
    const cy = Math.max(95, Math.min(this.height - 110, pScreen.y + Math.sin(ang) * orbitR * 0.72));

    const arrows = ['►', '↘', '▼', '↙', '◄', '↖', '▲', '↗'];
    const sector = Math.round((((ang * 180) / Math.PI + 360) % 360) / 45) % 8;

    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = `${arrows[sector]} ${Math.round(dist)}m ${target.glyph}`;
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(10, 8, 12, 0.82)';
    ctx.strokeStyle = 'rgba(234, 184, 84, 0.78)';
    ctx.lineWidth = 1;
    ctx.fillRect(cx - w * 0.5, cy - 10, w, 20);
    ctx.strokeRect(cx - w * 0.5, cy - 10, w, 20);
    ctx.fillStyle = '#f5d06e';
    ctx.shadowColor = '#f5b842';
    ctx.shadowBlur = 8;
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  private drawDiabloAutomapOverlay(
    ctx: CanvasRenderingContext2D,
    map: DiabloAutomapData,
    time: number
  ): void {
    const mw = Math.max(360, Math.min(this.width - 430, 620));
    const mh = Math.max(260, Math.min(this.height * 0.58, 430));
    const ox = (this.width - mw) * 0.5;
    const oy = (this.height - mh) * 0.5 - 6;

    const toPx = (wx: number, wz: number): [number, number] => [
      ox + ((wx - WORLD_BOUNDS.minX) / WORLD_BOUNDS.width) * mw,
      oy + ((wz - WORLD_BOUNDS.minZ) / WORLD_BOUNDS.height) * mh,
    ];

    ctx.save();
    // Translucent Diablo-style smoke veil (lets you see combat right through it!)
    ctx.fillStyle = 'rgba(5, 4, 8, 0.44)';
    ctx.fillRect(ox - 16, oy - 28, mw + 32, mh + 52);
    ctx.strokeStyle = 'rgba(205, 165, 92, 0.38)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 16, oy - 28, mw + 32, mh + 52);

    // Header bar
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(242, 214, 156, 0.88)';
    ctx.fillText(`AUTOMAPA DIABLO · ${map.zoneName.toUpperCase()}  (${map.exploredPct}% EXPLORADO)`, ox - 6, oy - 10);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(180, 170, 155, 0.78)';
    ctx.fillText('[U] Cerrar', ox + mw + 6, oy - 10);

    // Fog-of-War Explored Terrain Grid
    const cw = mw / map.cols;
    const ch = mh / map.rows;
    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) {
        if (map.explored[r * map.cols + c] > 0) {
          ctx.fillStyle = 'rgba(148, 126, 94, 0.14)';
          ctx.fillRect(ox + c * cw, oy + r * ch, cw + 0.5, ch + 0.5);
        }
      }
    }

    // Region outlines & labels (translucent Diablo dungeon lines!)
    const boxes: [number, number, number, number, string, string][] = [
      [-60, -128, 60, -24, 'ATRIO DEL MILAGRO (N)', 'rgba(218, 92, 92, 0.55)'],
      [-36, -24, 36, 44, 'ALBERO', 'rgba(220, 186, 114, 0.5)'],
      [-158, -52, -36, 42, 'OSARIO (O)', 'rgba(232, 174, 72, 0.55)'],
      [36, -52, 158, 42, 'ESPINAS (E)', 'rgba(142, 188, 112, 0.55)'],
      [-52, 44, 52, 138, 'CIPRESES (S)', 'rgba(104, 178, 162, 0.55)'],
      [-158, 42, -52, 138, 'CRIPTA (SO)', 'rgba(176, 134, 236, 0.55)'],
      [52, 42, 158, 138, 'CLAUSTRO (SE)', 'rgba(224, 108, 108, 0.55)'],
    ];
    ctx.lineWidth = 1;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const [x0, z0, x1, z1, label, col] of boxes) {
      const [px0, py0] = toPx(x0, z0);
      const [px1, py1] = toPx(x1, z1);
      ctx.strokeStyle = col;
      ctx.strokeRect(px0, py0, px1 - px0, py1 - py0);
      ctx.fillStyle = col;
      ctx.fillText(label, (px0 + px1) * 0.5, py0 + 12);
    }

    // Major Roads & Ash River
    ctx.strokeStyle = 'rgba(210, 198, 175, 0.32)';
    ctx.lineWidth = 2;
    const drawLine = (x0: number, z0: number, x1: number, z1: number) => {
      const [a, b] = toPx(x0, z0);
      const [c, d] = toPx(x1, z1);
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.stroke();
    };
    drawLine(0, 132, 0, -96);
    drawLine(-126, 4, 126, 4);
    drawLine(-118, 88, 116, 88);
    drawLine(-88, 4, -88, 92);
    drawLine(88, 4, 88, 92);

    ctx.strokeStyle = 'rgba(94, 172, 198, 0.55)';
    ctx.lineWidth = 4;
    drawLine(-52, 43, 52, 43);

    // Markers (ASCII glyphs!)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 12px "JetBrains Mono", monospace';

    for (const a of ALTAR_LOCATIONS) {
      const [x, y] = toPx(a.x, a.z);
      ctx.fillStyle = '#ffd25c';
      ctx.fillText('§', x, y);
    }
    for (const n of WORLD_NPCS) {
      const [x, y] = toPx(n.x, n.z);
      ctx.fillStyle = '#f5cb6e';
      ctx.fillText('?', x, y);
    }
    for (const r of map.relics) {
      if (r.collected) continue;
      const [x, y] = toPx(r.x, r.z);
      ctx.fillStyle = '#d4b2ff';
      ctx.fillText('*', x, y);
    }
    for (const ch of map.chests) {
      if (ch.opened) continue;
      const [x, y] = toPx(ch.x, ch.z);
      ctx.fillStyle = '#ffe078';
      ctx.fillText('¤', x, y);
    }
    for (const sh of map.shrines) {
      if (sh.used) continue;
      const [x, y] = toPx(sh.x, sh.z);
      ctx.fillStyle = sh.color;
      ctx.fillText('▲', x, y);
    }
    for (const el of map.elites) {
      if (!el.alive) continue;
      const [x, y] = toPx(el.x, el.z);
      ctx.fillStyle = '#ff9d42';
      ctx.fillText('E', x, y);
    }
    for (const b of map.bosses) {
      const [x, y] = toPx(b.x, b.z);
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillStyle = b.dead ? '#7fe08d' : '#ff5252';
      ctx.fillText(b.dead ? '✓' : '†', x, y);
    }
    if (map.storyTarget) {
      const [tx, ty] = toPx(map.storyTarget.x, map.storyTarget.z);
      const pulse = 8 + Math.sin(time * 5.5) * 4;
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player '@' blinking marker
    const [px, py] = toPx(map.playerX, map.playerZ);
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillStyle = Math.sin(time * 8) > -0.35 ? '#ffffff' : '#ffe082';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.fillText('@', px, py);

    // Compact legend footer
    ctx.shadowBlur = 0;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(218, 210, 198, 0.8)';
    ctx.fillText(
      '@ Tú   † Jefe   E Campeón   ¤ Cofre   ▲ Altar Buff   * Reliquia   § Reclinatorio   ? Testigo',
      ox + mw * 0.5,
      oy + mh + 13
    );
    ctx.restore();
  }

  private drawPromptBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string,
    color: string
  ): void {
    ctx.save();
    ctx.font = '700 12px "JetBrains Mono", monospace';
    const w = ctx.measureText(label).width + 20;
    const h = 24;
    ctx.fillStyle = 'rgba(10, 8, 12, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.fillRect(x - w * 0.5, y - h * 0.5, w, h);
    ctx.strokeRect(x - w * 0.5, y - h * 0.5, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(label, x, y + 1);
    ctx.restore();
  }
}
