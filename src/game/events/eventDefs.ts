import type { StationId } from '../environment/layout';
import type { Level } from '../systems/difficulty';

export type EventId =
  | 'prodDown' | 'clientCall' | 'mergeConflict' | 'hrEmail' | 'manager'
  | 'lunchUpdate' | 'scopeChange' | 'brokenCode' | 'internet' | 'ceoMeeting'
  | 'delivery' | 'dbOutage' | 'saturday' | 'credit' | 'oneLine' | 'friday';

export interface EventDef {
  id: EventId;
  title: string;
  icon: string;
  blurb: string;
  how: string;
  seconds: number;
  /** Fastest a practised human can finish it (excluding walking), per level. */
  floor: [number, number, number];
  /** You have to run here before you can deal with it. */
  station?: StationId;
  /** The manager walks over before the popup opens. */
  walker?: boolean;
  /** Visual effect applied to the screen while the event is live. */
  effect: 'alarm' | 'dark' | 'gold' | 'glitch' | 'purple' | 'none';
  fail?: { bugs?: number; salary?: number; energy?: number };
}

export const EVENTS: Record<EventId, EventDef> = {
  delivery: { id: 'delivery', title: 'DELIVERY KALESH', icon: '🛵', blurb: 'The delivery bhaiya is downstairs and VERY upset.', how: 'Calm him down three times. Pick the polite reply.', seconds: 20, floor: [5, 6, 7], effect: 'gold', fail: { energy: -16 } },
  prodDown: { id: 'prodDown', title: 'PRODUCTION DOWN', icon: '🚨', blurb: 'The website is dead. RUN to the server!', how: 'Off. Wait. On. The ancient ritual.', seconds: 20, floor: [4, 4, 4], station: 'server', effect: 'alarm', fail: { bugs: 1, salary: -500 } },
  clientCall: { id: 'clientCall', title: 'CLIENT CALL', icon: '📞', blurb: 'Your dog has joined the meeting.', how: 'Hit MUTE every time it pops back.', seconds: 10, floor: [2, 3, 4], effect: 'none' },
  mergeConflict: { id: 'mergeConflict', title: 'MERGE CONFLICT', icon: '⚔️', blurb: 'You and a teammate edited one line. War.', how: 'Pick the sane one.', seconds: 14, floor: [4, 4, 5], effect: 'none', fail: { bugs: 2 } },
  hrEmail: { id: 'hrEmail', title: 'HR POLICY UPDATE', icon: '📧', blurb: 'HR has written a novel.', how: 'Scroll to the end. Pretend you read it.', seconds: 16, floor: [3, 3, 3], effect: 'none' },
  manager: { id: 'manager', title: 'MANAGER WANTS AN UPDATE', icon: '👔', blurb: 'Manager incoming. Look busy!', how: 'Say something smart. Or anything.', seconds: 12, floor: [3, 3, 3], walker: true, effect: 'none' },
  lunchUpdate: { id: 'lunchUpdate', title: 'UPDATE DURING LUNCH', icon: '🍱', blurb: 'Manager wants an update. Your mouth is full of rice.', how: 'Tap the words in order.', seconds: 14, floor: [3, 4, 5], effect: 'none' },
  scopeChange: { id: 'scopeChange', title: 'REQUIREMENTS CHANGED', icon: '🔀', blurb: 'The client changed everything after deployment.', how: 'Keep every MUST feature and stay within the hours.', seconds: 18, floor: [4, 6, 8], effect: 'purple', fail: { salary: -800 } },
  brokenCode: { id: 'brokenCode', title: 'TEAMMATE BROKE MAIN', icon: '🧨', blurb: 'Someone pushed “small fix”. Nothing builds.', how: 'Test commits to find the FIRST broken one, then revert it.', seconds: 20, floor: [5, 7, 8], effect: 'none', fail: { bugs: 2 } },
  internet: { id: 'internet', title: 'INTERNET DOWN', icon: '🔌', blurb: 'Wi-Fi is gone. Someone unplugged it to charge a phone.', how: 'Tap a cable, then the same name.', seconds: 15, floor: [3, 4, 5], effect: 'glitch' },
  ceoMeeting: { id: 'ceoMeeting', title: 'SURPRISE CEO MEETING', icon: '👑', blurb: 'CEO wants to say “synergy” at you. Go to the meeting table!', how: 'Clap ONLY for fancy buzzwords.', seconds: 24, floor: [5, 7, 8], station: 'meeting', effect: 'gold', fail: { salary: -500 } },
  dbOutage: { id: 'dbOutage', title: 'DATABASE UNAVAILABLE', icon: '🛢️', blurb: 'Get to the SERVER ROOM!', how: 'Turn every light green. Each switch also flips its neighbours.', seconds: 26, floor: [3, 4, 6], station: 'server', effect: 'alarm', fail: { bugs: 1, salary: -500 } },
  saturday: { id: 'saturday', title: 'MANDATORY SATURDAY', icon: '📅', blurb: 'HR: “Saturday is optional. Compulsory optional.”', how: 'Catch the DECLINE button!', seconds: 12, floor: [3, 4, 5], effect: 'purple', fail: { energy: -15 } },
  credit: { id: 'credit', title: 'CREDIT STOLEN', icon: '🦹', blurb: 'Your colleague says they built YOUR feature.', how: 'Tap to speak up. Stay in the green.', seconds: 14, floor: [3, 4, 5], effect: 'none', fail: { salary: -1000 } },
  oneLine: { id: 'oneLine', title: '“JUST A ONE-LINE CHANGE”', icon: '☝️', blurb: '“Just one line change.” Famous last words.', how: 'Smack every red ❌.', seconds: 14, floor: [4, 5, 6], walker: true, effect: 'none', fail: { bugs: 2 } },
  friday: { id: 'friday', title: 'FRIDAY EVENING DEPLOY', icon: '🔥', blurb: 'It is Friday 6 PM. Someone pressed Deploy.', how: 'Watch the buttons, then copy them.', seconds: 26, floor: [5, 7, 9], station: 'server', effect: 'dark', fail: { bugs: 2, salary: -500 } },
};

export const EVENT_IDS = Object.keys(EVENTS) as EventId[];

/** Puzzle-style events that Chill mode leaves out. */
export const PUZZLE_EVENTS: EventId[] = ['scopeChange', 'brokenCode', 'dbOutage'];

/** Time allowed: scaled by difficulty, but never below what a human needs (plus walking). */
export function eventSeconds(def: EventDef, mult: number, level: Level): number {
  const walk = def.station ? 7 : 0;
  return Math.max(def.seconds * mult, def.floor[level] * 1.6 + walk);
}
