// One complete 2-minute shift with real input: walks with WASD, presses E, plays
// every mini-game and event that comes up. Nothing in the game state is edited.
import { start } from './browser.mjs';
import { solveEvent, solveTask } from './solvers.mjs';

const { page, errors, close } = await start();
const difficulty = process.env.DIFFICULTY || 'normal';
await page.locator(`[data-testid="diff-${difficulty}"]`).click();
await page.locator('[data-testid="play"]').click();
// report any chaos event the player loses, and where they were at the time
page.on('console', (m) => m.text().startsWith('LOST') && console.log('  ' + m.text()));
await page.evaluate(() => window.__kalesh.useGame.subscribe((s, prev) => {
  if (s.eventsLost <= prev.eventsLost) return;
  const p = window.__kalesh.world.player;
  console.log(`LOST ${prev.event.id} (${prev.event.phase}) at ${s.elapsed.toFixed(0)}s, player ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
}));

// waypoints come from the same A* the manager uses
const route = (station) => page.evaluate(async (id) => {
  const [{ findPath }, l] = await Promise.all([import('/src/game/physics/collision.ts'), import('/src/game/environment/layout.ts')]);
  return findPath(window.__kalesh.world.player, l.STATIONS[id].spot, l.PLAYER_RADIUS + 0.06, l.OBSTACLES);
}, station);

const held = new Set();
async function steer(keys) {
  for (const k of [...held]) if (!keys.includes(k)) { await page.keyboard.up(k); held.delete(k); }
  for (const k of keys) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
}
const snapshot = () => page.evaluate(async () => {
  const { EVENTS } = await import('/src/game/events/eventDefs.ts');
  const s = window.__kalesh.useGame.getState();
  const taskStation = { login: 'desk', review: 'desk', css: 'desk', standup: 'meeting', client: 'meeting', deploy: 'server', db: 'server', jira: 'board', timesheet: 'hr' };
  return {
    screen: s.screen, outcome: s.outcome, elapsed: s.elapsed, energy: s.energy, stress: s.stress, near: s.near,
    event: s.event && { id: s.event.id, phase: s.event.phase, station: EVENTS[s.event.id].station }, active: !!s.active, coffee: s.coffeeCooldown,
    stack: s.stackCharges, bugs: s.openBugs,
    next: s.queue[0] && taskStation[s.queue[0].defId], stations: s.queue.map((q) => taskStation[q.defId]),
  };
});

let shot = false;
let goal = null;
let path = [];
for (;;) {
  const s = await snapshot();
  if (s.screen === 'results') break;
  try {
    if (s.outcome) { await steer([]); await page.waitForTimeout(300); continue; }
    if (!shot && s.elapsed > 45) { shot = true; await page.screenshot({ path: 'tests/shots/05-midgame.png' }); }
    if (await page.locator('[data-testid="event-modal"]').count()) {
      await steer([]);
      const before = await page.evaluate(() => window.__kalesh.useGame.getState().eventsWon);
      const id = await solveEvent(page);
      await page.waitForTimeout(100);
      const after = await page.evaluate(() => window.__kalesh.useGame.getState().eventsWon);
      console.log(`  ${s.elapsed.toFixed(0)}s ${id}: ${after > before ? 'handled' : 'lost'}`);
      continue;
    }
    if (s.active) { await steer([]); await solveTask(page); continue; }
    if (s.stack && s.bugs) await page.keyboard.press('KeyQ');
    const want = s.event?.station ?? (s.energy < 65 && s.coffee === 0 ? 'coffee' : s.next);
    if (!want) { await steer([]); await page.waitForTimeout(150); continue; }
    if (s.near === want) { await steer([]); goal = null; await page.keyboard.press('KeyE'); await page.waitForTimeout(150); continue; }
    if (goal !== want || !path.length) { goal = want; path = await route(want); }
    const p = await page.evaluate(() => ({ x: window.__kalesh.world.player.x, z: window.__kalesh.world.player.z }));
    while (path.length > 1 && Math.hypot(path[0].x - p.x, path[0].z - p.z) < 0.45) path.shift();
    const dx = path[0].x - p.x, dz = path[0].z - p.z;
    const keys = [];
    if (Math.abs(dx) > 0.1) keys.push(dx > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(dz) > 0.1) keys.push(dz > 0 ? 'KeyS' : 'KeyW');
    if (!keys.length) path = [];
    await steer(keys);
    await page.waitForTimeout(60);
  } catch (e) {
    console.log('  retry at', s.elapsed.toFixed(0), e.message.split('\n')[0]);
  }
}
const r = await page.evaluate(() => { const s = window.__kalesh.useGame.getState(); return { ...s.result, events: s.eventsSeen }; });
console.log(r);
await page.screenshot({ path: 'tests/shots/06-playthrough-result.png' });
console.log('errors', errors);
// Nightmare is meant to be lost sometimes; elsewhere this bot should always survive
if ((difficulty !== 'nightmare' && r.outcome !== 'victory') || errors.length) process.exitCode = 1;
await close();
