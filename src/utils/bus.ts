/** Tiny event bus so game systems can request sounds without knowing about audio. */
export type Sfx =
  | 'click' | 'type' | 'notify' | 'ring' | 'alarm' | 'coffee' | 'victory' | 'gameover'
  | 'success' | 'fail' | 'collect' | 'stress' | 'energy' | 'glitch';

type Listener = (s: Sfx) => void;
const listeners = new Set<Listener>();
export const sfx = (s: Sfx) => listeners.forEach((l) => l(s));
export const onSfx = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Spoken lines work the same way: systems name a line, the audio layer says it. */
const speakers = new Set<(key: string) => void>();
export const voice = (key: string) => speakers.forEach((l) => l(key));
export const onVoice = (l: (key: string) => void) => { speakers.add(l); return () => { speakers.delete(l); }; };
