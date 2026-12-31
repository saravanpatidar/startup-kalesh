/** Interactions for the ten newer chaos events. */
import { useEffect, useRef, useState } from 'react';
import { currentLevel, useGame } from '../../store/gameStore';
import { useLive } from '../../hooks/useLive';
import { AUTHORS, BUZZWORDS, CABLES, COMMITS, DELIVERY, FEATURES, PLAIN_WORDS, UPDATES } from '../../game/events/content';
import { pick, shuffle } from '../../utils/rng';
import { sfx, voice } from '../../utils/bus';

interface Props { live: boolean }

const win = () => useGame.getState().resolveEvent(true);
const lose = () => useGame.getState().resolveEvent(false);
const rand = (n: number) => Math.floor(Math.random() * n);

/** Build a status update by tapping the pieces in order. */
export function Sentence({ live }: Props) {
  const [parts] = useState(() => pick(Math.random, UPDATES).slice(0, [3, 4, 5][currentLevel()]));
  const [buttons] = useState(() => shuffle(Math.random, parts));
  const [n, setN] = useState(0);
  return (
    <>
      <p className="speech">🍱 {parts.slice(0, n).join(' ') || '(mouth full) …'}</p>
      {buttons.map((b) => (
        <button key={b} className="btn option" disabled={parts.indexOf(b) < n} data-testid={parts[n] === b ? 'answer' : undefined} onClick={() => {
          if (!live) return;
          if (parts[n] !== b) { sfx('stress'); return setN(0); }
          sfx('type');
          if (n + 1 === parts.length) win();
          else setN(n + 1);
        }}>{b}</button>
      ))}
    </>
  );
}

function makeScope() {
  const size = [4, 5, 6][currentLevel()];
  const features = shuffle(Math.random, FEATURES).slice(0, size).map((name, i) => ({ name, must: i < 2, hours: 2 + rand(5) }));
  const sum = (list: typeof features) => list.reduce((a, f) => a + f.hours, 0);
  // room for the must-haves plus one extra, never for everything
  const extra = Math.min(...features.filter((f) => !f.must).map((f) => f.hours));
  return { features: shuffle(Math.random, features), capacity: sum(features.filter((f) => f.must)) + extra };
}

/** Cut scope: keep the must-haves, fit the hours. */
export function Scope({ live }: Props) {
  const [{ features, capacity }] = useState(makeScope);
  const [on, setOn] = useState<Set<string>>(() => new Set(features.map((f) => f.name)));
  const used = features.filter((f) => on.has(f.name)).reduce((a, f) => a + f.hours, 0);
  const ok = used <= capacity && features.every((f) => !f.must || on.has(f.name));
  return (
    <>
      <p className={`total ${used <= capacity ? 'ok' : ''}`}>{used}h of {capacity}h</p>
      {features.map((f) => (
        <button key={f.name} className={`chip wide ${on.has(f.name) ? 'on' : ''}`} data-must={f.must} data-on={on.has(f.name)} data-testid="feature" onClick={() => {
          if (!live) return;
          sfx('click');
          const next = new Set(on);
          if (!next.delete(f.name)) next.add(f.name);
          setOn(next);
        }}>{f.must ? '⭐ MUST · ' : ''}{f.name} <i>{f.hours}h</i></button>
      ))}
      <button className="btn big" data-testid="commit" disabled={!ok} onClick={() => live && win()}>Send new plan</button>
    </>
  );
}

/** git bisect: find the first bad commit with a limited number of test runs. */
export function Bisect({ live }: Props) {
  const [size] = useState(() => [6, 8, 11][currentLevel()]);
  const [bad] = useState(() => rand(size));
  const [rows] = useState(() => shuffle(Math.random, COMMITS).slice(0, size).map((msg) => ({ msg, by: pick(Math.random, AUTHORS) })));
  const [tested, setTested] = useState<Record<number, boolean>>({});
  const runs = 4 - Object.keys(tested).length;
  return (
    <>
      <p className="hint">Oldest first. Commits after the culprit are red too. 🧪 runs left: <b data-testid="runs">{runs}</b></p>
      <div className="commits">
        {rows.map((c, i) => (
          <div key={c.msg} className={tested[i] === undefined ? '' : tested[i] ? 'pass' : 'fail'} data-testid="commit-row" data-result={tested[i] === undefined ? '' : tested[i] ? 'pass' : 'fail'}>
            <span>{tested[i] === undefined ? '⚪' : tested[i] ? '🟢' : '🔴'} {c.msg} <i>@{c.by}</i></span>
            <button className="chip" data-testid="test" disabled={runs === 0 || tested[i] !== undefined} onClick={() => { if (live) { sfx('type'); setTested({ ...tested, [i]: i < bad }); } }}>🧪</button>
            <button className="chip" data-testid="revert" onClick={() => live && (i === bad ? win() : lose())}>⏪</button>
          </div>
        ))}
      </div>
      <p className="hint">One wrong revert and main stays broken.</p>
    </>
  );
}

