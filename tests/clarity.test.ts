/** A new player gets time to read, and one thing at a time. */
import { describe, expect, it } from 'vitest';
import { taskSeconds } from '../src/store/gameStore';
import { taskById } from '../src/game/tasks/taskDefs';
import { DT } from './bot';
import { g, patch } from './helpers';

const run = (seconds: number) => { for (let i = 0; i < seconds / DT; i++) g().tick(DT); };
const openFirst = () => g().openTask(g().queue[0].uid);

describe('read first', () => {
  it('everything is frozen until the player is ready, once per task type', () => {
    g().start({ seed: 1, briefings: true });
    openFirst();
    const { uid, defId } = g().queue[0];
    const before = [g().elapsed, g().active!.timeLeft, g().stress, g().energy];
    run(60);
    expect([g().briefing, g().elapsed, g().active!.timeLeft, g().stress, g().energy]).toEqual([true, ...before]);
    g().begin();
    run(1);
    expect(g().active!.timeLeft).toBeLessThan(before[1]);
    g().closeTask();
    g().openTask(uid);
    expect([g().briefing, g().explained]).toEqual([false, [defId]]);
  });

  it('events are explained before their timer starts', () => {
    g().start({ seed: 1, briefings: true });
    patch({ eventBag: ['mergeConflict'], nextEventIn: 0 });
    g().tick(DT);
    const left = g().event!.timeLeft;
    run(30);
    expect([g().briefing, g().event!.timeLeft]).toEqual([true, left]);
    g().begin(); run(1);
    expect(g().event!.timeLeft).toBeLessThan(left);
  });
});

describe('one thing at a time (Easy and Normal)', () => {
  it('no chaos, new task or ticking deadline while you work', () => {
    g().start({ seed: 1 });
    patch({ queue: [...g().queue, { uid: 800, defId: 'jira', patience: 9, patienceMax: 9 }], nextEventIn: 0.5, nextTaskIn: 0.5 });
    openFirst();
    run(8);
    expect([g().event, g().queue.length, g().queue[1].patience]).toEqual([null, 2, 9]);
  });

  it('an event that came due waits, then arrives when the task is done', () => {
    g().start({ seed: 1 });
    patch({ nextEventIn: 0.2 });
    openFirst();
    run(5);
    expect(g().event).toBeNull();
    g().completeTask();
    g().tick(DT);
    expect(g().event).not.toBeNull();
  });

  it('Nightmare still interrupts you', () => {
    g().start({ seed: 1, difficulty: 'nightmare' });
    patch({ nextEventIn: 0 });
    openFirst();
    g().tick(DT);
    expect(g().event).not.toBeNull();
  });

  it('Normal gives at least 18 seconds for every task as the Junior', () => {
    for (const id of ['login', 'review', 'standup', 'deploy', 'css', 'jira', 'client', 'db', 'timesheet'])
      expect(taskSeconds(taskById(id), 'normal', 'junior'), id).toBeGreaterThanOrEqual(18);
  });

  it('the manager notices a player who never starts a task', () => {
    g().start({ seed: 1 });
    patch({ nextEventIn: 999 });
    run(24);
    const calm = g().stress;
    run(5);
    const noticed = g().stress - calm;
    expect(noticed).toBeGreaterThan(5);
  });
});

describe('Chill mode', () => {
  it('has one task at a time and no puzzle events', () => {
    for (let seed = 1; seed <= 20; seed++) {
      g().start({ seed, difficulty: 'easy' });
      for (let i = 0; i < 1300 && !g().outcome; i++) {
        g().tick(DT);
        patch({ stress: 0, energy: 100 });
        expect(g().queue.length).toBeLessThanOrEqual(1);
      }
      for (const id of ['scopeChange', 'brokenCode', 'dbOutage'] as const) expect(g().eventsSeen).not.toContain(id);
    }
  });
});
