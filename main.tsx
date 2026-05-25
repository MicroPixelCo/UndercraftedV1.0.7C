import * as THREE from 'three';
import { ChunkManager } from './ChunkManager';

export interface PlayerSettings {
  fov:         number;
  sensitivity: number;
  invertMouse: boolean;
  viewBobbing: boolean;
  autoJump:    boolean;
}

const GRAVITY     = -28;
const JUMP_FORCE  =   9;
const WALK_SPEED  =   5.5;
const FLY_SPEED   =  14;
const PLAYER_H    =   1.8;
const EYE_OFFSET  =   1.6;

export class Player {
  camera:     THREE.PerspectiveCamera;
  private settings:      PlayerSettings;
  private chunkManager:  ChunkManager | null = null;

  private vel       = new THREE.Vector3();
  private onGround  = false;
  private flying    = false;

  private yaw   = 0;
  private pitch = 0;

  private keys: Record<string, boolean> = {};

  // view bobbing
  private bobTimer  = 0;
  private bobAmount = 0;

  // double-tap space for fly
  private lastSpaceTime = 0;

  constructor(settings: PlayerSettings) {
    this.settings = settings;
    this.camera   = new THREE.PerspectiveCamera(
      settings.fov, window.innerWidth / window.innerHeight, 0.05, 1000
    );
  }

  setChunkManager(cm: ChunkManager) { this.chunkManager = cm; }

  updateSettings(s: Partial<PlayerSettings>) {
    Object.assign(this.settings, s);
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
  }

  onMouseMove(dx: number, dy: number) {
    const sens = this.settings.sensitivity * 0.0015;
    this.yaw   -= dx * sens;
    this.pitch -= (this.settings.invertMouse ? -dy : dy) * sens;
    this.pitch  = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
  }

  onKeyDown(key: string) {
    this.keys[key.toLowerCase()] = true;
    if (key === ' ') {
      const now = Date.now();
      if (now - this.lastSpaceTime < 300) { this.flying = !this.flying; this.vel.y = 0; }
      this.lastSpaceTime = now;
    }
  }

  onKeyUp(key: string) { this.keys[key.toLowerCase()] = false; }

  update(dt: number) {
    // direction from yaw
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const rgt = new THREE.Vector3( Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3();
    if (this.keys['w'] || this.keys['arrowup'])    moveDir.add(fwd);
    if (this.keys['s'] || this.keys['arrowdown'])  moveDir.sub(fwd);
    if (this.keys['a'] || this.keys['arrowleft'])  moveDir.sub(rgt);
    if (this.keys['d'] || this.keys['arrowright']) moveDir.add(rgt);
    if (moveDir.lengthSq() > 0) moveDir.normalize();

    const speed = this.flying ? FLY_SPEED : WALK_SPEED;

    if (this.flying) {
      this.vel.x = moveDir.x * speed;
      this.vel.z = moveDir.z * speed;
      if (this.keys[' '])       this.vel.y =  speed;
      else if (this.keys['shift']) this.vel.y = -speed;
      else                         this.vel.y *= 0.85;
    } else {
      this.vel.x = moveDir.x * speed;
      this.vel.z = moveDir.z * speed;
      this.vel.y += GRAVITY * dt;

      if ((this.keys[' ']) && this.onGround) {
        this.vel.y = JUMP_FORCE;
        this.onGround = false;
      }
    }

    // Move + collide
    const pos = this.camera.position;
    pos.x += this.vel.x * dt;
    this.resolveAxisX(pos);
    pos.z += this.vel.z * dt;
    this.resolveAxisZ(pos);
    pos.y += this.vel.y * dt;
    this.resolveAxisY(pos);

    // View bobbing
    if (this.settings.viewBobbing) {
      const moving = moveDir.lengthSq() > 0 && this.onGround;
      if (moving) this.bobTimer += dt * 8;
      this.bobAmount = moving ? Math.sin(this.bobTimer) * 0.035 : this.bobAmount * 0.9;
      this.camera.position.y += this.bobAmount;
    }

    // Camera rotation
    const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), this.yaw);
    const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), this.pitch);
    this.camera.quaternion.copy(q1).multiply(q2);
  }

  private resolveAxisX(pos: THREE.Vector3) {
    if (!this.chunkManager) return;
    const feet = Math.floor(pos.y - PLAYER_H + 0.01);
    const head = Math.floor(pos.y - 0.01);
    if (this.vel.x > 0) {
      const bx = Math.floor(pos.x + 0.35);
      for (let y = feet; y <= head; y++) {
        if (this.chunkManager.getBlockAt(bx, y, Math.floor(pos.z))) {
          pos.x = bx - 0.35; this.vel.x = 0; break;
        }
      }
    } else if (this.vel.x < 0) {
      const bx = Math.floor(pos.x - 0.35);
      for (let y = feet; y <= head; y++) {
        if (this.chunkManager.getBlockAt(bx, y, Math.floor(pos.z))) {
          pos.x = bx + 1 + 0.35; this.vel.x = 0; break;
        }
      }
    }
  }

  private resolveAxisZ(pos: THREE.Vector3) {
    if (!this.chunkManager) return;
    const feet = Math.floor(pos.y - PLAYER_H + 0.01);
    const head = Math.floor(pos.y - 0.01);
    if (this.vel.z > 0) {
      const bz = Math.floor(pos.z + 0.35);
      for (let y = feet; y <= head; y++) {
        if (this.chunkManager.getBlockAt(Math.floor(pos.x), y, bz)) {
          pos.z = bz - 0.35; this.vel.z = 0; break;
        }
      }
    } else if (this.vel.z < 0) {
      const bz = Math.floor(pos.z - 0.35);
      for (let y = feet; y <= head; y++) {
        if (this.chunkManager.getBlockAt(Math.floor(pos.x), y, bz)) {
          pos.z = bz + 1 + 0.35; this.vel.z = 0; break;
        }
      }
    }
  }

  private resolveAxisY(pos: THREE.Vector3) {
    if (!this.chunkManager) return;
    if (this.vel.y < 0) {
      const by = Math.floor(pos.y - PLAYER_H);
      if (this.chunkManager.getBlockAt(Math.floor(pos.x), by, Math.floor(pos.z))) {
        pos.y     = by + 1 + PLAYER_H;
        this.vel.y = 0;
        this.onGround = true;
      } else {
        this.onGround = false;
      }
    } else if (this.vel.y > 0) {
      const by = Math.floor(pos.y + 0.1);
      if (this.chunkManager.getBlockAt(Math.floor(pos.x), by, Math.floor(pos.z))) {
        pos.y     = by - 0.1;
        this.vel.y = 0;
      }
    }
    pos.y = Math.max(pos.y, EYE_OFFSET + 1);
  }

  getPosition() { return this.camera.position; }
  getRotation() { return { yaw: this.yaw, pitch: this.pitch }; }
  isFlying()    { return this.flying; }
}
