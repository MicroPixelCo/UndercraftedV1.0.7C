// ─────────────────────────────────────────────────────────────────────────────
// TextureAtlas.ts
// FIX #2 – Texturas procedurais 16×16 via HTML Canvas (DataURL / CanvasTexture).
//           Sem imagens externas. Cada bloco tem top/side/bottom desenhado pixel
//           a pixel com ruído 2D determinístico (estilo Minecraft clássico).
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

const ATLAS_SIZE = 512;   // pixels totais do atlas
const TILE_SIZE  = 16;    // cada tile 16×16 px

// ── Tipos de variante de tile ─────────────────────────────────────────────────
type TileVariant =
  | 'top' | 'grass_top' | 'grass_side' | 'wood_side'
  | 'ore' | 'sand' | 'gravel' | 'leaves' | 'snow' | 'ice'
  | 'lava' | 'bedrock' | 'cobble' | 'planks' | 'glass';

// ── Utilitários ───────────────────────────────────────────────────────────────
function hexToRgb(hex: number) {
  return {
    r: (hex >> 16) & 0xff,
    g: (hex >>  8) & 0xff,
    b:  hex        & 0xff,
  };
}

/**
 * Ruído 2D determinístico – retorna valor em [0, 1].
 * Baseado em sin hash; rápido e sem dependências externas.
 */
function noise2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.2) * 43758.5453;
  return n - Math.floor(n);
}

