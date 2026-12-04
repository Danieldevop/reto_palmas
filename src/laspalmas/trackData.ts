import * as THREE from 'three';

export interface SectorLandmark {
  id: string;
  name: string;
  km: number;
  altitudeM: number;
  t: number;
  description: string;
  accent: string;
}

export interface TrackSample {
  t: number;
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  arcLength: number;
}

export type RaceModeId = 'free_roam' | 'sprint_up' | 'time_attack' | 'downhill_touge';

export interface RaceModeConfig {
  id: RaceModeId;
  title: string;
  subtitle: string;
  startT: number;
  endT: number;
  direction: 1 | -1;
  hasRivals: boolean;
  targetTimeSec?: number;
}

export const RACE_MODES: RaceModeConfig[] = [
  {
    id: 'free_roam',
    title: 'Conducción Libre',
    subtitle: 'Recorre los 13.2 km desde San Diego hasta la Bomba de Ingenieros sin límites.',
    startT: 0.015,
    endT: 0.985,
    direction: 1,
    hasRivals: false,
  },
  {
    id: 'sprint_up',
    title: 'Carrera Ascenso · Las Palmas',
    subtitle: 'Duelo contra 3 rivales desde Glorieta San Diego hasta Bomba de Ingenieros.',
    startT: 0.015,
    endT: 0.975,
    direction: 1,
    hasRivals: true,
  },
  {
    id: 'time_attack',
    title: 'Contrarreloj · Subida a Ingenieros',
    subtitle: 'Rompe el récord de 3:15.00 pasando por Chuscalito y el Mirador.',
    startT: 0.015,
    endT: 0.975,
    direction: 1,
    hasRivals: false,
    targetTimeSec: 195,
  },
  {
    id: 'downhill_touge',
    title: 'Bajada Touge · Ingenieros -> San Diego',
    subtitle: 'Descenso técnico desde la Bomba de Ingenieros hacia Medellín.',
    startT: 0.965,
    endT: 0.02,
    direction: -1,
    hasRivals: true,
  },
];

export const LAS_PALMAS_LANDMARKS: SectorLandmark[] = [
  {
    id: 'sandiego',
    name: 'Glorieta San Diego',
    km: 0.0,
    altitudeM: 1525,
    t: 0.015,
    description: 'Inicio tradicional del ascenso por la Av. Las Palmas.',
    accent: '#a6e22e',
  },
  {
    id: 'lomadelindio',
    name: 'Loma del Indio · Intercontinental',
    km: 1.8,
    altitudeM: 1655,
    t: 0.14,
    description: 'Primeras curvas rápidas dejando atrás el centro del valle.',
    accent: '#38bdf8',
  },
  {
    id: 'eltesoro',
    name: 'Transversal Superior · El Tesoro',
    km: 3.5,
    altitudeM: 1795,
    t: 0.27,
    description: 'Enlace urbano y curvas amplias de doble calzada.',
    accent: '#38bdf8',
  },
  {
    id: 'colegiatura',
    name: 'Curvas Colegiatura · Country Club',
    km: 5.2,
    altitudeM: 1945,
    t: 0.42,
    description: 'Rampas del 10% y herraduras técnicas cerradas.',
    accent: '#f59e0b',
  },
  {
    id: 'chuscalito',
    name: 'Sector Chuscalito (Km 7)',
    km: 7.0,
    altitudeM: 2110,
    t: 0.56,
    description: 'Clásico punto medio de parada y curvas enlazadas.',
    accent: '#f59e0b',
  },
  {
    id: 'mirador',
    name: 'Mirador de Las Palmas',
    km: 9.0,
    altitudeM: 2270,
    t: 0.71,
    description: 'Panorámica abierta sobre las luces del Valle de Aburrá.',
    accent: '#a6e22e',
  },
  {
    id: 'indiana',
    name: 'Alto de Las Palmas · Mall Indiana',
    km: 11.2,
    altitudeM: 2435,
    t: 0.85,
    description: 'Rectas veloces en neblina hacia la cima de la cordillera.',
    accent: '#38bdf8',
  },
  {
    id: 'ingenieros',
    name: 'Bomba de Ingenieros (Terpel · EIA)',
    km: 13.2,
    altitudeM: 2520,
    t: 0.975,
    description: 'Estación de servicio junto a la Univ. EIA — meta de la subida.',
    accent: '#ef4444',
  },
];

