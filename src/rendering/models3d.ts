import * as THREE from 'three';
import { WORLD_BANK } from '../data/materialsAndRunes';
import { ALTAR_LOCATIONS, DIABLO_CHESTS, DIABLO_SHRINES, LORE_RELICS } from '../data/worldLore';
import { ForgeMaterial } from '../types';
import { tagAsciiMesh } from './asciiPipeline';

export interface PenitentRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  weaponPivot: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  cloak: THREE.Mesh;
  haloGroup: THREE.Group;
  haloRing: THREE.Mesh;
  parryShield: THREE.Mesh;
  armorMeshes: THREE.Mesh[];
  armorMat: THREE.MeshStandardMaterial;
  cloakMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  horseGroup: THREE.Group;
  horseLegs: THREE.Mesh[];
  applyBuild: (mat: ForgeMaterial, haloColor: string, cloakColor: string) => void;
}

export interface BossRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tailSegments: THREE.Group[];
  aureoleGroup: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  boneMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  setFlash: (amount: number) => void;
}

export interface FlagellantRig {
  root: THREE.Group;
  body: THREE.Group;
  armPivot: THREE.Group;
  mat: THREE.MeshStandardMaterial;
}

export interface WorldPropsResult {
  group: THREE.Group;
  braziers: { light: THREE.PointLight | null; flame: THREE.Mesh; baseIntensity: number; phase: number }[];
  altarLight: THREE.PointLight;
  altarPos: THREE.Vector3;
  altarPositions: THREE.Vector3[];
  relicShrines: Map<string, { group: THREE.Group; light: THREE.PointLight | null }>;
  chestMeshes: Map<string, { group: THREE.Group; lid: THREE.Mesh; glow: THREE.Mesh }>;
  shrineMeshes: Map<string, { group: THREE.Group; crystal: THREE.Mesh }>;
  colliders: { x: number; z: number; r: number }[];
  waterMesh: THREE.Mesh;
}

export function createPenitentRig(options?: {
  role?: 'player' | 'crisanta' | 'viridiana' | 'redento';
  includeHorse?: boolean;
}): PenitentRig {
  const role = options?.role ?? 'player';
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const armorMeshes: THREE.Mesh[] = [];

  const baseArmorColor =
    role === 'crisanta'
      ? 0xd6d2dc
      : role === 'viridiana'
        ? 0xd9c28a
        : role === 'redento'
          ? 0xa89f94
          : 0xc2bcb4;

  const baseCloakColor =
    role === 'crisanta'
      ? 0xb81d2c
      : role === 'viridiana'
        ? 0x2c4b4e
        : role === 'redento'
          ? 0x5c4636
          : 0x8c1d24;

  const armorMat = new THREE.MeshStandardMaterial({
    color: baseArmorColor,
    roughness: 0.48,
    metalness: 0.18,
    emissive: new THREE.Color(baseArmorColor),
    emissiveIntensity: 0.34,
  });

  const cloakMat = new THREE.MeshStandardMaterial({
    color: baseCloakColor,
    roughness: 0.8,
    metalness: 0.08,
    emissive: new THREE.Color(baseCloakColor),
    emissiveIntensity: 0.42,
    side: THREE.DoubleSide,
  });

  const haloMat = new THREE.MeshBasicMaterial({
    color: role === 'viridiana' ? 0xf5cc62 : role === 'crisanta' ? 0xf5eef0 : 0xff9d3b,
  });

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.88, 6);
  const leftLeg = new THREE.Mesh(legGeo, armorMat);
  leftLeg.position.set(-0.2, 0.44, 0);
  bodyPivot.add(leftLeg);
  armorMeshes.push(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, armorMat);
  rightLeg.position.set(0.2, 0.44, 0);
  bodyPivot.add(rightLeg);
  armorMeshes.push(rightLeg);

  // Robe / lower tabard (gives iconic silhouette matching Craft preview!)
  const robeGeo = new THREE.CylinderGeometry(0.32, 0.5, 1.05, 8, 1, true);
  const robe = new THREE.Mesh(robeGeo, cloakMat);
  robe.position.set(0, 0.56, 0);
  bodyPivot.add(robe);
  tagAsciiMesh(robe, WORLD_BANK.DEFAULT, 0.12, 0.4);

  // Torso cuirass
  const chestGeo = new THREE.CylinderGeometry(0.42, 0.3, 0.96, 8);
  const chest = new THREE.Mesh(chestGeo, armorMat);
  chest.position.set(0, 1.28, 0);
  bodyPivot.add(chest);
  armorMeshes.push(chest);

  // Pauldrons (spiked gothic shoulders)
  const pauldronGeo = new THREE.ConeGeometry(0.28, 0.46, 6);
  const leftPauldron = new THREE.Mesh(pauldronGeo, armorMat);
  leftPauldron.position.set(-0.48, 1.62, 0);
  leftPauldron.rotation.z = 0.65;
  bodyPivot.add(leftPauldron);
  armorMeshes.push(leftPauldron);

  const rightPauldron = new THREE.Mesh(pauldronGeo, armorMat);
  rightPauldron.position.set(0.48, 1.62, 0);
  rightPauldron.rotation.z = -0.65;
  bodyPivot.add(rightPauldron);
  armorMeshes.push(rightPauldron);

  // Flowing tattered penitent cloak behind back
  const cloakGeo = new THREE.PlaneGeometry(0.95, 1.55, 2, 4);
  const cloak = new THREE.Mesh(cloakGeo, cloakMat);
  cloak.position.set(0, 1.05, -0.34);
  cloak.rotation.x = 0.22;
  bodyPivot.add(cloak);
  tagAsciiMesh(cloak, WORLD_BANK.DEFAULT, 0.15, 0.4);

  // Head + Iconic Conical Capirote Helm (Blasphemous signature!)
  const headGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const head = new THREE.Mesh(headGeo, armorMat);
  head.position.set(0, 1.92, 0);
  bodyPivot.add(head);
  armorMeshes.push(head);

  if (role === 'player' || role === 'crisanta') {
    const capiroteGeo = new THREE.ConeGeometry(0.26, 1.18, 8);
    const capirote = new THREE.Mesh(capiroteGeo, armorMat);
    capirote.position.set(0, 2.55, 0);
    bodyPivot.add(capirote);
    armorMeshes.push(capirote);

    // Barbed thorn wire wrapped around capirote
    const thornMat = new THREE.MeshStandardMaterial({
      color: 0xd93838,
      emissive: 0x660b0b,
      emissiveIntensity: 0.7,
    });
    const crownTorus = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 5, 12), thornMat);
    crownTorus.rotation.x = Math.PI * 0.5;
    crownTorus.position.set(0, 2.08, 0);
    bodyPivot.add(crownTorus);
    tagAsciiMesh(crownTorus, WORLD_BANK.EMISSIVE, 0.55, 0.7);
  } else if (role === 'viridiana') {
    // Hooded oracle cowl + crescent headpiece
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.65, 8), cloakMat);
    cowl.position.set(0, 2.15, -0.04);
    bodyPivot.add(cowl);
    tagAsciiMesh(cowl, WORLD_BANK.DEFAULT, 0.2, 0.5);
  } else {
    // Redento pilgrim wide-brim / martyr stone hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), armorMat);
    brim.position.set(0, 2.08, 0);
    bodyPivot.add(brim);
    armorMeshes.push(brim);
  }

  // Blazing Sacred Halo behind capirote (exact match to Craft preview + Blasphemous iconography!)
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 2.48, -0.2);
  bodyPivot.add(haloGroup);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 6, 18), haloMat);
  haloGroup.add(haloRing);

  // Sunburst thorns radiating around the halo
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), haloMat);
    spike.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
    spike.rotation.z = a - Math.PI * 0.5;
    haloGroup.add(spike);
  }
  tagAsciiMesh(haloGroup, WORLD_BANK.EMISSIVE, role === 'player' ? 0.92 : 0.65, 1.0);
  if (role !== 'player' && role !== 'viridiana') {
    haloGroup.scale.setScalar(0.65);
  }

  // Weapon Pivot (Mea Culpa thorn greatsword / Crisanta blade / Viridiana Censer / Redento Mace)
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.52, 1.32, 0.14);
  bodyPivot.add(weaponPivot);

  if (role === 'viridiana') {
    // Incense Censer Staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), armorMat);
    staff.position.set(0, 0.3, 0.35);
    staff.rotation.x = 0.5;
    weaponPivot.add(staff);
    const censer = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), haloMat);
    censer.position.set(0, 1.05, 0.92);
    weaponPivot.add(censer);
    tagAsciiMesh(staff, WORLD_BANK.STONE, 0.15, 0.5);
    tagAsciiMesh(censer, WORLD_BANK.EMISSIVE, 0.95, 1.0);
  } else {
    // Mea Culpa Greatsword with thorny crossguard
    const bladeMat = new THREE.MeshStandardMaterial({
      color: role === 'crisanta' ? 0xf2e6e6 : 0xe4e8f0,
      metalness: 0.85,
      roughness: 0.2,
      emissive: role === 'crisanta' ? 0x520810 : 0x262638,
      emissiveIntensity: 0.7,
    });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.05, 0.05), bladeMat);
    blade.position.set(0, 0.85, 0.55);
    blade.rotation.x = 0.85;
    weaponPivot.add(blade);
    tagAsciiMesh(blade, WORLD_BANK.EMISSIVE, 0.45, 0.95);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.11), armorMat);
    guard.position.set(0, 0.16, 0.05);
    guard.rotation.x = 0.85;
    weaponPivot.add(guard);
    armorMeshes.push(guard);
  }

  // Parry Thorn Shield VFX (visible during active parry)
  const parryShield = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    })
  );
  parryShield.position.set(0, 1.35, 0.85);
  parryShield.visible = false;
  bodyPivot.add(parryShield);
  tagAsciiMesh(parryShield, WORLD_BANK.EMISSIVE, 1.0, 1.0);

  // Pale Skeletal/Ash Warhorse ("Corcel de Ceniza" matching step_10_shot_10_frame_28s.png!)
  const horseGroup = new THREE.Group();
  const horseLegs: THREE.Mesh[] = [];
  if (options?.includeHorse) {
    const horseMat = new THREE.MeshStandardMaterial({
      color: 0xe6eef5,
      roughness: 0.5,
      metalness: 0.12,
      emissive: 0x4b5c69,
      emissiveIntensity: 0.55,
    });
    const bardingMat = new THREE.MeshStandardMaterial({
      color: 0xa6262e,
      roughness: 0.65,
      emissive: 0x450d12,
      emissiveIntensity: 0.5,
    });

    const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 1.45, 6, 10), horseMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 1.38, 0);
    horseGroup.add(barrel);

    // Crimson cloth caparison drape
    const drape = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.62, 1.2), bardingMat);
    drape.position.set(0, 1.32, -0.05);
    horseGroup.add(drape);

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.05, 7), horseMat);
    neck.position.set(0, 2.02, 0.92);
    neck.rotation.x = 0.55;
    horseGroup.add(neck);

    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 6), horseMat);
    skull.position.set(0, 2.38, 1.38);
    skull.rotation.x = 1.9;
    horseGroup.add(skull);

    // Flowing pale tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 6), horseMat);
    tail.position.set(0, 1.15, -1.25);
    tail.rotation.x = -0.55;
    horseGroup.add(tail);

    // 4 articulated legs
    const legOffsets = [
      [-0.36, 0.66, 0.68],
      [0.36, 0.66, 0.68],
      [-0.36, 0.66, -0.68],
      [0.36, 0.66, -0.68],
    ];
    for (const [lx, ly, lz] of legOffsets) {
      const hLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 1.25, 6), horseMat);
      hLeg.position.set(lx, ly, lz);
      horseGroup.add(hLeg);
      horseLegs.push(hLeg);
    }

    tagAsciiMesh(horseGroup, WORLD_BANK.STONE, 0.25, 0.8);
    horseGroup.visible = false;
    root.add(horseGroup);
  }

  // Initial tags
  for (const m of armorMeshes) {
    tagAsciiMesh(m, 7, 0.22, 0.9);
  }

  const applyBuild = (mat: ForgeMaterial, haloColor: string, cloakColor: string) => {
    armorMat.color.setHex(mat.colorHex);
    armorMat.emissive.setHex(mat.colorHex).lerp(new THREE.Color(mat.emissiveHex), 0.45);
    armorMat.emissiveIntensity = 0.42;
    for (const m of armorMeshes) {
      m.userData.asciiBank = mat.bankIndex;
      m.userData.asciiEmissive = mat.id === 'emberstone' || mat.id === 'gold' ? 0.48 : 0.32;
      m.userData.asciiRim = 0.95;
    }
    haloMat.color.set(haloColor);
    cloakMat.color.set(cloakColor);
    cloakMat.emissive.set(cloakColor);
    cloakMat.emissiveIntensity = 0.44;
  };

  return {
    root,
    bodyPivot,
    weaponPivot,
    leftLeg,
    rightLeg,
    cloak,
    haloGroup,
    haloRing,
    parryShield,
    armorMeshes,
    armorMat,
    cloakMat,
    haloMat,
    horseGroup,
    horseLegs,
    applyBuild,
  };
}

