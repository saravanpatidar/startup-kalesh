import { Scene } from './game/Scene';
import { useGame } from './store/gameStore';
import { Stamp } from './ui/Stamp';
import { useCaption } from './audio/voice';
import { useGameLoop } from './hooks/useGameLoop';
import { Hud } from './ui/hud/Hud';
import { Joystick } from './ui/hud/Joystick';
import { Popups } from './ui/popups/Popups';
import { PauseMenu, ResultsScreen, StartScreen } from './ui/screens/Screens';

export function App() {
  useGameLoop();
  const screen = useGame((s) => s.screen);
  const paused = useGame((s) => s.paused);
  const ending = useGame((s) => s.outcome);
  const busy = useGame((s) => !!s.active || s.event?.phase === 'popup');
  const caption = useCaption((s) => s.text);
  return (
    <div className="app">
      <Scene />
      {screen === 'start' && <StartScreen />}
      {screen === 'playing' && !ending && (
        <>
          <Hud />
          {!busy && !paused && <Joystick />}
          <Popups />
          {paused && <PauseMenu />}
        </>
      )}
      {screen === 'playing' && ending && (
        <div className="banner">{ending === 'victory' ? '🎉 SHIFT OVER!' : ending === 'burnout' ? '🤯 BURNOUT!' : '😴 Zzz…'}</div>
      )}
      {screen === 'results' && <ResultsScreen />}
      <Stamp />
      {caption && <div className="caption" data-testid="caption">{caption}</div>}
    </div>
  );
}
