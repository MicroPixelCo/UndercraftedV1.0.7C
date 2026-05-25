import React from 'react';
import { useGameStore } from './store/gameStore';
import { LobbyView } from './components/lobby/LobbyView';
import { GameView } from './components/game/GameView';

const App: React.FC = () => {
  const { view } = useGameStore();
  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: '#000' }}>
      {view === 'lobby' && <LobbyView />}
      {view === 'game'  && <GameView />}
    </div>
  );
};

export default App;
