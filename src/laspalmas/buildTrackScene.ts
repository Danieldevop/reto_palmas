import * as THREE from 'three';
import { LAS_PALMAS_LANDMARKS, LasPalmasTrack, ROAD_HALF_WIDTH } from './trackData';
import {
  createAsphaltTextures,
  createBarrierTextures,
  createChevronSignTexture,
  createFinishBannerTexture,
  createHighwaySignTexture,
  createSidewalkTextures,
  createTerpelSignTexture,
} from './proceduralTextures';
import { buildCarMesh } from './buildCarMesh';

export type AtmospherePreset = 'mw2005' | 'night';

export interface BuiltTrackEnvironment {
  group: THREE.Group;
  skyMesh: THREE.Mesh;
  sunDirection: THREE.Vector3;
  setAtmosphere: (preset: AtmospherePreset) => void;
  disposables: { dispose: () => void }[];
}

const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDir;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uSunDir;
uniform float uNightMix;
varying vec3 vWorldDir;

void main() {
  vec3 dir = normalize(vWorldDir);
  float h = clamp(dir.y, -0.15, 1.0);

  // Signature Need for Speed: Most Wanted (2005) 8K overcast-teal zenith + warm sunburst horizon
  vec3 mwZenith = vec3(0.22, 0.31, 0.33);
  vec3 mwMid = vec3(0.68, 0.62, 0.45);
  vec3 mwHorizon = vec3(0.95, 0.78, 0.48);
  vec3 mwLow = vec3(0.42, 0.35, 0.24);

  vec3 mwCol = mix(mwHorizon, mwMid, smoothstep(0.0, 0.24, max(h, 0.0)));
  mwCol = mix(mwCol, mwZenith, smoothstep(0.18, 0.74, max(h, 0.0)));
  if (h < 0.0) {
    mwCol = mix(mwHorizon, mwLow, smoothstep(0.0, -0.15, h));
  }

  // Blinding sunlit halo + sun disc breaking through the haze
  float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
  float sunHalo = pow(sunDot, 7.0) * 0.46 + pow(sunDot, 55.0) * 0.95;
  float sunDisc = smoothstep(0.9978, 0.9993, sunDot) * 2.6;
  mwCol += vec3(1.0, 0.88, 0.64) * sunHalo + vec3(1.0, 0.98, 0.92) * sunDisc;

  // Nocturno Medellin sky fallback
  vec3 nightZenith = vec3(0.025, 0.04, 0.08);
  vec3 nightHorizon = vec3(0.08, 0.11, 0.17);
  vec3 nightCol = mix(nightHorizon, nightZenith, smoothstep(0.0, 0.65, max(h, 0.0)));
  nightCol += vec3(0.75, 0.85, 1.0) * (pow(sunDot, 180.0) * 0.55);

  vec3 finalSky = mix(mwCol, nightCol, uNightMix);
  gl_FragColor = vec4(finalSky, 1.0);
}
`;

export function buildLasPalmasEnvironment(
  track: LasPalmasTrack,
  maxAnisotropy: number,
  detailedMap: boolean,
): BuiltTrackEnvironment {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const samples = track.samples;
  const count = samples.length;

  // Sun positioned low over the western Aburra Valley casting golden rays across Las Palmas
  const sunDirection = new THREE.Vector3(-0.68, 0.25, -0.69).normalize();

  // 0. Custom GLSL NFSMW 2005 Procedural Sky Dome
  const skyGeo = new THREE.SphereGeometry(2600, 32, 20);
  const skyUniforms = {
    uSunDir: { value: sunDirection.clone() },
    uNightMix: { value: 0.0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  group.add(skyMesh);
  disposables.push(skyGeo, skyMat);

  // 1. Continuous Wet-Look Specular Dual-Carriageway Road Surface Ribbon
  const roadPositions = new Float32Array(count * 2 * 3);
  const roadUvs = new Float32Array(count * 2 * 2);
  const roadIndices: number[] = [];

  for (let i = 0; i < count; i++) {
    const s = samples[i];
    const lx = s.pos.x - s.right.x * ROAD_HALF_WIDTH;
    const ly = s.pos.y;
    const lz = s.pos.z - s.right.z * ROAD_HALF_WIDTH;
    const rx = s.pos.x + s.right.x * ROAD_HALF_WIDTH;
    const ry = s.pos.y;
    const rz = s.pos.z + s.right.z * ROAD_HALF_WIDTH;

    const vIdx = i * 2;
    roadPositions[vIdx * 3] = lx;
    roadPositions[vIdx * 3 + 1] = ly;
    roadPositions[vIdx * 3 + 2] = lz;
    roadPositions[(vIdx + 1) * 3] = rx;
    roadPositions[(vIdx + 1) * 3 + 1] = ry;
    roadPositions[(vIdx + 1) * 3 + 2] = rz;

    const vCoord = s.arcLength / 16;
    roadUvs[vIdx * 2] = 0;
    roadUvs[vIdx * 2 + 1] = vCoord;
    roadUvs[(vIdx + 1) * 2] = 1;
    roadUvs[(vIdx + 1) * 2 + 1] = vCoord;

    if (i < count - 1) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      roadIndices.push(a, b, c, b, d, c);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPositions, 3));
  roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();

  const asphalt = createAsphaltTextures(maxAnisotropy, detailedMap);
  const roadMat = new THREE.MeshPhysicalMaterial({
    map: asphalt.map,
    normalMap: asphalt.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: asphalt.roughnessMap,
    roughness: 0.95,
    metalness: 0.10,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.58,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);
  disposables.push(roadGeo, roadMat, asphalt.map, asphalt.normalMap, asphalt.roughnessMap);

  // 1b. Raised Cracked Concrete Curb & Sidewalk Aprons (signature 8K Textures v2 detail)
  const sidewalkTex = createSidewalkTextures(maxAnisotropy);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex.map,
    normalMap: sidewalkTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.86,
    metalness: 0.04,
  });
  disposables.push(sidewalkTex.map, sidewalkTex.normalMap, sidewalkMat);

  const buildSidewalk = (side: -1 | 1) => {
    const posArr = new Float32Array(count * 2 * 3);
    const uvArr = new Float32Array(count * 2 * 2);
    const idxArr: number[] = [];
    const innerOff = ROAD_HALF_WIDTH - 0.05;
    const outerOff = ROAD_HALF_WIDTH + 1.55;

    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const ix = s.pos.x + s.right.x * innerOff * side;
      const iz = s.pos.z + s.right.z * innerOff * side;
      const ox = s.pos.x + s.right.x * outerOff * side;
      const oz = s.pos.z + s.right.z * outerOff * side;

      const v = i * 2;
      posArr[v * 3] = ix;
      posArr[v * 3 + 1] = s.pos.y + 0.13;
      posArr[v * 3 + 2] = iz;

      posArr[(v + 1) * 3] = ox;
      posArr[(v + 1) * 3 + 1] = s.pos.y + 0.14;
      posArr[(v + 1) * 3 + 2] = oz;

      const vCoord = s.arcLength / 7;
      uvArr[v * 2] = 0;
      uvArr[v * 2 + 1] = vCoord;
      uvArr[(v + 1) * 2] = 1;
      uvArr[(v + 1) * 2 + 1] = vCoord;

      if (i < count - 1) {
        const a = v;
        const b = v + 1;
        const c = v + 2;
        const d = v + 3;
        if (side === 1) idxArr.push(a, b, c, b, d, c);
        else idxArr.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geo.setIndex(idxArr);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, sidewalkMat);
    mesh.receiveShadow = true;
    group.add(mesh);
    disposables.push(geo);
  };
  buildSidewalk(-1);
  buildSidewalk(1);

  // 2. Textured Concrete Jersey Barriers + Galvanized Top Rail
  const barrierTex = createBarrierTextures(maxAnisotropy);
  const barrierMat = new THREE.MeshStandardMaterial({
    map: barrierTex.map,
    normalMap: barrierTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  disposables.push(barrierTex.map, barrierTex.normalMap, barrierMat);

  const buildBarrier = (side: -1 | 1) => {
    const posArr = new Float32Array(count * 2 * 3);
    const uvArr = new Float32Array(count * 2 * 2);
    const idxArr: number[] = [];
    const offset = ROAD_HALF_WIDTH + 1.45;
    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const bx = s.pos.x + s.right.x * offset * side;
      const bz = s.pos.z + s.right.z * offset * side;
      const by = s.pos.y;

      const v = i * 2;
      posArr[v * 3] = bx;
      posArr[v * 3 + 1] = by - 0.12;
      posArr[v * 3 + 2] = bz;

      posArr[(v + 1) * 3] = bx;
      posArr[(v + 1) * 3 + 1] = by + 0.92;
      posArr[(v + 1) * 3 + 2] = bz;

      const u = s.arcLength / 8;
      uvArr[v * 2] = u;
      uvArr[v * 2 + 1] = 0;
      uvArr[(v + 1) * 2] = u;
      uvArr[(v + 1) * 2 + 1] = 1;

      if (i < count - 1) {
        const a = v;
        const b = v + 1;
        const c = v + 2;
        const d = v + 3;
        if (side === 1) idxArr.push(a, c, b, b, c, d);
        else idxArr.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geo.setIndex(idxArr);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, barrierMat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
    disposables.push(geo);
  };
  buildBarrier(-1);
  buildBarrier(1);

  // 3. Vertex-Colored Andean Mountain Terrain Ribbon (Warm Golden-Earth & Pine Slopes)
  const buildSlope = (
    side: -1 | 1,
    width: number,
    heightDelta: number,
    innerColHex: number,
    outerColHex: number,
  ) => {
    const posArr = new Float32Array(count * 2 * 3);
    const colArr = new Float32Array(count * 2 * 3);
    const idxArr: number[] = [];
    const inner = ROAD_HALF_WIDTH + 1.50;
    const outer = ROAD_HALF_WIDTH + width;
    const cIn = new THREE.Color(innerColHex);
    const cOut = new THREE.Color(outerColHex);
    const tmpC = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const wave = Math.sin(i * 0.25) * 6.5 + Math.cos(i * 0.09) * 9.0;
      const ix = s.pos.x + s.right.x * inner * side;
      const iz = s.pos.z + s.right.z * inner * side;
      const iy = s.pos.y - 0.28;

      const ox = s.pos.x + s.right.x * outer * side;
      const oz = s.pos.z + s.right.z * outer * side;
      const oy = s.pos.y + heightDelta + wave;

      const v = i * 2;
      posArr[v * 3] = ix;
      posArr[v * 3 + 1] = iy;
      posArr[v * 3 + 2] = iz;
      posArr[(v + 1) * 3] = ox;
      posArr[(v + 1) * 3 + 1] = oy;
      posArr[(v + 1) * 3 + 2] = oz;

      const shade = 0.88 + Math.sin(i * 0.19) * 0.12;
      tmpC.copy(cIn).multiplyScalar(shade);
      colArr[v * 3] = tmpC.r;
      colArr[v * 3 + 1] = tmpC.g;
      colArr[v * 3 + 2] = tmpC.b;

      tmpC.copy(cOut).multiplyScalar(shade);
      colArr[(v + 1) * 3] = tmpC.r;
      colArr[(v + 1) * 3 + 1] = tmpC.g;
      colArr[(v + 1) * 3 + 2] = tmpC.b;

      if (i < count - 1) {
        const a = v;
        const b = v + 1;
        const c = v + 2;
        const d = v + 3;
        if (side === 1) idxArr.push(a, b, c, b, d, c);
        else idxArr.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geo.setIndex(idxArr);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
    disposables.push(geo, mat);
  };
  buildSlope(-1, 145, -75, 0x3f422b, 0x22291e);
  buildSlope(1, 125, 52, 0x4c442f, 0x2a3524);

  // 4. Aburrá Valley Floor + Medellín Urban Towers + Distant Andean Ridge Ring
  const valleyGeo = new THREE.PlaneGeometry(5800, 5800);
  valleyGeo.rotateX(-Math.PI / 2);
  const valleyMat = new THREE.MeshStandardMaterial({
    color: 0x24211b,
    roughness: 0.92,
    metalness: 0.05,
  });
  const valleyMesh = new THREE.Mesh(valleyGeo, valleyMat);
  valleyMesh.position.set(-450, -92, -1700);
  group.add(valleyMesh);
  disposables.push(valleyGeo, valleyMat);

  // Medellín Skyline Towers in the Aburrá Valley
  const towerCount = 260;
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x5c5346,
    roughness: 0.45,
    metalness: 0.45,
  });
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  for (let i = 0; i < towerCount; i++) {
    const tx = -1250 + Math.random() * 1200;
    const tz = -3100 + Math.random() * 3100;
    const h = 14 + Math.random() * 68;
    const w = 10 + Math.random() * 16;
    dummy.position.set(tx, -92 + h * 0.5, tz);
    dummy.rotation.set(0, Math.random() * 0.4, 0);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
    cColor.setHex(i % 3 === 0 ? 0x6b6052 : 0x4b4844);
    towers.setColorAt(i, cColor);
  }
  towers.instanceMatrix.needsUpdate = true;
  if (towers.instanceColor) towers.instanceColor.needsUpdate = true;
  towers.computeBoundingSphere();
  group.add(towers);
  disposables.push(towerGeo, towerMat);

  // Distant Andean Mountain Silhouettes framing the valley
  const ridgeCount = 44;
  const ridgeGeo = new THREE.ConeGeometry(280, 420, 5);
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x2d2b28,
    roughness: 0.96,
    metalness: 0.0,
  });
  const ridges = new THREE.InstancedMesh(ridgeGeo, ridgeMat, ridgeCount);
  for (let i = 0; i < ridgeCount; i++) {
    const ang = (i / ridgeCount) * Math.PI * 2;
    const rad = 1850 + (i % 3) * 240;
    const rx = -150 + Math.cos(ang) * rad;
    const rz = -1700 + Math.sin(ang) * rad;
    const sy = 0.7 + ((i * 37) % 10) * 0.11;
    dummy.position.set(rx, -60 + 180 * sy, rz);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(1.1 + (i % 4) * 0.25, sy, 1.1);
    dummy.updateMatrix();
    ridges.setMatrixAt(i, dummy.matrix);
  }
  ridges.instanceMatrix.needsUpdate = true;
  ridges.computeBoundingSphere();
  group.add(ridges);
  disposables.push(ridgeGeo, ridgeMat);

  // Glowing Medellín City Lights (emissive boost at dusk/night)
  const cityLightCount = 950;
  const lightGeo = new THREE.BoxGeometry(4.2, 2.2, 4.2);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cityLights = new THREE.InstancedMesh(lightGeo, lightMat, cityLightCount);

  for (let i = 0; i < cityLightCount; i++) {
    const cx = -1350 + Math.random() * 1450;
    const cz = -3300 + Math.random() * 3400;
    dummy.position.set(cx, -88 + Math.random() * 6, cz);
    dummy.rotation.set(0, 0, 0);
    const sc = 0.7 + Math.random() * 1.5;
    dummy.scale.set(sc, 0.8 + Math.random() * 1.3, sc);
    dummy.updateMatrix();
    cityLights.setMatrixAt(i, dummy.matrix);

    const pick = Math.random();
    if (pick < 0.65) cColor.setHex(0xfbbf24);
    else if (pick < 0.88) cColor.setHex(0xfef3c7);
    else cColor.setHex(0x38bdf8);
    cityLights.setColorAt(i, cColor);
  }
  cityLights.instanceMatrix.needsUpdate = true;
  if (cityLights.instanceColor) cityLights.instanceColor.needsUpdate = true;
  cityLights.computeBoundingSphere();
  group.add(cityLights);
  disposables.push(lightGeo, lightMat);

  // 5. Instanced Streetlamps + Roadside Reflective Delineators
  const lampInterval = 10;
  const lampCount = Math.floor(count / lampInterval);
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.75, roughness: 0.3 });
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
  poles.castShadow = true;

  const armGeo = new THREE.BoxGeometry(0.14, 0.14, 1.9);
  const arms = new THREE.InstancedMesh(armGeo, poleMat, lampCount);
  arms.castShadow = true;

  const bulbGeo = new THREE.BoxGeometry(0.95, 0.22, 0.55);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCount);

  for (let idx = 0; idx < lampCount; idx++) {
    const s = samples[idx * lampInterval];
    const side = idx % 2 === 0 ? 1 : -1;
    const px = s.pos.x + s.right.x * (ROAD_HALF_WIDTH + 1.05) * side;
    const pz = s.pos.z + s.right.z * (ROAD_HALF_WIDTH + 1.05) * side;
    const py = s.pos.y;
    const yaw = Math.atan2(s.tangent.x, s.tangent.z);

    dummy.position.set(px, py + 3.6, pz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(idx, dummy.matrix);

    const ax = s.pos.x + s.right.x * (ROAD_HALF_WIDTH + 0.15) * side;
    const az = s.pos.z + s.right.z * (ROAD_HALF_WIDTH + 0.15) * side;
    dummy.position.set(ax, py + 7.1, az);
    dummy.rotation.set(0, yaw + Math.PI / 2, 0);
    dummy.updateMatrix();
    arms.setMatrixAt(idx, dummy.matrix);

    const bx = s.pos.x + s.right.x * (ROAD_HALF_WIDTH - 0.65) * side;
    const bz = s.pos.z + s.right.z * (ROAD_HALF_WIDTH - 0.65) * side;
    dummy.position.set(bx, py + 6.95, bz);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    bulbs.setMatrixAt(idx, dummy.matrix);
  }
  poles.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  arms.computeBoundingSphere();
  bulbs.computeBoundingSphere();
  group.add(poles, arms, bulbs);
  disposables.push(poleGeo, armGeo, poleMat, bulbGeo, bulbMat);

  // Hairpin Curve Chevron Warning Signs (auto-detected on Colegiatura / Chuscalito tight bends)
  const chevronCoords: { pos: THREE.Vector3; yaw: number }[] = [];
  for (let i = 10; i < count - 10; i += 4) {
    const prev = samples[i - 4].tangent;
    const next = samples[i + 4].tangent;
    const crossY = prev.z * next.x - prev.x * next.z;
    const dot = THREE.MathUtils.clamp(prev.x * next.x + prev.z * next.z, -1, 1);
    const angle = Math.acos(dot);
    if (angle > 0.16) {
      const s = samples[i];
      const outerSide = crossY > 0 ? 1 : -1;
      const sx = s.pos.x + s.right.x * (ROAD_HALF_WIDTH + 1.25) * outerSide;
      const sz = s.pos.z + s.right.z * (ROAD_HALF_WIDTH + 1.25) * outerSide;
      const yaw = Math.atan2(-s.tangent.x, -s.tangent.z);
      chevronCoords.push({ pos: new THREE.Vector3(sx, s.pos.y + 1.65, sz), yaw });
    }
  }
  if (chevronCoords.length > 0) {
    const chevTex = createChevronSignTexture(maxAnisotropy);
    const chevGeo = new THREE.BoxGeometry(1.1, 1.1, 0.12);
    const chevMat = new THREE.MeshStandardMaterial({
      map: chevTex,
      emissive: 0x3b2f00,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    });
    const chevrons = new THREE.InstancedMesh(chevGeo, chevMat, chevronCoords.length);
    chevronCoords.forEach((c, idx) => {
      dummy.position.copy(c.pos);
      dummy.rotation.set(0, c.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chevrons.setMatrixAt(idx, dummy.matrix);
    });
    chevrons.instanceMatrix.needsUpdate = true;
    chevrons.computeBoundingSphere();
    group.add(chevrons);
    disposables.push(chevTex, chevGeo, chevMat);
  }

  // 6. Instanced Shadow-Casting Multi-Cluster Autumn & Evergreen Trees (8K Textures v2 look)
  const treeCount = 420;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 4.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b271a, roughness: 0.94 });
  const clumpGeoA = new THREE.IcosahedronGeometry(2.55, 1);
  const clumpGeoB = new THREE.IcosahedronGeometry(2.05, 1);
  const clumpGeoC = new THREE.IcosahedronGeometry(1.75, 1);
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const clumpsA = new THREE.InstancedMesh(clumpGeoA, foliageMat, treeCount);
  const clumpsB = new THREE.InstancedMesh(clumpGeoB, foliageMat, treeCount);
  const clumpsC = new THREE.InstancedMesh(clumpGeoC, foliageMat, treeCount);

  trunks.castShadow = true;
  clumpsA.castShadow = true;
  clumpsB.castShadow = true;
  clumpsC.castShadow = true;
  clumpsA.receiveShadow = true;
  clumpsB.receiveShadow = true;

  const autumnHues = [0x9a3412, 0xb45309, 0x7f1d1d, 0x854d0e, 0x2d4a28, 0x3f4e23];

  for (let i = 0; i < treeCount; i++) {
    const s = samples[Math.min(count - 1, Math.floor((i / treeCount) * count))];
    // Place trees on both sides close to the curb so they cast dramatic dappled shadows across asphalt
    const side = i % 2 === 0 ? -1 : 1;
    const dist = ROAD_HALF_WIDTH + 2.4 + Math.random() * 20;
    const scale = 0.85 + Math.random() * 0.65;
    const heightAdj = side === 1 ? Math.max(0, (dist - ROAD_HALF_WIDTH - 1.6) * 0.26) : -Math.max(0, (dist - ROAD_HALF_WIDTH - 1.6) * 0.16);

    const tx = s.pos.x + s.right.x * dist * side;
    const tz = s.pos.z + s.right.z * dist * side;
    const ty = s.pos.y + heightAdj;

    dummy.position.set(tx, ty + 2.1 * scale, tz);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 4.9 * scale, tz);
    dummy.scale.set(scale * 1.15, scale * 0.92, scale * 1.15);
    dummy.updateMatrix();
    clumpsA.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + 0.9 * scale, ty + 5.8 * scale, tz - 0.6 * scale);
    dummy.scale.set(scale, scale * 0.88, scale);
    dummy.updateMatrix();
    clumpsB.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx - 0.8 * scale, ty + 6.4 * scale, tz + 0.7 * scale);
    dummy.scale.set(scale * 0.95, scale * 0.95, scale * 0.95);
    dummy.updateMatrix();
    clumpsC.setMatrixAt(i, dummy.matrix);

    cColor.setHex(autumnHues[i % autumnHues.length]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.06);
    clumpsA.setColorAt(i, cColor);
    clumpsB.setColorAt(i, cColor.clone().offsetHSL(0.02, 0, 0.04));
    clumpsC.setColorAt(i, cColor.clone().offsetHSL(-0.02, 0, 0.06));
  }
  trunks.instanceMatrix.needsUpdate = true;
  clumpsA.instanceMatrix.needsUpdate = true;
  clumpsB.instanceMatrix.needsUpdate = true;
  clumpsC.instanceMatrix.needsUpdate = true;
  if (clumpsA.instanceColor) clumpsA.instanceColor.needsUpdate = true;
  if (clumpsB.instanceColor) clumpsB.instanceColor.needsUpdate = true;
  if (clumpsC.instanceColor) clumpsC.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  clumpsA.computeBoundingSphere();
  clumpsB.computeBoundingSphere();
  clumpsC.computeBoundingSphere();
  group.add(trunks, clumpsA, clumpsB, clumpsC);
  disposables.push(trunkGeo, trunkMat, clumpGeoA, clumpGeoB, clumpGeoC, foliageMat);

  // 7. Overhead Truss Highway Gantry Signs at Landmarks
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.8, roughness: 0.25 });
  const pillarGeo = new THREE.CylinderGeometry(0.24, 0.28, 7.8, 10);
  const beamGeo = new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 2.5, 0.45, 0.45);
  const topBeamGeo = new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 2.5, 0.25, 0.25);
  const boardGeo = new THREE.BoxGeometry(10.8, 3.5, 0.28);
  disposables.push(steelMat, pillarGeo, beamGeo, topBeamGeo, boardGeo);

  LAS_PALMAS_LANDMARKS.forEach((lm, idx) => {
    if (idx === 0 || idx === LAS_PALMAS_LANDMARKS.length - 1) return;
    const s = track.getSampleAtT(lm.t);
    const gantry = new THREE.Group();
    gantry.position.copy(s.pos);
    gantry.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);

    const leftPillar = new THREE.Mesh(pillarGeo, steelMat);
    leftPillar.position.set(-(ROAD_HALF_WIDTH + 0.8), 3.9, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, steelMat);
    rightPillar.position.set(ROAD_HALF_WIDTH + 0.8, 3.9, 0);
    const beam = new THREE.Mesh(beamGeo, steelMat);
    beam.position.set(0, 7.6, 0);
    const topBeam = new THREE.Mesh(topBeamGeo, steelMat);
    topBeam.position.set(0, 8.6, 0);

    const signTex = createHighwaySignTexture(
      lm.name.toUpperCase(),
      `KM ${lm.km.toFixed(1)} · ${lm.altitudeM} M S.N.M.`,
      maxAnisotropy,
    );
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0x0b3b22,
      emissiveIntensity: 0.14,
      roughness: 0.45,
    });
    const board = new THREE.Mesh(boardGeo, signMat);
    board.position.set(0, 7.5, 0);

    gantry.add(leftPillar, rightPillar, beam, topBeam, board);
    group.add(gantry);
    disposables.push(signTex, signMat);
  });

  // 8. Start Arch (Glorieta San Diego)
  const startSample = track.getSampleAtT(0.015);
  const startArch = new THREE.Group();
  startArch.position.copy(startSample.pos);
  startArch.rotation.y = Math.atan2(startSample.tangent.x, startSample.tangent.z);
  const startTex = createFinishBannerTexture('SALIDA · SAN DIEGO KM 0.0', maxAnisotropy);
  const startMat = new THREE.MeshStandardMaterial({ map: startTex, emissive: 0x3b2a04, emissiveIntensity: 0.24 });
  const startBoardGeo = new THREE.BoxGeometry(13.5, 2.6, 0.35);
  const startBoard = new THREE.Mesh(startBoardGeo, startMat);
  startBoard.position.set(0, 7.2, 0);
  const spL = new THREE.Mesh(pillarGeo, steelMat);
  spL.position.set(-(ROAD_HALF_WIDTH + 0.8), 3.9, 0);
  const spR = new THREE.Mesh(pillarGeo, steelMat);
  spR.position.set(ROAD_HALF_WIDTH + 0.8, 3.9, 0);
  startArch.add(spL, spR, startBoard);
  group.add(startArch);
  disposables.push(startTex, startMat, startBoardGeo);

  // 9. Bomba de Ingenieros (Terpel Alto Las Palmas + Universidad EIA) Composite Landmark at Km 13.2
  const bombaSample = track.getSampleAtT(0.975);
  const bombaGroup = new THREE.Group();
  bombaGroup.position.copy(bombaSample.pos);
  bombaGroup.rotation.y = Math.atan2(bombaSample.tangent.x, bombaSample.tangent.z);

  const finishTex = createFinishBannerTexture('META · BOMBA DE INGENIEROS', maxAnisotropy);
  const finishMat = new THREE.MeshStandardMaterial({ map: finishTex, emissive: 0x452d05, emissiveIntensity: 0.9 });
  const finishBoardGeo = new THREE.BoxGeometry(14.5, 2.8, 0.4);
  const finishBoard = new THREE.Mesh(finishBoardGeo, finishMat);
  finishBoard.position.set(0, 7.4, 0);
  const fpL = new THREE.Mesh(pillarGeo, steelMat);
  fpL.position.set(-(ROAD_HALF_WIDTH + 0.8), 3.9, 0);
  const fpR = new THREE.Mesh(pillarGeo, steelMat);
  fpR.position.set(ROAD_HALF_WIDTH + 0.8, 3.9, 0);
  bombaGroup.add(fpL, fpR, finishBoard);
  disposables.push(finishTex, finishMat, finishBoardGeo);

  const apronGeo = new THREE.BoxGeometry(26, 0.25, 38);
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.55, metalness: 0.1 });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.position.set(ROAD_HALF_WIDTH + 14.5, 0.05, 0);
  apron.receiveShadow = true;
  bombaGroup.add(apron);

  const canopyGeo = new THREE.BoxGeometry(15.5, 1.35, 24);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.6,
    roughness: 0.28,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(ROAD_HALF_WIDTH + 12.5, 5.8, 0);
  bombaGroup.add(canopy);

  const terpelTex = createTerpelSignTexture(maxAnisotropy);
  const terpelMat = new THREE.MeshBasicMaterial({ map: terpelTex });
  const fasciaGeo = new THREE.PlaneGeometry(23, 2.2);
  const fascia = new THREE.Mesh(fasciaGeo, terpelMat);
  fascia.position.set(ROAD_HALF_WIDTH + 4.65, 5.8, 0);
  fascia.rotation.y = -Math.PI / 2;
  bombaGroup.add(fascia);

  // Terpel Price Monolith Totem near entrance
  const totemGeo = new THREE.BoxGeometry(1.6, 6.8, 2.6);
  const totemMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x450a0a,
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });
  const totem = new THREE.Mesh(totemGeo, totemMat);
  totem.position.set(ROAD_HALF_WIDTH + 2.4, 3.4, -15.5);
  bombaGroup.add(totem);

  const colGeo = new THREE.CylinderGeometry(0.32, 0.32, 5.6, 10);
  const colMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.25, metalness: 0.45 });
  const pumpGeo = new THREE.BoxGeometry(1.15, 1.95, 2.3);
  const pumpMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.3 });

  [-6, 6].forEach((zOff) => {
    [-3.5, 3.5].forEach((xOff) => {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(ROAD_HALF_WIDTH + 12.5 + xOff, 2.8, zOff);
      bombaGroup.add(col);
    });
    const pump = new THREE.Mesh(pumpGeo, pumpMat);
    pump.position.set(ROAD_HALF_WIDTH + 12.5, 1.0, zOff);
    bombaGroup.add(pump);
  });

  const shopGeo = new THREE.BoxGeometry(7.5, 4.6, 18);
  const shopMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  const shop = new THREE.Mesh(shopGeo, shopMat);
  shop.position.set(ROAD_HALF_WIDTH + 22.5, 2.3, 0);
  const winGeo = new THREE.PlaneGeometry(14, 2.4);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const shopWindow = new THREE.Mesh(winGeo, winMat);
  shopWindow.position.set(ROAD_HALF_WIDTH + 18.7, 2.2, 0);
  shopWindow.rotation.y = -Math.PI / 2;
  bombaGroup.add(shop, shopWindow);

  // Parked meet cars at Bomba de Ingenieros!
  const meetCar1 = buildCarMesh({ colorHex: 'mw_razor', maxAnisotropy, isPlayer: false, bodyStyle: 'coupe' });
  meetCar1.root.position.set(ROAD_HALF_WIDTH + 16.5, 0.18, -10.5);
  meetCar1.root.rotation.y = -0.35;
  const meetCar2 = buildCarMesh({ colorHex: 'mw_gtr', maxAnisotropy, isPlayer: false, bodyStyle: 'm3_gtr' });
  meetCar2.root.position.set(ROAD_HALF_WIDTH + 16.5, 0.18, 10.5);
  meetCar2.root.rotation.y = -2.75;
  bombaGroup.add(meetCar1.root, meetCar2.root);
  disposables.push(...meetCar1.disposables, ...meetCar2.disposables);

  const stationLight = new THREE.PointLight(0xfff1d6, 105, 58, 1.5);
  stationLight.position.set(ROAD_HALF_WIDTH + 12.5, 4.8, 0);
  bombaGroup.add(stationLight);

  group.add(bombaGroup);
  disposables.push(
    apronGeo,
    apronMat,
    canopyGeo,
    canopyMat,
    terpelTex,
    terpelMat,
    fasciaGeo,
    totemGeo,
    totemMat,
    colGeo,
    colMat,
    pumpGeo,
    pumpMat,
    shopGeo,
    shopMat,
    winGeo,
    winMat,
  );

  // 10. Mirador Overlook Concrete Balcony at Km 9.0
  const miradorSample = track.getSampleAtT(0.71);
  const miradorGroup = new THREE.Group();
  miradorGroup.position.copy(miradorSample.pos);
  miradorGroup.rotation.y = Math.atan2(miradorSample.tangent.x, miradorSample.tangent.z);
  const deckGeo = new THREE.BoxGeometry(10.5, 0.45, 26);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(-(ROAD_HALF_WIDTH + 5.2), 0.1, 0);
  miradorGroup.add(deck);
  group.add(miradorGroup);
  disposables.push(deckGeo, deckMat);

  const setAtmosphere = (preset: AtmospherePreset) => {
    const isNight = preset === 'night';
    skyUniforms.uNightMix.value = isNight ? 1.0 : 0.0;
    valleyMat.color.setHex(isNight ? 0x090c12 : 0x262119);
    towerMat.color.setHex(isNight ? 0x1b212b : 0x5c5346);
    ridgeMat.color.setHex(isNight ? 0x0c1118 : 0x352e27);
    cityLights.visible = true;
    stationLight.intensity = isNight ? 130 : 85;
  };
  setAtmosphere('mw2005');

  return { group, skyMesh, sunDirection, setAtmosphere, disposables };
}
