/** Every line the game asks for exists and has a clip. */
import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import LINES from '../src/audio/lines.json';
import { EVENT_IDS } from '../src/game/events/eventDefs';
import { DELIVERY } from '../src/game/events/content';
import { onVoice } from '../src/utils/bus';
import { simulate, SKILLS } from './bot';
import { g } from './helpers';

const exists = (key: string) => key in LINES || `${key}1` in LINES;

describe('voices', () => {
  it('has a non-empty clip for every line', () => {
    for (const key of Object.keys(LINES)) expect(statSync(`src/audio/clips/${key}.mp3`).size, key).toBeGreaterThan(3000);
  });

  it('has a line for every event and delivery round', () => {
    for (const id of EVENT_IDS) expect(exists(`ev_${id}`), id).toBe(true);
    for (const r of DELIVERY) expect(exists(r.clip), r.clip).toBe(true);
  });

  it('only asks for lines that exist', () => {
    const asked = new Set<string>();
    const off = onVoice((k) => asked.add(k));
    for (let seed = 1; seed <= 30; seed++) simulate({ seed, difficulty: seed % 2 ? 'normal' : 'easy' }, seed % 3 ? SKILLS.weak : null);
    off();
    expect(asked.size).toBeGreaterThan(15);
    for (const key of asked) expect(exists(key), key).toBe(true);
  });

  it('a Chill shift opens with the delivery guy', () => {
    expect(simulate({ seed: 7, difficulty: 'easy' }, SKILLS.expert).eventsSeen[0]).toBe('delivery');
    g().quit();
  });
});
