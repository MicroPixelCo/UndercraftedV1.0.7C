// ─────────────────────────────────────────────────────────────────────────────
// WorldGenerator.ts
// FIX #3 – Dois biomas primários (Planície e Floresta) com altura de terreno
//           diferenciada + função geradora de árvores básicas
//           (4 blocos de tronco + copa esférica de folhas 3×3).
// ─────────────────────────────────────────────────────────────────────────────
import { createNoise2D, createNoise3D } from 'simplex-noise';
import { CHUNK_SIZE, CHUNK_HEIGHT, SEA_LEVEL, BLOCK_IDS } from './constants';

// ── PRNG deterministico (Mulberry32) ──────────────────────────────────────────
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Tipos de bioma ────────────────────────────────────────────────────────────
export type BiomeType =
  | 'plains'
  | 'forest'
  | 'desert'
  | 'mountains'
  | 'tundra'
  | 'ocean';

// ── Parâmetros de cada bioma ──────────────────────────────────────────────────
interface BiomeParams {
  /**  Amplitude máxima da coluna acima do SEA_LEVEL  */
  heightAmp:   number;
  /**  Escala horizontal do ruído de altura  */
  heightScale: number;
  /**  Nível base da superfície (adicionado ao SEA_LEVEL)  */
  baseOffset:  number;
  /**  Probabilidade de árvore por coluna (0–1)  */
  treeChance:  number;
  /**  Altura do tronco da árvore  */
  treeHeight:  number;
  /**  Raio da copa de folhas  */
  leavesRadius: number;
}

const BIOME_PARAMS: Record<BiomeType, BiomeParams> = {
  // ── Planície: terreno suave, poucas árvores isoladas
  plains: {
    heightAmp:    14,
    heightScale: 0.008,
    baseOffset:    4,
    treeChance:  0.008,
    treeHeight:    4,
    leavesRadius:  2,
  },
  // ── Floresta: colinas médias, árvores densas e altas
  forest: {
    heightAmp:    22,
    heightScale: 0.011,
    baseOffset:    6,
    treeChance:  0.045,
    treeHeight:    6,
    leavesRadius:  3,
  },
  desert: {
    heightAmp:    10,
    heightScale: 0.009,
    baseOffset:    2,
    treeChance:  0.001,
    treeHeight:    3,
    leavesRadius:  1,
  },
  mountains: {
    heightAmp:    55,
    heightScale: 0.014,
    baseOffset:   12,
    treeChance:  0.005,
    treeHeight:    4,
    leavesRadius:  2,
  },
  tundra: {
    heightAmp:    16,
    heightScale: 0.009,
    baseOffset:    4,
    treeChance:  0.002,
    treeHeight:    3,
    leavesRadius:  2,
  },
  ocean: {
    heightAmp:     6,
    heightScale: 0.008,
    baseOffset:   -8,
    treeChance:    0,
    treeHeight:    0,
    leavesRadius:  0,
  },
};

// ── WorldGenerator ─────────────────────────────────────────────────────────────
export class WorldGenerator {
  private seed:    number;
  private noise2D: ReturnType<typeof createNoise2D>;   // terreno
  private noise2D2: ReturnType<typeof createNoise2D>;  // temperatura
  private noise2D3: ReturnType<typeof createNoise2D>;  // umidade
  private noise2D4: ReturnType<typeof createNoise2D>;  // detalhe micro
  private noise3D: ReturnType<typeof createNoise3D>;   // cavernas

  constructor(seed: number) {
    this.seed    = seed;
    const rand   = mulberry32(seed);
    this.noise2D  = createNoise2D(rand);
    this.noise2D2 = createNoise2D(mulberry32(seed + 1));
    this.noise2D3 = createNoise2D(mulberry32(seed + 2));
    this.noise2D4 = createNoise2D(mulberry32(seed + 4));
    this.noise3D  = createNoise3D(mulberry32(seed + 3));
  }

  // ── Bioma ─────────────────────────────────────────────────────────────────
  getBiome(wx: number, wz: number): BiomeType {
    const temp     = (this.noise2D2(wx * 0.003, wz * 0.003) + 1) * 0.5;
    const moisture = (this.noise2D3(wx * 0.003, wz * 0.003) + 1) * 0.5;

    if (temp < 0.25)                           return 'tundra';
    if (temp > 0.72 && moisture < 0.35)        return 'desert';
    if (temp > 0.65 && moisture > 0.55)        return 'forest';   // FIX #3 – floresta explícita
    if (moisture < 0.25)                       return 'mountains';
    if (temp > 0.5  && moisture > 0.4)         return 'plains';   // FIX #3 – planície explícita
    if (moisture < 0.45)                       return 'ocean';
    return 'plains';
  }

  // ── Altura da superfície com variação por bioma ───────────────────────────
  // FIX #3: cada bioma usa amplitudes distintas, criando perfis visuais únicos.
  getSurfaceHeight(wx: number, wz: number): number {
    const biome  = this.getBiome(wx, wz);
    const params = BIOME_PARAMS[biome];

    // Ruído base de baixa frequência
    const base  = (this.noise2D(wx * params.heightScale, wz * params.heightScale) + 1) * 0.5;
    // Detalhe de alta frequência (pequenos soluços)
    const detail = (this.noise2D4(wx * 0.04, wz * 0.04) + 1) * 0.5 * 0.15;

    return Math.floor(SEA_LEVEL + params.baseOffset + (base + detail) * params.heightAmp);
  }

