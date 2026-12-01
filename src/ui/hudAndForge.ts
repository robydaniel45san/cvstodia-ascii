import * as THREE from 'three';
import {
  computeBuildStats,
  EQUIP_SLOTS,
  FORGE_MATERIALS,
  getMaterialById,
  getRuneById,
  PENITENT_RUNES,
  WORLD_BANK,
} from '../data/materialsAndRunes';
import { HERO_ROLES, HeroRoleId } from '../data/heroRoles';
import {
  STORY_CUTSCENES,
  StoryChoiceModalData,
  StoryCutscene,
} from '../data/storyCampaign';
import {
  ALTAR_LOCATIONS,
  DIABLO_CHESTS,
  DIABLO_SHRINES,
  getUpgradeCost,
  LORE_RELICS,
  LoreRelicDef,
  WORLD_BOUNDS,
  WORLD_NPCS,
  ZONE_WAYPOINTS,
  ZoneId,
} from '../data/worldLore';
import { AsciiRenderPipeline, tagAsciiMesh } from '../rendering/asciiPipeline';
import { createPenitentRig, PenitentRig } from '../rendering/models3d';
import { drawSacredAsciiHalo, getPenitentForgeAsciiShowcase } from '../rendering/blasphemousSprites';
import { CvstodiaGameEngine } from '../game/worldAndCombat';
import { HudSnapshot, PlayerBuild } from '../types';

const HALO_PRESETS = [
  { name: 'Fuego del Milagro', color: '#ff9d3b' },
  { name: 'Sangre Consagrada', color: '#e63946' },
  { name: 'Oro de Custodia', color: '#f5d061' },
  { name: 'Ceniza Pálida', color: '#d8e2ec' },
  { name: 'Vigilia Violeta', color: '#a985ff' },
];

const CLOAK_PRESETS = [
  { name: 'Carmesí Penitente', color: '#8c1d24' },
  { name: 'Índigo Vigilia', color: '#2b3a6e' },
  { name: 'Ceniza Oscura', color: '#3b3c42' },
  { name: 'Ciprés Santo', color: '#24473e' },
  { name: 'Ocre Mártir', color: '#7a4b1f' },
];

class ForgePreviewStage {
  private readonly pipeline: AsciiRenderPipeline;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly rig: PenitentRig;
  private readonly flamePoints: THREE.Mesh[] = [];
  private readonly artCtx: CanvasRenderingContext2D;
  private currentBuild: PlayerBuild | null = null;
  public mode: 'art' | 'ascii3d' = 'art';
  private rafId = 0;
  private active = false;
  private yaw = 0.25;
  private pitch = 0.04;
  private zoom = 7.45;
  private panY = 1.68;
  private artZoom = 2.65;
  private artFacingLeft = false;
  private elapsed = 0;
  private lastTs = 0;
  private draggingMode: 'none' | 'rotate' | 'pan' = 'none';
  private lastMouseX = 0;
  private lastMouseY = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly artCanvas: HTMLCanvasElement,
    sharedAtlas: THREE.CanvasTexture
  ) {
    this.artCtx = artCanvas.getContext('2d')!;
    this.pipeline = new AsciiRenderPipeline(canvas, {
      cellW: 5,
      cellH: 8,
      bloomStrength: 0.85,
      bgTint: 0.14,
      sharedAtlas,
    });
    this.pipeline.crtEnabled = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030305);
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.2, 40);

    this.scene.add(new THREE.HemisphereLight(0xf0f4fa, 0x2a2422, 1.55));
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(3.2, 5.2, 5.5);
    this.scene.add(keyLight);

    const frontFill = new THREE.DirectionalLight(0xd8e4f5, 1.25);
    frontFill.position.set(-2.5, 2.2, 4.8);
    this.scene.add(frontFill);

    const rimLight = new THREE.PointLight(0xff8432, 18, 14, 1.3);
    rimLight.position.set(-2.4, 3.0, -1.6);
    this.scene.add(rimLight);

    this.rig = createPenitentRig({ role: 'player', includeHorse: false });
    this.rig.haloGroup.scale.setScalar(1.22);
    this.rig.haloGroup.position.set(0, 2.74, -0.18);
    this.scene.add(this.rig.root);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8d3b });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 + (i % 3) * 0.04, 0), flameMat);
      m.position.set(-1.9 + i * 0.14, 1.15 + Math.sin(i * 0.6) * 0.18, -0.35);
      tagAsciiMesh(m, WORLD_BANK.EMISSIVE, 0.95, 1.0);
      this.scene.add(m);
      this.flamePoints.push(m);
    }

    this.bindInteractions();
    this.applyModeVisibility();
  }

  public setMode(mode: 'art' | 'ascii3d'): void {
    this.mode = mode;
    this.applyModeVisibility();
    this.resize();
  }

  private applyModeVisibility(): void {
    this.artCanvas.style.display = this.mode === 'art' ? 'block' : 'none';
    this.canvas.style.display = this.mode === 'ascii3d' ? 'block' : 'none';
  }

  private bindInteractions(): void {
    const bindTarget = (el: HTMLElement) => {
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      el.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.draggingMode = e.button === 1 ? 'pan' : 'rotate';
      });
      el.addEventListener(
        'wheel',
        (e) => {
          if (!this.active) return;
          e.preventDefault();
          this.zoom = Math.max(3.8, Math.min(9.5, this.zoom + e.deltaY * 0.004));
          this.artZoom = Math.max(1.8, Math.min(3.5, this.artZoom - e.deltaY * 0.0012));
        },
        { passive: false }
      );
    };
    bindTarget(this.canvas);
    bindTarget(this.artCanvas);

    window.addEventListener('mousemove', (e) => {
      if (!this.active || this.draggingMode === 'none') return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (this.draggingMode === 'rotate') {
        this.yaw += dx * 0.012;
        this.pitch = Math.max(-0.45, Math.min(0.65, this.pitch + dy * 0.008));
        if (Math.abs(dx) > 2) this.artFacingLeft = dx < 0;
      } else {
        this.panY = Math.max(0.7, Math.min(2.6, this.panY + dy * 0.008));
      }
    });
    window.addEventListener('mouseup', () => {
      this.draggingMode = 'none';
    });
  }

  public syncBuild(build: PlayerBuild): void {
    this.currentBuild = structuredClone(build);
    const mat = getMaterialById(build.materialId);
    this.rig.applyBuild(mat, build.haloColor, build.cloakColor);
  }

  private renderArtShowcase(): void {
    const ctx = this.artCtx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.artCanvas.width / dpr;
    const h = this.artCanvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 18, w * 0.5, h * 0.5, w * 0.72);
    grad.addColorStop(0, '#181014');
    grad.addColorStop(1, '#040306');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bgMat = this.currentBuild ? getMaterialById(this.currentBuild.materialId) : FORGE_MATERIALS[0];
    ctx.fillStyle = 'rgba(130, 112, 96, 0.14)';
    for (let row = 0; row < 20; row++) {
      for (let col = 0; col < 32; col++) {
        const ch = bgMat.ramp[(row * 3 + col) % bgMat.ramp.length];
        if (ch !== ' ') ctx.fillText(ch, (col + 0.5) * (w / 32), (row + 0.5) * (h / 20));
      }
    }
    const emberChars = ['*', '+', ':', '.', '†', '§'];
    for (let i = 0; i < 24; i++) {
      const ex = 26 + ((i * 19 + this.elapsed * 22) % (w * 0.42));
      const ey = h * 0.58 + Math.sin(this.elapsed * 3.5 + i * 0.8) * 18 - (i % 5) * 4;
      ctx.fillStyle = i % 2 === 0 ? '#ff9d3b' : '#ffe099';
      ctx.shadowColor = '#ff7b29';
      ctx.shadowBlur = 8;
      ctx.fillText(emberChars[i % emberChars.length], ex, ey);
    }
    ctx.restore();

    if (!this.currentBuild) return;

    const showcase = getPenitentForgeAsciiShowcase(bgMat, this.currentBuild.cloakColor);
    const sc = Math.min(1.02, (h * 0.8) / showcase.height) * (this.artZoom / 2.65);

    drawSacredAsciiHalo(
      ctx,
      w * 0.5 - 6 * sc,
      h * 0.87 - showcase.height * sc * 0.78,
      44 * sc,
      this.currentBuild.haloColor,
      this.elapsed,
      18,
      1.3
    );

    ctx.save();
    ctx.translate(w * 0.5, h * 0.87);
    if (this.artFacingLeft) ctx.scale(-1, 1);
    const dw = showcase.width * sc;
    const dh = showcase.height * sc;
    ctx.drawImage(showcase, -dw * 0.5, -dh * 0.94, dw, dh);
    ctx.restore();

    const activeRunes = this.currentBuild.socketedRunes
      .map((id) => getRuneById(id))
      .filter((r): r is NonNullable<typeof r> => r !== null);
    ctx.save();
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    activeRunes.forEach((rune, idx) => {
      const a = this.elapsed * 1.1 + (idx / Math.max(1, activeRunes.length)) * Math.PI * 2;
      const rx = w * 0.5 + Math.cos(a) * 98;
      const ry = h * 0.46 + Math.sin(a) * 44;
      ctx.shadowColor = rune.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = rune.color;
      ctx.fillText(rune.glyph, rx, ry);
    });
    ctx.restore();
  }

  public start(): void {
    if (this.active) return;
    this.active = true;
    this.resize();
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.elapsed += dt;

      if (this.mode === 'art') {
        this.renderArtShowcase();
        return;
      }

      if (this.draggingMode === 'none') this.yaw += dt * 0.22;
      this.rig.root.rotation.y = this.yaw;
      this.rig.haloGroup.rotation.z = this.elapsed * 0.9;
      this.rig.cloak.rotation.x = 0.16 + Math.sin(this.elapsed * 2.5) * 0.06;
      this.flamePoints.forEach((m, i) => {
        m.position.y = 1.12 + Math.sin(this.elapsed * 5.2 + i * 0.7) * 0.22;
        m.scale.setScalar(0.75 + Math.sin(this.elapsed * 8 + i) * 0.35);
      });

      this.camera.position.set(0, this.panY + Math.sin(this.pitch) * this.zoom, Math.cos(this.pitch) * this.zoom);
      this.camera.lookAt(0, this.panY, 0);
      this.pipeline.render(this.scene, this.camera, this.elapsed);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    this.active = false;
    cancelAnimationFrame(this.rafId);
  }

  public resize(): void {
    const parent = this.canvas.parentElement!;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(280, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.artCanvas.width = Math.floor(w * dpr);
    this.artCanvas.height = Math.floor(h * dpr);
    this.artCanvas.style.width = `${w}px`;
    this.artCanvas.style.height = `${h}px`;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.pipeline.resize(w, h);
  }
}

