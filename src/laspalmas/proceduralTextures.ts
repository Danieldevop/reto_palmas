import * as THREE from 'three';

function heightToNormalData(
  height: Float32Array,
  size: number,
  strength: number,
): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nz = 1.0;
      const invLen = 1.0 / Math.sqrt(dX * dX + dY * dY + nz * nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((-dX * invLen) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((-dY * invLen) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  return data;
}

function drawBranchingCrack(
  ctx: CanvasRenderingContext2D,
  height: Float32Array,
  size: number,
  startX: number,
  startY: number,
  angle: number,
  steps: number,
  width: number,
  depth: number,
) {
  let cx = startX;
  let cy = startY;
  let ang = angle;
  ctx.strokeStyle = 'rgba(9, 10, 11, 0.85)';
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);

  for (let i = 0; i < steps; i++) {
    ang += (Math.random() - 0.5) * 0.75;
    const stepLen = 8 + Math.random() * 14;
    const nx = cx + Math.cos(ang) * stepLen;
    const ny = cy + Math.sin(ang) * stepLen;
    ctx.lineTo(nx, ny);

    // Carve crack into heightmap for deep normal-mapped shadow relief
    const samples = 6;
    for (let s = 0; s <= samples; s++) {
      const px = Math.floor(THREE.MathUtils.lerp(cx, nx, s / samples));
      const py = Math.floor(THREE.MathUtils.lerp(cy, ny, s / samples));
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const wx = ((px + ox) % size + size) % size;
          const wy = ((py + oy) % size + size) % size;
          height[wy * size + wx] = Math.min(height[wy * size + wx], -depth);
        }
      }
    }

    if (i > 1 && i < steps - 1 && Math.random() < 0.26 && width > 1.2) {
      drawBranchingCrack(
        ctx,
        height,
        size,
        nx,
        ny,
        ang + (Math.random() > 0.5 ? 0.6 : -0.6),
        Math.max(3, Math.floor(steps * 0.55)),
        width * 0.62,
        depth * 0.7,
      );
    }
    cx = nx;
    cy = ny;
  }
  ctx.stroke();
}

function drawAutumnLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -scale);
  ctx.lineTo(scale * 0.55, -scale * 0.35);
  ctx.lineTo(scale * 0.9, 0);
  ctx.lineTo(scale * 0.45, scale * 0.45);
  ctx.lineTo(0, scale * 0.85);
  ctx.lineTo(-scale * 0.45, scale * 0.45);
  ctx.lineTo(-scale * 0.9, 0);
  ctx.lineTo(-scale * 0.55, -scale * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export interface AsphaltTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates "8K-style" high-detail cracked weathered asphalt with tire ruts,
 * concrete shoulder gutters, storm drain grates, and scattered autumn leaves.
 */
export function createAsphaltTextures(
  maxAnisotropy: number,
  detailedMap: boolean,
): AsphaltTextureSet {
  const size = 1024;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  ctx.fillStyle = '#26282a';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(208,208,208)';
  rCtx.fillRect(0, 0, size, size);

  // Coarse gritty asphalt aggregate grain
  for (let i = 0; i < 65000; i++) {
    const x = Math.floor(Math.random() * size);
    const y = Math.floor(Math.random() * size);
    const grain = Math.random();
    const shade = 20 + Math.floor(grain * 42);
    ctx.fillStyle = `rgb(${shade + 2}, ${shade + 1}, ${shade})`;
    ctx.fillRect(x, y, 2, 2);
    height[y * size + x] = grain * 0.85;
  }

  // Longitudinal worn dark tire grooves
  const drawWearRut = (cx: number, width: number, alpha: number, glossDarkness: number) => {
    const grad = ctx.createLinearGradient(cx - width, 0, cx + width, 0);
    grad.addColorStop(0, 'rgba(12,13,14,0)');
    grad.addColorStop(0.5, `rgba(12,13,14,${alpha})`);
    grad.addColorStop(1, 'rgba(12,13,14,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - width, 0, width * 2, size);

    const rg = rCtx.createLinearGradient(cx - width, 0, cx + width, 0);
    rg.addColorStop(0, 'rgba(90,90,90,0)');
    rg.addColorStop(0.5, `rgba(${glossDarkness},${glossDarkness},${glossDarkness},0.88)`);
    rg.addColorStop(1, 'rgba(90,90,90,0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(cx - width, 0, width * 2, size);
  };
  drawWearRut(185, 65, 0.38, 84);
  drawWearRut(365, 65, 0.34, 90);
  drawWearRut(660, 65, 0.34, 90);
  drawWearRut(840, 65, 0.38, 84);

  // Deep branching Rockport-style asphalt cracks & tar repairs (inspired by 8K Textures v2)
  for (let c = 0; c < 18; c++) {
    const sx = 55 + Math.random() * (size - 110);
    const sy = Math.random() * size;
    drawBranchingCrack(
      ctx,
      height,
      size,
      sx,
      sy,
      Math.random() * Math.PI * 2,
      8 + Math.floor(Math.random() * 8),
      2.6,
      1.35,
    );
  }

  // Scattered damp rain patches
  for (let p = 0; p < 16; p++) {
    const px = 80 + Math.random() * (size - 160);
    const py = Math.random() * size;
    const rx = 32 + Math.random() * 54;
    const ry = 56 + Math.random() * 110;
    const rg = rCtx.createRadialGradient(px, py, 4, px, py, ry);
    rg.addColorStop(0, 'rgba(56,56,56,0.9)');
    rg.addColorStop(0.65, 'rgba(95,95,95,0.65)');
    rg.addColorStop(1, 'rgba(205,205,205,0)');
    rCtx.save();
    rCtx.translate(px, py);
    rCtx.scale(rx / ry, 1);
    rCtx.translate(-px, -py);
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(px, py, ry, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  // Weathered concrete gutter strips + storm drain grates on outer edges
  const drawGutterEdge = (xStart: number, w: number) => {
    ctx.fillStyle = '#4e4c46';
    ctx.fillRect(xStart, 0, w, size);
    for (let y = 0; y < size; y += 128) {
      ctx.fillStyle = 'rgba(18,18,18,0.65)';
      ctx.fillRect(xStart, y, w, 4);
    }
    // Storm drain metal grate
    ctx.fillStyle = '#1f2326';
    ctx.fillRect(xStart + 4, 240, w - 8, 64);
    ctx.fillStyle = '#6b7280';
    for (let gy = 246; gy < 300; gy += 8) {
      ctx.fillRect(xStart + 6, gy, w - 12, 4);
    }
  };
  drawGutterEdge(0, 32);
  drawGutterEdge(size - 32, 32);

  // Outer white shoulder lines (weathered)
  ctx.fillStyle = '#b4bac0';
  ctx.fillRect(42, 0, 14, size);
  ctx.fillRect(size - 56, 0, 14, size);

  // Double yellow Colombian center lines
  ctx.fillStyle = '#c99716';
  ctx.fillRect(496, 0, 11, size);
  ctx.fillRect(517, 0, 11, size);

  // Sub-lane dashes + reflective cat's-eye studs
  ctx.fillStyle = detailedMap ? '#b3b9c0' : '#9ca3af';
  for (let y = 24; y < size; y += 128) {
    ctx.fillRect(264, y, 10, 62);
    ctx.fillRect(750, y, 10, 62);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(507, y + 24, 10, 10);
    ctx.fillStyle = detailedMap ? '#b3b9c0' : '#9ca3af';
  }

  // Scattered fallen autumn leaves along shoulders & asphalt cracks (signature 8K Textures v2 detail!)
  const leafPalette = ['#9a3412', '#b45309', '#7c2d12', '#c2410c', '#713f12'];
  for (let l = 0; l < 110; l++) {
    const onLeft = Math.random() < 0.5;
    const lx = onLeft ? 8 + Math.random() * 88 : size - 8 - Math.random() * 88;
    const ly = Math.random() * size;
    drawAutumnLeaf(
      ctx,
      lx,
      ly,
      5 + Math.random() * 7,
      Math.random() * Math.PI * 2,
      leafPalette[l % leafPalette.length],
    );
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const normalData = heightToNormalData(height, size, 1.55);
  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, normalMap, roughnessMap };
}

/**
 * Cracked weathered concrete curb/sidewalk texture with fallen autumn leaves.
 */
export function createSidewalkTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6f6c62';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  for (let i = 0; i < 16000; i++) {
    const x = Math.floor(Math.random() * size);
    const y = Math.floor(Math.random() * size);
    const v = 86 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v + 4},${v + 2},${v - 4})`;
    ctx.fillRect(x, y, 2, 2);
    height[y * size + x] = (v - 86) / 44;
  }

  // Sidewalk expansion joints
  ctx.fillStyle = 'rgba(18,18,16,0.7)';
  for (let y = 0; y < size; y += 128) {
    ctx.fillRect(0, y, size, 4);
    for (let x = 0; x < size; x++) height[y * size + x] = -0.8;
  }

  // Deep sidewalk cracks
  for (let c = 0; c < 6; c++) {
    drawBranchingCrack(ctx, height, size, Math.random() * size, Math.random() * size, Math.random() * Math.PI * 2, 6, 2.2, 1.1);
  }

  // Autumn leaves resting along the curb
  const leafPalette = ['#9a3412', '#b45309', '#78350f', '#c2410c'];
  for (let l = 0; l < 45; l++) {
    drawAutumnLeaf(ctx, Math.random() * size, Math.random() * size, 5 + Math.random() * 7, Math.random() * Math.PI * 2, leafPalette[l % leafPalette.length]);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const normalMap = new THREE.DataTexture(heightToNormalData(height, size, 1.45), size, size, THREE.RGBAFormat);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  return { map, normalMap };
}

export function createBarrierTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#686d72';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  for (let i = 0; i < 4500; i++) {
    const x = Math.floor(Math.random() * size);
    const y = Math.floor(Math.random() * size);
    const v = 82 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 1})`;
    ctx.fillRect(x, y, 2, 2);
    height[y * size + x] = (v - 82) / 40;
  }

  const grime = ctx.createLinearGradient(0, size * 0.52, 0, size);
  grime.addColorStop(0, 'rgba(20,22,18,0)');
  grime.addColorStop(1, 'rgba(18,22,16,0.65)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, size * 0.52, size, size * 0.48);

  ctx.fillStyle = 'rgba(16,18,20,0.5)';
  ctx.fillRect(0, 0, 4, size);
  ctx.fillRect(128, 0, 3, size);
  for (let y = 0; y < size; y++) {
    height[y * size] = 0;
    height[y * size + 128] = 0;
  }

  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(0, 14, size, 12);
  ctx.fillStyle = '#18181b';
  for (let x = 0; x < size; x += 32) {
    ctx.fillRect(x, 14, 14, 12);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAnisotropy;

  const normalMap = new THREE.DataTexture(heightToNormalData(height, size, 1.3), size, size, THREE.RGBAFormat);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  return { map, normalMap };
}

export function createCarbonWeaveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111316';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      const diag = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = diag ? '#22262c' : '#16181d';
      ctx.fillRect(x, y, 7, 4);
      ctx.fillStyle = diag ? '#15171b' : '#282c34';
      ctx.fillRect(x, y + 4, 7, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates an accurate NFSMW 2005 Blacklist Livery Wrap UV sheet (U: left->roof->right, V: rear->front).
 */
export function createCarLiveryTexture(
  paintKey: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const drawMirrored = (fn: (c: CanvasRenderingContext2D) => void) => {
    fn(ctx);
    ctx.save();
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    fn(ctx);
    ctx.restore();
  };

  if (paintKey === 'mw_gtr') {
    // BMW M3 GTR (E46) Most Wanted Hero Livery matching studio reference
    // UV layout: u = 0..0.416 left side (bottom->roof), u = 0.5 centerline, canvasY 0 = front (z=+2.35), 1024 = rear (z=-2.30)
    const silverGrad = ctx.createLinearGradient(0, 0, size, size);
    silverGrad.addColorStop(0, '#cfd6df');
    silverGrad.addColorStop(0.45, '#dde3ea');
    silverGrad.addColorStop(1, '#b6c0cc');
    ctx.fillStyle = silverGrad;
    ctx.fillRect(0, 0, size, size);

    drawMirrored((c) => {
      // Deep royal metallic blue (#13347f) with rich satin-blue highlight (#1f4fb8)
      const blueGrad = c.createLinearGradient(0, 120, 480, 900);
      blueGrad.addColorStop(0, '#18429c');
      blueGrad.addColorStop(0.55, '#12327b');
      blueGrad.addColorStop(1, '#0e2864');

      // 1. Blue hood center power-dome tapering between headlights to kidney grilles (roof center stays silver!)
      c.fillStyle = blueGrad;
      c.beginPath();
      c.moveTo(465, 22);
      c.lineTo(512, 22);
      c.lineTo(512, 355);
      c.lineTo(418, 355);
      c.lineTo(432, 130);
      c.closePath();
      c.fill();

      // Thin blue A-pillar & roof-rail trim (keeping center roof panel metallic silver)
      c.fillStyle = '#143888';
      c.beginPath();
      c.moveTo(418, 355);
      c.lineTo(446, 355);
      c.lineTo(454, 755);
      c.lineTo(426, 755);
      c.closePath();
      c.fill();

      // 2. Blue front flared fender arch wrapping cleanly around front wheel opening (y=115..295)
      c.fillStyle = blueGrad;
      c.beginPath();
      c.moveTo(0, 118);
      c.lineTo(245, 118);
      c.lineTo(295, 170);
      c.lineTo(295, 298);
      c.lineTo(0, 298);
      c.closePath();
      c.fill();

      // 3. Upper door-to-quarter diagonal blue wedge behind front arch (y=298..735)
      c.fillStyle = blueGrad;
      c.beginPath();
      c.moveTo(155, 298);
      c.lineTo(302, 298);
      c.lineTo(302, 735);
      c.lineTo(278, 735);
      c.lineTo(240, 560);
      c.lineTo(155, 420);
      c.closePath();
      c.fill();

      // 4. Second parallel diagonal blue slash sweeping from lower door sill up toward rear quarter
      c.fillStyle = blueGrad;
      c.beginPath();
      c.moveTo(0, 385);
      c.lineTo(55, 385);
      c.lineTo(286, 715);
      c.lineTo(286, 775);
      c.lineTo(42, 495);
      c.lineTo(0, 495);
      c.closePath();
      c.fill();

      // 5. Blue rear flared fender arch wrapping rear wheel (y=758..905)
      c.fillStyle = blueGrad;
      c.beginPath();
      c.moveTo(0, 758);
      c.lineTo(286, 758);
      c.lineTo(286, 905);
      c.lineTo(0, 905);
      c.closePath();
      c.fill();

      // Crisp metallic-silver / bright-white pinstripe separating blue vinyl edges
      c.strokeStyle = '#e8edf3';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(155, 298);
      c.lineTo(155, 420);
      c.lineTo(240, 560);
      c.lineTo(278, 735);
      c.moveTo(55, 385);
      c.lineTo(286, 715);
      c.moveTo(42, 495);
      c.lineTo(286, 775);
      c.moveTo(432, 130);
      c.lineTo(418, 355);
      c.stroke();

      // M3 front fender gill detail behind wheel arch (u ~ 0.24..0.27, y ~ 308..342)
      c.fillStyle = '#0b0e14';
      c.fillRect(245, 308, 32, 34);
      c.fillStyle = '#e2e8f0';
      c.fillRect(256, 310, 10, 30);

      // Door handle accent
      c.fillStyle = '#cbd5e1';
      c.fillRect(262, 622, 12, 38);
      c.strokeStyle = '#475569';
      c.lineWidth = 2;
      c.strokeRect(262, 622, 12, 38);
    });

    // Dual quick-fill race fuel caps on left rear quarter (y ~ 860..900)
    [858, 892].forEach((fy) => {
      ctx.fillStyle = '#11141a';
      ctx.beginPath();
      ctx.arc(278, fy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });
  } else if (paintKey === 'mw_webster') {
    // Webster Corvette C6: Copper metallic front/lower + gloss black upper + bone/ribcage hood graphics
    ctx.fillStyle = '#141517';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 740, size, 284);
    drawMirrored((c) => {
      c.fillStyle = '#92400e';
      c.beginPath();
      c.moveTo(0, 220);
      c.lineTo(280, 380);
      c.lineTo(250, 740);
      c.lineTo(0, 740);
      c.closePath();
      c.fill();
      // Rib-cage white/silver hood stripes
      c.fillStyle = '#d1d5db';
      for (let r = 0; r < 5; r++) {
        c.fillRect(340, 640 + r * 44, 130 - r * 12, 16);
      }
      c.fillStyle = '#111827';
      c.font = 'bold 52px Inter, sans-serif';
      c.fillText('50', 110, 560);
    });
  } else if (paintKey === 'mw_jv') {
    // JV Dodge Viper: Metallic emerald green + black carbon hood & side tribal stripe
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(390, 620, 244, 380);
    drawMirrored((c) => {
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.moveTo(40, 340);
      c.lineTo(320, 520);
      c.lineTo(180, 860);
      c.lineTo(20, 720);
      c.closePath();
      c.fill();
      c.strokeStyle = '#86efac';
      c.lineWidth = 6;
      c.stroke();
    });
  } else if (paintKey === 'mw_baron') {
    // Baron Porsche Cayman S: Jet black + fiery red/orange/yellow flames along flanks
    ctx.fillStyle = '#131417';
    ctx.fillRect(0, 0, size, size);
    drawMirrored((c) => {
      const fg = c.createLinearGradient(0, 300, 320, 880);
      fg.addColorStop(0, '#dc2626');
      fg.addColorStop(0.5, '#ea580c');
      fg.addColorStop(1, '#facc15');
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(0, 260);
      c.lineTo(310, 480);
      c.lineTo(175, 620);
      c.lineTo(295, 760);
      c.lineTo(80, 920);
      c.lineTo(0, 920);
      c.closePath();
      c.fill();
    });
  } else if (paintKey === 'mw_izzy') {
    // Izzy Mazda RX-8: Gunmetal grey + crimson lower skirts + sharp black/silver slash graphics
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, size, size);
    drawMirrored((c) => {
      c.fillStyle = '#b91c1c';
      c.fillRect(0, 140, 145, 780);
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.moveTo(140, 260);
      c.lineTo(340, 460);
      c.lineTo(210, 780);
      c.lineTo(120, 620);
      c.closePath();
      c.fill();
      c.strokeStyle = '#e2e8f0';
      c.lineWidth = 6;
      c.stroke();
    });
  } else if (paintKey === 'mw_ronnie') {
    // Ronnie Aston Martin DB9: Metallic gold + forest green tribal stripes
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 0, size, size);
    drawMirrored((c) => {
      c.fillStyle = '#14532d';
      c.beginPath();
      c.moveTo(40, 180);
      c.lineTo(340, 430);
      c.lineTo(280, 960);
      c.lineTo(110, 960);
      c.closePath();
      c.fill();
      c.fillStyle = '#365314';
      c.fillRect(435, 100, 32, 860);
    });
  } else if (paintKey === 'mw_razor') {
    // Jade/Razor Mustang GT: Cream/silver + deep burgundy hood/fender racing stripes
    ctx.fillStyle = '#d6d3cb';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#374151';
    ctx.fillRect(395, 580, 234, 420);
    drawMirrored((c) => {
      c.fillStyle = '#7f1d1d';
      c.fillRect(100, 260, 145, 680);
      c.fillStyle = '#111827';
      for (let s = 0; s < 4; s++) {
        c.fillRect(40, 380 + s * 40, 190, 14);
      }
    });
  } else if (paintKey === 'mw_earl') {
    // Earl Evo VIII: Silver-white + dark cobalt & crimson diagonal rally vinyls
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(0, 0, size, size);
    drawMirrored((c) => {
      c.fillStyle = '#1e3a8a';
      c.beginPath();
      c.moveTo(0, 460);
      c.lineTo(315, 240);
      c.lineTo(315, 980);
      c.lineTo(0, 980);
      c.closePath();
      c.fill();
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.moveTo(0, 340);
      c.lineTo(275, 160);
      c.lineTo(275, 240);
      c.lineTo(0, 440);
      c.closePath();
      c.fill();
    });
  } else {
    ctx.fillStyle = paintKey;
    ctx.fillRect(0, 0, size, size);
  }

  // Sharp automotive panel shutlines (doors, hood, trunk)
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(110, 348, 195, 342);
  ctx.strokeRect(size - 305, 348, 195, 342);
  ctx.beginPath();
  ctx.moveTo(310, 340);
  ctx.lineTo(714, 340);
  ctx.moveTo(320, 885);
  ctx.lineTo(704, 885);
  ctx.stroke();

  // Lower side-skirt shadow trim
  ctx.fillStyle = 'rgba(10, 12, 14, 0.22)';
  ctx.fillRect(0, 0, 38, size);
  ctx.fillRect(size - 38, 0, 38, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeadlightTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f141c';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = '#d97706';
  ctx.fillRect(10, 18, 28, h - 36);

  [96, 186].forEach((cx) => {
    const grad = ctx.createRadialGradient(cx, 64, 4, cx, 64, 34);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, '#bae6fd');
    grad.addColorStop(0.7, '#38bdf8');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, 64, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f0f9ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, 64, 30, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * BMW E46 M3 GTR Clear-Corner Xenon Projector Headlight Cluster
 */
export function createE46HeadlightTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 320;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark anodized inner housing
  ctx.fillStyle = '#0c1017';
  ctx.fillRect(0, 0, w, h);

  // Outer clear/frosted corner turn signal housing
  const corner = ctx.createLinearGradient(0, 0, 88, h);
  corner.addColorStop(0, '#d8e0ea');
  corner.addColorStop(0.5, '#9ca8b8');
  corner.addColorStop(1, '#64748b');
  ctx.fillStyle = corner;
  ctx.fillRect(6, 10, 80, h - 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let y = 18; y < h - 20; y += 10) {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(82, y);
    ctx.stroke();
  }
  // Subtle amber turn bulb core inside clear lens
  const bulb = ctx.createRadialGradient(44, 62, 2, 44, 62, 18);
  bulb.addColorStop(0, '#fde68a');
  bulb.addColorStop(0.6, 'rgba(245, 158, 11, 0.35)');
  bulb.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = bulb;
  ctx.fillRect(20, 38, 48, 48);

  // Dual E46 Xenon projectors + halo angel-eye rings
  [148, 250].forEach((cx, idx) => {
    const r = idx === 0 ? 35 : 31;
    const bowl = ctx.createRadialGradient(cx, 62, 6, cx, 62, r + 6);
    bowl.addColorStop(0, '#1e293b');
    bowl.addColorStop(0.7, '#334155');
    bowl.addColorStop(1, '#090d14');
    ctx.fillStyle = bowl;
    ctx.beginPath();
    ctx.arc(cx, 62, r + 6, 0, Math.PI * 2);
    ctx.fill();

    // Xenon glass lens
    const lens = ctx.createRadialGradient(cx - 4, 58, 3, cx, 62, r * 0.62);
    lens.addColorStop(0, '#ffffff');
    lens.addColorStop(0.42, '#bae6fd');
    lens.addColorStop(0.75, '#0284c7');
    lens.addColorStop(1, '#0f172a');
    ctx.fillStyle = lens;
    ctx.beginPath();
    ctx.arc(cx, 62, r * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Angel-eye outer ring
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, 62, r * 0.88, 0.35, Math.PI * 2 - 0.35);
    ctx.stroke();
  });

  // Lower silver body-color E46 eyelid/washer notch & chrome bezel
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, h - 14, w, 14);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Twin-slat chrome-bezel BMW E46 Kidney Grille texture
 */
export function createBmwKidneyGrilleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090c10';
  ctx.fillRect(0, 0, size, size);

  // 8 vertical dark metallic slats with chrome front edge
  for (let x = 14; x < size - 14; x += 13) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x, 12, 6, size - 24);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 2, 12, 2, size - 24);
  }

  // Thick polished chrome kidney bezel
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, size - 12, size - 12);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * E46 M3 GTR 6-Slat Hood Heat-Extractor Louver Texture
 */
