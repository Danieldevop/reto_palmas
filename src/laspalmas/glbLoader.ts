import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCarMesh, type CarBodyStyle, type CarRig } from './buildCarMesh';
import { createContactShadowTexture } from './proceduralTextures';
import { CATALOG_CARS } from './carCatalog';

export interface StoredGlbModel {
  id: string;
  name: string;
  fileName: string;
  sizeBytes: number;
  addedAt: string;
  yawOffsetDeg: number;
  buffer: ArrayBuffer;
}

export type GlbModelMeta = Omit<StoredGlbModel, 'buffer'>;

const DB_NAME = 'nfsu2_laspalmas_glb_v1';
const STORE_NAME = 'models';

function openGlbDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveGlbModel(file: File): Promise<GlbModelMeta> {
  const buffer = await file.arrayBuffer();
  const cleanName = file.name.replace(/\.(glb|gltf)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Vehículo GLB';
  const entry: StoredGlbModel = {
    id: `glb_${Date.now()}`,
    name: cleanName,
    fileName: file.name,
    sizeBytes: file.size,
    addedAt: new Date().toLocaleDateString(),
    yawOffsetDeg: 0,
    buffer,
  };
  const db = await openGlbDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  const { buffer: _ignored, ...meta } = entry;
  return meta;
}

export async function listGlbModelsMeta(): Promise<GlbModelMeta[]> {
  try {
    const db = await openGlbDb();
    const all = await new Promise<StoredGlbModel[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredGlbModel[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all.map(({ buffer: _b, ...meta }) => meta);
  } catch {
    return [];
  }
}

export async function loadGlbModel(id: string): Promise<StoredGlbModel | null> {
  try {
    const db = await openGlbDb();
    const res = await new Promise<StoredGlbModel | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as StoredGlbModel | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res ?? null;
  } catch {
    return null;
  }
}

export async function updateGlbYawOffset(id: string, yawOffsetDeg: number): Promise<void> {
  const model = await loadGlbModel(id);
  if (!model) return;
  model.yawOffsetDeg = ((yawOffsetDeg % 360) + 360) % 360;
  const db = await openGlbDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(model);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function deleteGlbModel(id: string): Promise<void> {
  try {
    const db = await openGlbDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore storage errors
  }
}

function disposeObjectSubtree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    mats.forEach((mat) => {
      const anyMat = mat as unknown as Record<string, unknown>;
      Object.values(anyMat).forEach((val) => {
        if (val && typeof val === 'object' && 'isTexture' in val && (val as THREE.Texture).isTexture) {
          (val as THREE.Texture).dispose();
        }
      });
      mat.dispose();
    });
  });
}

export async function buildCarRigFromGlb(options: {
  buffer: ArrayBuffer;
  yawOffsetDeg?: number;
  isPlayer: boolean;
  glowColor?: string;
}): Promise<CarRig> {
  const { buffer, yawOffsetDeg = 0, isPlayer, glowColor = '#3b82f6' } = options;

  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
  loader.setDRACOLoader(dracoLoader);

  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer.slice(0), '', resolve, reject);
  });
  dracoLoader.dispose();

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const model = gltf.scene;
  const spinMeshes: THREE.Object3D[] = [];

  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = isPlayer;
      m.receiveShadow = true;
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          if ('envMapIntensity' in mat) {
            (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.05;
          }
        });
      }
    }
    if (/wheel|tire|tyre|rim|llanta|rueda/i.test(child.name)) {
      spinMeshes.push(child);
    }
  });

  // Apply user yaw correction first so bounding box & grounding match driving axis (+Z forward)
  const pivotHolder = new THREE.Group();
  pivotHolder.rotation.y = THREE.MathUtils.degToRad(yawOffsetDeg);
  pivotHolder.add(model);
  pivotHolder.updateMatrixWorld(true);

  const rawBox = new THREE.Box3().setFromObject(pivotHolder);
  const size = rawBox.getSize(new THREE.Vector3());
  const center = rawBox.getCenter(new THREE.Vector3());

  // Normalize length/width to match our 4.65m Las Palmas chassis scale
  const horizMax = Math.max(size.x, size.z, 0.001);
  const scale = 4.65 / horizMax;
  pivotHolder.scale.setScalar(scale);
  pivotHolder.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(pivotHolder);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  pivotHolder.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
  bodyGroup.add(pivotHolder);

  // Grounded contact shadow & dummy articulation targets so driving physics works seamlessly
  const shadowTex = createContactShadowTexture();
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const shadowQuadGeo = new THREE.PlaneGeometry(2.85, 5.45);
  shadowQuadGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(shadowQuadGeo, contactShadowMat);
  contactShadow.position.set(0, 0.025, 0);
  root.add(contactShadow);

  const dummyGeo = new THREE.BufferGeometry();
  const dummyMat = new THREE.MeshBasicMaterial({ visible: false });
  const hoodMesh = new THREE.Mesh(dummyGeo, dummyMat);
  const leftDoor = new THREE.Mesh(dummyGeo, dummyMat);
  const rightDoor = new THREE.Mesh(dummyGeo, dummyMat);

  const taillightsMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 });

  const fl = new THREE.Group();
  const fr = new THREE.Group();
  const rl = new THREE.Group();
  const rr = new THREE.Group();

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

    underglow = new THREE.PointLight(new THREE.Color(glowColor), 4.2, 5.2, 1.8);
    underglow.position.set(0, 0.18, 0);
    root.add(underglow);
  }

  // Keep `center` referenced so TS never flags unused
  void center;

  return {
    root,
    bodyGroup,
    wheels: { fl, fr, rl, rr, spinMeshes },
    hoodMesh,
    leftDoor,
    rightDoor,
    headlights: [],
    taillightsMat,
    nosFlames: [],
    headlightSpot,
    headlightTarget,
    underglow,
    disposables: [
      shadowTex,
      contactShadowMat,
      shadowQuadGeo,
      dummyGeo,
      dummyMat,
      taillightsMat,
      { dispose: () => disposeObjectSubtree(model) },
    ],
  };
}