type ActiveModal = 'none' | 'forge' | 'map' | 'codex' | 'altar' | 'dialogue' | 'relic' | 'cutscene' | 'choice';

export class GameUiController {
  private readonly root: HTMLElement;
  private readonly engine: CvstodiaGameEngine;
  private activeModal: ActiveModal = 'none';
  private forgePreview: ForgePreviewStage | null = null;
  private bannerTimeout = 0;
  private lastSnap: HudSnapshot | null = null;
  private lastPartyHtml = '';
  private cutsceneOnDone: (() => void) | null = null;
  private dialogueOnClose: (() => void) | null = null;

  // Cached HUD nodes
  private titleOverlay!: HTMLElement;
  private bossBarWrap!: HTMLElement;
  private bossTitleEl!: HTMLElement;
  private bossPhaseEl!: HTMLElement;
  private bossHpFill!: HTMLElement;
  private bossHpText!: HTMLElement;
  private bossStaggerFill!: HTMLElement;
  private hpBarText!: HTMLElement;
  private hpNumText!: HTMLElement;
  private fvBarText!: HTMLElement;
  private fvNumText!: HTMLElement;
  private playerCardEl!: HTMLElement;
  private asciiDollEl!: HTMLElement;
  private playerNameEl!: HTMLElement;
  private playerRoleBadgeEl!: HTMLElement;
  private statusLineEl!: HTMLElement;
  private flasksEl!: HTMLElement;
  private partyListEl!: HTMLElement;
  private questTrackerEl!: HTMLElement;
  private zoneBadgeEl!: HTMLElement;
  private shrineBuffEl!: HTMLElement;
  private automapBtnEl!: HTMLButtonElement;
  private weatherBtnEl!: HTMLButtonElement;
  private partyBtnEl!: HTMLButtonElement;
  private mountBtnEl!: HTMLButtonElement;
  private crtBtnEl!: HTMLButtonElement;
  private brightnessBtnEl!: HTMLButtonElement;
  private muteBtnEl!: HTMLButtonElement;
  private styleBoxEl!: HTMLElement;
  private styleRankEl!: HTMLElement;
  private styleTitleEl!: HTMLElement;
  private styleHitsEl!: HTMLElement;
  private styleFillEl!: HTMLElement;
  private minimapPreEl!: HTMLElement;
  private beginStoryBtnEl!: HTMLButtonElement;
  private beginFreeBtnEl!: HTMLButtonElement;
  private freshStoryBtnEl!: HTMLButtonElement;
  private abilityEls = new Map<string, HTMLElement>();
  private logEl!: HTMLElement;
  private bannerEl!: HTMLElement;
  private bannerTitleEl!: HTMLElement;
  private bannerSubEl!: HTMLElement;
  private deathOrVictoryEl!: HTMLElement;

  // Modals
  private forgeBackdrop!: HTMLElement;
  private forgeInfoEl!: HTMLElement;
  private forgeSlotsEl!: HTMLElement;
  private forgeTabsEl!: HTMLElement;
  private forgeMatGridEl!: HTMLElement;
  private forgeRuneGridEl!: HTMLElement;
  private mapBackdrop!: HTMLElement;
  private mapAsciiPre!: HTMLElement;
  private mapWaypointsEl!: HTMLElement;
  private codexBackdrop!: HTMLElement;
  private codexBodyEl!: HTMLElement;
  private altarBackdrop!: HTMLElement;
  private altarBodyEl!: HTMLElement;
  private dialogueBackdrop!: HTMLElement;
  private dialogueBodyEl!: HTMLElement;
  private cutsceneBackdrop!: HTMLElement;
  private cutsceneBodyEl!: HTMLElement;
  private choiceBackdrop!: HTMLElement;
  private choiceBodyEl!: HTMLElement;

  constructor(root: HTMLElement, engine: CvstodiaGameEngine) {
    this.root = root;
    this.engine = engine;
    this.mountDom();
    this.bindHotkeys();
  }

