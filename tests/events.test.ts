/** All fifteen chaos events. */
import { describe, expect, it } from 'vitest';
import { EVENTS, EVENT_IDS, eventSeconds, type EventId } from '../src/game/events/eventDefs';
import { DIFFICULTIES, DIFFICULTY_IDS } from '../src/game/systems/difficulty';
import { CHARACTERS, CHARACTER_IDS } from '../src/game/player/characters';
import { STATIONS, OBSTACLES, PLAYER_RADIUS } from '../src/game/environment/layout';
import { findPath } from '../src/game/physics/collision';
import { world } from '../src/game/world';
import { simulate, SKILLS, DT } from './bot';
import { g, patch } from './helpers';

/** Force a specific event to be the next one. */
function summon(id: EventId) {
  g().start({ seed: 9 });
  patch({ eventBag: [id], nextEventIn: 0 });
  g().tick(DT);
  expect(g().event?.id).toBe(id);
}
/** Do whatever the player must do before the popup appears. */
function approach(id: EventId) {
  const def = EVENTS[id];
  if (def.station) {
    expect(g().event!.phase).toBe('alert');
    Object.assign(world.player, STATIONS[def.station].spot);
    g().tick(DT);
    g().interact();
  } else if (def.walker) {
    expect(g().event!.phase).toBe('alert');
    Object.assign(world.manager, world.player);
    g().tick(DT);
  }
  expect(g().event!.phase).toBe('popup');
}

describe('chaos events', () => {
  it('there are sixteen: the original five, ten more and the delivery guy', () => expect(EVENT_IDS.length).toBe(16));

  it.each(EVENT_IDS)('%s can be won', (id) => {
    summon(id); approach(id);
    g().resolveEvent(true, id === 'manager' ? { reply: 1 } : undefined);
    expect(g().event).toBeNull();
    expect(g().eventsWon + g().eventsLost).toBe(1);
    if (id !== 'manager') expect([g().eventsWon, g().combo]).toEqual([1, 1]);
  });

  it.each(EVENT_IDS)('%s punishes running out of time', (id) => {
    summon(id); approach(id);
    patch({ stress: 40, energy: 80, salary: 15000 });
    patch({ event: { ...g().event!, timeLeft: 0.01 } });
    g().tick(DT);
    const def = EVENTS[id];
    expect([g().event, g().eventsLost]).toEqual([null, 1]);
    expect(g().stress).toBeGreaterThan(45);
    expect(g().openBugs).toBe(def.fail?.bugs ?? 0);
    expect(g().salary).toBe(15000 + (def.fail?.salary ?? 0));
    if (def.fail?.energy) expect(g().energy).toBeLessThan(66);
  });

  it('never repeats an event within a shift and never runs two at once', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = simulate({ seed, difficulty: 'easy' }, SKILLS.expert);
      expect(new Set(s.eventsSeen).size, `seed ${seed}`).toBe(s.eventsSeen.length);
      expect(s.eventsWon + s.eventsLost).toBeLessThanOrEqual(s.eventsSeen.length);
      expect(s.eventsSeen.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('shifts differ, and every event turns up across enough of them', () => {
    const seen = new Set<EventId>();
    const orders = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = simulate({ seed, difficulty: 'normal' }, SKILLS.expert);
      s.eventsSeen.forEach((e) => seen.add(e));
      orders.add(s.eventsSeen.join());
    }
    expect(seen.size).toBe(16);
    expect(orders.size).toBeGreaterThan(35);
  });

  it('does not start an event that cannot be finished before the shift ends', () => {
    g().start({ seed: 9 });
    patch({ elapsed: 115, eventBag: ['friday'], nextEventIn: 0 });
    g().tick(DT);
    expect(g().event).toBeNull();
  });

  it('every event gives enough time to walk there and finish, for every character and difficulty', () => {
    const longest = (to: keyof typeof STATIONS) => Math.max(...Object.values(STATIONS).map((from) => {
      let prev = from.spot, len = 0;
      for (const p of findPath(from.spot, STATIONS[to].spot, PLAYER_RADIUS, OBSTACLES)) { len += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p; }
      return len;
    }));
    for (const id of EVENT_IDS) for (const d of DIFFICULTY_IDS) {
      const def = EVENTS[id];
      const { eventTime, level } = DIFFICULTIES[d];
      const time = eventSeconds(def, eventTime, level);
      for (const c of CHARACTER_IDS) {
        const walk = def.station ? longest(def.station) / CHARACTERS[c].moveSpeed : 0;
        expect(walk + def.floor[level] * 1.3, `${id} ${d} ${c}`).toBeLessThan(time);
      }
    }
  });
});
