/** The whole simulation. No rendering or DOM in here, so it can be unit-tested. */
import { create } from 'zustand';
import { CONFIG, ramp } from '../game/systems/config';
import { DIFFICULTIES, type DifficultyId, type Level } from '../game/systems/difficulty';
import { modifierById, randomModifier, taskDeck } from '../game/systems/modifiers';
import { dailyChallenge, goalById } from '../game/systems/daily';
import { taskById, type TaskDef } from '../game/tasks/taskDefs';
import { EVENTS, EVENT_IDS, PUZZLE_EVENTS, eventSeconds, type EventId } from '../game/events/eventDefs';
import { MANAGER_LINES, MERGE_CONFLICTS } from '../game/events/content';
import { CHARACTERS, type CharacterId } from '../game/player/characters';
import { POWERUP_SPOTS, STATIONS, type StationId } from '../game/environment/layout';
import { world, resetWorld } from '../game/world';
import { finalScore, type ShiftStats } from '../game/systems/scoring';
import { makeRng, pick, shuffle, type Rng } from '../utils/rng';
import { sfx, voice } from '../utils/bus';

export type PowerType = 'coffee' | 'stack' | 'headphones';
export interface QueuedTask { uid: number; defId: string; patience: number; patienceMax: number }
export interface ActiveTask { uid: number; timeLeft: number; timeMax: number; attempt: number }
export interface ActiveEvent { uid: number; id: EventId; phase: 'alert' | 'popup'; timeLeft: number; timeMax: number; variant: number }
export interface Toast { uid: number; text: string; tone: 'good' | 'bad' | 'info'; ttl: number }
export interface PowerUp { uid: number; type: PowerType; x: number; z: number; ttl: number }
export interface Reaction { pose: 'celebrate' | 'frustrated' | 'drink'; ttl: number }
export interface Burst { uid: number; kind: 'good' | 'bad' }

export interface StartOptions { seed?: number; difficulty?: DifficultyId; character?: CharacterId; modifier?: string; daily?: boolean; briefings?: boolean }

export interface GameState {
  screen: 'start' | 'playing' | 'results';
  paused: boolean;
  /** Show instructions, with everything frozen, the first time each task or event appears. */
  briefings: boolean;
  briefing: boolean;
  /** Task and event ids already explained this shift. */
  explained: string[];
  /** Free seconds spent without starting a task. */
  idleFor: number;
  difficulty: DifficultyId;
  character: CharacterId;
  modifier: string;
  daily: { key: number; goal: string } | null;
  elapsed: number;
  energy: number;
  stress: number;
  salary: number;
  score: number;
  combo: number;
  maxCombo: number;
  tasksDone: number;
  tasksFailed: number;
  bugsCreated: number;
  openBugs: number;
  bugsResolved: number;
  eventsWon: number;
  eventsLost: number;
  coffees: number;
  meetings: number;
  prodFixed: number;
  abilitiesUsed: number;
  abilityCooldown: number;
  queue: QueuedTask[];
  deck: string[];
  active: ActiveTask | null;
  event: ActiveEvent | null;
  nextEventIn: number;
  eventBag: EventId[];
  eventsSeen: EventId[];
  powerups: PowerUp[];
  stackCharges: number;
  headphonesLeft: number;
  coffeeCooldown: number;
  nextTaskIn: number;
  nextPowerIn: number;
  reaction: Reaction | null;
  burst: Burst | null;
  say: { text: string; ttl: number } | null;
  toasts: Toast[];
  near: StationId | null;
  /** Set once the shift is over; results appear after a short animation. */
  outcome: ShiftStats['outcome'] | null;
  outroLeft: number;
  result: ShiftStats | null;
  seed: number;

  start: (options?: StartOptions) => void;
  /** Start again with the same mode, difficulty and character. */
  restart: () => void;
  quit: () => void;
  setPaused: (p: boolean) => void;
  tick: (dt: number) => void;
  interact: () => void;
  openTask: (uid: number) => void;
  begin: () => void;
  closeTask: () => void;
  completeTask: () => void;
  mistake: () => void;
  failTask: (reason?: string) => void;
  resolveEvent: (success: boolean, detail?: { reply?: number }) => void;
  useStack: () => void;
  useAbility: () => void;
}

