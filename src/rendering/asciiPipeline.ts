import * as THREE from 'three';
import { ATLAS_COLS, ATLAS_ROWS, buildAsciiGlyphAtlas } from './glyphAtlas';

const ASCII_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const ASCII_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D tScene;
  uniform sampler2D tMatId;
  uniform sampler2D tAtlas;
  uniform vec2 uResolution;
  uniform vec2 uCellSize;
  uniform float uTime;
  uniform float uCrt;
  uniform float uBloomStrength;
  uniform float uBgTint;
  uniform float uBrightness;
  uniform float uAtlasCols;
  uniform float uAtlasRows;

  varying vec2 vUv;

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 fragPx = vUv * uResolution;
    vec2 gridDims = floor(uResolution / uCellSize);
    vec2 cellCoord = floor(fragPx / uCellSize);
    vec2 cellUv = fract(fragPx / uCellSize);

    vec2 sampleUv = (cellCoord + 0.5) / gridDims;
    sampleUv = clamp(sampleUv, vec2(0.001), vec2(0.999));

    vec3 col = texture2D(tScene, sampleUv).rgb;
    vec4 matData = texture2D(tMatId, sampleUv);

    float bank = floor(matData.r * 255.0 + 0.5);
    float emissive = matData.g;
    float edgeTag = matData.b;

    vec2 texel = 1.0 / gridDims;

    // Subtle edge detection for crisp 3D silhouette readability (spines, armor, capirote)
    vec3 colL = texture2D(tScene, clamp(sampleUv - vec2(texel.x, 0.0), 0.001, 0.999)).rgb;
    vec3 colR = texture2D(tScene, clamp(sampleUv + vec2(texel.x, 0.0), 0.001, 0.999)).rgb;
    vec3 colU = texture2D(tScene, clamp(sampleUv + vec2(0.0, texel.y), 0.001, 0.999)).rgb;
    vec3 colD = texture2D(tScene, clamp(sampleUv - vec2(0.0, texel.y), 0.001, 0.999)).rgb;

    float lumC = luma(col);
    float edge = abs(lumC - luma(colL)) + abs(lumC - luma(colR)) + abs(lumC - luma(colU)) + abs(lumC - luma(colD));

    // Signature Dark-Gothic Blasphemous ASCII Stylization:
    // Crisp, vivid glowing ASCII glyphs on deep obsidian-black backing (zero hazy gray wash!)
    float shapedLum = pow(clamp(lumC * 1.38 * uBrightness + edge * 0.36 + emissive * 0.28, 0.0, 1.0), 0.78);

    // Organic animation per material bank with clean visibility on dark obsidian
    if (abs(bank - 1.0) < 0.5) {
      // Grass blades: crisp swaying emerald moss strokes on dark earth
      float wind = sin(uTime * 2.5 + cellCoord.x * 0.18 + cellCoord.y * 0.12) * 0.14;
      float grain = (hash21(cellCoord) - 0.5) * 0.24;
      shapedLum = clamp(max(0.28, shapedLum * 1.12) + wind + grain, 0.20, 0.90);
    } else if (abs(bank - 6.0) < 0.5) {
      // Gothic Cypress canopies: vibrant emerald foliage strokes
      float wind = sin(uTime * 2.1 + cellCoord.x * 0.14 + cellCoord.y * 0.17) * 0.13;
      float grain = (hash21(cellCoord) - 0.5) * 0.22;
      shapedLum = clamp(max(0.36, shapedLum * 1.24) + wind + grain, 0.28, 0.96);
    } else if (abs(bank - 2.0) < 0.5) {
      // Gothic cathedral masonry, roads, arches & pillars: sharp stone glyphs without glare
      float masonry = (hash21(floor(cellCoord * vec2(0.5, 1.0))) - 0.5) * 0.18;
      shapedLum = clamp(max(0.34, shapedLum * 1.12) + masonry + edge * 0.34, 0.26, 0.88);
    } else if (abs(bank - 5.0) < 0.5) {
      // Water ripples (0, Q, ~, o)
      float rip = sin(uTime * 3.8 + cellCoord.x * 0.35 - cellCoord.y * 0.28) * 0.18;
      float drop = step(0.955, hash21(cellCoord + floor(uTime * 5.0))) * 0.42;
      shapedLum = clamp(max(0.34, shapedLum * 1.15) + rip + drop, 0.24, 0.96);
    } else if (abs(bank - 4.0) < 0.5) {
      float flick = sin(uTime * 9.0 + cellCoord.x * 0.9 + cellCoord.y * 0.7) * 0.12;
      shapedLum = clamp(shapedLum + flick, 0.34, 1.0);
    }

    float glyphIdx = floor(shapedLum * (uAtlasCols - 0.001));
    if (lumC < 0.008 && emissive < 0.04) {
      glyphIdx = 0.0;
    }

    float clampedBank = clamp(bank, 0.0, uAtlasRows - 1.0);

    float u = (glyphIdx + cellUv.x) / uAtlasCols;
    float v = (clampedBank + (1.0 - cellUv.y)) / uAtlasRows;
    float glyphAlpha = texture2D(tAtlas, vec2(u, v)).r;

    // Vivid luminous glyph color with filmic shoulder (zero flat white clipping!)
    float satBoost = 1.28 + emissive * 0.30;
    vec3 gray = vec3(lumC);
    float gain = (abs(bank - 1.0) < 0.5) ? 1.22 : (abs(bank - 6.0) < 0.5) ? 1.42 : (abs(bank - 2.0) < 0.5) ? 1.18 : 1.36;
    vec3 rawCol = max(vec3(0.0), mix(gray, col, satBoost) * (gain * uBrightness + edge * 0.36 + emissive * 0.62));
    vec3 softCol = rawCol / (vec3(1.0) + rawCol * (0.52 - emissive * 0.40));
    vec3 vividCol = clamp(softCol * 1.36, 0.0, emissive > 0.35 ? 1.42 : 0.94);

    // DEEP OBSIDIAN-BLACK BACKING between ASCII strokes — harmonizes 100% with pure-ASCII characters!
    vec3 abyss = vec3(0.009, 0.009, 0.013);
    vec3 underFill = abyss + (col / (vec3(1.0) + col * 1.2)) * (uBgTint * 0.52 + emissive * 0.22);

    vec3 outCol = mix(underFill, vividCol, glyphAlpha);

    // Selective radial emissive bloom ONLY for torches, halos, spells & shrines
    vec3 bloom = vec3(0.0);
    float bRad = 2.3;
    vec2 offs[8];
    offs[0] = vec2(bRad, 0.0);
    offs[1] = vec2(-bRad, 0.0);
    offs[2] = vec2(0.0, bRad);
    offs[3] = vec2(0.0, -bRad);
    offs[4] = vec2(bRad * 0.7, bRad * 0.7);
    offs[5] = vec2(-bRad * 0.7, bRad * 0.7);
    offs[6] = vec2(bRad * 0.7, -bRad * 0.7);
    offs[7] = vec2(-bRad * 0.7, -bRad * 0.7);

    for (int i = 0; i < 8; i++) {
      vec2 bUv = clamp(sampleUv + offs[i] * texel, 0.001, 0.999);
      vec3 bCol = texture2D(tScene, bUv).rgb;
      float bEm = texture2D(tMatId, bUv).g;
      float weight = max(0.0, bEm - 0.30) * 1.25;
      bloom += bCol * weight;
    }
    bloom *= (uBloomStrength / 8.0);
    outCol += bloom;

    if (uCrt > 0.5) {
      float scan = 0.95 + 0.05 * sin(fragPx.y * 3.14159 * 0.95);
      outCol *= scan;
    }

    vec2 centered = vUv - 0.5;
    float vig = 1.0 - dot(centered, centered) * 0.36;
    outCol *= clamp(vig, 0.70, 1.0);

    outCol += vec3(edge * edgeTag * 0.12);

    gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
  }
