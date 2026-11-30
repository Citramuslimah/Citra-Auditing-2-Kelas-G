import * as THREE from 'three';

export interface ProceduralTextures {
  factoryFloor: THREE.CanvasTexture;
  concreteYard: THREE.CanvasTexture;
  woodJati: THREE.CanvasTexture;
  woodMahoni: THREE.CanvasTexture;
  woodPinus: THREE.CanvasTexture;
  fabricTeal: THREE.CanvasTexture;
  fabricTerracotta: THREE.CanvasTexture;
  fabricCream: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  zoneSigns: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function finalizeColorTexture(tex: THREE.CanvasTexture, maxAniso: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createWoodTexture(baseHex: string, grainHex: string, knotHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 42; i++) {
    ctx.lineWidth = 1 + (i % 3);
    ctx.globalAlpha = 0.22 + (i % 4) * 0.08;
    ctx.beginPath();
    const y = (i / 42) * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 6, 170, y - Math.cos(i) * 6, 256, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.3;
  ctx.fillStyle = knotHex;
  ctx.beginPath();
  ctx.ellipse(90, 128, 12, 5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(200, 56, 8, 3.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  return finalizeColorTexture(new THREE.CanvasTexture(canvas), maxAniso);
}

function createFabricTexture(baseHex: string, weaveLight: string, weaveDark: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? weaveLight : weaveDark;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? weaveDark : weaveLight;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(x, 0, 2, 256);
  }
  ctx.globalAlpha = 1;

  return finalizeColorTexture(new THREE.CanvasTexture(canvas), maxAniso, 2, 2);
}

function createFactoryFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;

  // Smooth polished epoxy-concrete floor
  ctx.fillStyle = '#D7D3CA';
  ctx.fillRect(0, 0, 2048, 1536);

  // Subtle concrete slab tile grid
  ctx.strokeStyle = 'rgba(70, 74, 82, 0.12)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 2048; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1536);
    ctx.stroke();
  }
  for (let y = 0; y <= 1536; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(2048, y);
    ctx.stroke();
  }

  // Paint subtle zone floor tint pads (world X: -22..22 -> 0..2048, world Z: -16..16 -> 0..1536)
  const toPxX = (wx: number) => ((wx + 22) / 44) * 2048;
  const toPxY = (wz: number) => ((wz + 16) / 32) * 1536;

  const paintZoneFloor = (x1: number, z1: number, x2: number, z2: number, fill: string, border: string) => {
    const px = toPxX(x1);
    const py = toPxY(z1);
    const pw = toPxX(x2) - px;
    const ph = toPxY(z2) - py;
    ctx.fillStyle = fill;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(px + 3, py + 3, pw - 6, ph - 6);
  };

  // Top row zones (Z: -14.5 to -2.5)
  paintZoneFloor(-20.5, -14.5, -8.5, -2.5, 'rgba(200, 109, 59, 0.10)', 'rgba(200, 109, 59, 0.55)'); // Raw Warehouse
  paintZoneFloor(-7.0, -14.5, 4.5, -2.5, 'rgba(217, 119, 6, 0.09)', 'rgba(217, 119, 6, 0.55)'); // Dept I
  paintZoneFloor(6.0, -14.5, 19.5, -2.5, 'rgba(180, 83, 9, 0.09)', 'rgba(180, 83, 9, 0.55)'); // Dept II

  // Center WIP Buffer (Z: -1.8 to 2.8)
  paintZoneFloor(-4.5, -1.8, 8.5, 2.8, 'rgba(2, 132, 199, 0.12)', 'rgba(2, 132, 199, 0.65)');

  // Bottom row zones (Z: 3.5 to 14.5)
  paintZoneFloor(-10.0, 3.5, 5.0, 14.5, 'rgba(15, 118, 110, 0.10)', 'rgba(15, 118, 110, 0.55)'); // Dept III
  paintZoneFloor(6.5, 3.5, 20.5, 14.5, 'rgba(21, 128, 61, 0.10)', 'rgba(21, 128, 61, 0.55)'); // Finished Goods

  // Safety walkway yellow stripes along main production aisle
  ctx.setLineDash([24, 16]);
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(toPxX(-14), toPxY(-2.1));
  ctx.lineTo(toPxX(14), toPxY(-2.1));
  ctx.moveTo(toPxX(-14), toPxY(3.15));
  ctx.lineTo(toPxX(14), toPxY(3.15));
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle floor directional chevrons
  ctx.fillStyle = 'rgba(217, 155, 38, 0.45)';
  const drawChevron = (wx: number, wz: number, angleRad: number) => {
    ctx.save();
    ctx.translate(toPxX(wx), toPxY(wz));
    ctx.rotate(angleRad);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawChevron(-7.7, -8.5, 0); // Raw -> Dept I
  drawChevron(5.2, -8.5, 0); // Dept I -> Dept II
  drawChevron(12.5, -1.0, Math.PI / 2); // Dept II -> WIP
  drawChevron(-2.5, 2.9, Math.PI / 2); // WIP -> Dept III
  drawChevron(5.7, 9.0, 0); // Dept III -> Finished Goods

  return finalizeColorTexture(new THREE.CanvasTexture(canvas), maxAniso);
}

function createConcreteYardTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C9C4BA';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(40,45,55,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }

  return finalizeColorTexture(new THREE.CanvasTexture(canvas), maxAniso, 12, 12);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 20, 28, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 20, 28, 0.22)');
  grad.addColorStop(1, 'rgba(15, 20, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createZoneSignTexture(code: string, title: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181D25';
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 120, 16);
  ctx.fill();

