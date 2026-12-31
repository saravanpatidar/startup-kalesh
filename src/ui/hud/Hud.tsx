import { useEffect, useRef, useState } from 'react';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settingsStore';
import { CONFIG } from '../../game/systems/config';
import { taskById } from '../../game/tasks/taskDefs';
import { EVENTS } from '../../game/events/eventDefs';
import { STATIONS } from '../../game/environment/layout';
import { CHARACTERS } from '../../game/player/characters';
import { DIFFICULTIES } from '../../game/systems/difficulty';
import { goalById } from '../../game/systems/daily';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Stat bar that flashes and shows a floating delta on big changes. */
function Bar({ label, value, kind }: { label: string; value: number; kind: 'energy' | 'stress' }) {
  const prev = useRef(value);
  const [pop, setPop] = useState<{ delta: number; key: number } | null>(null);
  useEffect(() => {
    const delta = value - prev.current;
    prev.current = value;
    if (Math.abs(delta) >= 2) setPop({ delta: Math.round(delta), key: performance.now() });
  }, [value]);
  const danger = kind === 'energy' ? value < 25 : value > 75;
  const good = pop && (kind === 'energy' ? pop.delta > 0 : pop.delta < 0);
  return (
    <div className={`bar ${kind} ${danger ? 'danger' : ''}`} data-testid={kind}>
      <label><span>{label}</span><b>{Math.round(value)}</b></label>
      <div className="track-bar"><div style={{ width: `${value}%` }} /></div>
      {pop && <em key={pop.key} className={good ? 'good' : 'bad'}>{pop.delta > 0 ? '+' : ''}{pop.delta}</em>}
    </div>
  );
}