/** Match each cable to its port. */
export function Cables({ live }: Props) {
  const [cables] = useState(() => CABLES.slice(0, [3, 4, 5][currentLevel()]));
  const [plugs] = useState(() => shuffle(Math.random, cables));
  const [ports] = useState(() => shuffle(Math.random, cables));
  const [held, setHeld] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  return (
    <>
      <div className="cables">
        <div>{plugs.map((c) => (
          <button key={c.name} className={`chip wide ${held === c.name ? 'on' : ''}`} style={{ borderColor: c.color }} disabled={done.includes(c.name)} data-testid={`plug-${c.name}`} onClick={() => { if (live) { sfx('click'); setHeld(c.name); } }}>🔌 {c.name} cable</button>
        ))}</div>
        <div>{ports.map((c) => (
          <button key={c.name} className="chip wide" style={{ borderColor: c.color }} disabled={done.includes(c.name)} data-testid={`port-${c.name}`} onClick={() => {
            if (!live || !held) return;
            if (held !== c.name) { sfx('stress'); return setHeld(null); }
            sfx('collect');
            setHeld(null);
            if (done.length + 1 === cables.length) return win();
            setDone([...done, c.name]);
          }}>{done.includes(c.name) ? '✅' : '⬛'} {c.name}</button>
        ))}</div>
      </div>
      <p className="hint">{done.length}/{cables.length} connected</p>
    </>
  );
}

/** Clap at buzzwords only. */
export function Bingo({ live }: Props) {
  const [level] = useState(currentLevel);
  const need = [3, 4, 5][level];
  const [hits, setHits] = useState(0);
  const [word, setWord] = useState({ text: 'Team…', buzz: false, n: 0 });
  const clapped = useRef(true);
  const wait = useRef(0.6);
  useLive(live, (dt) => {
    wait.current -= dt;
    if (wait.current > 0) return;
    wait.current = [1.3, 1.05, 0.9][level];
    clapped.current = false;
    const buzz = Math.random() < 0.55;
    setWord((w) => ({ text: pick(Math.random, buzz ? BUZZWORDS : PLAIN_WORDS), buzz, n: w.n + 1 }));
  });
  return (
    <>
      <p className="speech big-word" key={word.n} data-testid="word" data-buzz={word.buzz}>👑 “{word.text}”</p>
      <button className="btn big" data-testid="clap" onPointerDown={() => {
        if (!live || clapped.current) return;
        clapped.current = true;
        if (!word.buzz) { sfx('stress'); return setHits((h) => Math.max(0, h - 1)); }
        sfx('click');
        if (hits + 1 === need) return win();
        setHits(hits + 1);
      }}>👏 Clap ({hits}/{need})</button>
    </>
  );
}

/** Lights-out: every switch also flips its neighbours. */
export function Switches({ live }: Props) {
  const [size] = useState(() => [3, 4, 5][currentLevel()]);
  const flip = (lights: boolean[], i: number) => lights.map((on, n) => (Math.abs(n - i) <= 1 ? !on : on));
  const [{ start, answer }] = useState(() => {
    // scramble from the solved state, so it is always solvable
    for (;;) {
      const presses = shuffle(Math.random, [...Array(size).keys()]).slice(0, size - 2 || 1);
      const lights = presses.reduce(flip, Array<boolean>(size).fill(true));
      if (lights.some((on) => !on)) return { start: lights, answer: presses };
    }
  });
  const [lights, setLights] = useState(start);
  return (
    <>
      <div className="switches">
        {lights.map((on, i) => (
          <button key={i} className={on ? 'on' : ''} aria-label={`switch ${i + 1}`} data-testid="switch" data-solve={answer.includes(i)} onClick={() => {
            if (!live) return;
            sfx('click');
            const next = flip(lights, i);
            setLights(next);
            if (next.every(Boolean)) win();
          }}>{on ? '🟢' : '🔴'}</button>
        ))}
      </div>
      <button className="btn" onClick={() => live && setLights(start)}>↺ Reset switches</button>
    </>
  );
}

/** Catch the Decline button. */
export function Dodge({ live }: Props) {
  const [level] = useState(currentLevel);
  const need = [2, 3, 4][level];
  const [hits, setHits] = useState(0);
  const [pos, setPos] = useState({ x: 70, y: 70 });
  const wait = useRef(1.2);
  const jump = () => { setPos({ x: 10 + rand(80), y: 12 + rand(76) }); wait.current = [1.4, 1.05, 0.85][level]; };
  useLive(live, (dt) => { wait.current -= dt; if (wait.current <= 0) jump(); });
  return (
    <>
      <div className="arena">
        <button className="accept" onClick={() => live && lose()}>✅ ACCEPT (with joy)</button>
        <button className="decline" data-testid="decline" style={{ left: `${pos.x}%`, top: `${pos.y}%` }} onPointerDown={() => {
          if (!live) return;
          sfx('click');
          if (hits + 1 === need) return win();
          setHits(hits + 1);
          jump();
        }}>❌ Decline</button>
      </div>
      <p className="hint">{hits}/{need} declines</p>
    </>
  );
}

