import { useEffect, useState } from 'react';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settingsStore';
import { performanceTitle, resultMessage, sendOff } from '../../game/systems/scoring';
import { CHARACTERS, CHARACTER_IDS } from '../../game/player/characters';
import { DIFFICULTIES, DIFFICULTY_IDS } from '../../game/systems/difficulty';
import { ACHIEVEMENTS } from '../../game/systems/achievements';
import { dailyChallenge, goalById } from '../../game/systems/daily';
import { modifierById } from '../../game/systems/modifiers';
import { bestFor, bestKey, profile, submit, type Record_ } from '../../utils/leaderboard';
import { copyText, downloadCard, nativeShare, shareText } from '../../utils/share';
import { unlockAudio } from '../../audio/sound';
import { sfx } from '../../utils/bus';

function play() {
  unlockAudio();
  const { difficulty, character } = useSettings.getState();
  useGame.getState().start({ difficulty, character });
}
function playDaily() {
  unlockAudio();
  useGame.getState().start({ daily: true });
}
function again() {
  unlockAudio();
  useGame.getState().restart();
}
const click = (fn: () => void) => () => { unlockAudio(); sfx('click'); fn(); };

function HowTo({ onBack }: { onBack: () => void }) {
  return (
    <div className="panel wide">
      <h2>How to Play</h2>
      <p>You are a new <b>Junior Developer</b>. Survive one 2-minute shift.</p>
      <ul>
        <li><b>Move:</b> WASD / arrows, or the on-screen joystick. Drag the office to rotate the camera, scroll or pinch to zoom.</li>
        <li><b>Work:</b> follow the yellow arrow to a glowing station and press <b>E</b> (or tap ✋). Each task is its own mini-game.</li>
        <li><b>Chaos:</b> Production Down, Client Calls, Merge Conflicts, HR Emails and your Manager. Handle them fast.</li>
        <li><b>⚡ Energy</b> hits 0 and you pass out. <b>🔥 Stress</b> hits 100 and you burn out.</li>
        <li><b>☕ Coffee</b> +20 energy. <b>📚 StackOverflow</b> (Q) solves a bug task or closes an open bug. <b>🎧 Headphones</b> soften chaos.</li>
        <li>Open 🐞 bugs add stress every second. The last 30 seconds are overtime.</li>
        <li><b>F</b> uses your character’s ability.</li>
        <li><b>Combo:</b> clean tasks and events in a row score more; a mistake resets it. Finishing fast adds a bonus.</li>
        <li><b>Esc</b> pauses.</li>
      </ul>
      <button className="btn big" onClick={click(onBack)}>Got it</button>
    </div>
  );
}

function SettingsPanel({ onBack }: { onBack: () => void }) {
  const s = useSettings();
  return (
    <div className="panel">
      <h2>Settings</h2>
      <label className="toggle">Sound<input type="checkbox" checked={!s.muted} onChange={(e) => s.update({ muted: !e.target.checked })} /></label>
      <label className="slider">Effects volume<input type="range" min={0} max={1} step={0.05} value={s.sfxVolume} onChange={(e) => s.update({ sfxVolume: +e.target.value })} onPointerUp={() => { unlockAudio(); sfx('success'); }} /></label>
      <label className="slider">Music volume<input type="range" min={0} max={1} step={0.05} value={s.musicVolume} onChange={(e) => s.update({ musicVolume: +e.target.value })} /></label>
      <label className="toggle">Shadows<input type="checkbox" checked={s.shadows} onChange={(e) => s.update({ shadows: e.target.checked })} /></label>
      <label className="toggle">Screen shake<input type="checkbox" checked={s.shake} onChange={(e) => s.update({ shake: e.target.checked })} /></label>
      <button className="btn big" onClick={click(onBack)}>Back</button>
    </div>
  );
}

function CharacterSelect({ onBack }: { onBack: () => void }) {
  const { character, update } = useSettings();
  const c = CHARACTERS[character];
  return (
    <div className="panel wide">
      <h2>Choose your employee</h2>
      <div className="roster">
        {CHARACTER_IDS.map((id) => (
          <button key={id} data-testid={`char-${id}`} aria-pressed={id === character} className={id === character ? 'on' : ''} style={{ ['--tone' as string]: CHARACTERS[id].look.shirt }} onClick={click(() => update({ character: id }))}>
            <span>{CHARACTERS[id].icon}</span>{CHARACTERS[id].name}
          </button>
        ))}
      </div>
      <div className="char-card" key={c.id} data-testid="char-card">
        <p><i>“{c.lines.start}”</i></p>
        <p>👍 {c.strength}</p>
        <p>👎 {c.weakness}</p>
        <p>{c.ability.icon} <b>{c.ability.name}</b>: {c.ability.description}</p>
        <p className="meters">
          Speed {'●'.repeat(c.moveSpeed > 5 ? 3 : c.moveSpeed > 4 ? 2 : 1)} · Bug risk {'●'.repeat(c.bugChance > 0.4 ? 3 : c.bugChance > 0.15 ? 2 : 1)}
        </p>
      </div>
      <button className="btn big" data-testid="char-done" onClick={click(onBack)}>Done</button>
    </div>
  );
}