  ctx.fillStyle = accentHex;
  ctx.fillRect(18, 22, 10, 84);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(code, 44, 48);

  ctx.fillStyle = '#F9FAFB';
  ctx.font = '700 30px "Outfit", sans-serif';
  ctx.fillText(title, 44, 90);

  return finalizeColorTexture(new THREE.CanvasTexture(canvas), maxAniso);
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  const factoryFloor = createFactoryFloorTexture(maxAniso);
  const concreteYard = createConcreteYardTexture(maxAniso);
  const woodJati = createWoodTexture('#9C6234', '#6E3F1C', '#4D2B12', maxAniso);
  const woodMahoni = createWoodTexture('#7A3628', '#521E15', '#3B140E', maxAniso);
  const woodPinus = createWoodTexture('#D6B27A', '#B58D54', '#8F6A36', maxAniso);
  const fabricTeal = createFabricTexture('#1B6B68', '#258581', '#124D4B', maxAniso);
  const fabricTerracotta = createFabricTexture('#B4563B', '#CA6B50', '#873B26', maxAniso);
  const fabricCream = createFabricTexture('#DFD7C8', '#EFEAE0', '#BEB4A2', maxAniso);
  const contactShadow = createContactShadowTexture();

  const zoneSigns: Record<string, THREE.CanvasTexture> = {
    raw_warehouse: createZoneSignTexture('ZONA 01', 'Gudang Bahan Baku', '#C86D3B', maxAniso),
    dept_1: createZoneSignTexture('ZONA 02A', 'Dept I · Pemotongan Kayu', '#D97706', maxAniso),
    dept_2: createZoneSignTexture('ZONA 02B', 'Dept II · Perakitan & Pernis', '#B45309', maxAniso),
    wip_warehouse: createZoneSignTexture('ZONA 03', 'Gudang WIP (Buffer)', '#0284C7', maxAniso),
    dept_3: createZoneSignTexture('ZONA 02C', 'Dept III · Pelapisan & Jok', '#0F766E', maxAniso),
    finished_warehouse: createZoneSignTexture('ZONA 04', 'Gudang Barang Jadi', '#15803D', maxAniso),
  };

  return {
    factoryFloor,
    concreteYard,
    woodJati,
    woodMahoni,
    woodPinus,
    fabricTeal,
    fabricTerracotta,
    fabricCream,
    contactShadow,
    zoneSigns,
    dispose: () => {
      factoryFloor.dispose();
      concreteYard.dispose();
      woodJati.dispose();
      woodMahoni.dispose();
      woodPinus.dispose();
      fabricTeal.dispose();
      fabricTerracotta.dispose();
      fabricCream.dispose();
      contactShadow.dispose();
      Object.values(zoneSigns).forEach((t) => t.dispose());
    },
  };
}
