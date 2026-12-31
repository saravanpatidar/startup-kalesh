import { create } from 'zustand';
import { load, save } from '../utils/storage';
import type { DifficultyId } from '../game/systems/difficulty';
import type { CharacterId } from '../game/player/characters';

export interface Settings { difficulty: DifficultyId; character: CharacterId; briefings: boolean; version: number; voices: boolean; muted: boolean; sfxVolume: number; musicVolume: number; shadows: boolean; shake: boolean }

const defaults: Settings = {
  difficulty: 'easy', version: 2, voices: true, character: 'junior', briefings: true,
  muted: false, sfxVolume: 0.8, musicVolume: 0.35, shake: true,
  shadows: typeof matchMedia === 'undefined' || !matchMedia('(pointer: coarse)').matches,
};

/** Settings saved before Chill mode existed start on it once; the choice is kept after that. */
function migrate(s: Settings): Settings {
  return s.version >= 2 ? s : { ...s, difficulty: 'easy', version: 2 };
}

export const useSettings = create<Settings & { update: (s: Partial<Settings>) => void }>()((set, get) => ({
  ...migrate(load('kalesh.settings', { ...defaults, version: 0 })),
  update: (patch) => {
    set(patch);
    const { update: _, ...data } = get();
    save('kalesh.settings', data);
  },
}));
