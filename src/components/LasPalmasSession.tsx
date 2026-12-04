import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Flag,
  MapPin,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type { Profile, ScreenshotItem, SettingsState } from '../types';
import { synthAudio } from '../audio/synthAudio';
import {
  LAS_PALMAS_LANDMARKS,
  LasPalmasTrack,
  RACE_MODES,
  ROAD_HALF_WIDTH,
  type RaceModeId,
} from '../laspalmas/trackData';
import { buildLasPalmasEnvironment, type AtmospherePreset } from '../laspalmas/buildTrackScene';
import { buildCarMesh, type CarRig } from '../laspalmas/buildCarMesh';
import { buildCarRigFromGlb, loadGlbModel } from '../laspalmas/glbLoader';
import { createNfsmwPostPipeline, type PostPipeline } from '../laspalmas/postProcessing';
import { createParticleEffects } from '../laspalmas/particles';

interface LasPalmasSessionProps {
  settings: SettingsState;
  profile: Profile | undefined;
  initialMode: RaceModeId;
  initialT?: number;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onCaptureScreenshot: (item: ScreenshotItem) => void;
  onQuit: (playedSeconds: number, raceResult?: { mode: RaceModeId; timeSec: number; rank: number }) => void;
}

interface AiCarState {
  name: string;
  rig: CarRig;
  t: number;
  laneOffset: number;
  baseSpeed: number;
  dir: 1 | -1;
  sampleIdx: number;
}

