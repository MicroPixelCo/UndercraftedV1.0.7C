// ─────────────────────────────────────────────────────────────────────────────
// GameView.tsx
// FIX #1: createScene() já inclui AmbientLight (1.2), DirectionalLight (1.6)
//         e HemisphereLight (0.8) → nenhuma face de bloco fica preta.
// FIX #2: ChunkManager usa TextureAtlas 100% procedural (CanvasTexture 16×16).
// FIX #3: WorldGenerator gera biomas Planície/Floresta com árvores automáticas.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useRef, useState, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { createScene, updateFog } from '../../engine/SceneSetup';
import { WorldGenerator } from '../../engine/WorldGenerator';
import { ChunkManager } from '../../engine/ChunkManager';
import { CloudSystem } from '../../engine/Clouds';
import { Player } from '../../engine/Player';
import { GameHUD } from './GameHUD';
import { PauseMenu } from './PauseMenu';
import { SettingsMenu } from '../ui/SettingsMenu';

export const GameView: React.FC = () => {
  const canvasRef      = useRef<HTMLCanvasElement>(null);
  const rendererRef    = useRef<THREE.WebGLRenderer | null>(null);
  const playerRef      = useRef<Player | null>(null);
  const chunkManagerRef= useRef<ChunkManager | null>(null);
  const cloudsRef      = useRef<CloudSystem | null>(null);
  const animFrameRef   = useRef(0);
  const clockRef       = useRef(new THREE.Clock());
  const isLockedRef    = useRef(false);
  const pausedRef      = useRef(false);

  const [fps,          setFps]          = useState(0);
  const [position,     setPosition]     = useState({ x:0, y:0, z:0 });
  const [chunksLoaded, setChunksLoaded] = useState(0);
  const [paused,       setPaused]       = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isLoading,    setIsLoading]    = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [currentBiome, setCurrentBiome] = useState('');
  const [flying,       setFlying]       = useState(false);

  const { settings, activeWorld, setView, updateWorld, addWorld } = useGameStore();
  void addWorld;

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  const handleOpenMenu = useCallback(() => {
    setPaused(true);
    document.exitPointerLock?.();
  }, []);

  const handleResume = useCallback(() => {
    setPaused(false);
    setTimeout(() => canvasRef.current?.requestPointerLock(), 100);
  }, []);

  const handleQuit = useCallback(() => {
    if (activeWorld && playerRef.current) {
      const pos = playerRef.current.getPosition();
      const rot = playerRef.current.getRotation();
      updateWorld(activeWorld.id, {
        lastPlayed: Date.now(),
        playerPos:  { x: pos.x, y: pos.y, z: pos.z },
        playerRot:  rot,
      });
    }
    cancelAnimationFrame(animFrameRef.current);
    cloudsRef.current?.dispose();
    chunkManagerRef.current?.dispose();
    rendererRef.current?.dispose();
    setView('lobby');
  }, [activeWorld, updateWorld, setView]);

  useEffect(() => {
    if (!canvasRef.current || !activeWorld) return;
    const canvas = canvasRef.current;

    // ── Cena com iluminação robusta (FIX #1) ─────────────────────────────────
    const { scene, renderer, fog } = createScene(canvas, settings.renderDistance);
    rendererRef.current = renderer;

    // ── Gerador com biomas e árvores (FIX #3) ─────────────────────────────────
    const generator    = new WorldGenerator(activeWorld.seed);

    // ── ChunkManager com texturas procedurais (FIX #2) ────────────────────────
    const chunkManager = new ChunkManager(scene, generator, settings.renderDistance);
    chunkManagerRef.current = chunkManager;

    if (settings.clouds) cloudsRef.current = new CloudSystem(scene);

    const player = new Player({
      fov:         settings.fov,
      sensitivity: settings.sensitivity,
      invertMouse: settings.invertMouse,
      viewBobbing: settings.viewBobbing,
      autoJump:    settings.autoJump,
    });

    if (activeWorld.playerPos) {
      player.camera.position.set(
        activeWorld.playerPos.x,
        Math.max(activeWorld.playerPos.y, 65),
        activeWorld.playerPos.z
      );
    } else {
      player.camera.position.set(8, 80, 8);
    }

    player.setChunkManager(chunkManager);
    playerRef.current = player;

    // ── Input ─────────────────────────────────────────────────────────────────
    const onMouseMove = (e: MouseEvent) => {
      if (!isLockedRef.current || pausedRef.current) return;
      player.onMouseMove(e.movementX, e.movementY);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { handleOpenMenu(); return; }
      if (!pausedRef.current) player.onKeyDown(e.key);
    };
    const onKeyUp        = (e: KeyboardEvent) => { if (!pausedRef.current) player.onKeyUp(e.key); };
    const onPointerLock  = () => {
      isLockedRef.current = document.pointerLockElement === canvas;
      if (!isLockedRef.current && !pausedRef.current) setPaused(true);
    };
    const onCanvasClick  = () => {
      if (!pausedRef.current && !isLockedRef.current) canvas.requestPointerLock();
    };
    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      player.camera.aspect = window.innerWidth / window.innerHeight;
      player.camera.updateProjectionMatrix();
    };

    canvas.addEventListener('click',           onCanvasClick);
    document.addEventListener('mousemove',     onMouseMove);
    document.addEventListener('keydown',       onKeyDown);
    document.addEventListener('keyup',         onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLock);
    window.addEventListener('resize',          onResize);

    // ── Loop de animação ──────────────────────────────────────────────────────
    let frameCount = 0, fpsTimer = 0, loadFrames = 0;
    const LOAD_FRAMES = 12;
    let infoTimer = 0;

    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      const dt = Math.min(clockRef.current.getDelta(), 0.05);

      if (loadFrames < LOAD_FRAMES) {
        loadFrames++;
        setLoadProgress(Math.floor((loadFrames / LOAD_FRAMES) * 100));
        if (loadFrames === LOAD_FRAMES) { setIsLoading(false); canvas.requestPointerLock(); }
      }

      const pos = player.getPosition();
      chunkManager.update(pos.x, pos.z);

      if (!pausedRef.current) {
        player.update(dt);
        cloudsRef.current?.update(dt, pos.x, pos.z);
      }

      updateFog(fog, settings.renderDistance);
      renderer.render(scene, player.camera);

      frameCount++;
      fpsTimer  += dt;
      infoTimer += dt;

      if (fpsTimer >= 0.5) {
        setFps(Math.round(frameCount / fpsTimer));
        frameCount = 0; fpsTimer = 0;
        setPosition({ x: pos.x, y: pos.y, z: pos.z });
        setChunksLoaded(chunkManager.getLoadedCount());
        setFlying(player.isFlying());
      }
      if (infoTimer >= 2) {
        infoTimer = 0;
        setCurrentBiome(generator.getBiome(Math.floor(pos.x), Math.floor(pos.z)));
      }
    };

    clockRef.current.start();
    animate();

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      canvas.removeEventListener('click',          onCanvasClick);
      document.removeEventListener('mousemove',    onMouseMove);
      document.removeEventListener('keydown',      onKeyDown);
      document.removeEventListener('keyup',        onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLock);
      window.removeEventListener('resize',         onResize);
      cloudsRef.current?.dispose();
      chunkManager.dispose();
      renderer.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorld?.id]);

  // Atualizar configurações em tempo real
  useEffect(() => {
    playerRef.current?.updateSettings({
      fov:         settings.fov,
      sensitivity: settings.sensitivity,
      invertMouse: settings.invertMouse,
      viewBobbing: settings.viewBobbing,
    });
    chunkManagerRef.current?.setRenderDistance(settings.renderDistance);
  }, [settings]);

  // Auto-save a cada 30 s
  useEffect(() => {
    if (!activeWorld) return;
    const id = setInterval(() => {
      if (playerRef.current && activeWorld) {
        const pos = playerRef.current.getPosition();
        const rot = playerRef.current.getRotation();
        updateWorld(activeWorld.id, {
          lastPlayed: Date.now(),
          playerPos:  { x: pos.x, y: pos.y, z: pos.z },
          playerRot:  rot,
        });
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [activeWorld, updateWorld]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000' }}>
      {/* Canvas Three.js */}
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />

      {/* Tela de carregamento */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center"
          style={{ background: '#0a0a0a', fontFamily: 'monospace' }}>
          <div className="text-5xl font-black mb-2"
            style={{ color: '#4ade80', textShadow: '2px 2px 0 #166534' }}>
            Undercraft
          </div>
          <div className="text-gray-400 mb-8">Loading {activeWorld?.name ?? 'World'}…</div>
          <div className="w-64 h-3 rounded-full overflow-hidden" style={{ background: '#1a1a1a' }}>
            <div className="h-full rounded-full transition-all duration-200"
              style={{ width: `${loadProgress}%`, background: '#16a34a' }} />
          </div>
          <div className="text-gray-500 text-sm mt-2">{loadProgress}%</div>
          <div className="text-yellow-500 text-sm mt-6">
            💡 Double-tap Space to toggle flying mode!
          </div>
        </div>
      )}

      {/* HUD */}
      {!isLoading && !paused && (
        <GameHUD
          fps={fps} position={position}
          chunksLoaded={chunksLoaded}
          flying={flying} biome={currentBiome}
        />
      )}

      {/* Menu de pausa */}
      {paused && !showSettings && (
        <PauseMenu
          onResume={handleResume}
          onOpenSettings={() => setShowSettings(true)}
          onQuit={handleQuit}
        />
      )}

      {/* Configurações in-game */}
      {showSettings && (
        <SettingsMenu onClose={() => setShowSettings(false)} inGame />
      )}
    </div>
  );
};
