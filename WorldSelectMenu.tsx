import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const LobbyBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene    = new THREE.Scene();
    scene.background = new THREE.Color(0x1a3a1a);
    scene.fog        = new THREE.Fog(0x1a3a1a, 20, 60);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const camera = new THREE.PerspectiveCamera(60, canvas.clientWidth / canvas.clientHeight, 0.1, 200);
    camera.position.set(8, 68, 8);
    camera.lookAt(new THREE.Vector3(20, 65, 20));

    const ambLight = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambLight);
    const sun = new THREE.DirectionalLight(0xfff0cc, 1.2);
    sun.position.set(50, 80, 30);
    scene.add(sun);

    // Procedural voxel ground
    const mat = new THREE.MeshLambertMaterial({ color: 0x4a7c4a });
    const geo = new THREE.BoxGeometry(1, 1, 1);

    const RANGE = 20;
    for (let x = -RANGE; x < RANGE; x++) {
      for (let z = -RANGE; z < RANGE; z++) {
        const h = Math.floor(
          2 * Math.sin(x * 0.4) * Math.cos(z * 0.4) +
          Math.sin(x * 0.9 + z * 0.3) * 1.5
        );
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x + 8, 64 + h, z + 8);
        scene.add(mesh);
      }
    }

    // Tall trees
    const woodMat   = new THREE.MeshLambertMaterial({ color: 0x5c3d1e });
    const leavesMat = new THREE.MeshLambertMaterial({ color: 0x228b22 });
    const woodGeo   = new THREE.BoxGeometry(1, 4, 1);
    const leavesGeo = new THREE.BoxGeometry(3, 3, 3);
    const trees = [[0,0],[8,4],[-4,8],[6,-5],[-7,2],[3,12]];
    for (const [tx, tz] of trees) {
      const trunk  = new THREE.Mesh(woodGeo,   woodMat);
      const leaves = new THREE.Mesh(leavesGeo, leavesMat);
      trunk.position.set(tx + 8, 66.5, tz + 8);
      leaves.position.set(tx + 8, 70,  tz + 8);
      scene.add(trunk);
      scene.add(leaves);
    }

    let frame = 0;
    let af: number;
    const animate = () => {
      af = requestAnimationFrame(animate);
      frame++;
      const t = frame * 0.005;
      camera.position.x = 8 + Math.cos(t) * 15;
      camera.position.z = 8 + Math.sin(t) * 15;
      camera.lookAt(8, 66, 8);
      renderer.render(scene, camera);
    };

    const onResize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    animate();
    return () => {
      cancelAnimationFrame(af);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
};