// ── Desenhador de tile 16×16 ──────────────────────────────────────────────────
function drawTile(
  data:      Uint8ClampedArray,
  tileX:     number,
  tileY:     number,
  baseColor: number,
  variant:   TileVariant,
  seed:      number
) {
  const px = tileX * TILE_SIZE;
  const py = tileY * TILE_SIZE;
  const { r, g, b } = hexToRgb(baseColor);

  for (let ly = 0; ly < TILE_SIZE; ly++) {
    for (let lx = 0; lx < TILE_SIZE; lx++) {
      const idx = ((py + ly) * ATLAS_SIZE + (px + lx)) * 4;

      const nn  = noise2d(lx, ly, seed)           * 30 - 15;  // ±15
      const nn2 = noise2d(lx * 1.7, ly * 1.7, seed + 5) * 15 - 7.5;

      let fr = r, fg = g, fb = b, fa = 255;

      switch (variant) {
        // ── Grama (topo): verde pixelado com variação de luminosidade ──────────
        case 'grass_top': {
          const gv = noise2d(lx * 1.1, ly * 1.1, seed + 1);
          fr = Math.max(0, Math.min(255, 55  + Math.floor(gv * 60)));
          fg = Math.max(0, Math.min(255, 130 + Math.floor(gv * 80)));
          fb = Math.max(0, Math.min(255, 30  + Math.floor(gv * 30)));
          // pixels de pedra ocasionais para textura
          if (noise2d(lx * 2.5, ly * 2.5, seed + 10) > 0.88) {
            fr -= 20; fg -= 20; fb -= 10;
          }
          break;
        }
        // ── Grama (lado): faixa verde no topo, marrom embaixo ─────────────────
        case 'grass_side': {
          if (ly < 4) {
            // topo verde
            const gv = noise2d(lx * 1.1, ly * 0.5, seed + 2);
            fr = Math.max(0, Math.min(255, 55  + Math.floor(gv * 50)));
            fg = Math.max(0, Math.min(255, 130 + Math.floor(gv * 60)));
            fb = Math.max(0, Math.min(255, 30  + Math.floor(gv * 20)));
          } else {
            // terra marrom
            fr = Math.max(0, Math.min(255, r + Math.floor(nn)));
            fg = Math.max(0, Math.min(255, g + Math.floor(nn * 0.8)));
            fb = Math.max(0, Math.min(255, b + Math.floor(nn * 0.5)));
          }
          break;
        }
        // ── Madeira (lado): grãos verticais ──────────────────────────────────
        case 'wood_side': {
          const wv = noise2d(lx * 0.8, ly * 3.0, seed + 3) * 25 - 12;
          fr = Math.max(0, Math.min(255, r + Math.floor(wv)));
          fg = Math.max(0, Math.min(255, g + Math.floor(wv * 0.7)));
          fb = Math.max(0, Math.min(255, b + Math.floor(wv * 0.4)));
          // anel escuro central
          if (Math.abs(lx - 8) < 2) { fr = Math.max(0, fr - 15); fg = Math.max(0, fg - 12); }
          break;
        }
        // ── Minério: stone base + veio colorido ───────────────────────────────
        case 'ore': {
          const stoneV = noise2d(lx * 1.5, ly * 1.5, seed + 6) * 40;
          if (noise2d(lx, ly, seed + 20) > 0.6) {
            fr = Math.max(0, Math.min(255, r + Math.floor(stoneV * 0.3)));
            fg = Math.max(0, Math.min(255, g + Math.floor(stoneV * 0.3)));
            fb = Math.max(0, Math.min(255, b + Math.floor(stoneV * 0.3)));
          } else {
            const sv = 120 + Math.floor(stoneV);
            fr = Math.max(0, Math.min(255, sv));
            fg = fr;
            fb = fr;
          }
          break;
        }
        // ── Areia: grãos finos ────────────────────────────────────────────────
        case 'sand': {
          fr = Math.max(0, Math.min(255, r + Math.floor(nn * 0.3)));
          fg = Math.max(0, Math.min(255, g + Math.floor(nn * 0.3)));
          fb = Math.max(0, Math.min(255, b + Math.floor(nn * 0.2)));
          if (noise2d(lx * 2.3, ly * 2.3, seed + 3) > 0.88) { fr -= 15; fg -= 15; }
          break;
        }
        // ── Cascalho ──────────────────────────────────────────────────────────
        case 'gravel': {
          const gg  = noise2d(lx * 2.1, ly * 2.1, seed + 7);
          const gv2 = (gg - 0.5) * 60;
          fr = Math.max(0, Math.min(255, 120 + Math.floor(gv2)));
          fg = fr;
          fb = Math.max(0, Math.min(255, 118 + Math.floor(gv2)));
          if (gg > 0.78) { fr -= 25; fg -= 25; fb -= 25; }
          break;
        }
        // ── Folhas: verde variado com buracos ─────────────────────────────────
        case 'leaves': {
          const lv = noise2d(lx * 1.3, ly * 1.3, seed + 9);
          fr = Math.max(0, Math.min(255,  34 + Math.floor((lv - 0.5) * 40)));
          fg = Math.max(0, Math.min(255, 139 + Math.floor((lv - 0.5) * 50)));
          fb = Math.max(0, Math.min(255,  34 + Math.floor((lv - 0.5) * 20)));
          if (lv < 0.12) fa = 0;   // buracos nas folhas
          break;
        }
        // ── Neve: branco com leves sombras azuladas ───────────────────────────
        case 'snow': {
          const sv2 = noise2d(lx * 2, ly * 2, seed + 11) * 20;
          fr = Math.max(220, Math.min(255, 240 + Math.floor(sv2 * 0.3)));
          fg = fr;
          fb = Math.max(220, Math.min(255, 248 + Math.floor(sv2 * 0.4)));
          if (noise2d(lx * 3, ly * 3, seed) > 0.9) { fr = 220; fg = 220; fb = 230; }
          break;
        }
        // ── Gelo ──────────────────────────────────────────────────────────────
        case 'ice': {
          fr = Math.max(0, Math.min(255, 154 + Math.floor(nn * 0.3)));
          fg = Math.max(0, Math.min(255, 200 + Math.floor(nn * 0.3)));
          fb = Math.max(0, Math.min(255, 232 + Math.floor(nn * 0.2)));
          fa = 200;
          if (noise2d(lx * 3, ly * 3, seed) > 0.88) fa = 255;
          break;
        }
        // ── Lava: laranja quente pulsante ─────────────────────────────────────
        case 'lava': {
          const lavn = noise2d(lx * 1.1, ly * 1.1, seed + 13);
          const lavt = noise2d(lx * 2.2, ly * 0.5, seed + 14);
          fr = Math.max(0, Math.min(255, 255 - Math.floor(lavn * 30)));
          fg = Math.max(0, Math.min(255,  80 + Math.floor(lavt * 60)));
          fb = 0;
          break;
        }
        // ── Bedrock: escuro com manchas ───────────────────────────────────────
        case 'bedrock': {
          const bv   = noise2d(lx * 1.7, ly * 1.7, seed + 15);
          const bval = Math.floor(bv * 60);
          fr = 30 + bval; fg = 30 + bval; fb = 30 + bval;
          break;
        }
        // ── Cobblestone: blocos de pedra com grade ────────────────────────────
        case 'cobble': {
          const cx2 = Math.floor(lx / 4);
          const cy2 = Math.floor(ly / 4);
          const cv  = noise2d(cx2, cy2, seed + 16) * 50 - 25;
          const cv2 = Math.max(0, Math.min(255, 136 + Math.floor(cv)));
          fr = cv2; fg = cv2; fb = cv2;
          if (lx % 4 === 0 || ly % 4 === 0) { fr = Math.max(0, fr - 30); fg = fr; fb = fr; }
          break;
        }
        // ── Tábuas de madeira: listras horizontais ────────────────────────────
        case 'planks': {
          const row = Math.floor(ly / 4);
          const pv  = noise2d(lx + row * 100, ly, seed + 17) * 20 - 10;
          fr = Math.max(0, Math.min(255, 200 + Math.floor(pv)));
          fg = Math.max(0, Math.min(255, 160 + Math.floor(pv * 0.8)));
          fb = Math.max(0, Math.min(255,  80 + Math.floor(pv * 0.5)));
          if (ly % 4 === 0) { fr = Math.max(0, fr - 20); fg = Math.max(0, fg - 15); }
          break;
        }
        // ── Vidro: semitransparente com bordas opacas ─────────────────────────
        case 'glass': {
          fr = 170; fg = 204; fb = 221; fa = 150;
          if (noise2d(lx * 3, ly * 3, seed) > 0.9) { fr = 200; fg = 220; fb = 240; fa = 200; }
          if (lx === 0 || lx === 15 || ly === 0 || ly === 15) fa = 255;
          break;
        }
        // ── Default: noise simples sobre a cor base ────────────────────────────
        default: {
          fr = Math.max(0, Math.min(255, r + Math.floor(nn)));
          fg = Math.max(0, Math.min(255, g + Math.floor(nn2)));
          fb = Math.max(0, Math.min(255, b + Math.floor(nn * 0.8)));
        }
      }

      data[idx]     = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      data[idx + 3] = fa;
    }
  }
}

