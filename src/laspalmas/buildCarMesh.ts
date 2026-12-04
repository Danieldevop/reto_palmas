import * as THREE from 'three';
import {
  createBbsCenterCapTexture,
  createBmwKidneyGrilleTexture,
  createBmwRoundelTexture,
  createBrakeRotorTexture,
  createCarbonWeaveTexture,
  createCarLiveryTexture,
  createContactShadowTexture,
  createE46HeadlightTexture,
  createE46HoodLouverTexture,
  createGrilleTexture,
  createHeadlightTexture,
  createLicensePlateTexture,
  createTaillightTexture,
  createTireSidewallTexture,
} from './proceduralTextures';
import type { StanceSetup } from '../types';

export type CarBodyStyle = 'm3_gtr' | 'coupe' | 'supercar' | 'sedan';

export interface CarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: {
    fl: THREE.Group;
    fr: THREE.Group;
    rl: THREE.Group;
    rr: THREE.Group;
    spinMeshes: THREE.Object3D[];
  };
  hoodMesh: THREE.Mesh;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  headlights: THREE.Mesh[];
  taillightsMat: THREE.MeshStandardMaterial;
  nosFlames: THREE.Mesh[];
  headlightSpot?: THREE.SpotLight;
  headlightTarget?: THREE.Object3D;
  underglow?: THREE.PointLight;
  disposables: { dispose: () => void }[];
}

interface BodyStation {
  z: number;
  yBot: number;
  wBot: number;
  yMid: number;
  wMid: number;
  yBelt: number;
  wBelt: number;
  yRoof: number;
  wRoof: number;
  crown: number;
  archLift: number;
}

const HULL_Z_MIN = -2.30;
const HULL_Z_MAX = 2.35;

function getStations(style: CarBodyStyle): BodyStation[] {
  const isWide = style === 'm3_gtr' || style === 'supercar';
  const isSedan = style === 'sedan';
  const wScale = style === 'm3_gtr' ? 1.06 : isWide ? 1.05 : isSedan ? 0.92 : 1.0;
  const roofDrop = style === 'supercar' ? -0.07 : isSedan ? 0.06 : 0;

  return [
    { z: 2.35, yBot: 0.16, wBot: 0.79 * wScale, yMid: 0.34, wMid: 0.85 * wScale, yBelt: 0.56, wBelt: 0.79 * wScale, yRoof: 0.62, wRoof: 0.56, crown: 0.03, archLift: 0 },
    { z: 2.18, yBot: 0.15, wBot: 0.93 * wScale, yMid: 0.42, wMid: 0.97 * wScale, yBelt: 0.66, wBelt: 0.90 * wScale, yRoof: 0.72, wRoof: 0.66, crown: 0.04, archLift: 0 },
    { z: 1.82, yBot: 0.16, wBot: 0.98 * wScale, yMid: 0.48, wMid: 1.03 * wScale, yBelt: 0.73, wBelt: 0.96 * wScale, yRoof: 0.80, wRoof: 0.72, crown: 0.05, archLift: 0.12 },
    { z: 1.42, yBot: 0.18, wBot: 1.04 * wScale, yMid: 0.53, wMid: 1.08 * wScale, yBelt: 0.78, wBelt: 0.99 * wScale, yRoof: 0.84, wRoof: 0.74, crown: 0.05, archLift: 0.55 },
    { z: 1.02, yBot: 0.16, wBot: 1.00 * wScale, yMid: 0.50, wMid: 1.04 * wScale, yBelt: 0.81, wBelt: 0.96 * wScale, yRoof: 0.87, wRoof: 0.74, crown: 0.04, archLift: 0.14 },
    { z: 0.72, yBot: 0.16, wBot: 0.96 * wScale, yMid: 0.50, wMid: 1.00 * wScale, yBelt: 0.83, wBelt: 0.93 * wScale, yRoof: 0.89, wRoof: 0.73, crown: 0.03, archLift: 0 },
    { z: 0.30, yBot: 0.16, wBot: 0.96 * wScale, yMid: 0.52, wMid: 0.99 * wScale, yBelt: 0.85, wBelt: 0.92 * wScale, yRoof: 1.24 + roofDrop, wRoof: 0.65, crown: 0.04, archLift: 0 },
    { z: -0.18, yBot: 0.16, wBot: 0.97 * wScale, yMid: 0.53, wMid: 1.00 * wScale, yBelt: 0.87, wBelt: 0.93 * wScale, yRoof: 1.29 + roofDrop, wRoof: 0.64, crown: 0.04, archLift: 0 },
    { z: -0.68, yBot: 0.16, wBot: 0.99 * wScale, yMid: 0.54, wMid: 1.02 * wScale, yBelt: 0.89, wBelt: 0.95 * wScale, yRoof: 1.23 + roofDrop * 0.8, wRoof: 0.65, crown: 0.04, archLift: 0 },
    { z: -1.04, yBot: 0.16, wBot: 1.02 * wScale, yMid: 0.56, wMid: 1.06 * wScale, yBelt: 0.91, wBelt: 0.99 * wScale, yRoof: 0.96, wRoof: 0.74, crown: 0.03, archLift: 0.15 },
    { z: -1.36, yBot: 0.18, wBot: 1.05 * wScale, yMid: 0.58, wMid: 1.09 * wScale, yBelt: 0.93, wBelt: 1.01 * wScale, yRoof: 0.95, wRoof: 0.75, crown: 0.03, archLift: 0.56 },
    { z: -1.72, yBot: 0.19, wBot: 1.01 * wScale, yMid: 0.56, wMid: 1.05 * wScale, yBelt: 0.92, wBelt: 0.97 * wScale, yRoof: 0.94, wRoof: 0.74, crown: 0.02, archLift: 0.14 },
    { z: -2.14, yBot: 0.22, wBot: 0.93 * wScale, yMid: 0.54, wMid: 0.97 * wScale, yBelt: 0.89, wBelt: 0.89 * wScale, yRoof: 0.91, wRoof: 0.68, crown: 0.02, archLift: 0 },
    { z: -2.30, yBot: 0.27, wBot: 0.83 * wScale, yMid: 0.52, wMid: 0.87 * wScale, yBelt: 0.84, wBelt: 0.80 * wScale, yRoof: 0.86, wRoof: 0.58, crown: 0.01, archLift: 0 },
  ];
}

