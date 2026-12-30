import type { Rng } from '../../utils/rng';
import { pick, shuffle } from '../../utils/rng';
import { TASKS } from '../tasks/taskDefs';

/** A "sprint theme" that changes which tasks show up and bends one rule. */
export interface Modifier {
  id: string;
  name: string;
  blurb: string;
  favours: string[];
  reward?: number;
  salary?: number;
  stress?: number;
  coffeeCooldown?: number;
}

export const MODIFIERS: Modifier[] = [
  { id: 'regular', name: 'Regular Sprint', blurb: 'Nothing special. Suspicious.', favours: [] },
  { id: 'release', name: 'Release Week', blurb: 'More deploys and bugs. Rewards +25%.', favours: ['deploy', 'db', 'login'], reward: 1.25 },
  { id: 'client', name: 'Client Visit', blurb: 'So. Many. Meetings.', favours: ['client', 'standup'] },
  { id: 'audit', name: 'Jira Audit', blurb: 'Paperwork strikes back.', favours: ['jira', 'timesheet'] },
  { id: 'redesign', name: 'Redesign Sprint', blurb: 'Make it pop. Then un-pop it.', favours: ['css', 'review'] },
  { id: 'chai', name: 'Chai Machine Repair', blurb: 'Coffee brews much slower.', favours: [], coffeeCooldown: 1.7, reward: 1.15 },
  { id: 'appraisal', name: 'Appraisal Week', blurb: 'Salary ×2, stress +10%.', favours: [], salary: 2, stress: 1.1 },
];

export const modifierById = (id: string) => MODIFIERS.find((m) => m.id === id)!;
export const randomModifier = (rng: Rng) => pick(rng, MODIFIERS);

/** One deck of task ids: every task once, favoured ones twice. */
export const taskDeck = (rng: Rng, mod: Modifier): string[] =>
  shuffle(rng, [...TASKS.map((t) => t.id), ...mod.favours]);