// Separate streams so that, for a given seed, what the player does never changes
// which tasks and events come next.
let taskRng: Rng = makeRng(1);
let eventRng: Rng = makeRng(2);
let luckRng: Rng = makeRng(3);
let uid = 1;
const clamp = (v: number) => Math.max(0, Math.min(100, v));

const fresh = () => ({
  paused: false, briefing: false, explained: [] as string[], idleFor: 0, elapsed: 0, energy: 100, stress: 0, salary: CONFIG.startSalary as number, score: 0, combo: 0, maxCombo: 0,
  tasksDone: 0, tasksFailed: 0, bugsCreated: 0, openBugs: 0, bugsResolved: 0,
  eventsWon: 0, eventsLost: 0, coffees: 0, meetings: 0, prodFixed: 0, abilitiesUsed: 0, abilityCooldown: 0,
  queue: [] as QueuedTask[], deck: [] as string[], active: null, event: null, nextEventIn: 10,
  eventBag: [] as EventId[], eventsSeen: [] as EventId[], powerups: [] as PowerUp[],
  stackCharges: 0, headphonesLeft: 0, coffeeCooldown: 0, nextTaskIn: 7, nextPowerIn: 6,
  reaction: null, burst: null, say: null, toasts: [] as Toast[], near: null, outcome: null, outroLeft: 0, result: null,
});

const toast = (s: { toasts: Toast[] }, text: string, tone: Toast['tone'] = 'info'): Toast[] =>
  [...s.toasts, { uid: uid++, text, tone, ttl: 3 }].slice(-2);

const line = (text: string) => ({ text, ttl: 2.8 });
const burst = (kind: Burst['kind']): Burst => ({ uid: uid++, kind });

/** Time limit for a task: difficulty and character scale it, but never below the human floor. */
export function taskSeconds(def: TaskDef, difficulty: DifficultyId, character: CharacterId): number {
  const d = DIFFICULTIES[difficulty];
  return Math.max(def.floor[d.level] * 1.3, def.seconds * d.taskTime * CHARACTERS[character].taskTime[def.category]);
}

/** Draw the next task from the deck, skipping ones already queued. */
function draw(deck: string[], queue: QueuedTask[], mod: string, patience: number): { task: QueuedTask; deck: string[] } {
  const used = new Set(queue.map((q) => q.defId));
  let cards = deck;
  if (!cards.some((c) => !used.has(c))) cards = [...cards, ...taskDeck(taskRng, modifierById(mod))];
  const i = cards.findIndex((c) => !used.has(c));
  return { task: { uid: uid++, defId: cards[i], patience, patienceMax: patience }, deck: cards.filter((_, n) => n !== i) };
}

let lastOptions: StartOptions = {};