export function createSeraphDragonBoss(): BossRig {
  const root = new THREE.Group();
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 3.0, 0);
  root.add(torsoGroup);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xc4372d,
    roughness: 0.52,
    metalness: 0.12,
    emissive: new THREE.Color(0x5c140e),
    emissiveIntensity: 0.82,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.3,
    metalness: 0.08,
    emissive: new THREE.Color(0x786958),
    emissiveIntensity: 0.85,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2bc4e,
    roughness: 0.28,
    metalness: 0.25,
    emissive: new THREE.Color(0x7a420d),
    emissiveIntensity: 0.95,
  });

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });

  // Monumental crimson armored dragon/seraph torso
  const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(2.1, 4.6, 8, 12), coreMat);
  bodyMesh.rotation.x = Math.PI * 0.44;
  torsoGroup.add(bodyMesh);
  tagAsciiMesh(bodyMesh, WORLD_BANK.BOSS_FLESH, 0.22, 0.85);

  // Cathedral Bone Ribcage & Dorsal Serrated Spines (iconic towering white spires like step_10_shot_1!)
  for (let i = 0; i < 6; i++) {
    const zOff = 2.0 - i * 0.9;
    const ribRadius = 2.25 - Math.abs(i - 2) * 0.22;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(ribRadius, 0.16, 5, 14, Math.PI * 1.4), boneMat);
    rib.position.set(0, 0.1, zOff);
    rib.rotation.z = -Math.PI * 0.2;
    torsoGroup.add(rib);
    tagAsciiMesh(rib, WORLD_BANK.STONE, 0.35, 1.0);

    // Tall serrated dorsal bone spire
    const spireH = 2.6 + Math.sin((i / 5) * Math.PI) * 2.2;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, spireH, 5), boneMat);
    spire.position.set(0, 2.0 + spireH * 0.32, zOff);
    spire.rotation.x = -0.25;
    torsoGroup.add(spire);
    tagAsciiMesh(spire, WORLD_BANK.EMISSIVE, 0.52, 1.0);
  }

  // Hanging golden reliquary incense censer beneath chest
  const censerChain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 5), goldMat);
  censerChain.position.set(0, -1.8, 1.2);
  torsoGroup.add(censerChain);
  const censerBell = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), goldMat);
  censerBell.position.set(0, -2.75, 1.2);
  torsoGroup.add(censerBell);
  tagAsciiMesh(censerBell, WORLD_BANK.EMISSIVE, 0.88, 1.0);

  // Articulated Neck & Crowned Skull Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.0, 3.3);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.25, 2.4, 8), coreMat);
  neck.rotation.x = Math.PI * 0.35;
  neck.position.set(0, 0.35, 0.7);
  headGroup.add(neck);
  tagAsciiMesh(neck, WORLD_BANK.BOSS_FLESH, 0.22, 0.85);

  const skull = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.9, 6), boneMat);
  skull.rotation.x = Math.PI * 0.52;
  skull.position.set(0, 0.9, 2.35);
  headGroup.add(skull);
  tagAsciiMesh(skull, WORLD_BANK.STONE, 0.42, 1.0);

  // Horns & Barbed Martyr Crown around head
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.7, 5), boneMat);
    horn.position.set(side * 0.88, 1.8, 1.5);
    horn.rotation.z = -side * 0.48;
    horn.rotation.x = -0.45;
    headGroup.add(horn);
    tagAsciiMesh(horn, WORLD_BANK.EMISSIVE, 0.48, 1.0);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 6), eyeMat);
    eye.position.set(side * 0.44, 1.15, 2.6);
    headGroup.add(eye);
    tagAsciiMesh(eye, WORLD_BANK.EMISSIVE, 1.0, 1.0);
  }

  // Blazing Blasphemous Iron Aureole behind head (intensifies in Phase 2 & 3!)
  const aureoleGroup = new THREE.Group();
  aureoleGroup.position.set(0, 1.8, 0.8);
  headGroup.add(aureoleGroup);
  const bigHalo = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 6, 24), goldMat);
  aureoleGroup.add(bigHalo);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.1, 4), goldMat);
    ray.position.set(Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    aureoleGroup.add(ray);
  }
  tagAsciiMesh(aureoleGroup, WORLD_BANK.EMISSIVE, 0.88, 1.0);

  // Colossal Sweeping Winged Architecture (serrated white bone feathers + crimson membranes!)
  const buildWing = (side: number): THREE.Group => {
    const wing = new THREE.Group();
    wing.position.set(side * 1.65, 1.05, 0.7);

    // Main wing bone arm
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 7.6, 6), boneMat);
    spar.rotation.z = -side * 1.25;
    spar.position.set(side * 3.5, 1.2, -0.4);
    wing.add(spar);
    tagAsciiMesh(spar, WORLD_BANK.STONE, 0.45, 1.0);

    // Broad crimson ASCII wing sail
    const sailGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0.4, 0.8,
      side * 7.2, 2.2, -0.8,
      side * 5.8, -0.8, -4.6,
      0, 0.4, 0.8,
      side * 5.8, -0.8, -4.6,
      side * 0.4, -0.6, -4.4,
    ]);
    sailGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    sailGeo.computeVertexNormals();
    const sailMat = coreMat.clone();
    sailMat.side = THREE.DoubleSide;
    const sail = new THREE.Mesh(sailGeo, sailMat);
    wing.add(sail);
    tagAsciiMesh(sail, WORLD_BANK.BOSS_FLESH, 0.22, 0.9);

    // Towering serrated white-silver spire feathers along top crest (exact visual rhythm of step_10_shot_1!)
    for (let f = 0; f < 7; f++) {
      const t = (f + 0.6) / 7.2;
      const fx = side * (1.2 + t * 6.4);
      const fy = 0.8 + t * 1.5;
      const fz = 0.2 - t * 1.4;
      const featherH = 2.6 + Math.sin(t * Math.PI) * 3.1;
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.24, featherH, 4), boneMat);
      feather.position.set(fx, fy + featherH * 0.32, fz);
      feather.rotation.z = -side * (0.28 + t * 0.45);
      feather.rotation.x = -0.35;
      wing.add(feather);
      tagAsciiMesh(feather, WORLD_BANK.EMISSIVE, 0.56, 1.0);
    }

    return wing;
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);
  torsoGroup.add(leftWing);
  torsoGroup.add(rightWing);

  // Articulated Multi-Segment Serpentine Tail with flaming censer tip
  const tailSegments: THREE.Group[] = [];
  let parent: THREE.Object3D = torsoGroup;
  for (let s = 0; s < 5; s++) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, s === 0 ? -0.35 : 0, s === 0 ? -3.1 : -1.75);
    const r = 1.25 - s * 0.19;
    const segMesh = new THREE.Mesh(new THREE.ConeGeometry(r, 2.0, 6), coreMat);
    segMesh.rotation.x = -Math.PI * 0.5;
    segMesh.position.set(0, 0, -0.8);
    segGroup.add(segMesh);
    tagAsciiMesh(segMesh, WORLD_BANK.BOSS_FLESH, 0.18, 0.85);

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15 - s * 0.12, 4), boneMat);
    dorsal.position.set(0, r * 0.9, -0.7);
    segGroup.add(dorsal);
    tagAsciiMesh(dorsal, WORLD_BANK.STONE, 0.45, 1.0);

    if (s === 4) {
      const tipSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), goldMat);
      tipSpire.position.set(0, 0, -1.85);
      segGroup.add(tipSpire);
      tagAsciiMesh(tipSpire, WORLD_BANK.EMISSIVE, 0.95, 1.0);
    }

    parent.add(segGroup);
    tailSegments.push(segGroup);
    parent = segGroup;
  }

  const baseCoreEmissive = new THREE.Color(0x3a0b08);
  const flashColor = new THREE.Color(0xffb899);

  const setFlash = (amount: number) => {
    coreMat.emissive.copy(baseCoreEmissive).lerp(flashColor, Math.min(1, amount));
    coreMat.emissiveIntensity = 0.7 + amount * 1.4;
  };

  return {
    root,
    torsoGroup,
    headGroup,
    leftWing,
    rightWing,
    tailSegments,
    aureoleGroup,
    coreMat,
    boneMat,
    eyeMat,
    setFlash,
  };
}

