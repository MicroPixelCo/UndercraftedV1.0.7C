// ─────────────────────────────────────────────────────────────────────────────
// SceneSetup.ts
// FIX #1 – Luz ambiente e direcional robusta para eliminar silhuetas pretas.
//           AmbientLight  intensity = 1.2  (era 0.6)
//           DirectionalLight intensity = 1.6  (era 0.9)
//           HemisphereLight  intensity = 0.8  (era 0.4)
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

export interface SceneComponents {
  scene:        THREE.Scene;
  renderer:     THREE.WebGLRenderer;
  ambientLight: THREE.AmbientLight;
  sunLight:     THREE.DirectionalLight;
  fog:          THREE.Fog;
}

export function createScene(
  canvas: HTMLCanvasElement,
  renderDistance: number
): SceneComponents {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);

  const fogNear = renderDistance * 16 * 0.6;
  const fogFar  = renderDistance * 16 * 0.95;
  const fog = new THREE.Fog(0x87ceeb, fogNear, fogFar);
  scene.fog = fog;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias:        false,
    powerPreference:  'high-performance',
    alpha:            false,
    stencil:          false,
    depth:            true,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = false;
  renderer.sortObjects       = true;

  // ── FIX #1: Luz ambiente forte ─────────────────────────────────────────────
  // intensity elevada para garantir que nenhuma face de bloco fique preta.
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
  scene.add(ambientLight);

  // ── FIX #1: Luz direcional (sol) poderosa ─────────────────────────────────
  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.6);
  sunLight.position.set(100, 200, 100);
  sunLight.castShadow = false;
  scene.add(sunLight);

  // ── FIX #1: Luz hemisférica (céu/chão) ────────────────────────────────────
  const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x6aad6a, 0.8);
  scene.add(hemiLight);

  // Segunda luz direcional de preenchimento (fill light) do lado oposto ao sol
  const fillLight = new THREE.DirectionalLight(0xc8e0ff, 0.5);
  fillLight.position.set(-80, 60, -80);
  scene.add(fillLight);

  return { scene, renderer, ambientLight, sunLight, fog };
}

export function updateFog(fog: THREE.Fog, renderDistance: number) {
  fog.near = renderDistance * 16 * 0.6;
  fog.far  = renderDistance * 16 * 0.95;
}

let sunAngle = Math.PI / 4;
export function animateSun(sunLight: THREE.DirectionalLight, dt: number) {
  sunAngle += dt * 0.02;
  sunLight.position.x = Math.cos(sunAngle) * 200;
  sunLight.position.y = Math.sin(sunAngle) * 200;
  const noon = Math.max(0, Math.sin(sunAngle));
  // Mínimo de 0.7 para nunca ficar escuro demais
  sunLight.intensity = 0.7 + noon * 0.9;
  const skyColor = new THREE.Color();
  skyColor.setHSL(0.6, 0.8, 0.1 + noon * 0.4);
  return skyColor;
}
