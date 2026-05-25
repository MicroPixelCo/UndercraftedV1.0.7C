import * as THREE from 'three';

export class CloudSystem {
  private scene:   THREE.Scene;
  private clouds:  THREE.Mesh[] = [];
  private mat:     THREE.MeshLambertMaterial;
  private timer    = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.mat   = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    this.generateClouds();
  }

  private generateClouds() {
    for (let i = 0; i < 40; i++) {
      const w = 12 + Math.random() * 20;
      const d =  8 + Math.random() * 14;
      const geo = new THREE.BoxGeometry(w, 2, d);
      const mesh = new THREE.Mesh(geo, this.mat);
      mesh.position.set(
        (Math.random() - 0.5) * 400,
        90 + Math.random() * 20,
        (Math.random() - 0.5) * 400
      );
      this.scene.add(mesh);
      this.clouds.push(mesh);
    }
  }

  update(dt: number, px: number, pz: number) {
    this.timer += dt;
    for (const c of this.clouds) {
      c.position.x += dt * 2;
      // wrap around player
      if (c.position.x - px > 200)  c.position.x -= 400;
      if (c.position.x - px < -200) c.position.x += 400;
      if (c.position.z - pz > 200)  c.position.z -= 400;
      if (c.position.z - pz < -200) c.position.z += 400;
    }
  }

  dispose() {
    for (const c of this.clouds) {
      this.scene.remove(c);
      c.geometry.dispose();
    }
    this.mat.dispose();
  }
}
