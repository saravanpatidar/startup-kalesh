/** One distinct mini-interaction per task type. */
import { useEffect, useRef, useState } from 'react';
import { currentLevel, useGame } from '../../store/gameStore';
import { useLive } from '../../hooks/useLive';
import type { MiniGameId } from '../../game/tasks/taskDefs';
import { pick, shuffle } from '../../utils/rng';
import { sfx } from '../../utils/bus';

interface Props { live: boolean }

const win = () => useGame.getState().completeTask();

/** Count mistakes; running out of lives fails the task. Harder levels give fewer. */
function useMistakes(base?: number) {
  const [limit] = useState(() => base ?? [4, 3, 2][currentLevel()]);
  const [n, setN] = useState(0);
  const [shake, setShake] = useState(0);
  return {
    n, limit, shake,
    miss() {
      const next = n + 1;
      setN(next);
      setShake(shake + 1);
      useGame.getState().mistake();
      if (next >= limit) useGame.getState().failTask('Too many mistakes.');
    },
  };
}
const Lives = ({ m }: { m: ReturnType<typeof useMistakes> }) => (
  <div className="lives">{'❤️'.repeat(Math.max(0, m.limit - m.n))}{'🖤'.repeat(Math.min(m.n, m.limit))}</div>
);

const SNIPPET = ['if (user', '?.token) {', ' await', ' login(user);', '} else {', ' toast("oops");', '}', ' // ship it'];

function Sequence({ live }: Props) {
  const [keys] = useState(() => Array.from({ length: [4, 9, 13][currentLevel()] }, () => Math.floor(Math.random() * 4)));
  const [i, setI] = useState(0);
  const m = useMistakes();
  const press = (k: number) => {
    if (!live) return;
    if (k !== keys[i]) return m.miss();
    sfx('type');
    if (i + 1 === keys.length) win();
    else setI(i + 1);
  };
  const ref = useRef(press);
  ref.current = press;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = ['1', '2', '3', '4'].indexOf(e.key);
      if (k >= 0 && !e.repeat) ref.current(k);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  return (
    <>
      <pre className="code">{SNIPPET.slice(0, Math.round((i / keys.length) * SNIPPET.length)).join('') || ' '}<span className="caret">▌</span></pre>
      <div className="keys">
        {[0, 1, 2, 3].map((k) => (
          <button key={k} className={`key k${k} ${keys[i] === k ? 'lit' : ''}`} onPointerDown={() => press(k)} data-testid={keys[i] === k ? 'lit' : undefined}>{k + 1}</button>
        ))}
      </div>
      <p className="hint">{i}/{keys.length}</p>
      <Lives m={m} />
    </>
  );
}

const PRS = [
  { lines: ['const users = await db.getUsers();', 'for (const u of users) {', '  await db.deleteUser(u.id);', '}', 'log("fetched users");'], bad: 2 },
  { lines: ['function pay(amount) {', '  if (amount <= 0) return;', '  gateway.charge(amount);', '  gateway.charge(amount);', '}'], bad: 3 },
  { lines: ['const KEY = process.env.KEY;', 'const PROD_PASSWORD = "admin123";', 'connect(KEY);', 'log("connected");'], bad: 1 },
  { lines: ['let retries = 0;', 'while (retries < 5) {', '  sendEmail(allCustomers);', '}', 'retries = 0;'], bad: 2 },
  { lines: ['const total = sum(cart);', 'const tax = total * 0.18;', 'return total - total;', '// TODO: celebrate'], bad: 2 },
];

