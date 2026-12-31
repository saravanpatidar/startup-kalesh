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
  win: string;
  lose: string;
}

export const TASKS: TaskDef[] = [
  { id: 'login', category: 'code', floor: [3, 4, 6], name: 'Fix Login Bug', station: 'desk', game: 'sequence', difficulty: 2, seconds: 11, reward: 900, stress: 3, energy: 7, isBug: true, how: 'Tap the glowing button. That’s it. That’s engineering.', win: 'Login works! Password is still “password123”.', lose: 'Now nobody can log in. Not even the CEO.' },
  { id: 'review', category: 'code', floor: [3, 6, 8], name: 'Review Pull Request', station: 'desk', game: 'spotBug', difficulty: 2, seconds: 14, reward: 700, stress: 2, energy: 6, how: 'Tap the line that will get everyone fired.', win: 'You saved the company. Nobody noticed.', lose: 'LGTM! (You did not look. It did not look good.)' },
  { id: 'standup', category: 'talk', floor: [4, 6, 8], name: 'Attend Standup', station: 'meeting', game: 'timing', difficulty: 1, seconds: 12, reward: 400, stress: 2, energy: 5, how: 'Nod when the line is in the green. Look alive!', win: 'Outstanding nodding. Promotion material.', lose: 'You snored. Loudly.' },
  { id: 'deploy', category: 'data', floor: [3, 5, 6], name: 'Deploy to Production', station: 'server', game: 'checklist', difficulty: 3, seconds: 12, reward: 1400, stress: 5, energy: 9, how: 'Press the buttons in order. “Pray” is a real step.', win: 'Deployed! Nothing is on fire. Suspicious.', lose: 'The website now only shows a picture of a samosa.' },
  { id: 'css', category: 'css', floor: [3, 4, 5], name: 'Fix CSS Issue', station: 'desk', game: 'align', difficulty: 1, seconds: 12, reward: 600, stress: 3, energy: 6, isBug: true, how: 'Put the pink box in the middle. Humanity’s hardest problem.', win: 'CENTERED. Frame it. Call your parents.', lose: 'The div has left the building.' },
  { id: 'jira', category: 'admin', floor: [3, 4, 5], name: 'Update Jira Ticket', station: 'board', game: 'ticket', difficulty: 1, seconds: 12, reward: 300, stress: 2, energy: 4, how: 'Press the buttons your manager said. Don’t think.', win: 'Ticket updated. The work? Who knows.', lose: 'You closed the CEO’s ticket. Bold.' },
  { id: 'client', category: 'talk', floor: [3, 5, 7], name: 'Respond to Client', station: 'meeting', game: 'reply', difficulty: 2, seconds: 13, reward: 800, stress: 4, energy: 6, how: 'Reply without getting fired.', win: 'Client is happy. Screenshot it, it never happens.', lose: 'You sent the angry draft. To the client.' },
  { id: 'db', category: 'data', floor: [3, 4, 6], name: 'Debug Database', station: 'server', game: 'findRow', difficulty: 3, seconds: 14, reward: 1100, stress: 5, energy: 8, isBug: true, how: 'Spot the weird one. Tap it.', win: 'Database healed. It thanks you in SQL.', lose: 'DROP TABLE users; …oops.' },
  { id: 'timesheet', category: 'admin', floor: [4, 5, 6], name: 'Submit Timesheet', station: 'hr', game: 'timesheet', difficulty: 1, seconds: 12, reward: 500, stress: 2, energy: 4, how: 'Press + and − until the number matches. Pure fiction.', win: 'HR believes you. Amazing.', lose: 'HR says you worked −3 hours. You owe them.' },
];

export const taskById = (id: string) => TASKS.find((t) => t.id === id)!;
