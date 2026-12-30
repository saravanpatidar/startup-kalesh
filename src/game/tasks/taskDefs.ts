import type { StationId } from '../environment/layout';

export type MiniGameId = 'sequence' | 'spotBug' | 'timing' | 'checklist' | 'align' | 'ticket' | 'reply' | 'findRow' | 'timesheet';

export type TaskCategory = 'code' | 'css' | 'data' | 'talk' | 'admin';

export interface TaskDef {
  category: TaskCategory;
  /** Fastest a practised human can finish it, per difficulty level. Time limits never go below this. */
  floor: [number, number, number];
  id: string;
  name: string;
  station: StationId;
  game: MiniGameId;
  difficulty: 1 | 2 | 3;
  /** Time limit for the mini-game. */
  seconds: number;
  /** Salary bonus in ₹. */
  reward: number;
  /** Extra stress if the task is failed. */
  stress: number;
  energy: number;
  /** Bug tasks can be insta-solved by the StackOverflow power-up. */
  isBug?: boolean;
  how: string;
}

export const TASKS: TaskDef[] = [
  { id: 'login', category: 'code', floor: [3, 4, 6], name: 'Fix Login Bug', station: 'desk', game: 'sequence', difficulty: 2, seconds: 11, reward: 900, stress: 3, energy: 7, isBug: true, how: 'Type the fix: hit the glowing key (1-4 or tap).' },
  { id: 'review', category: 'code', floor: [3, 6, 8], name: 'Review Pull Request', station: 'desk', game: 'spotBug', difficulty: 2, seconds: 14, reward: 700, stress: 2, energy: 6, how: 'Tap the line that will break production.' },
  { id: 'standup', category: 'talk', floor: [4, 6, 8], name: 'Attend Standup', station: 'meeting', game: 'timing', difficulty: 1, seconds: 12, reward: 400, stress: 2, energy: 5, how: 'Nod while the marker is in the green zone.' },
  { id: 'deploy', category: 'data', floor: [3, 5, 6], name: 'Deploy to Production', station: 'server', game: 'checklist', difficulty: 3, seconds: 12, reward: 1400, stress: 5, energy: 9, how: 'Run the pipeline steps in the correct order.' },
  { id: 'css', category: 'css', floor: [3, 4, 5], name: 'Fix CSS Issue', station: 'desk', game: 'align', difficulty: 1, seconds: 12, reward: 600, stress: 3, energy: 6, isBug: true, how: 'Center the div. Yes, again. Drag both sliders.' },
  { id: 'jira', category: 'admin', floor: [3, 4, 5], name: 'Update Jira Ticket', station: 'board', game: 'ticket', difficulty: 1, seconds: 12, reward: 300, stress: 2, energy: 4, how: 'Set every field to match what the manager asked.' },
  { id: 'client', category: 'talk', floor: [3, 5, 7], name: 'Respond to Client', station: 'meeting', game: 'reply', difficulty: 2, seconds: 13, reward: 800, stress: 4, energy: 6, how: 'Pick the professional reply.' },
  { id: 'db', category: 'data', floor: [3, 4, 6], name: 'Debug Database', station: 'server', game: 'findRow', difficulty: 3, seconds: 14, reward: 1100, stress: 5, energy: 8, isBug: true, how: 'Tap the corrupted value in each table.' },
  { id: 'timesheet', category: 'admin', floor: [4, 5, 6], name: 'Submit Timesheet', station: 'hr', game: 'timesheet', difficulty: 1, seconds: 12, reward: 500, stress: 2, energy: 4, how: 'Adjust the days until the week hits the exact target.' },
];

export const taskById = (id: string) => TASKS.find((t) => t.id === id)!;
