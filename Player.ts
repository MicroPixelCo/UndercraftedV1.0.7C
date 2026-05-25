import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { WorldData } from '../../types';

interface Props {
  onClose: () => void;
  onPlay:  (w: WorldData) => void;
}

export const WorldSelectMenu: React.FC<Props> = ({ onClose, onPlay }) => {
  const { worlds, deleteWorld } = useGameStore();
  const sorted = [...worlds].sort((a, b) => b.lastPlayed - a.lastPlayed);

  return (
    <div className="absolute inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', fontFamily: 'monospace' }}>
      <div className="w-full max-w-md rounded-lg flex flex-col"
        style={{ background: 'rgba(15,15,15,0.97)', border: '1px solid rgba(255,255,255,0.12)', maxHeight: '80vh' }}>
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="text-white text-xl font-bold">🌍 Select World</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 p-3 flex flex-col gap-2">
          {sorted.length === 0 && (
            <p className="text-gray-500 text-center py-8">No worlds yet. Create one!</p>
          )}
          {sorted.map((w) => (
            <div key={w.id}
              className="flex items-center gap-3 p-3 rounded cursor-pointer hover:bg-white/5 transition-colors"
              style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="w-10 h-10 rounded flex items-center justify-center text-xl"
                style={{ background: '#1a3a1a' }}>🌱</div>
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold text-sm truncate">{w.name}</div>
                <div className="text-gray-500 text-xs">
                  Seed: {w.seed} · {w.gameMode} · {new Date(w.lastPlayed).toLocaleDateString()}
                </div>
              </div>
              <button onClick={() => onPlay(w)}
                className="px-3 py-1 rounded text-white text-sm font-bold"
                style={{ background: '#16a34a' }}>Play</button>
              <button onClick={() => deleteWorld(w.id)}
                className="px-2 py-1 rounded text-gray-400 hover:text-red-400 text-sm">✕</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