/** Keep the assertiveness meter inside the zone: not a doormat, not shouting. */
export function Meter({ live }: Props) {
  const [hold] = useState(() => [1.2, 1.6, 2.2][currentLevel()]);
  const [value, setValue] = useState(20);
  const [held, setHeld] = useState(0);
  useLive(live, (dt) => setValue((v) => Math.max(0, v - 28 * dt)));
  useLive(live, (dt) => setHeld((h) => Math.max(0, h + (value >= 55 && value <= 82 ? dt : -dt * 0.5))));
  useEffect(() => { if (held >= hold) win(); }, [held, hold]);
  return (
    <>
      <p className="speech">{value > 82 ? '🤬 Too much! HR is looking.' : value >= 55 ? '😎 “Actually, I built that.”' : '😶 “…mm-hmm, great work.”'}</p>
      <div className="track meter" data-testid="meter" data-value={Math.round(value)}>
        <div className="zone" style={{ left: '55%', width: '27%' }} />
        <div className="marker" style={{ left: `${value}%` }} />
      </div>
      <div className="progress big"><div style={{ width: `${Math.min(100, (held / hold) * 100)}%` }} /></div>
      <button className="btn big" data-testid="assert" onPointerDown={() => { if (live) { sfx('type'); setValue((v) => Math.min(100, v + 11)); } }}>🗣️ Speak up (tap tap)</button>
    </>
  );
}

/** Whack each failing test as it pops up. */
export function Whack({ live }: Props) {
  const [level] = useState(currentLevel);
  const need = [5, 7, 9][level];
  const [hits, setHits] = useState(0);
  const [at, setAt] = useState(() => rand(9));
  const wait = useRef(1.2);
  const move = () => { setAt((a) => (a + 1 + rand(8)) % 9); wait.current = [1.5, 1.15, 0.95][level]; };
  useLive(live, (dt) => { wait.current -= dt; if (wait.current <= 0) move(); });
  return (
    <>
      <div className="moles">
        {Array.from({ length: 9 }, (_, i) => (
          <button key={i} className={i === at ? 'up' : ''} aria-label={i === at ? 'failing test' : 'passing test'} data-testid={i === at ? 'mole' : undefined} onPointerDown={() => {
            if (!live || i !== at) return;
            sfx('click');
            if (hits + 1 === need) return win();
            setHits(hits + 1);
            move();
          }}>{i === at ? '❌' : '·'}</button>
        ))}
      </div>
      <p className="hint">{hits}/{need} tests fixed</p>
    </>
  );
}

const PADS = ['🔁', '🗄️', '🚦', '🧯'];

/** Watch the rollback sequence, then repeat it. */
export function Simon({ live }: Props) {
  const [seq] = useState(() => Array.from({ length: [3, 4, 5][currentLevel()] }, () => rand(4)));
  const [clock, setClock] = useState(0);
  const [n, setN] = useState(0);
  const step = Math.floor((clock - 0.4) / 0.65);
  const showing = step < seq.length;
  useLive(live && showing, (dt) => setClock((c) => c + dt));
  const lit = showing && step >= 0 && (clock - 0.4) % 0.65 < 0.45 ? seq[step] : -1;
  return (
    <>
      <p className="hint" data-testid="simon" data-seq={seq.join('')} data-ready={!showing}>{showing ? '👀 Watch…' : `Your turn: ${n}/${seq.length}`}</p>
      <div className="keys">
        {PADS.map((p, i) => (
          <button key={p} className={`key k${i} ${lit === i || !showing ? 'lit' : ''}`} data-testid={`pad${i}`} onPointerDown={() => {
            if (!live || showing) return;
            if (seq[n] !== i) { sfx('fail'); setN(0); return setClock(0); }
            sfx('type');
            if (n + 1 === seq.length) win();
            else setN(n + 1);
          }}>{p}</button>
        ))}
      </div>
    </>
  );
}

/** Argue (politely) with the delivery guy. */
export function Delivery({ live }: Props) {
  const [rounds] = useState(() => DELIVERY.map((r) => ({ ...r, options: shuffle(Math.random, [r.good, ...r.bad]) })));
  const [n, setN] = useState(0);
  const [angry, setAngry] = useState(false);
  const r = rounds[n];
  // the first line is already played when the event arrives
  useEffect(() => { if (n > 0) voice(r.clip); }, [n]);
  return (
    <>
      <p className={`speech ${angry ? 'angry' : ''}`}>{angry ? '🤬 “Aise kaun baat karta hai!”' : `😤 “${r.shout}”`}</p>
      {r.options.map((o) => (
        <button key={o} className="btn option" data-testid={o === r.good ? 'answer' : undefined} onClick={() => {
          if (!live) return;
          if (o !== r.good) { setAngry(true); return voice('dl_angry'); }
          sfx('click');
          setAngry(false);
          if (n + 1 === rounds.length) win();
          else setN(n + 1);
        }}>{o}</button>
      ))}
      <button className="chip" onClick={() => voice(r.clip)}>🔊 Say it again</button>
    </>
  );
}
