import React, { useEffect, useRef, useState } from 'react';
import { Camera, EyeOff, Menu, Radio, Volume2, VolumeX, X } from 'lucide-react';
import type { Profile, ScreenshotItem, SettingsState } from '../types';
import { synthAudio } from '../audio/synthAudio';

interface BayviewSessionProps {
  settings: SettingsState;
  profile: Profile | undefined;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onCaptureScreenshot: (item: ScreenshotItem) => void;
  onQuit: (playedSeconds: number) => void;
}

interface RemoteCar {
  name: string;
  flag: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  orbitRadius: number;
  orbitSpeed: number;
  phase: number;
  plate: string;
}

const LANDMARKS = [
  { name: 'Body Shop (Beacon Hill)', x: 340, y: 260, color: '#38bdf8' },
  { name: 'Bayview Plaza Meet', x: 960, y: 520, color: '#a6e22e' },
  { name: 'Performance Shop', x: 1560, y: 310, color: '#f59e0b' },
  { name: 'Graphics & Vinyls', x: 540, y: 920, color: '#e879f9' },
  { name: 'Coal Harbor Docks', x: 1480, y: 940, color: '#f05d5e' },
];

export const BayviewSession: React.FC<BayviewSessionProps> = ({
  settings,
  profile,
  onUpdateSettings,
  onCaptureScreenshot,
  onQuit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startTimeRef = useRef<number>(Date.now());

  const [hudHidden, setHudHidden] = useState(false);
  const [f9Open, setF9Open] = useState(false);
  const [fpsMode, setFpsMode] = useState<SettingsState['fps_counter']>(settings.fps_counter);
  const [driftMode, setDriftMode] = useState(false);
  const [showoffStep, setShowoffStep] = useState(0); // 0=closed, 1=hood, 2=trunk, 3=doors, 4=all
  const [highBeam, setHighBeam] = useState(false);
  const [headlightsOn, setHeadlightsOn] = useState(true);
  const [chatBubble, setChatBubble] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(
    'Interactive Bayview Preview active (bring your own SPEED2.EXE for full native WASM build).',
  );
  const [telemetry, setTelemetry] = useState({
    fps: 60,
    speedKmh: 0,
    rpm: 950,
    gear: 1,
    nos: 100,
    driftCurrent: 0,
    driftTotal: 0,
    driftMult: 1,
    nearestLandmark: 'Bayview Plaza Meet',
    nearestDistM: 120,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const stateRef = useRef({
    x: 780,
    y: 520,
    angle: 0,
    vx: 0,
    vy: 0,
    speed: 0,
    nos: 100,
    driftCurrent: 0,
    driftTotal: 0,
    driftMult: 1,
    hornPulse: 0,
    frames: 0,
    fps: 60,
    lastFpsAt: performance.now(),
    smoke: [] as { x: number; y: number; r: number; a: number }[],
  });

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const driftModeRef = useRef(driftMode);
  driftModeRef.current = driftMode;
  const hudHiddenRef = useRef(hudHidden);
  hudHiddenRef.current = hudHidden;
  const headlightsRef = useRef(headlightsOn);
  headlightsRef.current = headlightsOn;
  const highBeamRef = useRef(highBeam);
  highBeamRef.current = highBeam;
  const showoffRef = useRef(showoffStep);
  showoffRef.current = showoffStep;
  const chatBubbleRef = useRef(chatBubble);
  chatBubbleRef.current = chatBubble;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const snapPhoto = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      onCaptureScreenshot({
        id: `shot_${Date.now()}`,
        dataUrl,
        createdAt: new Date().toLocaleTimeString(),
        location: telemetry.nearestLandmark,
        car: profile?.car ?? 'Nissan 350Z (Z33)',
      });
      setToast('Screenshot saved to Saves -> Screenshots');
    } catch {
      setToast('Could not capture screenshot');
    }
  };

  useEffect(() => {
    synthAudio.startEngine();
    return () => {
      synthAudio.stopEngine();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        setF9Open((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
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
        setFpsMode((prev) => (prev === 'off' ? 'on' : prev === 'on' ? 'detailed' : 'off'));
        return;
      }
      if (e.key === 'F12') {
        e.preventDefault();
        snapPhoto();
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'x') {
        setDriftMode((v) => !v);
        setToast(!driftModeRef.current ? 'Drift mode ON' : 'Drift mode OFF');
      } else if (lower === 'g') {
        if (!e.repeat) {
          setHeadlightsOn((v) => !v);
        }
        setHighBeam(true);
      } else if (lower === 'o') {
        if (Math.abs(stateRef.current.speed) < 35) {
          setShowoffStep((prev) => (prev + 1) % 5);
        }
      } else if (lower === 'n' && !e.repeat) {
        stateRef.current.hornPulse = 1;
        synthAudio.playHorn(settingsRef.current.horn, settingsRef.current.sound);
      } else if (['1', '2', '3', '4'].includes(e.key) && settingsRef.current.quick_chat) {
        const phrase = settingsRef.current.quick_chat_phrases[Number(e.key) - 1];
        if (phrase) {
          setChatBubble(phrase);
          setTimeout(() => setChatBubble(null), 3200);
        }
      }

      keysRef.current.add(lower);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(lower)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'g') {
        setHighBeam(false);
      }
      keysRef.current.delete(lower);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const peers: RemoteCar[] = [
      { name: 'RACHEL', flag: 'US', color: '#a6e22e', x: 960, y: 460, angle: 0, speed: 120, orbitRadius: 210, orbitSpeed: 0.45, phase: 0, plate: 'Z33BAY' },
      { name: 'TOMMY', flag: 'DE', color: '#38bdf8', x: 960, y: 560, angle: 1, speed: 135, orbitRadius: 310, orbitSpeed: -0.38, phase: 2.1, plate: 'ROTARY' },
      { name: 'NIKKI', flag: 'BR', color: '#f59e0b', x: 540, y: 740, angle: 2, speed: 110, orbitRadius: 260, orbitSpeed: 0.32, phase: 4.2, plate: 'WRXSTI' },
      { name: 'CALEB', flag: 'GB', color: '#e879f9', x: 1400, y: 540, angle: 0.5, speed: 140, orbitRadius: 280, orbitSpeed: 0.36, phase: 1.4, plate: 'GTO65' },
    ];

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const keys = keysRef.current;
      const curSettings = settingsRef.current;

      const throttle = keys.has('w') || keys.has('arrowup');
      const brake = keys.has('s') || keys.has('arrowdown');
      const left = keys.has('a') || keys.has('arrowleft');
      const right = keys.has('d') || keys.has('arrowright');
      const nosPressed = keys.has('alt') && s.nos > 1;
      const handbrake = keys.has(' ');

      const maxSpeed = nosPressed ? 440 : 320;
      const accel = nosPressed ? 390 : 230;

      if (throttle) {
        s.speed = Math.min(maxSpeed, s.speed + accel * dt);
      } else if (brake) {
        s.speed = Math.max(-120, s.speed - 290 * dt);
      } else {
        s.speed *= Math.pow(0.45, dt);
        if (Math.abs(s.speed) < 3) s.speed = 0;
      }

      if (nosPressed && throttle) {
        s.nos = Math.max(0, s.nos - 26 * dt);
      } else {
        s.nos = Math.min(100, s.nos + 9 * dt);
      }

      const steerRate = (handbrake || driftModeRef.current ? 3.5 : 2.6) * (s.speed >= 0 ? 1 : -1);
      if (Math.abs(s.speed) > 8) {
        const factor = Math.min(1, Math.abs(s.speed) / 90);
        if (left) s.angle -= steerRate * factor * dt;
        if (right) s.angle += steerRate * factor * dt;
      }

      const targetVx = Math.cos(s.angle) * s.speed;
      const targetVy = Math.sin(s.angle) * s.speed;
      const grip = handbrake ? 2.2 : driftModeRef.current ? 3.2 : 8.5;
      s.vx += (targetVx - s.vx) * Math.min(1, grip * dt);
      s.vy += (targetVy - s.vy) * Math.min(1, grip * dt);

      s.x = Math.max(60, Math.min(1860, s.x + s.vx * dt));
      s.y = Math.max(60, Math.min(1140, s.y + s.vy * dt));

      // Drift slip calculation
      const headingX = Math.cos(s.angle);
      const headingY = Math.sin(s.angle);
      const velMag = Math.hypot(s.vx, s.vy);
      const dot = velMag > 1 ? (headingX * s.vx + headingY * s.vy) / velMag : 1;
      const slipAngle = Math.acos(Math.max(-1, Math.min(1, dot)));

      if ((driftModeRef.current || handbrake) && velMag > 75 && slipAngle > 0.22) {
        s.driftCurrent += Math.round(velMag * slipAngle * 1.4 * dt * 10);
        s.driftMult = Math.min(5, 1 + Math.floor(s.driftCurrent / 850));
        if (Math.random() < 0.65) {
          s.smoke.push({
            x: s.x - Math.cos(s.angle) * 20,
            y: s.y - Math.sin(s.angle) * 20,
            r: 5 + Math.random() * 6,
            a: 0.45,
          });
        }
      } else if (s.driftCurrent > 0) {
        s.driftTotal += s.driftCurrent * s.driftMult;
        s.driftCurrent = 0;
        s.driftMult = 1;
      }

      s.smoke.forEach((p) => {
        p.r += 14 * dt;
        p.a -= 0.7 * dt;
      });
      s.smoke = s.smoke.filter((p) => p.a > 0.02);
      s.hornPulse = Math.max(0, s.hornPulse - 2.2 * dt);

      // Update peers
      peers.forEach((p, idx) => {
        p.phase += p.orbitSpeed * dt;
        const cx = idx === 0 || idx === 1 ? 960 : idx === 2 ? 560 : 1400;
        const cy = idx === 0 || idx === 1 ? 520 : idx === 2 ? 780 : 540;
        const nx = cx + Math.cos(p.phase) * p.orbitRadius;
        const ny = cy + Math.sin(p.phase) * (p.orbitRadius * 0.65);
        p.angle = Math.atan2(ny - p.y, nx - p.x);
        p.x = nx;
        p.y = ny;
      });

      // Audio update
      const speedKmh = Math.round(velMag * 0.72);
      const gear = Math.min(6, Math.max(1, Math.floor(speedKmh / 42) + 1));
      synthAudio.updateEngine(Math.min(1, velMag / 440), gear, curSettings.gearbox_whine, curSettings.sound);

      // Nearest landmark
      let bestLm = LANDMARKS[0];
      let bestDist = Infinity;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(lm.x - s.x, lm.y - s.y);
        if (d < bestDist) {
          bestDist = d;
          bestLm = lm;
        }
      }

      s.frames += 1;
      if (now - s.lastFpsAt >= 250) {
        s.fps = Math.round((s.frames * 1000) / (now - s.lastFpsAt));
        s.frames = 0;
        s.lastFpsAt = now;
        setTelemetry({
          fps: s.fps,
          speedKmh,
          rpm: Math.round(950 + ((speedKmh % 45) / 45) * 6800),
          gear,
          nos: Math.round(s.nos),
          driftCurrent: s.driftCurrent,
          driftTotal: s.driftTotal,
          driftMult: s.driftMult,
          nearestLandmark: bestLm.name,
          nearestDistM: Math.round(bestDist * 0.6),
        });
      }

      // Render Bayview Night Map
      const w = canvas.width;
      const h = canvas.height;
      ctx.save();
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(0, 0, w, h);

      const camX = w / 2 - s.x;
      const camY = h / 2 - s.y;
      ctx.translate(camX, camY);

      // Wet asphalt city grid
      ctx.fillStyle = '#111513';
      ctx.fillRect(0, 0, 1920, 1200);

      // Road grid
      ctx.strokeStyle = '#1d2420';
      ctx.lineWidth = 48;
      for (let gx = 160; gx <= 1760; gx += 320) {
        ctx.beginPath();
        ctx.moveTo(gx, 40);
        ctx.lineTo(gx, 1160);
        ctx.stroke();
      }
      for (let gy = 160; gy <= 1040; gy += 280) {
        ctx.beginPath();
        ctx.moveTo(40, gy);
        ctx.lineTo(1880, gy);
        ctx.stroke();
      }

      // Detailed Map shortcuts when Upscaled/Map mod is active
      if (curSettings.hud_pack !== 'original') {
        ctx.strokeStyle = 'rgba(166, 226, 46, 0.25)';
        ctx.setLineDash([12, 10]);
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(340, 260);
        ctx.lineTo(960, 520);
        ctx.lineTo(1480, 940);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Lane center lines
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 18]);
      for (let gx = 160; gx <= 1760; gx += 320) {
        ctx.beginPath();
        ctx.moveTo(gx, 40);
        ctx.lineTo(gx, 1160);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Landmarks
      LANDMARKS.forEach((lm) => {
        ctx.beginPath();
        ctx.arc(lm.x, lm.y, 44, 0, Math.PI * 2);
        ctx.fillStyle = `${lm.color}18`;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = lm.color;
        ctx.stroke();

        ctx.fillStyle = '#ededeb';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lm.name, lm.x, lm.y - 54);
      });

      // Tire smoke
      s.smoke.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210, 220, 215, ${p.a})`;
        ctx.fill();
      });

      const drawCar = (
        cx: number,
        cy: number,
        ang: number,
        color: string,
        label: string,
        plate: string,
        isPlayer: boolean,
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);

        // Headlight beams
        if ((isPlayer && headlightsRef.current) || (!isPlayer && curSettings.other_headlights !== 'off')) {
          const beamLen = isPlayer && highBeamRef.current ? 240 : 155;
          const grad = ctx.createLinearGradient(16, 0, beamLen, 0);
          grad.addColorStop(0, isPlayer && highBeamRef.current ? 'rgba(235, 250, 255, 0.42)' : 'rgba(220, 240, 255, 0.24)');
          grad.addColorStop(1, 'rgba(220, 240, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(18, -9);
          ctx.lineTo(beamLen, -48);
          ctx.lineTo(beamLen, 48);
          ctx.lineTo(18, 9);
          ctx.closePath();
          ctx.fill();
        }

        // Neon underglow for player
        if (isPlayer) {
          ctx.shadowColor = '#a6e22e';
          ctx.shadowBlur = 18;
        }

        // Ghost translucency
        if (!isPlayer && curSettings.ghost_mode !== 'off') {
          ctx.globalAlpha = 0.52;
        }

        // Car body
        ctx.fillStyle = color;
        ctx.strokeStyle = '#0e100e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-22, -11, 44, 22, 5);
        ctx.fill();
        ctx.stroke();

        // Showoff open hood/trunk/doors
        if (isPlayer && showoffRef.current > 0) {
          ctx.fillStyle = '#2a3029';
          if (showoffRef.current === 1 || showoffRef.current === 4) {
            ctx.fillRect(8, -9, 13, 18); // open hood
          }
          if (showoffRef.current === 2 || showoffRef.current === 4) {
            ctx.fillRect(-24, -8, 9, 16); // open trunk
          }
          if (showoffRef.current === 3 || showoffRef.current === 4) {
            ctx.fillRect(-4, -18, 14, 5); // left door
            ctx.fillRect(-4, 13, 14, 5); // right door
          }
        }

        // Windshield
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#141816';
        ctx.fillRect(-6, -8, 16, 16);

        // NOS flame
        if (isPlayer && nosPressed && throttle) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(-22, -4);
          ctx.lineTo(-38 - Math.random() * 14, 0);
          ctx.lineTo(-22, 4);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();

        // Horn ring
        if (isPlayer && s.hornPulse > 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, 28 + (1 - s.hornPulse) * 70, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(166, 226, 46, ${s.hornPulse})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Nameplate & custom license plate
        if (!hudHiddenRef.current) {
          ctx.fillStyle = isPlayer ? '#a6e22e' : '#ededeb';
          ctx.font = 'bold 12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(label, cx, cy - 24);
          if (plate) {
            ctx.fillStyle = 'rgba(20, 23, 20, 0.8)';
            ctx.fillRect(cx - 24, cy + 16, 48, 13);
            ctx.fillStyle = '#d6dad3';
            ctx.font = 'bold 9px monospace';
            ctx.fillText(plate, cx, cy + 25);
          }
        }
      };

      // Draw remote free roam players if roam is ON
      if (curSettings.roam) {
        peers.forEach((p) => {
          drawCar(p.x, p.y, p.angle, p.color, `[${p.flag}] ${p.name}`, p.plate, false);
        });
      }

      // Draw player car
      const playerLabel = curSettings.roam_name || profile?.name || 'BAYVIEW';
      drawCar(
        s.x,
        s.y,
        s.angle,
        profile?.carColor ?? '#a6e22e',
        curSettings.roam_flag !== 'NONE' ? `[${curSettings.roam_flag}] ${playerLabel}` : playerLabel,
        curSettings.license_plate || 'NFSRVD2',
        true,
      );

      // Quick chat bubble
      if (chatBubbleRef.current) {
        ctx.fillStyle = 'rgba(14, 16, 14, 0.92)';
        ctx.strokeStyle = '#a6e22e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(s.x - 80, s.y - 62, 160, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ededeb';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(chatBubbleRef.current, s.x, s.y - 46);
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [profile]);

  const handleQuit = () => {
    const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    onQuit(elapsed);
  };

  return (
    <div className="fixed inset-0 z-40 bg-black select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{
          filter: `brightness(${settings.exposure}%) contrast(${settings.white_level}%)`,
        }}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-lg border border-[#a6e22e]/60 bg-[#141714]/95 px-4 py-2 text-xs font-semibold text-[#ededeb] shadow-xl">
          {toast}
        </div>
      )}

      {/* Top Left Action & F8 Telemetry */}
      {!hudHidden && (
        <div className="fixed top-4 left-4 z-40 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setF9Open(true)}
              className="nfsu2-btn !h-9 !px-3 !text-xs bg-[#141714]/90"
            >
              <Menu className="w-4 h-4 text-[#a6e22e]" /> Menu (F9)
            </button>
            <button
              type="button"
              onClick={snapPhoto}
              className="nfsu2-btn !h-9 !px-3 !text-xs bg-[#141714]/90"
            >
              <Camera className="w-4 h-4 text-[#a6e22e]" /> Photo (F12)
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ sound: !settings.sound })}
              className="nfsu2-btn !h-9 !px-2.5 bg-[#141714]/90"
              title="Toggle Sound"
            >
              {settings.sound ? <Volume2 className="w-4 h-4 text-[#a6e22e]" /> : <VolumeX className="w-4 h-4 text-[#9a9f97]" />}
            </button>
          </div>

          {fpsMode !== 'off' && (
            <div className="rounded-lg border border-[#2c312b] bg-[#141714]/90 px-3 py-2 text-[11px] font-mono text-[#d6dad3] space-y-0.5">
              <div className="text-[#a6e22e] font-bold">FPS: {telemetry.fps}</div>
              {fpsMode === 'detailed' && (
                <>
                  <div>world: {settings.roam_world}</div>
                  <div>ghost_mode: {settings.ghost_mode}</div>
                  <div>whine: {settings.gearbox_whine ? 'active' : 'off'}</div>
                  <div>hud_pack: {settings.hud_pack}</div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top Right GPS & Drift Panel */}
      {!hudHidden && (
        <div className="fixed top-4 right-4 z-40 flex flex-col items-end gap-2">
          {settings.gps_distance && (
            <div className="rounded-lg border border-[#2c312b] bg-[#141714]/90 px-3.5 py-2 text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#9a9f97]">GPS Target</div>
              <div className="text-xs font-bold text-[#a6e22e]">{telemetry.nearestLandmark}</div>
              <div className="text-xs font-mono text-[#ededeb]">{telemetry.nearestDistM} m</div>
            </div>
          )}

          {driftMode && (
            <div className="rounded-lg border border-[#a6e22e]/60 bg-[#141714]/92 px-3.5 py-2.5 text-right min-w-[160px]">
              <div className="text-[10px] uppercase tracking-widest text-[#a6e22e] font-bold">Drift Mode (X)</div>
              <div className="text-lg font-black font-mono text-[#ededeb]">
                {telemetry.driftCurrent > 0 ? `+${telemetry.driftCurrent} x${telemetry.driftMult}` : telemetry.driftTotal.toLocaleString()}
              </div>
              <div className="text-[10px] text-[#9a9f97]">Total: {telemetry.driftTotal.toLocaleString()} pts</div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Right Speedometer & NOS HUD */}
      {!hudHidden && (
        <div className="fixed bottom-4 right-4 z-40 rounded-xl border border-[#2c312b] bg-[#141714]/92 p-4 w-60 shadow-2xl">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-3xl font-black italic font-mono text-[#ededeb]">{telemetry.speedKmh}</span>
              <span className="text-xs text-[#9a9f97] ml-1.5">KM/H</span>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-[#9a9f97]">GEAR</div>
              <div className="text-lg font-black text-[#a6e22e]">{telemetry.gear}</div>
            </div>
          </div>

          <div className="mt-2.5 space-y-1.5">
            <div className="flex justify-between text-[10px] font-mono text-[#9a9f97]">
              <span>RPM {telemetry.rpm}</span>
              <span>NOS {telemetry.nos}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#0e100e] overflow-hidden border border-[#2c312b]">
              <div
                className="h-full bg-[#38bdf8] transition-all duration-75"
                style={{ width: `${telemetry.nos}%` }}
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] text-[#9a9f97]">
            <span className="px-1.5 py-0.5 rounded bg-[#0e100e] border border-[#2c312b]">WASD Drive</span>
            <span className="px-1.5 py-0.5 rounded bg-[#0e100e] border border-[#2c312b]">Alt NOS</span>
            <span className="px-1.5 py-0.5 rounded bg-[#0e100e] border border-[#2c312b]">X Drift</span>
            <span className="px-1.5 py-0.5 rounded bg-[#0e100e] border border-[#2c312b]">N Horn</span>
          </div>
        </div>
      )}

      {/* Bottom Left HUD Hide Toggle */}
      {hudHidden && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          className="fixed bottom-4 left-4 z-40 nfsu2-btn !h-8 !px-3 !text-xs opacity-60 hover:opacity-100"
        >
          <EyeOff className="w-3.5 h-3.5" /> Show HUD (F10)
        </button>
      )}

      {/* F9 Page Menu Overlay */}
      {f9Open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setF9Open(false)}>
          <div className="nfsu2-panel w-full max-w-md p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#2c312b] pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#a6e22e]" />
                <h3 className="text-base font-bold italic text-[#a6e22e]">Page Menu (F9)</h3>
              </div>
              <button type="button" onClick={() => setF9Open(false)} className="text-[#9a9f97] hover:text-[#ededeb] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-[#242823]">
                <span className="text-[#d6dad3]">World</span>
                <select
                  value={settings.roam_world}
                  onChange={(e) => onUpdateSettings({ roam_world: e.target.value })}
                  className="rounded border border-[#3d443b] bg-[#141714] px-2.5 py-1 text-xs text-[#ededeb]"
                >
                  <option value="Main world">Main world</option>
                  <option value="World 1">World 1</option>
                  <option value="World 2">World 2</option>
                  <option value="World 3">World 3</option>
                  <option value="World 4">World 4</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#242823]">
                <span className="text-[#d6dad3]">Ghost mode</span>
                <select
                  value={settings.roam_world === 'World 4' ? 'off' : settings.ghost_mode}
                  disabled={settings.roam_world === 'World 4'}
                  onChange={(e) => onUpdateSettings({ ghost_mode: e.target.value as SettingsState['ghost_mode'] })}
                  className="rounded border border-[#3d443b] bg-[#141714] px-2.5 py-1 text-xs text-[#ededeb]"
                >
                  <option value="off">Off</option>
                  <option value="players">Players</option>
                  <option value="everything">Everything</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#242823]">
                <span className="text-[#d6dad3]">Transmission Whine</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ gearbox_whine: !settings.gearbox_whine })}
                  className="text-xs font-semibold text-[#a6e22e] cursor-pointer"
                >
                  {settings.gearbox_whine ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#242823]">
                <span className="text-[#d6dad3]">GPS Distance</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ gps_distance: !settings.gps_distance })}
                  className="text-xs font-semibold text-[#a6e22e] cursor-pointer"
                >
                  {settings.gps_distance ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button type="button" onClick={() => setF9Open(false)} className="nfsu2-btn flex-1">
                Resume
              </button>
              <button
                type="button"
                onClick={handleQuit}
                className="nfsu2-btn flex-1 !border-[#f05d5e]/60 text-[#f05d5e]"
              >
                Quit game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
