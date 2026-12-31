import { useEffect, useRef, useState } from 'react';
import { currentLevel, useGame } from '../../store/gameStore';
import { Delivery, Bingo, Bisect, Cables, Dodge, Meter, Scope, Sentence, Simon, Switches, Whack } from './eventGames';
import { useLive } from '../../hooks/useLive';
import { taskById } from '../../game/tasks/taskDefs';
import { EVENTS, type EventId } from '../../game/events/eventDefs';
import { CHARACTERS } from '../../game/player/characters';
import { HR_POLICY, MANAGER_LINES, MERGE_CONFLICTS } from '../../game/events/content';
import { MINIGAMES } from './minigames';
import { sfx } from '../../utils/bus';
import { shuffle } from '../../utils/rng';

const Timer = ({ left, max }: { left: number; max: number }) => (
  <div className={`timer ${left / max < 0.3 ? 'low' : ''}`}>
    <div style={{ width: `${Math.max(0, (left / max) * 100)}%` }} />
    <span>{Math.ceil(Math.max(0, left))}s</span>
  </div>
);

/** Read first, play second: the whole game is frozen while this is showing. */
function Briefing({ how }: { how: string }) {
  return (
    <div className="briefing" data-testid="briefing">
      <p>{how}</p>
      <p className="hint">⏸ Take your time. The timer has not started.</p>
      <button className="btn big" data-testid="begin" onClick={() => useGame.getState().begin()}>▶ I’m ready</button>
    </div>
  );
}

/** Ability and StackOverflow inside the popup: the HUD buttons are behind it. */
function Tools({ inTask }: { inTask: boolean }) {
  const character = useGame((s) => s.character);
  const cooldown = useGame((s) => Math.ceil(s.abilityCooldown));
  const charges = useGame((s) => s.stackCharges);
  const serverEvent = useGame((s) => !!s.event && EVENTS[s.event.id].station === 'server');
  const who = CHARACTERS[character];
  // only offer what can actually do something from here
  const ability = inTask ? true : character === 'backend' && serverEvent;
  const stack = inTask && charges > 0;
  if (!ability && !stack) return null;
  if (useGame.getState().difficulty === 'easy') return null;
  return (
    <div className="tools">
      {ability && (
        <button className="chip" data-testid="popup-ability" disabled={cooldown > 0} onClick={() => useGame.getState().useAbility()}>
          {who.ability.icon} {who.ability.name}{cooldown > 0 ? ` (${cooldown}s)` : ''}
        </button>
      )}
      {stack && <button className="chip" data-testid="popup-stack" onClick={() => useGame.getState().useStack()}>📚 StackOverflow ×{charges}</button>}
    </div>
  );
}

function TaskModal({ covered }: { covered: boolean }) {
  const active = useGame((s) => s.active);
  const paused = useGame((s) => s.paused);
  const briefing = useGame((s) => s.briefing);
  const defId = useGame((s) => s.queue.find((q) => q.uid === s.active?.uid)?.defId);
  if (!active || !defId) return null;
  const def = taskById(defId);
  const Game = MINIGAMES[def.game];
  return (
    <div className="modal-wrap" style={{ display: covered ? 'none' : undefined }}>
      <div className="modal" data-testid="task-modal" data-task={def.id}>
        <button className="close" aria-label="Step away from task" onClick={() => useGame.getState().closeTask()}>✕</button>
        <h2>{def.name}</h2>
        {briefing && !covered ? <Briefing how={def.how} /> : (
          <>
            <p className="how">{def.how}</p>
            <Timer left={active.timeLeft} max={active.timeMax} />
            <Game key={active.attempt} live={!paused && !covered} />
            <Tools inTask />
          </>
        )}
      </div>
    </div>
  );
}

function ClientCall({ live }: { live: boolean }) {
  const [need] = useState(() => [2, 3, 4][currentLevel()]);
  const [mutes, setMutes] = useState(0);
  const [muted, setMuted] = useState(false);
  const wait = useRef(0);
  useLive(live && muted, (dt) => {
    wait.current -= dt;
    if (wait.current <= 0) { setMuted(false); sfx('notify'); }
  });
  const noises = ['🐕 BHOW BHOW BHOW!', '🍳 PSSHHH (pressure cooker)', '🛺 PEEEP PEEEP!'];
  return (
    <>
      <p className="speech">{muted ? '🧔 “Hello? Hellooo? Are you there?”' : noises[Math.min(mutes, 2)]}</p>
      <button className={`btn big mic ${muted ? 'muted' : ''}`} data-testid="mute" disabled={muted} onClick={() => {
        if (!live) return;
        sfx('click');
        const n = mutes + 1;
        setMutes(n);
        if (n >= need) return useGame.getState().resolveEvent(true);
        wait.current = 0.7;
        setMuted(true);
      }}>{muted ? '🔇 Muted… (it will unmute)' : '🎙️ Mute Mic'}</button>
      <p className="hint">{mutes}/{need}</p>
    </>
  );
}

