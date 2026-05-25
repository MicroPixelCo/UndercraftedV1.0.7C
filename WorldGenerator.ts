import * as THREE from 'three';
import { CHUNK_SIZE, CHUNK_HEIGHT, BLOCK_IDS } from './constants';
import { getTextureAtlas } from './TextureAtlas';

// Face directions: +X, -X, +Y, -Y, +Z, -Z
const FACES = [
  { dir: [ 1, 0, 0] as [number,number,number], corners: [[1,0,0],[1,1,0],[1,1,1],[1,0,1]] as [number,number,number][], uv: 'side'   as const },
  { dir: [-1, 0, 0] as [number,number,number], corners: [[0,0,1],[0,1,1],[0,1,0],[0,0,0]] as [number,number,number][], uv: 'side'   as const },
  { dir: [ 0, 1, 0] as [number,number,number], corners: [[0,1,0],[0,1,1],[1,1,1],[1,1,0]] as [number,number,number][], uv: 'top'    as const },
  { dir: [ 0,-1, 0] as [number,number,number], corners: [[0,0,1],[0,0,0],[1,0,0],[1,0,1]] as [number,number,number][], uv: 'bottom' as const },
  { dir: [ 0, 0, 1] as [number,number,number], corners: [[1,0,1],[1,1,1],[0,1,1],[0,0,1]] as [number,number,number][], uv: 'side'   as const },
  { dir: [ 0, 0,-1] as [number,number,number], corners: [[0,0,0],[0,1,0],[1,1,0],[1,0,0]] as [number,number,number][], uv: 'side'   as const },
];

const TRANSPARENT = new Set([BLOCK_IDS.air, BLOCK_IDS.water, BLOCK_IDS.glass, BLOCK_IDS.leaves]);
const WATER_SET   = new Set([BLOCK_IDS.water]);

export interface MeshResult {
  solidGeometry:       THREE.BufferGeometry | null;
  transparentGeometry: THREE.BufferGeometry | null;
}

function getBlock(blocks: Uint8Array, x: number, y: number, z: number): number {
  if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) return 0;
  return blocks[x + z * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE];
}

function makeMesh(
  positions: number[], normals: number[], uvs: number[], indices: number[]
): THREE.BufferGeometry | null {
  if (indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal',   new THREE.Float32BufferAttribute(normals,   3));
  geo.setAttribute('uv',       new THREE.Float32BufferAttribute(uvs,       2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

export function meshChunk(blocks: Uint8Array, chunkX: number, chunkZ: number): MeshResult {
  const { entries } = getTextureAtlas();

  const sp: number[] = [], sn: number[] = [], su: number[] = [], si: number[] = [];
  const tp: number[] = [], tn: number[] = [], tu: number[] = [], ti: number[] = [];
  let sv = 0, tv = 0;

  const bx = chunkX * CHUNK_SIZE;
  const bz = chunkZ * CHUNK_SIZE;

  for (let y = 0; y < CHUNK_HEIGHT; y++) {
    for (let z = 0; z < CHUNK_SIZE; z++) {
      for (let x = 0; x < CHUNK_SIZE; x++) {
        const blockId = getBlock(blocks, x, y, z);
        if (blockId === BLOCK_IDS.air) continue;
        const entry = entries.get(blockId);
        if (!entry) continue;

        const isTrans = TRANSPARENT.has(blockId);
        const isWater = WATER_SET.has(blockId);

        const [ap, an, au, ai] = isTrans ? [tp, tn, tu, ti] : [sp, sn, su, si];
        let av = isTrans ? tv : sv;

        for (const face of FACES) {
          const [dx, dy, dz] = face.dir;
          const nb = getBlock(blocks, x + dx, y + dy, z + dz);

          if (nb !== 0) {
            if (!TRANSPARENT.has(nb)) continue;
            if (isWater && WATER_SET.has(nb)) continue;
          }

          const uvRect = entry[face.uv];
          const u0 = uvRect.x, v0 = uvRect.y;
          const u1 = u0 + uvRect.z, v1 = v0 + uvRect.w;
          const fuvs = [[u0,v0],[u0,v1],[u1,v1],[u1,v0]];

          for (let ci = 0; ci < 4; ci++) {
            const [cx2, cy2, cz2] = face.corners[ci];
            ap.push(bx + x + cx2, y + cy2, bz + z + cz2);
            an.push(dx, dy, dz);
            au.push(fuvs[ci][0], fuvs[ci][1]);
          }

          ai.push(av, av+1, av+2, av, av+2, av+3);
          av += 4;
        }

        if (isTrans) tv = av; else sv = av;
      }
    }
  }

  return {
    solidGeometry:       makeMesh(sp, sn, su, si),
    transparentGeometry: makeMesh(tp, tn, tu, ti),
  };
}
