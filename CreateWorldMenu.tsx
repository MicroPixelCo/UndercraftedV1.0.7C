import React from 'react';

interface Props {
  onResume:       () => void;
  onOpenSettings: () => void;
  onQuit:         () => void;
}

export const PauseMenu: React.FC<Props> = ({ onResume, onOpenSettings, onQuit }) => (
  <div className="absolute inset-0 flex items-center justify-center"
    style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(3px)' }}>
    <div className="flex flex-col items-center gap-3 p-8 rounded-lg"
      style={{ background: 'rgba(20,20,20,0.92)', border: '1px solid rgba(255,255,255,0.1)', minWidth: 260 }}>
      <h2 className="text-white text-2xl font-bold mb-2" style={{ fontFamily: 'monospace' }}>
        Game Paused
      </h2>
      <PBtn onClick={onResume}   color="green">▶ Resume</PBtn>
      <PBtn onClick={onOpenSettings} color="blue">⚙ Settings</PBtn>
      <PBtn onClick={onQuit}     color="red" >✕ Quit to Menu</PBtn>
    </div>
  </div>
);

const COLORS: Record<string, string> = {
  green: '#16a34a', blue: '#2563eb', red: '#dc2626',
};

function PBtn({ children, onClick, color }: { children: React.ReactNode; onClick: () => void; color: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', padding: '10px 0', fontFamily: 'monospace', fontWeight: 700,
        fontSize: 15, color: '#fff', background: COLORS[color] ?? '#333',
        border: 'none', borderRadius: 4, cursor: 'pointer',
        boxShadow: `0 3px 0 rgba(0,0,0,0.4)`,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.filter = 'brightness(1.2)')}
      onMouseLeave={(e) => (e.currentTarget.style.filter = 'brightness(1)')}
    >
      {children}
    </button>
  );
}