function Achievements({ onBack }: { onBack: () => void }) {
  const p = profile();
  return (
    <div className="panel wide">
      <h2>🏆 Achievements {p.achievements.length}/{ACHIEVEMENTS.length}</h2>
      <div className="achievements">
        {ACHIEVEMENTS.map((a) => (
          <div key={a.id} className={p.achievements.includes(a.id) ? 'got' : ''}>
            <span>{p.achievements.includes(a.id) ? a.icon : '🔒'}</span>
            <b>{a.name}</b><small>{a.how}</small>
          </div>
        ))}
      </div>
      <button className="btn big" onClick={click(onBack)}>Back</button>
    </div>
  );
}

function Daily({ onBack }: { onBack: () => void }) {
  const day = dailyChallenge();
  const c = CHARACTERS[day.character];
  const best = bestFor(`daily-${day.key}`);
  return (
    <div className="panel">
      <h2>📆 Daily Challenge</h2>
      <p>Same tasks, chaos and rules for everyone today.</p>
      <div className="char-card">
        <p>{c.icon} <b>{c.name}</b></p>
        <p>💼 Normal difficulty</p>
        <p>🗓️ {modifierById(day.modifier).name}</p>
        <p>🎯 {goalById(day.goal).text} and survive (+500)</p>
      </div>
      {best > 0 && <p className="best">Today’s best: {best}</p>}
      <button className="btn play" data-testid="daily-play" onClick={playDaily}>▶ PLAY</button>
      <button className="btn big" onClick={click(onBack)}>Back</button>
    </div>
  );
}

type View = 'menu' | 'how' | 'settings' | 'characters' | 'achievements' | 'daily';

export function StartScreen() {
  const [view, setView] = useState<View>('menu');
  const { muted, update, difficulty, character } = useSettings();
  const best = bestFor(difficulty);
  const back = () => setView('menu');
  return (
    <div className="screen start">
      {view === 'how' && <HowTo onBack={back} />}
      {view === 'settings' && <SettingsPanel onBack={back} />}
      {view === 'characters' && <CharacterSelect onBack={back} />}
      {view === 'achievements' && <Achievements onBack={back} />}
      {view === 'daily' && <Daily onBack={back} />}
      {view === 'menu' && (
        <div className="menu">
          <h1><span>STARTUP</span><span>KALESH</span></h1>
          <p className="tagline">One Sprint. 100 Bugs. Zero Sleep.</p>
          <div className="segmented" role="group" aria-label="Difficulty">
            {DIFFICULTY_IDS.map((id) => (
              <button key={id} data-testid={`diff-${id}`} aria-pressed={id === difficulty} className={id === difficulty ? 'on' : ''} onClick={click(() => update({ difficulty: id }))}>
                {DIFFICULTIES[id].icon} {DIFFICULTIES[id].name}
              </button>
            ))}
          </div>
          <p className="blurb">{DIFFICULTIES[difficulty].blurb}</p>
          <button className="btn play" data-testid="play" onClick={play}>▶ PLAY</button>
          <div className="row">
            <button className="btn" data-testid="pick-character" onClick={click(() => setView('characters'))}>{CHARACTERS[character].icon} {CHARACTERS[character].name} ▸</button>
            <button className="btn" data-testid="daily" onClick={click(() => setView('daily'))}>📆 Daily</button>
            <button className="btn" data-testid="achievements" onClick={click(() => setView('achievements'))}>🏆 Achievements</button>
          </div>
          <div className="row">
            <button className="btn" onClick={click(() => setView('how'))}>How to Play</button>
            <button className="btn" onClick={click(() => setView('settings'))}>Settings</button>
            <button className="btn" data-testid="mute-toggle" onClick={click(() => update({ muted: !muted }))}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
          </div>
          {best > 0 && <p className="best">🏆 {DIFFICULTIES[difficulty].name} best: {best}</p>}
        </div>
      )}
    </div>
  );
}

