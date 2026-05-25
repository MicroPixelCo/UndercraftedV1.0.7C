import React, { useState, useEffect } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { WorldData } from '../../types';
import { LobbyBackground } from './LobbyBackground';
import { SettingsMenu } from '../ui/SettingsMenu';
import { WorldSelectMenu } from '../ui/WorldSelectMenu';
import { CreateWorldMenu } from '../ui/CreateWorldMenu';

const THREE_VERSION = THREE.REVISION;

const SPLASH_TEXTS = [
  'Now in your browser!',
  'Powered by Three.js!',
  'Pixelated textures!',
  'No Java required!',
  'Open world generation!',
  'Procedurally generated!',
  'Infinite worlds!',
  'Biomes & caves!',
  'Diamond time!',
  'Don\'t dig straight down!',
  'Dig, build, explore!',
  '100% browser-based!',
  'Plains & Forest biomes!',
  'Trees spawn in forests!',
];

function LobbyButton({
  children, onClick, color = 'green', large = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  color?: 'green'|'blue'|'gray'|'dark';
  large?: boolean;
}) {
  const bg: Record<string, string> = {
    green: '#16a34a', blue: '#2563eb', gray: '#374151', dark: '#111827',
  };
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        padding: large ? '13px 0' : '9px 0',
        fontFamily: 'monospace',
        fontWeight: 700,
        fontSize: large ? 17 : 14,
        color: '#fff',
        background: bg[color],
        border: 'none',
        borderRadius: 4,
        cursor: 'pointer',
        letterSpacing: 0.5,
        boxShadow: '0 3px 0 rgba(0,0,0,0.4)',
        transition: 'filter 0.1s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.filter = 'brightness(1.2)')}
      onMouseLeave={(e) => (e.currentTarget.style.filter = 'brightness(1)')}
    >
      {children}
    </button>
  );
}

export const LobbyView: React.FC = () => {
  const { setView, setActiveWorld, addWorld, worlds } = useGameStore();
  const [showSettings,   setShowSettings]   = useState(false);
  const [showWorldSelect,setShowWorldSelect] = useState(false);
  const [showCreateWorld,setShowCreateWorld] = useState(false);
  const [splash]      = useState(() => SPLASH_TEXTS[Math.floor(Math.random() * SPLASH_TEXTS.length)]);
  const [titleScale,   setTitleScale]  = useState(1);
  const [bgLoaded,     setBgLoaded]    = useState(false);

  useEffect(() => {
    let t = 0;
    const timer = setInterval(() => {
      t += 0.03;
      setTitleScale(1 + Math.sin(t) * 0.012);
    }, 16);
    setTimeout(() => setBgLoaded(true), 200);
    return () => clearInterval(timer);
  }, []);

  const handlePlayWorld = (world: WorldData) => {
    setActiveWorld(world);
    setShowWorldSelect(false);
    setShowCreateWorld(false);
    setView('game');
  };

  const handleCreateWorld = (world: WorldData) => {
    addWorld(world);
    handlePlayWorld(world);
  };

  const handleSingleplayer = () => {
    if (worlds.length > 0) {
      const recent = [...worlds].sort((a, b) => b.lastPlayed - a.lastPlayed)[0];
      handlePlayWorld(recent);
    } else {
      setShowCreateWorld(true);
    }
  };

  return (
    <div className="w-full h-full relative overflow-hidden select-none" style={{ fontFamily: 'monospace' }}>
      {/* Fundo 3D animado */}
      <div className={`transition-opacity duration-1000 ${bgLoaded ? 'opacity-100' : 'opacity-0'}`}>
        <LobbyBackground />
      </div>

      {/* Gradiente de overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, transparent 35%, transparent 60%, rgba(0,0,0,0.7) 100%)'
      }} />

      {/* Layout principal */}
      <div className="absolute inset-0 flex flex-col items-center justify-between py-6 px-4">

        {/* ── Título ── */}
        <div className="flex flex-col items-center gap-2 pt-4">
          <div className="relative" style={{ transform: `scale(${titleScale})`, transition: 'transform 0.1s ease' }}>
            <h1
              className="text-7xl md:text-9xl font-black tracking-tight leading-none"
              style={{
                color: '#fff',
                textShadow: '4px 4px 0 #111, 8px 8px 0 #333, 0 0 60px rgba(80,200,80,0.4)',
                WebkitTextStroke: '2px rgba(0,0,0,0.5)',
              }}
            >
              Under<span style={{ color: '#4ade80' }}>craft</span>
            </h1>
            <span
              className="absolute -right-2 top-2 text-yellow-300 font-bold text-sm md:text-base"
              style={{
                transform: 'rotate(15deg)',
                textShadow: '1px 1px 0 #000',
                background: 'rgba(0,0,0,0.3)',
                padding: '2px 6px',
                borderRadius: 2,
              }}
            >
              {splash}
            </span>
          </div>
          <p className="text-gray-300 text-sm tracking-widest uppercase opacity-75">
            Voxel Engine · Three.js r{THREE_VERSION} · TypeScript
          </p>
        </div>

        {/* ── Botões ── */}
        <div className="flex flex-col items-center gap-2.5 w-full max-w-xs">
          <LobbyButton color="green" onClick={handleSingleplayer} large>
            ▶ {worlds.length > 0 ? 'Continue' : 'Play'}
          </LobbyButton>
          <LobbyButton color="blue" onClick={() => setShowWorldSelect(true)}>
            🌍 Select World
          </LobbyButton>
          <LobbyButton color="blue" onClick={() => setShowCreateWorld(true)}>
            ✨ New World
          </LobbyButton>
          <div className="w-full border-t border-white/10 pt-2 mt-1" />
          <LobbyButton color="gray" onClick={() => setShowSettings(true)}>
            ⚙ Options
          </LobbyButton>
        </div>

        {/* ── Rodapé ── */}
        <div className="w-full flex items-end justify-between text-xs text-gray-400 px-2">
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <span className="text-green-500">●</span>
              <span>Undercraft v1.0.7B (Three.js r{THREE_VERSION})</span>
            </div>
            <div className="text-gray-600">© 2025 MicroPixelCo</div>
          </div>
          <div className="text-right space-y-1">
            <div className="text-yellow-500">🌲 New: Forests, Plains biomes + trees!</div>
            <div className="text-gray-600">{worlds.length} world{worlds.length !== 1 ? 's' : ''} saved</div>
          </div>
        </div>
      </div>

      {/* Modais */}
      {showSettings    && <SettingsMenu onClose={() => setShowSettings(false)} />}
      {showWorldSelect && <WorldSelectMenu onClose={() => setShowWorldSelect(false)} onPlay={handlePlayWorld} />}
      {showCreateWorld && <CreateWorldMenu onClose={() => setShowCreateWorld(false)} onCreate={handleCreateWorld} />}
    </div>
  );
};
