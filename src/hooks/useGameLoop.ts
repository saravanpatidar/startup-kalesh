import { useEffect } from 'react';
import { useGame } from '../store/gameStore';
import { clearInput, isMoveKey, pressKey, releaseKey } from '../game/player/input';
import { startMusic, stopMusic, unlockAudio } from '../audio/sound';
import { listen, stopVoice } from '../audio/voice';
import { loadRecordings } from '../audio/recordings';
import { CONFIG } from '../game/systems/config';

/** Drives the simulation clock and the global keyboard / focus handling. */
export function useGameLoop() {
  const screen = useGame((s) => s.screen);
  const paused = useGame((s) => s.paused);

  useEffect(() => { void loadRecordings(); return listen(); }, []);
  // hush on pause and on the way back to the menu
  useEffect(() => { if (paused || screen === 'start') stopVoice(); }, [paused, screen]);

  useEffect(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      // clamp so a background tab never fast-forwards the shift
      useGame.getState().tick(Math.min(0.1, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(loop);
    });

    const down = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (s.screen !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape') { s.setPaused(!s.paused); clearInput(); return; }
      if (s.paused) return;
      if (s.briefing) {
        if (!e.repeat && ['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); s.begin(); }
        return;
      }
      if (isMoveKey(e.code)) {
        pressKey(e.code);
        // keep arrows usable for sliders and scrolling inside popups
        if (!s.active && s.event?.phase !== 'popup') e.preventDefault();
      }
      if (e.repeat) return;
      if (e.code === 'KeyE') s.interact();
      if (e.code === 'KeyQ') s.useStack();
      if (e.code === 'KeyF') s.useAbility();
    };
    const up = (e: KeyboardEvent) => releaseKey(e.code);
    const blur = () => { clearInput(); useGame.getState().setPaused(true); };
    const hidden = () => document.hidden && blur();
    const gesture = () => unlockAudio();

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pointerdown', gesture);
    window.addEventListener('keydown', gesture);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pointerdown', gesture);
      window.removeEventListener('keydown', gesture);
    };
  }, []);

  useEffect(() => {
    if (screen !== 'playing' || paused) return;
    startMusic(() => useGame.getState().elapsed / CONFIG.shiftSeconds);
    return stopMusic;
  }, [screen, paused]);
}
