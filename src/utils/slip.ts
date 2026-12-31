/** The ending: a salary slip that roasts the player. Earnings minus deductions equals the salary. */
import type { ShiftStats } from '../game/systems/scoring';
import { performanceTitle } from '../game/systems/scoring';

export type Row = [label: string, rupees: number];

export function salarySlip(s: ShiftStats) {
  const deductions: Row[] = [
    ['Bug repair fee', s.bugsCreated * 250],
    ['Chai and biscuit recovery', s.coffees * 40],
    ['Missed deadline fine', s.tasksFailed * 300],
    ['Chaos damage', s.eventsLost * 500],
    ['Crying in office hours', s.stress * 5],
    ['Professional tax on happiness', 200],
  ];
  const extras: Row[] = [
    ['Survival bonus', s.outcome === 'victory' ? 500 : 0],
    ['Free pizza (1 slice, shared)', 12],
    ['Paid in exposure', 0],
  ];
  const sum = (rows: Row[]) => rows.reduce((a, r) => a + r[1], 0);
  const net = Math.max(0, s.salary);
  const earnings: Row[] = [['Basic pay', net + sum(deductions) - sum(extras)], ...extras];
  const remark = s.outcome === 'burnout' ? 'Please stop shouting at the printer.'
    : s.outcome === 'exhausted' ? 'Sleeping is not in your job description.'
      : s.bugsCreated >= 4 ? 'Your bugs now have their own team.'
        : s.tasksDone >= 10 ? 'Great work. Here is more work.'
          : 'Survived. Hike discussion next year. Maybe.';
  return {
    designation: performanceTitle(s),
    earnings,
    deductions: deductions.filter((r) => r[1] > 0),
    net,
    remark,
    stamp: s.outcome === 'victory' ? 'APPROVED-ISH' : 'REJECTED',
  };
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