export function Hud() {
  const s = useGame();
  const muted = useSettings((x) => x.muted);
  const update = useSettings((x) => x.update);
  const left = CONFIG.shiftSeconds - s.elapsed;
  const overtime = left <= CONFIG.overtimeSeconds;
  const ev = s.event;
  const station = s.near ? STATIONS[s.near] : null;
  const def = ev ? EVENTS[ev.id] : null;
  const who = CHARACTERS[s.character];
  const ready = s.abilityCooldown <= 0;

  let prompt = '';
  if (station && !s.active && ev?.phase !== 'popup') {
    if (def && def.station === s.near) prompt = def.id === 'prodDown' ? 'RESTART SERVER' : 'HANDLE IT';
    else if (s.near === 'coffee') prompt = s.coffeeCooldown > 0 ? `Brewing ${Math.ceil(s.coffeeCooldown)}s` : 'Drink coffee';
    else {
      const q = s.queue.find((t) => taskById(t.defId).station === s.near);
      if (q) prompt = taskById(q.defId).name;
    }
  }
  const coarse = matchMedia('(pointer: coarse)').matches;

  // one plain sentence saying what to do right now
  const act = coarse ? 'tap ✋' : 'press E';
  const nextTask = s.queue[0] && taskById(s.queue[0].defId);
  const todo = prompt && s.near ? `${act[0].toUpperCase()}${act.slice(1)} now: ${prompt}`
    : nextTask ? `Follow the yellow arrow to ${STATIONS[nextTask.station].label}, then ${act}`
      : 'Nothing to do. Breathe. A new task is coming.';

  return (
    <div className={`hud ${s.difficulty === 'easy' ? 'simple' : ''}`}>
      {def && def.effect !== 'none' && <div className={`fx ${def.effect}`} />}
      {s.headphonesLeft > 0 && <div className="chill" />}

      <div className="bars">
        <Bar label="⚡ Energy" value={s.energy} kind="energy" />
        <Bar label="🔥 Stress" value={s.stress} kind="stress" />
      </div>

      <div className={`clock ${overtime ? 'over' : ''}`}>
        <b data-testid="timer">{clock(Math.ceil(left))}</b>
        <span>{overtime ? 'OVERTIME' : 'SHIFT'}</span>
      </div>

      <div className="stats">
        <div><span>Score</span><b data-testid="score">{s.score}</b></div>
        <div className="extra"><span>Salary</span><b>₹{s.salary.toLocaleString('en-IN')}</b></div>
        <div className="extra"><span>✅ Tasks</span><b>{s.tasksDone}</b></div>
        <div className="extra" title={`${s.openBugs} unresolved`}><span>🐞 Bugs</span><b>{s.bugsCreated}{s.openBugs > 0 && <small> ({s.openBugs} open)</small>}</b></div>
        <div className="run" data-testid="run"><span>{who.icon} {s.daily ? '📆 Daily' : DIFFICULTIES[s.difficulty].name}</span></div>
        {s.daily && <div className="goal">🎯 {goalById(s.daily.goal).text}</div>}
      </div>

      {s.combo > 1 && <div key={s.combo} className="combo" data-testid="combo">COMBO ×{s.combo}</div>}

      <div className="corner">
        <button aria-label="Toggle sound" onClick={() => update({ muted: !muted })}>{muted ? '🔇' : '🔊'}</button>
        <button aria-label="Pause" data-testid="pause" onClick={() => s.setPaused(true)}>⏸</button>
      </div>

      <div className="tasks" data-testid="tasks">
        {s.queue.map((q, i) => {
          const def = taskById(q.defId);
          const activeHere = s.active?.uid === q.uid;
          const frac = activeHere ? s.active!.timeLeft / s.active!.timeMax : q.patience / q.patienceMax;
          return (
            <div key={q.uid} className={`task ${i === 0 ? 'current' : ''} ${frac < 0.3 ? 'urgent' : ''}`}>
              <small>{i === 0 ? 'CURRENT TASK' : 'NEXT'} {'★'.repeat(def.difficulty)}</small>
              <b>{def.name}</b>
              <span>{STATIONS[def.station].icon} {STATIONS[def.station].label}{activeHere ? ' · working…' : ''}</span>
              <div className="progress"><div style={{ width: `${Math.max(0, frac * 100)}%` }} /></div>
            </div>
          );
        })}
        {!s.queue.length && <div className="task"><b>Inbox zero 🎉</b><span>Enjoy it for 2 seconds.</span></div>}
      </div>

      {ev && def && ev.phase === 'alert' && (
        <div className={`warning ${def.effect}`} data-testid="warning">
          <b>{def.icon} {def.title}</b>
          <span>{def.blurb}{def.station ? ` ${Math.ceil(ev.timeLeft)}s` : ''}</span>
        </div>
      )}

      {!s.active && !ev && <div className="todo" data-testid="todo">👉 {todo}</div>}

      {s.say && !ev && !s.active && <div className="say" data-testid="say">{who.icon} “{s.say.text}”</div>}

      <div className="toasts">{s.toasts.map((t) => <div key={t.uid} className={t.tone}>{t.text}</div>)}</div>

      {s.headphonesLeft > 0 && <div className="buff">🎧 {Math.ceil(s.headphonesLeft)}s</div>}

      <div className="actions">
        <button
          className={`ability ${ready ? 'ready' : ''}`} data-testid="ability" disabled={!ready} onClick={s.useAbility}
          title={who.ability.description} style={{ ['--cool' as string]: `${(s.abilityCooldown / who.ability.cooldown) * 100}%` }}
        >
          {who.ability.icon}<small>{ready ? `${who.ability.name}${coarse ? '' : ' [F]'}` : `${Math.ceil(s.abilityCooldown)}s`}</small>
        </button>
        {s.stackCharges > 0 && (
          <button className="stack" data-testid="stack" onClick={s.useStack}>📚<small>StackOverflow ×{s.stackCharges}{coarse ? '' : ' [Q]'}</small></button>
        )}
        <button className={`use ${prompt ? 'ready' : ''}`} data-testid="interact" disabled={!prompt} onClick={s.interact}>
          {coarse ? '✋' : 'E'}<small>{prompt || 'Interact'}</small>
        </button>
      </div>
    </div>
  );
}
