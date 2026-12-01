import { ForgeMaterial } from '../types';

export type HeroRoleId = 'penitent' | 'crisanta' | 'viridiana' | 'redento';

export interface CharacterArtParams {
  activeRole: HeroRoleId;
  x: number;
  y: number;
  scale: number;
  facingLeft: boolean;
  time: number;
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
}

export interface AllyArtParams {
  role: HeroRoleId;
  x: number;
  y: number;
  scale: number;
  facingLeft: boolean;
  time: number;
  moving: boolean;
  swingProgress: number;
  channeling: boolean;
  material?: ForgeMaterial;
  cloakColor?: string;
  haloColor?: string;
}

export interface FlagellantArtParams {
  kind: 'flagellant' | 'thorn_knight' | 'wax_acolyte';
  x: number;
  y: number;
  scale: number;
  facingLeft: boolean;
  time: number;
  swingProgress: number;
  flash: number;
}

export interface NpcArtParams {
  role: 'deogracias' | 'tirso';
  x: number;
  y: number;
  scale: number;
  time: number;
}

export interface BossArtParams {
  bossId: 'seraph' | 'charred_lady' | 'ten_piedad' | 'escribar';
  x: number;
  y: number;
  scale: number;
  time: number;
  phase: number;
  state: string;
  flash: number;
  hpRatio: number;
}

type RGB = [number, number, number];
type PaletteRamp = RGB[];

// Semantic material tags driving per-region ASCII glyph ramps + structural form
const TAG_ARMOR = 1;
const TAG_CLOTH = 2;
const TAG_BLADE = 3;
const TAG_BONE = 4;
const TAG_GOLD = 5;
const TAG_CRIMSON_WING = 6;
const TAG_EMBER = 7;
const TAG_STONE = 8;
const TAG_HORSE = 9;
const TAG_CARVE = 10; // Deep carved recesses (mask eye slits, hood shadow, skull sockets, rib cavity)
const TAG_THORN = 11; // Crimson barbed wire / blindfold ribbons

function hexToRgb(hex: number | string): RGB {
  const n = typeof hex === 'number' ? hex : parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t),
  ];
}

function makeBaroqueRamp(
  baseHex: number | string,
  shadowTint: RGB = [26, 20, 34],
  specTint: RGB = [255, 250, 240]
): PaletteRamp {
  const base = hexToRgb(baseHex);
  return [
    mixRgb(shadowTint, base, 0.24),
    mixRgb(shadowTint, base, 0.48),
    mixRgb(shadowTint, base, 0.76),
    base,
    mixRgb(base, specTint, 0.48),
    mixRgb(base, specTint, 0.88),
  ];
}

const RAMP_BONE: PaletteRamp = [
  [54, 44, 38],
  [96, 80, 66],
  [146, 126, 104],
  [194, 176, 152],
  [234, 222, 202],
  [255, 250, 238],
];

const RAMP_GOLD: PaletteRamp = [
  [72, 40, 14],
  [122, 74, 24],
  [178, 120, 36],
  [224, 168, 58],
  [252, 214, 102],
  [255, 248, 194],
];

const RAMP_CRIMSON: PaletteRamp = [
  [48, 10, 14],
  [90, 18, 24],
  [142, 28, 34],
  [186, 44, 46],
  [226, 78, 70],
  [255, 138, 118],
];

const RAMP_IRON: PaletteRamp = [
  [42, 40, 54],
  [78, 76, 92],
  [120, 118, 134],
  [164, 162, 178],
  [208, 206, 220],
  [248, 246, 252],
];

const RAMP_SILVER: PaletteRamp = [
  [60, 64, 82],
  [104, 110, 132],
  [152, 158, 180],
  [198, 204, 222],
  [234, 238, 248],
  [255, 255, 255],
];

const RAMP_TEAL_ROBE: PaletteRamp = [
  [20, 44, 48],
  [36, 76, 80],
  [58, 116, 116],
  [90, 156, 150],
  [140, 198, 190],
  [204, 240, 230],
];

const RAMP_OCHRE_RAG: PaletteRamp = [
  [52, 38, 28],
  [90, 68, 46],
  [134, 104, 72],
  [178, 144, 104],
  [216, 184, 144],
  [248, 228, 196],
];

const RAMP_STONE: PaletteRamp = [
  [46, 44, 52],
  [84, 80, 86],
  [126, 120, 124],
  [168, 162, 160],
  [208, 202, 196],
  [242, 238, 230],
];

const RAMP_EMBER: PaletteRamp = [
  [134, 34, 14],
  [202, 72, 22],
  [244, 128, 38],
  [255, 186, 72],
  [255, 232, 134],
  [255, 254, 224],
];

const RAMP_PALE_HORSE: PaletteRamp = [
  [66, 74, 90],
  [112, 124, 142],
  [158, 174, 190],
  [204, 218, 232],
  [238, 246, 252],
  [255, 255, 255],
];

const LIGHT_KEY: [number, number, number] = [0.6, -0.62, 0.5];
const LIGHT_RIM: [number, number, number] = [-0.74, 0.32, 0.36];

/**
 * High-resolution 3D-normal-shaded anatomy sculpting buffer with explicit
 * transparency carving (`clearEllipse`/`clearCapsule`) for hollow negative space
 * (wheel spokes, cloak gaps, leg separation, arched horse neck/reins).
 */
class SculptBuffer {
  public readonly w: number;
  public readonly h: number;
  public readonly r: Uint8Array;
  public readonly g: Uint8Array;
  public readonly b: Uint8Array;
  public readonly a: Uint8Array;
  public readonly lum: Float32Array;
  public readonly tag: Uint8Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    const n = w * h;
    this.r = new Uint8Array(n);
    this.g = new Uint8Array(n);
    this.b = new Uint8Array(n);
    this.a = new Uint8Array(n);
    this.lum = new Float32Array(n);
    this.tag = new Uint8Array(n);
  }

  public setPx(x: number, y: number, rgb: RGB, lumVal: number, tagVal: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const idx = iy * this.w + ix;
    this.r[idx] = rgb[0];
    this.g[idx] = rgb[1];
    this.b[idx] = rgb[2];
    this.a[idx] = 255;
    this.lum[idx] = Math.max(0.05, Math.min(1.0, lumVal));
    this.tag[idx] = tagVal;
  }

  public carveDark(x: number, y: number, rx: number, ry: number, rgb: RGB = [26, 16, 22]): void {
    for (let iy = Math.floor(y - ry); iy <= Math.ceil(y + ry); iy++) {
      for (let ix = Math.floor(x - rx); ix <= Math.ceil(x + rx); ix++) {
        const dx = (ix - x) / Math.max(0.5, rx);
        const dy = (iy - y) / Math.max(0.5, ry);
        if (dx * dx + dy * dy <= 1.0) {
          this.setPx(ix, iy, rgb, 0.14, TAG_CARVE);
        }
      }
    }
  }

  public clearEllipse(cx: number, cy: number, rx: number, ry: number): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (x < 0 || x >= this.w || y < 0 || y >= this.h) continue;
        const dx = (x - cx) / Math.max(0.5, rx);
        const dy = (y - cy) / Math.max(0.5, ry);
        if (dx * dx + dy * dy <= 1.0) {
          this.a[y * this.w + x] = 0;
        }
      }
    }
  }

  public shadePx(
    x: number,
    y: number,
    nx: number,
    ny: number,
    nz: number,
    ramp: PaletteRamp,
    tagVal: number,
    bias = 0
  ): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;

    const len = Math.hypot(nx, ny, nz) || 1;
    const ux = nx / len;
    const uy = ny / len;
    const uz = nz / len;

    const ndl = Math.max(0, ux * LIGHT_KEY[0] + uy * LIGHT_KEY[1] + uz * LIGHT_KEY[2]);
    const rim = Math.max(0, ux * LIGHT_RIM[0] + uy * LIGHT_RIM[1] + uz * LIGHT_RIM[2]) * 0.34;
    const spec = Math.pow(Math.max(0, ndl), 3.2) * 0.36;
    const lumVal = Math.max(0.14, Math.min(0.999, 0.16 + ndl * 0.68 + rim + spec + bias));

    const f = lumVal * (ramp.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(ramp.length - 1, i0 + 1);
    const rgb = mixRgb(ramp[i0], ramp[i1], f - i0);
    this.setPx(ix, iy, rgb, lumVal, tagVal);
  }

  public fillEllipse(cx: number, cy: number, rx: number, ry: number, ramp: PaletteRamp, tagVal: number, bias = 0): void {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x - cx) / Math.max(0.5, rx);
        const dy = (y - cy) / Math.max(0.5, ry);
        const d2 = dx * dx + dy * dy;
        if (d2 <= 1.0) {
          this.shadePx(x, y, dx, dy, Math.sqrt(Math.max(0.02, 1.0 - d2)), ramp, tagVal, bias);
        }
      }
    }
  }

  public fillCapsule(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    r1: number,
    r2: number,
    ramp: PaletteRamp,
    tagVal: number,
    bias = 0
  ): void {
    const pad = Math.max(r1, r2) + 1;
    const vx = x2 - x1;
    const vy = y2 - y1;
    const vLen2 = vx * vx + vy * vy || 1;
    for (let y = Math.floor(Math.min(y1, y2) - pad); y <= Math.ceil(Math.max(y1, y2) + pad); y++) {
      for (let x = Math.floor(Math.min(x1, x2) - pad); x <= Math.ceil(Math.max(x1, x2) + pad); x++) {
        const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / vLen2));
        const px = x1 + vx * t;
        const py = y1 + vy * t;
        const rad = r1 + (r2 - r1) * t;
        const dx = x - px;
        const dy = y - py;
        const d = Math.hypot(dx, dy);
        if (d <= rad) {
          const ndx = dx / Math.max(0.5, rad);
          const ndy = dy / Math.max(0.5, rad);
          this.shadePx(x, y, ndx, ndy, Math.sqrt(Math.max(0.02, 1 - ndx * ndx - ndy * ndy)), ramp, tagVal, bias);
        }
      }
    }
  }

  public fillCone(
    tipX: number,
    tipY: number,
    baseX: number,
    baseY: number,
    baseHalfW: number,
    ramp: PaletteRamp,
    tagVal: number,
    bias = 0
  ): void {
    const dyTotal = baseY - tipY || 1;
    for (let y = Math.floor(Math.min(tipY, baseY)); y <= Math.ceil(Math.max(tipY, baseY)); y++) {
      const t = Math.max(0, Math.min(1, (y - tipY) / dyTotal));
      const cx = tipX + (baseX - tipX) * t;
      const hw = Math.max(0.9, baseHalfW * t);
      for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
        const nx = (x - cx) / hw;
        if (Math.abs(nx) <= 1.0) {
          this.shadePx(x, y, nx, -0.22, Math.sqrt(Math.max(0.05, 1 - nx * nx)), ramp, tagVal, bias);
        }
      }
    }
  }

  public fillDrapedCloth(
    topY: number,
    botY: number,
    leftFn: (t: number) => number,
    rightFn: (t: number) => number,
    ramp: PaletteRamp,
    tagVal: number,
    folds = 3,
    tatter = true,
    bias = 0
  ): void {
    const span = Math.max(1, botY - topY);
    for (let y = Math.floor(topY); y <= Math.ceil(botY); y++) {
      const t = (y - topY) / span;
      const lx = leftFn(t);
      const rx = rightFn(t);
      const width = rx - lx;
      if (width < 0.5) continue;
      for (let x = Math.floor(lx); x <= Math.ceil(rx); x++) {
        const u = (x - lx) / width;
        if (tatter && t > 0.8) {
          const notch = Math.sin(u * Math.PI * (folds * 2 + 3)) * 0.12;
          if (t > 0.9 + notch) continue;
        }
        const foldAngle = u * Math.PI * folds * 2 + t * 1.4;
        const nx = Math.sin(foldAngle) * 0.72 + (u - 0.5) * 0.65;
        const nz = 0.68 + Math.cos(foldAngle) * 0.25;
        this.shadePx(x, y, nx, 0.12, nz, ramp, tagVal, bias - t * 0.08);
      }
    }
  }

  public fillPoly(pts: [number, number][], ramp: PaletteRamp, tagVal: number, bias = 0, foldFreq = 0): void {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const hw = Math.max(1, (maxX - minX) * 0.5);
    const hh = Math.max(1, (maxY - minY) * 0.5);
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
          if (intersect) inside = !inside;
        }
        if (!inside) continue;
        const nx = ((x - cx) / hw) * 0.8 + (foldFreq > 0 ? Math.sin(x * foldFreq + y * 0.14) * 0.45 : 0);
        const ny = ((y - cy) / hh) * 0.6;
        const nz = Math.sqrt(Math.max(0.08, 1 - Math.min(0.92, nx * nx * 0.5 + ny * ny * 0.5)));
        this.shadePx(x, y, nx, ny, nz, ramp, tagVal, bias);
      }
    }
  }

  public drawLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    rgb: RGB,
    lumVal: number,
    tagVal: number,
    thickness = 1.6
  ): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
    const r = Math.floor(thickness * 0.5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          this.setPx(x + ox, y + oy, rgb, lumVal, tagVal);
        }
      }
    }
  }
}

