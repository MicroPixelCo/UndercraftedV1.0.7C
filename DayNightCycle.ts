import React from 'react';
import { useGameStore } from '../../store/gameStore';

interface Props { onClose: () => void; inGame?: boolean; }

export const SettingsMenu: React.FC<Props> = ({ onClose, inGame }) => {
  const { settings, updateSettings } = useGameStore();

  return (
    <div className="absolute inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}>
      <div className="w-full max-w-md rounded-lg p-6 flex flex-col gap-4"
        style={{ background: 'rgba(15,15,15,0.97)', border: '1px solid rgba(255,255,255,0.12)', fontFamily: 'monospace' }}>
        <div className="flex items-center justify-between">
          <h2 className="text-white text-xl font-bold">⚙ Options</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>

        <Row label={`Render Distance: ${settings.renderDistance}`}>
          <input type="range" min={2} max={12} value={settings.renderDistance}
            onChange={(e) => updateSettings({ renderDistance: +e.target.value })}
            className="w-full accent-green-500" />
        </Row>

        <Row label={`FOV: ${settings.fov}°`}>
          <input type="range" min={60} max={110} value={settings.fov}
            onChange={(e) => updateSettings({ fov: +e.target.value })}
            className="w-full accent-green-500" />
        </Row>

        <Row label={`Sensitivity: ${settings.sensitivity.toFixed(1)}`}>
          <input type="range" min={0.1} max={3} step={0.1} value={settings.sensitivity}
            onChange={(e) => updateSettings({ sensitivity: +e.target.value })}
            className="w-full accent-green-500" />
        </Row>

        <div className="grid grid-cols-2 gap-3">
          {([
            ['invertMouse', 'Invert Mouse'],
            ['viewBobbing', 'View Bobbing'],
            ['autoJump',    'Auto Jump'],
            ['clouds',      'Clouds'],
            ['showFps',     'Show FPS'],
            ['showCoords',  'Show Coords'],
          ] as [keyof typeof settings, string][]).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-gray-300 text-sm cursor-pointer select-none">
              <input type="checkbox" checked={!!settings[k]}
                onChange={(e) => updateSettings({ [k]: e.target.checked })}
                className="accent-green-500 w-4 h-4" />
              {label}
            </label>
          ))}
        </div>

        <button onClick={onClose}
          className="mt-2 py-2 rounded font-bold text-white"
          style={{ background: inGame ? '#16a34a' : '#2563eb' }}>
          {inGame ? '▶ Back to Game' : '✕ Close'}
        </button>
      </div>
    </div>
  );
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-gray-300 text-sm">{label}</span>
      {children}
    </div>
  );
}
