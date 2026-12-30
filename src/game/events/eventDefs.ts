import type { StationId } from '../environment/layout';
import type { Level } from '../systems/difficulty';

export type EventId =
  | 'prodDown' | 'clientCall' | 'mergeConflict' | 'hrEmail' | 'manager'
  | 'lunchUpdate' | 'scopeChange' | 'brokenCode' | 'internet' | 'ceoMeeting'
  | 'dbOutage' | 'saturday' | 'credit' | 'oneLine' | 'friday';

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
  prodDown: { id: 'prodDown', title: 'PRODUCTION DOWN', icon: '🚨', blurb: 'Run to the SERVER ROOM and restart it!', how: 'Restart the server: off, wait, on.', seconds: 20, floor: [4, 4, 4], station: 'server', effect: 'alarm', fail: { bugs: 1, salary: -500 } },
  clientCall: { id: 'clientCall', title: 'CLIENT CALL', icon: '📞', blurb: 'Your dog is barking. Mute the mic!', how: 'Mute every time it unmutes itself.', seconds: 10, floor: [2, 3, 4], effect: 'none' },
  mergeConflict: { id: 'mergeConflict', title: 'MERGE CONFLICT', icon: '⚔️', blurb: 'Pick the correct resolution.', how: 'Wrong choice means more bugs.', seconds: 14, floor: [4, 4, 5], effect: 'none', fail: { bugs: 2 } },
  hrEmail: { id: 'hrEmail', title: 'HR POLICY UPDATE', icon: '📧', blurb: 'Scroll to the bottom and acknowledge.', how: 'You must “read” all of it.', seconds: 16, floor: [3, 3, 3], effect: 'none' },
  manager: { id: 'manager', title: 'MANAGER WANTS AN UPDATE', icon: '👔', blurb: 'Your manager is walking over…', how: 'Choose your words carefully.', seconds: 12, floor: [3, 3, 3], walker: true, effect: 'none' },
  lunchUpdate: { id: 'lunchUpdate', title: 'UPDATE DURING LUNCH', icon: '🍱', blurb: 'Manager: “Just a quick one, while you eat.”', how: 'Tap the pieces in order to build a status update.', seconds: 14, floor: [3, 4, 5], effect: 'none' },
  scopeChange: { id: 'scopeChange', title: 'REQUIREMENTS CHANGED', icon: '🔀', blurb: 'The client changed everything after deployment.', how: 'Keep every MUST feature and stay within the hours.', seconds: 18, floor: [4, 6, 8], effect: 'purple', fail: { salary: -800 } },
  brokenCode: { id: 'brokenCode', title: 'TEAMMATE BROKE MAIN', icon: '🧨', blurb: 'Someone pushed “small fix”. Nothing builds.', how: 'Test commits to find the FIRST broken one, then revert it.', seconds: 20, floor: [5, 7, 8], effect: 'none', fail: { bugs: 2 } },
  internet: { id: 'internet', title: 'INTERNET DOWN', icon: '🔌', blurb: 'The client presentation starts in seconds.', how: 'Tap a cable, then its matching port.', seconds: 15, floor: [3, 4, 5], effect: 'glitch' },
  ceoMeeting: { id: 'ceoMeeting', title: 'SURPRISE CEO MEETING', icon: '👑', blurb: 'Get to the MEETING TABLE. Now.', how: 'Clap ONLY when the CEO says a buzzword.', seconds: 24, floor: [5, 7, 8], station: 'meeting', effect: 'gold', fail: { salary: -500 } },
  dbOutage: { id: 'dbOutage', title: 'DATABASE UNAVAILABLE', icon: '🛢️', blurb: 'Get to the SERVER ROOM!', how: 'Turn every light green. Each switch also flips its neighbours.', seconds: 26, floor: [3, 4, 6], station: 'server', effect: 'alarm', fail: { bugs: 1, salary: -500 } },
  saturday: { id: 'saturday', title: 'MANDATORY SATURDAY', icon: '📅', blurb: 'HR: “Optional. But mandatory.”', how: 'Catch the DECLINE button before it escapes.', seconds: 12, floor: [3, 4, 5], effect: 'purple', fail: { energy: -15 } },
  credit: { id: 'credit', title: 'CREDIT STOLEN', icon: '🦹', blurb: 'Your colleague is presenting YOUR work.', how: 'Tap to stay assertive: hold the meter in the green zone.', seconds: 14, floor: [3, 4, 5], effect: 'none', fail: { salary: -1000 } },
  oneLine: { id: 'oneLine', title: '“JUST A ONE-LINE CHANGE”', icon: '☝️', blurb: 'Your manager is walking over, smiling…', how: 'One line broke many tests. Tap each failing test!', seconds: 14, floor: [4, 5, 6], walker: true, effect: 'none', fail: { bugs: 2 } },
  friday: { id: 'friday', title: 'FRIDAY EVENING DEPLOY', icon: '🔥', blurb: 'It’s on fire. Get to the SERVER ROOM!', how: 'Watch the rollback sequence, then repeat it.', seconds: 26, floor: [5, 7, 9], station: 'server', effect: 'dark', fail: { bugs: 2, salary: -500 } },
};

export const EVENT_IDS = Object.keys(EVENTS) as EventId[];

/** Time allowed: scaled by difficulty, but never below what a human needs (plus walking). */
export function eventSeconds(def: EventDef, mult: number, level: Level): number {
  const walk = def.station ? 7 : 0;
  return Math.max(def.seconds * mult, def.floor[level] * 1.6 + walk);
}