export function createE46HoodLouverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, w, h);

  // 6 angled carbon/matte-black heat extractor louvers
  for (let i = 0; i < 6; i++) {
    const y = 16 + i * 38;
    ctx.fillStyle = '#050608';
    ctx.fillRect(10, y, w - 20, 20);
    // Silver/metallic highlight lip on trailing edge of each louver slat
    const slatGrad = ctx.createLinearGradient(0, y + 18, 0, y + 32);
    slatGrad.addColorStop(0, '#4b5563');
    slatGrad.addColorStop(0.5, '#1f2937');
    slatGrad.addColorStop(1, '#090b0f');
    ctx.fillStyle = slatGrad;
    ctx.fillRect(10, y + 18, w - 20, 14);
  }

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Classic Blue & White BMW Roundel Badge
 */
export function createBmwRoundelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  // Chrome outer ring
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  // Black inner ring
  ctx.fillStyle = '#0f1218';
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fill();

  // Blue & white quadrants
  const r = 36;
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.arc(64, 64, r, Math.PI, Math.PI * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.arc(64, 64, r, 0, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.arc(64, 64, r, Math.PI * 1.5, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.arc(64, 64, r, Math.PI * 0.5, Math.PI);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, r, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * BBS RE Centerlock Machined Hub with Red BBS Racing Accents
 */
export function createBbsCenterCapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(0.28, '#94a3b8');
  grad.addColorStop(0.45, '#e2e8f0');
  grad.addColorStop(0.82, '#cbd5e1');
  grad.addColorStop(1, '#64748b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Centerlock nut hex ring & pin holes
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(ang) * 32, 64 + Math.sin(ang) * 32, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Red BBS lettering opposite each other on centerlock flange
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BBS', 64, 20);
  ctx.fillText('BBS', 64, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Motorsport Racing Tire Sidewall & Tread Texture
 */
export function createTireSidewallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141619';
  ctx.fillRect(0, 0, size, size);

  // Subtle tread & shoulder ribs along UV X/Y
  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? '#1b1d22' : '#101215';
    ctx.fillRect(x, 0, 8, size);
  }
  for (let y = 0; y < size; y += 24) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y, size, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTaillightTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#450a0a';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 62, w - 20, 52);

  ctx.fillStyle = '#fca5a5';
  for (let x = 22; x < w - 22; x += 22) {
    ctx.fillRect(x, 72, 12, 12);
    ctx.fillRect(x, 92, 12, 12);
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(12, 14, 140, 38);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(158, 14, 86, 38);

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGrilleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0f14';
  ctx.fillRect(0, 0, size, size);

  const ic = ctx.createLinearGradient(0, 0, size, 0);
  ic.addColorStop(0, '#1e293b');
  ic.addColorStop(0.5, '#64748b');
  ic.addColorStop(1, '#1e293b');
  ctx.fillStyle = ic;
  ctx.fillRect(10, 14, size - 20, size - 28);

  ctx.strokeStyle = '#07090c';
  ctx.lineWidth = 4;
  for (let i = -size; i < size * 2; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBrakeRotorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, size, size);

  for (let r = 36; r < 122; r += 3) {
    ctx.strokeStyle = r % 6 === 0 ? '#94a3b8' : '#71717a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  for (let a = 0; a < 16; a++) {
    const baseAng = (a / 16) * Math.PI * 2;
    for (let k = 0; k < 3; k++) {
      const rad = 58 + k * 20;
      const ang = baseAng + k * 0.12;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(ang) * rad, 128 + Math.sin(ang) * rad, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createChevronSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(32, 22);
  ctx.lineTo(66, 22);
  ctx.lineTo(100, 64);
  ctx.lineTo(66, 106);
  ctx.lineTo(32, 106);
  ctx.lineTo(66, 64);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0,0,0,0.95)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.72)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHighwaySignTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number,
  bg = '#0b5d36',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 86);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(subtitle, 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLicensePlateTexture(plateText: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.fillText((plateText || 'PALMAS2').slice(0, 8), 128, 60);

  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('MEDELLÍN · COLOMBIA', 128, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTerpelSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 96, 512, 14);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 110, 512, 18);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BOMBA DE INGENIEROS', 256, 54);
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('TERPEL ALTO LAS PALMAS · UNIV. EIA', 256, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFinishBannerTexture(label: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111311';
  ctx.fillRect(0, 0, 512, 128);

  const sq = 16;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 64; x += sq) {
      ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#d1d5db' : '#111311';
      ctx.fillRect(x, y, sq, sq);
      ctx.fillRect(512 - 64 + x, y, sq, sq);
    }
  }

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 32px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 256, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
