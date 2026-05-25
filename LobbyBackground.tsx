import React from 'react';
import { useGameStore } from '../../store/gameStore';

interface Props {
  fps:          number;
  position:     { x: number; y: number; z: number };
  chunksLoaded: number;
  flying?:      boolean;
  biome?:       string;
}

export const GameHUD: React.FC<Props> = ({ fps, position, chunksLoaded, flying, biome }) => {
  const { settings } = useGameStore();

  return (
    <>
      {/* Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div style={{ position: 'relative', width: 20, height: 20 }}>
          <div style={{
            position: 'absolute', left: 9, top: 0, width: 2, height: 20,
            background: 'rgba(255,255,255,0.9)', boxShadow: '0 0 2px rgba(0,0,0,0.8)'
          }} />
          <div style={{
            position: 'absolute', top: 9, left: 0, width: 20, height: 2,
            background: 'rgba(255,255,255,0.9)', boxShadow: '0 0 2px rgba(0,0,0,0.8)'
          }} />
        </div>
      </div>

      {/* Debug info – top left */}
      <div
        className="absolute top-2 left-2 font-mono text-xs leading-5 pointer-events-none"
        style={{ color: '#fff', textShadow: '1px 1px 0 #000' }}
      >
        {settings.showFps && (
          <div>
            <span style={{ color: fps < 30 ? '#f87171' : fps < 50 ? '#fbbf24' : '#4ade80' }}>
              {fps} FPS
            </span>
          </div>
        )}
        {settings.showCoords && (
          <>
            <div>X {position.x.toFixed(1)}</div>
            <div>Y {position.y.toFixed(1)}</div>
            <div>Z {position.z.toFixed(1)}</div>
          </>
        )}
        <div style={{ color: '#94a3b8' }}>Chunks: {chunksLoaded}</div>
        {biome && <div style={{ color: '#86efac' }}>Biome: {biome}</div>}
        {flying && <div style={{ color: '#fbbf24' }}>✈ Flying</div>}
      </div>

      {/* Hotbar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1 pointer-events-none">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 44, height: 44, border: i === 0 ? '2px solid #fff' : '2px solid rgba(0,0,0,0.5)',
              background: 'rgba(0,0,0,0.45)', borderRadius: 4,
              boxShadow: i === 0 ? '0 0 6px rgba(255,255,255,0.4)' : 'none',
            }}
          />
        ))}
      </div>

      {/* Controls hint */}
      <div
        className="absolute bottom-2 right-2 text-right font-mono pointer-events-none"
        style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, textShadow: '1px 1px 0 #000' }}
      >
        <div>WASD – Move · Space – Jump</div>
        <div>Double-Space – Toggle Fly · Esc – Menu</div>
      </div>
    </>
  );
};
