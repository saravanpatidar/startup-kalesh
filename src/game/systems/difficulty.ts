export type DifficultyId = 'easy' | 'normal' | 'nightmare';
/** Mini-game complexity tier. */
export type Level = 0 | 1 | 2;

export interface Difficulty {
  id: DifficultyId;
  name: string;
  icon: string;
  blurb: string;
  level: Level;
  taskTime: number;
  eventTime: number;
  stressRate: number;
  taskRelief: number;
  energyDrain: number;
  coffeeCooldown: number;
  firstEventAt: number;
  eventCooldown: [number, number];
  eventArriveStress: number;
  eventFailStress: number;
  /** Stress for letting a queued task run out. */
  expireStress: number;
  taskSpawnEvery: [number, number];
  taskPatience: [number, number];
  maxQueue: number;
  powerupEvery: number;
  scoreMultiplier: number;
}

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  easy: {
    id: 'easy', name: 'Easy', icon: '🐣', blurb: 'Gentle deadlines. Score ×0.7.',
    level: 0, taskTime: 1.2, eventTime: 1.25, stressRate: 1.3, taskRelief: 4, energyDrain: 1.1, coffeeCooldown: 8,
    firstEventAt: 13, eventCooldown: [18, 13], eventArriveStress: 4, eventFailStress: 9,
    expireStress: 11, taskSpawnEvery: [12, 9], taskPatience: [50, 40], maxQueue: 3, powerupEvery: 10, scoreMultiplier: 0.7,
  },
  normal: {
    id: 'normal', name: 'Normal', icon: '💼', blurb: 'A regular day. Which is to say, chaos.',
    level: 1, taskTime: 1, eventTime: 1, stressRate: 1.9, taskRelief: 2.5, energyDrain: 1.35, coffeeCooldown: 11,
    firstEventAt: 9, eventCooldown: [14, 10], eventArriveStress: 5, eventFailStress: 12,
    expireStress: 5, taskSpawnEvery: [10, 7.5], taskPatience: [42, 33], maxQueue: 3, powerupEvery: 12, scoreMultiplier: 1,
  },
  nightmare: {
    id: 'nightmare', name: 'Nightmare', icon: '💀', blurb: 'Friday deploy energy. Score ×1.75.',
    level: 2, taskTime: 0.9, eventTime: 0.88, stressRate: 1.75, taskRelief: 1.5, energyDrain: 1.75, coffeeCooldown: 15,
    firstEventAt: 8, eventCooldown: [10, 7], eventArriveStress: 6, eventFailStress: 15,
    expireStress: 5, taskSpawnEvery: [8.5, 6], taskPatience: [36, 28], maxQueue: 4, powerupEvery: 15, scoreMultiplier: 1.75,
  },
};

export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as DifficultyId[];
