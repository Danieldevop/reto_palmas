import * as THREE from 'three';
import { createParticleTexture } from './proceduralTextures';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  scale0: number;
  scale1: number;
}

const SMOKE_COUNT = 64;
const SPARK_COUNT = 44;
const STREAK_COUNT = 32;

const _dummy = new THREE.Object3D();

export interface ParticleEffects {
  group: THREE.Group;
  emitDriftSmoke: (wx: number, wy: number, wz: number, vx: number, vz: number) => void;
  emitSparks: (wx: number, wy: number, wz: number, dirX: number, dirZ: number, count?: number) => void;
  update: (
    dt: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    sinY: number,
    cosY: number,
    speedKmh: number,
    nosActive: boolean,
  ) => void;
  dispose: () => void;
}

export function createParticleEffects(): ParticleEffects {
  const group = new THREE.Group();
  const spriteTex = createParticleTexture();

  // 1. Tire Drift Smoke Pool
  const smokeGeo = new THREE.SphereGeometry(0.45, 7, 6);
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xd6d3cd,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, SMOKE_COUNT);
  smokeMesh.frustumCulled = false;

  // 2. Guardrail / Collision Sparks Pool
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.65);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.frustumCulled = false;

  // 3. High-Speed Wind Streaks Pool
  const streakGeo = new THREE.BoxGeometry(0.03, 0.03, 3.2);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, STREAK_COUNT);
  streakMesh.frustumCulled = false;

  group.add(smokeMesh, sparkMesh, streakMesh);

  const makePool = (n: number): ParticleSlot[] =>
    Array.from({ length: n }, () => ({
      active: false,
      life: 0,
      maxLife: 1,
      px: 0,
      py: -999,
      pz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      scale0: 1,
      scale1: 1,
    }));

  const smokePool = makePool(SMOKE_COUNT);
  const sparkPool = makePool(SPARK_COUNT);
  const streakPool = makePool(STREAK_COUNT);

  let smokeCursor = 0;
  let sparkCursor = 0;
  let streakCursor = 0;
  let streakTimer = 0;

  // Hide all instances initially
  _dummy.position.set(0, -999, 0);
  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  for (let i = 0; i < SMOKE_COUNT; i++) smokeMesh.setMatrixAt(i, _dummy.matrix);
  for (let i = 0; i < SPARK_COUNT; i++) sparkMesh.setMatrixAt(i, _dummy.matrix);
  for (let i = 0; i < STREAK_COUNT; i++) streakMesh.setMatrixAt(i, _dummy.matrix);
  smokeMesh.instanceMatrix.needsUpdate = true;
  sparkMesh.instanceMatrix.needsUpdate = true;
  streakMesh.instanceMatrix.needsUpdate = true;

  const emitDriftSmoke = (wx: number, wy: number, wz: number, vx: number, vz: number) => {
    const slot = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % SMOKE_COUNT;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 0.75 + Math.random() * 0.35;
    slot.px = wx + (Math.random() - 0.5) * 0.35;
    slot.py = wy + 0.18;
    slot.pz = wz + (Math.random() - 0.5) * 0.35;
    slot.vx = vx * 0.15 + (Math.random() - 0.5) * 1.4;
    slot.vy = 1.1 + Math.random() * 0.9;
    slot.vz = vz * 0.15 + (Math.random() - 0.5) * 1.4;
    slot.scale0 = 0.55;
    slot.scale1 = 2.6;
  };

  const emitSparks = (
    wx: number,
    wy: number,
    wz: number,
    dirX: number,
    dirZ: number,
    count = 6,
  ) => {
    for (let k = 0; k < count; k++) {
      const slot = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % SPARK_COUNT;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.25 + Math.random() * 0.22;
      slot.px = wx;
      slot.py = wy + 0.45 + Math.random() * 0.25;
      slot.pz = wz;
      slot.vx = dirX * (6 + Math.random() * 8) + (Math.random() - 0.5) * 6;
      slot.vy = 2.5 + Math.random() * 4.5;
      slot.vz = dirZ * (6 + Math.random() * 8) + (Math.random() - 0.5) * 6;
      slot.scale0 = 1.1;
      slot.scale1 = 0.05;
    }
  };

  const update = (
    dt: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    sinY: number,
    cosY: number,
    speedKmh: number,
    nosActive: boolean,
  ) => {
    // Update Smoke
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const s = smokePool[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        _dummy.scale.set(0, 0, 0);
        _dummy.position.set(0, -999, 0);
        _dummy.updateMatrix();
        smokeMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const u = s.life / s.maxLife;
      s.px += s.vx * dt;
      s.py += s.vy * dt;
      s.pz += s.vz * dt;
      const sc = THREE.MathUtils.lerp(s.scale0, s.scale1, u) * (1 - u * 0.35);
      _dummy.position.set(s.px, s.py, s.pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(sc, sc * 0.72, sc);
      _dummy.updateMatrix();
      smokeMesh.setMatrixAt(i, _dummy.matrix);
    }
    smokeMesh.instanceMatrix.needsUpdate = true;

    // Update Sparks
    for (let i = 0; i < SPARK_COUNT; i++) {
      const s = sparkPool[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        _dummy.scale.set(0, 0, 0);
        _dummy.position.set(0, -999, 0);
        _dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const u = s.life / s.maxLife;
      s.vy -= 18 * dt;
      s.px += s.vx * dt;
      s.py += s.vy * dt;
      s.pz += s.vz * dt;
      const sc = THREE.MathUtils.lerp(s.scale0, s.scale1, u);
      _dummy.position.set(s.px, s.py, s.pz);
      _dummy.rotation.set(0, Math.atan2(s.vx, s.vz), 0);
      _dummy.scale.set(sc, sc, sc * 1.4);
      _dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    // Emit & Update Wind Streaks above 145 km/h (or during NOS)
    streakTimer += dt;
    const emitRate = nosActive ? 0.015 : 0.032;
    if ((speedKmh > 145 || nosActive) && streakTimer >= emitRate) {
      streakTimer = 0;
      const slot = streakPool[streakCursor];
      streakCursor = (streakCursor + 1) % STREAK_COUNT;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.24;
      const rightX = -cosY;
      const rightZ = sinY;
      const lat = (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 4.5);
      const ahead = 14 + Math.random() * 14;
      slot.px = playerX + sinY * ahead + rightX * lat;
      slot.py = playerY + 0.5 + Math.random() * 2.4;
      slot.pz = playerZ + cosY * ahead + rightZ * lat;
      const vel = (speedKmh / 3.6) * 0.75;
      slot.vx = -sinY * vel;
      slot.vy = 0;
      slot.vz = -cosY * vel;
    }

    const yaw = Math.atan2(sinY, cosY);
    for (let i = 0; i < STREAK_COUNT; i++) {
      const s = streakPool[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        _dummy.scale.set(0, 0, 0);
        _dummy.position.set(0, -999, 0);
        _dummy.updateMatrix();
        streakMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const u = s.life / s.maxLife;
      s.px += s.vx * dt;
      s.pz += s.vz * dt;
      const fade = 1 - u;
      _dummy.position.set(s.px, s.py, s.pz);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(fade, fade, 0.7 + (nosActive ? 0.8 : 0.3));
      _dummy.updateMatrix();
      streakMesh.setMatrixAt(i, _dummy.matrix);
    }
    streakMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    spriteTex.dispose();
    smokeGeo.dispose();
    smokeMat.dispose();
    sparkGeo.dispose();
    sparkMat.dispose();
    streakGeo.dispose();
    streakMat.dispose();
  };

  return { group, emitDriftSmoke, emitSparks, update, dispose };
}