  private bindHotkeys(): void {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (!this.engine.gameStarted) return;

      if (this.activeModal === 'choice') {
        if (e.code === 'Escape' || e.code === 'Tab') e.preventDefault();
        return;
      }

      if (this.activeModal === 'cutscene') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
          e.preventDefault();
          this.closeCutscene();
        }
        return;
      }

      if (e.code === 'Escape' && this.activeModal !== 'none') {
        e.preventDefault();
        if (this.activeModal === 'dialogue') {
          const cb = this.dialogueOnClose;
          this.dialogueOnClose = null;
          this.setModal('none');
          cb?.();
        } else {
          this.setModal('none');
        }
      } else if (e.code === 'KeyC') {
        this.setModal(this.activeModal === 'forge' ? 'none' : 'forge');
      } else if (e.code === 'Tab') {
        e.preventDefault();
        this.setModal(this.activeModal === 'map' ? 'none' : 'map');
      } else if (e.code === 'KeyL') {
        this.setModal(this.activeModal === 'codex' ? 'none' : 'codex');
      }
    });
    window.addEventListener('resize', () => {
      if (this.activeModal === 'forge' && this.forgePreview) {
        this.forgePreview.resize();
      }
    });
  }

  public setModal(next: ActiveModal): void {
    this.activeModal = next;
    this.engine.pausedForModal = next !== 'none';

    this.forgeBackdrop.classList.toggle('open', next === 'forge');
    this.mapBackdrop.classList.toggle('open', next === 'map');
    this.codexBackdrop.classList.toggle('open', next === 'codex');
    this.altarBackdrop.classList.toggle('open', next === 'altar');
    this.dialogueBackdrop.classList.toggle('open', next === 'dialogue' || next === 'relic');
    this.cutsceneBackdrop.classList.toggle('open', next === 'cutscene');
    this.choiceBackdrop.classList.toggle('open', next === 'choice');

    if (next === 'forge') {
      this.refreshForgeUi();
      requestAnimationFrame(() => {
        this.forgePreview?.syncBuild(this.engine.build);
        this.forgePreview?.start();
      });
    } else {
      this.forgePreview?.stop();
    }

    if (next === 'map') this.refreshMapUi();
    if (next === 'codex') this.refreshCodexUi();
    if (next === 'altar') this.refreshAltarUi();
  }

  public openCutscene(scene: StoryCutscene, onDone?: () => void): void {
    this.cutsceneOnDone = onDone ?? null;
    const escapedArt = scene.asciiArt
      .map((line) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))
      .join('\n');
    this.cutsceneBodyEl.innerHTML = `
      <div class="cutscene-tag" style="color:${scene.accentColor}">${scene.chapterTag}</div>
      <h2 class="cutscene-title">${scene.title}</h2>
      <pre class="cutscene-ascii" style="color:${scene.accentColor}; border-color:${scene.accentColor}55">${escapedArt}</pre>
      <div class="cutscene-prose">
        ${scene.paragraphs
          .map((p, idx) => `<p style="animation-delay:${idx * 0.08}s">${p}</p>`)
          .join('')}
      </div>
      <div class="cutscene-footer">
        <button class="begin-btn small" id="btn-cutscene-continue">${scene.ctaLabel}</button>
        <div class="cutscene-hint">Pulsa [ESPACIO] o haz clic para continuar</div>
      </div>
    `;
    this.cutsceneBodyEl.querySelector('#btn-cutscene-continue')!.addEventListener('click', () => {
      this.closeCutscene();
    });
    this.setModal('cutscene');
  }

  private closeCutscene(): void {
    const cb = this.cutsceneOnDone;
    this.cutsceneOnDone = null;
    this.setModal('none');
    cb?.();
  }

  public openStoryChoice(choice: StoryChoiceModalData): void {
    const escapedArt = choice.asciiArt
      .map((line) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))
      .join('\n');
    this.choiceBodyEl.innerHTML = `
      <div class="cutscene-tag" style="color:#eab854">${choice.chapterTag}</div>
      <h2 class="cutscene-title">${choice.title}</h2>
      <pre class="cutscene-ascii compact">${escapedArt}</pre>
      <p class="choice-prompt">${choice.prompt}</p>
      <div class="choice-grid">
        ${choice.options
          .map(
            (opt) => `
          <button class="choice-card ${opt.id}" data-pick="${opt.id}">
            <div class="choice-path">${opt.pathTag}</div>
            <div class="choice-label">${opt.label}</div>
            <div class="choice-desc">${opt.description}</div>
            <div class="choice-reward">† ${opt.rewardText}</div>
          </button>
        `
          )
          .join('')}
      </div>
    `;
    this.choiceBodyEl.querySelectorAll<HTMLButtonElement>('.choice-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pick = btn.dataset.pick as 'grace' | 'torment';
        this.setModal('none');
        this.engine.applyStoryChoice(choice.id, pick);
      });
    });
    this.setModal('choice');
  }

  public showBanner(title: string, subtitle: string, tone: 'crimson' | 'gold' | 'bone'): void {
    window.clearTimeout(this.bannerTimeout);
    this.bannerEl.className = `gothic-banner visible tone-${tone}`;
    this.bannerTitleEl.textContent = title;
    this.bannerSubEl.textContent = subtitle;
    this.bannerTimeout = window.setTimeout(() => {
      this.bannerEl.classList.remove('visible');
    }, 3600);
  }

  public openDialogue(
    payload: { speaker: string; title: string; lines: string[]; grantFlask?: boolean },
    onClose?: () => void
  ): void {
    this.dialogueOnClose = onClose ?? null;
    this.dialogueBodyEl.innerHTML = `
      <div class="dlg-speaker">${payload.speaker}</div>
      <div class="dlg-title">${payload.title}</div>
      <div class="dlg-lines">
        ${payload.lines.map((l) => `<p>${l}</p>`).join('')}
      </div>
      ${
        payload.grantFlask
          ? `<div class="dlg-reward">† OBTENIDO: +1 MATRAZ BILIAR MÁXIMO (Consagrado por la Orden de Albero)</div>`
          : ''
      }
      <div class="dlg-footer">
        <button class="begin-btn small" id="btn-close-dlg">CONTINUAR PENITENCIA [ESC]</button>
      </div>
    `;
    this.dialogueBodyEl.querySelector('#btn-close-dlg')!.addEventListener('click', () => {
      const cb = this.dialogueOnClose;
      this.dialogueOnClose = null;
      this.setModal('none');
      cb?.();
    });
    this.setModal('dialogue');
  }

  public openRelicFound(relic: LoreRelicDef): void {
    this.dialogueBodyEl.innerHTML = `
      <div class="dlg-relic-glyph" style="color:${relic.color}">${relic.glyph}</div>
      <div class="dlg-speaker" style="color:${relic.color}">RELIQUIA HALLADA · ${relic.name}</div>
      <div class="dlg-title">BENDICIÓN PERMANENTE: ${relic.bonusText} · +600 LÁGRIMAS</div>
      <div class="dlg-lines">
        <p>${relic.inscription}</p>
      </div>
      <div class="dlg-footer">
        <button class="begin-btn small" id="btn-close-dlg">GUARDAR EN EL CÓDICE [ESC]</button>
      </div>
    `;
    this.dialogueBodyEl.querySelector('#btn-close-dlg')!.addEventListener('click', () => this.setModal('none'));
    this.setModal('relic');
  }

  public openAltarModal(): void {
    this.setModal('altar');
  }

  private mountDom(): void {
    this.root.innerHTML = `
      <!-- Top-Center Monumental Boss Health Bar -->
      <div class="boss-hud" id="boss-hud">
        <div class="boss-hud-header">
          <span class="boss-name" id="boss-name">SERAFÍN DEL MILAGRO</span>
          <span class="boss-phase" id="boss-phase">FASE I</span>
        </div>
        <div class="boss-bar-frame">
          <div class="boss-bar-fill" id="boss-hp-fill"></div>
          <span class="boss-hp-text" id="boss-hp-text">12800 / 12800</span>
        </div>
        <div class="boss-stagger-track">
          <div class="boss-stagger-fill" id="boss-stagger-fill"></div>
        </div>
      </div>

      <!-- Top-Left Hermandad Party + Story Quest Seals Tracker -->
      <div class="left-stack">
        <div class="party-panel" id="party-list"></div>
        <div class="quest-panel" id="quest-tracker"></div>
      </div>

      <!-- Top-Right Compact Controls, Live Style Rank & Compact ASCII Radar -->
      <div class="top-right-bar">
        <div class="zone-pill" id="zone-badge">† Atrio del Milagro</div>
        <div class="shrine-buff-pill" id="shrine-buff-pill" style="display:none;"></div>
        <div class="top-actions">
          <button class="term-btn" id="btn-map" title="Mapa Gigante ASCII de Cvstodia (TAB)">Mapa [TAB]</button>
          <button class="term-btn" id="btn-automap" title="Automapa Diablo traslúcido en vivo (U)">Automapa [U]</button>
          <button class="term-btn" id="btn-codex" title="Códice de Historia y Reliquias (L)">Códice [L]</button>
          <button class="term-btn" id="btn-forge" title="Forja de Relicario (C)">Forja [C]</button>
          <button class="term-btn" id="btn-mount" title="Corcel de Ceniza (M)">Corcel [M]</button>
          <button class="term-btn" id="btn-party" title="Alternar Hermandad (P)">Hermandad [P]</button>
          <button class="term-btn" id="btn-weather" title="Cambiar Clima (V)">Lluvia [V]</button>
          <button class="term-btn active" id="btn-brightness" title="Cambiar Iluminación / Brillo (K)">Luz: Clara [K]</button>
          <button class="term-btn" id="btn-crt" title="Efecto CRT">CRT</button>
          <button class="term-btn" id="btn-mute" title="Silenciar Audio (N)">Audio</button>
        </div>
        <div class="right-widgets">
          <div class="style-rank-box" id="style-rank-box">
            <div class="style-rank-top">
              <span class="style-letter" id="style-letter">D</span>
              <div class="style-meta">
                <div class="style-title" id="style-title">CULPA</div>
                <div class="style-hits" id="style-hits">0 GOLPES</div>
              </div>
            </div>
            <div class="style-bar-track"><div class="style-bar-fill" id="style-bar-fill"></div></div>
          </div>
          <pre class="ascii-minimap" id="ascii-minimap" title="Radar ASCII en vivo — clic para abrir Mapa [TAB]"></pre>
        </div>
      </div>

      <!-- Bottom-Left Iconic ASCII Player Frame -->
      <div class="player-card" id="player-card">
        <pre class="ascii-doll" id="ascii-doll" aria-hidden="true">  ^
 (o)
 /#\\
| § |
 /|\\
 / \\</pre>
        <div class="player-stats">
          <div class="player-name-row">
            <div class="player-id-col">
              <span class="player-name" id="player-name">El Penitente</span>
              <span class="player-role-badge" id="player-role-badge">Penitente · DPS</span>
            </div>
            <span class="flask-row" id="flasks-row">[†][†][†]</span>
          </div>
          <div class="bar-row">
            <span class="bar-lbl hp">HP</span>
            <span class="bar-glyphs hp" id="hp-bar-glyphs"></span>
            <span class="bar-num" id="hp-num">1620/1620</span>
          </div>
          <div class="bar-row">
            <span class="bar-lbl fv">FV</span>
            <span class="bar-glyphs fv" id="fv-bar-glyphs"></span>
            <span class="bar-num" id="fv-num">110/134</span>
          </div>
          <div class="player-sub" id="player-sub">NV 13 · 2728 lágrimas</div>
        </div>
      </div>

      <!-- Bottom-Center Compact Ability Dock -->
      <div class="ability-dock" id="ability-dock">
        <div class="ab-key" data-ab="lmb"><kbd>LMB</kbd><span>Combo 4x</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="lunge"><kbd>SHF</kbd><span>Estocada</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="parry"><kbd>RMB</kbd><span>Parry</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="dash"><kbd>SPC</kbd><span id="dash-label">Esquive ×2</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="saeta"><kbd>Q</kbd><span>Saeta</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="debla"><kbd>E</kbd><span>Debla</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="sigil"><kbd>R</kbd><span>Sigilo</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="cantico"><kbd>X</kbd><span>Cántico</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="bloodPact"><kbd>B</kbd><span>Sangre</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="ult"><kbd>G</kbd><span id="ult-label">Juicio 45%</span><div class="cd-veil"></div></div>
        <div class="ab-key" data-ab="flask"><kbd>F</kbd><span>Matraz</span></div>
      </div>

      <!-- Bottom-Right Faint Combat Chronicle -->
      <div class="combat-log" id="combat-log"></div>

      <!-- Monumental Blasphemous Banner -->
      <div class="gothic-banner" id="gothic-banner">
        <div class="gothic-banner-title" id="banner-title"></div>
        <div class="gothic-banner-sub" id="banner-sub"></div>
      </div>

      <!-- Post-Boss / Death Action Pill -->
      <div class="state-action-bar" id="state-action-bar"></div>

      <!-- Atmospheric Title Screen Overlay -->
      <div class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-ornament">─────── † ───────</div>
          <h1 class="title-main">CVSTODIA // ASCII</h1>
          <p class="title-sub">MODO HISTORIA (6 CAPÍTULOS) · MAPA GIGANTE 7 REGIONES · 4 JEFES · 2 FINALES</p>
          <p class="title-desc">
            Recorre un <strong>mapa gigante estilo Diablo 100% ASCII</strong> con 7 comarcas interconectadas, niebla de guerra, cofres, altares de bendición, campeones élite, <strong>cinemáticas ASCII</strong> y decisiones entre <strong>Gracia y Tormento</strong>.
          </p>
          <div class="title-controls-grid">
            <div><kbd>1-4</kbd> Cambiar Héroe (Sanadora/Tanque)</div>
            <div><kbd>WASD</kbd> Moverse / Galopar</div>
            <div><kbd>LMB / SHF</kbd> Combo Fluido / Estocada</div>
            <div><kbd>RMB / SPC</kbd> Parry / Esquive ×2</div>
            <div><kbd>Q/E/R/X</kbd> 4 Habilidades / Curas / Cofres</div>
            <div><kbd>B / G</kbd> Pacto Sangre / Definitiva</div>
            <div><kbd>TAB / U</kbd> Mapa Gigante / Automapa</div>
            <div><kbd>C / L / K</kbd> Forja / Códice / Luz</div>
          </div>
          <div class="title-btn-row">
            <button class="begin-btn" id="btn-begin-story">† MODO HISTORIA (6 CAPÍTULOS) †</button>
            <button class="begin-btn secondary" id="btn-begin-free">MODO LIBRE / EXPLORACIÓN</button>
          </div>
          <div class="title-sub-actions">
            <button class="term-btn fresh-story-btn" id="btn-fresh-story" style="display:none;">↺ Nueva Historia desde el Prólogo</button>
          </div>
        </div>
      </div>

      <!-- CRAFT - Look Reliquary Forge Modal -->
      <div class="forge-backdrop" id="forge-backdrop">
        <div class="forge-modal">
          <div class="forge-header">
            <span class="forge-title">FORJA  ·  Aspecto del Penitente</span>
            <button class="term-btn" id="btn-close-forge">cerrar [ESC]</button>
          </div>
          <div class="forge-tabs" id="forge-tabs"></div>
          <div class="forge-section">
            <div class="forge-label">Runas del Rosario — haz clic para engarzar o retirar (máx. 4)</div>
            <div class="forge-runes-row" id="forge-rune-grid"></div>
          </div>
          <div class="forge-section">
            <div class="forge-label">Material de toda la armadura (altera glifos ASCII y templo en tiempo real)</div>
            <div class="forge-mat-grid" id="forge-mat-grid"></div>
          </div>
          <div class="forge-body">
            <div class="forge-preview-wrap">
              <canvas id="forge-preview-canvas"></canvas>
              <canvas id="forge-art-canvas"></canvas>
              <button class="term-btn forge-mode-btn" id="btn-forge-mode">Cambiar a 3D ASCII</button>
              <div class="forge-preview-name">El Penitente</div>
              <div class="forge-preview-hint">Arrastrar - voltear/girar · rueda - zoom</div>
            </div>
            <div class="forge-sidebar">
              <div class="forge-side-title">Huecos de Encantamiento</div>
              <div class="forge-slots" id="forge-slots"></div>
              <div class="forge-stats" id="forge-info"></div>
              <div class="forge-side-title" style="margin-top: 10px;">Aureola del Milagro</div>
              <div class="swatch-row" id="halo-swatches"></div>
              <div class="forge-side-title" style="margin-top: 10px;">Manto Penitente</div>
              <div class="swatch-row" id="cloak-swatches"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Interactive Giant Diablo-Style Live ASCII World Map Modal ([TAB]) -->
      <div class="forge-backdrop" id="map-backdrop">
        <div class="lore-modal map-modal giant-map-modal">
          <div class="forge-header">
            <span class="forge-title" id="map-modal-title">MAPA GIGANTE DE CVSTODIA  ·  7 Regiones · Cartografía Diablo ASCII</span>
            <button class="term-btn" id="btn-close-map">cerrar [TAB / ESC]</button>
          </div>
          <div class="map-layout">
            <pre class="ascii-world-map" id="ascii-world-map"></pre>
            <div class="map-side">
              <div class="forge-side-title">Viaje Rápido (7 Comarcas)</div>
              <div class="map-waypoints" id="map-waypoints"></div>
              <div class="map-legend">
                <div><span style="color:#fff">@</span> El Penitente · <span style="color:#ff5959">†</span> Jefe · <span style="color:#7fe08d">✓</span> Sellado</div>
                <div><span style="color:#ffd25c">§</span> Reclinatorio · <span style="color:#f5cb6e">?</span> Testigo · <span style="color:#ff9d42">E</span> Campeón</div>
                <div><span style="color:#ffe078">¤</span> Cofre · <span style="color:#78c5ff">▲</span> Altar Buff · <span style="color:#d4b2ff">*</span> Reliquia</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Códice de Cvstodia (Story Chronicle & Relics Modal [L]) -->
      <div class="forge-backdrop" id="codex-backdrop">
        <div class="lore-modal">
          <div class="forge-header">
            <span class="forge-title">CÓDICE DE CVSTODIA  ·  Historia y Reliquias del Milagro</span>
            <button class="term-btn" id="btn-close-codex">cerrar [L / ESC]</button>
          </div>
          <div class="codex-body" id="codex-body"></div>
        </div>
      </div>

      <!-- Prie Dieu Sanctuary Upgrade Altar Modal -->
      <div class="forge-backdrop" id="altar-backdrop">
        <div class="lore-modal altar-modal">
          <div class="forge-header">
            <span class="forge-title">RECLINATORIO  ·  Ofrenda de Lágrimas de Enmienda</span>
            <button class="term-btn" id="btn-close-altar">alzarse [ESC]</button>
          </div>
          <div class="altar-body" id="altar-body"></div>
        </div>
      </div>

      <!-- NPC Dialogue & Relic Found Modal -->
      <div class="forge-backdrop" id="dialogue-backdrop">
        <div class="lore-modal dlg-modal" id="dialogue-body"></div>
      </div>

      <!-- Full-Screen Pure-ASCII Cutscene Theatre Modal -->
      <div class="forge-backdrop cutscene-backdrop" id="cutscene-backdrop">
        <div class="cutscene-modal" id="cutscene-body"></div>
      </div>

      <!-- Penitential Moral Choice Modal -->
      <div class="forge-backdrop cutscene-backdrop" id="choice-backdrop">
        <div class="cutscene-modal choice-modal" id="choice-body"></div>
      </div>
    `;

    // Cache refs
    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.bossBarWrap = this.root.querySelector('#boss-hud')!;
    this.bossTitleEl = this.root.querySelector('#boss-name')!;
    this.bossPhaseEl = this.root.querySelector('#boss-phase')!;
    this.bossHpFill = this.root.querySelector('#boss-hp-fill')!;
    this.bossHpText = this.root.querySelector('#boss-hp-text')!;
    this.bossStaggerFill = this.root.querySelector('#boss-stagger-fill')!;
    this.hpBarText = this.root.querySelector('#hp-bar-glyphs')!;
    this.hpNumText = this.root.querySelector('#hp-num')!;
    this.fvBarText = this.root.querySelector('#fv-bar-glyphs')!;
    this.fvNumText = this.root.querySelector('#fv-num')!;
    this.playerCardEl = this.root.querySelector('#player-card')!;
    this.asciiDollEl = this.root.querySelector('#ascii-doll')!;
    this.playerNameEl = this.root.querySelector('#player-name')!;
    this.playerRoleBadgeEl = this.root.querySelector('#player-role-badge')!;
    this.statusLineEl = this.root.querySelector('#player-sub')!;
    this.flasksEl = this.root.querySelector('#flasks-row')!;
    this.partyListEl = this.root.querySelector('#party-list')!;
    this.questTrackerEl = this.root.querySelector('#quest-tracker')!;
    this.zoneBadgeEl = this.root.querySelector('#zone-badge')!;
    this.shrineBuffEl = this.root.querySelector('#shrine-buff-pill')!;
    this.automapBtnEl = this.root.querySelector('#btn-automap')!;
    this.weatherBtnEl = this.root.querySelector('#btn-weather')!;
    this.partyBtnEl = this.root.querySelector('#btn-party')!;
    this.mountBtnEl = this.root.querySelector('#btn-mount')!;
    this.crtBtnEl = this.root.querySelector('#btn-crt')!;
    this.brightnessBtnEl = this.root.querySelector('#btn-brightness')!;
    this.muteBtnEl = this.root.querySelector('#btn-mute')!;
    this.styleBoxEl = this.root.querySelector('#style-rank-box')!;
    this.styleRankEl = this.root.querySelector('#style-letter')!;
    this.styleTitleEl = this.root.querySelector('#style-title')!;
    this.styleHitsEl = this.root.querySelector('#style-hits')!;
    this.styleFillEl = this.root.querySelector('#style-bar-fill')!;
    this.minimapPreEl = this.root.querySelector('#ascii-minimap')!;
    this.beginStoryBtnEl = this.root.querySelector('#btn-begin-story')!;
    this.beginFreeBtnEl = this.root.querySelector('#btn-begin-free')!;
    this.freshStoryBtnEl = this.root.querySelector('#btn-fresh-story')!;
    this.logEl = this.root.querySelector('#combat-log')!;
    this.bannerEl = this.root.querySelector('#gothic-banner')!;
    this.bannerTitleEl = this.root.querySelector('#banner-title')!;
    this.bannerSubEl = this.root.querySelector('#banner-sub')!;
    this.deathOrVictoryEl = this.root.querySelector('#state-action-bar')!;

    this.forgeBackdrop = this.root.querySelector('#forge-backdrop')!;
    this.forgeInfoEl = this.root.querySelector('#forge-info')!;
    this.forgeSlotsEl = this.root.querySelector('#forge-slots')!;
    this.forgeTabsEl = this.root.querySelector('#forge-tabs')!;
    this.forgeMatGridEl = this.root.querySelector('#forge-mat-grid')!;
    this.forgeRuneGridEl = this.root.querySelector('#forge-rune-grid')!;

    this.mapBackdrop = this.root.querySelector('#map-backdrop')!;
    this.mapAsciiPre = this.root.querySelector('#ascii-world-map')!;
    this.mapWaypointsEl = this.root.querySelector('#map-waypoints')!;
    this.codexBackdrop = this.root.querySelector('#codex-backdrop')!;
    this.codexBodyEl = this.root.querySelector('#codex-body')!;
    this.altarBackdrop = this.root.querySelector('#altar-backdrop')!;
    this.altarBodyEl = this.root.querySelector('#altar-body')!;
    this.dialogueBackdrop = this.root.querySelector('#dialogue-backdrop')!;
    this.dialogueBodyEl = this.root.querySelector('#dialogue-body')!;
    this.cutsceneBackdrop = this.root.querySelector('#cutscene-backdrop')!;
    this.cutsceneBodyEl = this.root.querySelector('#cutscene-body')!;
    this.choiceBackdrop = this.root.querySelector('#choice-backdrop')!;
    this.choiceBodyEl = this.root.querySelector('#choice-body')!;

    this.root.querySelectorAll<HTMLElement>('.ab-key').forEach((el) => {
      const k = el.dataset.ab;
      if (k) this.abilityEls.set(k, el);
    });

    // Wire buttons
    this.beginStoryBtnEl.addEventListener('click', () => {
      this.titleOverlay.classList.add('hidden');
      this.engine.beginPenitence('story', false);
    });
    this.beginFreeBtnEl.addEventListener('click', () => {
      this.titleOverlay.classList.add('hidden');
      this.engine.beginPenitence('free', false);
    });
    this.freshStoryBtnEl.addEventListener('click', () => {
      this.titleOverlay.classList.add('hidden');
      this.engine.beginPenitence('story', true);
    });
    this.root.querySelector('#btn-map')!.addEventListener('click', () => this.setModal(this.activeModal === 'map' ? 'none' : 'map'));
    this.automapBtnEl.addEventListener('click', () => this.engine.toggleDiabloAutomap());
    this.questTrackerEl.addEventListener('click', () => {
      if (this.lastSnap?.pendingChoiceModal) {
        this.engine.triggerPendingStoryModal();
      }
    });
    this.partyListEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('.party-row[data-hero]');
      if (btn?.dataset.hero) {
        e.preventDefault();
        e.stopPropagation();
        this.engine.switchActiveHero(btn.dataset.hero as HeroRoleId);
      }
    });
    this.partyListEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('.party-row[data-hero]');
      if (btn?.dataset.hero) {
        e.stopPropagation();
        this.engine.switchActiveHero(btn.dataset.hero as HeroRoleId);
      }
    });
    this.root.querySelector('#btn-codex')!.addEventListener('click', () => this.setModal(this.activeModal === 'codex' ? 'none' : 'codex'));
    this.root.querySelector('#btn-forge')!.addEventListener('click', () => this.setModal(this.activeModal === 'forge' ? 'none' : 'forge'));
    this.root.querySelector('#btn-close-forge')!.addEventListener('click', () => this.setModal('none'));
    this.root.querySelector('#btn-close-map')!.addEventListener('click', () => this.setModal('none'));
    this.root.querySelector('#btn-close-codex')!.addEventListener('click', () => this.setModal('none'));
    this.root.querySelector('#btn-close-altar')!.addEventListener('click', () => this.setModal('none'));
    this.root.querySelector('#btn-mount')!.addEventListener('click', () => this.engine.toggleMount());
    this.root.querySelector('#btn-party')!.addEventListener('click', () => this.engine.toggleParty());
    this.root.querySelector('#btn-weather')!.addEventListener('click', () => this.engine.cycleWeather());
    this.root.querySelector('#btn-crt')!.addEventListener('click', () => this.engine.toggleCrt());
    this.brightnessBtnEl.addEventListener('click', () => this.engine.cycleBrightness());
    this.root.querySelector('#btn-mute')!.addEventListener('click', () => this.engine.toggleMute());
    this.minimapPreEl.addEventListener('click', () => this.setModal('map'));

    const previewCanvas = this.root.querySelector<HTMLCanvasElement>('#forge-preview-canvas')!;
    const artCanvas = this.root.querySelector<HTMLCanvasElement>('#forge-art-canvas')!;
    this.forgePreview = new ForgePreviewStage(previewCanvas, artCanvas, this.engine.pipeline.getAtlasTexture());

    const modeBtn = this.root.querySelector<HTMLButtonElement>('#btn-forge-mode')!;
    modeBtn.addEventListener('click', () => {
      if (!this.forgePreview) return;
      const nextMode = this.forgePreview.mode === 'art' ? 'ascii3d' : 'art';
      this.forgePreview.setMode(nextMode);
      modeBtn.textContent = nextMode === 'art' ? 'Cambiar a 3D ASCII' : 'Cambiar a Arte Penitente';
    });

    this.buildForgeStaticControls();
  }

  private buildForgeStaticControls(): void {
    this.forgeTabsEl.innerHTML = '';
    for (const slot of EQUIP_SLOTS) {
      const btn = document.createElement('button');
      btn.className = 'forge-tab';
      btn.textContent = slot.label;
      btn.dataset.slot = slot.id;
      btn.addEventListener('click', () => {
        const next = structuredClone(this.engine.build);
        next.selectedSlot = slot.id;
        this.engine.applyPlayerBuild(next);
        this.refreshForgeUi();
      });
      this.forgeTabsEl.appendChild(btn);
    }

    this.forgeRuneGridEl.innerHTML = '';
    for (const rune of PENITENT_RUNES) {
      const btn = document.createElement('button');
      btn.className = 'rune-tile';
      btn.dataset.rune = rune.id;
      btn.style.color = rune.color;
      btn.title = `${rune.name}: ${rune.description}`;
      btn.textContent = rune.glyph;
      btn.addEventListener('click', () => {
        const next = structuredClone(this.engine.build);
        const existingIdx = next.socketedRunes.indexOf(rune.id);
        if (existingIdx >= 0) next.socketedRunes[existingIdx] = null;
        else {
          const emptyIdx = next.socketedRunes.indexOf(null);
          if (emptyIdx >= 0) next.socketedRunes[emptyIdx] = rune.id;
          else next.socketedRunes[3] = rune.id;
        }
        this.engine.applyPlayerBuild(next);
        this.forgePreview?.syncBuild(next);
        this.refreshForgeUi();
      });
      this.forgeRuneGridEl.appendChild(btn);
    }

    this.forgeMatGridEl.innerHTML = '';
    for (const mat of FORGE_MATERIALS) {
      const btn = document.createElement('button');
      btn.className = 'mat-pill';
      btn.dataset.mat = mat.id;
      btn.title = `${mat.name} (${mat.tag}) — ${mat.bonusLabel}`;
      btn.innerHTML = `<span class="mat-tag" style="color:${mat.accentCss}">${mat.tag}</span><span>${mat.name}</span>`;
      btn.addEventListener('click', () => {
        const next = structuredClone(this.engine.build);
        next.materialId = mat.id;
        this.engine.applyPlayerBuild(next);
        this.forgePreview?.syncBuild(next);
        this.refreshForgeUi();
      });
      this.forgeMatGridEl.appendChild(btn);
    }

    const haloSwatches = this.root.querySelector('#halo-swatches')!;
    haloSwatches.innerHTML = '';
    for (const p of HALO_PRESETS) {
      const sw = document.createElement('button');
      sw.className = 'color-swatch';
      sw.style.background = p.color;
      sw.title = p.name;
      sw.addEventListener('click', () => {
        const next = structuredClone(this.engine.build);
        next.haloColor = p.color;
        this.engine.applyPlayerBuild(next);
        this.forgePreview?.syncBuild(next);
        this.refreshForgeUi();
      });
      haloSwatches.appendChild(sw);
    }

    const cloakSwatches = this.root.querySelector('#cloak-swatches')!;
    cloakSwatches.innerHTML = '';
    for (const p of CLOAK_PRESETS) {
      const sw = document.createElement('button');
      sw.className = 'color-swatch';
      sw.style.background = p.color;
      sw.title = p.name;
      sw.addEventListener('click', () => {
        const next = structuredClone(this.engine.build);
        next.cloakColor = p.color;
        this.engine.applyPlayerBuild(next);
        this.forgePreview?.syncBuild(next);
        this.refreshForgeUi();
      });
      cloakSwatches.appendChild(sw);
    }
  }

  private refreshForgeUi(): void {
    const build = this.engine.build;
    const stats = this.engine.getEffectiveStats();
    const baseStats = computeBuildStats(build);

    this.forgeTabsEl.querySelectorAll<HTMLButtonElement>('.forge-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.slot === build.selectedSlot);
    });
    this.forgeMatGridEl.querySelectorAll<HTMLButtonElement>('.mat-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mat === build.materialId);
    });
    this.forgeRuneGridEl.querySelectorAll<HTMLButtonElement>('.rune-tile').forEach((btn) => {
      const id = btn.dataset.rune ?? '';
      btn.classList.toggle('active', build.socketedRunes.includes(id));
    });

    this.forgeSlotsEl.innerHTML = '';
    build.socketedRunes.forEach((rId, idx) => {
      const rune = getRuneById(rId);
      const slotEl = document.createElement('button');
      slotEl.className = `socket-slot ${rune ? 'filled' : ''}`;
      slotEl.innerHTML = rune
        ? `<span class="slot-glyph" style="color:${rune.color}">${rune.glyph}</span><span class="slot-name">${rune.name}</span>`
        : `<span class="slot-empty">[ hueco ${idx + 1} ]</span>`;
      slotEl.addEventListener('click', () => {
        if (!rId) return;
        const next = structuredClone(this.engine.build);
        next.socketedRunes[idx] = null;
        this.engine.applyPlayerBuild(next);
        this.forgePreview?.syncBuild(next);
        this.refreshForgeUi();
      });
      this.forgeSlotsEl.appendChild(slotEl);
    });

    const activeCount = build.socketedRunes.filter(Boolean).length;
    this.forgeInfoEl.innerHTML = `
      <div>Material: <strong style="color:${baseStats.material.accentCss}">${baseStats.material.name} (${baseStats.material.tag})</strong></div>
      <div>Runas: <strong>${activeCount} / 4</strong> · Reliquias: <strong>${this.engine.collectedRelicIds.size}/${LORE_RELICS.length}</strong></div>
      <div>Daño Total: <strong>${Math.round(stats.damageMult * 100)}%</strong></div>
      <div>Defensa: <strong>${Math.round(stats.defenseMult * 100)}%</strong></div>
      <div>Crítico: <strong>${Math.round(stats.critChance * 100)}%</strong> · Fervor: <strong>${Math.round(stats.fervourRegen * 100)}%</strong></div>
      <div class="forge-bonus-note">${baseStats.material.bonusLabel}</div>
    `;
  }

  private refreshMapUi(): void {
    const snap = this.lastSnap ?? this.engine.getHudSnapshot();
    const titleEl = this.root.querySelector('#map-modal-title');
    if (titleEl) {
      titleEl.textContent = `MAPA GIGANTE DE CVSTODIA  ·  Explorado ${snap.exploredPct}% · Cofres ${snap.openedChestIds.length}/${snap.totalChests} · Reliquias ${snap.collectedRelicIds.length}/${snap.totalRelics}`;
    }

    const cols = 64;
    const rows = 26;
    const grid: string[][] = Array.from({ length: rows }, () => Array(cols).fill(' '));
    const colorMap: string[][] = Array.from({ length: rows }, () => Array(cols).fill('#4a433d'));

    const put = (c: number, r: number, ch: string, col = '#6b635a') => {
      if (r >= 0 && r < rows && c >= 0 && c < cols) {
        grid[r][c] = ch;
        colorMap[r][c] = col;
      }
    };

    // Subtle Fog-of-War floor shading from engine.exploredGrid!
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        const fc = Math.min(this.engine.fogCols - 1, Math.floor((c / cols) * this.engine.fogCols));
        const fr = Math.min(this.engine.fogRows - 1, Math.floor((r / rows) * this.engine.fogRows));
        if (this.engine.exploredGrid[fr * this.engine.fogCols + fc] > 0) {
          put(c, r, '·', '#3b342e');
        }
      }
    }

    const drawBox = (c0: number, r0: number, c1: number, r1: number, borderCol: string) => {
      for (let c = c0; c <= c1; c++) {
        put(c, r0, '─', borderCol);
        put(c, r1, '─', borderCol);
      }
      for (let r = r0; r <= r1; r++) {
        put(c0, r, '│', borderCol);
        put(c1, r, '│', borderCol);
      }
      put(c0, r0, '┌', borderCol);
      put(c1, r0, '┐', borderCol);
      put(c0, r1, '└', borderCol);
      put(c1, r1, '┘', borderCol);
    };

    // 7 Giant Interconnected Diablo Regions mapped proportionally to [-160..160] x [-130..140]
    drawBox(20, 0, 44, 9, '#b04848'); // ATRIO DEL MILAGRO (N)
    drawBox(24, 10, 40, 16, '#b09152'); // ENCRUCIJADA DE ALBERO (CENTRO)
    drawBox(1, 7, 23, 16, '#c2923c'); // OSARIO (O)
    drawBox(41, 7, 62, 16, '#799958'); // ESPINAS (E)
    drawBox(1, 17, 21, 25, '#8a6db8'); // CRIPTA CENIZAS (SO)
    drawBox(22, 17, 42, 25, '#4f8f82'); // CIPRESES (S)
    drawBox(43, 17, 62, 25, '#b85c5c'); // CLAUSTRO MÁRTIRES (SE)

    // Interconnected Diablo Highways & River
    for (let r = 4; r <= 24; r++) put(32, r, '║', '#877d70');
    for (let c = 7; c <= 56; c++) put(c, 12, '═', '#877d70');
    for (let c = 9; c <= 54; c++) put(c, 21, '═', '#787066');
    for (let r = 12; r <= 21; r++) {
      put(15, r, '║', '#787066');
      put(49, r, '║', '#787066');
    }
    for (let c = 22; c <= 42; c++) if (c !== 32) put(c, 16, '~', '#4c8ca0');

    const toCell = (wx: number, wz: number): [number, number] => [
      Math.max(1, Math.min(cols - 2, Math.round(((wx - WORLD_BOUNDS.minX) / WORLD_BOUNDS.width) * (cols - 3) + 1))),
      Math.max(1, Math.min(rows - 2, Math.round(((wz - WORLD_BOUNDS.minZ) / WORLD_BOUNDS.height) * (rows - 3) + 1))),
    ];

    // 7 Shrines / Reclinatorios (§)
    for (const a of ALTAR_LOCATIONS) {
      const [c, r] = toCell(a.x, a.z);
      put(c, r, '§', '#ffd25c');
    }
    // 8 Lore Relics (*)
    for (const rel of LORE_RELICS) {
      if (snap.collectedRelicIds.includes(rel.id)) continue;
      const [c, r] = toCell(rel.x, rel.z);
      put(c, r, '*', '#d4b2ff');
    }
    // 8 Diablo Chests (¤)
    for (const ch of DIABLO_CHESTS) {
      if (snap.openedChestIds.includes(ch.id)) continue;
      const [c, r] = toCell(ch.x, ch.z);
      put(c, r, '¤', ch.tier === 'cursed' ? '#d4a3ff' : '#ffe078');
    }
    // 5 Diablo Buff Shrines (▲)
    for (const sh of DIABLO_SHRINES) {
      if (snap.usedShrineIds.includes(sh.id)) continue;
      const [c, r] = toCell(sh.x, sh.z);
      put(c, r, '▲', sh.color);
    }
    // NPCs (?)
    for (const npc of WORLD_NPCS) {
      const [c, r] = toCell(npc.x, npc.z);
      put(c, r, '?', '#f5cb6e');
    }
    // 3 Core Bosses († / ✓)
    const bossCoords: [string, number, number][] = [
      ['seraph', 0, -96],
      ['charred_lady', -126, -6],
      ['ten_piedad', 126, -6],
    ];
    for (const [id, bx, bz] of bossCoords) {
      const [c, r] = toCell(bx, bz);
      const dead = snap.defeatedBossIds.includes(id as 'seraph' | 'charred_lady' | 'ten_piedad');
      put(c, r, dead ? '✓' : '†', dead ? '#7fe08d' : '#ff5959');
    }

    // Live Player Marker (@)
    const [pc, pr] = toCell(snap.playerX, snap.playerZ);
    put(pc, pr, '@', '#ffffff');

    // Draw Region Labels LAST so headers are always crisp & never overwritten
    const putLabel = (c0: number, c1: number, r0: number, label: string) => {
      const lx = Math.floor((c0 + c1 - label.length) * 0.5);
      for (let i = 0; i < label.length; i++) put(lx + i, r0, label[i], '#f0e4d2');
    };
    putLabel(20, 44, 0, ' ATRIO DEL MILAGRO (N) ');
    putLabel(24, 40, 10, ' ALBERO ');
    putLabel(1, 23, 7, ' OSARIO (O) ');
    putLabel(41, 62, 7, ' ESPINAS (E) ');
    putLabel(1, 21, 17, ' CRIPTA (SO) ');
    putLabel(22, 42, 17, ' CIPRESES (S) ');
    putLabel(43, 62, 17, ' CLAUSTRO (SE) ');

    this.mapAsciiPre.innerHTML = grid
      .map((row, r) =>
        row
          .map((ch, c) =>
            ch === ' ' ? ' ' : `<span style="color:${colorMap[r][c]}">${ch}</span>`
          )
          .join('')
      )
      .join('\n');

    // Fast-travel waypoint buttons for all 7 regions
    this.mapWaypointsEl.innerHTML = ZONE_WAYPOINTS.map((wp) => {
      const isHere = snap.zoneId === wp.id;
      const isStoryTarget =
        snap.gameMode === 'story' &&
        snap.storyStep !== 'ch6_completed' &&
        snap.storyTargetZone === wp.id;
      const bossDead = wp.bossId ? snap.defeatedBossIds.includes(wp.bossId) : false;
      const status = wp.bossId
        ? bossDead
          ? `<span class="wp-done">✓ Sellado</span>`
          : `<span class="wp-boss">† ${wp.bossLabel}</span>`
        : `<span class="wp-safe">§ ${wp.subtitle}</span>`;
      const storyBadge = isStoryTarget ? ` <span class="wp-story">★ OBJETIVO</span>` : '';
      return `
        <button class="wp-btn ${isHere ? 'here' : ''} ${isStoryTarget ? 'story-target' : ''}" data-zone="${wp.id}">
          <div class="wp-name">${isHere ? '▸ ' : ''}${wp.name}${storyBadge}</div>
          <div class="wp-sub">${status}</div>
        </button>
      `;
    }).join('');

    this.mapWaypointsEl.querySelectorAll<HTMLButtonElement>('.wp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const z = btn.dataset.zone as ZoneId;
        this.setModal('none');
        this.engine.travelToZone(z);
      });
    });
  }

  private refreshCodexUi(): void {
    const snap = this.lastSnap ?? this.engine.getHudSnapshot();
    const coreSeals = (['seraph', 'charred_lady', 'ten_piedad'] as const).filter((id) =>
      snap.defeatedBossIds.includes(id)
    ).length;

    const alignmentLabel =
      snap.gracePoints > snap.tormentPoints
        ? `Camino de la Gracia (${snap.gracePoints}G · ${snap.tormentPoints}T)`
        : snap.tormentPoints > snap.gracePoints
          ? `Camino del Tormento (${snap.gracePoints}G · ${snap.tormentPoints}T)`
          : `Senda de Equilibrio (${snap.gracePoints}G · ${snap.tormentPoints}T)`;

    const endingBadge =
      snap.endingUnlocked === 'grace'
        ? ' · FINAL VERDADERO: EL SILENCIO DEL MILAGRO'
        : snap.endingUnlocked === 'torment'
          ? ' · FINAL DE TORMENTO: EL NUEVO TRONO DE CENIZA'
          : '';

    const actText =
      snap.gameMode === 'story'
        ? `${snap.storyChapterName.toUpperCase()} — Objetivo activo: ${snap.storyObjectiveText}. (${snap.storyHintText})`
        : coreSeals === 0
          ? 'MODO LIBRE — LAS TRES LLAGAS: Al Oeste arde el Osario de la Faz Denegrida; al Este rugen las espinas de Ten Piedad; al Norte planea el Serafín del Milagro.'
          : coreSeals < 3
            ? `MODO LIBRE — PEREGRINACIÓN SANGRANTE (${coreSeals}/3 Llagas Selladas): Cada Guardián abatido fortalece tu Mea Culpa (+10% daño permanente por Llaga).`
            : 'MODO LIBRE — EL SILENCIO DEL MILAGRO: Las tres Llagas han sido cerradas por tu acero. Invoca a Escribar en cualquier Reclinatorio para el desafío supremo.';

    const chapterLabels: Record<string, string> = {
      prologue: 'Prólogo · Despertar',
      chapter2: 'Cap. II · Faz Denegrida',
      chapter3: 'Cap. III · Ten Piedad',
      chapter4: 'Cap. IV · Serafín',
      chapter5: 'Cap. V · Escribar',
      ending_grace: 'Epílogo · Gracia',
      ending_torment: 'Epílogo · Tormento',
    };
    const unlockedIds = this.engine.getUnlockedCutsceneIds();
    const allSceneIds = ['prologue', 'chapter2', 'chapter3', 'chapter4', 'chapter5'];
    if (snap.endingUnlocked === 'grace') allSceneIds.push('ending_grace');
    else if (snap.endingUnlocked === 'torment') allSceneIds.push('ending_torment');
    else allSceneIds.push('ending_grace');

    const chapterButtonsHtml = allSceneIds
      .map((id) => {
        const unlocked = unlockedIds.includes(id);
        const label = id === 'ending_grace' && !unlocked ? 'Epílogo · ???' : (chapterLabels[id] ?? id);
        return `<button class="term-btn chapter-replay-btn ${unlocked ? 'active' : ''}" data-scene="${id}" ${
          unlocked ? '' : 'disabled'
        }>${unlocked ? '▶ ' : '🔒 '}${label}</button>`;
      })
      .join('');

    const relicCards = LORE_RELICS.map((r) => {
      const found = snap.collectedRelicIds.includes(r.id);
      const zoneName = ZONE_WAYPOINTS.find((w) => w.id === r.zone)?.name ?? r.zone;
      return `
        <div class="codex-relic ${found ? 'found' : 'locked'}">
          <div class="codex-relic-head">
            <span class="codex-glyph" style="color:${found ? r.color : '#554d46'}">${found ? r.glyph : '?'}</span>
            <div>
              <div class="codex-relic-name">${found ? r.name : 'Reliquia Oculta'}</div>
              <div class="codex-relic-meta">${zoneName} · ${found ? r.bonusText : 'Explora esta región para hallarla'}</div>
            </div>
          </div>
          <p class="codex-relic-text">${found ? r.inscription : '«Inscripción borrada por la ceniza hasta que tus manos la recojan.»'}</p>
        </div>
      `;
    }).join('');

    this.codexBodyEl.innerHTML = `
      <div class="codex-chronicle">
        <div class="codex-chronicle-top">
          <span class="forge-side-title">CRÓNICA DE LA PENITENCIA · ${snap.gameMode === 'story' ? 'MODO HISTORIA' : 'MODO LIBRE'}</span>
          <span class="codex-align-badge">${alignmentLabel}${endingBadge}</span>
        </div>
        <p>${actText}</p>
      </div>
      <div class="forge-side-title" style="margin-top:4px;">CINEMÁTICAS ASCII DESBLOQUEADAS (REPRODUCIR)</div>
      <div class="codex-chapters-row">${chapterButtonsHtml}</div>
      <div class="forge-side-title" style="margin-top:6px;">RELIQUIAS DEL MILAGRO (${snap.collectedRelicIds.length} / ${LORE_RELICS.length})</div>
      <div class="codex-grid">${relicCards}</div>
    `;

    this.codexBodyEl.querySelectorAll<HTMLButtonElement>('.chapter-replay-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sceneId = btn.dataset.scene;
        if (!sceneId || !STORY_CUTSCENES[sceneId]) return;
        this.openCutscene(STORY_CUTSCENES[sceneId]);
      });
    });
  }

  private refreshAltarUi(): void {
    const snap = this.lastSnap ?? this.engine.getHudSnapshot();
    const u = snap.upgrades;
    const rows: {
      key: 'meaCulpa' | 'vitality' | 'fervour' | 'flasks';
      title: string;
      desc: string;
      lvl: number;
      max: number;
      cost: number;
    }[] = [
      {
        key: 'meaCulpa',
        title: 'Templar Mea Culpa',
        desc: '+15% daño de espada y plegarias por nivel',
        lvl: u.meaCulpa,
        max: 5,
        cost: getUpgradeCost(u.meaCulpa, 950),
      },
      {
        key: 'vitality',
        title: 'Voto de Sangre',
        desc: '+260 Vitalidad máxima por nivel',
        lvl: u.vitality,
        max: 5,
        cost: getUpgradeCost(u.vitality, 950),
      },
      {
        key: 'fervour',
        title: 'Voto de Fervor',
        desc: '+28 Fervor máximo y +15% regeneración',
        lvl: u.fervour,
        max: 5,
        cost: getUpgradeCost(u.fervour, 950),
      },
      {
        key: 'flasks',
        title: 'Consagrar Matraz Biliar',
        desc: '+1 Matraz Biliar máximo en tu cinturón',
        lvl: u.flasks,
        max: 3,
        cost: getUpgradeCost(u.flasks, 1400),
      },
    ];

    this.altarBodyEl.innerHTML = `
      <div class="altar-tears-bar">
        Tus Lágrimas de Enmienda: <strong>${snap.tears} lágrimas</strong> · Vitalidad y Matraces restaurados.
      </div>
      <div class="altar-upgrades">
        ${rows
          .map((row) => {
            const maxed = row.lvl >= row.max;
            const canBuy = !maxed && snap.tears >= row.cost;
            return `
              <div class="altar-row">
                <div>
                  <div class="altar-row-title">${row.title} <span class="altar-lvl">NV ${row.lvl}/${row.max}</span></div>
                  <div class="altar-row-desc">${row.desc}</div>
                </div>
                <button class="term-btn altar-buy ${canBuy ? 'active' : ''}" data-upg="${row.key}" ${!canBuy ? 'disabled' : ''}>
                  ${maxed ? 'CONSAGRADO' : `Ofrendar ${row.cost} lágrimas`}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>
      <div class="altar-actions-row">
        <button class="term-btn" id="btn-altar-map">Mapa [TAB]</button>
        <button class="term-btn active" id="btn-altar-escribar">† Desafío Supremo: Escribar</button>
        <button class="term-btn" id="btn-altar-reboss">Revivir 3 Llagas</button>
        <button class="term-btn" id="btn-altar-story">Reiniciar Historia</button>
        <button class="term-btn" id="btn-altar-reset">Nueva Partida Libre</button>
      </div>
    `;

    this.altarBodyEl.querySelectorAll<HTMLButtonElement>('.altar-buy').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.upg as 'meaCulpa' | 'vitality' | 'fervour' | 'flasks';
        if (this.engine.purchaseUpgrade(key)) {
          this.lastSnap = this.engine.getHudSnapshot();
          this.refreshAltarUi();
        }
      });
    });
    this.altarBodyEl.querySelector('#btn-altar-map')?.addEventListener('click', () => this.setModal('map'));
    this.altarBodyEl.querySelector('#btn-altar-escribar')?.addEventListener('click', () => {
      this.setModal('none');
      this.engine.summonEscribarSecretBoss();
    });
    this.altarBodyEl.querySelector('#btn-altar-reboss')?.addEventListener('click', () => {
      this.engine.resetAllBosses();
      this.setModal('none');
    });
    this.altarBodyEl.querySelector('#btn-altar-story')?.addEventListener('click', () => {
      this.setModal('none');
      this.engine.beginPenitence('story', true);
    });
    this.altarBodyEl.querySelector('#btn-altar-reset')?.addEventListener('click', () => {
      this.engine.resetSavedProgress();
      this.engine.gameMode = 'free';
      this.setModal('none');
    });
  }

  private renderSegmentedBar(current: number, max: number, segments = 15): string {
    const filled = Math.max(0, Math.min(segments, Math.round((current / Math.max(1, max)) * segments)));
    return '|'.repeat(filled) + '·'.repeat(segments - filled);
  }

  public updateHud(snap: HudSnapshot): void {
    this.lastSnap = snap;
    const coreCount = (['seraph', 'charred_lady', 'ten_piedad'] as const).filter((id) =>
      snap.defeatedBossIds.includes(id)
    ).length;

    if (this.engine.gameStarted) {
      this.titleOverlay.classList.add('hidden');
    } else if (snap.hasSaveData) {
      if (snap.gameMode === 'story') {
        this.beginStoryBtnEl.textContent =
          snap.storyStep === 'ch6_completed'
            ? `† CONTINUAR EPÍLOGO (NV ${snap.level}) †`
            : `† CONTINUAR HISTORIA · CAP. ${snap.storyChapterNum} (NV ${snap.level}) †`;
        this.beginFreeBtnEl.textContent = 'MODO LIBRE / EXPLORACIÓN';
      } else {
        this.beginStoryBtnEl.textContent = '† MODO HISTORIA (6 CAPÍTULOS) †';
        this.beginFreeBtnEl.textContent = `CONTINUAR MODO LIBRE (NV ${snap.level} · ${coreCount}/3)`;
      }
      this.freshStoryBtnEl.style.display = 'inline-block';
    } else {
      this.beginStoryBtnEl.textContent = '† MODO HISTORIA (6 CAPÍTULOS) †';
      this.beginFreeBtnEl.textContent = 'MODO LIBRE / EXPLORACIÓN';
      this.freshStoryBtnEl.style.display = 'none';
    }

    // Live Style Rank Widget
    const activeStyle = snap.comboHits > 0 || snap.styleMeter > 0;
    this.styleBoxEl.classList.toggle('active', activeStyle);
    this.styleBoxEl.dataset.rank = snap.styleRank;
    this.styleRankEl.textContent = snap.styleRank;
    this.styleTitleEl.textContent = snap.styleTitle;
    this.styleHitsEl.textContent =
      snap.bloodPactTimer > 0
        ? `${snap.comboHits} GOLPES · FILO ${snap.bloodPactTimer.toFixed(1)}s`
        : `${snap.comboHits} GOLPES`;
    this.styleFillEl.style.width = `${snap.styleMeter}%`;

    // Compact Live Corner ASCII Minimap (Diablo Radar!)
    this.minimapPreEl.innerHTML = snap.minimapRows
      .map((row) =>
        row
          .split('')
          .map((ch) => {
            if (ch === '@') return '<span style="color:#fff">@</span>';
            if (ch === '†') return '<span style="color:#ff5959">†</span>';
            if (ch === 'E') return '<span style="color:#ff9d42">E</span>';
            if (ch === '¤') return '<span style="color:#ffe078">¤</span>';
            if (ch === '▲') return '<span style="color:#78c5ff">▲</span>';
            if (ch === '§') return '<span style="color:#ffd25c">§</span>';
            if (ch === '*') return '<span style="color:#d4b2ff">*</span>';
            if (ch === '?') return '<span style="color:#f5cb6e">?</span>';
            if (ch === 'e') return '<span style="color:#c96b59">e</span>';
            return '<span style="color:#38322c">·</span>';
          })
          .join('')
      )
      .join('\n');

    const heroDef = HERO_ROLES[snap.activeHeroId];
    this.asciiDollEl.textContent = heroDef.asciiPortrait;
    this.asciiDollEl.style.color = heroDef.accentColor;
    this.playerNameEl.textContent = snap.playerName;
    this.playerNameEl.style.color = heroDef.accentColor;
    this.playerRoleBadgeEl.textContent = snap.activeHeroRoleLabel;
    this.playerRoleBadgeEl.style.color = heroDef.accentColor;
    this.playerRoleBadgeEl.style.borderColor = `${heroDef.accentColor}66`;
    this.playerCardEl.style.borderColor = `${heroDef.accentColor}88`;

    this.hpBarText.textContent = this.renderSegmentedBar(snap.hp, snap.maxHp, 15);
    this.hpNumText.textContent = `${snap.hp}/${snap.maxHp}`;
    this.fvBarText.textContent = this.renderSegmentedBar(snap.fervour, snap.maxFervour, 15);
    this.fvNumText.textContent = `${snap.fervour}/${snap.maxFervour}`;
    this.statusLineEl.textContent = `NV ${snap.level} · ${snap.tears} lágrimas`;

    let flaskHtml = '';
    for (let i = 0; i < snap.maxFlasks; i++) {
      flaskHtml += `<span class="flask-pip ${i < snap.flasks ? 'full' : 'empty'}">[†]</span>`;
    }
    this.flasksEl.innerHTML = flaskHtml;

    // Top-center Boss Bar
    this.bossBarWrap.classList.toggle('visible', snap.bossActive);
    if (snap.bossActive) {
      this.bossTitleEl.textContent = `${snap.bossName} · ${snap.bossSubtitle}`;
      this.bossPhaseEl.textContent = `FASE ${snap.bossPhase === 1 ? 'I' : snap.bossPhase === 2 ? 'II' : 'III'}`;
      const pct = Math.max(0, Math.min(100, (snap.bossHp / Math.max(1, snap.bossMaxHp)) * 100));
      this.bossHpFill.style.width = `${pct}%`;
      this.bossHpText.textContent = `${snap.bossHp} / ${snap.bossMaxHp}`;
      const stagPct = Math.max(0, Math.min(100, (snap.bossStagger / Math.max(1, snap.bossMaxStagger)) * 100));
      this.bossStaggerFill.style.width = `${stagPct}%`;
    }

    // Party panel (clickable 4-Hero Role Switcher — [1] Penitente, [2] Crisanta, [3] Viridiana Sanadora, [4] Redento Tanque!)
    let partyHtml: string;
    if (snap.partyEnabled) {
      partyHtml =
        `<div class="party-header">HERMANDAD · [1-4] CAMBIAR</div>` +
        snap.party
          .map((m) => {
            const pct = Math.max(0, Math.min(100, Math.round((m.hp / Math.max(1, m.maxHp)) * 100)));
            return `
              <button type="button" class="party-row ${m.active ? 'active' : ''} ${m.alive ? '' : 'down'}" data-hero="${m.id}" style="${m.active ? `border-color:${m.color}; box-shadow: inset 2px 0 0 ${m.color};` : ''}" title="Pulsa [${m.hotkey}] o haz clic para controlar a ${m.name} (${m.role})">
                <div class="party-row-top">
                  <span class="party-hero-name" style="color:${m.active ? m.color : '#e6ddd0'}"><kbd class="party-hotkey">${m.hotkey}</kbd>${m.active ? '▸ ' : ''}${m.name}</span>
                  <span class="party-role" style="color:${m.alive ? m.color : '#c44b4b'}">${m.alive ? m.role : 'caído'}</span>
                </div>
                <div class="party-hp-track"><div class="party-hp-fill" style="width:${pct}%; background:${m.active ? `linear-gradient(90deg, ${m.color}99, ${m.color})` : ''}"></div></div>
              </button>
            `;
          })
          .join('');
    } else {
      partyHtml = `<div class="party-solo">† Penitente Solitario · [1-4] Héroe</div>`;
    }
    if (partyHtml !== this.lastPartyHtml) {
      this.lastPartyHtml = partyHtml;
      this.partyListEl.innerHTML = partyHtml;
    }

    // Compact Story Objective OR Free-Mode Seals Quest Tracker
    const has = (id: 'seraph' | 'charred_lady' | 'ten_piedad') => snap.defeatedBossIds.includes(id);
    this.questTrackerEl.classList.toggle('pending-action', snap.pendingChoiceModal !== null);
    if (snap.gameMode === 'story') {
      this.questTrackerEl.innerHTML = `
        <div class="quest-title">${snap.storyChapterName}</div>
        <div class="quest-obj">▸ ${snap.storyObjectiveText}</div>
        <div class="quest-meta">Gracia ${snap.gracePoints} · Tormento ${snap.tormentPoints} · Mapa ${snap.exploredPct}%</div>
        <div class="quest-seals">Llagas ${coreCount}/3 · Cofres ${snap.openedChestIds.length}/${snap.totalChests} · Rel. ${snap.collectedRelicIds.length}/${snap.totalRelics}</div>
      `;
    } else {
      this.questTrackerEl.innerHTML = `
        <div class="quest-title">LLAGAS: ${coreCount}/3 · MAPA: ${snap.exploredPct}%</div>
        <div class="quest-item ${has('seraph') ? 'done' : ''}">${has('seraph') ? '✓' : '†'} N · Serafín del Milagro</div>
        <div class="quest-item ${has('charred_lady') ? 'done' : ''}">${has('charred_lady') ? '✓' : '†'} O · Faz Denegrida</div>
        <div class="quest-item ${has('ten_piedad') ? 'done' : ''}">${has('ten_piedad') ? '✓' : '†'} E · Ten Piedad</div>
        <div class="quest-seals">Cofres ${snap.openedChestIds.length}/${snap.totalChests} · Reliquias ${snap.collectedRelicIds.length}/${snap.totalRelics}</div>
      `;
    }

    this.zoneBadgeEl.textContent = `† ${snap.zoneName}`;
    if (snap.activeShrineBuff) {
      this.shrineBuffEl.style.display = 'block';
      this.shrineBuffEl.style.borderColor = snap.activeShrineBuff.color;
      this.shrineBuffEl.style.color = snap.activeShrineBuff.color;
      this.shrineBuffEl.textContent = `▲ ${snap.activeShrineBuff.label} · ${Math.ceil(snap.activeShrineBuff.remaining)}s`;
    } else {
      this.shrineBuffEl.style.display = 'none';
    }
    this.automapBtnEl.classList.toggle('active', snap.diabloAutomapOpen);
    this.weatherBtnEl.textContent =
      snap.weather === 'rain' ? 'Lluvia [V]' : snap.weather === 'blood_storm' ? 'Sangre [V]' : 'Brasas [V]';
    this.partyBtnEl.classList.toggle('active', snap.partyEnabled);
    this.mountBtnEl.classList.toggle('active', snap.mounted);
    this.crtBtnEl.classList.toggle('active', snap.crtEnabled);
    this.brightnessBtnEl.textContent =
      snap.brightnessMode === 'normal'
        ? 'Luz: Gótica [K]'
        : snap.brightnessMode === 'bright'
          ? 'Luz: Clara [K]'
          : 'Luz: Antorcha [K]';
    this.brightnessBtnEl.classList.toggle('active', snap.brightnessMode !== 'normal');
    this.muteBtnEl.textContent = snap.muted ? 'Mudo [N]' : 'Audio [N]';

    const setCd = (key: string, rem: number, max: number, highlight = false, customLabel?: string) => {
      const el = this.abilityEls.get(key);
      if (!el) return;
      el.classList.toggle('ready-glow', highlight);
      if (customLabel) {
        const sp = el.querySelector<HTMLElement>('span');
        if (sp) sp.textContent = customLabel;
      }
      const veil = el.querySelector<HTMLElement>('.cd-veil');
      if (veil) veil.style.height = `${max > 0 ? Math.min(100, (rem / max) * 100) : 0}%`;
    };
    const dl = heroDef.dockLabels;
    setCd('lmb', 0, 1, snap.bloodPactTimer > 0, dl.lmb);
    setCd('lunge', snap.cooldowns.lunge, snap.cooldowns.lungeMax, snap.cooldowns.lunge <= 0, dl.lunge);
    setCd('parry', snap.cooldowns.parry, snap.cooldowns.parryMax, snap.parryActive || snap.riposteWindow > 0, dl.parry);
    setCd('dash', snap.cooldowns.dash, snap.cooldowns.dashMax, snap.dashCharges === snap.maxDashCharges);
    const dashLabel = this.root.querySelector('#dash-label');
    if (dashLabel) dashLabel.textContent = `Esquive ×${snap.dashCharges}`;
    setCd('saeta', snap.cooldowns.saeta, snap.cooldowns.saetaMax, snap.fervour >= 18 && snap.cooldowns.saeta <= 0, dl.saeta);
    setCd('debla', snap.cooldowns.debla, snap.cooldowns.deblaMax, snap.fervour >= 34 && snap.cooldowns.debla <= 0, dl.debla);
    setCd('sigil', snap.cooldowns.sigil, snap.cooldowns.sigilMax, snap.fervour >= 28 && snap.cooldowns.sigil <= 0, dl.sigil);
    setCd('cantico', snap.cooldowns.cantico, snap.cooldowns.canticoMax, snap.fervour >= 30 && snap.cooldowns.cantico <= 0, dl.cantico);
    setCd('bloodPact', snap.cooldowns.bloodPact, snap.cooldowns.bloodPactMax, snap.bloodPactTimer > 0, dl.bloodPact);
    setCd('ult', 100 - snap.ultimateCharge, 100, snap.ultimateCharge >= 100);
    const ultLabel = this.root.querySelector('#ult-label');
    if (ultLabel) {
      ultLabel.textContent = snap.ultimateCharge >= 100 ? `${dl.ult.toUpperCase()} †` : `${dl.ult} ${snap.ultimateCharge}%`;
    }

    this.logEl.innerHTML = snap.combatLog
      .slice(0, 4)
      .map((line, i) => `<div class="log-line" style="opacity:${1 - i * 0.22}">${line}</div>`)
      .join('');

    if (snap.playerDead) {
      const livingHero = snap.party.find((m) => m.alive && !m.active);
      this.deathOrVictoryEl.innerHTML = `
        <button class="state-cta crimson" id="btn-respawn">† DESPERTAR EN EL RECLINATORIO [R]</button>
        ${
          livingHero
            ? `<button class="state-cta gold" id="btn-swap-living" data-hero="${livingHero.id}">[${livingHero.hotkey}] CAMBIAR A ${livingHero.name.toUpperCase()} (${livingHero.role.toUpperCase()})</button>`
            : ''
        }
      `;
      this.deathOrVictoryEl.querySelector('#btn-respawn')?.addEventListener('click', () => {
        this.engine.respawnAtSanctuary();
      });
      this.deathOrVictoryEl.querySelector<HTMLButtonElement>('#btn-swap-living')?.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLButtonElement).dataset.hero as HeroRoleId | undefined;
        if (id) this.engine.switchActiveHero(id);
      });
    } else if (snap.pendingChoiceModal && this.activeModal === 'none') {
      this.deathOrVictoryEl.innerHTML = `<button class="state-cta gold" id="btn-resolve-choice">† DECIDIR CAPÍTULO ${snap.storyChapterNum} — CONTINUAR HISTORIA †</button>`;
      this.deathOrVictoryEl.querySelector('#btn-resolve-choice')?.addEventListener('click', () => {
        this.engine.triggerPendingStoryModal();
      });
    } else if (snap.storyStep === 'ch6_completed' && snap.gameMode === 'story') {
      const endLabel = snap.endingUnlocked === 'torment' ? 'SEÑOR DE CVSTODIA' : 'EL SILENCIO DEL MILAGRO';
      this.deathOrVictoryEl.innerHTML = `<button class="state-cta gold" id="btn-reboss">† ${endLabel} — REPETIR JEFES / NG+</button>`;
      this.deathOrVictoryEl.querySelector('#btn-reboss')?.addEventListener('click', () => {
        this.engine.resetAllBosses();
      });
    } else if (snap.campaignCompleted && snap.gameMode === 'free') {
      this.deathOrVictoryEl.innerHTML = `<button class="state-cta gold" id="btn-reboss">† PENITENCIA CUMPLIDA — INVOCAR DE NUEVO A LOS 3 GUARDIANES</button>`;
      this.deathOrVictoryEl.querySelector('#btn-reboss')?.addEventListener('click', () => {
        this.engine.resetAllBosses();
      });
    } else {
      this.deathOrVictoryEl.innerHTML = '';
    }
  }
}
