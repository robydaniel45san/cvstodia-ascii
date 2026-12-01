import * as THREE from 'three';
import { FORGE_MATERIALS, WORLD_BANK } from '../data/materialsAndRunes';

export const ATLAS_COLS = 10;
export const ATLAS_ROWS = 20;

const CELL_PX_W = 24;
const CELL_PX_H = 36;

export function buildAsciiGlyphAtlas(): THREE.CanvasTexture {
  const ramps: string[] = new Array(ATLAS_ROWS).fill(' .:-=+*#%@');

  ramps[WORLD_BANK.DEFAULT] = ' .:-=+*#%@';
  ramps[WORLD_BANK.GRASS] = " ,;'|/\\iI|";
  ramps[WORLD_BANK.STONE] = ' .:-=+#HM@';
  ramps[WORLD_BANK.BOSS_FLESH] = ' .:=^V#@W8';
  ramps[WORLD_BANK.EMISSIVE] = ' .*+x†§#@*';
  ramps[WORLD_BANK.WATER] = ' .~-=o0Q()';
  ramps[WORLD_BANK.CYPRESS] = " ,;'\\|/{}#";

  for (const mat of FORGE_MATERIALS) {
    if (mat.bankIndex >= 0 && mat.bankIndex < ATLAS_ROWS) {
      ramps[mat.bankIndex] = mat.ramp.padEnd(ATLAS_COLS, '@').slice(0, ATLAS_COLS);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * CELL_PX_W;
  canvas.height = ATLAS_ROWS * CELL_PX_H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 26px "JetBrains Mono", Consolas, "Courier New", monospace';

  for (let row = 0; row < ATLAS_ROWS; row++) {
    const ramp = ramps[row];
    for (let col = 0; col < ATLAS_COLS; col++) {
      const ch = ramp[col] ?? ' ';
      if (ch === ' ') continue;
      const cx = col * CELL_PX_W + CELL_PX_W * 0.5;
      const cy = row * CELL_PX_H + CELL_PX_H * 0.54;
      ctx.fillText(ch, cx, cy);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}
