/** Difficulty balance, scoring, daily challenge, achievements and bests. */
import { beforeEach, describe, expect, it } from 'vitest';
import { simulate, SKILLS, DT } from './bot';
import { fakeStorage, g, patch } from './helpers';
import { dailyChallenge } from '../src/game/systems/daily';
import { finalScore, resultMessage, type ShiftStats } from '../src/game/systems/scoring';
import { ACHIEVEMENTS } from '../src/game/systems/achievements';
import { MODIFIERS } from '../src/game/systems/modifiers';
import { TASKS } from '../src/game/tasks/taskDefs';
import { CHARACTER_IDS } from '../src/game/player/characters';
import { bestFor, profile, submit } from '../src/utils/leaderboard';

const stats = (over: Partial<ShiftStats> = {}): ShiftStats => ({
  outcome: 'victory', score: 1000, difficulty: 'normal', character: 'junior', modifier: 'regular', daily: null, goalMet: false, maxCombo: 1,
  tasksDone: 3, tasksFailed: 2, bugsCreated: 2, openBugs: 0, bugsResolved: 0, eventsWon: 2, eventsLost: 1, coffees: 1, meetings: 0,
  prodFixed: 0, abilitiesUsed: 0, stress: 50, energy: 50, salary: 15000, seconds: 120, ...over,
});

describe('difficulty', () => {
  it('Easy > Normal > Nightmare, and skill matters on each', () => {
    const wins = (difficulty: 'easy' | 'normal' | 'nightmare', skill: keyof typeof SKILLS) =>
      Array.from({ length: 60 }, (_, i) => simulate({ seed: i + 1, difficulty }, SKILLS[skill]).result!).filter((r) => r.outcome === 'victory').length;
    const easy = wins('easy', 'average');
    const normal = { expert: wins('normal', 'expert'), average: wins('normal', 'average'), weak: wins('normal', 'weak') };
    const night = { expert: wins('nightmare', 'expert'), average: wins('nightmare', 'average') };
    expect(easy).toBeGreaterThan(54);
    expect(normal.expert).toBeGreaterThan(45);
    expect(normal.average).toBeGreaterThan(40);
    expect(normal.average).toBeLessThan(58);
    expect(normal.weak).toBeLessThan(42);
    expect(night.expert).toBeGreaterThan(12);
    expect(night.expert).toBeLessThan(42);
    expect(night.average).toBeLessThan(15);
  }, 60000);
});

describe('scoring', () => {
  it('adds survival and goal bonuses, subtracts open bugs, applies the difficulty multiplier', () => {
    expect(finalScore(stats())).toBe(1000 + 500 + 100 + 150);
    expect(finalScore(stats({ outcome: 'burnout' }))).toBe(1000);
    expect(finalScore(stats({ outcome: 'burnout', openBugs: 3 }))).toBe(940);
    expect(finalScore(stats({ outcome: 'burnout', difficulty: 'nightmare' }))).toBe(1750);
    expect(finalScore(stats({ outcome: 'burnout', difficulty: 'easy' }))).toBe(700);
    expect(finalScore(stats({ goalMet: true }))).toBe(finalScore(stats()) + 500);
    expect(finalScore(stats({ outcome: 'burnout', score: -100 }))).toBe(0);
  });

  it('combo and speed raise task points; a mistake resets the combo', () => {
    g().start({ seed: 2, modifier: 'regular' });
    const finish = () => {
      patch({ queue: [{ uid: 500, defId: 'jira', patience: 30, patienceMax: 30 }], openBugs: 0 });
      g().openTask(500);
      const before = g().score;
      g().completeTask();
      return g().score - before;
    };
    expect([finish(), finish(), finish()]).toEqual([160, 180, 200]);
    g().mistake();
    expect([g().combo, finish()]).toEqual([0, 160]);
  });

  it('a failed task costs points', () => {
    g().start({ seed: 2 });
    g().openTask(g().queue[0].uid);
    g().failTask();
    expect([g().score, g().tasksFailed, g().openBugs]).toEqual([-50, 1, 1]);
  });

  it('endings vary with how the shift went', () => {
    const messages = [
      stats({ outcome: 'burnout', seconds: 30 }), stats({ outcome: 'burnout', seconds: 110 }), stats({ outcome: 'exhausted', seconds: 80 }),
      stats({ difficulty: 'nightmare' }), stats({ stress: 90 }), stats({ bugsCreated: 8 }), stats({ eventsLost: 0, eventsWon: 6 }), stats({ tasksDone: 14 }),
    ].map((s) => resultMessage(s, 1));
    expect(new Set(messages).size).toBe(messages.length);
  });
});