// ── Entrada do atlas por bloco ─────────────────────────────────────────────────
export interface AtlasEntry {
  top:    THREE.Vector4;
  side:   THREE.Vector4;
  bottom: THREE.Vector4;
}

interface BlockDef {
  id:   number;
  topV: TileVariant; topC: number;
  sidV: TileVariant; sidC: number;
  botV: TileVariant; botC: number;
}

// id → (topVariant, topColor, sideVariant, sideColor, bottomVariant, bottomColor)
const blockDefs: BlockDef[] = [
  { id:  1, topV: 'grass_top',  topC: 0x55aa33, sidV: 'grass_side', sidC: 0x8b6340, botV: 'top',     botC: 0x8b6340 }, // grass
  { id:  2, topV: 'top',        topC: 0x8b6340, sidV: 'top',        sidC: 0x7a5c36, botV: 'top',     botC: 0x7a5c36 }, // dirt
  { id:  3, topV: 'top',        topC: 0x7a7a7a, sidV: 'top',        sidC: 0x7a7a7a, botV: 'top',     botC: 0x7a7a7a }, // stone
  { id:  4, topV: 'sand',       topC: 0xe8d5a3, sidV: 'sand',       sidC: 0xe8d5a3, botV: 'sand',    botC: 0xe8d5a3 }, // sand
  { id:  5, topV: 'top',        topC: 0x2244cc, sidV: 'top',        sidC: 0x1a33aa, botV: 'top',     botC: 0x1a33aa }, // water
  { id:  6, topV: 'top',        topC: 0x5c3d1e, sidV: 'wood_side',  sidC: 0x4a3020, botV: 'top',     botC: 0x5c3d1e }, // wood
  { id:  7, topV: 'leaves',     topC: 0x228b22, sidV: 'leaves',     sidC: 0x1e7a1e, botV: 'leaves',  botC: 0x1e7a1e }, // leaves
  { id:  8, topV: 'gravel',     topC: 0x777777, sidV: 'gravel',     sidC: 0x777777, botV: 'gravel',  botC: 0x777777 }, // gravel
  { id:  9, topV: 'snow',       topC: 0xffffff, sidV: 'snow',       sidC: 0xeeeeee, botV: 'snow',    botC: 0xeeeeee }, // snow
  { id: 10, topV: 'ice',        topC: 0x9ac8e8, sidV: 'ice',        sidC: 0x9ac8e8, botV: 'ice',     botC: 0x9ac8e8 }, // ice
  { id: 11, topV: 'ore',        topC: 0x333333, sidV: 'ore',        sidC: 0x333333, botV: 'ore',     botC: 0x333333 }, // coal_ore
  { id: 12, topV: 'ore',        topC: 0x8a7a70, sidV: 'ore',        sidC: 0x8a7a70, botV: 'ore',     botC: 0x8a7a70 }, // iron_ore
  { id: 13, topV: 'ore',        topC: 0xb8a040, sidV: 'ore',        sidC: 0xb8a040, botV: 'ore',     botC: 0xb8a040 }, // gold_ore
  { id: 14, topV: 'ore',        topC: 0x40a8a0, sidV: 'ore',        sidC: 0x40a8a0, botV: 'ore',     botC: 0x40a8a0 }, // diamond_ore
  { id: 15, topV: 'bedrock',    topC: 0x222222, sidV: 'bedrock',    sidC: 0x222222, botV: 'bedrock', botC: 0x222222 }, // bedrock
  { id: 16, topV: 'cobble',     topC: 0x888888, sidV: 'cobble',     sidC: 0x888888, botV: 'cobble',  botC: 0x888888 }, // cobblestone
  { id: 17, topV: 'planks',     topC: 0xc8a050, sidV: 'planks',     sidC: 0xc8a050, botV: 'planks',  botC: 0xc8a050 }, // planks
  { id: 18, topV: 'glass',      topC: 0xaaccdd, sidV: 'glass',      sidC: 0xaaccdd, botV: 'glass',   botC: 0xaaccdd }, // glass
  { id: 19, topV: 'lava',       topC: 0xff4400, sidV: 'lava',       sidC: 0xff3300, botV: 'lava',    botC: 0xff2200 }, // lava
];

