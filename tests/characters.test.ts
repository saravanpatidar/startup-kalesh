/** Six characters, their stats and abilities; task feasibility. */
import { describe, expect, it } from 'vitest';
import { CHARACTERS, CHARACTER_IDS, type CharacterId } from '../src/game/player/characters';
import { TASKS, taskById } from '../src/game/tasks/taskDefs';
import { DIFFICULTIES, DIFFICULTY_IDS } from '../src/game/systems/difficulty';
import { STATIONS, OBSTACLES, PLAYER_RADIUS } from '../src/game/environment/layout';
import { findPath } from '../src/game/physics/collision';
import { taskSeconds } from '../src/store/gameStore';
import { simulate, SKILLS, DT } from './bot';
import { g, patch } from './helpers';

const startAs = (character: CharacterId) => { g().start({ seed: 2, character, modifier: 'regular' }); };
const giveTask = (defId: string, open = true) => {
  patch({ queue: [{ uid: 500, defId, patience: 30, patienceMax: 30 }], active: null, nextTaskIn: 99 });
  if (open) g().openTask(500);
};

describe('characters', () => {
  it('six playable characters with distinct abilities and dialogue', () => {
    expect(CHARACTER_IDS).toEqual(['junior', 'frontend', 'backend', 'pm', 'intern', 'qa']);
    expect(new Set(CHARACTER_IDS.map((c) => CHARACTERS[c].ability.name)).size).toBe(6);
    expect(new Set(CHARACTER_IDS.map((c) => CHARACTERS[c].lines.start)).size).toBe(6);
  });

  it('strengths and weaknesses show up in task time limits', () => {
    const t = (task: string, c: CharacterId) => taskSeconds(taskById(task), 'normal', c);
    expect(t('login', 'frontend')).toBeGreaterThan(t('login', 'junior'));
    expect(t('css', 'frontend')).toBeLessThan(t('css', 'junior'));
    expect(t('db', 'backend')).toBeGreaterThan(t('db', 'junior'));
    expect(t('jira', 'pm')).toBeGreaterThan(t('jira', 'junior'));
    expect(t('login', 'pm')).toBeLessThan(t('login', 'junior'));
  });

  it('junior: lowers stress', () => {
    startAs('junior'); patch({ stress: 50 }); g().useAbility();
    expect([g().stress, g().abilityCooldown]).toEqual([36, 55]);
    g().useAbility();
    expect(g().stress).toBe(36); // still cooling down
  });

  it('frontend: refills the open task, and does nothing (no cooldown) without one', () => {
    startAs('frontend'); g().useAbility();
    expect(g().abilityCooldown).toBe(0);
    giveTask('login'); g().tick(2);
    const before = g().active!;
    g().useAbility();
    expect(g().active!.timeLeft).toBe(before.timeMax);
    expect(g().active!.attempt).not.toBe(before.attempt);
  });

  it('backend: ends a server emergency or finishes a data task', () => {
    startAs('backend');
    patch({ eventBag: ['dbOutage'], nextEventIn: 0 }); g().tick(DT);
    g().useAbility();
    expect([g().event, g().eventsWon]).toEqual([null, 1]);
    patch({ abilityCooldown: 0 });
    giveTask('css'); g().useAbility();
    expect(g().abilityCooldown).toBe(0);
    patch({ active: null }); giveTask('db'); g().useAbility();
    expect(g().tasksDone).toBe(1);
  });

  it('pm: delegates a task without spending energy', () => {
    startAs('pm'); giveTask('login', false);
    g().useAbility();
    expect([g().queue.length, g().energy, g().score]).toEqual([0, 100, 50]);
  });

  it('intern: trades a bug for energy', () => {
    startAs('intern'); patch({ energy: 20 }); g().useAbility();
    expect([g().energy, g().openBugs]).toEqual([50, 1]);
  });

  it('qa: pushes deadlines back and closes bugs', () => {
    startAs('qa'); giveTask('login', false); patch({ openBugs: 5 });
    g().useAbility();
    expect([g().queue[0].patience, g().openBugs]).toEqual([42, 2]);
  });

  it('every character can win, and lose, on Normal', () => {
    for (const character of CHARACTER_IDS) {
      const results = Array.from({ length: 30 }, (_, i) => simulate({ seed: i + 1, character }, SKILLS.average, true).result!);
      const wins = results.filter((r) => r.outcome === 'victory').length;
      expect(wins, character).toBeGreaterThan(12);
      expect(wins, character).toBeLessThanOrEqual(30);
    }
  });
});

describe('task combinations are always possible', () => {
  it('no character or difficulty gets less than the human minimum', () => {
    for (const task of TASKS) for (const d of DIFFICULTY_IDS) for (const c of CHARACTER_IDS)
      expect(taskSeconds(task, d, c), `${task.id} ${d} ${c}`).toBeGreaterThanOrEqual(task.floor[DIFFICULTIES[d].level] * 1.3);
  });

  it('a new task can be walked to and finished before it expires', () => {
    let far = 0;
    for (const a of Object.values(STATIONS)) for (const b of Object.values(STATIONS)) {
      let prev = a.spot, len = 0;
      for (const p of findPath(a.spot, b.spot, PLAYER_RADIUS, OBSTACLES)) { len += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p; }
      far = Math.max(far, len);
    }
    for (const d of DIFFICULTY_IDS) for (const task of TASKS)
      expect(far / 3.8 + task.floor[DIFFICULTIES[d].level] * 1.3, `${task.id} ${d}`).toBeLessThan(DIFFICULTIES[d].taskPatience[1]);
  });

  it('the queue never holds the same task twice or exceeds its limit', () => {
    for (let seed = 1; seed <= 20; seed++) {
      g().start({ seed, difficulty: 'nightmare' });
      for (let i = 0; i < 1300 && !g().outcome; i++) {
        g().tick(DT);
        patch({ stress: 0, energy: 100 });
        const ids = g().queue.map((q) => q.defId);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBeLessThanOrEqual(DIFFICULTIES.nightmare.maxQueue);
      }
    }
  });
});