describe('random task combinations', () => {
  it('sprint themes change the mix, and no theme removes a task', () => {
    const themes = new Set(Array.from({ length: 60 }, (_, i) => { g().start({ seed: i + 1 }); return g().modifier; }));
    expect(themes.size).toBe(MODIFIERS.length);
    for (const m of MODIFIERS) {
      g().start({ seed: 8, modifier: m.id });
      const all = new Set([...g().deck, ...g().queue.map((q) => q.defId)]);
      expect(all.size, m.id).toBe(TASKS.length);
    }
  });
});

describe('daily challenge', () => {
  it('is fixed for a date and changes between dates', () => {
    expect(dailyChallenge(new Date(2027, 0, 5))).toEqual(dailyChallenge(new Date(2027, 0, 5)));
    const days = Array.from({ length: 60 }, (_, i) => dailyChallenge(new Date(2027, 0, i + 1)));
    expect(new Set(days.map((d) => d.character)).size).toBe(6);
    expect(new Set(days.map((d) => d.goal)).size).toBeGreaterThan(2);
  });

  it('deals the same tasks and events however you play', () => {
    const opening = () => [g().character, g().modifier, g().queue[0].defId, g().deck.join()];
    g().start({ daily: true });
    const first = opening();
    const a = simulate({ daily: true }, SKILLS.expert).eventsSeen;
    g().start({ daily: true });
    expect(opening()).toEqual(first);
    const b = simulate({ daily: true }, SKILLS.weak).eventsSeen;
    const n = Math.min(a.length, b.length);
    expect(a.slice(0, n)).toEqual(b.slice(0, n));
  });

  it('the goal only pays out if you survive', () => {
    g().start({ daily: true });
    patch({ tasksDone: 20, eventsWon: 9, stress: 100 });
    for (let i = 0; i < 40; i++) g().tick(DT);
    expect(g().result).toMatchObject({ goalMet: false });
  });
});

describe('bests and achievements', () => {
  let data: Map<string, string>;
  beforeEach(() => { data = fakeStorage(); });

  it('keeps a best score per difficulty and per day', () => {
    expect(submit(stats({ score: 900 })).isNew).toBe(true);
    expect(submit(stats({ score: 500 })).isNew).toBe(false);
    submit(stats({ score: 100, difficulty: 'nightmare' }));
    submit(stats({ score: 77, daily: 20270105 }));
    expect([bestFor('normal'), bestFor('nightmare'), bestFor('daily-20270105'), bestFor('easy')]).toEqual([900, 100, 77, 0]);
  });

  it('keeps the personal best from the first release', () => {
    data.set('kalesh.best', JSON.stringify({ score: 1660 }));
    expect(bestFor('normal')).toBe(1660);
  });

  it('unlocks each achievement once', () => {
    const s = stats({ coffees: 4, tasksDone: 10, bugsCreated: 0 });
    expect(submit(s).unlocked.map((a) => a.id)).toEqual(expect.arrayContaining(['survivor', 'chai', 'tenx', 'zeroBug']));
    expect(submit(s).unlocked).toEqual([]);
  });

  it('Full Team needs a win with all six', () => {
    const got = CHARACTER_IDS.map((character) => submit(stats({ character })).unlocked.some((a) => a.id === 'fullTeam'));
    expect(got).toEqual([false, false, false, false, false, true]);
    expect(profile().survivedAs.length).toBe(6);
  });

  it('every achievement can be earned', () => {
    const best = stats({ difficulty: 'nightmare', goalMet: true, maxCombo: 9, tasksDone: 12, bugsCreated: 0, eventsWon: 7, eventsLost: 0, coffees: 5, prodFixed: 1, stress: 10 });
    const chars = new Set(CHARACTER_IDS);
    const variants = [best, stats({ stress: 90 }), stats({ outcome: 'burnout' })];
    for (const a of ACHIEVEMENTS) expect(variants.some((v) => a.test(v, chars)), a.id).toBe(true);
  });
});
