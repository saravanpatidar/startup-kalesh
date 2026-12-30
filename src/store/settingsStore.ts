import { create } from 'zustand';
import { load, save } from '../utils/storage';
import type { DifficultyId } from '../game/systems/difficulty';
import type { CharacterId } from '../game/player/characters';

export interface Settings { difficulty: DifficultyId; character: CharacterId; muted: boolean; sfxVolume: number; musicVolume: number; shadows: boolean; shake: boolean }

const defaults: Settings = {
  difficulty: 'normal', character: 'junior',
  muted: false, sfxVolume: 0.8, musicVolume: 0.35, shake: true,
  shadows: typeof matchMedia === 'undefined' || !matchMedia('(pointer: coarse)').matches,
};

export const useSettings = create<Settings & { update: (s: Partial<Settings>) => void }>()((set, get) => ({
  ...load('kalesh.settings', defaults),
  update: (patch) => {
    set(patch);
    const { update: _, ...data } = get();
    save('kalesh.settings', data);
  },
}));