export const useGame = create<GameState>()((set, get) => {
  const endShift = (outcome: ShiftStats['outcome']) => {
    sfx(outcome === 'victory' ? 'victory' : 'gameover');
    voice(outcome);
    set({ briefing: false, outcome, outroLeft: 3, active: null, event: null, reaction: null, say: null, paused: false, toasts: [] });
  };

  const checkDeath = () => {
    const s = get();
    if (s.outcome || s.screen !== 'playing') return;
    if (s.stress >= 100) endShift('burnout');
    else if (s.energy <= 0) endShift('exhausted');
  };

  const statsOf = (s: GameState): ShiftStats => {
    const base: ShiftStats = {
      outcome: s.outcome!, score: s.score, difficulty: s.difficulty, character: s.character, modifier: s.modifier,
      daily: s.daily?.key ?? null, goalMet: false, maxCombo: s.maxCombo,
      tasksDone: s.tasksDone, tasksFailed: s.tasksFailed, bugsCreated: s.bugsCreated, openBugs: s.openBugs,
      bugsResolved: s.bugsResolved, eventsWon: s.eventsWon, eventsLost: s.eventsLost, coffees: s.coffees,
      meetings: s.meetings, prodFixed: s.prodFixed, abilitiesUsed: s.abilitiesUsed,
      stress: Math.round(s.stress), energy: Math.round(s.energy), salary: s.salary, seconds: Math.round(s.elapsed),
    };
    // a daily goal only counts if you also survive
    base.goalMet = !!s.daily && s.outcome === 'victory' && goalById(s.daily.goal).met(base);
    return { ...base, score: finalScore(base) };
  };

  /** True if this id still needs explaining. */
  const needsBriefing = (id: string) => get().briefings && !get().explained.includes(id);

  return {
    ...fresh(),
    screen: 'start',
    briefings: false,
    difficulty: 'normal',
    character: 'junior',
    modifier: 'regular',
    daily: null,
    seed: 1,

    start: (options = {}) => {
      lastOptions = options;
      const day = options.daily ? dailyChallenge() : null;
      const seed = day?.seed ?? options.seed ?? (Math.random() * 2 ** 31) | 0;
      const difficulty = day?.difficulty ?? options.difficulty ?? 'normal';
      const character = day?.character ?? options.character ?? 'junior';
      taskRng = makeRng(seed);
      eventRng = makeRng(seed ^ 0x5f3759df);
      luckRng = makeRng(seed ^ 0x2545f491);
      const modifier = day?.modifier ?? options.modifier ?? (difficulty === 'easy' ? 'regular' : randomModifier(taskRng).id);
      const d = DIFFICULTIES[difficulty];
      resetWorld();
      // open with a gentle desk task, whatever the theme
      const firstId = pick(taskRng, ['login', 'css', 'review']);
      const first = { uid: uid++, defId: firstId, patience: d.taskPatience[0], patienceMax: d.taskPatience[0] };
      const mod = modifierById(modifier);
      set({
        ...fresh(), screen: 'playing', briefings: options.briefings ?? false, seed, difficulty, character, modifier,
        daily: day && { key: day.key, goal: day.goal },
        queue: [first], deck: taskDeck(taskRng, mod).filter((id) => id !== firstId), nextEventIn: d.firstEventAt,
        say: line(CHARACTERS[character].lines.start),
        toasts: [{ uid: uid++, text: day ? `📆 Goal: ${goalById(day.goal).text}` : `🗓️ ${mod.name}: ${mod.blurb}`, tone: 'info', ttl: 4.5 }],
      });
      sfx('notify');
      voice('start');
    },

    restart: () => get().start({ ...lastOptions, seed: undefined }),

    quit: () => { resetWorld(); set({ ...fresh(), screen: 'start', daily: null }); },

    setPaused: (paused) => {
      const s = get();
      if (s.screen === 'playing' && !s.outcome) set({ paused });
    },

    tick: (dt) => {
      const s = get();
      // nothing moves while the player is reading instructions
      if (s.screen !== 'playing' || s.paused || s.briefing) return;

      if (s.outcome) {
        const outroLeft = s.outroLeft - dt;
        if (outroLeft > 0) return set({ outroLeft });
        return set({ screen: 'results', result: statsOf(s) });
      }

      const diff = DIFFICULTIES[s.difficulty];
      const who = CHARACTERS[s.character];
      const mod = modifierById(s.modifier);
      const elapsed = s.elapsed + dt;
      const d = Math.min(1, elapsed / CONFIG.shiftSeconds);
      const overtime = elapsed > CONFIG.shiftSeconds - CONFIG.overtimeSeconds;
      const stressMult = who.stressMultiplier * diff.stressRate * (mod.stress ?? 1);

      let stressRate = ramp(CONFIG.stressPerSec, d) + s.openBugs * CONFIG.stressPerBugPerSec;
      if (overtime) stressRate += CONFIG.overtimeStressPerSec;
      let stress = s.stress + stressRate * stressMult * dt;
      if (s.headphonesLeft > 0) stress -= CONFIG.headphonesReliefPerSec * dt;
      const drain = ramp(CONFIG.energyDrainPerSec, d) + (s.active ? CONFIG.energyDrainWorking : 0);
      const energy = s.energy - drain * diff.energyDrain * who.energyMultiplier * dt;

      // the manager notices someone who never picks up work
      const idleFor = s.active || s.event ? s.idleFor : s.idleFor + dt;
      if (idleFor > CONFIG.idleSeconds) stress += CONFIG.idleStressPerSec * stressMult * dt;
      let toasts = s.toasts.map((t) => ({ ...t, ttl: t.ttl - dt })).filter((t) => t.ttl > 0);
      if (overtime && s.elapsed <= CONFIG.shiftSeconds - CONFIG.overtimeSeconds) {
        toasts = [...toasts, { uid: uid++, text: '🌙 OVERTIME! Stress is rising faster.', tone: 'bad', ttl: 3 }];
        sfx('notify');
      }
      if (s.idleFor <= CONFIG.idleSeconds && idleFor > CONFIG.idleSeconds) {
        toasts = [...toasts, { uid: uid++, text: '👔 Manager noticed you are doing nothing. Pick up a task!', tone: 'bad', ttl: 4 }];
        sfx('notify');
        voice('idle');
      }
      // office gossip in quiet moments, about every 17 seconds
      if (!s.active && !s.event && Math.floor(elapsed / 17) > Math.floor(s.elapsed / 17)) voice('banter');
      let say = s.say && { ...s.say, ttl: s.say.ttl - dt };
      if (say && say.ttl <= 0) say = null;
      if (s.energy >= 25 && energy < 25) say = line(who.lines.tired);

      // ── task queue ──
      let { nextTaskIn, tasksFailed, score, combo, deck } = s;
      const covered = s.event?.phase === 'popup';
      const busy = diff.oneAtATime && (!!s.active || !!s.event);
      let queue = s.queue.map((q) => (s.active?.uid === q.uid || covered || busy ? q : { ...q, patience: q.patience - dt }));
      const expired = queue.filter((q) => q.patience <= 0);
      if (expired.length) {
        queue = queue.filter((q) => q.patience > 0);
        for (const q of expired) {
          stress += diff.expireStress * stressMult;
          tasksFailed++;
          combo = 0;
          score += CONFIG.score.failedTask;
          toasts = [...toasts, { uid: uid++, text: `⌛ Missed deadline: ${taskById(q.defId).name}`, tone: 'bad', ttl: 3 }];
          sfx('fail');
        }
      }
      if (!busy) nextTaskIn -= dt;
      if (queue.length === 0 && !busy) nextTaskIn = Math.min(nextTaskIn, 1.5);
      if (nextTaskIn <= 0 && queue.length < diff.maxQueue) {
        const next = draw(deck, queue, s.modifier, ramp(diff.taskPatience, d));
        deck = next.deck;
        queue = [...queue, next.task];
        nextTaskIn = ramp(diff.taskSpawnEvery, d);
        toasts = [...toasts, { uid: uid++, text: `📝 New task: ${taskById(next.task.defId).name}`, tone: 'info', ttl: 2.5 }];
        sfx('notify');
      }

      // ── active mini-game clock ──
      let active = s.active;
      let timedOut = false;
      if (active && !covered) {
        active = { ...active, timeLeft: active.timeLeft - dt };
        timedOut = active.timeLeft <= 0;
      }

      // ── chaos events: only ever one at a time ──
      let { event, nextEventIn, eventBag, eventsSeen } = s;
      let eventTimedOut = false;
      if (event) {
        event = { ...event, timeLeft: event.timeLeft - dt };
        const def = EVENTS[event.id];
        if (def.walker && event.phase === 'alert') {
          const dist = Math.hypot(world.manager.x - world.player.x, world.manager.z - world.player.z);
          // timeLeft doubles as a safety timeout in case the manager gets stuck
          if (dist < 1.7 || event.timeLeft <= 0) {
            const time = eventSeconds(def, diff.eventTime, diff.level);
            event = { ...event, phase: 'popup', timeLeft: time, timeMax: time };
            sfx('notify');
          }
        } else eventTimedOut = event.timeLeft <= 0;
      } else {
        // the countdown always runs; a due event just waits for you to put the task down
        nextEventIn -= dt;
        const remaining = CONFIG.shiftSeconds - elapsed;
        if (nextEventIn <= 0 && !(diff.oneAtATime && s.active)) {
          // refill only when every event has had its turn, so none repeats early
          if (!eventBag.length) {
            eventBag = shuffle(eventRng, diff.level === 0 ? EVENT_IDS.filter((e) => !PUZZLE_EVENTS.includes(e)) : EVENT_IDS);
            if (eventBag[0] === eventsSeen[eventsSeen.length - 1]) eventBag.push(eventBag.shift()!);
            // Chill shifts open with the delivery guy
            if (diff.level === 0 && !eventsSeen.length) eventBag = ['delivery', ...eventBag.filter((e) => e !== 'delivery')];
          }
          const id = eventBag[0];
          const def = EVENTS[id];
          const time = eventSeconds(def, diff.eventTime, diff.level);
          // never start something that cannot be finished before the shift ends
          const needed = def.floor[diff.level] * 1.6 + (def.station ? 6 : def.walker ? 4 : 1);
          if (remaining > needed) {
            eventBag = eventBag.slice(1);
            eventsSeen = [...eventsSeen, id];
            const variants = id === 'mergeConflict' ? MERGE_CONFLICTS.length : id === 'manager' ? MANAGER_LINES.length : 1;
            const t = def.walker ? 12 : time;
            event = { uid: uid++, id, phase: def.station || def.walker ? 'alert' : 'popup', timeLeft: t, timeMax: t, variant: Math.floor(eventRng() * variants) };
            stress += diff.eventArriveStress * who.stressMultiplier * (s.headphonesLeft > 0 ? CONFIG.headphonesFactor : 1);
            sfx(def.effect === 'alarm' || def.effect === 'dark' ? 'alarm' : id === 'clientCall' ? 'ring' : id === 'internet' ? 'glitch' : 'notify');
            voice(`ev_${id}`);
            // you cannot keep coding while you are needed elsewhere
            if (def.station) active = null;
          }
        }
      }

      // ── power-ups ──
      let { nextPowerIn, stackCharges, headphonesLeft } = s;
      let bonusEnergy = 0;
      let powerups = s.powerups.map((p) => ({ ...p, ttl: p.ttl - dt })).filter((p) => p.ttl > 0);
      headphonesLeft = Math.max(0, headphonesLeft - dt);
      if (diff.level > 0) nextPowerIn -= dt; // Chill has no pickups to learn
      if (nextPowerIn <= 0) {
        const free = POWERUP_SPOTS.filter((sp) => !powerups.some((p) => p.x === sp.x && p.z === sp.z) && Math.hypot(sp.x - world.player.x, sp.z - world.player.z) > 3);
        if (free.length && powerups.length < 3) {
          const spot = pick(luckRng, free);
          powerups = [...powerups, { uid: uid++, type: pick(luckRng, ['coffee', 'stack', 'headphones'] as const), ...spot, ttl: CONFIG.powerupLife }];
        }
        nextPowerIn = diff.powerupEvery;
      }
      let coffees = s.coffees;
      let reaction = s.reaction && { ...s.reaction, ttl: s.reaction.ttl - dt };
      if (reaction && reaction.ttl <= 0) reaction = null;
      powerups = powerups.filter((p) => {
        if (Math.hypot(p.x - world.player.x, p.z - world.player.z) > 0.8) return true;
        sfx('collect');
        if (p.type === 'coffee') {
          bonusEnergy += CONFIG.coffeeEnergy;
          coffees++;
          toasts = [...toasts, { uid: uid++, text: `☕ Coffee! +${CONFIG.coffeeEnergy} energy`, tone: 'good', ttl: 2.5 }];
        } else if (p.type === 'stack') {
          stackCharges++;
          toasts = [...toasts, { uid: uid++, text: '📚 StackOverflow answer saved! Press Q to use it.', tone: 'good', ttl: 3 }];
        } else {
          headphonesLeft = CONFIG.headphonesSeconds;
          toasts = [...toasts, { uid: uid++, text: '🎧 Headphones on. Chaos hurts less.', tone: 'good', ttl: 3 }];
        }
        return false;
      });

      // ── proximity ──
      let near: StationId | null = null;
      let best = 1.3;
      for (const st of Object.values(STATIONS)) {
        const dist = Math.hypot(st.spot.x - world.player.x, st.spot.z - world.player.z);
        if (dist < best) { best = dist; near = st.id; }
      }

      const opened = event?.phase === 'popup' && s.event?.phase !== 'popup';
      set({
        ...(opened && needsBriefing(event!.id) && { briefing: true }),
        elapsed: Math.min(elapsed, CONFIG.shiftSeconds),
        stress: clamp(stress),
        energy: clamp(energy + bonusEnergy),
        queue, deck, active, event, nextEventIn, eventBag, eventsSeen, nextTaskIn, tasksFailed, score, combo,
        powerups, nextPowerIn, stackCharges, headphonesLeft, coffees, near, reaction, say,
        idleFor,
        coffeeCooldown: Math.max(0, s.coffeeCooldown - dt),
        abilityCooldown: Math.max(0, s.abilityCooldown - dt),
        toasts: toasts.slice(-2),
      });

      if (timedOut) get().failTask('Time’s up!');
      if (eventTimedOut) get().resolveEvent(false);
      checkDeath();
      if (!get().outcome && elapsed >= CONFIG.shiftSeconds) endShift('victory');
    },

    interact: () => {
      const s = get();
      if (s.screen !== 'playing' || s.paused || s.outcome || s.briefing || s.active || s.event?.phase === 'popup' || !s.near) return;
      if (s.event && EVENTS[s.event.id].station === s.near) {
        sfx('click');
        set({ event: { ...s.event, phase: 'popup' }, briefing: needsBriefing(s.event.id) });
        return;
      }
      if (s.near === 'coffee') {
        if (s.coffeeCooldown > 0) {
          set({ toasts: toast(s, `☕ Brewing… ${Math.ceil(s.coffeeCooldown)}s`) });
          return;
        }
        sfx('coffee');
        voice('chai');
        const cooldown = DIFFICULTIES[s.difficulty].coffeeCooldown * (modifierById(s.modifier).coffeeCooldown ?? 1);
        set({
          energy: clamp(s.energy + CONFIG.coffeeEnergy), coffees: s.coffees + 1, coffeeCooldown: cooldown,
          reaction: { pose: 'drink', ttl: 1.2 }, burst: burst('good'),
          toasts: toast(s, `☕ +${CONFIG.coffeeEnergy} energy`, 'good'),
        });
        return;
      }
      const task = s.queue.find((q) => taskById(q.defId).station === s.near);
      if (task) get().openTask(task.uid);
      else set({ toasts: toast(s, `No task at ${STATIONS[s.near].label} right now.`) });
    },

    openTask: (id) => {
      const s = get();
      const q = s.queue.find((t) => t.uid === id);
      if (!q || s.active) return;
      const time = taskSeconds(taskById(q.defId), s.difficulty, s.character);
      sfx('click');
      set({ active: { uid: id, timeLeft: time, timeMax: time, attempt: uid++ }, idleFor: 0, reaction: null, briefing: needsBriefing(q.defId) });
    },

    begin: () => {
      const s = get();
      if (!s.briefing || s.paused) return;
      const id = s.event?.phase === 'popup' ? s.event.id : s.queue.find((t) => t.uid === s.active?.uid)?.defId;
      sfx('click');
      set({ briefing: false, explained: id ? [...s.explained, id] : s.explained });
    },

    closeTask: () => {
      set({ active: null, briefing: false });
    },

    completeTask: () => {
      const s = get();
      const q = s.queue.find((t) => t.uid === s.active?.uid);
      if (!q || !s.active) return;
      const def = taskById(q.defId);
      const who = CHARACTERS[s.character];
      const mod = modifierById(s.modifier);
      const diff = DIFFICULTIES[s.difficulty];
      const hiddenBug = luckRng() < who.bugChance ? 1 : 0;
      // shipping a real bug fix also closes one of your own open bugs
      const fixed = def.isBug && s.openBugs > 0 ? 1 : 0;
      const combo = s.combo + 1;
      const points = Math.round(CONFIG.score.task * (1 + Math.min(combo - 1, CONFIG.comboCap) * CONFIG.comboStep) * (mod.reward ?? 1))
        + Math.round(CONFIG.speedBonus * Math.max(0, s.active.timeLeft / s.active.timeMax))
        + fixed * CONFIG.score.bug;
      const pay = Math.round(def.reward * (mod.reward ?? 1) * (mod.salary ?? 1));
      sfx('success');
      voice('win');
      set({
        active: null,
        queue: s.queue.filter((t) => t.uid !== q.uid),
        tasksDone: s.tasksDone + 1,
        meetings: s.meetings + (def.station === 'meeting' ? 1 : 0),
        combo, maxCombo: Math.max(s.maxCombo, combo),
        score: s.score + points,
        salary: s.salary + pay,
        stress: clamp(s.stress - diff.taskRelief),
        energy: clamp(s.energy - def.energy * who.energyMultiplier * diff.energyDrain),
        bugsCreated: s.bugsCreated + hiddenBug,
        bugsResolved: s.bugsResolved + fixed,
        openBugs: Math.max(0, s.openBugs + hiddenBug - fixed),
        reaction: { pose: 'celebrate', ttl: 1.3 },
        burst: burst('good'),
        say: luckRng() < 0.4 ? line(pick(luckRng, who.lines.success)) : s.say,
        toasts: toast(s, hiddenBug ? `✅ ${def.win} (…but a 🐞 sneaked in)` : `✅ ${def.win} +${points}`, hiddenBug ? 'info' : 'good'),
      });
      checkDeath();
    },

    mistake: () => {
      const s = get();
      sfx('stress');
      set({ combo: 0, stress: clamp(s.stress + CONFIG.taskMistakeStress * DIFFICULTIES[s.difficulty].stressRate) });
      checkDeath();
    },

    failTask: (reason = 'Task failed!') => {
      const s = get();
      const q = s.queue.find((t) => t.uid === s.active?.uid);
      if (!q) return;
      const def = taskById(q.defId);
      const who = CHARACTERS[s.character];
      const diff = DIFFICULTIES[s.difficulty];
      const cssCurse = s.character === 'frontend' && def.category === 'css' ? 6 : 0;
      sfx('fail');
      voice('fail');
      set({
        active: null,
        queue: s.queue.filter((t) => t.uid !== q.uid),
        tasksFailed: s.tasksFailed + 1,
        combo: 0,
        score: s.score + CONFIG.score.failedTask,
        stress: clamp(s.stress + (CONFIG.taskFailStress + def.stress + cssCurse) * who.stressMultiplier * diff.stressRate),
        energy: clamp(s.energy - def.energy * who.energyMultiplier * diff.energyDrain),
        bugsCreated: s.bugsCreated + 1,
        openBugs: s.openBugs + 1,
        reaction: { pose: 'frustrated', ttl: 1.5 },
        burst: burst('bad'),
        say: line(pick(luckRng, who.lines.fail)),
        toasts: toast(s, `❌ ${reason} ${def.lose}`, 'bad'),
      });
      checkDeath();
    },

    resolveEvent: (success, detail) => {
      const s = get();
      const ev = s.event;
      if (!ev) return;
      const def = EVENTS[ev.id];
      const diff = DIFFICULTIES[s.difficulty];
      const soften = (s.headphonesLeft > 0 ? CONFIG.headphonesFactor : 1) * CHARACTERS[s.character].stressMultiplier;
      let { stress, score, salary, energy } = s;
      let bugs = 0;
      let message = '';

      if (ev.id === 'manager' && detail?.reply !== undefined) {
        const r = MANAGER_LINES[ev.variant].replies[detail.reply];
        success = r.good;
        stress += r.stress > 0 ? r.stress * soften : r.stress;
        score += r.score;
        salary += r.salary;
        bugs = 'bug' in r ? (r.bug as number) : 0;
        message = r.result;
      } else if (success) {
        stress -= CONFIG.eventWinRelief;
        score += CONFIG.score.event + Math.round(CONFIG.speedBonus * Math.max(0, ev.timeLeft / ev.timeMax));
        salary += 500;
        message = `${def.title} handled!`;
      } else {
        stress += diff.eventFailStress * soften;
        bugs = def.fail?.bugs ?? 0;
        salary += def.fail?.salary ?? 0;
        energy += def.fail?.energy ?? 0;
        message = ev.id === 'manager' ? 'You froze. Manager noticed.' : `${def.title} fumbled!`;
      }

      const combo = success ? s.combo + 1 : 0;
      sfx(success ? 'success' : 'fail');
      if (ev.id !== 'delivery') voice(success ? 'won' : 'lost');
      else voice(success ? 'dl_happy' : 'dl_angry');
      set({
        event: null,
        nextEventIn: ramp(diff.eventCooldown, Math.min(1, s.elapsed / CONFIG.shiftSeconds)) + eventRng() * 2,
        stress: clamp(stress), energy: clamp(energy), score, salary,
        combo, maxCombo: Math.max(s.maxCombo, combo),
        bugsCreated: s.bugsCreated + bugs,
        openBugs: s.openBugs + bugs,
        eventsWon: s.eventsWon + (success ? 1 : 0),
        eventsLost: s.eventsLost + (success ? 0 : 1),
        prodFixed: s.prodFixed + (success && ev.id === 'prodDown' ? 1 : 0),
        reaction: { pose: success ? 'celebrate' : 'frustrated', ttl: 1.3 },
        burst: burst(success ? 'good' : 'bad'),
        toasts: toast(s, message, success ? 'good' : 'bad'),
      });
      checkDeath();
    },

    useStack: () => {
      const s = get();
      if (s.screen !== 'playing' || s.paused || s.outcome || s.briefing || s.stackCharges < 1) return;
      const q = s.queue.find((t) => t.uid === s.active?.uid);
      if (q && taskById(q.defId).isBug && s.event?.phase !== 'popup') {
        set({ stackCharges: s.stackCharges - 1 });
        get().completeTask();
      } else if (s.openBugs > 0) {
        sfx('success');
        set({
          stackCharges: s.stackCharges - 1, openBugs: s.openBugs - 1, bugsResolved: s.bugsResolved + 1,
          score: s.score + CONFIG.score.bug, toasts: toast(s, '📚 Copy-pasted a fix. One bug gone!', 'good'),
        });
      } else {
        set({ toasts: toast(s, 'No eligible bug. Saving it for later.') });
      }
    },

    useAbility: () => {
      const s = get();
      if (s.screen !== 'playing' || s.paused || s.outcome || s.briefing || s.abilityCooldown > 0) return;
      const who = CHARACTERS[s.character];
      const covered = s.event?.phase === 'popup';
      const q = s.queue.find((t) => t.uid === s.active?.uid);
      /** Start the cooldown; only called once the ability actually does something. */
      const spend = (text: string, patch: Partial<GameState> = {}) => {
        sfx('energy');
        set({ ...patch, abilityCooldown: who.ability.cooldown, abilitiesUsed: get().abilitiesUsed + 1, burst: burst('good'), toasts: toast(get(), `${who.ability.icon} ${text}`, 'good') });
      };
      const nope = (text: string) => set({ toasts: toast(s, `${who.ability.icon} ${text}`) });

      switch (s.character) {
        case 'junior':
          if (s.stress < 1) return nope('Nothing to complain about. Yet.');
          return spend('A senior says “it’s fine”. −14 stress', { stress: clamp(s.stress - 14) });
        case 'frontend':
          if (!s.active || covered) return nope('Open a task first.');
          return spend('Hot reloaded. Fresh timer and lives.', { stress: clamp(s.stress - 4), active: { ...s.active, timeLeft: s.active.timeMax, attempt: uid++ } });
        case 'backend': {
          if (s.event && EVENTS[s.event.id].station === 'server') {
            get().resolveEvent(true);
            return spend('Rolled back. Crisis over.');
          }
          if (q && taskById(q.defId).category === 'data' && !covered) {
            get().completeTask();
            return spend('Rolled back to a working version.');
          }
          return nope('Needs a server emergency or an open database/deploy task.');
        }
        case 'pm': {
          if (covered) return nope('Finish this first.');
          const target = q ?? s.queue[0];
          if (!target) return nope('Nothing to delegate.');
          return spend(`“${taskById(target.defId).name}” is someone else’s problem now.`, {
            queue: s.queue.filter((t) => t.uid !== target.uid), active: q ? null : s.active, score: s.score + 50,
          });
        }
        case 'intern':
          spend('+30 energy. Also, something broke.', { energy: clamp(s.energy + 30), openBugs: s.openBugs + 1, bugsCreated: s.bugsCreated + 1 });
          return;
        case 'qa': {
          const n = Math.min(3, s.openBugs);
          if (!n && !s.queue.some((t) => t.uid !== s.active?.uid)) return nope('Nothing to block. Suspicious.');
          return spend(`Sign-off blocked. Deadlines +12s${n ? `, ${n} bug${n > 1 ? 's' : ''} closed` : ''}.`, {
            queue: s.queue.map((t) => ({ ...t, patience: t.patience + 12, patienceMax: Math.max(t.patienceMax, t.patience + 12) })),
            openBugs: s.openBugs - n, bugsResolved: s.bugsResolved + n, score: s.score + n * CONFIG.score.bug,
          });
        }
      }
    },
  };
});

/** Complexity tier of the running shift, for mini-games. */
export const currentLevel = (): Level => DIFFICULTIES[useGame.getState().difficulty].level;
