import * as THREE from 'three';

export interface ProceduralTextureSet {
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  shingleMap: THREE.CanvasTexture;
  shingleBump: THREE.CanvasTexture;
  travertineDeckMap: THREE.CanvasTexture;
  travertineDeckBump: THREE.CanvasTexture;
  stackedStoneMap: THREE.CanvasTexture;
  stackedStoneBump: THREE.CanvasTexture;
  tileFloorMap: THREE.CanvasTexture;
  carpetFloorMap: THREE.CanvasTexture;
  woodWallMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper for consistent architectural textures
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const rand = seeded(4207);

  // 1. Tumbled Red-Brown Southern Brick (matches Photo 1)
  const [brickC, brickCtx] = makeCanvas(512, 512);
  const [brickBC, brickBCtx] = makeCanvas(512, 512);
  brickCtx.fillStyle = '#9a8e82'; // Mortar
  brickCtx.fillRect(0, 0, 512, 512);
  brickBCtx.fillStyle = '#383838';
  brickBCtx.fillRect(0, 0, 512, 512);

  const brickPalette = ['#8f4837', '#7b3c2d', '#a35641', '#693429', '#995c49', '#854334'];
  const rows = 16;
  const cols = 8;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + 2;
      const by = r * rowH + 2;
      const bw = colW - 4;
      const bh = rowH - 4;
      const baseHex = brickPalette[Math.floor(rand() * brickPalette.length)];
      brickCtx.fillStyle = baseHex;
      brickCtx.fillRect(bx, by, bw, bh);

      // Subtle brick grain
      for (let s = 0; s < 6; s++) {
        brickCtx.fillStyle = rand() > 0.5 ? 'rgba(255,235,215,0.08)' : 'rgba(25,12,8,0.12)';
        brickCtx.fillRect(bx + rand() * (bw - 6), by + rand() * (bh - 3), 6, 3);
      }

