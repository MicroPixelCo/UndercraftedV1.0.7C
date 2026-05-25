// ─────────────────────────────────────────────────────────────────────────────
// ChunkManager.ts
// FIX #2 – Usa materiais MeshLambertMaterial com o atlas de texturas procedurais
//           gerado inteiramente por código (CanvasTexture 16×16, sem arquivos externos).
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { CHUNK_SIZE } from './constants';
import { WorldGenerator } from './WorldGenerator';
import { meshChunk } from './ChunkMesher';
import { getTextureAtlas } from './TextureAtlas';

interface LoadedChunk {
  solidMesh:       THREE.Mesh | null;
  transparentMesh: THREE.Mesh | null;
  data:            Uint8Array;
  key:             string;
}

export class ChunkManager {
  private scene:               THREE.Scene;
  private generator:           WorldGenerator;
  private chunks              = new Map<string, LoadedChunk>();
  private solidMaterial:       THREE.MeshLambertMaterial;
  private transparentMaterial: THREE.MeshLambertMaterial;
  private pendingChunks:       Array<{ cx: number; cz: number; dist: number }> = [];
  private processingQueue      = false;
  private renderDistance:      number;

  constructor(scene: THREE.Scene, generator: WorldGenerator, renderDistance = 6) {
    this.scene         = scene;
    this.generator     = generator;
    this.renderDistance = renderDistance;

    // ── FIX #2: Atlas 100% procedural (CanvasTexture, pixel-art 16×16) ───────
    const { texture } = getTextureAtlas();

    this.solidMaterial = new THREE.MeshLambertMaterial({
      map:  texture,
      side: THREE.FrontSide,
    });

    this.transparentMaterial = new THREE.MeshLambertMaterial({
      map:        texture,
      transparent: true,
      opacity:    0.85,
      side:       THREE.DoubleSide,
      depthWrite: false,
    });
  }

  setRenderDistance(rd: number) { this.renderDistance = rd; }

  private chunkKey(cx: number, cz: number) { return `${cx},${cz}`; }

  update(playerX: number, playerZ: number) {
    const cx = Math.floor(playerX / CHUNK_SIZE);
    const cz = Math.floor(playerZ / CHUNK_SIZE);
    const rd = this.renderDistance;

    const toLoad: Array<{ cx: number; cz: number; dist: number }> = [];

    for (let dx = -rd; dx <= rd; dx++) {
      for (let dz = -rd; dz <= rd; dz++) {
        if (dx * dx + dz * dz > rd * rd) continue;
        const key = this.chunkKey(cx + dx, cz + dz);
        if (!this.chunks.has(key)) {
          toLoad.push({ cx: cx + dx, cz: cz + dz, dist: dx * dx + dz * dz });
        }
      }
    }

    toLoad.sort((a, b) => a.dist - b.dist);
    this.pendingChunks.push(...toLoad.slice(0, 4));

    if (!this.processingQueue) this.processQueue();

    // Descarregar chunks distantes
    for (const [key, chunk] of this.chunks) {
      const [kcx, kcz] = key.split(',').map(Number);
      const dist = Math.abs(kcx - cx) + Math.abs(kcz - cz);
      if (dist > rd + 2) this.unloadChunk(key, chunk);
    }
  }

  private processQueue() {
    if (this.pendingChunks.length === 0) {
      this.processingQueue = false;
      return;
    }
    this.processingQueue = true;

    const { cx, cz } = this.pendingChunks.shift()!;
    const key = this.chunkKey(cx, cz);
    if (this.chunks.has(key)) {
      setTimeout(() => this.processQueue(), 0);
      return;
    }

    const data = this.generator.generateChunk(cx, cz);
    const { solidGeometry, transparentGeometry } = meshChunk(data, cx, cz);

    let solidMesh:       THREE.Mesh | null = null;
    let transparentMesh: THREE.Mesh | null = null;

    if (solidGeometry) {
      solidMesh = new THREE.Mesh(solidGeometry, this.solidMaterial);
      solidMesh.castShadow    = false;
      solidMesh.receiveShadow = false;
      solidMesh.frustumCulled = true;
      this.scene.add(solidMesh);
    }

    if (transparentGeometry) {
      transparentMesh = new THREE.Mesh(transparentGeometry, this.transparentMaterial);
      transparentMesh.frustumCulled = true;
      this.scene.add(transparentMesh);
    }

    this.chunks.set(key, { solidMesh, transparentMesh, data, key });
    setTimeout(() => this.processQueue(), 0);
  }

  private unloadChunk(key: string, chunk: LoadedChunk) {
    if (chunk.solidMesh) {
      this.scene.remove(chunk.solidMesh);
      chunk.solidMesh.geometry.dispose();
    }
    if (chunk.transparentMesh) {
      this.scene.remove(chunk.transparentMesh);
      chunk.transparentMesh.geometry.dispose();
    }
    this.chunks.delete(key);
  }

  getBlockAt(wx: number, wy: number, wz: number): number {
    const cx  = Math.floor(wx / CHUNK_SIZE);
    const cz  = Math.floor(wz / CHUNK_SIZE);
    const key = this.chunkKey(cx, cz);
    const chunk = this.chunks.get(key);
    if (!chunk) return 0;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = wy;
    if (ly < 0 || ly >= 128) return 0;
    return chunk.data[lx + lz * CHUNK_SIZE + ly * CHUNK_SIZE * CHUNK_SIZE];
  }

  getLoadedCount() { return this.chunks.size; }

  dispose() {
    for (const [key, chunk] of this.chunks) this.unloadChunk(key, chunk);
    this.solidMaterial.dispose();
    this.transparentMaterial.dispose();
  }
}