function SpotBug({ live }: Props) {
  const [rounds] = useState(() => shuffle(Math.random, PRS).slice(0, [1, 2, 3][currentLevel()]));
  const [r, setR] = useState(0);
  const m = useMistakes();
  const pr = rounds[r];
  return (
    <>
      <p className="hint">PR {r + 1} of {rounds.length}: which line breaks prod?</p>
      <div className="code lines">
        {pr.lines.map((l, i) => (
          <button key={`${r}-${i}`} data-testid={i === pr.bad ? 'answer' : undefined} onClick={() => {
            if (!live) return;
            if (i !== pr.bad) return m.miss();
            sfx('click');
            if (r + 1 === rounds.length) win();
            else setR(r + 1);
          }}><i>{i + 1}</i>{l}</button>
        ))}
      </div>
      <Lives m={m} />
    </>
  );
}

function Timing({ live }: Props) {
  const [hits, setHits] = useState(0);
  const [zone, setZone] = useState(() => 0.2 + Math.random() * 0.4);
  const marker = useRef<HTMLDivElement>(null);
  const t = useRef(0);
  const pos = useRef(0);
  const m = useMistakes();
  const [level] = useState(currentLevel);
  const need = [2, 3, 4][level];
  const width = [0.3, 0.23, 0.19][level] - hits * 0.02;
  useLive(live, (dt) => {
    t.current += dt * ([1.8, 2.3, 2.7][level] + hits * 0.4);
    pos.current = (Math.sin(t.current) + 1) / 2;
    if (marker.current) marker.current.style.left = `${pos.current * 100}%`;
  });
  const updates = ['“Yesterday: meetings. Today: meetings.”', '“No blockers” (the biggest blocker).', '“I’ll take that offline.”', '“Almost done, just testing.”'];
  return (
    <>
      <p className="speech">{updates[hits % updates.length]}</p>
      <div className="track">
        <div className="zone" style={{ left: `${zone * 100}%`, width: `${width * 100}%` }} data-zone={`${zone},${zone + width}`} />
        <div className="marker" ref={marker} />
      </div>
      <button className="btn big" data-testid="nod" onPointerDown={() => {
        if (!live) return;
        if (pos.current < zone - 0.015 || pos.current > zone + width + 0.015) return m.miss();
        sfx('click');
        if (hits + 1 === need) return win();
        setHits(hits + 1);
        setZone(0.1 + Math.random() * 0.65);
      }}>🙂 Nod ({hits}/{need})</button>
      <Lives m={m} />
    </>
  );
}

const STEPS = ['Run tests', 'Build', 'Backup DB', 'Deploy', 'Pray'];

function Checklist({ live }: Props) {
  const [level] = useState(currentLevel);
  const [steps] = useState(() => (level === 2 ? ['Run tests', 'Build', 'Backup DB', 'Tell QA', 'Deploy', 'Pray'] : level === 0 ? ['Build', 'Backup DB', 'Deploy', 'Pray'] : STEPS));
  const [buttons] = useState(() => shuffle(Math.random, steps));
  const [i, setI] = useState(0);
  const [memory, setMemory] = useState([99, 3, 2.2][level]);
  const hidden = memory <= 0;
  useLive(live && !hidden && level > 0, (dt) => setMemory((t) => t - dt));
  const m = useMistakes();
  return (
    <>
      <div className="pipeline">
        {steps.map((s, n) => <span key={s} className={n < i ? 'done' : n === i ? 'next' : ''}>{n + 1}. {hidden && n >= i ? '???' : s}</span>)}
      </div>
      {level > 0 && !hidden && <p className="hint">Memorise the order…</p>}
      <div className="grid2">
        {buttons.map((b) => (
          <button key={b} className="btn" disabled={steps.indexOf(b) < i} data-testid={steps[i] === b ? 'answer' : undefined} onClick={() => {
            if (!live) return;
            if (steps[i] !== b) { setI(0); return m.miss(); }
            sfx('type');
            if (i + 1 === steps.length) win();
            else setI(i + 1);
          }}>{b}</button>
        ))}
      </div>
      <Lives m={m} />
    </>
  );
}

const offset = () => (Math.random() < 0.5 ? -1 : 1) * (18 + Math.floor(Math.random() * 28));