/**
 * Master Pure-ASCII Structural Rasterizer:
 * 1. Computes silhouette coverage grid AND 2D contour gradient `(gx, gy)` per cell.
 * 2. Contour cells use DIRECTIONAL STRUCTURAL ASCII STROKES (`^`, `/`, `\`, `|`, `_`, `-`, `(`, `)`)
 *    matching the exact tangent of the capirote cone, shoulder spikes, sword edge, horse muzzle,
 *    stone wheel rim, and dragon horns — giving razor-sharp sculpted form in 100% pure ASCII!
 * 3. Interior cells use semantic material ramps (selected Forge Material glyphs for armor,
 *    draped slashes for cloaks, bone `H # I` for ribs/skulls, crimson scales `V ^ W` for wings).
 * 4. Carved recesses (`TAG_CARVE`) render dark shadowed `o` / `:` / `_` for grim faceplates & cavities!
 */
function rasterizeToPureAscii(
  buf: SculptBuffer,
  options: {
    armorRampStr: string;
    sampleStepX: number;
    sampleStepY: number;
    outCellW: number;
    outCellH: number;
    fontPx: number;
  }
): HTMLCanvasElement {
  const cols = Math.ceil(buf.w / options.sampleStepX);
  const rows = Math.ceil(buf.h / options.sampleStepY);

  const canvas = document.createElement('canvas');
  canvas.width = cols * options.outCellW;
  canvas.height = rows * options.outCellH;
  const ctx = canvas.getContext('2d')!;

  const TAG_RAMPS: Record<number, string> = {
    [TAG_ARMOR]: options.armorRampStr.trim() || '.:-=+*#%@',
    [TAG_CLOTH]: '.:;/\\|iI#',
    [TAG_BLADE]: ':-=+*/\\†#',
    [TAG_BONE]: '.:-=^I#H@',
    [TAG_GOLD]: '.:+*§@W#',
    [TAG_CRIMSON_WING]: '.:=vV^#W@',
    [TAG_EMBER]: '.*+†§#@*',
    [TAG_STONE]: '.:-=+#HM@',
    [TAG_HORSE]: '.:~=*#%@$',
    [TAG_CARVE]: ' .:_o',
    [TAG_THORN]: '~+†*x',
  };

  // Precompute per-cell stats & occupancy grid for structural edge detection
  const cellOcc = new Float32Array(cols * rows);
  const cellR = new Uint8Array(cols * rows);
  const cellG = new Uint8Array(cols * rows);
  const cellB = new Uint8Array(cols * rows);
  const cellLum = new Float32Array(cols * rows);
  const cellTag = new Uint8Array(cols * rows);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const sx0 = Math.floor(col * options.sampleStepX);
      const sy0 = Math.floor(row * options.sampleStepY);
      const sx1 = Math.min(buf.w, Math.ceil((col + 1) * options.sampleStepX));
      const sy1 = Math.min(buf.h, Math.ceil((row + 1) * options.sampleStepY));

      let sumR = 0,
        sumG = 0,
        sumB = 0,
        sumLum = 0,
        count = 0,
        total = 0;
      const tagVotes = new Uint16Array(14);
      let hasCarve = 0;
      let hasThorn = 0;
      let hasEmber = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          total++;
          const idx = sy * buf.w + sx;
          if (buf.a[idx] > 0) {
            sumR += buf.r[idx];
            sumG += buf.g[idx];
            sumB += buf.b[idx];
            sumLum += buf.lum[idx];
            count++;
            const t = buf.tag[idx];
            tagVotes[t]++;
            if (t === TAG_CARVE) hasCarve++;
            if (t === TAG_THORN) hasThorn++;
            if (t === TAG_EMBER) hasEmber++;
          }
        }
      }

      const cIdx = row * cols + col;
      const cov = count / Math.max(1, total);
      cellOcc[cIdx] = cov;
      if (count === 0 || cov < 0.16) continue;

      let dominantTag = TAG_ARMOR;
      let bestVotes = 0;
      for (let t = 1; t < 13; t++) {
        if (tagVotes[t] > bestVotes) {
          bestVotes = tagVotes[t];
          dominantTag = t;
        }
      }
      // Preserve fine carved details (eye slits, thorn wire, ember eyes) even in small pixel clusters!
      if (hasEmber >= Math.max(2, count * 0.28)) dominantTag = TAG_EMBER;
      else if (hasCarve >= Math.max(2, count * 0.32)) dominantTag = TAG_CARVE;
      else if (hasThorn >= Math.max(2, count * 0.34)) dominantTag = TAG_THORN;

      cellR[cIdx] = Math.min(255, Math.round((sumR / count) * 1.14));
      cellG[cIdx] = Math.min(255, Math.round((sumG / count) * 1.14));
      cellB[cIdx] = Math.min(255, Math.round((sumB / count) * 1.14));
      cellLum[cIdx] = Math.max(0.08, Math.min(0.99, (sumLum / count) * (0.78 + cov * 0.3)));
      cellTag[cIdx] = dominantTag;
    }
  }

  const occAt = (c: number, r: number): number => {
    if (c < 0 || c >= cols || r < 0 || r >= rows) return 0;
    return cellOcc[r * cols + c] >= 0.16 ? cellOcc[r * cols + c] : 0;
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${options.fontPx}px "JetBrains Mono", Consolas, "Courier New", monospace`;

  // Pass 1: Crisp deep obsidian cell backdrop behind every occupied ASCII cell so characters pop like glowing engravings
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (cellOcc[row * cols + col] >= 0.16) {
        ctx.fillStyle = 'rgba(4, 3, 7, 0.92)';
        ctx.fillRect(col * options.outCellW, row * options.outCellH, options.outCellW + 0.45, options.outCellH + 0.45);
      }
    }
  }

  // Pass 2: Directional Contour & Material-Mapped Pure ASCII Characters!
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cIdx = row * cols + col;
      const cov = cellOcc[cIdx];
      if (cov < 0.16) continue;

      const tag = cellTag[cIdx];
      let r = cellR[cIdx];
      let g = cellG[cIdx];
      let b = cellB[cIdx];
      const lum = cellLum[cIdx];

      // Inspect 8-neighborhood occupancy to detect silhouette boundary & tangent slope!
      const oL = occAt(col - 1, row);
      const oR = occAt(col + 1, row);
      const oU = occAt(col, row - 1);
      const oD = occAt(col, row + 1);
      const oUL = occAt(col - 1, row - 1);
      const oUR = occAt(col + 1, row - 1);
      const oDL = occAt(col - 1, row + 1);
      const oDR = occAt(col + 1, row + 1);

      const isEdge = oL < 0.16 || oR < 0.16 || oU < 0.16 || oD < 0.16;

      let ch: string;

      if (tag === TAG_CARVE) {
        // Carved eye sockets / shadowed cowl / mask recess
        ch = (row + col) % 2 === 0 ? 'o' : ':';
        r = Math.round(r * 0.42);
        g = Math.round(g * 0.35);
        b = Math.round(b * 0.45);
      } else if (tag === TAG_THORN) {
        ch = (col + row) % 3 === 0 ? '†' : (col + row) % 2 === 0 ? '~' : '+';
        r = Math.min(255, Math.max(r, 225));
        g = Math.min(g, 82);
        b = Math.min(b, 76);
      } else if (tag === TAG_EMBER) {
        ch = (row + col) % 3 === 0 ? '†' : (row + col) % 2 === 0 ? '*' : '+';
      } else if (isEdge && cov < 0.88) {
        // Structural Contour Stroke matching silhouette tangent!
        const gx = oR + 0.5 * (oUR + oDR) - (oL + 0.5 * (oUL + oDL));
        const gy = oD + 0.5 * (oDL + oDR) - (oU + 0.5 * (oUL + oUR));

        if (oU < 0.16 && oL < 0.16 && oR < 0.16 && oD >= 0.16) {
          // Sharp needle peak (Capirote apex, crown spire, bone horn tip!)
          ch = '^';
        } else if (oD < 0.16 && oL < 0.16 && oR < 0.16 && oU >= 0.16) {
          // Pointed downward tip (tattered cloak point, tail tip)
          ch = 'v';
        } else {
          // Tangent vector perpendicular to inward normal (gx, gy)
          const tx = -gy;
          const ty = gx;
          const ang = Math.atan2(ty, tx); // -PI..PI
          const deg = ((ang * 180) / Math.PI + 360) % 180; // 0..180
          if (deg < 22 || deg >= 158) {
            ch = oU < 0.16 ? '-' : '_';
          } else if (deg < 66) {
            ch = '\\';
          } else if (deg < 114) {
            ch = oL < 0.16 && oR >= 0.16 ? '(' : oR < 0.16 && oL >= 0.16 ? ')' : '|';
            if (tag === TAG_BLADE || tag === TAG_CLOTH) ch = '|';
          } else {
            ch = '/';
          }
        }
        // Subtle moonlight rim boost along outer contours so every character shape pops cleanly!
        r = Math.min(255, Math.round(r * 1.22));
        g = Math.min(255, Math.round(g * 1.22));
        b = Math.min(255, Math.round(b * 1.22));
      } else {
        // Interior shaded surface mapped to semantic material glyph bank!
        const rampStr = TAG_RAMPS[tag] ?? '.:-=+*#%@';
        const glyphIdx = Math.min(rampStr.length - 1, Math.max(0, Math.floor(lum * rampStr.length)));
        ch = rampStr[glyphIdx];

        if (tag === TAG_BLADE && lum > 0.62) {
          ch = (row + col) % 2 === 0 ? '/' : '=';
        }
      }

      const px = col * options.outCellW + options.outCellW * 0.5;
      const py = row * options.outCellH + options.outCellH * 0.54;

      if (tag === TAG_EMBER || tag === TAG_THORN || (tag === TAG_GOLD && lum > 0.72) || (tag === TAG_BLADE && lum > 0.76)) {
        ctx.shadowColor = `rgb(${r},${g},${b})`;
        ctx.shadowBlur = 6;
      } else {
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillText(ch, px, py);
    }
  }

  ctx.shadowBlur = 0;
  return canvas;
}

// ---------- Heroic *Blasphemous* Anatomical Sculptors (Distinct Poses & Negative Space!) ----------

type PenitentPose = 'run0' | 'run1' | 'run2' | 'run3' | 'slash0' | 'slash1' | 'parry' | 'dash';

const penitentAsciiCache = new Map<string, Record<PenitentPose, HTMLCanvasElement>>();
const penitentForgeAsciiCache = new Map<string, HTMLCanvasElement>();
const mountedAsciiCache = new Map<string, HTMLCanvasElement[]>();
const allyAsciiCache = new Map<string, HTMLCanvasElement[]>();
const flagellantAsciiCache: HTMLCanvasElement[] = [];
const thornKnightAsciiCache: HTMLCanvasElement[] = [];
const waxAcolyteAsciiCache: HTMLCanvasElement[] = [];
const npcAsciiCache = new Map<string, HTMLCanvasElement[]>();
const bossAsciiCache = new Map<string, HTMLCanvasElement[]>();

function sculptPenitent(mat: ForgeMaterial, cloakColor: string, pose: PenitentPose): SculptBuffer {
  const b = new SculptBuffer(120, 148);
  const armorRamp = makeBaroqueRamp(mat.colorHex, [34, 28, 44], [255, 250, 240]);
  const cloakRamp = makeBaroqueRamp(cloakColor, [30, 8, 12], [248, 134, 120]);

  const isDash = pose === 'dash';
  const isParry = pose === 'parry';
  const isSlash = pose === 'slash0' || pose === 'slash1';
  const runIdx = pose.startsWith('run') ? parseInt(pose[3], 10) : 0;
  const stride = pose.startsWith('run') ? Math.sin((runIdx / 4) * Math.PI * 2) : isSlash ? 0.85 : isDash ? 1.0 : 0.35;

  const cx = isDash ? 62 : 54;
  const torsoTop = isDash ? 70 : 54;
  const leanX = isDash ? 10 : isSlash ? 6 : 0;

  // 1. Wide Billowing Tattered Penitent Cloak streaming far back (creates dramatic negative space!)
  const cloakWave = Math.cos((runIdx / 4) * Math.PI * 2) * 5;
  b.fillDrapedCloth(
    torsoTop + 2,
    isDash ? 124 : 134,
    (t) => cx - 10 - t * (isDash ? 50 : 38) + cloakWave * t,
    (t) => cx - 2 - t * (isDash ? 20 : 12) + cloakWave * t * 0.4,
    cloakRamp,
    TAG_CLOTH,
    4,
    true,
    0.05
  );

  // 2. Wide Athletic Fencing / Striding Armored Legs with clear gap between thighs & shins!
  const hipY = isDash ? 102 : 94;
  const lKneeX = cx - 9 - stride * 8;
  const lFootX = cx - 13 - stride * 14;
  const rKneeX = cx + 8 + stride * 9;
  const rFootX = cx + 11 + stride * 15;

  // Back leg (thigh + armored shin + pointed steel sabaton)
  b.fillCapsule(cx - 5, hipY, lKneeX, hipY + 19, 5.2, 4.0, armorRamp, TAG_ARMOR, -0.1);
  b.fillCapsule(lKneeX, hipY + 19, lFootX, 138, 4.0, 3.0, armorRamp, TAG_ARMOR, -0.06);
  b.fillEllipse(lFootX + 4, 141, 7.2, 3.2, RAMP_IRON, TAG_ARMOR, -0.04);

  // Front leg
  b.fillCapsule(cx + 5, hipY, rKneeX, hipY + 19, 5.4, 4.2, armorRamp, TAG_ARMOR, 0.12);
  b.fillCapsule(rKneeX, hipY + 19, rFootX, 138, 4.2, 3.2, armorRamp, TAG_ARMOR, 0.16);
  b.fillEllipse(rFootX + 4, 141, 7.6, 3.2, armorRamp, TAG_ARMOR, 0.16);

  // Narrow tattered penitent loin-tabard hanging between separated legs (shows leg silhouette cleanly!)
  b.fillDrapedCloth(hipY - 4, hipY + 26, (t) => cx - 6 + t * 1.5, (t) => cx + 6 - t * 1.5, cloakRamp, TAG_CLOTH, 2, true, 0.1);
  // Tarnished gold reliquary waist belt
  b.fillCapsule(cx - 10, hipY - 4, cx + 10, hipY - 4, 3.2, 3.2, RAMP_GOLD, TAG_GOLD, 0.24);

  // 3. Sculpted Ribbed Gothic Cuirass & Dramatic Spiked Pauldrons
  b.fillDrapedCloth(
    torsoTop,
    hipY - 5,
    (t) => cx + leanX * (1 - t) - 13 + t * 4,
    (t) => cx + leanX * (1 - t) + 13 - t * 4,
    armorRamp,
    TAG_ARMOR,
    2,
    false,
    0.16
  );
  // Ribbed breastplate relief + sacred golden reliquary chest cross!
  b.drawLine(cx + leanX - 6, torsoTop + 10, cx + leanX + 7, torsoTop + 10, armorRamp[5], 0.92, TAG_ARMOR, 1.8);
  b.drawLine(cx + leanX - 5, torsoTop + 18, cx + leanX + 6, torsoTop + 18, armorRamp[4], 0.88, TAG_ARMOR, 1.8);
  b.drawLine(cx + leanX + 1, torsoTop + 6, cx + leanX + 1, torsoTop + 27, RAMP_GOLD[5], 0.96, TAG_GOLD, 2.4);
  b.drawLine(cx + leanX - 6, torsoTop + 13, cx + leanX + 8, torsoTop + 13, RAMP_GOLD[5], 0.96, TAG_GOLD, 2.2);

  // Layered Spiked Gothic Pauldrons jutting wide at shoulders
  const shY = torsoTop + 5;
  b.fillEllipse(cx + leanX - 15, shY, 7.8, 6.2, armorRamp, TAG_ARMOR, 0.08);
  b.fillCone(cx + leanX - 27, shY - 9, cx + leanX - 15, shY + 1, 4.8, armorRamp, TAG_ARMOR, 0.18);
  b.fillEllipse(cx + leanX + 15, shY, 8.2, 6.6, armorRamp, TAG_ARMOR, 0.24);
  b.fillCone(cx + leanX + 27, shY - 10, cx + leanX + 15, shY + 1, 5.0, armorRamp, TAG_ARMOR, 0.28);

  // 4. Sculpted Iron Death-Mask Faceplate + Carved Eye Slits + Towering Slender Capirote!
  const headX = cx + leanX + 1;
  const headY = torsoTop - 10;
  b.fillEllipse(headX, headY, 8.2, 9.2, armorRamp, TAG_ARMOR, 0.14);
  // Carved grim hollow eye sockets in iron death-mask!
  b.carveDark(headX + 3.2, headY - 1.0, 2.4, 1.8);
  b.carveDark(headX - 2.6, headY - 1.0, 2.0, 1.6);
  b.carveDark(headX + 0.5, headY + 4.5, 2.6, 1.4);

  // Iconic Needle-Tall Tapered Iron Capirote (38px tall!)
  b.fillCone(headX + 1, headY - 40, headX, headY - 5, 10.2, armorRamp, TAG_ARMOR, 0.2);
  // Bloody Crimson Barbed Crown of Thorns wrapped diagonally across capirote!
  b.drawLine(headX - 10, headY - 8, headX + 11, headY - 12, RAMP_CRIMSON[5], 0.96, TAG_THORN, 2.8);
  b.drawLine(headX - 7, headY - 19, headX + 8, headY - 22, RAMP_CRIMSON[4], 0.9, TAG_THORN, 2.2);

  // 5. Back Arm & Sword Arm + Iconic Ornate MEA CULPA Greatsword (Changes Dramatically per Pose!)
  b.fillCapsule(cx + leanX - 14, shY + 4, cx + leanX - 22, shY + 26, 4.0, 3.0, armorRamp, TAG_ARMOR, -0.06);

  if (isParry) {
    // Classic Blasphemous Vertical Riposte Parry Stance — Mea Culpa held upright across faceplate!
    const handX = headX + 16;
    const handY = shY + 16;
    b.fillCapsule(cx + leanX + 15, shY + 4, handX, handY, 4.2, 3.2, armorRamp, TAG_ARMOR, 0.22);
    // Horizontal golden-thorn crossguard + vertical gleaming blade
    b.fillCapsule(handX - 11, handY - 5, handX + 11, handY - 5, 2.8, 2.8, RAMP_GOLD, TAG_GOLD, 0.34);
    b.fillCapsule(handX, handY - 7, handX + 2, headY - 38, 3.8, 1.6, RAMP_SILVER, TAG_BLADE, 0.38);
    b.drawLine(handX + 1, handY - 8, handX + 2, headY - 36, [255, 255, 255], 1.0, TAG_BLADE, 2.2);
  } else if (pose === 'slash0') {
    // High Overhead Cleave Swing!
    const handX = headX + 20;
    const handY = headY + 4;
    b.fillCapsule(cx + leanX + 15, shY + 2, handX, handY, 4.2, 3.2, armorRamp, TAG_ARMOR, 0.24);
    b.fillCapsule(handX - 6, handY - 8, handX + 8, handY + 7, 2.8, 2.8, RAMP_GOLD, TAG_GOLD, 0.35);
    b.fillCapsule(handX + 4, handY - 2, handX + 42, handY - 24, 3.8, 1.4, RAMP_SILVER, TAG_BLADE, 0.4);
  } else if (pose === 'slash1') {
    // Wide Horizontal Follow-Through Slash!
    const handX = cx + leanX + 26;
    const handY = shY + 18;
    b.fillCapsule(cx + leanX + 15, shY + 4, handX, handY, 4.2, 3.2, armorRamp, TAG_ARMOR, 0.24);
    b.fillCapsule(handX - 2, handY - 10, handX + 2, handY + 10, 2.8, 2.8, RAMP_GOLD, TAG_GOLD, 0.35);
    b.fillCapsule(handX + 4, handY, Math.min(117, handX + 46), handY + 4, 3.8, 1.5, RAMP_SILVER, TAG_BLADE, 0.42);
  } else {
    // Heroic Ready / Stride / Slide Stance — arm extended out with long gleaming diagonal Mea Culpa!
    const handX = cx + leanX + 23;
    const handY = shY + 20;
    b.fillCapsule(cx + leanX + 15, shY + 4, handX, handY, 4.2, 3.2, armorRamp, TAG_ARMOR, 0.2);
    // Ornate Thorn Crossguard + Gilded Pommel
    b.fillCapsule(handX - 5, handY + 4, handX + 3, handY - 2, 2.2, 2.2, RAMP_GOLD, TAG_GOLD, 0.28);
    b.fillCapsule(handX - 2, handY - 11, handX + 10, handY + 7, 2.8, 2.6, RAMP_CRIMSON, TAG_THORN, 0.28);
    b.fillEllipse(handX + 4, handY - 2, 4.0, 4.0, RAMP_GOLD, TAG_GOLD, 0.36);
    // Long Gleaming Tapered Mea Culpa Blade stretching far out into clean negative space!
    const tipX = Math.min(117, handX + 44);
    const tipY = Math.max(12, handY - 34);
    b.fillCapsule(handX + 6, handY - 4, tipX, tipY, 3.6, 1.4, RAMP_SILVER, TAG_BLADE, 0.34);
    b.drawLine(handX + 8, handY - 6, tipX - 1, tipY, [255, 255, 255], 0.98, TAG_BLADE, 2.0);
  }

  return b;
}

function sculptMountedPenitent(mat: ForgeMaterial, cloakColor: string, frame: number): SculptBuffer {
  const b = new SculptBuffer(160, 152);
  const armorRamp = makeBaroqueRamp(mat.colorHex, [34, 28, 44], [255, 250, 240]);
  const cloakRamp = makeBaroqueRamp(cloakColor, [30, 8, 12], [248, 134, 120]);
  const g = Math.sin((frame / 4) * Math.PI * 2);
  const cx = 74;

  // 1. Long Windblown Pale Ash Horse Tail streaming back
  b.fillDrapedCloth(74, 118, (t) => cx - 48 - t * 24 + g * 5 * t, (t) => cx - 35 - t * 14, RAMP_PALE_HORSE, TAG_HORSE, 3, true, 0.06);

  // 2. Four Clearly Separated Sculpted Galloping Warhorse Legs (articulated knees & fetlocks!)
  const drawHorseLeg = (hx: number, swing: number, bias: number) => {
    const kneeX = hx + swing * 12;
    const kneeY = 114;
    const hoofX = hx + swing * 21;
    const hoofY = 144;
    b.fillCapsule(hx, 94, kneeX, kneeY, 5.2, 3.6, RAMP_PALE_HORSE, TAG_HORSE, bias);
    b.fillCapsule(kneeX, kneeY, hoofX, hoofY, 3.6, 2.6, RAMP_PALE_HORSE, TAG_HORSE, bias + 0.04);
    b.fillEllipse(hoofX + 2, hoofY + 2, 4.2, 2.4, RAMP_IRON, TAG_ARMOR, 0.0);
  };
  drawHorseLeg(cx - 28, -g * 0.9, -0.14);
  drawHorseLeg(cx + 22, g * 0.95, -0.1);
  drawHorseLeg(cx - 18, g * 0.9, 0.14);
  drawHorseLeg(cx + 30, -g * 0.95, 0.18);

  // 3. Muscular Gaunt Pale Gothic Warhorse Barrel, Chest & Haunches
  b.fillEllipse(cx, 84, 38, 17, RAMP_PALE_HORSE, TAG_HORSE, 0.14);
  b.fillEllipse(cx - 24, 84, 18, 16, RAMP_PALE_HORSE, TAG_HORSE, 0.08);
  b.fillEllipse(cx + 24, 82, 17, 16, RAMP_PALE_HORSE, TAG_HORSE, 0.2);

  // Heavy Tattered Crimson Caparison Saddlecloth with Bold Gilded Cross!
  b.fillDrapedCloth(68, 112, (t) => cx - 26 - t * 5, (t) => cx + 22 + t * 4, cloakRamp, TAG_CLOTH, 4, true, 0.1);
  b.drawLine(cx - 2, 76, cx - 2, 102, RAMP_GOLD[5], 0.96, TAG_GOLD, 3.6);
  b.drawLine(cx - 12, 86, cx + 8, 86, RAMP_GOLD[5], 0.96, TAG_GOLD, 3.6);

  // 4. Tall Arched Neck, Windblown Silver Mane, & Sculpted Iron-Chanfron Equine Skull!
  b.fillCapsule(cx + 26, 79, cx + 44, 48, 12.5, 7.0, RAMP_PALE_HORSE, TAG_HORSE, 0.2);
  // Sculpted pale horse muzzle & jaw with distinct chin angle
  b.fillCapsule(cx + 43, 47, cx + 68, 59, 7.5, 3.8, RAMP_PALE_HORSE, TAG_HORSE, 0.24);
  b.fillCone(cx + 48, 35, cx + 45, 46, 3.6, RAMP_PALE_HORSE, TAG_HORSE, 0.22); // Pointed horse ears!
  b.carveDark(cx + 55, 53, 2.2, 1.8);
  b.drawLine(cx + 55, 52, cx + 56, 52, [255, 226, 120], 1.0, TAG_EMBER, 2.6);
  // Crimson leather reins arching cleanly across open gap
  b.drawLine(cx + 62, 60, cx + 10, 56, RAMP_CRIMSON[5], 0.92, TAG_THORN, 2.0);

  // 5. Rider — El Penitente Seated Tall Above Saddle, Cape Whipping Back, Couched Mea Culpa!
  const rx = cx - 4;
  b.fillDrapedCloth(46, 92, (t) => rx - 10 - t * 50 + g * 6 * t, (t) => rx - 2 - t * 22, cloakRamp, TAG_CLOTH, 4, true, 0.08);
  b.fillDrapedCloth(46, 74, (t) => rx - 10 + t, (t) => rx + 11 - t, armorRamp, TAG_ARMOR, 2, false, 0.18);
  b.fillEllipse(rx + 12, 50, 6.8, 5.6, armorRamp, TAG_ARMOR, 0.24);
  b.fillCone(rx + 21, 42, rx + 12, 50, 4.0, armorRamp, TAG_ARMOR, 0.28);
  b.fillEllipse(rx + 1, 38, 6.8, 7.2, armorRamp, TAG_ARMOR, 0.16);
  b.carveDark(rx + 3.5, 37, 2.0, 1.5);
  // Tall Slender Rider Capirote + Thorn Crown
  b.fillCone(rx + 2, 3, rx + 1, 35, 8.6, armorRamp, TAG_ARMOR, 0.22);
  b.drawLine(rx - 8, 32, rx + 10, 29, RAMP_CRIMSON[5], 0.95, TAG_THORN, 2.6);
  // Extended Sword Arm + Long Gleaming Mea Culpa Couched Forward!
  b.fillCapsule(rx + 12, 54, rx + 26, 58, 3.8, 3.0, armorRamp, TAG_ARMOR, 0.22);
  b.drawLine(rx + 24, 51, rx + 29, 64, RAMP_GOLD[5], 0.96, TAG_GOLD, 3.0);
  b.fillCapsule(rx + 28, 57, rx + 76, 36, 3.2, 1.4, RAMP_SILVER, TAG_BLADE, 0.36);

  return b;
}

type AllyPoseKind = 'run' | 'attack' | 'parry';

function sculptAlly(
  role: 'crisanta' | 'viridiana' | 'redento',
  frame: number,
  pose: AllyPoseKind = 'run'
): SculptBuffer {
  const b = new SculptBuffer(124, 148);
  const cx = 54;
  const wave = Math.sin((frame / 4) * Math.PI * 2);
  const isAtk = pose === 'attack';
  const isParry = pose === 'parry';

  if (role === 'crisanta') {
    // CRISANTA DE LA AGONÍA VENDADA — Tall silver paladin helm, gilded gorget, TWO STREAMING CRIMSON BLINDFOLD RIBBONS & radiant longsword!
    b.fillDrapedCloth(36, 72, (t) => cx - 8 - t * 46 + wave * 6 * t, (t) => cx - 3 - t * 34, RAMP_CRIMSON, TAG_THORN, 2, true, 0.24);
    b.fillDrapedCloth(42, 86, (t) => cx - 8 - t * 38 - wave * 5 * t, (t) => cx - 2 - t * 26, RAMP_CRIMSON, TAG_THORN, 2, true, 0.16);

    // Sweeping royal crimson cloak + athletic fencing legs
    b.fillDrapedCloth(54, 138, (t) => cx - 10 - t * 34, (t) => cx + 2 - t * 6, RAMP_CRIMSON, TAG_CLOTH, 4, true, 0.1);
    b.fillCapsule(cx - 5, 94, cx - 13 - (isAtk ? 6 : wave * 6), 140, 4.6, 3.1, RAMP_SILVER, TAG_ARMOR, -0.02);
    b.fillCapsule(cx + 6, 94, cx + 15 + (isAtk ? 8 : wave * 6), 140, 4.8, 3.3, RAMP_SILVER, TAG_ARMOR, 0.2);

    // Ivory-gold surcoat & gleaming narrow silver paladin cuirass + golden cross & spiked pauldrons
    b.fillDrapedCloth(88, 124, (t) => cx - 6.5, (t) => cx + 6.5, RAMP_BONE, TAG_BONE, 2, true, 0.18);
    b.fillDrapedCloth(54, 90, (t) => cx - 12 + t * 3, (t) => cx + 12 - t * 3, RAMP_SILVER, TAG_ARMOR, 2, false, 0.24);
    b.drawLine(cx, 58, cx, 84, RAMP_GOLD[5], 0.96, TAG_GOLD, 2.6);
    b.drawLine(cx - 7, 67, cx + 7, 67, RAMP_GOLD[5], 0.96, TAG_GOLD, 2.4);
    b.fillCapsule(cx - 10, 89, cx + 10, 89, 2.8, 2.8, RAMP_GOLD, TAG_GOLD, 0.3);
    b.fillEllipse(cx - 14, 57, 7.2, 5.8, RAMP_SILVER, TAG_ARMOR, 0.14);
    b.fillCone(cx - 24, 49, cx - 14, 57, 4.2, RAMP_SILVER, TAG_ARMOR, 0.2);
    b.fillEllipse(cx + 14, 57, 7.4, 6.0, RAMP_SILVER, TAG_ARMOR, 0.28);
    b.fillCone(cx + 24, 49, cx + 14, 57, 4.2, RAMP_SILVER, TAG_ARMOR, 0.3);

    // Tall Narrow Silver Capirote + Bold Crimson Blindfold Wrap!
    b.fillEllipse(cx + 1, 45, 7.0, 8.0, RAMP_SILVER, TAG_ARMOR, 0.2);
    b.fillCone(cx + 1, 4, cx + 1, 42, 8.2, RAMP_SILVER, TAG_ARMOR, 0.26);
    b.fillCapsule(cx - 8, 44, cx + 9, 42, 3.6, 3.6, RAMP_CRIMSON, TAG_THORN, 0.34);

    // Dynamic Sword Arm & Espada de la Agonía!
    if (isParry) {
      b.fillCapsule(cx + 14, 60, cx + 22, 72, 4.0, 3.0, RAMP_SILVER, TAG_ARMOR, 0.24);
      b.fillCapsule(cx + 14, 64, cx + 30, 64, 2.8, 2.8, RAMP_CRIMSON, TAG_THORN, 0.36);
      b.fillCapsule(cx + 22, 62, cx + 24, 14, 3.6, 1.5, RAMP_SILVER, TAG_BLADE, 0.42);
    } else if (isAtk) {
      b.fillCapsule(cx + 14, 58, cx + 30, 68, 4.0, 3.2, RAMP_SILVER, TAG_ARMOR, 0.26);
      b.fillCapsule(cx + 26, 60, cx + 32, 76, 3.0, 3.0, RAMP_CRIMSON, TAG_THORN, 0.36);
      b.fillCapsule(cx + 32, 68, 121, 64, 3.8, 1.4, RAMP_SILVER, TAG_BLADE, 0.44);
      b.drawLine(cx + 34, 67, 119, 64, [255, 190, 190], 1.0, TAG_EMBER, 2.0);
    } else {
      b.fillCapsule(cx + 14, 60, cx + 25, 72, 4.0, 3.0, RAMP_SILVER, TAG_ARMOR, 0.24);
      b.fillCapsule(cx + 21, 65, cx + 31, 77, 2.8, 2.8, RAMP_CRIMSON, TAG_THORN, 0.32);
      b.fillCapsule(cx + 27, 69, cx + 62, 28, 3.6, 1.4, RAMP_SILVER, TAG_BLADE, 0.38);
      b.drawLine(cx + 29, 67, cx + 61, 29, [255, 255, 255], 0.98, TAG_BLADE, 2.0);
    }
  } else if (role === 'viridiana') {
    // VIRIDIANA (SANADORA / ORÁCULO) — Radiant Emerald-Gold Monastic Vestments, Veiled Oracle Mask & Blazing Twin-Ringed Healing Censer Staff!
    b.fillDrapedCloth(50, 142, (t) => cx - 12 - t * 20, (t) => cx + 12 + t * 16, RAMP_TEAL_ROBE, TAG_CLOTH, 5, true, 0.18);
    // Luminous golden liturgical stole & chalice emblem down center
    b.fillDrapedCloth(54, 134, () => cx - 4.8, () => cx + 4.8, RAMP_GOLD, TAG_GOLD, 1, false, 0.28);
    b.carveDark(cx, 74, 1.5, 9.0);
    b.carveDark(cx, 71, 5.5, 1.5);
    // Golden embroidered hem & shoulder mantle
    b.fillCapsule(cx - 15, 56, cx + 15, 56, 3.4, 3.4, RAMP_GOLD, TAG_GOLD, 0.3);

    // Deep Sculpted Hooded Oracle Cowl + Shadowed Recess + Serene Pale Veiled Face!
    b.fillEllipse(cx, 40, 14.5, 15.0, RAMP_TEAL_ROBE, TAG_CLOTH, 0.22);
    b.fillCone(cx, 15, cx, 38, 13.2, RAMP_TEAL_ROBE, TAG_CLOTH, 0.2);
    b.carveDark(cx + 1, 42, 8.0, 8.6);
    b.fillEllipse(cx + 2, 43, 4.9, 5.9, RAMP_BONE, TAG_BONE, 0.2);
    b.carveDark(cx + 2, 40.5, 4.9, 1.5);
    b.drawLine(cx - 11, 28, cx + 11, 28, RAMP_GOLD[5], 0.95, TAG_GOLD, 2.2);

    // Healing Staff & Blazing Censer Pose!
    const liftY = isAtk ? -16 : isParry ? -8 : 0;
    const armEndX = isAtk ? cx + 34 : cx + 29;
    b.fillCapsule(cx + 11, 62, armEndX, 66 + liftY * 0.7, 4.6, 3.4, RAMP_TEAL_ROBE, TAG_CLOTH, 0.22);
    // Opposite blessing hand raised when casting heal!
    if (isAtk || isParry) {
      b.fillCapsule(cx - 12, 62, cx - 26, 48, 4.2, 3.0, RAMP_TEAL_ROBE, TAG_CLOTH, 0.18);
      b.fillEllipse(cx - 28, 44, 5.2, 5.2, RAMP_EMBER, TAG_EMBER, 0.5);
    }
    b.fillCapsule(armEndX + 1, 138 + liftY * 0.3, armEndX + 6, 20 + liftY, 2.6, 2.4, RAMP_GOLD, TAG_GOLD, 0.32);
    b.fillCapsule(armEndX + 6, 20 + liftY, armEndX + 19, 27 + liftY, 2.4, 2.2, RAMP_GOLD, TAG_GOLD, 0.34);
    const thurX = armEndX + 19 + wave * 5;
    b.drawLine(armEndX + 19, 27 + liftY, thurX, 50 + liftY, RAMP_GOLD[5], 0.92, TAG_GOLD, 2.0);
    b.fillEllipse(thurX, 56 + liftY, isAtk ? 9.5 : 8.0, isAtk ? 10.5 : 9.0, RAMP_EMBER, TAG_EMBER, 0.5);
  } else {
    // REDENTO (PEREGRINO TANQUE) — Massive Hollow-Spoked Stone Martyr Wheel, Reinforced Bronze Armor & Colossal War-Censer Hammer!
    const wx = cx - 19;
    const wy = 66;
    for (let a = 0; a < 56; a++) {
      const ang = (a / 56) * Math.PI * 2;
      b.fillEllipse(wx + Math.cos(ang) * 24, wy + Math.sin(ang) * 24, 4.5, 4.5, RAMP_STONE, TAG_STONE, 0.22);
    }
    for (let sp = 0; sp < 4; sp++) {
      const ang = (sp * Math.PI) / 4 + 0.2;
      b.fillCapsule(wx - Math.cos(ang) * 22, wy - Math.sin(ang) * 22, wx + Math.cos(ang) * 22, wy + Math.sin(ang) * 22, 2.4, 2.4, RAMP_STONE, TAG_STONE, 0.14);
    }
    b.fillEllipse(wx, wy, 5.6, 5.6, RAMP_GOLD, TAG_GOLD, 0.28);

    // Broad armored legs & heavy layered ochre-iron martyr vestments
    b.fillCapsule(cx - 2, 98, cx - 9 - wave * 4, 140, 5.0, 3.6, RAMP_IRON, TAG_ARMOR, 0.02);
    b.fillCapsule(cx + 10, 98, cx + 16 + wave * 4, 140, 5.2, 3.8, RAMP_IRON, TAG_ARMOR, 0.18);
    b.fillDrapedCloth(56, 128, (t) => cx - 13 - t * 4, (t) => cx + 16 + t * 6, RAMP_OCHRE_RAG, TAG_CLOTH, 4, true, 0.16);
    // Heavy shoulder iron plates & bone wheel-straps
    b.fillEllipse(cx - 12, 60, 7.6, 6.2, RAMP_IRON, TAG_ARMOR, 0.14);
    b.fillEllipse(cx + 15, 60, 8.0, 6.4, RAMP_IRON, TAG_ARMOR, 0.24);
    b.drawLine(cx - 10, 62, cx + 14, 86, RAMP_BONE[5], 0.95, TAG_BONE, 3.2);
    b.drawLine(cx + 14, 62, cx - 10, 86, RAMP_BONE[5], 0.95, TAG_BONE, 3.2);

    // Wide-Brimmed Conical Pilgrim Hat & Shadowed Face
    b.fillEllipse(cx + 5, 52, 6.6, 7.0, RAMP_BONE, TAG_BONE, 0.12);
    b.carveDark(cx + 7, 50, 3.4, 2.2);
    b.fillEllipse(cx + 4, 45, 24, 5.8, RAMP_OCHRE_RAG, TAG_CLOTH, 0.26);
    b.fillCone(cx + 2, 18, cx + 4, 43, 11.2, RAMP_OCHRE_RAG, TAG_CLOTH, 0.26);

    // Giant War-Censer Great-Hammer (swings forward on slam, braces upright on guard!)
    if (isAtk) {
      b.fillCapsule(cx + 14, 66, cx + 34, 74, 4.6, 3.6, RAMP_IRON, TAG_ARMOR, 0.24);
      b.fillCapsule(cx + 24, 72, cx + 64, 84, 2.8, 2.6, RAMP_IRON, TAG_ARMOR, 0.26);
      b.fillEllipse(cx + 64, 86, 9.5, 9.5, RAMP_EMBER, TAG_EMBER, 0.5);
    } else if (isParry) {
      b.fillCapsule(cx + 14, 66, cx + 26, 70, 4.6, 3.6, RAMP_IRON, TAG_ARMOR, 0.24);
      b.fillDrapedCloth(44, 126, () => cx + 24, () => cx + 38, RAMP_STONE, TAG_STONE, 2, false, 0.24);
      b.drawLine(cx + 31, 56, cx + 31, 114, RAMP_GOLD[5], 0.96, TAG_GOLD, 3.0);
    } else {
      b.fillCapsule(cx + 14, 68, cx + 30, 76, 4.4, 3.4, RAMP_OCHRE_RAG, TAG_CLOTH, 0.18);
      b.fillCapsule(cx + 30, 140, cx + 36, 38, 2.8, 2.4, RAMP_IRON, TAG_ARMOR, 0.24);
      b.fillEllipse(cx + 41, 42, 8.2, 8.8, RAMP_EMBER, TAG_EMBER, 0.48);
    }
  }
  return b;
}

function sculptFlagellant(frame: number): SculptBuffer {
  const b = new SculptBuffer(108, 130);
  const cx = 48;
  const stride = Math.sin((frame / 4) * Math.PI * 2);

  // Separated striding bare legs
  b.fillCapsule(cx - 5, 88, cx - 12 - stride * 7, 122, 3.8, 2.6, RAMP_BONE, TAG_BONE, -0.06);
  b.fillCapsule(cx + 6, 88, cx + 13 + stride * 7, 122, 3.8, 2.6, RAMP_BONE, TAG_BONE, 0.08);
  // Ragged bloodstained penitent robe
  b.fillDrapedCloth(56, 112, (t) => cx - 11 - t * 6, (t) => cx + 11 + t * 6, RAMP_CRIMSON, TAG_CLOTH, 4, true, 0.08);

  // Massive Weathered Wooden Penance Cross-Yoke jutting dramatically far left & right!
  b.fillCapsule(cx - 32, 58, cx + 28, 56, 4.4, 4.4, RAMP_OCHRE_RAG, TAG_STONE, 0.18);
  b.drawLine(cx - 24, 52, cx - 22, 64, RAMP_BONE[5], 0.9, TAG_BONE, 2.2);
  b.drawLine(cx + 18, 51, cx + 20, 63, RAMP_BONE[5], 0.9, TAG_BONE, 2.2);

  // Tall Pointed Leaning Ash-Cloth Hood with Glowing Ember Eye Slits
  b.fillCone(cx + 8, 14, cx + 2, 58, 11.5, RAMP_BONE, TAG_BONE, 0.2);
  b.carveDark(cx + 5, 44, 5.0, 3.0);
  b.drawLine(cx + 4, 44, cx + 7, 44, [255, 88, 62], 1.0, TAG_EMBER, 2.2);

  // Extended Arm Swinging a Chained Burning Iron Scourge Flail!
  b.fillCapsule(cx + 12, 62, cx + 28, 68, 3.4, 2.6, RAMP_BONE, TAG_BONE, 0.1);
  b.fillCapsule(cx + 28, 68, cx + 44, 48, 2.0, 1.6, RAMP_IRON, TAG_ARMOR, 0.2);
  b.fillEllipse(cx + 48, 44, 7.2, 7.2, RAMP_EMBER, TAG_EMBER, 0.45);
  return b;
}

function sculptThornKnight(frame: number): SculptBuffer {
  const b = new SculptBuffer(124, 146);
  const cx = 56;
  const stride = Math.sin((frame / 4) * Math.PI * 2);

  // Heavy armored legs stepping forward
  b.fillCapsule(cx - 8, 92, cx - 14 - stride * 7, 138, 5.4, 3.8, RAMP_IRON, TAG_ARMOR, -0.06);
  b.fillCapsule(cx + 8, 92, cx + 14 + stride * 7, 138, 5.6, 4.0, RAMP_IRON, TAG_ARMOR, 0.12);
  b.fillDrapedCloth(56, 122, (t) => cx - 16 - t * 14, (t) => cx + 10, RAMP_CRIMSON, TAG_CLOTH, 4, true, 0.04);

  // Broad gothic iron torso & towering horned iron helm
  b.fillDrapedCloth(52, 92, (t) => cx - 15 + t * 2, (t) => cx + 15 - t * 2, RAMP_IRON, TAG_ARMOR, 2, false, 0.16);
  b.fillEllipse(cx, 40, 8.6, 9.6, RAMP_IRON, TAG_ARMOR, 0.16);
  b.carveDark(cx + 3, 39, 3.4, 2.0);
  // Twin curved thorn horns on helm
  b.fillCone(cx - 18, 14, cx - 7, 36, 4.2, RAMP_BONE, TAG_BONE, 0.24);
  b.fillCone(cx + 18, 14, cx + 7, 36, 4.2, RAMP_BONE, TAG_BONE, 0.28);

  // Tall Spiked Cathedral Tower Shield held on left flank (iconic silhouette!)
  b.fillDrapedCloth(46, 118, () => cx - 34, () => cx - 15, RAMP_STONE, TAG_STONE, 2, false, 0.18);
  b.drawLine(cx - 24, 56, cx - 24, 108, RAMP_CRIMSON[5], 0.94, TAG_THORN, 3.0);
  b.drawLine(cx - 32, 74, cx - 17, 74, RAMP_CRIMSON[5], 0.94, TAG_THORN, 3.0);

  // Towering Gothic Iron Halberd held out right!
  b.fillCapsule(cx + 14, 62, cx + 30, 72, 4.0, 3.2, RAMP_IRON, TAG_ARMOR, 0.2);
  b.fillCapsule(cx + 30, 136, cx + 38, 16, 2.4, 2.2, RAMP_IRON, TAG_ARMOR, 0.22);
  b.fillPoly(
    [
      [cx + 38, 18],
      [cx + 58, 28],
      [cx + 52, 48],
      [cx + 37, 42],
    ],
    RAMP_SILVER,
    TAG_BLADE,
    0.34
  );
  return b;
}

function sculptWaxAcolyte(frame: number): SculptBuffer {
  const b = new SculptBuffer(108, 134);
  const cx = 50;
  const hover = Math.sin((frame / 4) * Math.PI * 2) * 4;

  // Floating tattered golden-wax monastic robes tapering into ash wisps below
  b.fillDrapedCloth(46 + hover, 116 + hover, (t) => cx - 13 - t * 6, (t) => cx + 13 + t * 4, RAMP_GOLD, TAG_CLOTH, 4, true, 0.08);
  b.fillDrapedCloth(50 + hover, 108 + hover, () => cx - 4, () => cx + 4, RAMP_CRIMSON, TAG_THORN, 1, false, 0.18);
  // Tall peaked candle-wax mitre hood + carved dark hollow face
  b.fillCone(cx, 12 + hover, cx, 46 + hover, 11, RAMP_BONE, TAG_BONE, 0.22);
  b.carveDark(cx + 2, 40 + hover, 5.2, 5.2);
  b.drawLine(cx + 2, 39 + hover, cx + 4, 39 + hover, [255, 220, 110], 1.0, TAG_EMBER, 2.4);

  // Extended arm holding blazing 3-branch golden candelabrum!
  b.fillCapsule(cx + 12, 62 + hover, cx + 32, 60 + hover, 3.4, 2.8, RAMP_GOLD, TAG_GOLD, 0.22);
  b.fillCapsule(cx + 32, 74 + hover, cx + 34, 42 + hover, 2.2, 2.0, RAMP_GOLD, TAG_GOLD, 0.28);
  b.fillCapsule(cx + 22, 46 + hover, cx + 46, 46 + hover, 2.0, 2.0, RAMP_GOLD, TAG_GOLD, 0.28);
  for (const fx of [cx + 22, cx + 34, cx + 46]) {
    b.fillEllipse(fx, 38 + hover, 4.4, 5.8, RAMP_EMBER, TAG_EMBER, 0.46);
  }
  return b;
}

function sculptNpc(role: 'deogracias' | 'tirso', frame: number): SculptBuffer {
  const b = new SculptBuffer(112, 138);
  const cx = 54;
  const sway = Math.sin((frame / 4) * Math.PI * 2) * 3;

  if (role === 'deogracias') {
    // DEOGRACIAS — Shrouded hooded witness draped in heavy ash-bone mantle, carrying knotted rope & golden lantern!
    b.fillDrapedCloth(46, 130, (t) => cx - 14 - t * 14, (t) => cx + 14 + t * 10, RAMP_BONE, TAG_CLOTH, 5, true, 0.12);
    b.fillDrapedCloth(50, 122, () => cx - 5, () => cx + 5, RAMP_OCHRE_RAG, TAG_CLOTH, 2, false, 0.06);
    // Deep weeping witness hood & shadowed recessed visage
    b.fillCone(cx - 2, 14, cx, 48, 14, RAMP_BONE, TAG_BONE, 0.2);
    b.carveDark(cx + 2, 40, 6.8, 7.6);
    // Knotted penitent cord draped across shoulders
    b.drawLine(cx - 12, 54, cx + 12, 72, RAMP_CRIMSON[4], 0.9, TAG_THORN, 2.4);
    // Outstretched hand holding glowing witness lantern
    b.fillCapsule(cx + 12, 64, cx + 32, 62, 4.0, 3.0, RAMP_BONE, TAG_CLOTH, 0.18);
    b.fillCapsule(cx + 32, 130, cx + 36, 36, 2.2, 2.0, RAMP_OCHRE_RAG, TAG_STONE, 0.18);
    b.drawLine(cx + 36, 38, cx + 44 + sway, 52, RAMP_GOLD[4], 0.9, TAG_GOLD, 1.8);
    b.fillEllipse(cx + 44 + sway, 58, 7.0, 8.2, RAMP_EMBER, TAG_EMBER, 0.45);
  } else {
    // TIRSO — Hooded apothecary healer in deep emerald-crimson robes holding a glowing crimson healing chalice!
    b.fillDrapedCloth(48, 130, (t) => cx - 14 - t * 12, (t) => cx + 14 + t * 10, RAMP_TEAL_ROBE, TAG_CLOTH, 5, true, 0.14);
    b.fillDrapedCloth(50, 120, () => cx - 6, () => cx + 6, RAMP_CRIMSON, TAG_CLOTH, 2, true, 0.18);
    // Rounded apothecary cowl & bearded aged face
    b.fillEllipse(cx, 38, 13, 13.5, RAMP_TEAL_ROBE, TAG_CLOTH, 0.18);
    b.carveDark(cx + 2, 39, 6.4, 6.4);
    b.fillEllipse(cx + 2, 42, 4.6, 5.2, RAMP_BONE, TAG_BONE, 0.16);
    // Outstretched hands cradling a blazing crimson-gold bile chalice!
    b.fillCapsule(cx + 11, 64, cx + 30, 66, 4.0, 3.0, RAMP_TEAL_ROBE, TAG_CLOTH, 0.18);
    b.fillCapsule(cx + 34, 72, cx + 34, 58, 4.2, 5.6, RAMP_GOLD, TAG_GOLD, 0.3);
    b.fillEllipse(cx + 34, 52 + sway * 0.4, 6.8, 7.6, RAMP_EMBER, TAG_EMBER, 0.46);
  }
  return b;
}

function sculptCharredLadyBoss(phase: number, frame: number): SculptBuffer {
  // NUESTRA SEÑORA DE LA FAZ DENEGRIDA — Colossal Split Golden/Charred Weeping Mask + Two Floating Golden Hands!
  const b = new SculptBuffer(276, 212);
  const cx = 138;
  const hover = Math.sin((frame / 6) * Math.PI * 2) * 8;
  const handBob = Math.cos((frame / 6) * Math.PI * 2) * 10;

  // 1. Wide Ornate Convent Wimple & Flowing Crimson-Black Veil framing the giant visage
  b.fillDrapedCloth(
    54 + hover,
    186 + hover,
    (t) => cx - 44 - t * 22,
    (t) => cx + 44 + t * 22,
    RAMP_CRIMSON,
    TAG_CRIMSON_WING,
    5,
    true,
    -0.02
  );

  // 2. Monumental Split Visage — Left Half Radiant Sculpted Gold, Right Half Charred Burning Bone!
  const faceY = 104 + hover;
  // Left radiant golden cheek & brow
  for (let y = Math.floor(faceY - 46); y <= Math.ceil(faceY + 46); y++) {
    for (let x = Math.floor(cx - 36); x <= cx; x++) {
      const dx = (x - cx) / 36;
      const dy = (y - faceY) / 46;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 1.0) {
        b.shadePx(x, y, dx, dy, Math.sqrt(Math.max(0.04, 1 - d2)), RAMP_GOLD, TAG_GOLD, 0.24);
      }
    }
  }
  // Right charred volcanic-bone cheek & glowing cracks!
  for (let y = Math.floor(faceY - 46); y <= Math.ceil(faceY + 46); y++) {
    for (let x = cx + 1; x <= Math.ceil(cx + 36); x++) {
      const dx = (x - cx) / 36;
      const dy = (y - faceY) / 46;
      const d2 = dx * dx + dy * dy;
      if (d2 <= 1.0) {
        const crack = Math.sin(x * 0.4 + y * 0.35) > 0.65;
        b.shadePx(
          x,
          y,
          dx,
          dy,
          Math.sqrt(Math.max(0.04, 1 - d2)),
          crack ? RAMP_EMBER : RAMP_CRIMSON,
          crack ? TAG_EMBER : TAG_CRIMSON_WING,
          crack ? 0.42 : -0.05
        );
      }
    }
  }

  // Carved solemn weeping eye sockets, straight nose bridge, grieving mouth & blazing molten tears!
  b.carveDark(cx - 14, faceY - 8, 8.0, 4.4);
  b.carveDark(cx + 14, faceY - 8, 8.5, 4.8);
  b.drawLine(cx - 14, faceY - 8, cx - 14, faceY - 8, [255, 245, 180], 1.0, TAG_EMBER, 3.2);
  b.drawLine(cx + 14, faceY - 8, cx + 14, faceY - 8, [255, 92, 52], 1.0, TAG_EMBER, 3.6);
  // Weeping molten golden & crimson tear streams!
  b.drawLine(cx - 14, faceY - 2, cx - 16, faceY + 34, RAMP_GOLD[5], 0.96, TAG_EMBER, 2.8);
  b.drawLine(cx + 14, faceY - 2, cx + 16, faceY + 36, RAMP_CRIMSON[5], 0.96, TAG_THORN, 3.0);
  b.carveDark(cx, faceY + 22, 10.5, 3.4);

  // Towering Cathedral Sunburst Tiara / Crown of Candles atop her veiled head!
  for (let i = -4; i <= 4; i++) {
    const h = 18 + (4 - Math.abs(i)) * 7;
    b.fillCone(cx + i * 8, faceY - 46 - h, cx + i * 7.5, faceY - 42, 4.0, phase >= 2 ? RAMP_EMBER : RAMP_GOLD, TAG_GOLD, 0.32);
  }
  b.fillCapsule(cx - 34, faceY - 44, cx + 34, faceY - 44, 4.2, 4.2, RAMP_GOLD, TAG_GOLD, 0.28);

  // 3. TWO FLOATING WEEPING GOLDEN HANDS flanking her left & right in open negative space!
  for (const side of [-1, 1]) {
    const hx = cx + side * 98;
    const hy = 114 + (side < 0 ? handBob : -handBob);
    // Palm & slender golden praying fingers + glowing stigmata orb in center!
    b.fillEllipse(hx, hy + 10, 15, 19, RAMP_GOLD, TAG_GOLD, 0.24);
    for (let f = -2; f <= 2; f++) {
      const fLen = 28 - Math.abs(f) * 4;
      b.fillCapsule(hx + f * 6, hy - 4, hx + f * 7.2, hy - 4 - fLen, 3.0, 2.0, RAMP_GOLD, TAG_GOLD, 0.28);
    }
    // Glowing stigmata wound in palm!
    b.fillEllipse(hx, hy + 10, 6.2, 7.2, RAMP_EMBER, TAG_EMBER, 0.48);
  }

  return b;
}

function sculptTenPiedadBoss(phase: number, frame: number): SculptBuffer {
  // TEN PIEDAD DE LAS ESPINAS — Monumental Horned Bone-Ram Penitent Colossus wrapped in Crimson Thorns!
  const b = new SculptBuffer(268, 224);
  const cx = 134;
  const breath = Math.sin((frame / 6) * Math.PI * 2);
  const slamY = breath * 10;

  // 1. Massive Trunk-Like Root Legs planted wide in the coliseum
  b.fillCapsule(cx - 26, 146, cx - 38, 212, 16, 12, RAMP_OCHRE_RAG, TAG_STONE, -0.04);
  b.fillCapsule(cx + 26, 146, cx + 38, 212, 16, 12, RAMP_OCHRE_RAG, TAG_STONE, 0.1);
  // Tattered emerald-moss loincloth hanging between massive legs
  b.fillDrapedCloth(142, 196, (t) => cx - 18 + t * 4, (t) => cx + 18 - t * 4, RAMP_TEAL_ROBE, TAG_CLOTH, 4, true, 0.08);

  // 2. Towering Ancient-Timber & Cracked-Stone Torso choked in Bloody Crimson Thorn Vines!
  b.fillEllipse(cx, 108, 44, 48, RAMP_OCHRE_RAG, TAG_STONE, 0.06);
  // Exposed weathered stone ribs & glowing crimson heart-wound in chest!
  b.carveDark(cx, 108, 18, 20);
  b.fillEllipse(cx, 108, 10, 12, phase >= 2 ? RAMP_EMBER : RAMP_CRIMSON, TAG_EMBER, 0.42);
  // Tangled Crimson Thorn Vines crisscrossing the massive torso
  b.drawLine(cx - 38, 86, cx + 36, 128, RAMP_CRIMSON[5], 0.94, TAG_THORN, 3.6);
  b.drawLine(cx + 38, 86, cx - 36, 128, RAMP_CRIMSON[5], 0.94, TAG_THORN, 3.6);

  // 3. Colossal Heavy Root-Arms & Spiked Slamming Fists flanking left & right!
  for (const side of [-1, 1]) {
    const shX = cx + side * 46;
    const shY = 82;
    const elbX = cx + side * 78;
    const elbY = 112 + slamY * 0.5;
    const fistX = cx + side * 88;
    const fistY = 162 + slamY;

    b.fillCapsule(shX, shY, elbX, elbY, 15, 13, RAMP_OCHRE_RAG, TAG_STONE, side > 0 ? 0.16 : -0.02);
    b.fillCapsule(elbX, elbY, fistX, fistY, 13, 16, RAMP_STONE, TAG_STONE, side > 0 ? 0.2 : 0.04);
    // Crimson thorn spikes jutting off colossal knuckles!
    b.fillCone(fistX + side * 20, fistY + 8, fistX + side * 8, fistY + 4, 5.2, RAMP_CRIMSON, TAG_THORN, 0.28);
    b.fillCone(fistX + side * 14, fistY + 24, fistX + side * 4, fistY + 12, 4.6, RAMP_BONE, TAG_BONE, 0.25);
  }

  // 4. Sculpted Horned Bone Ram-Skull Head + Towering Curling Ram Horns + Trailing Moss Beard!
  const hy = 52;
  // Sweeping Curling Ivory Ram Horns arcing wide out past his shoulders!
  for (const side of [-1, 1]) {
    b.fillCapsule(cx + side * 16, hy - 14, cx + side * 50, hy - 34, 8.5, 6.5, RAMP_BONE, TAG_BONE, 0.22);
    b.fillCapsule(cx + side * 50, hy - 34, cx + side * 66, hy - 6, 6.5, 4.5, RAMP_BONE, TAG_BONE, 0.24);
    b.fillCapsule(cx + side * 66, hy - 6, cx + side * 52, hy + 14, 4.5, 2.2, RAMP_BONE, TAG_BONE, 0.16);
  }

  // Long Trailing Emerald-Moss Beard hanging down from bone jaw
  b.fillDrapedCloth(hy + 12, hy + 46, (t) => cx - 15 + t * 5, (t) => cx + 15 - t * 5, RAMP_TEAL_ROBE, TAG_CLOTH, 4, true, 0.12);

  // Sculpted Ivory Ram-Martyr Skull
  b.fillEllipse(cx, hy - 4, 21, 20, RAMP_BONE, TAG_BONE, 0.22);
  b.fillCone(cx, hy + 24, cx, hy - 4, 15, RAMP_BONE, TAG_BONE, 0.18);
  b.carveDark(cx - 9, hy - 4, 5.5, 3.8);
  b.carveDark(cx + 9, hy - 4, 5.5, 3.8);
  b.drawLine(cx - 9, hy - 4, cx - 9, hy - 4, phase >= 2 ? [255, 86, 56] : [255, 224, 112], 1.0, TAG_EMBER, 3.2);
  b.drawLine(cx + 9, hy - 4, cx + 9, hy - 4, phase >= 2 ? [255, 86, 56] : [255, 224, 112], 1.0, TAG_EMBER, 3.2);
  b.carveDark(cx, hy + 10, 4.2, 5.4);

  return b;
}

function sculptEscribarBoss(phase: number, frame: number): SculptBuffer {
  // SECRET 4TH BOSS: ESCRIBAR, EL HIJO DEL MILAGRO — Burning Pontiff surrounded by 4 Orbiting Flaming Swords!
  const b = new SculptBuffer(280, 224);
  const cx = 140;
  const hover = Math.sin((frame / 6) * Math.PI * 2) * 8;
  const swordBob = Math.cos((frame / 6) * Math.PI * 2) * 12;

  // 1. Towering Flaring Crimson & Gold Pontifical Robes floating above glowing embers
  b.fillDrapedCloth(
    74 + hover,
    206 + hover,
    (t) => cx - 34 - t * 28,
    (t) => cx + 34 + t * 28,
    RAMP_CRIMSON,
    TAG_CRIMSON_WING,
    6,
    true,
    0.06
  );
  // Wide Gilded Liturgical Chasuble & Inverted Sacred Cross down front
  b.fillDrapedCloth(78 + hover, 194 + hover, (t) => cx - 18 + t * 4, (t) => cx + 18 - t * 4, RAMP_GOLD, TAG_GOLD, 2, true, 0.24);
  b.drawLine(cx, 92 + hover, cx, 166 + hover, RAMP_EMBER[5], 1.0, TAG_EMBER, 4.0);
  b.drawLine(cx - 16, 118 + hover, cx + 16, 118 + hover, RAMP_EMBER[5], 1.0, TAG_EMBER, 3.8);

  // Broad Ornate Golden Mantlet / Cathedral Shoulders
  b.fillEllipse(cx - 38, 86 + hover, 16, 12, RAMP_GOLD, TAG_GOLD, 0.22);
  b.fillEllipse(cx + 38, 86 + hover, 16, 12, RAMP_GOLD, TAG_GOLD, 0.28);

  // 2. Sculpted Silver Pontiff Mask + Towering Twin-Peaked Burning Papal Mitre!
  const hy = 58 + hover;
  b.fillEllipse(cx, hy + 4, 15, 17, RAMP_SILVER, TAG_ARMOR, 0.22);
  b.carveDark(cx - 6, hy + 2, 4.2, 2.8);
  b.carveDark(cx + 6, hy + 2, 4.2, 2.8);
  b.drawLine(cx - 6, hy + 2, cx - 6, hy + 2, [255, 240, 150], 1.0, TAG_EMBER, 3.0);
  b.drawLine(cx + 6, hy + 2, cx + 6, hy + 2, [255, 240, 150], 1.0, TAG_EMBER, 3.0);

  // Towering Gilded Pontifical Mitre crowned in Eternal Fire!
  b.fillCone(cx, hy - 48, cx, hy - 10, 18, phase >= 2 ? RAMP_EMBER : RAMP_GOLD, TAG_GOLD, 0.3);
  b.fillCapsule(cx - 18, hy - 12, cx + 18, hy - 12, 3.6, 3.6, RAMP_GOLD, TAG_GOLD, 0.3);
  b.fillEllipse(cx, hy - 48, 8, 12, RAMP_EMBER, TAG_EMBER, 0.48);

  // 3. FOUR FLOATING FLAMING SACRED SWORDS hovering symmetrically left & right in open negative space!
  const swordOffsets: [number, number, number][] = [
    [-92, 68 + swordBob, -0.25],
    [-116, 124 - swordBob, -0.1],
    [92, 68 - swordBob, 0.25],
    [116, 124 + swordBob, 0.1],
  ];
  for (const [ox, sy, tilt] of swordOffsets) {
    const sx = cx + ox;
    // Blazing sword hilt & crossguard
    b.fillCapsule(sx - 12, sy - 16, sx + 12, sy - 16, 2.8, 2.8, RAMP_GOLD, TAG_GOLD, 0.34);
    b.fillEllipse(sx, sy - 24, 4.2, 4.2, RAMP_EMBER, TAG_EMBER, 0.48);
    // Long flaming descending blade pointing downward!
    b.fillCapsule(sx, sy - 14, sx + tilt * 30, sy + 52, 4.2, 1.4, RAMP_SILVER, TAG_BLADE, 0.4);
    b.drawLine(sx, sy - 12, sx + tilt * 28, sy + 46, RAMP_EMBER[5], 1.0, TAG_EMBER, 2.0);
  }

  return b;
}

function sculptSeraphBoss(phase: number, frame: number): SculptBuffer {
  const b = new SculptBuffer(280, 212);
  const cx = 140;
  const flap = Math.sin((frame / 6) * Math.PI * 2);
  const wingLift = flap * 20;
  const wingRamp = phase === 3 ? makeBaroqueRamp(0xd4362c, [42, 10, 12], [255, 196, 138]) : RAMP_CRIMSON;
  const crownRamp = phase === 3 ? RAMP_EMBER : RAMP_GOLD;

  // 1. Sinuous Scaled Serpentine Tail with Flaming Censer Tip
  const tailX = cx + flap * 18;
  b.fillCapsule(cx, 134, cx + flap * 10, 168, 12, 8.0, wingRamp, TAG_CRIMSON_WING, 0.04);
  b.fillCapsule(cx + flap * 10, 168, tailX, 194, 8.0, 4.2, wingRamp, TAG_CRIMSON_WING, 0.1);
  b.fillEllipse(tailX, 200, 9.0, 9.5, RAMP_EMBER, TAG_EMBER, 0.44);

  // 2. Monumental Symmetrical Serrated Crimson & Ivory Dragon-Seraph Wings!
  for (const side of [-1, 1]) {
    const shX = cx + side * 22;
    const shY = 88;
    const wrX = cx + side * 104;
    const wrY = 52 - wingLift;
    const tipX = cx + side * 134;
    const tipY = 92 - wingLift * 0.5;

    b.fillPoly(
      [
        [shX, shY],
        [wrX, wrY],
        [tipX, tipY],
        [cx + side * 108, 138 - wingLift * 0.3],
        [cx + side * 82, 118 - wingLift * 0.2],
        [cx + side * 60, 144 - wingLift * 0.1],
        [cx + side * 36, 120],
        [cx + side * 20, 134],
      ],
      wingRamp,
      TAG_CRIMSON_WING,
      0.08,
      0.18
    );

    // Sculpted Ivory Wing Fingers & Leading Arm
    for (const [fx, fy] of [
      [cx + side * 108, 134 - wingLift * 0.3],
      [cx + side * 60, 140 - wingLift * 0.1],
      [cx + side * 36, 120],
    ]) {
      b.fillCapsule(wrX, wrY + 2, fx, fy, 3.0, 1.5, RAMP_BONE, TAG_BONE, 0.08);
    }
    b.fillCapsule(shX, shY, wrX, wrY, 6.8, 4.2, RAMP_BONE, TAG_BONE, 0.24);
    b.fillCapsule(wrX, wrY, tipX, tipY, 4.2, 2.4, RAMP_BONE, TAG_BONE, 0.22);

    // 7 Towering Separated Ivory Cathedral Bone Spires along crest
    for (let s = 0; s < 7; s++) {
      const t = (s + 0.5) / 7;
      const bx = shX + (wrX - shX) * t;
      const by = shY + (wrY - shY) * t;
      const spireH = 22 + Math.sin(t * Math.PI) * 36;
      b.fillCone(bx + side * 5, by - spireH, bx, by + 3, 4.6, RAMP_BONE, TAG_BONE, 0.3);
    }
  }

  // 3. Carved Open Cathedral Ribcage Torso enclosing Blazing Reliquary Heart!
  b.fillEllipse(cx, 104, 30, 40, wingRamp, TAG_CRIMSON_WING, -0.08);
  b.carveDark(cx, 104, 20, 28, [22, 8, 12]); // Deep thoracic cavity contrast!
  b.fillEllipse(cx, 102, 13, 18, RAMP_EMBER, TAG_EMBER, 0.44 + Math.abs(flap) * 0.12);
  for (let r = 0; r < 5; r++) {
    const ry = 80 + r * 11;
    const rw = 30 - Math.abs(r - 2) * 4;
    for (const side of [-1, 1]) {
      b.fillCapsule(cx + side * rw, ry - 4, cx + side * 9, ry + 3, 3.2, 2.4, RAMP_BONE, TAG_BONE, 0.26);
    }
  }

  // Heavy chains & hanging gilded incense censer
  const censerX = cx - flap * 7;
  b.drawLine(cx - 6, 136, censerX - 3, 158, RAMP_IRON[5], 0.85, TAG_ARMOR, 2.0);
  b.drawLine(cx + 6, 136, censerX + 3, 158, RAMP_IRON[5], 0.85, TAG_ARMOR, 2.0);
  b.fillEllipse(censerX, 164, 10.0, 10.8, RAMP_EMBER, TAG_EMBER, 0.44);

  // 4. Horned Weeping Ivory Dragon-Martyr Skull + Carved Eye Sockets + Golden Martyr Crown!
  const hy = 58;
  for (const side of [-1, 1]) {
    b.fillCapsule(cx + side * 13, hy - 11, cx + side * 32, hy - 28, 5.6, 3.6, RAMP_BONE, TAG_BONE, 0.22);
    b.fillCapsule(cx + side * 32, hy - 28, cx + side * 25, hy - 52, 3.6, 1.5, RAMP_BONE, TAG_BONE, 0.3);
  }
  b.fillEllipse(cx, hy - 2, 18, 19, RAMP_BONE, TAG_BONE, 0.22);
  b.fillCone(cx, hy + 27, cx, hy - 4, 15, RAMP_BONE, TAG_BONE, 0.2);

  // Carved dark hollow nasal cavity & eye sockets!
  b.carveDark(cx, hy + 11, 3.5, 5.0);
  const eyeCol: RGB = phase >= 2 ? [255, 82, 58] : [255, 236, 140];
  for (const side of [-1, 1]) {
    b.carveDark(cx + side * 8, hy - 1, 5.2, 3.6);
    b.drawLine(cx + side * 8, hy - 1, cx + side * 8, hy - 1, eyeCol, 1.0, TAG_EMBER, 3.0);
    // Crimson weeping blood tears running down ivory skull
    b.drawLine(cx + side * 8, hy + 4, cx + side * 9, hy + 20, RAMP_CRIMSON[5], 0.94, TAG_THORN, 2.6);
  }

  // Jagged Baroque Tarnished Gold Martyr Crown of Thorns
  for (let c = -3; c <= 3; c++) {
    const ch = 15 + (3 - Math.abs(c)) * 7;
    b.fillCone(cx + c * 5.4, hy - 14 - ch, cx + c * 5.4, hy - 13, 3.6, crownRamp, TAG_GOLD, 0.32);
  }
  b.fillCapsule(cx - 18, hy - 14, cx + 18, hy - 14, 3.4, 3.4, crownRamp, TAG_GOLD, 0.28);

  return b;
}

// ---------- High-Resolution Pure-ASCII Sprite Caches ----------

function getPenitentPoseSprites(mat: ForgeMaterial, cloakColor: string): Record<PenitentPose, HTMLCanvasElement> {
  const key = `${mat.id}_${cloakColor}`;
  let set = penitentAsciiCache.get(key);
  if (!set) {
    const poses: PenitentPose[] = ['run0', 'run1', 'run2', 'run3', 'slash0', 'slash1', 'parry', 'dash'];
    const built = {} as Record<PenitentPose, HTMLCanvasElement>;
    for (const pose of poses) {
      built[pose] = rasterizeToPureAscii(sculptPenitent(mat, cloakColor, pose), {
        armorRampStr: mat.ramp,
        sampleStepX: 2.75,
        sampleStepY: 4.05,
        outCellW: 4.9,
        outCellH: 7.3,
        fontPx: 8.6,
      });
    }
    penitentAsciiCache.set(key, built);
    set = built;
  }
  return set;
}

export function getPenitentForgeAsciiShowcase(mat: ForgeMaterial, cloakColor: string): HTMLCanvasElement {
  const key = `forge_${mat.id}_${cloakColor}`;
  let spr = penitentForgeAsciiCache.get(key);
  if (!spr) {
    spr = rasterizeToPureAscii(sculptPenitent(mat, cloakColor, 'run0'), {
      armorRampStr: mat.ramp,
      sampleStepX: 2.7,
      sampleStepY: 4.0,
      outCellW: 7,
      outCellH: 10.5,
      fontPx: 11,
    });
    penitentForgeAsciiCache.set(key, spr);
  }
  return spr;
}

function getMountedAsciiFrames(mat: ForgeMaterial, cloakColor: string): HTMLCanvasElement[] {
  const key = `${mat.id}_${cloakColor}`;
  let frames = mountedAsciiCache.get(key);
  if (!frames) {
    frames = [0, 1, 2, 3].map((f) =>
      rasterizeToPureAscii(sculptMountedPenitent(mat, cloakColor, f), {
        armorRampStr: mat.ramp,
        sampleStepX: 3.6,
        sampleStepY: 5.2,
        outCellW: 5,
        outCellH: 7.5,
        fontPx: 8.5,
      })
    );
    mountedAsciiCache.set(key, frames);
  }
  return frames;
}

function getAllyAsciiFrames(
  role: 'crisanta' | 'viridiana' | 'redento',
  pose: AllyPoseKind = 'run'
): HTMLCanvasElement[] {
  const key = `${role}_${pose}`;
  let frames = allyAsciiCache.get(key);
  if (!frames) {
    const ramp = role === 'crisanta' ? ' .:;+*%%@@' : role === 'viridiana' ? ' .:-*@@@@W' : ' .:--==II#';
    const indices = pose === 'run' ? [0, 1, 2, 3] : [0];
    frames = indices.map((f) =>
      rasterizeToPureAscii(sculptAlly(role, f, pose), {
        armorRampStr: ramp,
        sampleStepX: 2.75,
        sampleStepY: 4.05,
        outCellW: 4.9,
        outCellH: 7.3,
        fontPx: 8.6,
      })
    );
    allyAsciiCache.set(key, frames);
  }
  return frames;
}

function getEnemyAsciiFrames(kind: 'flagellant' | 'thorn_knight' | 'wax_acolyte'): HTMLCanvasElement[] {
  if (kind === 'flagellant') {
    if (flagellantAsciiCache.length === 0) {
      for (let f = 0; f < 4; f++) {
        flagellantAsciiCache.push(
          rasterizeToPureAscii(sculptFlagellant(f), {
            armorRampStr: ' .:--==II#',
            sampleStepX: 3.4,
            sampleStepY: 5.0,
            outCellW: 5,
            outCellH: 7.5,
            fontPx: 8.5,
          })
        );
      }
    }
    return flagellantAsciiCache;
  }
  if (kind === 'thorn_knight') {
    if (thornKnightAsciiCache.length === 0) {
      for (let f = 0; f < 4; f++) {
        thornKnightAsciiCache.push(
          rasterizeToPureAscii(sculptThornKnight(f), {
            armorRampStr: ' .,:;=##H@',
            sampleStepX: 3.5,
            sampleStepY: 5.1,
            outCellW: 5,
            outCellH: 7.5,
            fontPx: 8.5,
          })
        );
      }
    }
    return thornKnightAsciiCache;
  }
  if (waxAcolyteAsciiCache.length === 0) {
    for (let f = 0; f < 4; f++) {
      waxAcolyteAsciiCache.push(
        rasterizeToPureAscii(sculptWaxAcolyte(f), {
          armorRampStr: ' .:-*@@@@W',
          sampleStepX: 3.4,
          sampleStepY: 5.0,
          outCellW: 5,
          outCellH: 7.5,
          fontPx: 8.5,
        })
      );
    }
  }
  return waxAcolyteAsciiCache;
}

function getNpcAsciiFrames(role: 'deogracias' | 'tirso'): HTMLCanvasElement[] {
  let frames = npcAsciiCache.get(role);
  if (!frames) {
    frames = [0, 1, 2, 3].map((f) =>
      rasterizeToPureAscii(sculptNpc(role, f), {
        armorRampStr: ' .:--==II#',
        sampleStepX: 3.4,
        sampleStepY: 5.0,
        outCellW: 5,
        outCellH: 7.5,
        fontPx: 8.5,
      })
    );
    npcAsciiCache.set(role, frames);
  }
  return frames;
}

function getBossAsciiFrames(
  bossId: 'seraph' | 'charred_lady' | 'ten_piedad' | 'escribar',
  phase: number
): HTMLCanvasElement[] {
  const key = `${bossId}_p${phase}`;
  let frames = bossAsciiCache.get(key);
  if (!frames) {
    frames = [0, 1, 2, 3, 4, 5].map((f) => {
      const buf =
        bossId === 'charred_lady'
          ? sculptCharredLadyBoss(phase, f)
          : bossId === 'ten_piedad'
            ? sculptTenPiedadBoss(phase, f)
            : bossId === 'escribar'
              ? sculptEscribarBoss(phase, f)
              : sculptSeraphBoss(phase, f);
      return rasterizeToPureAscii(buf, {
        armorRampStr:
          bossId === 'charred_lady' || bossId === 'escribar'
            ? ' .:*+†§#@W'
            : bossId === 'ten_piedad'
              ? ' .,:;=##H@'
              : ' .:=^V#@W8',
        sampleStepX: 3.9,
        sampleStepY: 5.8,
        outCellW: 5.5,
        outCellH: 8.2,
        fontPx: 9.2,
      });
    });
    bossAsciiCache.set(key, frames);
  }
  return frames;
}

// ---------- Pure-ASCII Shadow, Halo, Parry Shield & Blitting ----------

function drawAsciiShadow(ctx: CanvasRenderingContext2D, x: number, y: number, cols: number): void {
  ctx.save();
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillText('.'.repeat(Math.max(4, cols)), x, y);
  ctx.fillText(':'.repeat(Math.max(2, cols - 2)), x, y + 4);
  ctx.restore();
}

export function drawSacredAsciiHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  time: number,
  glyphCount = 14,
  glowMult = 1
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14 * glowMult;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(9, Math.round(radius * 0.56))}px "JetBrains Mono", monospace`;

  const chars = ['*', '+', '†', ':', '§', '#', '*'];
  for (let i = 0; i < glyphCount; i++) {
    const a = (i / glyphCount) * Math.PI * 2 + time * 0.65;
    const rr = radius * (0.94 + Math.sin(time * 8 + i * 1.7) * 0.08);
    ctx.fillStyle = i % 3 === 0 ? '#fff5d1' : color;
    ctx.fillText(chars[i % chars.length], Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.globalAlpha = 0.55;
  ctx.font = `700 ${Math.max(8, Math.round(radius * 0.4))}px "JetBrains Mono", monospace`;
  const outerN = Math.max(6, Math.floor(glyphCount * 0.7));
  for (let i = 0; i < outerN; i++) {
    const a = (i / outerN) * Math.PI * 2 - time * 0.4;
    const rr = radius * 1.24;
    ctx.fillStyle = color;
    ctx.fillText(i % 2 === 0 ? '.' : "'", Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.restore();
}

function blitAsciiCanvas(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  scale: number,
  facingLeft: boolean,
  anchorY = 0.94,
  tilt = 0
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(x, y);
  if (tilt !== 0) ctx.rotate(tilt);
  if (facingLeft) ctx.scale(-1, 1);
  const dw = sprite.width * scale;
  const dh = sprite.height * scale;
  ctx.drawImage(sprite, -dw * 0.5, -dh * anchorY, dw, dh);
  ctx.restore();
}

function drawActiveHeroGroundRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  role: HeroRoleId,
  time: number
): void {
  const color =
    role === 'viridiana'
      ? '#7ef2c2'
      : role === 'crisanta'
        ? '#ff6b78'
        : role === 'redento'
          ? '#ffb85c'
          : '#f5d06e';
  const glyphs =
    role === 'viridiana'
      ? ['+', '§', '*', '+']
      : role === 'crisanta'
        ? ['/', '†', '\\', '*']
        : role === 'redento'
          ? ['O', '†', '#', '*']
          : ['†', '·', '*', '·'];
  ctx.save();
  ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 11;
  ctx.globalAlpha = 0.92;
  for (let i = 0; i < 16; i++) {
    const a = time * 1.45 + (i / 16) * Math.PI * 2;
    ctx.fillText(glyphs[i % glyphs.length], x + Math.cos(a) * 32 * scale, y + 1 + Math.sin(a) * 12 * scale);
  }
  ctx.restore();
}

export function drawPenitentSprite(ctx: CanvasRenderingContext2D, p: CharacterArtParams): void {
  const s = p.scale * 0.49;
  const frameIdx = p.moving ? Math.floor(p.time * 9) % 4 : 0;
  const bob = p.moving ? Math.abs(Math.sin(p.time * 10)) * 2.5 * p.scale : Math.sin(p.time * 2.5) * 0.9 * p.scale;

  drawActiveHeroGroundRing(ctx, p.x, p.y + 2 * p.scale, p.scale, p.activeRole, p.time);

  if (p.mounted && p.activeRole === 'penitent') {
    const frames = getMountedAsciiFrames(p.material, p.cloakColor);
    drawAsciiShadow(ctx, p.x, p.y + 3 * p.scale, 16);
    drawSacredAsciiHalo(
      ctx,
      p.x + (p.facingLeft ? 4 : -4) * p.scale,
      p.y - 96 * p.scale - bob,
      14 * p.scale,
      p.haloColor,
      p.time,
      14,
      1.15
    );
    blitAsciiCanvas(ctx, frames[frameIdx], p.x, p.y - bob, p.scale * 0.59, p.facingLeft, 0.95);
    return;
  }

  drawAsciiShadow(ctx, p.x, p.y + 3 * p.scale, 10);

  // Choose sprite & sacred halo for whichever of the 4 heroes the player is actively controlling!
  let spriteCanvas: HTMLCanvasElement;
  let activeHaloColor = p.riposteReady ? '#fff3b0' : p.haloColor;
  let haloY = p.y - (p.dashing ? 74 : 86) * p.scale - bob;

  if (p.activeRole === 'penitent') {
    const poseSet = getPenitentPoseSprites(p.material, p.cloakColor);
    let activePose: PenitentPose = (`run${frameIdx}` as PenitentPose);
    if (p.dashing) activePose = 'dash';
    else if (p.parryActive) activePose = 'parry';
    else if (p.swingProgress > 0) activePose = p.comboStep % 2 === 0 ? 'slash0' : 'slash1';
    spriteCanvas = poseSet[activePose];
  } else {
    const allyPose: AllyPoseKind = p.parryActive ? 'parry' : p.swingProgress > 0 ? 'attack' : 'run';
    const frames = getAllyAsciiFrames(p.activeRole, allyPose);
    spriteCanvas = frames[allyPose === 'run' ? frameIdx : 0];
    if (p.activeRole === 'viridiana') {
      activeHaloColor = p.riposteReady ? '#fff8d4' : '#7ef2c2';
      haloY = p.y - 80 * p.scale - bob;
    } else if (p.activeRole === 'crisanta') {
      activeHaloColor = p.riposteReady ? '#fff2cc' : '#ff6b78';
      haloY = p.y - 86 * p.scale - bob;
    } else {
      activeHaloColor = p.riposteReady ? '#fff2cc' : '#ffb85c';
      haloY = p.y - 78 * p.scale - bob;
    }
  }

  drawSacredAsciiHalo(
    ctx,
    p.x + (p.dashing ? (p.facingLeft ? -4 : 4) * p.scale : 0),
    haloY,
    13.5 * p.scale,
    activeHaloColor,
    p.time,
    14,
    p.riposteReady ? 1.6 : 1.15
  );

  ctx.save();
  if (p.dashing) ctx.globalAlpha = 0.82;

  if (p.bloodPactActive || p.chargeRatio > 0.08) {
    const auraColor = p.activeRole === 'viridiana' ? '#7ef2c2' : p.chargeRatio >= 0.95 ? '#fff3b8' : '#ff4242';
    const count = 9;
    const rad = 28 * p.scale;
    ctx.save();
    ctx.font = `700 ${Math.max(10, Math.round(12 * p.scale))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = auraColor;
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 14;
    const glyphs = p.activeRole === 'viridiana' ? ['+', '§', '*', '†'] : ['†', '~', '*', ':'];
    for (let i = 0; i < count; i++) {
      const a = p.time * 3.4 + (i / count) * Math.PI * 2;
      ctx.fillText(glyphs[i % glyphs.length], p.x + Math.cos(a) * rad, p.y - 44 * p.scale + Math.sin(a) * rad * 0.65);
    }
    ctx.restore();
  }

  const tilt =
    p.activeRole !== 'penitent' && p.swingProgress > 0
      ? (p.facingLeft ? -1 : 1) * Math.sin(p.swingProgress * Math.PI) * 0.14
      : 0;
  blitAsciiCanvas(ctx, spriteCanvas, p.x, p.y - bob, s, p.facingLeft, 0.94, tilt);

  // Pure-ASCII Parry / Oracle Shield / Stone Guard Arc!
  if (p.parryActive) {
    const dir = p.facingLeft ? -1 : 1;
    ctx.font = `700 ${Math.max(11, Math.round(13 * p.scale))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shColor = p.activeRole === 'viridiana' ? '#9cf8d2' : p.activeRole === 'redento' ? '#ffd078' : '#fff4c8';
    ctx.fillStyle = shColor;
    ctx.shadowColor = shColor;
    ctx.shadowBlur = 14;
    const shieldGlyphs = p.activeRole === 'viridiana' ? ['(', '§', '+', '§', ')'] : ['(', '|', '†', '|', ')'];
    for (let i = 0; i < shieldGlyphs.length; i++) {
      const ang = -0.9 + (i / (shieldGlyphs.length - 1)) * 1.8;
      const sx = p.x + dir * (18 + Math.cos(ang) * 18) * p.scale;
      const sy = p.y - 46 * p.scale + Math.sin(ang) * 26 * p.scale;
      ctx.fillText(shieldGlyphs[i], sx, sy);
    }
  }
  ctx.restore();
}

export function drawAllySprite(ctx: CanvasRenderingContext2D, a: AllyArtParams): void {
  const s = a.scale * 0.47;
  const frameIdx = Math.floor(a.time * (a.moving ? 7 : 3)) % 4;
  const bob = a.moving ? Math.abs(Math.sin(a.time * 9)) * 2.2 * a.scale : Math.sin(a.time * 2.4) * 0.8 * a.scale;

  drawAsciiShadow(ctx, a.x, a.y + 3 * a.scale, 9);

  if (a.role === 'penitent' && a.material) {
    const poseSet = getPenitentPoseSprites(a.material, a.cloakColor ?? '#8c1d24');
    const pose: PenitentPose = a.swingProgress > 0 ? 'slash1' : (`run${frameIdx}` as PenitentPose);
    drawSacredAsciiHalo(ctx, a.x, a.y - 84 * a.scale - bob, 11.5 * a.scale, a.haloColor ?? '#ff9d3b', a.time, 12, 1.0);
    blitAsciiCanvas(ctx, poseSet[pose], a.x, a.y - bob, s, a.facingLeft, 0.94);
    return;
  }

  const roleKey = a.role === 'penitent' ? 'crisanta' : a.role;
  const allyPose: AllyPoseKind = a.swingProgress > 0 || a.channeling ? 'attack' : 'run';
  const frames = getAllyAsciiFrames(roleKey, allyPose);
  if (roleKey === 'viridiana') {
    drawSacredAsciiHalo(ctx, a.x, a.y - 78 * a.scale - bob, 11.5 * a.scale, '#7ef2c2', a.time, 12, a.channeling ? 1.5 : 0.95);
  } else if (roleKey === 'crisanta') {
    drawSacredAsciiHalo(ctx, a.x, a.y - 82 * a.scale - bob, 10.5 * a.scale, '#ff8e99', a.time, 10, 0.9);
  } else {
    drawSacredAsciiHalo(ctx, a.x, a.y - 74 * a.scale - bob, 10.0 * a.scale, '#f2b85c', a.time, 10, 0.8);
  }

  const tilt = a.swingProgress > 0 ? (a.facingLeft ? -1 : 1) * Math.sin(a.swingProgress * Math.PI) * 0.14 : 0;
  blitAsciiCanvas(ctx, frames[allyPose === 'run' ? frameIdx : 0], a.x, a.y - bob, s, a.facingLeft, 0.94, tilt);
}

export function drawFlagellantSprite(ctx: CanvasRenderingContext2D, f: FlagellantArtParams): void {
  const s = f.scale * (f.kind === 'thorn_knight' ? 0.56 : 0.52);
  const frames = getEnemyAsciiFrames(f.kind);
  const frameIdx = Math.floor(f.time * 7) % 4;
  const bob = f.kind === 'wax_acolyte' ? Math.sin(f.time * 4) * 4 * f.scale : Math.abs(Math.sin(f.time * 7)) * 2 * f.scale;

  drawAsciiShadow(ctx, f.x, f.y + 2 * f.scale, f.kind === 'thorn_knight' ? 9 : 7);

  ctx.save();
  if (f.flash > 0.25) ctx.filter = 'brightness(2.2)';
  const tilt = f.swingProgress > 0 ? (f.facingLeft ? -1 : 1) * Math.sin(f.swingProgress * Math.PI) * 0.18 : 0;
  blitAsciiCanvas(ctx, frames[frameIdx], f.x, f.y - bob, s, f.facingLeft, 0.94, tilt);
  ctx.restore();
}

export function drawNpcSprite(ctx: CanvasRenderingContext2D, n: NpcArtParams): void {
  const s = n.scale * 0.55;
  const frames = getNpcAsciiFrames(n.role);
  const frameIdx = Math.floor(n.time * 3) % 4;
  const bob = Math.sin(n.time * 2.1) * 1.0 * n.scale;

  drawAsciiShadow(ctx, n.x, n.y + 3 * n.scale, 8);
  drawSacredAsciiHalo(
    ctx,
    n.x,
    n.y - 78 * n.scale - bob,
    11 * n.scale,
    n.role === 'deogracias' ? '#e8c468' : '#e05c5c',
    n.time * 0.6,
    10,
    0.85
  );
  blitAsciiCanvas(ctx, frames[frameIdx], n.x, n.y - bob, s, false, 0.94);
}

export function drawSeraphBossSprite(ctx: CanvasRenderingContext2D, b: BossArtParams): void {
  const s = b.scale * (b.bossId === 'ten_piedad' ? 0.74 : 0.72);
  const staggered = b.state === 'staggered';
  const frames = getBossAsciiFrames(b.bossId, b.phase);
  const animRate = b.state === 'lunge' ? 11 : staggered ? 2.5 : 6.2;
  const frameIdx = Math.floor(b.time * animRate) % frames.length;
  const hover =
    b.bossId === 'ten_piedad'
      ? staggered
        ? 10 * b.scale
        : Math.abs(Math.sin(b.time * 2.2)) * 4 * b.scale
      : staggered
        ? 14 * b.scale
        : Math.sin(b.time * 2.8) * 7 * b.scale;

  drawAsciiShadow(ctx, b.x, b.y + 18 * b.scale, 30);

  const haloColor =
    b.bossId === 'escribar'
      ? '#fff2b0'
      : b.bossId === 'charred_lady'
        ? '#ffd25c'
        : b.bossId === 'ten_piedad'
          ? '#e0483e'
          : b.phase === 3
            ? '#ffe078'
            : b.phase === 2
              ? '#ff573d'
              : '#e69b3c';
  drawSacredAsciiHalo(
    ctx,
    b.x,
    b.y - (b.bossId === 'charred_lady' ? 110 : 122) * b.scale + hover,
    (b.phase === 3 ? 44 : 36) * b.scale,
    haloColor,
    b.time * (b.phase === 3 ? 1.7 : 0.7),
    20,
    b.phase === 3 ? 1.7 : 1.15
  );

  ctx.save();
  if (b.flash > 0.22) ctx.filter = 'brightness(2.1) contrast(1.15)';
  blitAsciiCanvas(ctx, frames[frameIdx], b.x, b.y + 14 * b.scale + hover, s, false, 0.88);
  ctx.restore();
}
