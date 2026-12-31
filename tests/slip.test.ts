/** The salary slip must add up, whatever happened in the shift. */
import { describe, expect, it } from 'vitest';
import { salarySlip } from '../src/utils/slip';
import { simulate, SKILLS } from './bot';
import { g } from './helpers';

describe('salary slip', () => {
  it('earnings minus deductions is the salary, with no negative lines', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = simulate({ seed, difficulty: (['easy', 'normal', 'nightmare'] as const)[seed % 3] }, seed % 4 ? SKILLS.weak : null).result!;
      const slip = salarySlip(r);
      const sum = (rows: [string, number][]) => rows.reduce((a, x) => a + x[1], 0);
      expect(sum(slip.earnings) - sum(slip.deductions), `seed ${seed}`).toBe(Math.max(0, r.salary));
      for (const [label, n] of [...slip.earnings, ...slip.deductions]) expect(n, label).toBeGreaterThanOrEqual(0);
      expect(slip.stamp).toBe(r.outcome === 'victory' ? 'APPROVED-ISH' : 'REJECTED');
    }
    g().quit();
  });
});
