import React, { useState } from 'react';
import { WorldData } from '../../types';

interface Props {
  onClose:  () => void;
  onCreate: (w: WorldData) => void;
}

export const CreateWorldMenu: React.FC<Props> = ({ onClose, onCreate }) => {
  const [name,       setName]       = useState('New World');
  const [seed,       setSeed]       = useState(() => String(Math.floor(Math.random() * 999999)));
  const [gameMode,   setGameMode]   = useState<'survival'|'creative'>('survival');
  const [difficulty] = useState<'easy'|'normal'|'hard'>('normal');

  const handleCreate = () => {
    const world: WorldData = {
      id:         crypto.randomUUID(),
      name:       name.trim() || 'New World',
      seed:       isNaN(parseInt(seed)) ? Math.floor(Math.random() * 999999) : parseInt(seed),
      gameMode,
      difficulty,
      createdAt:  Date.now(),
      lastPlayed: Date.now(),
    };
    onCreate(world);
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', fontFamily: 'monospace' }}>
      <div className="w-full max-w-sm rounded-lg p-6 flex flex-col gap-4"
        style={{ background: 'rgba(15,15,15,0.97)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <div className="flex items-center justify-between">
          <h2 className="text-white text-xl font-bold">✨ New World</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>

        <label className="flex flex-col gap-1 text-gray-300 text-sm">
          World Name
          <input value={name} onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 rounded text-white text-sm"
            style={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.2)' }} />
        </label>

        <label className="flex flex-col gap-1 text-gray-300 text-sm">
          Seed (number or text)
          <input value={seed} onChange={(e) => setSeed(e.target.value)}
            className="px-3 py-2 rounded text-white text-sm"
            style={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.2)' }} />
        </label>

        <div className="flex flex-col gap-1 text-gray-300 text-sm">
          Game Mode
          <div className="flex gap-2">
            {(['survival','creative'] as const).map((m) => (
              <button key={m} onClick={() => setGameMode(m)}
                className="flex-1 py-1.5 rounded capitalize text-sm font-bold"
                style={{ background: gameMode === m ? '#16a34a' : '#1a1a1a',
                  border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 mt-2">
          <button onClick={onClose}
            className="flex-1 py-2 rounded font-bold text-gray-300"
            style={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.15)' }}>
            Cancel
          </button>
          <button onClick={handleCreate}
            className="flex-1 py-2 rounded font-bold text-white"
            style={{ background: '#16a34a' }}>
            Create World
          </button>
        </div>
      </div>
    </div>
  );
};