function Align({ live }: Props) {
  const [x, setX] = useState(() => 50 + offset());
  const [y, setY] = useState(() => 50 + offset());
  const m = useMistakes();
  const [tolerance] = useState(() => [7, 4, 2][currentLevel()]);
  const ok = Math.abs(x - 50) <= tolerance && Math.abs(y - 50) <= tolerance;
  return (
    <>
      <div className="canvas-css">
        <div className="target" />
        <div className={`div-box ${ok ? 'ok' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>div</div>
      </div>
      <label className="slider">margin-left<input type="range" min={0} max={100} value={x} onChange={(e) => live && setX(+e.target.value)} data-testid="x" /></label>
      <label className="slider">margin-top<input type="range" min={0} max={100} value={y} onChange={(e) => live && setY(+e.target.value)} data-testid="y" /></label>
      <button className="btn big" data-testid="commit" onClick={() => live && (ok ? win() : m.miss())}>git commit -m "centered"</button>
      <Lives m={m} />
    </>
  );
}

const FIELDS = { Status: ['To Do', 'In Progress', 'In Review', 'Done'], Priority: ['Low', 'Medium', 'High', 'URGENT'], 'Story points': ['1', '3', '5', '13'], Assignee: ['Nobody', 'You', 'Ravi', 'Intern'] };
type Field = keyof typeof FIELDS;

function Ticket({ live }: Props) {
  const [names] = useState(() => (Object.keys(FIELDS) as Field[]).slice(0, [2, 3, 4][currentLevel()]));
  const [want] = useState(() => Object.fromEntries(names.map((f) => [f, pick(Math.random, FIELDS[f].slice(1))])) as Record<Field, string>);
  const [have, setHave] = useState(() => Object.fromEntries(names.map((f) => [f, FIELDS[f][0]])) as Record<Field, string>);
  const m = useMistakes();
  return (
    <>
      <p className="speech">👔 “Set {names.map((f, i) => <span key={f}>{i > 0 && ', '}{f.toLowerCase()} <b>{want[f]}</b></span>)}.”</p>
      {names.map((f) => (
        <div key={f} className="field">
          <span>{f}</span>
          <div>
            {FIELDS[f].map((v) => (
              <button key={v} className={`chip ${have[f] === v ? 'on' : ''}`} data-testid={want[f] === v ? 'answer' : undefined} onClick={() => { if (live) { sfx('click'); setHave({ ...have, [f]: v }); } }}>{v}</button>
            ))}
          </div>
        </div>
      ))}
      <button className="btn big" data-testid="commit" onClick={() => live && (names.every((f) => have[f] === want[f]) ? win() : m.miss())}>Save ticket</button>
      <Lives m={m} />
    </>
  );
}

const CLIENT = [
  { msg: 'The button is blue. I wanted a MORE blue blue.', good: 'Absolutely. I’ll share two shades for you to choose.', bad: ['Blue is blue, sir.', 'Please learn what colours are.'] },
  { msg: 'Can you add AI? Just a little. By tonight.', good: 'Happy to scope it. Let’s agree what “AI” should do first.', bad: ['Done! (it is an if-else)', 'lol no'] },
  { msg: 'The site is slow on my 2009 phone.', good: 'Thanks for flagging. We’ll test that device and report back.', bad: ['Buy a new phone.', 'Works on my machine.'] },
  { msg: 'This is not what I asked for. I never asked for anything.', good: 'Understood. Can we jot down the requirements together?', bad: ['Exactly, so we built nothing.', 'You asked. I have screenshots. FIGHT ME.'] },
  { msg: 'Why does the invoice say “extra changes”?', good: 'Let me walk you through each change you approved.', bad: ['Because you are extra.', 'Ask accounts, not my problem.'] },
];

function Reply({ live }: Props) {
  const [rounds] = useState(() => shuffle(Math.random, CLIENT).slice(0, [1, 2, 3][currentLevel()]).map((c) => ({ ...c, options: shuffle(Math.random, [c.good, ...c.bad]) })));
  const [r, setR] = useState(0);
  const m = useMistakes(2);

  const c = rounds[r];
  return (
    <>
      <p className="speech">🧔 Client: “{c.msg}”</p>
      {c.options.map((o) => (
        <button key={o} className="btn option" data-testid={o === c.good ? 'answer' : undefined} onClick={() => {
          if (!live) return;
          if (o !== c.good) return m.miss();
          sfx('type');
          if (r + 1 === rounds.length) win();
          else setR(r + 1);
        }}>{o}</button>
      ))}
      <Lives m={m} />
    </>
  );
}

function makeTable(size: number) {
  const bad = Math.floor(Math.random() * size);
  const junk = pick(Math.random, ['NULL', 'NaN', 'undefined', '[object]', '-1']);
  const names = ['asha', 'ravi', 'meena', 'kabir', 'zoya', 'arjun', 'neha', 'dev'];
  return { bad, cells: Array.from({ length: size }, (_, i) => (i === bad ? junk : [`#${1040 + i * 7}`, pick(Math.random, names), `₹${(2 + Math.floor(Math.random() * 90)) * 100}`][i % 3])) };
}

function FindRow({ live }: Props) {
  const [tables] = useState(() => {
    const level = currentLevel();
    return Array.from({ length: [1, 3, 4][level] }, () => makeTable([9, 12, 15][level]));
  });
  const [r, setR] = useState(0);
  const m = useMistakes();
  return (
    <>
      <p className="hint">SELECT * FROM chaos; (table {r + 1}/{tables.length})</p>
      <div className="table">
        <b>id</b><b>name</b><b>amount</b>
        {tables[r].cells.map((c, i) => (
          <button key={`${r}-${i}`} data-testid={i === tables[r].bad ? 'answer' : undefined} onClick={() => {
            if (!live) return;
            if (i !== tables[r].bad) return m.miss();
            sfx('type');
            if (r === tables.length - 1) win();
            else setR(r + 1);
          }}>{c}</button>
        ))}
      </div>
      <Lives m={m} />
    </>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function Timesheet({ live }: Props) {
  const [hours, setHours] = useState(() => DAYS.map(() => 6 + Math.floor(Math.random() * 3)));
  // Chill mode: just three taps away from the answer
  const [target] = useState(() => [hours.reduce((a, b) => a + b, 0) + 3, 45, 44 + Math.floor(Math.random() * 5)][currentLevel()]);
  const m = useMistakes();
  const total = hours.reduce((a, b) => a + b, 0);
  const change = (i: number, by: number) => {
    if (!live) return;
    sfx('click');
    setHours(hours.map((h, n) => (n === i ? Math.max(0, Math.min(16, h + by)) : h)));
  };
  return (
    <>
      <div className="days">
        {DAYS.map((d, i) => (
          <div key={d}>
            <span>{d}</span>
            <button className="chip" data-testid={`plus${i}`} onClick={() => change(i, 1)}>＋</button>
            <b>{hours[i]}h</b>
            <button className="chip" data-testid={`minus${i}`} onClick={() => change(i, -1)}>－</button>
          </div>
        ))}
      </div>
      <p className={`total ${total === target ? 'ok' : ''}`} data-testid="total" data-target={target}>{total} / {target} hours</p>
      <button className="btn big" data-testid="commit" onClick={() => live && (total === target ? win() : m.miss())}>Submit to HR</button>
      <Lives m={m} />
    </>
  );
}

export const MINIGAMES: Record<MiniGameId, (p: Props) => React.JSX.Element> = {
  sequence: Sequence, spotBug: SpotBug, timing: Timing, checklist: Checklist, align: Align,
  ticket: Ticket, reply: Reply, findRow: FindRow, timesheet: Timesheet,
};
