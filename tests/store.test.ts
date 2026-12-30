/** Core rules: start values, game over, pause, restart, power-ups, layout. */
import { describe, expect, it } from 'vitest';
import { simulate, SKILLS, DT } from './bot';
import { g, patch } from './helpers';
import { findPath, blocked, moveWithCollision } from '../src/game/physics/collision';
import { STATIONS, OBSTACLES, PLAYER_RADIUS, SPAWN, MANAGER_HOME } from '../src/game/environment/layout';

describe('core rules', () => {
  it('starts with the advertised values, on Normal as the Junior Developer', () => {
    g().start({ seed: 1 });
    expect([g().energy, g().stress, g().salary, g().tasksDone, g().bugsCreated, g().difficulty, g().character]).toEqual([100, 0, 15000, 0, 0, 'normal', 'junior']);
  });

  it('stress 100 is burnout, energy 0 is exhaustion, the clock running out is victory', () => {
    for (const [state, outcome] of [[{ stress: 100 }, 'burnout'], [{ energy: 0.001 }, 'exhausted'], [{ elapsed: 119.99 }, 'victory']] as const) {
      g().start({ seed: 3 });
      patch(state);
      g().tick(DT);
      expect(g().outcome).toBe(outcome);
      for (let i = 0; i < 40; i++) g().tick(DT);
      expect([g().screen, g().result?.outcome]).toEqual(['results', outcome]);
    }
  });

  it('nothing changes after the shift has ended', () => {
    g().start({ seed: 3 });
    patch({ stress: 100 });
    g().tick(DT);
    const score = g().score;
    g().useAbility(); g().interact(); g().completeTask();
    expect(g().score).toBe(score);
  });

  it('an idle player burns out on every difficulty', () => {
    for (const difficulty of ['easy', 'normal', 'nightmare'] as const) for (let seed = 1; seed <= 10; seed++) {
      const r = simulate({ seed, difficulty }, null).result!;
      expect(r.outcome).toBe('burnout');
      expect(r.seconds).toBeGreaterThan(30);
    }
  });

  it('pause freezes the clock', () => {
    g().start({ seed: 3 }); g().tick(DT); g().setPaused(true); g().tick(5);
    expect(g().elapsed).toBeCloseTo(DT);
  });

  it('restart keeps difficulty and character, and resets every counter', () => {
    g().start({ seed: 1, difficulty: 'nightmare', character: 'qa' });
    const clean = Object.entries(g()).filter(([, v]) => typeof v === 'number' || v === null).map(([k]) => k);
    simulate({ seed: 5, difficulty: 'nightmare', character: 'qa' }, SKILLS.average, true);
    g().restart();
    expect([g().screen, g().difficulty, g().character]).toEqual(['playing', 'nightmare', 'qa']);
    for (const k of ['elapsed', 'stress', 'score', 'combo', 'maxCombo', 'tasksDone', 'tasksFailed', 'bugsCreated', 'openBugs', 'eventsWon', 'eventsLost', 'coffees', 'abilitiesUsed', 'abilityCooldown', 'stackCharges'] as const) expect(g()[k], k).toBe(0);
    expect([g().energy, g().result, g().event, g().active, g().outcome, g().queue.length, g().eventsSeen.length]).toEqual([100, null, null, null, null, 1, 0]);
    expect(clean.length).toBeGreaterThan(10);
  });

  it('quit returns to the menu', () => {
    g().start({ daily: true });
    g().quit();
    expect([g().screen, g().daily, g().queue.length]).toEqual(['start', null, 0]);
  });

  it('StackOverflow is kept when there is no bug and used when there is one', () => {
    g().start({ seed: 4 });
    patch({ stackCharges: 1 });
    g().useStack();
    expect(g().stackCharges).toBe(1);
    patch({ openBugs: 2 });
    g().useStack();
    expect([g().stackCharges, g().openBugs, g().score]).toEqual([0, 1, 50]);
  });
});

describe('office layout', () => {
  it('slides around a clipped desk corner but not through a flat wall', () => {
    const p = { x: -1.9, z: -1.15 };
    for (let i = 0; i < 40; i++) moveWithCollision(p, 0.1, 0, PLAYER_RADIUS, OBSTACLES);
    expect(p.x).toBeGreaterThan(0.5);
    const q = { x: -0.5, z: -0.5 };
    for (let i = 0; i < 40; i++) moveWithCollision(q, 0, -0.1, PLAYER_RADIUS, OBSTACLES);
    expect(q.z).toBeGreaterThan(-1.45);
    expect(q.x).toBeCloseTo(-0.5);
  });

  it('every station and the manager are reachable', () => {
    for (const st of Object.values(STATIONS)) {
      expect(blocked(st.spot.x, st.spot.z, PLAYER_RADIUS, OBSTACLES), st.id).toBe(false);
      expect(findPath(SPAWN, st.spot, PLAYER_RADIUS, OBSTACLES).length, st.id).toBeGreaterThan(0);
      expect(findPath(MANAGER_HOME, st.spot, PLAYER_RADIUS, OBSTACLES).length, st.id).toBeGreaterThan(0);
    }
  });
});