// Pre-allocated math helpers outside the render loop (Zero-GC)
const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _origin = new THREE.Vector3(0, 0, 0);
const _up = new THREE.Vector3(0, 1, 0);
const _carQuat = new THREE.Quaternion();
const _rotMatrix = new THREE.Matrix4();

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export const LasPalmasSession: React.FC<LasPalmasSessionProps> = ({
  settings,
  profile,
  initialMode,
  initialT,
  onUpdateSettings,
  onCaptureScreenshot,
  onQuit,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const startWallTimeRef = useRef<number>(Date.now());
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const postPipelineRef = useRef<PostPipeline | null>(null);
  const applyAtmosphereRef = useRef<(preset: AtmospherePreset) => void>(() => {});

  const [mode, setMode] = useState<RaceModeId>(initialMode);
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>('mw2005');
  const [hudHidden, setHudHidden] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [f9Open, setF9Open] = useState(false);
  const [fpsMode, setFpsMode] = useState<SettingsState['fps_counter']>(settings.fps_counter);
  const [cameraView, setCameraView] = useState<0 | 1 | 2 | 3>(0); // 0=Chase, 1=Close, 2=Hood, 3=Bumper
  const [driftMode, setDriftMode] = useState(false);
  const [highBeam, setHighBeam] = useState(false);
  const [headlightsOn, setHeadlightsOn] = useState(true);
  const [showoffStep, setShowoffStep] = useState(0);
  const [speedbreakerToggle, setSpeedbreakerToggle] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [hud, setHud] = useState({
    fps: 60,
    speedKmh: 0,
    rpm: 950,
    gear: 1,
    nos: 100,
    speedbreaker: 100,
    speedbreakerActive: false,
    km: 0,
    altitudeM: 1525,
    landmark: 'Glorieta San Diego',
    progress: 0,
    rank: 1,
    totalRacers: 4,
    raceElapsed: 0,
    countdown: 0,
    finished: false,
    finishRank: 1,
    finishTime: 0,
    driftCurrent: 0,
    driftTotal: 0,
    driftMult: 1,
    playerX: 0,
    playerZ: 0,
    rivalPoints: [] as { x: number; z: number; name: string }[],
  });

  const track = useMemo(() => new LasPalmasTrack(650), []);

  const minimapData = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    track.samples.forEach((s) => {
      if (s.pos.x < minX) minX = s.pos.x;
      if (s.pos.x > maxX) maxX = s.pos.x;
      if (s.pos.z < minZ) minZ = s.pos.z;
      if (s.pos.z > maxZ) maxZ = s.pos.z;
    });
    const pad = 90;
    minX -= pad;
    maxX += pad;
    minZ -= pad;
    maxZ += pad;
    const w = maxX - minX;
    const h = maxZ - minZ;
    const toSvg = (x: number, z: number) => ({
      x: ((x - minX) / w) * 140,
      y: ((z - minZ) / h) * 190,
    });
    const points = track.samples
      .filter((_, i) => i % 5 === 0)
      .map((s) => {
        const pt = toSvg(s.pos.x, s.pos.z);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');
    const landmarks = LAS_PALMAS_LANDMARKS.map((lm) => {
      const s = track.getSampleAtT(lm.t);
      return { ...lm, pt: toSvg(s.pos.x, s.pos.z) };
    });
    return { points, toSvg, landmarks };
  }, [track]);

  const keysRef = useRef<Set<string>>(new Set());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const atmosphereRef = useRef(atmosphere);
  atmosphereRef.current = atmosphere;
  const cameraViewRef = useRef(cameraView);
  cameraViewRef.current = cameraView;
  const driftModeRef = useRef(driftMode);
  driftModeRef.current = driftMode;
  const headlightsRef = useRef(headlightsOn);
  headlightsRef.current = headlightsOn;
  const highBeamRef = useRef(highBeam);
  highBeamRef.current = highBeam;
  const showoffRef = useRef(showoffStep);
  showoffRef.current = showoffStep;
  const speedbreakerToggleRef = useRef(speedbreakerToggle);
  speedbreakerToggleRef.current = speedbreakerToggle;

  const simRef = useRef({
    x: 0,
    y: 0,
    z: 0,
    yaw: Math.PI,
    speed: 0,
    lateralSlip: 0,
    steerAngle: 0,
    nos: 100,
    speedbreaker: 100,
    sampleIdx: 0,
    t: 0.015,
    wheelSpin: 0,
    driftCurrent: 0,
    driftTotal: 0,
    driftMult: 1,
    countdown: 0,
    raceElapsed: 0,
    finished: false,
    finishRank: 1,
    finishTime: 0,
    camPosInitialized: false,
    smokeAccum: 0,
  });

  const resetToMode = useRef<(nextMode: RaceModeId, customT?: number) => void>(() => {});

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  const toggleAtmosphere = () => {
    const next: AtmospherePreset = atmosphereRef.current === 'mw2005' ? 'night' : 'mw2005';
    setAtmosphere(next);
    applyAtmosphereRef.current(next);
    setToast(
      next === 'mw2005'
        ? 'Atmósfera: Most Wanted 2005 (Atardecer Dorado)'
        : 'Atmósfera: Nocturno Medellín',
    );
  };

  const snapPhoto = () => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    try {
      if (postPipelineRef.current) {
        postPipelineRef.current.composer.render();
      } else {
        renderer.render(scene, camera);
      }
      const dataUrl = renderer.domElement.toDataURL('image/png');
      onCaptureScreenshot({
        id: `shot_${Date.now()}`,
        dataUrl,
        createdAt: new Date().toLocaleTimeString(),
        location: `${hud.landmark} (Km ${hud.km.toFixed(1)})`,
        car: profile?.car ?? 'BMW M3 GTR (E46)',
      });
      setToast('Foto guardada en Partidas -> Capturas (F12)');
    } catch {
      setToast('No se pudo capturar la imagen');
    }
  };

  useEffect(() => {
    synthAudio.startEngine();
    return () => {
      synthAudio.stopEngine();
    };
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9' || e.key === 'Escape') {
        e.preventDefault();
        setF9Open((v) => !v);
        return;
      }
      if (e.key === 'F10') {
        e.preventDefault();
        setHudHidden((v) => !v);
        return;
      }
      if (e.key === 'F8') {
        e.preventDefault();
        setFpsMode((p) => (p === 'off' ? 'on' : p === 'on' ? 'detailed' : 'off'));
        return;
      }
      if (e.key === 'F12') {
        e.preventDefault();
        snapPhoto();
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'c' && !e.repeat) {
        setCameraView((v) => ((v + 1) % 4) as 0 | 1 | 2 | 3);
      } else if (lower === 'q' && !e.repeat) {
        setSpeedbreakerToggle((v) => !v);
      } else if (lower === 'x' && !e.repeat) {
        setDriftMode((v) => !v);
        setToast(!driftModeRef.current ? 'Modo Drift ACTIVADO' : 'Modo Drift DESACTIVADO');
      } else if (lower === 'g' && !e.repeat) {
        setHeadlightsOn((v) => !v);
        setHighBeam(true);
      } else if (lower === 'o' && !e.repeat) {
        if (Math.abs(simRef.current.speed) < 8) {
          setShowoffStep((v) => (v + 1) % 3);
        }
      } else if (lower === 'n' && !e.repeat) {
        synthAudio.playHorn(settingsRef.current.horn, settingsRef.current.sound);
      } else if (lower === 'r' && !e.repeat) {
        const s = track.getSampleAtT(simRef.current.t);
        const dirSign = RACE_MODES.find((m) => m.id === modeRef.current)?.direction ?? 1;
        simRef.current.x = s.pos.x;
        simRef.current.y = s.pos.y;
        simRef.current.z = s.pos.z;
        simRef.current.yaw = Math.atan2(s.tangent.x * dirSign, s.tangent.z * dirSign);
        simRef.current.speed = 0;
        simRef.current.lateralSlip = 0;
        setToast('Vehículo reubicado en la calzada');
      } else if (lower === 'h' && !e.repeat) {
        setDockCollapsed((v) => !v);
      }

      keysRef.current.add(lower);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(lower)) {
        e.preventDefault();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'g') setHighBeam(false);
      keysRef.current.delete(lower);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  // Main Three.js WebGL Initialization, Post-Processing & Physics Loop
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

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && settingsRef.current.fsaa,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12 * (settingsRef.current.exposure / 100);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const mwFogColor = 0xa98253;
    const nightFogColor = 0x070a10;
    const fog = new THREE.FogExp2(mwFogColor, 0.00085);
    scene.background = new THREE.Color(mwFogColor);
    scene.fog = fog;
    sceneRef.current = scene;

    // Procedural studio environment for clearcoat reflections & wet asphalt sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    pmremGenerator.dispose();
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(64, width / height, 0.2, 3200);
    cameraRef.current = camera;

    // NFSMW 2005 Golden-Hour Lighting Rig (Balanced Sky/Ground Hemisphere + Sun DirectionalLight)
    const hemiLight = new THREE.HemisphereLight(0x8db6db, 0x3b3022, 0.80);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffd08a, 1.80);
    sunLight.position.set(-120, 95, -140);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 560;
      const d = 95;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.00045;
      sunLight.shadow.normalBias = 0.025;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Build Av. Las Palmas 3D Corridor
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const envBuilt = buildLasPalmasEnvironment(track, maxAnisotropy, settingsRef.current.hud_pack !== 'original');
    scene.add(envBuilt.group);

    // Particle FX System (Drift Smoke, Scrape Sparks, High-Speed Wind Streaks)
    const particles = createParticleEffects();
    scene.add(particles.group);

    // Atmosphere switching helper (Most Wanted 2005 vs Nocturno)
    const applyAtmosphere = (preset: AtmospherePreset) => {
      const isNight = preset === 'night';
      envBuilt.setAtmosphere(preset);
      fog.color.setHex(isNight ? nightFogColor : mwFogColor);
      fog.density = isNight ? 0.0020 : 0.00085;
      (scene.background as THREE.Color).setHex(isNight ? nightFogColor : mwFogColor);

      if (isNight) {
        hemiLight.color.setHex(0x4f6d9a);
        hemiLight.groundColor.setHex(0x16201a);
        hemiLight.intensity = 0.82;
        sunLight.color.setHex(0xfff1d6);
        sunLight.intensity = 1.15;
      } else {
        hemiLight.color.setHex(0x8db6db);
        hemiLight.groundColor.setHex(0x3b3022);
        hemiLight.intensity = 0.80;
        sunLight.color.setHex(0xffd08a);
        sunLight.intensity = 1.80;
      }
    };
    applyAtmosphereRef.current = applyAtmosphere;
    applyAtmosphere(atmosphereRef.current);

    // Build Player Car
    const playerBodyStyle =
      profile?.carColor === 'mw_gtr' || profile?.car?.includes('M3 GTR')
        ? 'm3_gtr'
        : profile?.carColor === 'mw_webster' ||
            profile?.carColor === 'mw_jv' ||
            profile?.carColor === 'mw_baron' ||
            profile?.carColor === 'mw_ronnie'
          ? 'supercar'
          : profile?.car?.includes('Evo') ||
              profile?.car?.includes('Impreza') ||
              profile?.car?.includes('Corolla')
            ? 'sedan'
            : 'coupe';

    let disposed = false;
    let playerCar: CarRig = buildCarMesh({
      colorHex: profile?.carColor ?? 'mw_gtr',
      plateText: settingsRef.current.license_plate || 'PALMAS2',
      maxAnisotropy,
      isPlayer: true,
      stance: profile?.stance,
      stanceEnabled: settingsRef.current.stance,
      bodyStyle: playerBodyStyle,
    });
    scene.add(playerCar.root);

    if (profile?.customGlbId) {
      const targetGlbId = profile.customGlbId;
      const targetYaw = profile.customGlbYawDeg ?? 0;
      void (async () => {
        try {
          const stored = await loadGlbModel(targetGlbId);
          if (!stored || disposed) return;
          const glbRig = await buildCarRigFromGlb({
            buffer: stored.buffer,
            yawOffsetDeg: targetYaw || stored.yawOffsetDeg,
            isPlayer: true,
          });
          if (disposed) {
            glbRig.disposables.forEach((d) => d.dispose());
            return;
          }
          glbRig.root.position.copy(playerCar.root.position);
          glbRig.root.rotation.copy(playerCar.root.rotation);
          glbRig.bodyGroup.rotation.copy(playerCar.bodyGroup.rotation);
          scene.remove(playerCar.root);
          playerCar.disposables.forEach((d) => d.dispose());
          playerCar = glbRig;
          scene.add(playerCar.root);
          setToast(`Modelo 3D cargado: ${stored.name}`);
        } catch {
          if (!disposed) setToast('No se pudo cargar el .GLB; usando chasis base');
        }
      })();
    }

    // Build 3 AI Rivals (Most Wanted Blacklist-inspired rides)
    const rivalConfigs = [
      { name: 'WEBSTER', color: 'mw_webster', style: 'supercar' as const, plate: 'C6BL50', laneOffset: -3.4, speed: 58 },
      { name: 'JV', color: 'mw_jv', style: 'supercar' as const, plate: 'VIPER04', laneOffset: 3.4, speed: 55 },
      { name: 'BARON', color: 'mw_baron', style: 'supercar' as const, plate: 'CAYMAN', laneOffset: -1.6, speed: 52 },
    ];
    const rivals: AiCarState[] = rivalConfigs.map((rc) => {
      const rig = buildCarMesh({
        colorHex: rc.color,
        plateText: rc.plate,
        maxAnisotropy,
        isPlayer: false,
        bodyStyle: rc.style,
      });
      scene.add(rig.root);
      return {
        name: rc.name,
        rig,
        t: 0.02,
        laneOffset: rc.laneOffset,
        baseSpeed: rc.speed,
        dir: 1,
        sampleIdx: 10,
      };
    });

    // Build 8 Ambient Mountain Traffic Vehicles (clean sedan silhouettes)
    const trafficColors = ['#94a3b8', '#475569', '#b91c1c', '#ca8a04', '#334155', '#cbd5e1'];
    const traffic: AiCarState[] = Array.from({ length: 8 }, (_, idx) => {
      const dir: 1 | -1 = idx % 2 === 0 ? 1 : -1;
      const rig = buildCarMesh({
        colorHex: trafficColors[idx % trafficColors.length],
        maxAnisotropy,
        isPlayer: false,
        bodyStyle: 'sedan',
      });
      scene.add(rig.root);
      return {
        name: `Traffic ${idx + 1}`,
        rig,
        t: 0.08 + idx * 0.11,
        laneOffset: dir === 1 ? 3.8 : -3.8,
        baseSpeed: 21 + (idx % 3) * 4,
        dir,
        sampleIdx: Math.floor((0.08 + idx * 0.11) * (track.samples.length - 1)),
      };
    });

    // Post-Processing Pipeline (Bloom + Rockport Amber Grade + Radial Speed-Blur) on Hardware GPU
    let postPipeline: PostPipeline | null = null;
    if (!isSoftwareGl) {
      postPipeline = createNfsmwPostPipeline(renderer, scene, camera, width, height);
      postPipelineRef.current = postPipeline;
    }

    const applyModeSetup = (nextMode: RaceModeId, customT?: number) => {
      const cfg = RACE_MODES.find((m) => m.id === nextMode) ?? RACE_MODES[0];
      const spawnT = customT ?? cfg.startT;
      const s = track.getSampleAtT(spawnT);
      const sim = simRef.current;
      sim.t = spawnT;
      sim.sampleIdx = Math.round(spawnT * (track.samples.length - 1));
      sim.x = s.pos.x + (cfg.hasRivals ? s.right.x * 2.5 : 0);
      sim.y = s.pos.y;
      sim.z = s.pos.z + (cfg.hasRivals ? s.right.z * 2.5 : 0);
      sim.yaw = Math.atan2(s.tangent.x * cfg.direction, s.tangent.z * cfg.direction);
      sim.speed = 0;
      sim.lateralSlip = 0;
      sim.nos = 100;
      sim.speedbreaker = 100;
      sim.driftCurrent = 0;
      sim.finished = false;
      sim.raceElapsed = 0;
      sim.countdown = cfg.id === 'free_roam' ? 0 : 3.2;
      sim.camPosInitialized = false;

      rivals.forEach((rv, idx) => {
        rv.rig.root.visible = cfg.hasRivals;
        rv.dir = cfg.direction;
        const rT = Math.max(0.01, Math.min(0.99, spawnT + cfg.direction * 0.004 * (idx + 1)));
        rv.t = rT;
        const rs = track.getSampleAtT(rT);
        rv.rig.root.position.set(
          rs.pos.x + rs.right.x * rv.laneOffset,
          rs.pos.y,
          rs.pos.z + rs.right.z * rv.laneOffset,
        );
        rv.rig.root.rotation.y = Math.atan2(rs.tangent.x * cfg.direction, rs.tangent.z * cfg.direction);
      });
    };
    resetToMode.current = applyModeSetup;
    applyModeSetup(initialMode, initialT);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      postPipeline?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    let fpsFrames = 0;
    let fpsAccum = 0;
    let currentFps = 60;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const keys = keysRef.current;
      const curCfg = RACE_MODES.find((m) => m.id === modeRef.current) ?? RACE_MODES[0];
      const curSet = settingsRef.current;

      renderer.toneMappingExposure = 1.12 * (curSet.exposure / 100);

      // Speedbreaker Bullet-Time logic (Q key toggle)
      const sbActive = speedbreakerToggleRef.current && sim.speedbreaker > 1.5 && sim.countdown <= 0;
      if (sbActive) {
        sim.speedbreaker = Math.max(0, sim.speedbreaker - 22 * rawDt);
        if (sim.speedbreaker <= 1.5) setSpeedbreakerToggle(false);
      } else {
        sim.speedbreaker = Math.min(100, sim.speedbreaker + 10 * rawDt);
      }
      const dt = sbActive ? rawDt * 0.44 : rawDt;

      // Race countdown
      if (sim.countdown > 0) {
        sim.countdown = Math.max(0, sim.countdown - rawDt);
      } else if (curCfg.id !== 'free_roam' && !sim.finished) {
        sim.raceElapsed += dt;
      }

      const canDrive = sim.countdown <= 0;
      const throttle = canDrive && (keys.has('w') || keys.has('arrowup'));
      const brake = canDrive && (keys.has('s') || keys.has('arrowdown'));
      const steerLeft = keys.has('a') || keys.has('arrowleft');
      const steerRight = keys.has('d') || keys.has('arrowright');
      const nosActive = canDrive && (keys.has('alt') || keys.has('shift')) && sim.nos > 1 && throttle;
      const handbrake = canDrive && keys.has(' ');
      const lookBack = keys.has('b');

      // Longitudinal Physics
      const topSpeed = nosActive ? 80 : 63;
      const accel = nosActive ? 45 : 25;

      if (throttle) {
        sim.speed = Math.min(topSpeed, sim.speed + accel * dt);
      } else if (brake) {
        if (sim.speed > 2) {
          sim.speed = Math.max(0, sim.speed - 46 * dt);
        } else {
          sim.speed = Math.max(-22, sim.speed - 18 * dt);
        }
      } else {
        sim.speed *= Math.pow(0.55, dt);
        if (Math.abs(sim.speed) < 0.35) sim.speed = 0;
      }

      if (nosActive) {
        sim.nos = Math.max(0, sim.nos - 24 * dt);
      } else {
        sim.nos = Math.min(100, sim.nos + 7.5 * dt);
      }

      // Steering + Drift slip (extra crisp grip inside Speedbreaker!)
      const targetSteer = (steerLeft ? 1 : 0) - (steerRight ? 1 : 0);
      sim.steerAngle = THREE.MathUtils.damp(sim.steerAngle, targetSteer * 0.48, sbActive ? 18 : 11, rawDt);

      const sinY = Math.sin(sim.yaw);
      const cosY = Math.cos(sim.yaw);
      const rightX = -cosY;
      const rightZ = sinY;

      if (Math.abs(sim.speed) > 0.8) {
        const speedNorm = Math.min(1, Math.abs(sim.speed) / 14);
        const turnGain =
          (sbActive ? 2.85 : handbrake || driftModeRef.current ? 2.55 : 1.85) *
          speedNorm *
          (sim.speed >= 0 ? 1 : -1);
        sim.yaw += sim.steerAngle * turnGain * dt * 2.1;

        if ((handbrake || driftModeRef.current) && Math.abs(sim.speed) > 18) {
          sim.lateralSlip = THREE.MathUtils.damp(
            sim.lateralSlip,
            -sim.steerAngle * Math.min(14, Math.abs(sim.speed) * 0.28),
            6,
            dt,
          );
          if (Math.abs(sim.lateralSlip) > 2.2) {
            sim.driftCurrent += Math.round(Math.abs(sim.lateralSlip) * Math.abs(sim.speed) * dt * 2.4);
            sim.driftMult = Math.min(5, 1 + Math.floor(sim.driftCurrent / 750));
          }
        } else {
          sim.lateralSlip = THREE.MathUtils.damp(sim.lateralSlip, 0, sbActive ? 16 : 9, dt);
          if (sim.driftCurrent > 0) {
            sim.driftTotal += sim.driftCurrent * sim.driftMult;
            sim.driftCurrent = 0;
            sim.driftMult = 1;
          }
        }
      } else {
        sim.lateralSlip = THREE.MathUtils.damp(sim.lateralSlip, 0, 10, dt);
      }

      // Emit rear-tire drift smoke when sliding or handbraking
      const sliding =
        (Math.abs(sim.lateralSlip) > 2.4 || (handbrake && Math.abs(sim.speed) > 14)) &&
        Math.abs(sim.speed) > 10;
      if (sliding) {
        sim.smokeAccum += dt;
        if (sim.smokeAccum >= 0.032) {
          sim.smokeAccum = 0;
          const rearX = sim.x - sinY * 1.45;
          const rearZ = sim.z - cosY * 1.45;
          particles.emitDriftSmoke(
            rearX - rightX * 0.92,
            sim.y,
            rearZ - rightZ * 0.92,
            sinY * sim.speed,
            cosY * sim.speed,
          );
          particles.emitDriftSmoke(
            rearX + rightX * 0.92,
            sim.y,
            rearZ + rightZ * 0.92,
            sinY * sim.speed,
            cosY * sim.speed,
          );
        }
      }

      // Advance world X/Z position
      sim.x += (sinY * sim.speed + rightX * sim.lateralSlip) * dt;
      sim.z += (cosY * sim.speed + rightZ * sim.lateralSlip) * dt;

      // Project onto Av. Las Palmas spline for elevation & guardrail collision
      const proj = track.projectPoint(sim.x, sim.z, sim.sampleIdx);
      sim.sampleIdx = proj.idx;
      sim.t = proj.t;
      sim.y = proj.roadPos.y;

      const maxLat = ROAD_HALF_WIDTH - 1.3;
      if (Math.abs(proj.lateralOffset) > maxLat) {
        const hitSide = Math.sign(proj.lateralOffset);
        const clampedLat = hitSide * maxLat;
        sim.x = proj.roadPos.x + proj.right.x * clampedLat;
        sim.z = proj.roadPos.z + proj.right.z * clampedLat;
        if (Math.abs(sim.speed) > 16) {
          particles.emitSparks(
            sim.x + proj.right.x * hitSide * 0.85,
            sim.y,
            sim.z + proj.right.z * hitSide * 0.85,
            -proj.right.x * hitSide,
            -proj.right.z * hitSide,
            4,
          );
        }
        sim.speed *= 0.86;
        sim.lateralSlip *= 0.4;
      }

      // Orient car smoothly with road climb pitch (Zero-GC)
      _forward
        .set(sinY, proj.tangent.y * Math.sign(sinY * proj.tangent.x + cosY * proj.tangent.z || 1), cosY)
        .normalize();
      _rotMatrix.lookAt(_forward, _origin, _up);
      _carQuat.setFromRotationMatrix(_rotMatrix);
      playerCar.root.position.set(sim.x, sim.y + 0.03, sim.z);
      playerCar.root.rotation.set(0, sim.yaw, 0);

      const tangentAlign = sinY * proj.tangent.x + cosY * proj.tangent.z;
      playerCar.bodyGroup.rotation.x = THREE.MathUtils.damp(
        playerCar.bodyGroup.rotation.x,
        -proj.tangent.y * tangentAlign * 1.15,
        10,
        dt,
      );
      playerCar.bodyGroup.rotation.z = THREE.MathUtils.damp(
        playerCar.bodyGroup.rotation.z,
        -sim.steerAngle * Math.min(1, Math.abs(sim.speed) / 45) * 0.085,
        8,
        dt,
      );

      // Wheels & Showoff articulation
      sim.wheelSpin += sim.speed * dt * 2.4;
      playerCar.wheels.fl.rotation.y = sim.steerAngle;
      playerCar.wheels.fr.rotation.y = sim.steerAngle;
      playerCar.wheels.spinMeshes.forEach((w) => {
        w.rotation.x = sim.wheelSpin;
      });

      const hoodAngle = showoffRef.current >= 1 && Math.abs(sim.speed) < 3 ? -0.58 : 0;
      const doorAngle = showoffRef.current === 2 && Math.abs(sim.speed) < 3 ? 0.72 : 0;
      playerCar.hoodMesh.rotation.x = THREE.MathUtils.damp(playerCar.hoodMesh.rotation.x, hoodAngle, 9, rawDt);
      playerCar.leftDoor.rotation.y = THREE.MathUtils.damp(playerCar.leftDoor.rotation.y, -doorAngle, 9, rawDt);
      playerCar.rightDoor.rotation.y = THREE.MathUtils.damp(playerCar.rightDoor.rotation.y, doorAngle, 9, rawDt);

      // Headlights, Brake lights & NOS flames (subtle daytime headlight pool so road doesn't wash out)
      if (playerCar.headlightSpot) {
        const isNight = atmosphereRef.current === 'night';
        const baseIntensity = isNight ? 120 : 12;
        playerCar.headlightSpot.intensity = headlightsRef.current
          ? highBeamRef.current
            ? baseIntensity * 1.8
            : baseIntensity
          : 0;
        playerCar.headlightSpot.distance = highBeamRef.current ? 135 : 105;
      }
      playerCar.taillightsMat.emissiveIntensity = brake ? 3.8 : 1.15;
      playerCar.nosFlames.forEach((fl) => {
        fl.visible = nosActive;
        if (nosActive) {
          fl.scale.set(1, 0.85 + Math.random() * 0.6, 1);
        }
      });

      // Keep shadow light locked to player along sun vector
      if (!isSoftwareGl) {
        sunLight.position.set(
          sim.x + envBuilt.sunDirection.x * 160,
          sim.y + envBuilt.sunDirection.y * 160,
          sim.z + envBuilt.sunDirection.z * 160,
        );
        sunLight.target.position.set(sim.x, sim.y, sim.z);
        sunLight.target.updateMatrixWorld();
      }

      // Advance AI Rivals
      let playerRank = 1;
      if (curCfg.hasRivals) {
        rivals.forEach((rv, idx) => {
          if (sim.countdown <= 0) {
            const rubber =
              curSet.rubberbanding === 'off'
                ? 1
                : curSet.rubberbanding === 'no_boost'
                  ? 0.96
                  : rv.t < sim.t
                    ? 1.12
                    : 0.93;
            const dT = ((rv.baseSpeed * rubber) / track.totalLength) * dt * rv.dir;
            rv.t = Math.max(0.01, Math.min(0.99, rv.t + dT));
          }
          const rs = track.getSampleAtT(rv.t);
          const wave = Math.sin(now * 0.0007 + idx * 2) * 1.4;
          rv.rig.root.position.set(
            rs.pos.x + rs.right.x * (rv.laneOffset + wave),
            rs.pos.y + 0.03,
            rs.pos.z + rs.right.z * (rv.laneOffset + wave),
          );
          rv.rig.root.rotation.y = Math.atan2(rs.tangent.x * rv.dir, rs.tangent.z * rv.dir);
          rv.rig.wheels.spinMeshes.forEach((w) => {
            w.rotation.x += 18 * dt;
          });

          if (curCfg.direction === 1 ? rv.t > sim.t : rv.t < sim.t) {
            playerRank += 1;
          }
        });
      }

      // Advance Ambient Traffic + Ghost-mode collision
      traffic.forEach((trCar) => {
        const dT = (trCar.baseSpeed / track.totalLength) * dt * trCar.dir;
        trCar.t += dT;
        if (trCar.t > 0.97) trCar.t = 0.03;
        if (trCar.t < 0.03) trCar.t = 0.97;

        const ts = track.getSampleAtT(trCar.t);
        const tx = ts.pos.x + ts.right.x * trCar.laneOffset;
        const tz = ts.pos.z + ts.right.z * trCar.laneOffset;
        trCar.rig.root.position.set(tx, ts.pos.y + 0.03, tz);
        trCar.rig.root.rotation.y = Math.atan2(ts.tangent.x * trCar.dir, ts.tangent.z * trCar.dir);
        trCar.rig.wheels.spinMeshes.forEach((w) => {
          w.rotation.x += 10 * dt;
        });

        if (curSet.ghost_mode !== 'everything') {
          const dx = sim.x - tx;
          const dz = sim.z - tz;
          const dist2 = dx * dx + dz * dz;
          if (dist2 < 12.5) {
            const dist = Math.max(0.5, Math.sqrt(dist2));
            sim.x += (dx / dist) * (3.6 - dist) * 0.5;
            sim.z += (dz / dist) * (3.6 - dist) * 0.5;
            particles.emitSparks(sim.x - dx * 0.5, sim.y, sim.z - dz * 0.5, dx / dist, dz / dist, 7);
            sim.speed *= 0.65;
          }
        }
      });

      // Check Race Finish
      if (curCfg.id !== 'free_roam' && !sim.finished) {
        const reached = curCfg.direction === 1 ? sim.t >= curCfg.endT : sim.t <= curCfg.endT;
        if (reached) {
          sim.finished = true;
          sim.finishRank = playerRank;
          sim.finishTime = sim.raceElapsed;
          setToast(
            curCfg.hasRivals
              ? `¡Meta alcanzada! Posición ${playerRank}/4 · ${formatClock(sim.finishTime)}`
              : `¡Meta alcanzada! Tiempo: ${formatClock(sim.finishTime)}`,
          );
        }
      }

      // Smooth Chase / Hood / Bumper Camera with NFSMW Speed-Reactive FOV
      const speedKmh = Math.round(Math.abs(sim.speed) * 3.6);
      const targetFov = lookBack ? 68 : 61 + Math.min(21, speedKmh * 0.085) + (nosActive ? 5 : 0);
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, rawDt);
      camera.updateProjectionMatrix();

      const view = cameraViewRef.current;
      if (lookBack) {
        _camDesired.set(sim.x + sinY * 8.5, sim.y + 3.0, sim.z + cosY * 8.5);
        _camLookTarget.set(sim.x - sinY * 10, sim.y + 1.2, sim.z - cosY * 10);
      } else if (view === 2) {
        _camDesired.set(sim.x + sinY * 0.55, sim.y + 1.48, sim.z + cosY * 0.55);
        _camLookTarget.set(sim.x + sinY * 26, sim.y + 1.2 + proj.tangent.y * 12, sim.z + cosY * 26);
      } else if (view === 3) {
        _camDesired.set(sim.x + sinY * 2.4, sim.y + 0.72, sim.z + cosY * 2.4);
        _camLookTarget.set(sim.x + sinY * 26, sim.y + 0.7 + proj.tangent.y * 12, sim.z + cosY * 26);
      } else {
        const distBack = view === 1 ? 6.4 : 8.2;
        const heightUp = view === 1 ? 2.45 : 2.95;
        _camDesired.set(
          sim.x - sinY * distBack - rightX * sim.lateralSlip * 0.14,
          sim.y + heightUp,
          sim.z - cosY * distBack - rightZ * sim.lateralSlip * 0.14,
        );
        _camLookTarget.set(sim.x + sinY * 14, sim.y + 0.95, sim.z + cosY * 14);
      }

      if (!sim.camPosInitialized) {
        camera.position.copy(_camDesired);
        sim.camPosInitialized = true;
      } else {
        const camLambda = view >= 2 ? 28 : 11;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, camLambda, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, camLambda, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, camLambda, rawDt);
      }
      camera.lookAt(_camLookTarget);

      // Keep Sky Dome centered on camera
      envBuilt.skyMesh.position.copy(camera.position);

      // Update Particles
      particles.update(dt, sim.x, sim.y, sim.z, sinY, cosY, speedKmh, nosActive);

      // Update Web Audio engine + Transmission Whine
      const gear = Math.min(6, Math.max(1, Math.floor(speedKmh / 42) + 1));
      synthAudio.updateEngine(Math.min(1, speedKmh / 245), gear, curSet.gearbox_whine, curSet.sound);

      // Update React HUD at ~10 Hz
      fpsFrames += 1;
      fpsAccum += rawDt;
      hudTimer += rawDt;
      if (hudTimer >= 0.1) {
        if (fpsAccum >= 0.4) {
          currentFps = Math.round(fpsFrames / fpsAccum);
          fpsFrames = 0;
          fpsAccum = 0;
        }
        hudTimer = 0;
        const lm = track.getCurrentLandmark(sim.t);
        setHud({
          fps: currentFps,
          speedKmh,
          rpm: Math.round(950 + ((speedKmh % 42) / 42) * 6900),
          gear,
          nos: Math.round(sim.nos),
          speedbreaker: Math.round(sim.speedbreaker),
          speedbreakerActive: sbActive,
          km: track.getKmAtT(sim.t),
          altitudeM: track.getAltitudeAtT(sim.t),
          landmark: lm.name,
          progress: Math.round(sim.t * 100),
          rank: playerRank,
          totalRacers: 4,
          raceElapsed: sim.raceElapsed,
          countdown: sim.countdown,
          finished: sim.finished,
          finishRank: sim.finishRank,
          finishTime: sim.finishTime,
          driftCurrent: sim.driftCurrent,
          driftTotal: sim.driftTotal,
          driftMult: sim.driftMult,
          playerX: sim.x,
          playerZ: sim.z,
          rivalPoints: curCfg.hasRivals
            ? rivals.map((r) => ({ x: r.rig.root.position.x, z: r.rig.root.position.z, name: r.name }))
            : [],
        });
      }

      if (postPipeline) {
        postPipeline.update({
          speedKmh,
          speedbreakerActive: sbActive,
          nosActive,
          isMwAtmosphere: atmosphereRef.current === 'mw2005',
        });
        postPipeline.composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      postPipeline?.dispose();
      postPipelineRef.current = null;
      particles.dispose();
      envBuilt.disposables.forEach((d) => d.dispose());
      playerCar.disposables.forEach((d) => d.dispose());
      rivals.forEach((r) => r.rig.disposables.forEach((d) => d.dispose()));
      traffic.forEach((t) => t.rig.disposables.forEach((d) => d.dispose()));
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  const activeCfg = RACE_MODES.find((m) => m.id === mode) ?? RACE_MODES[0];
  const playerSvg = minimapData.toSvg(hud.playerX, hud.playerZ);

  const handleSelectMode = (nextMode: RaceModeId, customT?: number) => {
    setMode(nextMode);
    resetToMode.current(nextMode, customT);
    setF9Open(false);
  };

  const handleQuit = () => {
    const elapsed = Math.max(1, Math.round((Date.now() - startWallTimeRef.current) / 1000));
    onQuit(
      elapsed,
      hud.finished ? { mode, timeSec: hud.finishTime, rank: hud.finishRank } : undefined,
    );
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#0e0c09] select-none overflow-hidden">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e100e] text-center p-6">
          <div className="nfsu2-panel p-6 max-w-md space-y-2">
            <h3 className="text-lg font-bold text-[#fbbf24]">Contexto WebGL pausado</h3>
            <p className="text-xs text-[#9a9f97]">Restaurando el renderizador 3D de Av. Las Palmas...</p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-lg border border-[#f59e0b]/75 bg-[#16130f]/95 px-4 py-2 text-xs font-semibold text-[#fef3c7] shadow-xl">
          {toast}
        </div>
      )}

      {/* Race Countdown Center Callout */}
      {hud.countdown > 0 && (
        <div className="fixed inset-0 pointer-events-none z-30 flex items-center justify-center">
          <div className="text-7xl font-black italic text-[#fbbf24] drop-shadow-[0_6px_28px_rgba(0,0,0,0.92)]">
            {hud.countdown > 2.2 ? '3' : hud.countdown > 1.2 ? '2' : hud.countdown > 0.2 ? '1' : '¡YA!'}
          </div>
        </div>
      )}

      {/* Race Podium Finish Banner */}
      {hud.finished && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 nfsu2-panel px-6 py-4 text-center space-y-3 border-[#f59e0b] bg-[#16130f]/95 shadow-2xl">
          <div className="flex items-center justify-center gap-2 text-[#fbbf24] font-black italic text-xl">
            <Trophy className="w-5 h-5" />
            {activeCfg.hasRivals ? `POSICIÓN ${hud.finishRank} / ${hud.totalRacers}` : 'META · BOMBA DE INGENIEROS'}
          </div>
          <div className="text-sm font-mono tabular-nums text-[#ededeb]">
            Tiempo final: <span className="text-[#fbbf24] font-bold">{formatClock(hud.finishTime)}</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectMode(mode)}
              className="nfsu2-btn !h-9 !px-4 !text-xs !border-[#f59e0b] text-[#fbbf24]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Repetir
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('free_roam', 0.96)}
              className="nfsu2-btn !h-9 !px-4 !text-xs"
            >
              Conducción Libre
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Sector & Most Wanted Telemetry */}
      {!hudHidden && (
        <div className="fixed top-4 left-4 z-30 space-y-2 pointer-events-auto">
          <div className="rounded-xl border border-[#f59e0b]/40 bg-[#12100d]/88 px-4 py-2.5 space-y-1">
            <div className="text-xs font-bold text-[#fbbf24] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{hud.landmark}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#e5e0d5] font-mono tabular-nums">
              <span>Km {hud.km.toFixed(1)} / 13.2</span>
              <span aria-hidden="true">·</span>
              <span>{hud.altitudeM} m s.n.m.</span>
              <span aria-hidden="true">·</span>
              <span>{hud.progress}%</span>
            </div>
            {activeCfg.id !== 'free_roam' && (
              <div className="pt-1 border-t border-[#2c251c] flex items-center gap-3 text-xs font-mono tabular-nums">
                {activeCfg.hasRivals && (
                  <span className="font-bold text-[#fbbf24]">POS {hud.rank}/{hud.totalRacers}</span>
                )}
                <span className="text-[#ededeb]">{formatClock(hud.raceElapsed)}</span>
                {activeCfg.targetTimeSec && (
                  <span className="text-[#a89f91]">Meta: {formatClock(activeCfg.targetTimeSec)}</span>
                )}
              </div>
            )}
          </div>

          {fpsMode !== 'off' && (
            <div className="rounded-lg border border-[#3d3427] bg-[#12100d]/88 px-3 py-1.5 text-[11px] font-mono tabular-nums text-[#d6dad3]">
              <span className="text-[#fbbf24] font-bold">FPS {hud.fps}</span>
              {fpsMode === 'detailed' && (
                <span className="ml-2 text-[#a89f91]">
                  · {atmosphere === 'mw2005' ? 'MW2005' : 'NOCHE'} · {activeCfg.id}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top-Right Av. Las Palmas Corridor SVG Minimap */}
      {!hudHidden && (
        <div className="fixed top-4 right-4 z-30 rounded-xl border border-[#f59e0b]/40 bg-[#12100d]/88 p-3 w-44 pointer-events-none">
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#b8afa0] mb-1">
            <span>Av. Las Palmas</span>
            <span className="text-[#fbbf24]">13.2 km</span>
          </div>
          <svg viewBox="-8 -8 156 206" className="w-full h-36 overflow-visible">
            <polyline
              fill="none"
              stroke="#3b3328"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={minimapData.points}
            />
            <polyline
              fill="none"
              stroke="#fbbf24"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={minimapData.points}
            />
            {minimapData.landmarks.map((lm) => (
              <circle
                key={lm.id}
                cx={lm.pt.x}
                cy={lm.pt.y}
                r={lm.id === 'ingenieros' || lm.id === 'sandiego' ? 3.5 : 2.2}
                fill={lm.accent}
              />
            ))}
            {hud.rivalPoints.map((rv) => {
              const p = minimapData.toSvg(rv.x, rv.z);
              return <circle key={rv.name} cx={p.x} cy={p.y} r="3.4" fill="#ef4444" />;
            })}
            <circle cx={playerSvg.x} cy={playerSvg.y} r="4.5" fill="#fbbf24" stroke="#12100d" strokeWidth="1.5" />
          </svg>
          <div className="flex items-center justify-between text-[10px] text-[#b8afa0] mt-1">
            <span>San Diego</span>
            <span className="text-[#ef4444] font-semibold">B. Ingenieros</span>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Center & Car Occlusion) */}
      {!hudHidden && (
        <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[min(980px,96vw)] flex flex-col items-center pointer-events-none">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 rounded-t-lg border border-[#f59e0b]/40 bg-[#12100d]/92 px-3 py-0.5 text-[11px] font-semibold text-[#e5e0d5] hover:text-[#fbbf24] cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {dockCollapsed ? 'Mostrar HUD (H)' : 'Ocultar HUD (H)'}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full rounded-xl border border-[#f59e0b]/45 bg-[#12100d]/92 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shadow-2xl">
              {/* NFSMW 2005 Speedometer, Gear, NOS & Speedbreaker */}
              <div className="flex items-center gap-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black italic font-mono tabular-nums text-[#fef3c7]">
                    {hud.speedKmh}
                  </span>
                  <span className="text-[11px] font-semibold text-[#b8afa0]">KM/H</span>
                </div>
                <div className="px-2.5 py-1 rounded bg-[#1d1914] border border-[#f59e0b]/40 text-center">
                  <div className="text-[9px] text-[#b8afa0]">MARCHA</div>
                  <div className="text-sm font-black font-mono text-[#fbbf24]">{hud.gear}</div>
                </div>
                <div className="w-32 space-y-1.5">
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[10px] font-mono tabular-nums text-[#b8afa0]">
                      <span>RPM {hud.rpm}</span>
                      <span className="text-[#38bdf8]">NOS {hud.nos}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#1d1914] border border-[#2c251c] overflow-hidden">
                      <div className="h-full bg-[#38bdf8]" style={{ width: `${hud.nos}%` }} />
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[10px] font-mono tabular-nums text-[#b8afa0]">
                      <span className={hud.speedbreakerActive ? 'text-[#22d3ee] font-bold' : ''}>
                        SPEEDBREAKER (Q)
                      </span>
                      <span className="text-[#fbbf24]">{hud.speedbreaker}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#1d1914] border border-[#2c251c] overflow-hidden">
                      <div
                        className={`h-full ${hud.speedbreakerActive ? 'bg-[#22d3ee]' : 'bg-[#fbbf24]'}`}
                        style={{ width: `${hud.speedbreaker}%` }}
                      />
                    </div>
                  </div>
                </div>
                {driftMode && (
                  <div className="px-2.5 py-1 rounded border border-[#fbbf24]/60 bg-[#fbbf24]/10 text-xs font-mono tabular-nums">
                    <span className="text-[#fbbf24] font-bold">DRIFT </span>
                    <span>{hud.driftCurrent > 0 ? `+${hud.driftCurrent} x${hud.driftMult}` : hud.driftTotal}</span>
                  </div>
                )}
              </div>

              {/* Sector Quick-Jump & Actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                {activeCfg.id === 'free_roam' && (
                  <>
                    {[
                      { label: 'San Diego', t: 0.015 },
                      { label: 'Chuscalito', t: 0.56 },
                      { label: 'Mirador', t: 0.71 },
                      { label: 'Bomba Ingenieros', t: 0.965 },
                    ].map((sec) => (
                      <button
                        key={sec.label}
                        type="button"
                        onClick={() => handleSelectMode('free_roam', sec.t)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#3d3427] bg-[#1d1914] text-[11px] font-semibold text-[#e5e0d5] hover:border-[#fbbf24] hover:text-[#fbbf24] cursor-pointer whitespace-nowrap"
                      >
                        {sec.label}
                      </button>
                    ))}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setSpeedbreakerToggle((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                    hud.speedbreakerActive
                      ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#22d3ee]'
                      : 'border-[#3d3427] bg-[#1d1914] text-[#e5e0d5] hover:border-[#fbbf24]'
                  }`}
                  title="Speedbreaker (Q)"
                >
                  <Zap className="w-3.5 h-3.5" /> Q
                </button>
                <button
                  type="button"
                  onClick={toggleAtmosphere}
                  className="p-1.5 rounded-lg border border-[#3d3427] bg-[#1d1914] text-[#fbbf24] hover:border-[#fbbf24] cursor-pointer"
                  title={atmosphere === 'mw2005' ? 'Atardecer Most Wanted 2005' : 'Nocturno Medellín'}
                >
                  {atmosphere === 'mw2005' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraView((v) => ((v + 1) % 4) as 0 | 1 | 2 | 3)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#3d3427] bg-[#1d1914] text-[11px] font-semibold text-[#e5e0d5] hover:border-[#fbbf24] cursor-pointer whitespace-nowrap"
                >
                  Cám (C)
                </button>
                <button
                  type="button"
                  onClick={snapPhoto}
                  className="px-2.5 py-1.5 rounded-lg border border-[#3d3427] bg-[#1d1914] text-[11px] font-semibold text-[#e5e0d5] hover:border-[#fbbf24] cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5 text-[#fbbf24]" /> F12
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ sound: !settings.sound })}
                  className="p-1.5 rounded-lg border border-[#3d3427] bg-[#1d1914] text-[#e5e0d5] hover:border-[#fbbf24] cursor-pointer"
                  title="Audio"
                >
                  {settings.sound ? <Volume2 className="w-4 h-4 text-[#fbbf24]" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setF9Open(true)}
                  className="px-3 py-1.5 rounded-lg border border-[#f59e0b] bg-[#f59e0b]/15 text-[11px] font-bold text-[#fbbf24] cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Menu className="w-3.5 h-3.5" /> Carreras / Menú (F9)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* F9 Race & Pause Menu Modal */}
      {f9Open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setF9Open(false)}>
          <div className="nfsu2-panel w-full max-w-lg p-5 space-y-4 shadow-2xl border-[#f59e0b]/50" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2c312b] pb-3">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-[#fbbf24]" />
                <h3 className="text-base font-bold italic text-[#fbbf24]">Av. Las Palmas · Most Wanted 2005 Edition</h3>
              </div>
              <button type="button" onClick={() => setF9Open(false)} className="text-[#9a9f97] hover:text-[#ededeb] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#9a9f97]">Cambiar modo o iniciar carrera</div>
              <div className="grid grid-cols-1 gap-2">
                {RACE_MODES.map((rm) => {
                  const active = rm.id === mode;
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => handleSelectMode(rm.id)}
                      className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#f59e0b] bg-[#f59e0b]/10'
                          : 'border-[#2c312b] bg-[#141714] hover:border-[#4c5449]'
                      }`}
                    >
                      <div className="text-sm font-bold text-[#ededeb]">{rm.title}</div>
                      <div className="text-xs text-[#9a9f97] mt-0.5">{rm.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#2c312b] pt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#d6dad3]">Iluminación y Clima</span>
                <button
                  type="button"
                  onClick={toggleAtmosphere}
                  className="font-semibold text-[#fbbf24] cursor-pointer"
                >
                  {atmosphere === 'mw2005' ? 'Most Wanted 2005 (Atardecer)' : 'Nocturno Medellín'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#d6dad3]">Transmission Whine (ropi)</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ gearbox_whine: !settings.gearbox_whine })}
                  className="font-semibold text-[#fbbf24] cursor-pointer"
                >
                  {settings.gearbox_whine ? 'Activado' : 'Desactivado'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#d6dad3]">Modo Fantasma (Tráfico)</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ghost_mode: settings.ghost_mode === 'everything' ? 'off' : 'everything',
                    })
                  }
                  className="font-semibold text-[#fbbf24] cursor-pointer"
                >
                  {settings.ghost_mode === 'everything' ? 'Tráfico fantasma' : 'Colisiones reales'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button type="button" onClick={() => setF9Open(false)} className="nfsu2-btn flex-1">
                Continuar
              </button>
              <button
                type="button"
                onClick={handleQuit}
                className="nfsu2-btn flex-1 !border-[#f05d5e]/60 text-[#f05d5e]"
              >
                Volver al menú principal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