// ── Cache singleton ────────────────────────────────────────────────────────────
let cachedAtlas: { texture: THREE.Texture; entries: Map<number, AtlasEntry> } | null = null;

/**
 * Gera (ou retorna do cache) o atlas de texturas procedurais 16×16.
 * Todas as texturas são desenhadas em um único CanvasTexture – sem imagens externas.
 */
export function getTextureAtlas(): { texture: THREE.Texture; entries: Map<number, AtlasEntry> } {
  if (cachedAtlas) return cachedAtlas;

  // ── Canvas principal ──────────────────────────────────────────────────────
  const canvas  = document.createElement('canvas');
  canvas.width  = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx       = canvas.getContext('2d')!;
  const imageData = ctx.createImageData(ATLAS_SIZE, ATLAS_SIZE);
  const data      = imageData.data;
  data.fill(0);

  const entries  = new Map<number, AtlasEntry>();
  const uvTile   = TILE_SIZE / ATLAS_SIZE;

  for (const def of blockDefs) {
    const row = def.id;  // cada bloco ocupa uma linha de tiles

    // 3 colunas: col 0 = top, col 1 = side, col 2 = bottom
    drawTile(data, 0, row, def.topC, def.topV, def.id * 31 + 1);
    drawTile(data, 1, row, def.sidC, def.sidV, def.id * 31 + 2);
    drawTile(data, 2, row, def.botC, def.botV, def.id * 31 + 3);

    entries.set(def.id, {
      top:    new THREE.Vector4(0 * uvTile, row * uvTile, uvTile, uvTile),
      side:   new THREE.Vector4(1 * uvTile, row * uvTile, uvTile, uvTile),
      bottom: new THREE.Vector4(2 * uvTile, row * uvTile, uvTile, uvTile),
    });
  }

  ctx.putImageData(imageData, 0, 0);

  // ── Textura Three.js com filtro NearestNeighbor (visual pixelado) ─────────
  const texture       = new THREE.CanvasTexture(canvas);
  texture.magFilter   = THREE.NearestFilter;
  texture.minFilter   = THREE.NearestFilter;
  texture.generateMipmaps = false;

  cachedAtlas = { texture, entries };
  return cachedAtlas;
}