      const bumpVal = 175 + Math.floor(rand() * 55);
      brickBCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      brickBCtx.fillRect(bx, by, bw, bh);
    }
  }
  const brickMap = configureTexture(brickC, 3, 2, true, maxAnisotropy);
  const brickBump = configureTexture(brickBC, 3, 2, false, maxAnisotropy);

  // 2. Dark Charcoal Architectural Shingle Roof (matches Photo 1 & Pavilion)
  const [shingC, shingCtx] = makeCanvas(512, 512);
  const [shingBC, shingBCtx] = makeCanvas(512, 512);
  shingCtx.fillStyle = '#242931';
  shingCtx.fillRect(0, 0, 512, 512);
  shingBCtx.fillStyle = '#505050';
  shingBCtx.fillRect(0, 0, 512, 512);

  const sRows = 14;
  const sRowH = 512 / sRows;
  for (let r = 0; r < sRows; r++) {
    let x = (r % 2) * -32;
    while (x < 512) {
      const tabW = 48 + Math.floor(rand() * 38);
      const tone = 30 + Math.floor(rand() * 18);
      shingCtx.fillStyle = `rgb(${tone},${tone + 4},${tone + 10})`;
      shingCtx.fillRect(x, r * sRowH, tabW - 2, sRowH - 3);
      // Shadow line at bottom of shingle course
      shingCtx.fillStyle = 'rgba(8,10,14,0.65)';
      shingCtx.fillRect(x, (r + 1) * sRowH - 3, tabW, 3);

      const bv = 135 + Math.floor(rand() * 65);
      shingBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      shingBCtx.fillRect(x, r * sRowH, tabW - 2, sRowH - 3);
      x += tabW;
    }
  }
  const shingleMap = configureTexture(shingC, 4, 4, true, maxAnisotropy);
  const shingleBump = configureTexture(shingBC, 4, 4, false, maxAnisotropy);

  // 3. Cream Brushed Concrete / Travertine Pool Deck (matches Photo 2)
  const [deckC, deckCtx] = makeCanvas(512, 512);
  const [deckBC, deckBCtx] = makeCanvas(512, 512);
  deckCtx.fillStyle = '#d6cebe';
  deckCtx.fillRect(0, 0, 512, 512);
  deckBCtx.fillStyle = '#a0a0a0';
  deckBCtx.fillRect(0, 0, 512, 512);

  // Subtle concrete joint grid & natural speckle
  for (let i = 0; i < 2400; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const light = rand() > 0.5;
    deckCtx.fillStyle = light ? 'rgba(255,250,242,0.16)' : 'rgba(120,110,95,0.12)';
    deckCtx.fillRect(px, py, 2 + rand() * 3, 2 + rand() * 2);
    const bv = light ? 185 : 130;
    deckBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    deckBCtx.fillRect(px, py, 2, 2);
  }
  deckCtx.strokeStyle = 'rgba(130, 120, 105, 0.45)';
  deckCtx.lineWidth = 2;
  deckBCtx.strokeStyle = '#404040';
  deckBCtx.lineWidth = 3;
  for (let g = 0; g <= 512; g += 128) {
    deckCtx.beginPath();
    deckCtx.moveTo(g, 0);
    deckCtx.lineTo(g, 512);
    deckCtx.moveTo(0, g);
    deckCtx.lineTo(512, g);
    deckCtx.stroke();

    deckBCtx.beginPath();
    deckBCtx.moveTo(g, 0);
    deckBCtx.lineTo(g, 512);
    deckBCtx.moveTo(0, g);
    deckBCtx.lineTo(512, g);
    deckBCtx.stroke();
  }
  const travertineDeckMap = configureTexture(deckC, 4, 4, true, maxAnisotropy);
  const travertineDeckBump = configureTexture(deckBC, 4, 4, false, maxAnisotropy);

  // 4. Stacked Limestone / Travertine Waterfall Wall (matches Photo 2)
  const [stoneC, stoneCtx] = makeCanvas(512, 256);
  const [stoneBC, stoneBCtx] = makeCanvas(512, 256);
  stoneCtx.fillStyle = '#9c9282';
  stoneCtx.fillRect(0, 0, 512, 256);
  stoneBCtx.fillStyle = '#303030';
  stoneBCtx.fillRect(0, 0, 512, 256);

  const stoneColors = ['#cbc0ae', '#b8ab96', '#d8cfc0', '#a69882', '#c3b59e'];
  const stRows = 8;
  const stH = 256 / stRows;
  for (let r = 0; r < stRows; r++) {
    let x = (r % 2) * -28;
    while (x < 512) {
      const w = 44 + Math.floor(rand() * 54);
      stoneCtx.fillStyle = stoneColors[Math.floor(rand() * stoneColors.length)];
      stoneCtx.fillRect(x + 1, r * stH + 1, w - 2, stH - 2);
      const bv = 150 + Math.floor(rand() * 90);
      stoneBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      stoneBCtx.fillRect(x + 2, r * stH + 2, w - 4, stH - 4);
      x += w;
    }
  }
  const stackedStoneMap = configureTexture(stoneC, 2, 1, true, maxAnisotropy);
  const stackedStoneBump = configureTexture(stoneBC, 2, 1, false, maxAnisotropy);

  // 5. Interior Ceramic Tile Floor (Entry, Kitchen, Breakfast, Baths, Utility)
  const [tileC, tileCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#ddd6ca';
  tileCtx.fillRect(0, 0, 512, 512);
  tileCtx.strokeStyle = '#b5ada0';
  tileCtx.lineWidth = 3;
  for (let t = 0; t <= 512; t += 64) {
    tileCtx.beginPath();
    tileCtx.moveTo(t, 0);
    tileCtx.lineTo(t, 512);
    tileCtx.moveTo(0, t);
    tileCtx.lineTo(512, t);
    tileCtx.stroke();
  }
  const tileFloorMap = configureTexture(tileC, 3, 3, true, maxAnisotropy);

  // 6. Warm Interior Carpet (Living, Dining, Study, Bedrooms)
  const [carpC, carpCtx] = makeCanvas(256, 256);
  carpCtx.fillStyle = '#c8bfb2';
  carpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    carpCtx.fillStyle = rand() > 0.5 ? 'rgba(255,250,242,0.12)' : 'rgba(95,86,75,0.1)';
    carpCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  const carpetFloorMap = configureTexture(carpC, 4, 4, true, maxAnisotropy);

  // 7. Dark-Stained Horizontal Wood Wall (Pavilion Back Wall in Photo 2)
  const [woodC, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#4c2c1d';
  woodCtx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 16; p++) {
    const py = p * 32;
    const shade = Math.floor((rand() - 0.5) * 18);
    woodCtx.fillStyle = `rgb(${78 + shade},${46 + Math.floor(shade * 0.7)},${31 + Math.floor(shade * 0.5)})`;
    woodCtx.fillRect(0, py + 1, 512, 30);
    woodCtx.fillStyle = 'rgba(22,12,8,0.6)';
    woodCtx.fillRect(0, py + 30, 512, 2);
  }
  const woodWallMap = configureTexture(woodC, 2, 2, true, maxAnisotropy);

  // 8. Southern Lawn Grass Texture
  const [grassC, grassCtx] = makeCanvas(512, 512);
  grassCtx.fillStyle = '#496334';
  grassCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const gTone = rand();
    grassCtx.fillStyle =
      gTone > 0.65
        ? 'rgba(110, 138, 68, 0.28)'
        : gTone > 0.3
          ? 'rgba(65, 92, 42, 0.25)'
          : 'rgba(128, 120, 72, 0.14)';
    grassCtx.fillRect(gx, gy, 3, 2);
  }
  const grassMap = configureTexture(grassC, 14, 14, true, maxAnisotropy);

  // 9. Soft Radial Contact Shadow
  const [shadC, shadCtx] = makeCanvas(128, 128);
  const grad = shadCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shadCtx.fillStyle = grad;
  shadCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadC);
  contactShadowMap.needsUpdate = true;

  return {
    brickMap,
    brickBump,
    shingleMap,
    shingleBump,
    travertineDeckMap,
    travertineDeckBump,
    stackedStoneMap,
    stackedStoneBump,
    tileFloorMap,
    carpetFloorMap,
    woodWallMap,
    grassMap,
    contactShadowMap,
    dispose: () => {
      brickMap.dispose();
      brickBump.dispose();
      shingleMap.dispose();
      shingleBump.dispose();
      travertineDeckMap.dispose();
      travertineDeckBump.dispose();
      stackedStoneMap.dispose();
      stackedStoneBump.dispose();
      tileFloorMap.dispose();
      carpetFloorMap.dispose();
      woodWallMap.dispose();
      grassMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