  // ── Geração do chunk completo ─────────────────────────────────────────────
  generateChunk(chunkX: number, chunkZ: number): Uint8Array {
    const blocks = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT);
    const idx = (lx: number, y: number, lz: number) =>
      lx + lz * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE;

    // PRNG local determinístico para decisões por coluna (árvores, etc.)
    const colRng = mulberry32(
      chunkX * 374761393 + chunkZ * 1099511628 + this.seed * 2246822519
    );

    // Passo 1 – preencher terreno coluna a coluna
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = chunkX * CHUNK_SIZE + lx;
        const wz = chunkZ * CHUNK_SIZE + lz;

        const biome  = this.getBiome(wx, wz);
        const surfH  = Math.min(this.getSurfaceHeight(wx, wz), CHUNK_HEIGHT - 2);

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          let block = BLOCK_IDS.air;

          if (y === 0) {
            block = BLOCK_IDS.bedrock;
          } else if (y < surfH - 4) {
            // ── cavernas 3D ───────────────────────────────────────────────
            const caveN = this.noise3D(wx * 0.07, y * 0.07, wz * 0.07);
            if (caveN > 0.65) {
              block = BLOCK_IDS.air;
            } else {
              const r3d = this.noise3D(wx * 0.1, y * 0.1, wz * 0.1);
              if      (y < 16 && r3d > 0.72) block = BLOCK_IDS.diamond_ore;
              else if (y < 32 && r3d > 0.74) block = BLOCK_IDS.gold_ore;
              else if (y < 52 && r3d > 0.76) block = BLOCK_IDS.iron_ore;
              else if (r3d > 0.79)            block = BLOCK_IDS.coal_ore;
              else                            block = BLOCK_IDS.stone;
            }
          } else if (y < surfH - 1) {
            block = BLOCK_IDS.dirt;
          } else if (y === surfH - 1 || y === surfH) {
            // ── camada de superfície por bioma ────────────────────────────
            switch (biome) {
              case 'desert':    block = BLOCK_IDS.sand;  break;
              case 'mountains': block = surfH > SEA_LEVEL + 28 ? BLOCK_IDS.snow : BLOCK_IDS.stone; break;
              case 'tundra':    block = BLOCK_IDS.snow;  break;
              case 'ocean':     block = BLOCK_IDS.sand;  break;
              case 'forest':    block = y === surfH ? BLOCK_IDS.grass : BLOCK_IDS.dirt; break; // FIX #3 grama densa
              case 'plains':    block = y === surfH ? BLOCK_IDS.grass : BLOCK_IDS.dirt; break; // FIX #3
              default:          block = surfH > SEA_LEVEL ? BLOCK_IDS.grass : BLOCK_IDS.sand;
            }
          } else if (y > surfH && y <= SEA_LEVEL) {
            block = BLOCK_IDS.water;
          }

          if (block !== BLOCK_IDS.air) blocks[idx(lx, y, lz)] = block;
        }
      }
    }

    // Passo 2 – gerar árvores (FIX #3)
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx    = chunkX * CHUNK_SIZE + lx;
        const wz    = chunkZ * CHUNK_SIZE + lz;
        const biome = this.getBiome(wx, wz);
        const p     = BIOME_PARAMS[biome];

        if (p.treeChance === 0) continue;
        if (colRng() > p.treeChance) continue;

        const surfH = Math.min(this.getSurfaceHeight(wx, wz), CHUNK_HEIGHT - 2);
        if (surfH <= SEA_LEVEL) continue; // sem árvores em/sob a água

        const surfBlock = blocks[idx(lx, surfH, lz)];
        if (surfBlock !== BLOCK_IDS.grass) continue; // só em cima de grama

        this.placeTree(blocks, lx, surfH + 1, lz, p.treeHeight, p.leavesRadius);
      }
    }

    return blocks;
  }

  // ── FIX #3: Gerador de árvore básica ─────────────────────────────────────
  //   Tronco = p.treeHeight blocos de madeira empilhados
  //   Copa   = esfera de folhas de raio p.leavesRadius centrada no topo
  private placeTree(
    blocks:       Uint8Array,
    lx:           number,
    baseY:        number,
    lz:           number,
    treeH:        number,
    leavesRadius: number
  ) {
    const idx = (x: number, y: number, z: number) =>
      x + z * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE;

    // Tronco
    for (let i = 0; i < treeH; i++) {
      const ty = baseY + i;
      if (ty >= CHUNK_HEIGHT) break;
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
        blocks[idx(lx, ty, lz)] = BLOCK_IDS.wood;
      }
    }

    // Copa de folhas (esfera aplanada)
    const crownY = baseY + treeH;   // centro vertical da copa
    const r      = leavesRadius;

    for (let dy = -r; dy <= r; dy++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          // distância elíptica: y comprimido para copa achatada
          const dist = Math.sqrt(dx * dx + (dy * 1.3) * (dy * 1.3) + dz * dz);
          if (dist > r + 0.5) continue;

          const nx = lx + dx;
          const ny = crownY + dy;
          const nz = lz + dz;

          if (nx < 0 || nx >= CHUNK_SIZE) continue;
          if (nz < 0 || nz >= CHUNK_SIZE) continue;
          if (ny < 0 || ny >= CHUNK_HEIGHT) continue;

          const i = idx(nx, ny, nz);
          // Não sobrescrever madeira (tronco) ou blocos sólidos existentes
          if (blocks[i] === BLOCK_IDS.air) {
            blocks[i] = BLOCK_IDS.leaves;
          }
        }
      }
    }
  }

  getSeed() { return this.seed; }
}
