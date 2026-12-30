import { CONFIG } from './config';
import { DIFFICULTIES, type DifficultyId } from './difficulty';
import { CHARACTERS, type CharacterId } from '../player/characters';

export interface ShiftStats {
  outcome: 'victory' | 'burnout' | 'exhausted';
  score: number;
  difficulty: DifficultyId;
  character: CharacterId;
  modifier: string;
  /** Date key when this was a daily challenge run. */
  daily: number | null;
  goalMet: boolean;
  maxCombo: number;
  tasksDone: number;
  tasksFailed: number;
  bugsCreated: number;
  openBugs: number;
  bugsResolved: number;
  eventsWon: number;
  eventsLost: number;
  coffees: number;
  meetings: number;
  prodFixed: number;
  abilitiesUsed: number;
  stress: number;
  energy: number;
  salary: number;
  seconds: number;
}

export function finalScore(s: ShiftStats): number {
  let total = s.score;
  if (s.outcome === 'victory') total += CONFIG.score.survive + Math.round(s.energy * 2 + (100 - s.stress) * 3);
  if (s.goalMet) total += CONFIG.score.dailyGoal;
  total -= s.openBugs * 20;
  return Math.max(0, Math.round(total * DIFFICULTIES[s.difficulty].scoreMultiplier));
}

export function performanceTitle(s: ShiftStats): string {
  if (s.outcome !== 'victory') return 'Burnout Champion';
  if (s.tasksDone >= 9 && s.stress < 50) return 'Office Legend';
  if (s.prodFixed >= 2) return 'Production Hero';
  if (s.bugsResolved >= 2 || (s.tasksDone >= 6 && s.bugsCreated === 0)) return 'Bug Destroyer';
  if (s.coffees >= 3) return 'Coffee Addict';
  if (s.meetings >= 2) return 'Meeting Survivor';
  return s.stress >= 80 ? 'Burnout Champion' : 'Meeting Survivor';
}

const LOST = {
  burnout: [
    'Congratulations! You’re now open to work.',
    'Your manager has scheduled another meeting.',
    'Production is down. So is your career.',
    'You have been promoted to “Looking for new opportunities”.',
    'HR would like a word. The word is “goodbye”.',
    'Your laptop will be collected by 6 PM.',
  ],
  exhausted: [
    'You fell asleep on the keyboard. Commit message: “asdfghjkl”.',
    'Your body deployed a rollback.',
    'Battery 0%. Please insert chai.',
    'Found asleep in the server room. It was warm there.',
  ],
};

export function resultMessage(s: ShiftStats, pickIndex: number): string {
  if (s.outcome !== 'victory') {
    const list = LOST[s.outcome];
    if (s.seconds < 45) return 'Under 45 seconds. Even the offer letter lasted longer.';
    if (s.seconds >= 105) return 'So close! You burned out within sight of the exit.';
    return list[pickIndex % list.length];
  }
  if (s.difficulty === 'nightmare') return 'You survived Nightmare. Please seek help, and also a raise.';
  if (s.stress >= 80) return 'You survived, technically. Your eye will stop twitching by March.';
  if (s.bugsCreated >= 6) return 'You shipped features! Mostly of the “bug” variety.';
  if (s.eventsLost === 0 && s.eventsWon >= 5) return 'Every fire put out. They will expect this forever now.';
  if (s.tasksDone >= 12) return 'So productive that they will now give you two people’s work. Congrats?';
  if (s.tasksDone <= 2) return 'You did almost nothing and survived. Management material!';
  if (s.energy < 25) return 'You are running purely on chai and unresolved feelings.';
  return 'Another day, another sprint. Your salary is still “under discussion”.';
}

/** The character's own last word. */
export const sendOff = (s: ShiftStats) => CHARACTERS[s.character].lines[s.outcome === 'victory' ? 'win' : 'lose'];
