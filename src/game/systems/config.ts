/** Numbers shared by every difficulty. Per-level tuning lives in difficulty.ts. */
export const CONFIG = {
  shiftSeconds: 120,
  overtimeSeconds: 30,
  startSalary: 15000,

  energyDrainPerSec: [0.16, 0.3],
  energyDrainWorking: 0.35,
  coffeeEnergy: 20,

  stressPerSec: [0.1, 0.22],
  stressPerBugPerSec: 0.028,
  overtimeStressPerSec: 0.22,
  taskMistakeStress: 2,
  taskFailStress: 6,
  eventWinRelief: 3,

  /** Free time without starting a task before the manager notices. */
  idleSeconds: 25,
  idleStressPerSec: 1.1,

  headphonesSeconds: 18,
  headphonesFactor: 0.4,
  headphonesReliefPerSec: 0.4,
  powerupLife: 16,

  /** Each consecutive clean success adds this much to the task score multiplier. */
  comboStep: 0.2,
  comboCap: 5,
  /** Maximum bonus for finishing a task with the whole timer left. */
  speedBonus: 60,

  score: { task: 100, event: 150, bug: 50, failedTask: -50, survive: 500, dailyGoal: 500 },
} as const;

/** Interpolate a [start, end] pair by shift progress 0..1. */
export const ramp = (pair: readonly number[], d: number) => pair[0] + (pair[1] - pair[0]) * d;