// Waypoints calibrated to the real climbing geometry & switchbacks of Av. Las Palmas
// Coordinate convention: +Z initially forward, sweeping SE/E with realistic hairpins,
// while the Aburra Valley drops away on the -X / left side of the uphill climb.
const WAYPOINTS: [number, number, number][] = [
  [0, 0, 0],          // Km 0.0 - Glorieta San Diego
  [18, 6, -180],
  [55, 16, -360],     // Loma del Indio
  [135, 30, -520],    // Intercontinental sweep
  [240, 46, -650],
  [330, 64, -810],    // Transversal Superior / El Tesoro
  [360, 82, -990],
  [275, 102, -1140],  // Switchback entry (Colegiatura)
  [165, 124, -1250],  // Tight left hairpin
  [225, 146, -1385],  // Right hairpin climb
  [360, 168, -1505],
  [485, 188, -1650],  // Chuscalito approach
  [520, 208, -1830],  // Sector Chuscalito (Km 7)
  [460, 226, -2005],
  [370, 244, -2160],  // Mirador approach overlooking valley
  [345, 260, -2340],  // Mirador de Las Palmas overlook
  [425, 278, -2515],
  [550, 294, -2670],
  [680, 308, -2835],  // Mall Indiana ridge
  [790, 320, -3015],
  [855, 330, -3200],  // Final approach
  [905, 336, -3390],  // Bomba de Ingenieros (Terpel Alto Las Palmas / EIA)
  [945, 338, -3540],  // Run-off past station
];

export const ROAD_HALF_WIDTH = 8.4; // 16.8m total width (2 lanes + shoulders)
export const TOTAL_KM = 13.2;

export class LasPalmasTrack {
  readonly curve: THREE.CatmullRomCurve3;
  readonly samples: TrackSample[] = [];
  readonly totalLength: number;

  constructor(sampleCount = 650) {
    const pts = WAYPOINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    this.totalLength = this.curve.getLength();

    const up = new THREE.Vector3(0, 1, 0);
    let prevPos: THREE.Vector3 | null = null;
    let accum = 0;

    for (let i = 0; i <= sampleCount; i++) {
      const t = i / sampleCount;
      const pos = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      if (prevPos) {
        accum += pos.distanceTo(prevPos);
      }
      prevPos = pos.clone();
      this.samples.push({ t, pos, tangent, right, arcLength: accum });
    }
  }

  getSampleAtT(t: number): TrackSample {
    const clamped = Math.max(0, Math.min(1, t));
    const idx = Math.min(
      this.samples.length - 1,
      Math.max(0, Math.round(clamped * (this.samples.length - 1))),
    );
    return this.samples[idx];
  }

  projectPoint(
    x: number,
    z: number,
    hintIdx?: number,
  ): {
    idx: number;
    t: number;
    roadPos: THREE.Vector3;
    tangent: THREE.Vector3;
    right: THREE.Vector3;
    lateralOffset: number;
    distSq: number;
  } {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    const start = hintIdx !== undefined ? Math.max(0, hintIdx - 28) : 0;
    const end = hintIdx !== undefined ? Math.min(this.samples.length - 1, hintIdx + 28) : this.samples.length - 1;

    for (let i = start; i <= end; i++) {
      const p = this.samples[i].pos;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }

    // Fallback global scan if far from hint
    if (hintIdx !== undefined && bestDistSq > 900) {
      for (let i = 0; i < this.samples.length; i++) {
        const p = this.samples[i].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
    }

    const s = this.samples[bestIdx];
    const dx = x - s.pos.x;
    const dz = z - s.pos.z;
    const lateralOffset = dx * s.right.x + dz * s.right.z;

    return {
      idx: bestIdx,
      t: s.t,
      roadPos: s.pos,
      tangent: s.tangent,
      right: s.right,
      lateralOffset,
      distSq: bestDistSq,
    };
  }

  getKmAtT(t: number): number {
    return Number((Math.max(0, Math.min(1, t)) * TOTAL_KM).toFixed(2));
  }

  getAltitudeAtT(t: number): number {
    const clamped = Math.max(0, Math.min(1, t));
    return Math.round(1525 + clamped * (2520 - 1525));
  }

  getCurrentLandmark(t: number): SectorLandmark {
    let closest = LAS_PALMAS_LANDMARKS[0];
    let best = Infinity;
    for (const lm of LAS_PALMAS_LANDMARKS) {
      const d = Math.abs(lm.t - t);
      if (d < best) {
        best = d;
        closest = lm;
      }
    }
    return closest;
  }
}