export function createFlagellantEnemy(): FlagellantRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x998c7c,
    roughness: 0.75,
    emissive: 0x26100e,
    emissiveIntensity: 0.45,
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x4f181a,
    roughness: 0.85,
    emissive: 0x1d0607,
    emissiveIntensity: 0.3,
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 1.55, 7), robeMat);
  torso.position.set(0, 0.82, 0);
  body.add(torso);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.82, 6), mat);
  head.position.set(0, 1.98, 0.08);
  head.rotation.x = 0.25;
  body.add(head);

  // Martyr stone wheel on back (classic Blasphemous enemy silhouette!)
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 5, 10), mat);
  wheel.position.set(0, 1.32, -0.34);
  body.add(wheel);

  const armPivot = new THREE.Group();
  armPivot.position.set(0.38, 1.3, 0.1);
  body.add(armPivot);
  const flail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 5), mat);
  flail.position.set(0, 0.3, 0.45);
  flail.rotation.x = 1.05;
  armPivot.add(flail);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xe66a3c })
  );
  orb.position.set(0, 0.65, 1.05);
  armPivot.add(orb);

  tagAsciiMesh(body, WORLD_BANK.STONE, 0.2, 0.8);
  tagAsciiMesh(orb, WORLD_BANK.EMISSIVE, 0.9, 1.0);

  return { root, body, armPivot, mat };
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildCvstodiaWorld(): WorldPropsResult {
  const group = new THREE.Group();
  const rand = seededRand(1618033);
  const colliders: { x: number; z: number; r: number }[] = [];
  const braziers: { light: THREE.PointLight | null; flame: THREE.Mesh; baseIntensity: number; phase: number }[] = [];

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  // Shared materials (moonlit & torchlit high-contrast gothic ASCII readability!)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x62805b,
    roughness: 0.9,
    metalness: 0.0,
    emissive: 0x2f472b,
    emissiveIntensity: 1.05,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x8a8278,
    roughness: 0.88,
    metalness: 0.08,
    emissive: 0x26211e,
    emissiveIntensity: 0.62,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x7a7370,
    roughness: 0.88,
    metalness: 0.08,
    emissive: 0x2c272a,
    emissiveIntensity: 0.82,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x7b6ba3,
    roughness: 0.78,
    metalness: 0.16,
    emissive: 0x3b2a5e,
    emissiveIntensity: 1.05,
  });
  const goldInlayMat = new THREE.MeshStandardMaterial({
    color: 0xf0be59,
    roughness: 0.42,
    metalness: 0.25,
    emissive: 0x7a4912,
    emissiveIntensity: 1.0,
  });
  const bonePillarMat = new THREE.MeshStandardMaterial({
    color: 0xebdcc2,
    roughness: 0.7,
    emissive: 0x523e29,
    emissiveIntensity: 0.92,
  });
  const thornMat = new THREE.MeshStandardMaterial({
    color: 0xc94949,
    roughness: 0.78,
    emissive: 0x541616,
    emissiveIntensity: 0.95,
  });
  const cypressMat = new THREE.MeshStandardMaterial({
    color: 0x72c2ad,
    roughness: 0.82,
    emissive: 0x2f6e5f,
    emissiveIntensity: 1.1,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x8a705d,
    roughness: 0.88,
    emissive: 0x36261d,
    emissiveIntensity: 0.75,
  });
  const flameOrangeMat = new THREE.MeshBasicMaterial({ color: 0xffa642 });
  const flameGoldMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const flameCrimsonMat = new THREE.MeshBasicMaterial({ color: 0xff5a3c });
  const flameVioletMat = new THREE.MeshBasicMaterial({ color: 0xc59eff });

  // 1. GIANT DIABLO-SCALE GROUND PLANE (390 × 350 covering X in [-160,160], Z in [-130,140] + outer border!)
  const groundGeo = new THREE.PlaneGeometry(390, 350, 72, 64);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gy = posAttr.getY(i);
    const wave =
      Math.sin(gx * 0.08) * Math.cos(gy * 0.08) * 0.24 +
      Math.sin(gx * 0.24 + gy * 0.21) * 0.08;
    const edgeMask = Math.min(1, Math.max(0, (Math.max(Math.abs(gx) - 150, Math.abs(gy) - 130)) / 24));
    posAttr.setZ(i, wave * (0.15 + edgeMask * 1.6));
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.set(0, 0, 5);
  tagAsciiMesh(ground, WORLD_BANK.GRASS, 0.0, 0.0);
  group.add(ground);

  // Biome floor tints (subtle colored ground patches so each Diablo region feels visually unmistakable!)
  const addBiomeFloorTint = (x: number, z: number, w: number, h: number, colorHex: number, emHex: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.94,
        emissive: emHex,
        emissiveIntensity: 0.85,
      })
    );
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, 0.015, z);
    tagAsciiMesh(m, WORLD_BANK.GRASS, 0.0, 0.0);
    group.add(m);
  };
  // Biome floor tints (deep gothic saturation so glowing ASCII glyphs shine cleanly over obsidian!)
  addBiomeFloorTint(-102, -6, 124, 96, 0x5c4632, 0x261a0f); // West Ossuary charred amber earth
  addBiomeFloorTint(102, -6, 124, 96, 0x543c36, 0x291313); // East Thorn Garden crimson earth
  addBiomeFloorTint(0, -80, 128, 108, 0x4c4c57, 0x1d1a24); // North Atrio cold slate cathedral stone
  addBiomeFloorTint(-106, 92, 108, 96, 0x433659, 0x1a122b); // SW Ash Crypt deep gothic amethyst
  addBiomeFloorTint(106, 92, 108, 96, 0x573534, 0x241010); // SE Martyr Cloister dark crimson earth

  // 2. INSTANCED BIOME GRASS / ASH TUFTS (8,000 tufts across the entire giant world!)
  const bladeGeo = new THREE.ConeGeometry(0.13, 1.1, 3);
  bladeGeo.translate(0, 0.52, 0);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x7aa16c,
    roughness: 0.85,
    emissive: 0x314a2c,
    emissiveIntensity: 0.9,
  });
  const grassCount = 8000;
  const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  for (let i = 0; i < grassCount; i++) {
    const gx = -164 + rand() * 328;
    const gz = -134 + rand() * 276;
    const onNSRoad = Math.abs(gx) < 4.8 && gz > -98 && gz < 134;
    const onEWRoad = Math.abs(gz - 4) < 4.5 && Math.abs(gx) < 126;
    const onSouthLoop = Math.abs(gz - 88) < 4.2 && Math.abs(gx) < 126;
    const onSideConn = (Math.abs(gx + 88) < 4.2 || Math.abs(gx - 88) < 4.2) && gz > 4 && gz < 92;
    const inRiver = gz > 38.5 && gz < 47.5 && Math.abs(gx) < 52;
    if ((onNSRoad || onEWRoad || onSouthLoop || onSideConn || inRiver) && rand() < 0.82) {
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
      continue;
    }
    dummy.position.set(gx, 0, gz);
    dummy.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
    const sc = 0.72 + rand() * 1.15;
    dummy.scale.set(sc, sc * (0.8 + rand() * 0.85), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);

    const shade = 0.68 + rand() * 0.52;
    if (gz > 44 && gx < -52) {
      cColor.setRGB(0.32 * shade, 0.24 * shade, 0.44 * shade); // SW Crypt violet weeds
    } else if (gz > 44 && gx > 52) {
      cColor.setRGB(0.42 * shade, 0.22 * shade, 0.22 * shade); // SE Cloister blood-grass
    } else if (gx < -38) {
      cColor.setRGB(0.42 * shade, 0.31 * shade, 0.21 * shade); // West Ossuary amber ash
    } else if (gx > 38) {
      cColor.setRGB(0.36 * shade, 0.34 * shade, 0.24 * shade); // East Thorn Garden
    } else if (gz < -26) {
      cColor.setRGB(0.32 * shade, 0.33 * shade, 0.36 * shade); // North Atrio pale ash
    } else {
      cColor.setRGB(0.28 * shade, 0.41 * shade, 0.27 * shade); // Cypress & Crossroads moss
    }
    grassInst.setColorAt(i, cColor);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  tagAsciiMesh(grassInst, WORLD_BANK.GRASS, 0.0, 0.0);
  group.add(grassInst);

  // 3. SPRAWLING DIABLO COBBLESTONE ROAD NETWORK (Single InstancedMesh!)
  const roadPoints: { x: number; z: number; sx: number; sz: number; rot: number }[] = [];
  // Gran Calzada Norte-Sur (z = 132 -> -86)
  for (let z = 132; z >= -84; z -= 2.4) {
    if (z > 39 && z < 47) continue; // Bridge covers river
    const sway = Math.abs(z - 12) < 16 ? 0 : Math.sin(z * 0.07) * 1.1;
    roadPoints.push({ x: sway + (rand() - 0.5) * 0.3, z, sx: 1.55 + rand() * 0.35, sz: 0.95, rot: (rand() - 0.5) * 0.12 });
  }
  // Gran Calzada Oeste-Este (x = -114 -> +114 along z ≈ 4)
  for (let x = -114; x <= 114; x += 2.4) {
    if (Math.abs(x) < 12) continue;
    const sway = Math.sin(x * 0.08) * 1.0;
    roadPoints.push({ x, z: 4 + sway, sx: 0.95, sz: 1.55 + rand() * 0.35, rot: (rand() - 0.5) * 0.12 });
  }
  // Southern Dungeon Cross-Highway (z ≈ 88, x = -116..-6 and +6..+116)
  for (let x = -116; x <= 116; x += 2.8) {
    if (Math.abs(x) < 8) continue;
    roadPoints.push({ x, z: 88 + Math.sin(x * 0.09) * 0.9, sx: 1.05, sz: 1.45, rot: (rand() - 0.5) * 0.14 });
  }
  // Vertical connectors from Ossuary->Ash Crypt (x ≈ -88) and Thorn Garden->Martyr Cloister (x ≈ +88)
  for (let z = 10; z <= 84; z += 2.8) {
    roadPoints.push({ x: -88 + Math.sin(z * 0.1) * 0.8, z, sx: 1.4, sz: 1.05, rot: (rand() - 0.5) * 0.14 });
    roadPoints.push({ x: 88 + Math.cos(z * 0.1) * 0.8, z, sx: 1.4, sz: 1.05, rot: (rand() - 0.5) * 0.14 });
  }
  // Side spur paths into mid-dungeon chambers
  for (let z = 0; z >= -22; z -= 2.8) {
    roadPoints.push({ x: -82, z, sx: 1.2, sz: 0.95, rot: 0 });
  }
  for (let z = 8; z <= 26; z += 2.8) {
    roadPoints.push({ x: 84, z, sx: 1.2, sz: 0.95, rot: 0 });
  }

  const roadTiles = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 2.4), stoneMat, roadPoints.length);
  roadPoints.forEach((p, idx) => {
    dummy.position.set(p.x, 0.05, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.sx, 1, p.sz);
    dummy.updateMatrix();
    roadTiles.setMatrixAt(idx, dummy.matrix);
  });
  roadTiles.instanceMatrix.needsUpdate = true;
  tagAsciiMesh(roadTiles, WORLD_BANK.STONE, 0.08, 0.35);
  group.add(roadTiles);

  // Helper: Build reusable Gothic brazier (emissive flame; optional PointLight to keep GPU blazing fast!)
  const addBrazier = (
    x: number,
    z: number,
    flameMat: THREE.MeshBasicMaterial,
    addLight = false,
    lightColor = 0xff8432,
    intensity = 18
  ) => {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.34, 1.9, 6), darkStoneMat);
    basin.position.set(x, 0.95, z);
    tagAsciiMesh(basin, WORLD_BANK.STONE, 0.08, 0.5);
    group.add(basin);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.35, 5), flameMat);
    flame.position.set(x, 2.5, z);
    tagAsciiMesh(flame, WORLD_BANK.EMISSIVE, 0.98, 1.0);
    group.add(flame);
    colliders.push({ x, z, r: 0.72 });

    let light: THREE.PointLight | null = null;
    if (addLight) {
      light = new THREE.PointLight(lightColor, intensity, 26, 1.45);
      light.position.set(x, 3.6, z);
      group.add(light);
    }
    braziers.push({ light, flame, baseIntensity: intensity, phase: x * 0.23 + z * 0.17 });
  };

  // Helper: Gothic Ruined Gateway Arch framing transitions between regions
  const addGothicGateArch = (x: number, z: number, rotY: number, mat: THREE.Material) => {
    const ag = new THREE.Group();
    ag.position.set(x, 0, z);
    ag.rotation.y = rotY;
    for (const sx of [-5.8, 5.8]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, 9.5, 1.7), mat);
      pier.position.set(sx, 4.75, 0);
      ag.add(pier);
      const wx = x + Math.cos(-rotY) * sx;
      const wz = z + Math.sin(-rotY) * sx;
      colliders.push({ x: wx, z: wz, r: 1.05 });
    }
    const lintel = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.72, 5, 14, Math.PI), mat);
    lintel.position.set(0, 8.6, 0);
    ag.add(lintel);
    tagAsciiMesh(ag, WORLD_BANK.STONE, 0.1, 0.55);
    group.add(ag);
  };

  // 4. ENCRUCIJADA DE ALBERO — GRAND CENTRAL HUB PLAZA at (0, 12)
  const hubGroup = new THREE.Group();
  hubGroup.position.set(0, 0.05, 12);
  const hubOuter = new THREE.Mesh(new THREE.RingGeometry(13.2, 15.2, 32), stoneMat);
  hubOuter.rotation.x = -Math.PI * 0.5;
  hubGroup.add(hubOuter);
  const hubGold = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.75, 28), goldInlayMat);
  hubGold.rotation.x = -Math.PI * 0.5;
  hubGold.position.y = 0.02;
  hubGroup.add(hubGold);
  for (let k = 0; k < 4; k++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 29), stoneMat);
    spoke.rotation.y = (k / 4) * Math.PI;
    hubGroup.add(spoke);
  }
  tagAsciiMesh(hubGroup, WORLD_BANK.STONE, 0.08, 0.4);
  tagAsciiMesh(hubGold, WORLD_BANK.EMISSIVE, 0.48, 0.85);
  group.add(hubGroup);

  // 4 Grand Gateways leading out from Encrucijada de Albero
  addGothicGateArch(0, -18, 0, stoneMat); // North -> Calzada Real / Atrio
  addGothicGateArch(-34, 4, Math.PI * 0.5, bonePillarMat); // West -> Osario
  addGothicGateArch(34, 4, Math.PI * 0.5, thornMat); // East -> Jardín de Espinas
  addGothicGateArch(0, 52, 0, stoneMat); // South -> Camino de los Cipreses
  addBrazier(-8.5, 4, flameOrangeMat, true, 0xff923d, 22);
  addBrazier(8.5, 4, flameOrangeMat, false);
  addBrazier(-8.5, 22, flameOrangeMat, false);
  addBrazier(8.5, 22, flameOrangeMat, false);

  // 5. ASH RIVER (z = 43, x in [-52, 52]) & MONUMENTAL PUENTE DEL CALVARIO
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x528294,
    roughness: 0.22,
    metalness: 0.35,
    emissive: 0x1d3b4a,
    emissiveIntensity: 0.88,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(108, 8.6), waterMat);
  waterMesh.rotation.x = -Math.PI * 0.5;
  waterMesh.position.set(0, 0.08, 43);
  tagAsciiMesh(waterMesh, WORLD_BANK.WATER, 0.32, 0.3);
  group.add(waterMesh);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.38, 11.0), stoneMat);
  bridge.position.set(0, 0.22, 43);
  tagAsciiMesh(bridge, WORLD_BANK.STONE, 0.1, 0.45);
  group.add(bridge);

  for (const bx of [-6.4, 6.4]) {
    for (const bz of [38.2, 43, 47.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.7, 0.75), stoneMat);
      post.position.set(bx, 1.4, bz);
      tagAsciiMesh(post, WORLD_BANK.STONE, 0.1, 0.55);
      group.add(post);
      colliders.push({ x: bx, z: bz, r: 0.65 });
      if (bz === 43) {
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), flameOrangeMat);
        lamp.position.set(bx, 3.1, bz);
        tagAsciiMesh(lamp, WORLD_BANK.EMISSIVE, 0.96, 1.0);
        group.add(lamp);
        braziers.push({ light: null, flame: lamp, baseIntensity: 14, phase: bx + bz });
      }
    }
  }

  // 6. NORTH REGION: CALZADA REAL & ATRIO DEL MILAGRO (Atrio Arena centered at (0, -96))
  // Cathedral Boulevard Colonnade (z = -24 -> -68)
  for (let z = -26; z >= -68; z -= 10.5) {
    for (const sx of [-10.5, 10.5]) {
      const h = 7.5 + rand() * 3.5;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, h, 7), stoneMat);
      col.position.set(sx, h * 0.5, z);
      tagAsciiMesh(col, WORLD_BANK.STONE, 0.1, 0.55);
      group.add(col);
      colliders.push({ x: sx, z, r: 1.05 });
      if (Math.abs(z + 47) < 12 || Math.abs(z + 26) < 4) {
        addBrazier(sx * 0.74, z, flameOrangeMat, false);
      }
    }
  }

  // Atrio Rose-Window Floor Dais at (0, -96)
  const atrioZ = -96;
  const daisGroup = new THREE.Group();
  daisGroup.position.set(0, 0.05, atrioZ);
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(16.0, 18.2, 36), stoneMat);
  outerRing.rotation.x = -Math.PI * 0.5;
  daisGroup.add(outerRing);
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(8.2, 9.3, 28), darkStoneMat);
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.y = 0.02;
  daisGroup.add(innerRing);
  const goldRing = new THREE.Mesh(new THREE.RingGeometry(12.2, 12.85, 36), goldInlayMat);
  goldRing.rotation.x = -Math.PI * 0.5;
  goldRing.position.y = 0.03;
  daisGroup.add(goldRing);
  for (let k = 0; k < 8; k++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(k % 2 === 0 ? 0.72 : 0.42, 0.08, 35.0),
      k % 2 === 0 ? stoneMat : darkStoneMat
    );
    spoke.rotation.y = (k / 8) * Math.PI * 2;
    spoke.position.y = 0.01;
    daisGroup.add(spoke);
  }
  const med = new THREE.Mesh(new THREE.CircleGeometry(4.0, 18), darkStoneMat);
  med.rotation.x = -Math.PI * 0.5;
  med.position.y = 0.02;
  daisGroup.add(med);
  tagAsciiMesh(daisGroup, WORLD_BANK.STONE, 0.08, 0.35);
  tagAsciiMesh(goldRing, WORLD_BANK.EMISSIVE, 0.45, 0.85);
  group.add(daisGroup);

  const atrioCenterLight = new THREE.PointLight(0xff8c42, 24, 42, 1.3);
  atrioCenterLight.position.set(0, 9.5, atrioZ);
  group.add(atrioCenterLight);

  // 14 Cathedral Columns around Atrio Arena (radius 22.5)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const cx = Math.cos(a) * 22.5;
    const cz = atrioZ + Math.sin(a) * 22.5;
    if (cz > atrioZ + 14 && Math.abs(cx) < 11) continue; // Wide southern approach
    const colH = 7.2 + rand() * 5.4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, colH, 7), stoneMat);
    col.position.set(cx, colH * 0.5, cz);
    tagAsciiMesh(col, WORLD_BANK.STONE, 0.1, 0.55);
    group.add(col);
    colliders.push({ x: cx, z: cz, r: 1.15 });
    if (i % 2 === 0) {
      addBrazier(cx * 0.84, atrioZ + (cz - atrioZ) * 0.84, flameOrangeMat, false);
    }
  }

  // Monumental Ruined Cathedral Facade behind Seraph / Escribar at z = -121
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -121);
  for (const sx of [-9.5, -4.5, 4.5, 9.5]) {
    const h = Math.abs(sx) > 6 ? 13.5 : 17.5;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.0, h, 2.2), stoneMat);
    pier.position.set(sx, h * 0.5, 0);
    archGroup.add(pier);
  }
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(9.0, 1.1, 6, 18, Math.PI), stoneMat);
  archRing.position.set(0, 13.5, 0);
  archGroup.add(archRing);
  const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.36, 6, 20), goldInlayMat);
  roseFrame.position.set(0, 13.2, 0.35);
  archGroup.add(roseFrame);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.68, 8.2, 0.68), stoneMat);
  crossV.position.set(0, 25.5, 0);
  archGroup.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.64, 0.68), stoneMat);
  crossH.position.set(0, 26.8, 0);
  archGroup.add(crossH);
  tagAsciiMesh(archGroup, WORLD_BANK.STONE, 0.12, 0.65);
  tagAsciiMesh(roseFrame, WORLD_BANK.EMISSIVE, 0.78, 1.0);
  group.add(archGroup);

  // 7. WEST REGION: OSARIO DE LA FAZ DENEGRIDA (Approach x=-40..-104, Sanctum at (-126, -6))
  for (let x = -46; x >= -100; x -= 13) {
    for (const sz of [-6.5, 14.5]) {
      const pH = 5.5 + rand() * 3.8;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, pH, 6), bonePillarMat);
      col.position.set(x, pH * 0.5, sz);
      tagAsciiMesh(col, WORLD_BANK.STONE, 0.12, 0.55);
      group.add(col);
      colliders.push({ x, z: sz, r: 0.95 });
    }
  }
  // Mid-Dungeon Cámara de las Velas Ring at (-82, -22)
  const waxChamberRing = new THREE.Mesh(new THREE.RingGeometry(8.5, 9.6, 24), bonePillarMat);
  waxChamberRing.rotation.x = -Math.PI * 0.5;
  waxChamberRing.position.set(-82, 0.06, -22);
  tagAsciiMesh(waxChamberRing, WORLD_BANK.STONE, 0.12, 0.45);
  group.add(waxChamberRing);
  addBrazier(-90, -28, flameGoldMat, false);
  addBrazier(-74, -28, flameGoldMat, false);

  // Western Boss Sanctum at (-126, -6) (radius 19)
  const ossuaryX = -126;
  const ossuaryZ = -6;
  const ossRing = new THREE.Mesh(new THREE.RingGeometry(14.5, 16.5, 32), bonePillarMat);
  ossRing.rotation.x = -Math.PI * 0.5;
  ossRing.position.set(ossuaryX, 0.06, ossuaryZ);
  tagAsciiMesh(ossRing, WORLD_BANK.STONE, 0.12, 0.45);
  group.add(ossRing);
  const ossGoldRing = new THREE.Mesh(new THREE.RingGeometry(9.2, 9.9, 32), goldInlayMat);
  ossGoldRing.rotation.x = -Math.PI * 0.5;
  ossGoldRing.position.set(ossuaryX, 0.08, ossuaryZ);
  tagAsciiMesh(ossGoldRing, WORLD_BANK.EMISSIVE, 0.55, 0.9);
  group.add(ossGoldRing);

  const ossLight = new THREE.PointLight(0xffb842, 24, 40, 1.35);
  ossLight.position.set(ossuaryX, 8.5, ossuaryZ);
  group.add(ossLight);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const px = ossuaryX + Math.cos(a) * 19.5;
    const pz = ossuaryZ + Math.sin(a) * 19.5;
    if (px > ossuaryX + 12 && Math.abs(pz - 4) < 9.5) continue;
    const pH = 6.2 + rand() * 4.8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.98, pH, 6), bonePillarMat);
    col.position.set(px, pH * 0.5, pz);
    tagAsciiMesh(col, WORLD_BANK.STONE, 0.12, 0.55);
    group.add(col);
    colliders.push({ x: px, z: pz, r: 1.05 });
    if (i % 2 === 0) {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 2.5, 6), flameGoldMat);
      candle.position.set(ossuaryX + Math.cos(a) * 16.5, 1.25, ossuaryZ + Math.sin(a) * 16.5);
      tagAsciiMesh(candle, WORLD_BANK.EMISSIVE, 0.96, 1.0);
      group.add(candle);
      braziers.push({ light: null, flame: candle, baseIntensity: 16, phase: i * 1.4 });
    }
  }

  // 8. EAST REGION: JARDÍN DE LAS ESPINAS PÉTREAS (Approach x=40..104, Coliseum at (126, -6))
  for (let x = 46; x <= 100; x += 13) {
    for (const sz of [-6.5, 15.5]) {
      const spH = 5.8 + rand() * 4.2;
      const mono = new THREE.Mesh(new THREE.ConeGeometry(0.95, spH, 5), x % 26 === 0 ? thornMat : stoneMat);
      mono.position.set(x, spH * 0.5, sz);
      mono.rotation.z = (rand() - 0.5) * 0.25;
      tagAsciiMesh(mono, x % 26 === 0 ? WORLD_BANK.BOSS_FLESH : WORLD_BANK.STONE, 0.14, 0.6);
      group.add(mono);
      colliders.push({ x, z: sz, r: 0.95 });
    }
  }
  // Mid-Dungeon Bosque de Zarzas Ring at (84, 24)
  const zarzaRing = new THREE.Mesh(new THREE.RingGeometry(8.5, 9.6, 24), thornMat);
  zarzaRing.rotation.x = -Math.PI * 0.5;
  zarzaRing.position.set(84, 0.06, 24);
  tagAsciiMesh(zarzaRing, WORLD_BANK.EMISSIVE, 0.35, 0.7);
  group.add(zarzaRing);
  addBrazier(76, 30, flameCrimsonMat, false);
  addBrazier(92, 30, flameCrimsonMat, false);

  // Eastern Boss Coliseum at (126, -6) (radius 19)
  const thornX = 126;
  const thornZ = -6;
  const thornRing = new THREE.Mesh(new THREE.RingGeometry(14.8, 16.8, 32), darkStoneMat);
  thornRing.rotation.x = -Math.PI * 0.5;
  thornRing.position.set(thornX, 0.06, thornZ);
  tagAsciiMesh(thornRing, WORLD_BANK.STONE, 0.1, 0.45);
  group.add(thornRing);
  const thornInner = new THREE.Mesh(new THREE.RingGeometry(8.8, 9.5, 28), thornMat);
  thornInner.rotation.x = -Math.PI * 0.5;
  thornInner.position.set(thornX, 0.08, thornZ);
  tagAsciiMesh(thornInner, WORLD_BANK.EMISSIVE, 0.48, 0.85);
  group.add(thornInner);

  const thornLight = new THREE.PointLight(0xff5a36, 24, 40, 1.35);
  thornLight.position.set(thornX, 8.5, thornZ);
  group.add(thornLight);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tx = thornX + Math.cos(a) * 19.6;
    const tz = thornZ + Math.sin(a) * 19.6;
    if (tx < thornX - 12 && Math.abs(tz - 4) < 9.5) continue;
    const spikeH = 7.0 + rand() * 5.5;
    const monolith = new THREE.Mesh(new THREE.ConeGeometry(1.15, spikeH, 5), i % 2 === 0 ? thornMat : stoneMat);
    monolith.position.set(tx, spikeH * 0.5, tz);
    monolith.rotation.z = (rand() - 0.5) * 0.28;
    tagAsciiMesh(monolith, i % 2 === 0 ? WORLD_BANK.BOSS_FLESH : WORLD_BANK.STONE, 0.14, 0.6);
    group.add(monolith);
    colliders.push({ x: tx, z: tz, r: 1.05 });
    if (i % 2 === 1) {
      addBrazier(thornX + Math.cos(a) * 16.5, thornZ + Math.sin(a) * 16.5, flameCrimsonMat, false);
    }
  }

  // 9. SOUTHWEST DIABLO DUNGEON: CRIPTA DE LAS CENIZAS OLVIDADAS (x=-156..-56, z=48..134)
  const cryptX = -118;
  const cryptZ = 94;
  addGothicGateArch(-88, 44, 0, obsidianMat);
  addGothicGateArch(-54, 88, Math.PI * 0.5, obsidianMat);

  const cryptRing = new THREE.Mesh(new THREE.RingGeometry(12.5, 14.2, 28), obsidianMat);
  cryptRing.rotation.x = -Math.PI * 0.5;
  cryptRing.position.set(cryptX, 0.06, cryptZ);
  tagAsciiMesh(cryptRing, WORLD_BANK.STONE, 0.14, 0.55);
  group.add(cryptRing);
  const cryptInnerRune = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.3, 24), goldInlayMat);
  cryptInnerRune.rotation.x = -Math.PI * 0.5;
  cryptInnerRune.position.set(cryptX, 0.08, cryptZ);
  tagAsciiMesh(cryptInnerRune, WORLD_BANK.EMISSIVE, 0.52, 0.85);
  group.add(cryptInnerRune);
  // Roadside torch braziers & ruined crypt columns framing the Ash Crypt entry!
  addBrazier(-92, 82, flameVioletMat, false);
  addBrazier(-92, 94, flameVioletMat, false);
  addBrazier(-72, 82, flameGoldMat, false);
  addBrazier(-72, 94, flameGoldMat, false);
  const cryptLight = new THREE.PointLight(0xa97dff, 22, 38, 1.35);
  cryptLight.position.set(cryptX, 7.5, cryptZ);
  group.add(cryptLight);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const px = cryptX + Math.cos(a) * 17.5;
    const pz = cryptZ + Math.sin(a) * 17.5;
    if (px > cryptX + 10 && Math.abs(pz - 88) < 8) continue;
    const h = 6.2 + rand() * 3.8;
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), obsidianMat);
    obelisk.position.set(px, h * 0.5, pz);
    tagAsciiMesh(obelisk, WORLD_BANK.STONE, 0.14, 0.6);
    group.add(obelisk);
    colliders.push({ x: px, z: pz, r: 1.05 });
    if (i % 2 === 0) addBrazier(cryptX + Math.cos(a) * 14.5, cryptZ + Math.sin(a) * 14.5, flameVioletMat, false);
  }
  // Scattered tomb sarcophagi in Ash Crypt wings
  for (const [sx, sz] of [
    [-136, 76],
    [-100, 66],
    [-142, 114],
    [-76, 116],
  ]) {
    const tomb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 1.8), obsidianMat);
    tomb.position.set(sx, 0.62, sz);
    tagAsciiMesh(tomb, WORLD_BANK.STONE, 0.1, 0.5);
    group.add(tomb);
    colliders.push({ x: sx, z: sz, r: 1.5 });
  }

  // 10. SOUTHEAST DIABLO DUNGEON: CLAUSTRO DE LOS MÁRTIRES (x=56..156, z=48..134)
  const cloisterX = 116;
  const cloisterZ = 94;
  addGothicGateArch(88, 44, 0, stoneMat);
  addGothicGateArch(54, 88, Math.PI * 0.5, stoneMat);

  const cloisterRing = new THREE.Mesh(new THREE.RingGeometry(12.5, 14.2, 28), stoneMat);
  cloisterRing.rotation.x = -Math.PI * 0.5;
  cloisterRing.position.set(cloisterX, 0.06, cloisterZ);
  tagAsciiMesh(cloisterRing, WORLD_BANK.STONE, 0.12, 0.5);
  group.add(cloisterRing);
  const cloisterRune = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.3, 24), thornMat);
  cloisterRune.rotation.x = -Math.PI * 0.5;
  cloisterRune.position.set(cloisterX, 0.08, cloisterZ);
  tagAsciiMesh(cloisterRune, WORLD_BANK.EMISSIVE, 0.5, 0.85);
  group.add(cloisterRune);
  addBrazier(92, 82, flameCrimsonMat, false);
  addBrazier(92, 94, flameCrimsonMat, false);
  addBrazier(72, 82, flameGoldMat, false);
  addBrazier(72, 94, flameGoldMat, false);
  const cloisterLight = new THREE.PointLight(0xff5242, 22, 38, 1.35);
  cloisterLight.position.set(cloisterX, 7.5, cloisterZ);
  group.add(cloisterLight);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const px = cloisterX + Math.cos(a) * 17.5;
    const pz = cloisterZ + Math.sin(a) * 17.5;
    if (px < cloisterX - 10 && Math.abs(pz - 88) < 8) continue;
    const h = 6.8 + rand() * 3.8;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, h, 7), stoneMat);
    pillar.position.set(px, h * 0.5, pz);
    tagAsciiMesh(pillar, WORLD_BANK.STONE, 0.12, 0.55);
    group.add(pillar);
    colliders.push({ x: px, z: pz, r: 1.0 });
    if (i % 2 === 0) addBrazier(cloisterX + Math.cos(a) * 14.5, cloisterZ + Math.sin(a) * 14.5, flameCrimsonMat, false);
  }

  // Roadside Ruined Chapel (Cypress East at (30, 96)) & Cemetery Wall (Cypress West at (-32, 82))
  for (const [cx, cz] of [
    [26, 92],
    [35, 92],
    [26, 102],
    [35, 102],
  ]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.8, 1.1), stoneMat);
    p.position.set(cx, 2.4, cz);
    tagAsciiMesh(p, WORLD_BANK.STONE, 0.1, 0.5);
    group.add(p);
    colliders.push({ x: cx, z: cz, r: 0.85 });
  }

  // 11. DENSE GOTHIC CYPRESS FORESTS & CEMETERY CROSSES ACROSS THE GIANT WORLD (Instanced!)
  const treePositions: [number, number, number][] = [];
  // Cypress Road lush framing
  for (let i = 0; i < 150; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (8.5 + rand() * 42);
    const tz = 50 + rand() * 88;
    if (Math.abs(tz - 88) < 7.5) continue;
    if (Math.hypot(tx + 8, tz - 108) < 8 || Math.hypot(tx + 14.5, tz - 106) < 6) continue;
    if (Math.hypot(tx - 31, tz - 96) < 9 || Math.hypot(tx + 32, tz - 80) < 9) continue;
    treePositions.push([tx, tz, 7.6 + rand() * 6.8]);
  }
  // Framing around Crossroads, Calzada Real, Thorn Garden & Martyr Cloister
  for (let i = 0; i < 140; i++) {
    const tx = -152 + rand() * 304;
    const tz = -124 + rand() * 256;
    if (Math.abs(tx) < 15 && tz > -96) continue;
    if (Math.abs(tz - 4) < 12) continue;
    if (Math.abs(tz - 88) < 12) continue;
    if (Math.abs(tx - 88) < 11 || Math.abs(tx + 88) < 11) continue;
    if (Math.hypot(tx, tz - 12) < 22) continue;
    if (Math.hypot(tx, tz + 96) < 28) continue;
    if (Math.hypot(tx + 126, tz + 6) < 25) continue;
    if (Math.hypot(tx - 126, tz + 6) < 25) continue;
    if (Math.hypot(tx + 118, tz - 94) < 23) continue;
    if (Math.hypot(tx - 116, tz - 94) < 23) continue;
    if (Math.hypot(tx + 82, tz + 22) < 14 || Math.hypot(tx - 84, tz - 24) < 14) continue;
    if (tz > 36 && tz < 50 && Math.abs(tx) < 56) continue;
    if (tx < -40 && tz < 44) continue; // Keep Ossuary catacombs mostly bone-bare
    treePositions.push([tx, tz, 7.4 + rand() * 6.4]);
  }

  const cypressFoliage = new THREE.InstancedMesh(new THREE.ConeGeometry(1.75, 7.8, 7), cypressMat, treePositions.length);
  const cypressTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.44, 3.0, 5), trunkMat, treePositions.length);
  treePositions.forEach(([tx, tz, h], idx) => {
    dummy.position.set(tx, h * 0.5 + 1.2, tz);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    const rScale = 0.75 + (h / 12) * 0.6;
    dummy.scale.set(rScale, h / 7.8, rScale);
    dummy.updateMatrix();
    cypressFoliage.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 1.4, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cypressTrunks.setMatrixAt(idx, dummy.matrix);

    if (idx % 2 === 0) colliders.push({ x: tx, z: tz, r: 0.78 });
  });
  cypressFoliage.instanceMatrix.needsUpdate = true;
  cypressTrunks.instanceMatrix.needsUpdate = true;
  tagAsciiMesh(cypressFoliage, WORLD_BANK.CYPRESS, 0.06, 0.35);
  tagAsciiMesh(cypressTrunks, WORLD_BANK.STONE, 0.0, 0.2);
  group.add(cypressFoliage);
  group.add(cypressTrunks);

  // Graveyard Stone Crosses along Cypress Road & Cemetery
  const graveSpots: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const gx = side * (6.2 + rand() * 4.5);
    const gz = 56 + i * 3.1;
    if (Math.abs(gz - 88) < 5 || Math.hypot(gx + 8, gz - 108) < 5) continue;
    graveSpots.push([gx, gz]);
  }
  for (let i = 0; i < 12; i++) {
    graveSpots.push([-38 + rand() * 14, 72 + rand() * 14]);
  }
  const graveV = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 2.0, 0.24), stoneMat, graveSpots.length);
  const graveH = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 0.22, 0.24), stoneMat, graveSpots.length);
  graveSpots.forEach(([gx, gz], idx) => {
    const ry = (rand() - 0.5) * 0.45;
    dummy.position.set(gx, 1.0, gz);
    dummy.rotation.set(0, ry, (rand() - 0.5) * 0.16);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    graveV.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(gx, 1.45, gz);
    dummy.updateMatrix();
    graveH.setMatrixAt(idx, dummy.matrix);
  });
  graveV.instanceMatrix.needsUpdate = true;
  graveH.instanceMatrix.needsUpdate = true;
  tagAsciiMesh(graveV, WORLD_BANK.STONE, 0.04, 0.4);
  tagAsciiMesh(graveH, WORLD_BANK.STONE, 0.04, 0.4);
  group.add(graveV);
  group.add(graveH);

  // 12. 7 PRIE DIEU (RECLINATORIO) SANCTUARIES ACROSS ALL 7 REGIONS!
  const altarPositions: THREE.Vector3[] = ALTAR_LOCATIONS.map((a) => new THREE.Vector3(a.x, 0, a.z));
  const altarGold = new THREE.MeshBasicMaterial({ color: 0xffcc5c });
  let primaryAltarLight!: THREE.PointLight;

  altarPositions.forEach((ap, idx) => {
    const ag = new THREE.Group();
    ag.position.copy(ap);
    const aBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 2.8), stoneMat);
    aBase.position.y = 0.24;
    ag.add(aBase);
    const kneeler = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.38, 0.85), stoneMat);
    kneeler.position.set(0, 1.05, -0.35);
    ag.add(kneeler);
    const statue = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), altarGold);
    statue.position.set(0, 2.42, -0.35);
    ag.add(statue);
    const aHalo = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 6, 18), altarGold);
    aHalo.position.set(0, 2.42, -0.55);
    ag.add(aHalo);

    tagAsciiMesh(aBase, WORLD_BANK.STONE, 0.06, 0.4);
    tagAsciiMesh(kneeler, WORLD_BANK.STONE, 0.08, 0.5);
    tagAsciiMesh(statue, WORLD_BANK.EMISSIVE, 1.0, 1.0);
    tagAsciiMesh(aHalo, WORLD_BANK.EMISSIVE, 1.0, 1.0);
    group.add(ag);

    // Give primary South & Central altars real lights; others radiate via ASCII emissive bloom!
    let aLight: THREE.PointLight | null = null;
    if (idx < 3) {
      aLight = new THREE.PointLight(0xffb84d, 20, 22, 1.45);
      aLight.position.set(ap.x, 3.4, ap.z);
      group.add(aLight);
      if (idx === 0) primaryAltarLight = aLight;
    }
    braziers.push({ light: aLight, flame: statue, baseIntensity: 20, phase: 0.4 + idx * 1.9 });
    colliders.push({ x: ap.x, z: ap.z, r: 1.35 });
  });

  // 13. 8 COLLECTIBLE LORE RELIC SHRINES
  const relicShrines = new Map<string, { group: THREE.Group; light: THREE.PointLight | null }>();
  for (const relic of LORE_RELICS) {
    const rg = new THREE.Group();
    rg.position.set(relic.x, 0, relic.z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.76, 1.3, 6), stoneMat);
    ped.position.y = 0.65;
    rg.add(ped);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(relic.color) })
    );
    orb.position.y = 2.05;
    rg.add(orb);
    tagAsciiMesh(ped, WORLD_BANK.STONE, 0.1, 0.5);
    tagAsciiMesh(orb, WORLD_BANK.EMISSIVE, 1.0, 1.0);
    group.add(rg);
    braziers.push({ light: null, flame: orb, baseIntensity: 14, phase: relic.x * 0.25 });
    relicShrines.set(relic.id, { group: rg, light: null });
  }

  // 14. 8 DIABLO-STYLE COFRES DEL MILAGRO (LOOT CHESTS!)
  const chestMeshes = new Map<string, { group: THREE.Group; lid: THREE.Mesh; glow: THREE.Mesh }>();
  for (const chest of DIABLO_CHESTS) {
    const cg = new THREE.Group();
    cg.position.set(chest.x, 0, chest.z);

    const bodyColor = chest.tier === 'cursed' ? 0x693480 : chest.tier === 'gilded' ? 0xc49235 : 0x855a36;
    const chestMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.55,
      emissive: bodyColor,
      emissiveIntensity: 0.48,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 1.15), chestMat);
    base.position.y = 0.46;
    cg.add(base);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.42, 1.2), goldInlayMat);
    lid.position.set(0, 1.08, 0);
    cg.add(lid);

    const glowCol = chest.tier === 'cursed' ? 0xd09cff : 0xffe066;
    const glow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: glowCol })
    );
    glow.position.set(0, 1.95, 0);
    cg.add(glow);

    tagAsciiMesh(base, WORLD_BANK.STONE, 0.14, 0.55);
    tagAsciiMesh(lid, WORLD_BANK.EMISSIVE, 0.55, 0.85);
    tagAsciiMesh(glow, WORLD_BANK.EMISSIVE, 1.0, 1.0);
    group.add(cg);

    braziers.push({ light: null, flame: glow, baseIntensity: 14, phase: chest.x * 0.15 + chest.z * 0.11 });
    colliders.push({ x: chest.x, z: chest.z, r: 1.0 });
    chestMeshes.set(chest.id, { group: cg, lid, glow });
  }

  // 15. 5 DIABLO-STYLE ALTARES DE BENDICIÓN (BUFF SHRINES!)
  const shrineMeshes = new Map<string, { group: THREE.Group; crystal: THREE.Mesh }>();
  for (const sh of DIABLO_SHRINES) {
    const sg = new THREE.Group();
    sg.position.set(sh.x, 0, sh.z);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 2.2, 6), darkStoneMat);
    pillar.position.y = 1.1;
    sg.add(pillar);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(sh.color) })
    );
    crystal.position.y = 3.1;
    sg.add(crystal);

    tagAsciiMesh(pillar, WORLD_BANK.STONE, 0.1, 0.55);
    tagAsciiMesh(crystal, WORLD_BANK.EMISSIVE, 1.0, 1.0);
    group.add(sg);

    braziers.push({ light: null, flame: crystal, baseIntensity: 18, phase: sh.x * 0.2 });
    colliders.push({ x: sh.x, z: sh.z, r: 0.95 });
    shrineMeshes.set(sh.id, { group: sg, crystal });
  }

  return {
    group,
    braziers,
    altarLight: primaryAltarLight,
    altarPos: altarPositions[0],
    altarPositions,
    relicShrines,
    chestMeshes,
    shrineMeshes,
    colliders,
    waterMesh,
  };
}