function buildLoftedCarBody(style: CarBodyStyle): THREE.BufferGeometry {
  const stations = getStations(style);
  const ringPts = 13;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let sIdx = 0; sIdx < stations.length; sIdx++) {
    const st = stations[sIdx];
    const outerBotY = st.yBot + st.archLift;
    const midY = Math.max(outerBotY + 0.08, st.yMid);

    const ring: [number, number][] = [
      [-st.wBot * 0.86, outerBotY - 0.03],
      [-st.wBot, outerBotY + 0.04],
      [-st.wMid, midY],
      [-st.wBelt, st.yBelt],
      [-st.wRoof * 1.04, (st.yBelt + st.yRoof) * 0.52],
      [-st.wRoof * 0.55, st.yRoof + st.crown * 0.55],
      [0, st.yRoof + st.crown],
      [st.wRoof * 0.55, st.yRoof + st.crown * 0.55],
      [st.wRoof * 1.04, (st.yBelt + st.yRoof) * 0.52],
      [st.wBelt, st.yBelt],
      [st.wMid, midY],
      [st.wBot, outerBotY + 0.04],
      [st.wBot * 0.86, outerBotY - 0.03],
    ];

    const v = 1.0 - (st.z - HULL_Z_MIN) / (HULL_Z_MAX - HULL_Z_MIN);
    for (let r = 0; r < ringPts; r++) {
      const [x, y] = ring[r];
      positions.push(x, y, st.z);
      uvs.push(r / (ringPts - 1), 1.0 - v);
    }
  }

  for (let sIdx = 0; sIdx < stations.length - 1; sIdx++) {
    const row0 = sIdx * ringPts;
    const row1 = (sIdx + 1) * ringPts;
    for (let r = 0; r < ringPts - 1; r++) {
      const a = row0 + r;
      const b = row0 + r + 1;
      const c = row1 + r;
      const d = row1 + r + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const frontCenterIdx = positions.length / 3;
  positions.push(0, 0.36, 2.36);
  uvs.push(0.5, 0.98);
  for (let r = 0; r < ringPts - 1; r++) {
    indices.push(frontCenterIdx, r + 1, r);
  }

  const rearCenterIdx = positions.length / 3;
  positions.push(0, 0.52, -2.31);
  uvs.push(0.5, 0.02);
  const lastRow = (stations.length - 1) * ringPts;
  for (let r = 0; r < ringPts - 1; r++) {
    indices.push(rearCenterIdx, lastRow + r, lastRow + r + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGreenhouseGlassGeometry(style: CarBodyStyle): THREE.BufferGeometry {
  const roofDrop = style === 'supercar' ? -0.07 : style === 'sedan' ? 0.06 : 0;
  const glassStations = [
    { z: 0.70, yBelt: 0.84, wBelt: 0.87, yRoof: 0.91, wRoof: 0.71 },
    { z: 0.30, yBelt: 0.86, wBelt: 0.89, yRoof: 1.24 + roofDrop, wRoof: 0.65 },
    { z: -0.18, yBelt: 0.88, wBelt: 0.90, yRoof: 1.29 + roofDrop, wRoof: 0.64 },
    { z: -0.68, yBelt: 0.90, wBelt: 0.92, yRoof: 1.23 + roofDrop * 0.8, wRoof: 0.65 },
    { z: -1.02, yBelt: 0.92, wBelt: 0.92, yRoof: 0.97, wRoof: 0.72 },
  ];

  const ringPts = 7;
  const positions: number[] = [];
  const indices: number[] = [];

  for (const st of glassStations) {
    const ring: [number, number][] = [
      [-st.wBelt, st.yBelt],
      [-st.wRoof * 1.03, (st.yBelt + st.yRoof) * 0.52],
      [-st.wRoof * 0.56, st.yRoof + 0.015],
      [0, st.yRoof + 0.032],
      [st.wRoof * 0.56, st.yRoof + 0.015],
      [st.wRoof * 1.03, (st.yBelt + st.yRoof) * 0.52],
      [st.wBelt, st.yBelt],
    ];
    for (const [x, y] of ring) {
      positions.push(x, y, st.z);
    }
  }

  for (let s = 0; s < glassStations.length - 1; s++) {
    const r0 = s * ringPts;
    const r1 = (s + 1) * ringPts;
    for (let r = 0; r < ringPts - 1; r++) {
      indices.push(r0 + r, r0 + r + 1, r1 + r, r0 + r + 1, r1 + r + 1, r1 + r);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Aligns BoxGeometry UVs with the lofted hull's world UV coordinates so hood/roof/doors
 * inherit the exact livery wrap without miniature box-face repetition.
 */
function remapTopPanelUvToHull(
  geo: THREE.BufferGeometry,
  halfW: number,
  uMin: number,
  uMax: number,
  centerZ: number,
) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const u = THREE.MathUtils.lerp(uMin, uMax, (lx + halfW) / (halfW * 2));
    const worldZ = centerZ + lz;
    const v = THREE.MathUtils.clamp((worldZ - HULL_Z_MIN) / (HULL_Z_MAX - HULL_Z_MIN), 0.01, 0.99);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function remapSidePanelUvToHull(
  geo: THREE.BufferGeometry,
  halfH: number,
  uBot: number,
  uTop: number,
  centerZ: number,
) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ly = pos.getY(i);
    const lz = pos.getZ(i);
    const u = THREE.MathUtils.lerp(uBot, uTop, (ly + halfH) / (halfH * 2));
    const worldZ = centerZ + lz;
    const v = THREE.MathUtils.clamp((worldZ - HULL_Z_MIN) / (HULL_Z_MAX - HULL_Z_MIN), 0.01, 0.99);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

export function buildCarMesh(options: {
  colorHex: string;
  plateText?: string;
  maxAnisotropy: number;
  isPlayer: boolean;
  stance?: StanceSetup;
  stanceEnabled?: boolean;
  bodyStyle?: CarBodyStyle;
}): CarRig {
  const { colorHex, plateText, maxAnisotropy, isPlayer, stance, stanceEnabled, bodyStyle } = options;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const disposables: { dispose: () => void }[] = [];

  const resolvedStyle: CarBodyStyle =
    bodyStyle ??
    (colorHex === 'mw_gtr'
      ? 'm3_gtr'
      : colorHex === 'mw_webster' || colorHex === 'mw_jv' || colorHex === 'mw_baron' || colorHex === 'mw_ronnie'
        ? 'supercar'
        : isPlayer
          ? 'coupe'
          : 'coupe');

  const isM3Gtr = resolvedStyle === 'm3_gtr';
  const isLivery = colorHex.startsWith('mw_');
  const resolvedGlowColor =
    colorHex === 'mw_gtr'
      ? '#3b82f6'
      : colorHex === 'mw_jv'
        ? '#22c55e'
        : colorHex === 'mw_baron' || colorHex === 'mw_razor' || colorHex === 'mw_izzy'
          ? '#ef4444'
          : colorHex === 'mw_webster'
            ? '#f59e0b'
            : colorHex;

  const liveryTex = createCarLiveryTexture(colorHex, maxAnisotropy);
  const carbonTex = createCarbonWeaveTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  const headlightTex = isM3Gtr
    ? createE46HeadlightTexture(maxAnisotropy)
    : createHeadlightTexture(maxAnisotropy);
  const taillightTex = createTaillightTexture(maxAnisotropy);
  const grilleTex = createGrilleTexture(maxAnisotropy);
  const kidneyTex = createBmwKidneyGrilleTexture(maxAnisotropy);
  const hoodLouverTex = createE46HoodLouverTexture(maxAnisotropy);
  const roundelTex = createBmwRoundelTexture(maxAnisotropy);
  const rotorTex = createBrakeRotorTexture(maxAnisotropy);
  const bbsCenterTex = createBbsCenterCapTexture(maxAnisotropy);
  const tireTex = createTireSidewallTexture(maxAnisotropy);
  disposables.push(
    liveryTex,
    carbonTex,
    shadowTex,
    headlightTex,
    taillightTex,
    grilleTex,
    kidneyTex,
    hoodLouverTex,
    roundelTex,
    rotorTex,
    bbsCenterTex,
    tireTex,
  );

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: liveryTex,
    metalness: isLivery ? 0.68 : 0.72,
    roughness: 0.20,
    clearcoat: 0.96,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.98,
  });

  // Solid metallic silver alloy/paint for M3 GTR splitter, mirrors, and silver GT wing blade
  const gtrSilverMat = new THREE.MeshPhysicalMaterial({
    color: colorHex === 'mw_gtr' ? 0xd2d8e0 : 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.19,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.95,
  });

  const trimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f1115,
    metalness: 0.35,
    roughness: 0.60,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonTex,
    metalness: 0.38,
    roughness: 0.32,
    clearcoat: 0.78,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.85,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: isM3Gtr ? 0x101824 : 0x090f17,
    metalness: 0.12,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.38,
    opacity: isM3Gtr ? 0.56 : 0.92,
    transparent: true,
    depthWrite: !isM3Gtr,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: colorHex === 'mw_ronnie' ? 0xd4d4d8 : 0xdde3ec,
    metalness: 0.92,
    roughness: 0.15,
    envMapIntensity: 1.15,
  });

  const bbsCenterMat = new THREE.MeshStandardMaterial({
    map: bbsCenterTex,
    metalness: 0.90,
    roughness: 0.18,
    envMapIntensity: 1.1,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.55,
    roughness: 0.25,
  });

  const seatRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.72,
    metalness: 0.08,
  });

  const rotorMat = new THREE.MeshStandardMaterial({
    map: rotorTex,
    metalness: 0.88,
    roughness: 0.26,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    map: tireTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.04,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    map: headlightTex,
    emissive: 0xbae6fd,
    emissiveMap: headlightTex,
    emissiveIntensity: isPlayer ? 1.55 : 1.05,
    roughness: 0.14,
  });

  const taillightsMat = new THREE.MeshStandardMaterial({
    map: taillightTex,
    emissive: 0xef4444,
    emissiveMap: taillightTex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  const grilleMat = new THREE.MeshStandardMaterial({
    map: grilleTex,
    metalness: 0.55,
    roughness: 0.4,
  });

  const kidneyMat = new THREE.MeshStandardMaterial({
    map: kidneyTex,
    metalness: 0.82,
    roughness: 0.18,
  });

  const hoodLouverMat = new THREE.MeshStandardMaterial({
    map: hoodLouverTex,
    metalness: 0.35,
    roughness: 0.42,
  });

  const roundelMat = new THREE.MeshStandardMaterial({
    map: roundelTex,
    metalness: 0.45,
    roughness: 0.2,
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  disposables.push(
    paintMat,
    gtrSilverMat,
    trimDarkMat,
    carbonMat,
    glassMat,
    rimMat,
    bbsCenterMat,
    caliperMat,
    seatRedMat,
    rotorMat,
    tireMat,
    headlightMat,
    taillightsMat,
    grilleMat,
    kidneyMat,
    hoodLouverMat,
    roundelMat,
    flameMat,
    contactShadowMat,
  );

  // 0. Grounded Contact Shadow Quad
  const shadowQuadGeo = new THREE.PlaneGeometry(2.85, 5.45);
  shadowQuadGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(shadowQuadGeo, contactShadowMat);
  contactShadow.position.set(0, 0.025, 0);
  root.add(contactShadow);
  disposables.push(shadowQuadGeo);

  // 1. High-Poly Parametric Lofted Body Shell
  const hullGeo = buildLoftedCarBody(resolvedStyle);
  const hullMesh = new THREE.Mesh(hullGeo, paintMat);
  hullMesh.castShadow = isPlayer;
  hullMesh.receiveShadow = true;
  bodyGroup.add(hullMesh);
  disposables.push(hullGeo);

  // 2. Dark Inner Wheel-Well Liners
  const wellGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.44, 16, 1, false, 0, Math.PI);
  wellGeo.rotateZ(Math.PI / 2);
  wellGeo.rotateY(Math.PI / 2);
  [
    [-0.84, 1.42],
    [0.84, 1.42],
    [-0.86, -1.36],
    [0.86, -1.36],
  ].forEach(([wx, wz]) => {
    const well = new THREE.Mesh(wellGeo, trimDarkMat);
    well.position.set(wx, 0.37, wz);
    bodyGroup.add(well);
  });
  disposables.push(wellGeo);

  // 3. Race Cabin Interior (visible through M3 GTR semi-transparent windows: red bucket seat + roll cage)
  const roofDrop = resolvedStyle === 'supercar' ? -0.07 : resolvedStyle === 'sedan' ? 0.06 : 0;
  if (isM3Gtr) {
    const cabinFloorGeo = new THREE.BoxGeometry(1.42, 0.08, 1.38);
    const cabinFloor = new THREE.Mesh(cabinFloorGeo, trimDarkMat);
    cabinFloor.position.set(0, 0.56, -0.18);

    const dashGeo = new THREE.BoxGeometry(1.44, 0.24, 0.34);
    const dash = new THREE.Mesh(dashGeo, trimDarkMat);
    dash.position.set(0, 0.78, 0.42);

    const steerGeo = new THREE.TorusGeometry(0.14, 0.022, 8, 16);
    const steerWheel = new THREE.Mesh(steerGeo, trimDarkMat);
    steerWheel.position.set(-0.34, 0.87, 0.22);
    steerWheel.rotation.x = -0.35;

    // Red racing bucket seat + headrest + bolsters
    const seatBaseGeo = new THREE.BoxGeometry(0.36, 0.14, 0.42);
    const seatBackGeo = new THREE.BoxGeometry(0.36, 0.54, 0.11);
    const seatBase = new THREE.Mesh(seatBaseGeo, seatRedMat);
    seatBase.position.set(-0.34, 0.68, -0.14);
    const seatBack = new THREE.Mesh(seatBackGeo, seatRedMat);
    seatBack.position.set(-0.34, 0.94, -0.34);
    seatBack.rotation.x = -0.18;

    // Tubular roll-cage hoop & cross brace
    const cageVertGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8);
    const cageTopGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.12, 8);
    cageTopGeo.rotateZ(Math.PI / 2);
    const cageDiagGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.15, 8);
    const cageL = new THREE.Mesh(cageVertGeo, trimDarkMat);
    cageL.position.set(-0.56, 0.96, -0.48);
    const cageR = new THREE.Mesh(cageVertGeo, trimDarkMat);
    cageR.position.set(0.56, 0.96, -0.48);
    const cageTop = new THREE.Mesh(cageTopGeo, trimDarkMat);
    cageTop.position.set(0, 1.22, -0.48);
    const cageDiag = new THREE.Mesh(cageDiagGeo, trimDarkMat);
    cageDiag.position.set(0, 0.96, -0.48);
    cageDiag.rotation.z = 1.08;

    bodyGroup.add(cabinFloor, dash, steerWheel, seatBase, seatBack, cageL, cageR, cageTop, cageDiag);
    disposables.push(cabinFloorGeo, dashGeo, steerGeo, seatBaseGeo, seatBackGeo, cageVertGeo, cageTopGeo, cageDiagGeo);
  }

  // 4. Flush Curved Greenhouse Glass + Roof Cap + Pillars (+ Lexan hatch & quarter hole on M3 GTR)
  const glassGeo = buildGreenhouseGlassGeometry(resolvedStyle);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.renderOrder = 2;
  bodyGroup.add(glassMesh);
  disposables.push(glassGeo);

  const roofCapGeo = new THREE.BoxGeometry(1.18, 0.035, 0.88);
  remapTopPanelUvToHull(roofCapGeo, 0.59, 0.42, 0.58, -0.22);
  const roofCap = new THREE.Mesh(roofCapGeo, paintMat);
  roofCap.position.set(0, 1.31 + roofDrop, -0.22);
  bodyGroup.add(roofCap);
  disposables.push(roofCapGeo);

  // Roof intake scoop on street-tuned blacklists (M3 GTR keeps clean race coupe roof matching photo)
  if (resolvedStyle !== 'sedan' && !isM3Gtr) {
    const scoopGeo = new THREE.BoxGeometry(0.36, 0.08, 0.44);
    const scoop = new THREE.Mesh(scoopGeo, carbonMat);
    scoop.position.set(0, 1.35 + roofDrop, -0.14);
    const scoopHoleGeo = new THREE.BoxGeometry(0.26, 0.05, 0.04);
    const scoopHole = new THREE.Mesh(scoopHoleGeo, trimDarkMat);
    scoopHole.position.set(0, 1.35 + roofDrop, 0.08);
    bodyGroup.add(scoop, scoopHole);
    disposables.push(scoopGeo, scoopHoleGeo);
  }

  const bPillarGeo = new THREE.BoxGeometry(0.04, 0.38, 0.11);
  const bpL = new THREE.Mesh(bPillarGeo, trimDarkMat);
  bpL.position.set(-0.77, 1.09 + roofDrop * 0.7, -0.24);
  bpL.rotation.z = -0.52;
  const bpR = new THREE.Mesh(bPillarGeo, trimDarkMat);
  bpR.position.set(0.77, 1.09 + roofDrop * 0.7, -0.24);
  bpR.rotation.z = 0.52;
  bodyGroup.add(bpL, bpR);
  disposables.push(bPillarGeo);

  if (isM3Gtr) {
    // Lexan sliding window hatch frame on front side windows
    const hatchTopGeo = new THREE.BoxGeometry(0.015, 0.022, 0.34);
    const hatchSideGeo = new THREE.BoxGeometry(0.015, 0.16, 0.018);
    [-1, 1].forEach((side) => {
      const hatchGroup = new THREE.Group();
      hatchGroup.position.set(side * 0.795, 1.04, 0.05);
      hatchGroup.rotation.z = side * 0.52;
      const ht = new THREE.Mesh(hatchTopGeo, rimMat);
      ht.position.set(0, 0.07, 0);
      const hb = new THREE.Mesh(hatchTopGeo, rimMat);
      hb.position.set(0, -0.07, 0);
      const hf = new THREE.Mesh(hatchSideGeo, rimMat);
      hf.position.set(0, 0, 0.16);
      const hr = new THREE.Mesh(hatchSideGeo, rimMat);
      hr.position.set(0, 0, -0.16);
      hatchGroup.add(ht, hb, hf, hr);
      bodyGroup.add(hatchGroup);
    });

    // Circular black NACA vent cutout on rear quarter windows
    const qHoleGeo = new THREE.CircleGeometry(0.068, 18);
    const qHoleL = new THREE.Mesh(qHoleGeo, trimDarkMat);
    qHoleL.position.set(-0.815, 1.02, -0.56);
    qHoleL.rotation.y = -Math.PI / 2;
    qHoleL.rotation.x = -0.45;
    const qHoleR = new THREE.Mesh(qHoleGeo, trimDarkMat);
    qHoleR.position.set(0.815, 1.02, -0.56);
    qHoleR.rotation.y = Math.PI / 2;
    qHoleR.rotation.x = -0.45;
    bodyGroup.add(qHoleL, qHoleR);
    disposables.push(hatchTopGeo, hatchSideGeo, qHoleGeo);
  }

  // 5. Vented Power-Dome Hood (hinges on 'O')
  const hoodGeo = new THREE.BoxGeometry(1.18, 0.035, 1.15);
  remapTopPanelUvToHull(hoodGeo, 0.59, 0.35, 0.65, 1.40);
  const hoodMesh = new THREE.Mesh(
    hoodGeo,
    isLivery || resolvedStyle === 'sedan' ? paintMat : isPlayer ? carbonMat : paintMat,
  );
  hoodMesh.position.set(0, 0.84, 1.40);
  hoodMesh.rotation.x = 0.11;

  if (isM3Gtr) {
    // Central GTR raised power dome + dual 6-slat angled carbon heat-extractor louvers + hood pins
    const bulgeGeo = new THREE.BoxGeometry(0.46, 0.032, 0.84);
    remapTopPanelUvToHull(bulgeGeo, 0.23, 0.44, 0.56, 1.38);
    const bulge = new THREE.Mesh(bulgeGeo, paintMat);
    bulge.position.set(0, 0.022, -0.02);

    const louverGeo = new THREE.BoxGeometry(0.28, 0.016, 0.46);
    const louverL = new THREE.Mesh(louverGeo, hoodLouverMat);
    louverL.position.set(-0.37, 0.018, 0.06);
    louverL.rotation.y = 0.08;
    const louverR = new THREE.Mesh(louverGeo, hoodLouverMat);
    louverR.position.set(0.37, 0.018, 0.06);
    louverR.rotation.y = -0.08;

    const pinGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.012, 10);
    const pinL = new THREE.Mesh(pinGeo, rimMat);
    pinL.position.set(-0.42, 0.022, 0.48);
    const pinR = new THREE.Mesh(pinGeo, rimMat);
    pinR.position.set(0.42, 0.022, 0.48);

    // BMW Roundel centered on front hood nose
    const roundelGeo = new THREE.CircleGeometry(0.056, 20);
    roundelGeo.rotateX(-Math.PI / 2);
    const roundel = new THREE.Mesh(roundelGeo, roundelMat);
    roundel.position.set(0, 0.024, 0.52);

    hoodMesh.add(bulge, louverL, louverR, pinL, pinR, roundel);
    disposables.push(bulgeGeo, louverGeo, pinGeo, roundelGeo);
  } else {
    const ventGeo = new THREE.BoxGeometry(0.38, 0.03, 0.34);
    const ventL = new THREE.Mesh(ventGeo, trimDarkMat);
    ventL.position.set(-0.30, 0.02, 0.08);
    const ventR = new THREE.Mesh(ventGeo, trimDarkMat);
    ventR.position.set(0.30, 0.02, 0.08);
    hoodMesh.add(ventL, ventR);
    disposables.push(ventGeo);
  }
  bodyGroup.add(hoodMesh);
  disposables.push(hoodGeo);

  // 6. Door Blades (UV-aligned), Mirrors, Side Skirts & M3 Fender Gill
  const doorGeo = new THREE.BoxGeometry(0.04, 0.34, 1.16);
  const doorGeoL = doorGeo.clone();
  remapSidePanelUvToHull(doorGeoL, 0.17, 0.13, 0.23, -0.05);
  const leftDoor = new THREE.Mesh(doorGeoL, paintMat);
  leftDoor.position.set(-0.975, 0.58, -0.05);

  const doorGeoR = doorGeo.clone();
  remapSidePanelUvToHull(doorGeoR, 0.17, 0.87, 0.77, -0.05);
  const rightDoor = new THREE.Mesh(doorGeoR, paintMat);
  rightDoor.position.set(0.975, 0.58, -0.05);
  bodyGroup.add(leftDoor, rightDoor);
  disposables.push(doorGeo, doorGeoL, doorGeoR);

  const mirrorGeo = new THREE.BoxGeometry(0.22, 0.10, 0.14);
  const mirrorMat = isM3Gtr ? gtrSilverMat : resolvedStyle === 'sedan' ? paintMat : carbonMat;
  const mirrorL = new THREE.Mesh(mirrorGeo, mirrorMat);
  mirrorL.position.set(-0.94, 0.91, 0.44);
  const mirrorR = new THREE.Mesh(mirrorGeo, mirrorMat);
  mirrorR.position.set(0.94, 0.91, 0.44);
  bodyGroup.add(mirrorL, mirrorR);

  if (isM3Gtr) {
    const gillBaseGeo = new THREE.BoxGeometry(0.025, 0.075, 0.18);
    const gillBarGeo = new THREE.BoxGeometry(0.032, 0.022, 0.21);
    [-1, 1].forEach((side) => {
      const gill = new THREE.Mesh(gillBaseGeo, trimDarkMat);
      gill.position.set(side * 1.035, 0.68, 0.89);
      const bar = new THREE.Mesh(gillBarGeo, rimMat);
      bar.position.set(side * 1.038, 0.68, 0.89);
      bodyGroup.add(gill, bar);
    });
    disposables.push(gillBaseGeo, gillBarGeo);
  }

  const skirtGeo = new THREE.BoxGeometry(0.11, 0.075, 2.02);
  const skirtMat = isM3Gtr ? gtrSilverMat : carbonMat;
  const skirtL = new THREE.Mesh(skirtGeo, skirtMat);
  skirtL.position.set(-1.00, 0.17, 0.02);
  const skirtR = new THREE.Mesh(skirtGeo, skirtMat);
  skirtR.position.set(1.00, 0.17, 0.02);
  bodyGroup.add(skirtL, skirtR);
  disposables.push(mirrorGeo, skirtGeo);

  // 7. Aggressive 3-Intake GTR Front Bumper + Lower Splitter Wings & Twin Chrome Kidney Grilles
  if (isM3Gtr) {
    // Silver sculpted wrap-around GTR splitter wings + dark central recessed undertray
    const splitterWingGeo = new THREE.BoxGeometry(0.56, 0.065, 0.38);
    const spWingL = new THREE.Mesh(splitterWingGeo, gtrSilverMat);
    spWingL.position.set(-0.72, 0.145, 2.30);
    const spWingR = new THREE.Mesh(splitterWingGeo, gtrSilverMat);
    spWingR.position.set(0.72, 0.145, 2.30);
    const spCenterGeo = new THREE.BoxGeometry(0.92, 0.04, 0.32);
    const spCenter = new THREE.Mesh(spCenterGeo, trimDarkMat);
    spCenter.position.set(0, 0.14, 2.31);

    const grilleGeo = new THREE.BoxGeometry(0.88, 0.21, 0.07);
    const centerIntake = new THREE.Mesh(grilleGeo, grilleMat);
    centerIntake.position.set(0, 0.32, 2.355);

    const sideDuctGeo = new THREE.BoxGeometry(0.32, 0.18, 0.07);
    const sideDuctL = new THREE.Mesh(sideDuctGeo, grilleMat);
    sideDuctL.position.set(-0.68, 0.31, 2.29);
    sideDuctL.rotation.y = -0.24;
    const sideDuctR = new THREE.Mesh(sideDuctGeo, grilleMat);
    sideDuctR.position.set(0.68, 0.31, 2.29);
    sideDuctR.rotation.y = 0.24;

    // Twin chrome-bezel BMW E46 kidney grilles
    const kidneyGeo = new THREE.BoxGeometry(0.30, 0.15, 0.06);
    const kidneyL = new THREE.Mesh(kidneyGeo, kidneyMat);
    kidneyL.position.set(-0.17, 0.565, 2.355);
    const kidneyR = new THREE.Mesh(kidneyGeo, kidneyMat);
    kidneyR.position.set(0.17, 0.565, 2.355);

    bodyGroup.add(spWingL, spWingR, spCenter, centerIntake, sideDuctL, sideDuctR, kidneyL, kidneyR);
    disposables.push(splitterWingGeo, spCenterGeo, grilleGeo, sideDuctGeo, kidneyGeo);
  } else {
    const splitterGeo = new THREE.BoxGeometry(1.92, 0.05, 0.38);
    const splitter = new THREE.Mesh(splitterGeo, carbonMat);
    splitter.position.set(0, 0.16, 2.27);

    const grilleGeo = new THREE.BoxGeometry(1.02, 0.22, 0.08);
    const centerIntake = new THREE.Mesh(grilleGeo, grilleMat);
    centerIntake.position.set(0, 0.33, 2.35);

    const sideDuctGeo = new THREE.BoxGeometry(0.32, 0.18, 0.08);
    const sideDuctL = new THREE.Mesh(sideDuctGeo, grilleMat);
    sideDuctL.position.set(-0.68, 0.32, 2.28);
    sideDuctL.rotation.y = -0.24;
    const sideDuctR = new THREE.Mesh(sideDuctGeo, grilleMat);
    sideDuctR.position.set(0.68, 0.32, 2.28);
    sideDuctR.rotation.y = 0.24;

    const upperGrilleGeo = new THREE.BoxGeometry(0.42, 0.14, 0.08);
    const upperG1 = new THREE.Mesh(upperGrilleGeo, grilleMat);
    upperG1.position.set(-0.24, 0.55, 2.35);
    const upperG2 = new THREE.Mesh(upperGrilleGeo, grilleMat);
    upperG2.position.set(0.24, 0.55, 2.35);
    bodyGroup.add(splitter, centerIntake, sideDuctL, sideDuctR, upperG1, upperG2);
    disposables.push(splitterGeo, grilleGeo, sideDuctGeo, upperGrilleGeo);
  }

  // 8. Rear Diffuser + Corner Brake Vents + Tall GT Wing
  const diffuserGeo = new THREE.BoxGeometry(1.62, 0.19, 0.18);
  const diffuser = new THREE.Mesh(diffuserGeo, carbonMat);
  diffuser.position.set(0, 0.24, -2.28);
  bodyGroup.add(diffuser);
  disposables.push(diffuserGeo);

  const strakeGeo = new THREE.BoxGeometry(0.032, 0.17, 0.23);
  [-0.38, -0.13, 0.13, 0.38].forEach((sx) => {
    const strake = new THREE.Mesh(strakeGeo, trimDarkMat);
    strake.position.set(sx, 0.23, -2.30);
    bodyGroup.add(strake);
  });
  disposables.push(strakeGeo);

  const rearVentGeo = new THREE.BoxGeometry(0.14, 0.18, 0.08);
  const rvL = new THREE.Mesh(rearVentGeo, grilleMat);
  rvL.position.set(-0.84, 0.44, -2.24);
  rvL.rotation.y = 0.28;
  const rvR = new THREE.Mesh(rearVentGeo, grilleMat);
  rvR.position.set(0.84, 0.44, -2.24);
  rvR.rotation.y = -0.28;
  bodyGroup.add(rvL, rvR);
  disposables.push(rearVentGeo);

  if (resolvedStyle !== 'sedan') {
    const wingBladeGeo = new THREE.BoxGeometry(isM3Gtr ? 2.02 : 1.96, 0.042, 0.34);
    const wingPylonGeo = new THREE.BoxGeometry(isM3Gtr ? 0.026 : 0.04, 0.38, 0.20);
    const endplateGeo = new THREE.BoxGeometry(0.03, 0.22, 0.42);
    const wingBlade = new THREE.Mesh(wingBladeGeo, isM3Gtr ? gtrSilverMat : carbonMat);
    wingBlade.position.set(0, 1.28, -2.06);
    wingBlade.rotation.x = 0.09;
    const pylonL = new THREE.Mesh(wingPylonGeo, isM3Gtr ? rimMat : trimDarkMat);
    pylonL.position.set(-0.54, 1.07, -2.04);
    const pylonR = new THREE.Mesh(wingPylonGeo, isM3Gtr ? rimMat : trimDarkMat);
    pylonR.position.set(0.54, 1.07, -2.04);
    const plateL = new THREE.Mesh(endplateGeo, isM3Gtr ? carbonMat : paintMat);
    plateL.position.set(isM3Gtr ? -1.01 : -0.98, 1.26, -2.06);
    const plateR = new THREE.Mesh(endplateGeo, isM3Gtr ? carbonMat : paintMat);
    plateR.position.set(isM3Gtr ? 1.01 : 0.98, 1.26, -2.06);
    bodyGroup.add(wingBlade, pylonL, pylonR, plateL, plateR);
    disposables.push(wingBladeGeo, wingPylonGeo, endplateGeo);
  }

  // 9. Dual-Projector E46 Headlights & Multi-Cell Taillight Clusters + 3rd Brake Light
  const hlGeo = new THREE.BoxGeometry(isM3Gtr ? 0.48 : 0.46, 0.13, 0.08);
  const hlL = new THREE.Mesh(hlGeo, headlightMat);
  hlL.position.set(-0.67, 0.57, 2.27);
  hlL.rotation.y = -0.18;
  const hlR = new THREE.Mesh(hlGeo, headlightMat);
  hlR.position.set(0.67, 0.57, 2.27);
  hlR.rotation.y = 0.18;
  bodyGroup.add(hlL, hlR);

  const tlGeo = new THREE.BoxGeometry(0.49, 0.15, 0.08);
  const tlL = new THREE.Mesh(tlGeo, taillightsMat);
  tlL.position.set(-0.64, 0.72, -2.28);
  tlL.rotation.y = 0.12;
  const tlR = new THREE.Mesh(tlGeo, taillightsMat);
  tlR.position.set(0.64, 0.72, -2.28);
  tlR.rotation.y = -0.12;

  const thirdBrakeGeo = new THREE.BoxGeometry(0.44, 0.03, 0.05);
  const thirdBrake = new THREE.Mesh(thirdBrakeGeo, taillightsMat);
  thirdBrake.position.set(0, 0.98, -1.10);
  bodyGroup.add(tlL, tlR, thirdBrake);
  disposables.push(hlGeo, tlGeo, thirdBrakeGeo);

  // 10. Rear Colombian License Plate
  if (plateText) {
    const plateTex = createLicensePlateTexture(plateText, maxAnisotropy);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const plateGeo = new THREE.PlaneGeometry(0.54, 0.21);
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.set(0, 0.56, -2.315);
    plateMesh.rotation.y = Math.PI;
    bodyGroup.add(plateMesh);
    disposables.push(plateTex, plateMat, plateGeo);
  }

  // 11. Exhausts (M3 GTR side-exit dual pipes + rear quad tips) & NOS Flames
  const pipeGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.20, 12);
  pipeGeo.rotateX(Math.PI / 2);
  [-0.64, -0.49, 0.49, 0.64].forEach((px) => {
    const pipe = new THREE.Mesh(pipeGeo, rimMat);
    pipe.position.set(px, 0.24, -2.30);
    bodyGroup.add(pipe);
  });

  if (isM3Gtr) {
    const sidePipeGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.18, 10);
    sidePipeGeo.rotateZ(Math.PI / 2);
    [-0.78, -0.64].forEach((pz) => {
      const spL = new THREE.Mesh(sidePipeGeo, rimMat);
      spL.position.set(-1.02, 0.185, pz);
      const spR = new THREE.Mesh(sidePipeGeo, rimMat);
      spR.position.set(1.02, 0.185, pz);
      bodyGroup.add(spL, spR);
    });
    disposables.push(sidePipeGeo);
  }

  const flameGeo = new THREE.ConeGeometry(0.12, 1.05, 10);
  flameGeo.rotateX(-Math.PI / 2);
  const flameL = new THREE.Mesh(flameGeo, flameMat);
  flameL.position.set(-0.56, 0.24, -2.84);
  flameL.visible = false;
  const flameR = new THREE.Mesh(flameGeo, flameMat);
  flameR.position.set(0.56, 0.24, -2.84);
  flameR.visible = false;
  bodyGroup.add(flameL, flameR);
  disposables.push(pipeGeo, flameGeo);

  // 12. 19" BBS RE Centerlock 8-Pair Y-Spoke (16-Spoke) Motorsport Wheels + Cross-Drilled Discs + Red Calipers
  const tireWidthScale = stanceEnabled && stance ? stance.tireWidth / 100 : 1;
  const halfW = 0.16 * tireWidthScale;
  const tireProfile = [
    new THREE.Vector2(0.285, -halfW * 0.92),
    new THREE.Vector2(0.352, -halfW),
    new THREE.Vector2(0.396, -halfW * 0.85),
    new THREE.Vector2(0.402, 0),
    new THREE.Vector2(0.396, halfW * 0.85),
    new THREE.Vector2(0.352, halfW),
    new THREE.Vector2(0.285, halfW * 0.92),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 28);
  tireGeo.rotateZ(Math.PI / 2);

  const lipProfile = [
    new THREE.Vector2(0.262, -halfW * 0.85),
    new THREE.Vector2(0.292, -halfW * 0.85),
    new THREE.Vector2(0.296, halfW * 0.94),
    new THREE.Vector2(0.272, halfW * 0.98),
    new THREE.Vector2(0.252, halfW * 0.62),
  ];
  const lipGeo = new THREE.LatheGeometry(lipProfile, 28);
  lipGeo.rotateZ(Math.PI / 2);

  const hubGeo = new THREE.CylinderGeometry(0.072, 0.082, 0.11 * tireWidthScale, 16);
  hubGeo.rotateZ(Math.PI / 2);
  const centerCapGeo = new THREE.CircleGeometry(0.074, 18);
  const innerSpokeRingGeo = new THREE.TorusGeometry(0.092, 0.011, 8, 24);
  innerSpokeRingGeo.rotateY(Math.PI / 2);
  const ySpokeGeo = new THREE.BoxGeometry(0.022, 0.015, 0.19);
  const rotorGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.026, 22);
  rotorGeo.rotateZ(Math.PI / 2);
  const caliperGeo = new THREE.BoxGeometry(0.068, 0.17, 0.105);
  disposables.push(tireGeo, lipGeo, hubGeo, centerCapGeo, innerSpokeRingGeo, ySpokeGeo, rotorGeo, caliperGeo);

  const spinMeshes: THREE.Object3D[] = [];
  const makeWheel = (x: number, z: number, camberDeg: number, offsetMm: number) => {
    const pivot = new THREE.Group();
    const offsetUnits = stanceEnabled ? (offsetMm / 1000) * 1.4 : 0;
    pivot.position.set(x + Math.sign(x) * offsetUnits, 0.402, z);

    const camberGroup = new THREE.Group();
    const camberRad = stanceEnabled ? THREE.MathUtils.degToRad(camberDeg) * Math.sign(x) : 0;
    camberGroup.rotation.z = -camberRad;

    const sideSign = Math.sign(x);
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(sideSign * 0.03, 0.04, -0.145);
    camberGroup.add(caliper);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const lip = new THREE.Mesh(lipGeo, rimMat);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(sideSign * (halfW * 0.46), 0, 0);

    const centerCap = new THREE.Mesh(centerCapGeo, bbsCenterMat);
    centerCap.position.set(sideSign * (halfW * 0.81), 0, 0);
    centerCap.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;

    const innerRing = new THREE.Mesh(innerSpokeRingGeo, rimMat);
    innerRing.position.set(sideSign * (halfW * 0.66), 0, 0);

    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.set(sideSign * 0.02, 0, 0);
    spinGroup.add(tire, lip, hub, centerCap, innerRing, rotor);

    // 8 Y-spoke pairs (16 crisp sculpted silver spokes matching BBS RE centerlocks)
    const pairs = isM3Gtr ? 8 : 5;
    for (let s = 0; s < pairs; s++) {
      const baseAng = (s / pairs) * Math.PI * 2;
      [-0.14, 0.14].forEach((forkOffset) => {
        const ang = baseAng + forkOffset;
        const spoke = new THREE.Mesh(ySpokeGeo, rimMat);
        spoke.position.set(
          sideSign * (halfW * 0.68),
          Math.sin(ang) * 0.175,
          Math.cos(ang) * 0.175,
        );
        spoke.rotation.x = -(baseAng + forkOffset * 1.65);
        spinGroup.add(spoke);
      });
    }

    camberGroup.add(spinGroup);
    pivot.add(camberGroup);
    root.add(pivot);
    spinMeshes.push(spinGroup);
    return pivot;
  };

  const fCamber = stance?.frontCamber ?? 0;
  const rCamber = stance?.rearCamber ?? 0;
  const fOff = stance?.frontOffset ?? 0;
  const rOff = stance?.rearOffset ?? 0;

  const fl = makeWheel(-0.96, 1.42, fCamber, fOff);
  const fr = makeWheel(0.96, 1.42, fCamber, fOff);
  const rl = makeWheel(-0.98, -1.36, rCamber, rOff);
  const rr = makeWheel(0.98, -1.36, rCamber, rOff);

  let headlightSpot: THREE.SpotLight | undefined;
  let headlightTarget: THREE.Object3D | undefined;
  let underglow: THREE.PointLight | undefined;

  if (isPlayer) {
    headlightSpot = new THREE.SpotLight(0xfff7e6, 12, 105, Math.PI / 4.8, 0.45, 1.35);
    headlightSpot.position.set(0, 0.72, 2.25);
    headlightTarget = new THREE.Object3D();
    headlightTarget.position.set(0, 0.1, 28);
    root.add(headlightSpot, headlightTarget);
    headlightSpot.target = headlightTarget;

    underglow = new THREE.PointLight(new THREE.Color(resolvedGlowColor), 4.5, 5.2, 1.8);
    underglow.position.set(0, 0.18, 0);
    root.add(underglow);
  }

  return {
    root,
    bodyGroup,
    wheels: { fl, fr, rl, rr, spinMeshes },
    hoodMesh,
    leftDoor,
    rightDoor,
    headlights: [hlL, hlR],
    taillightsMat,
    nosFlames: [flameL, flameR],
    headlightSpot,
    headlightTarget,
    underglow,
    disposables,
  };
}