export function PauseMenu() {
  const [settings, setSettings] = useState(false);
  const g = useGame();
  return (
    <div className="screen dim" data-testid="pause-menu">
      {settings ? <SettingsPanel onBack={() => setSettings(false)} /> : (
        <div className="panel">
          <h2>⏸ Chai Break</h2>
          <p>The bugs will wait. They always do.</p>
          <button className="btn big" data-testid="resume" onClick={click(() => g.setPaused(false))}>Resume</button>
          <button className="btn big" onClick={click(() => g.restart())}>Restart shift</button>
          <button className="btn big" onClick={click(() => setSettings(true))}>Settings</button>
          <button className="btn big" onClick={click(() => g.quit())}>Quit to menu</button>
        </div>
      )}
    </div>
  );
}

/** Numbers that roll up to their value. */
function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const started = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - started) / 900);
      setN(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <>{n}</>;
}

/** CSS-only confetti (or falling paperwork when you lose). */
function Rain({ won }: { won: boolean }) {
  return (
    <div className="rain" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.25}s`, animationDuration: `${2.4 + (i % 5) * 0.4}s`, background: won ? ['#ffd166', '#80ed99', '#4cc9f0', '#f72585'][i % 4] : undefined }}>
          {won ? '' : ['📄', '🐞', '📧'][i % 3]}
        </i>
      ))}
    </div>
  );
}

// a result is saved once, even if React mounts the screen twice
const saved = new WeakMap<object, Record_>();

export function ResultsScreen() {
  const r = useGame((s) => s.result)!;
  const seed = useGame((s) => s.seed);
  const [record] = useState(() => {
    let rec = saved.get(r);
    if (!rec) saved.set(r, (rec = submit(r)));
    return rec;
  });
  const [copied, setCopied] = useState(false);
  const won = r.outcome === 'victory';
  const earned = record.unlocked.map((a) => `${a.icon} ${a.name}`);
  return (
    <div className={`screen dim results ${won ? 'won' : 'lost'}`} data-testid="results" data-outcome={r.outcome}>
      <Rain won={won} />
      <div className="panel wide">
        <h2 className={won ? 'win' : 'lose'}>{won ? 'YOU SURVIVED THE SHIFT!' : r.outcome === 'burnout' ? 'BURNOUT!' : 'OUT OF ENERGY!'}</h2>
        <p className="message">{resultMessage(r, Math.abs(seed))}</p>
        <p className="sendoff">{CHARACTERS[r.character].icon} “{sendOff(r)}”</p>
        <div className="title-card">🎖️ {performanceTitle(r)}</div>
        <dl>
          <dt>Tasks completed</dt><dd>{r.tasksDone}</dd>
          <dt>Bugs created</dt><dd>{r.bugsCreated}</dd>
          <dt>Stress level</dt><dd>{r.stress}%</dd>
          <dt>Energy remaining</dt><dd>{r.energy}%</dd>
          <dt>Chaos handled</dt><dd>{r.eventsWon}/{r.eventsWon + r.eventsLost}</dd>
          <dt>Best combo</dt><dd>×{r.maxCombo}</dd>
          <dt>Salary</dt><dd>₹{r.salary.toLocaleString('en-IN')}</dd>
          {r.daily && <><dt>Daily goal</dt><dd>{r.goalMet ? '✅ met' : '❌ missed'}</dd></>}
          <dt className="final">Final score</dt><dd className="final" data-testid="final-score" data-score={r.score}><CountUp to={r.score} /></dd>
        </dl>
        <p className="best">{record.isNew ? '🏆 New personal best!' : `🏆 ${r.daily ? 'Today’s' : DIFFICULTIES[r.difficulty].name} best: ${bestFor(bestKey(r))}`}</p>
        {earned.length > 0 && <div className="badges" data-testid="unlocked"><b>Unlocked</b>{earned.map((b) => <span key={b}>{b}</span>)}</div>}
        <button className="btn play" data-testid="again" onClick={again}>↻ Play Again</button>
        <div className="row">
          <button className="btn" data-testid="copy" onClick={click(async () => setCopied(await copyText(shareText(r))))}>{copied ? '✅ Copied!' : '📋 Copy result'}</button>
          <button className="btn" data-testid="download" onClick={click(() => downloadCard(r, earned))}>🖼️ Save card</button>
          {'share' in navigator && <button className="btn" onClick={click(() => void nativeShare(r, earned))}>📤 Share</button>}
          <button className="btn" onClick={click(() => useGame.getState().quit())}>Menu</button>
        </div>
      </div>
    </div>
  );
}