`;

export function tagAsciiMesh(
  obj: THREE.Object3D,
  bankIndex: number,
  emissiveBoost = 0,
  rimHighlight = 0
): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData.asciiBank = bankIndex;
      child.userData.asciiEmissive = emissiveBoost;
      child.userData.asciiRim = rimHighlight;
    }
  });
}

export class AsciiRenderPipeline {
  public readonly renderer: THREE.WebGLRenderer;
  public cellW = 7;
  public cellH = 11;
  public crtEnabled = false;
  public brightness = 1.12;

  private readonly atlasTexture: THREE.CanvasTexture;
  private sceneRT: THREE.WebGLRenderTarget;
  private matIdRT: THREE.WebGLRenderTarget;
  private readonly postScene: THREE.Scene;
  private readonly postCamera: THREE.OrthographicCamera;
  private readonly postMaterial: THREE.ShaderMaterial;
  private readonly idMaterialCache = new Map<string, THREE.ShaderMaterial>();
  private readonly savedMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  private width = 1;
  private height = 1;

  constructor(
    canvas: HTMLCanvasElement,
    options?: {
      cellW?: number;
      cellH?: number;
      bloomStrength?: number;
      bgTint?: number;
      sharedAtlas?: THREE.CanvasTexture;
    }
  ) {
    this.cellW = options?.cellW ?? 7;
    this.cellH = options?.cellH ?? 11;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;

    this.atlasTexture = options?.sharedAtlas ?? buildAsciiGlyphAtlas();

    this.sceneRT = new THREE.WebGLRenderTarget(320, 180, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
    });

    this.matIdRT = new THREE.WebGLRenderTarget(160, 90, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.postMaterial = new THREE.ShaderMaterial({
      vertexShader: ASCII_VERTEX_SHADER,
      fragmentShader: ASCII_FRAGMENT_SHADER,
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tMatId: { value: this.matIdRT.texture },
        tAtlas: { value: this.atlasTexture },
        uResolution: { value: new THREE.Vector2(1280, 720) },
        uCellSize: { value: new THREE.Vector2(this.cellW, this.cellH) },
        uTime: { value: 0 },
        uCrt: { value: 0.0 },
        uBloomStrength: { value: options?.bloomStrength ?? 0.72 },
        uBgTint: { value: options?.bgTint ?? 0.20 },
        uBrightness: { value: 1.12 },
        uAtlasCols: { value: ATLAS_COLS },
        uAtlasRows: { value: ATLAS_ROWS },
      },
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postScene.add(quad);
  }

  public getAtlasTexture(): THREE.CanvasTexture {
    return this.atlasTexture;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);

    const bufW = Math.max(1, Math.floor(this.width * dpr));
    const bufH = Math.max(1, Math.floor(this.height * dpr));

    const scaledCellW = Math.max(6, Math.round(this.cellW * dpr));
    const scaledCellH = Math.max(9, Math.round(this.cellH * dpr));

    const gridCols = Math.max(24, Math.floor(bufW / scaledCellW));
    const gridRows = Math.max(16, Math.floor(bufH / scaledCellH));

    // Scene rendered at 2x grid for clean anti-aliased silhouettes; matID at exact 1x cell grid
    this.sceneRT.setSize(gridCols * 2, gridRows * 2);
    this.matIdRT.setSize(gridCols, gridRows);

    this.postMaterial.uniforms.uResolution.value.set(bufW, bufH);
    this.postMaterial.uniforms.uCellSize.value.set(scaledCellW, scaledCellH);
  }

  private getIdMaterial(bank: number, emissive: number, rim: number): THREE.ShaderMaterial {
    const bInt = Math.max(0, Math.min(255, Math.round(bank)));
    const eInt = Math.max(0, Math.min(255, Math.round(emissive * 255)));
    const rInt = Math.max(0, Math.min(255, Math.round(rim * 255)));
    const key = `${bInt}_${eInt}_${rInt}`;
    let mat = this.idMaterialCache.get(key);
    if (!mat) {
      mat = new THREE.ShaderMaterial({
        uniforms: {
          uIdColor: { value: new THREE.Vector3(bInt / 255, eInt / 255, rInt / 255) },
        },
        vertexShader: /* glsl */ `
          void main() {
            vec4 mvPosition = vec4(position, 1.0);
            #ifdef USE_INSTANCING
              mvPosition = instanceMatrix * mvPosition;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uIdColor;
          void main() {
            gl_FragColor = vec4(uIdColor, 1.0);
          }
        `,
        side: THREE.DoubleSide,
      });
      this.idMaterialCache.set(key, mat);
    }
    return mat;
  }

  public render(scene: THREE.Scene, camera: THREE.Camera, elapsedTime: number): void {
    // Pass 1: Lit 3D color & shadow scene
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.clear();
    this.renderer.render(scene, camera);

    // Pass 2: Material Glyph Bank & Emissive Mask
    this.savedMaterials.clear();
    const prevBg = scene.background;
    const prevFog = scene.fog;
    scene.background = new THREE.Color(0x000000);
    scene.fog = null;

    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj.visible) {
        const mesh = obj as THREE.Mesh;
        this.savedMaterials.set(mesh, mesh.material);
        const bank = typeof mesh.userData.asciiBank === 'number' ? mesh.userData.asciiBank : 0;
        const em = typeof mesh.userData.asciiEmissive === 'number' ? mesh.userData.asciiEmissive : 0;
        const rim = typeof mesh.userData.asciiRim === 'number' ? mesh.userData.asciiRim : 0;
        mesh.material = this.getIdMaterial(bank, em, rim);
      }
    });

    this.renderer.setRenderTarget(this.matIdRT);
    this.renderer.clear();
    this.renderer.render(scene, camera);

    // Restore materials & atmosphere
    for (const [mesh, mat] of this.savedMaterials) {
      mesh.material = mat;
    }
    scene.background = prevBg;
    scene.fog = prevFog;

    // Pass 3: GPU Full-Screen ASCII Shader Composite
    this.postMaterial.uniforms.uTime.value = elapsedTime;
    this.postMaterial.uniforms.uCrt.value = this.crtEnabled ? 1.0 : 0.0;
    this.postMaterial.uniforms.uBrightness.value = this.brightness;

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }

  public dispose(): void {
    this.sceneRT.dispose();
    this.matIdRT.dispose();
    this.postMaterial.dispose();
    for (const m of this.idMaterialCache.values()) {
      m.dispose();
    }
    this.renderer.dispose();
  }
}
