import type { ShiftStats } from './scoring';
import { CHARACTER_IDS, type CharacterId } from '../player/characters';

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  how: string;
  test: (s: ShiftStats, survivedAs: ReadonlySet<CharacterId>) => boolean;
}

const won = (s: ShiftStats) => s.outcome === 'victory';

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'survivor', icon: '🏅', name: 'Shift Survivor', how: 'Survive a shift', test: won },
  { id: 'burnout', icon: '🫠', name: 'Character Building', how: 'Lose a shift', test: (s) => !won(s) },
  { id: 'zeroBug', icon: '🧼', name: 'Zero Bug Hero', how: '4+ tasks without creating a bug', test: (s) => s.bugsCreated === 0 && s.tasksDone >= 4 },
  { id: 'combo', icon: '⚡', name: 'In The Zone', how: 'Reach a combo of 6', test: (s) => s.maxCombo >= 6 },
  { id: 'tenx', icon: '🚀', name: '10x Developer (ish)', how: 'Finish 10 tasks in a shift', test: (s) => s.tasksDone >= 10 },
  { id: 'firefighter', icon: '🧯', name: 'Firefighter', how: 'Handle 6 chaos events in a shift', test: (s) => s.eventsWon >= 6 },
  { id: 'untouchable', icon: '🛡️', name: 'Untouchable', how: 'Survive without losing any chaos event', test: (s) => won(s) && s.eventsLost === 0 && s.eventsWon >= 4 },
  { id: 'chai', icon: '☕', name: 'Chai Connoisseur', how: '4 coffees in one shift', test: (s) => s.coffees >= 4 },
  { id: 'restart', icon: '🔌', name: 'Off And On Again', how: 'Fix Production Down', test: (s) => s.prodFixed >= 1 },
  { id: 'zen', icon: '🧘', name: 'Unbothered', how: 'Survive with stress under 30', test: (s) => won(s) && s.stress < 30 },
  { id: 'clutch', icon: '😮‍💨', name: 'Clutch', how: 'Survive with stress 85 or higher', test: (s) => won(s) && s.stress >= 85 },
  { id: 'daily', icon: '📆', name: 'Daily Grind', how: 'Meet a daily challenge goal and survive', test: (s) => won(s) && s.goalMet },
  { id: 'nightmare', icon: '💀', name: 'Nightmare Walker', how: 'Survive on Nightmare', test: (s) => won(s) && s.difficulty === 'nightmare' },
  { id: 'fullTeam', icon: '👥', name: 'Full Team', how: 'Survive as all 6 characters', test: (_, chars) => CHARACTER_IDS.every((c) => chars.has(c)) },
];

/** Returns the achievements newly earned by this shift. */
export function newlyEarned(s: ShiftStats, have: ReadonlySet<string>, survivedAs: ReadonlySet<CharacterId>): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.test(s, survivedAs));
}