/**
 * Generates crisp off-white automotive studio thumbnails directly from our real 3D car meshes
 * so every card in the showroom grid displays a genuine studio-lit 3/4 photograph.
 */
const thumbnailCache = new Map<string, string>();

export function renderCatalogThumbnails(): Record<string, string> {
  const result: Record<string, string> = {};
  const missing = CATALOG_CARS.filter((c) => !thumbnailCache.has(`${c.id}_${c.defaultPaint}`));
  if (missing.length === 0) {
    CATALOG_CARS.forEach((c) => {
      result[c.id] = thumbnailCache.get(`${c.id}_${c.defaultPaint}`)!;
    });
    return result;
  }

  const width = 460;
  const height = 270;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf7f8fa);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new RoomEnvironment();
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  env.dispose();

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd4d8df, 1.15);
  const key = new THREE.DirectionalLight(0xfffaf0, 1.65);
  key.position.set(4.5, 6.0, 5.5);
  const rim = new THREE.DirectionalLight(0xdbeafe, 0.85);
  rim.position.set(-5.0, 3.0, -4.5);
  scene.add(hemi, key, rim);

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.2, 50);
  camera.position.set(4.25, 1.48, 4.35);
  camera.lookAt(0, 0.56, 0.12);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  for (const car of CATALOG_CARS) {
    const cacheKey = `${car.id}_${car.defaultPaint}`;
    if (!thumbnailCache.has(cacheKey)) {
      const rig = buildCarMesh({
        colorHex: car.defaultPaint,
        maxAnisotropy: maxAniso,
        isPlayer: false,
        bodyStyle: car.bodyStyle as CarBodyStyle,
      });
      rig.root.rotation.y = 0.08;
      scene.add(rig.root);
      renderer.render(scene, camera);
      thumbnailCache.set(cacheKey, renderer.domElement.toDataURL('image/png'));
      scene.remove(rig.root);
      rig.disposables.forEach((d) => d.dispose());
    }
    result[car.id] = thumbnailCache.get(cacheKey)!;
  }

  scene.environment?.dispose();
  renderer.dispose();
  return result;
}

const glbThumbCache = new Map<string, string>();

export async function renderGlbThumbnail(
  id: string,
  buffer: ArrayBuffer,
  yawOffsetDeg = 0,
): Promise<string | null> {
  const cacheKey = `${id}_${yawOffsetDeg}`;
  const existing = glbThumbCache.get(cacheKey);
  if (existing) return existing;

  try {
    const rig = await buildCarRigFromGlb({
      buffer,
      yawOffsetDeg,
      isPlayer: false,
    });

    const width = 460;
    const height = 270;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f8fa);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    scene.environment = pmrem.fromScene(env, 0.04).texture;
    pmrem.dispose();
    env.dispose();

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd4d8df, 1.15);
    const key = new THREE.DirectionalLight(0xfffaf0, 1.65);
    key.position.set(4.5, 6.0, 5.5);
    const rim = new THREE.DirectionalLight(0xdbeafe, 0.85);
    rim.position.set(-5.0, 3.0, -4.5);
    scene.add(hemi, key, rim, rig.root);

    rig.root.rotation.y = 0.08;
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.2, 50);
    camera.position.set(4.25, 1.48, 4.35);
    camera.lookAt(0, 0.56, 0.12);

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    glbThumbCache.set(cacheKey, dataUrl);

    scene.remove(rig.root);
    rig.disposables.forEach((d) => d.dispose());
    scene.environment?.dispose();
    renderer.dispose();
    return dataUrl;
  } catch {
    return null;
  }
}
