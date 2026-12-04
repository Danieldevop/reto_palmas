import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCarMesh, type CarBodyStyle, type CarRig } from '../laspalmas/buildCarMesh';
import { buildCarRigFromGlb, loadGlbModel } from '../laspalmas/glbLoader';
import type { StanceSetup } from '../types';

interface CarStudioViewportProps {
  carBodyStyle: CarBodyStyle;
  carColor: string;
  plateText?: string;
  customGlbId?: string;
  customGlbYawDeg?: number;
  stance?: StanceSetup;
  stanceEnabled?: boolean;
}

export const CarStudioViewport: React.FC<CarStudioViewportProps> = ({
  carBodyStyle,
  carColor,
  plateText = 'PALMAS2',
  customGlbId,
  customGlbYawDeg = 0,
  stance,
  stanceEnabled = true,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loadingGlb, setLoadingGlb] = useState(false);
  const [glbError, setGlbError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const activeRigRef = useRef<CarRig | null>(null);

  // Initialize studio Three.js canvas + OrbitControls + RoomEnvironment once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 380;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeceeef);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    pmrem.dispose();
    roomEnv.dispose();

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcad0d8, 1.05);
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.75);
    keyLight.position.set(5.2, 6.8, 5.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0004;
    }
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
    rimLight.position.set(-5.5, 3.2, -4.5);
    scene.add(hemi, keyLight, rimLight);

    // Subtle studio floor shadow receiver
    const floorGeo = new THREE.CircleGeometry(11, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const camera = new THREE.PerspectiveCamera(30, width / height, 0.2, 80);
    // Framed slightly to the right in the studio so left hero copy stays clear
    camera.position.set(4.5, 1.32, 4.9);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 3.6;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(-0.65, 0.56, 0.15);
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.55;
    controls.update();

    let isDragging = false;
    const onControlStart = () => {
      isDragging = true;
      controls.autoRotate = false;
    };
    const onControlEnd = () => {
      isDragging = false;
      if (!isSoftwareGl) controls.autoRotate = true;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.round(entry.contentRect.width));
      const h = Math.max(180, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(mount);

    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 120);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      if (!isDragging) controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 30);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (activeRigRef.current) {
        scene.remove(activeRigRef.current.root);
        activeRigRef.current.disposables.forEach((d) => d.dispose());
        activeRigRef.current = null;
      }
      floorGeo.dispose();
      floorMat.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  // Swap car mesh or custom GLB when selection, paint, or stance changes
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    let cancelled = false;
    setGlbError(null);

    const replaceRig = (nextRig: CarRig) => {
      if (activeRigRef.current) {
        scene.remove(activeRigRef.current.root);
        activeRigRef.current.disposables.forEach((d) => d.dispose());
      }
      nextRig.root.rotation.y = 0.25;
      scene.add(nextRig.root);
      activeRigRef.current = nextRig;
    };

    const loadBuiltIn = () => {
      const rig = buildCarMesh({
        colorHex: carColor,
        plateText,
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        isPlayer: false,
        stance,
        stanceEnabled,
        bodyStyle: carBodyStyle,
      });
      replaceRig(rig);
    };

    if (!customGlbId) {
      setLoadingGlb(false);
      loadBuiltIn();
      return;
    }

    setLoadingGlb(true);
    void (async () => {
      try {
        const stored = await loadGlbModel(customGlbId);
        if (cancelled) return;
        if (!stored) {
          setGlbError('No se encontró el archivo GLB guardado.');
          loadBuiltIn();
          setLoadingGlb(false);
          return;
        }
        const rig = await buildCarRigFromGlb({
          buffer: stored.buffer,
          yawOffsetDeg: customGlbYawDeg ?? stored.yawOffsetDeg,
          isPlayer: false,
        });
        if (cancelled) {
          rig.disposables.forEach((d) => d.dispose());
          return;
        }
        replaceRig(rig);
        setLoadingGlb(false);
      } catch {
        if (cancelled) return;
        setGlbError('Archivo GLB incompatible o corrupto; mostrando vehículo base.');
        loadBuiltIn();
        setLoadingGlb(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [carBodyStyle, carColor, plateText, customGlbId, customGlbYawDeg, stance, stanceEnabled]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {loadingGlb && (
        <div className="pointer-events-none absolute bottom-4 right-5 rounded-full bg-[#111317]/85 px-3.5 py-1.5 text-[11px] font-medium text-white">
          Cargando modelo 3D .GLB…
        </div>
      )}

      {glbError && (
        <div className="pointer-events-none absolute bottom-4 right-5 rounded-lg bg-red-600/90 px-3 py-1.5 text-[11px] font-medium text-white">
          {glbError}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#eceeef] text-xs font-medium text-[#111317]">
          Restaurando vista 3D del showroom…
        </div>
      )}
    </div>
  );
};