function Merge({ variant, live }: { variant: number; live: boolean }) {
  const c = MERGE_CONFLICTS[variant];
  const [options] = useState(() => shuffle(Math.random, [c.good, ...c.bad]));
  return (
    <>
      <pre className="code conflict">{`<<<<<<< yours\n${c.ours}\n=======\n${c.theirs}\n>>>>>>> teammate`}</pre>
      {options.map((o) => (
        <button key={o} className="btn option mono" data-testid={o === c.good ? 'answer' : undefined} onClick={() => live && useGame.getState().resolveEvent(o === c.good)}>{o}</button>
      ))}
    </>
  );
}

function HrEmail({ live }: { live: boolean }) {
  const [read, setRead] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const check = () => {
    const el = box.current!;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 6) setRead(true);
  };
  useEffect(check, []);
  return (
    <>
      <div className="policy" ref={box} onScroll={check} data-testid="policy">
        {HR_POLICY.map((p) => <p key={p}>{p}</p>)}
        <p><b>— HR (we are a family)</b></p>
      </div>
      <button className="btn big" data-testid="ack" disabled={!read} onClick={() => live && useGame.getState().resolveEvent(true)}>
        {read ? '✅ I have read and understood' : '⬇️ Scroll to the bottom'}
      </button>
    </>
  );
}

function ManagerTalk({ variant, live }: { variant: number; live: boolean }) {
  const line = MANAGER_LINES[variant];
  return (
    <>
      <p className="speech">👔 “{line.ask}”</p>
      {line.replies.map((r, i) => (
        <button key={r.text} className="btn option" data-testid={`reply${i}`} onClick={() => live && useGame.getState().resolveEvent(true, { reply: i })}>{r.text}</button>
      ))}
    </>
  );
}

function Restart({ live }: { live: boolean }) {
  const [step, setStep] = useState(0);
  const [holding, setHolding] = useState(false);
  const [charge, setCharge] = useState(0);
  useLive(live && step === 1, (dt) => {
    setCharge((c) => Math.max(0, Math.min(1, c + (holding ? dt / 2 : -dt))));
  });
  useEffect(() => { if (charge >= 1 && step === 1) { setStep(2); sfx('success'); } }, [charge, step]);
  return (
    <>
      <div className="leds">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className={step === 0 ? 'red' : step === 2 ? 'green' : ''} />)}</div>
      <button className="btn big" data-testid="off" disabled={step !== 0} onClick={() => { if (live) { sfx('click'); setStep(1); } }}>1. 🔴 Switch it OFF</button>
      <button
        className="btn big hold" data-testid="hold" disabled={step !== 1}
        style={{ ['--fill' as string]: `${charge * 100}%` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHolding(true); }}
        onPointerUp={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onContextMenu={(e) => e.preventDefault()}
      >2. ✋ HOLD and count to ten</button>
      <button className="btn big" data-testid="on" disabled={step !== 2} onClick={() => live && useGame.getState().resolveEvent(true)}>3. 🔌 Turn it ON again</button>
    </>
  );
}

type EventProps = { live: boolean; variant: number };
const BODIES: Record<EventId, (p: EventProps) => React.JSX.Element> = {
  delivery: Delivery, prodDown: Restart, clientCall: ClientCall, mergeConflict: Merge, hrEmail: HrEmail, manager: ManagerTalk,
  lunchUpdate: Sentence, scopeChange: Scope, brokenCode: Bisect, internet: Cables, ceoMeeting: Bingo,
  dbOutage: Switches, saturday: Dodge, credit: Meter, oneLine: Whack, friday: Simon,
};

function EventModal() {
  const event = useGame((s) => s.event);
  const paused = useGame((s) => s.paused);
  const briefing = useGame((s) => s.briefing);
  if (!event || event.phase !== 'popup') return null;
  const def = EVENTS[event.id];
  const Body = BODIES[event.id];
  return (
    <div className="modal-wrap">
      <div className={`modal event ${def.effect}`} data-testid="event-modal" data-event={event.id}>
        <h2>{def.icon} {def.title}</h2>
        {briefing ? <Briefing how={`${def.blurb} ${def.how}`} /> : (
          <>
            <p className="how">{def.how}</p>
            <Timer left={event.timeLeft} max={event.timeMax} />
            <Body key={event.uid} live={!paused} variant={event.variant} />
            <Tools inTask={false} />
          </>
        )}
      </div>
    </div>
  );
}

export function Popups() {
  const covered = useGame((s) => s.event?.phase === 'popup');
  return (
    <>
      <TaskModal covered={covered} />
      <EventModal />
    </>
  );
}
