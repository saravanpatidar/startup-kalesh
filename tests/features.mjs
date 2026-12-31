// Every screen, every mini-game and every chaos event, exercised through the UI.
import { start } from './browser.mjs';
import { solveEvent, solveTask } from './solvers.mjs';

const { page, errors, close } = await start();
const check = (ok, label) => { console.log(ok ? '  PASS' : '  FAIL', label); if (!ok) process.exitCode = 1; };
const state = (fn) => page.evaluate(`(${fn})(window.__kalesh.useGame.getState())`);
const set = (patch) => page.evaluate((p) => window.__kalesh.useGame.setState(p), patch);
const btn = (name) => page.getByRole('button', { name });

await page.waitForSelector('[data-testid="play"]');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'tests/shots/01-start.png' });
await btn('How to Play').click(); check(await page.getByText('You work at a startup').isVisible(), 'how to play'); await btn('Got it').click();
await btn('Settings').click(); await page.getByLabel('Screen shake').uncheck(); await page.getByLabel('Screen shake').check(); await btn('Back').click();
check(true, 'settings open and close');
await page.locator('[data-testid="mute-toggle"]').click(); check(await page.getByText('Sound off').isVisible(), 'sound toggle'); await page.locator('[data-testid="mute-toggle"]').click();

// difficulty, roster, daily, achievements
check((await page.locator('[data-testid="diff-easy"]').getAttribute('aria-pressed')) === 'true', 'Chill is the default');
await page.locator('[data-testid="pick-character"]').click();
for (const id of ['frontend', 'backend', 'pm', 'intern', 'qa', 'junior']) {
  await page.locator(`[data-testid="char-${id}"]`).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `tests/shots/char-${id}.png` });
}
await page.locator('[data-testid="char-qa"]').click(); await page.locator('[data-testid="char-done"]').click();
await page.locator('[data-testid="diff-nightmare"]').click();
await page.reload(); await page.waitForSelector('[data-testid="play"]');
check((await page.locator('[data-testid="pick-character"]').innerText()).includes('QA') && (await page.locator('[data-testid="diff-nightmare"]').getAttribute('aria-pressed')) === 'true', 'choice survives a reload');
await page.locator('[data-testid="play"]').click();
check((await state('(s) => [s.character, s.difficulty].join()')) === 'qa,nightmare', 'shift uses the chosen character and difficulty');
await state('(s) => s.quit()');
await page.locator('[data-testid="achievements"]').click(); await page.screenshot({ path: 'tests/shots/achievements.png' });
check(await page.getByText('Achievements 0/14').isVisible(), 'achievement gallery'); await btn('Back').click();
await page.locator('[data-testid="daily"]').click(); await page.screenshot({ path: 'tests/shots/daily.png' });
await page.locator('[data-testid="daily-play"]').click();
check(await state('(s) => !!s.daily && s.difficulty === "normal"'), 'daily challenge starts');
check(await page.locator('.stats .goal').isVisible(), 'daily goal on the HUD');
await state('(s) => s.quit()');
await page.locator('[data-testid="pick-character"]').click(); await page.locator('[data-testid="char-junior"]').click(); await page.locator('[data-testid="char-done"]').click();
await page.locator('[data-testid="diff-normal"]').click();

await page.locator('[data-testid="play"]').click();
await page.waitForTimeout(1500);
await page.screenshot({ path: 'tests/shots/02-playing.png' });
const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { if (performance.now() - t > 2000) return r(n / 2); n++; requestAnimationFrame(f); }; f(); }));
console.log('  info software-rendered fps', fps);

await page.keyboard.press('Escape');
const t0 = await state('(s) => s.elapsed'); await page.waitForTimeout(700);
check((await page.locator('[data-testid="pause-menu"]').isVisible()) && (await state('(s) => s.elapsed')) === t0, 'Esc pauses the clock');
await page.keyboard.press('Escape'); check(!(await state('(s) => s.paused')), 'Esc resumes');

const calm = { briefings: false, briefing: false, event: null, nextEventIn: 999, nextTaskIn: 999, stress: 10, energy: 100, powerups: [], nextPowerIn: 999 };
for (const difficulty of ['easy', 'normal', 'nightmare']) {
  for (const id of ['login', 'review', 'standup', 'deploy', 'css', 'jira', 'client', 'db', 'timesheet']) {
    const done = await state('(s) => s.tasksDone');
    await set({ ...calm, difficulty, queue: [{ uid: 9000, defId: id, patience: 99, patienceMax: 99 }], active: null });
    await state('(s) => s.openTask(9000)');
    await page.waitForSelector('[data-testid="task-modal"]');
    // software rendering is slow: give the solver more time than a player gets
    await set({ active: { uid: 9000, timeLeft: 99, timeMax: 99, attempt: Date.now() } });
    await page.waitForTimeout(150);
    if (difficulty === 'normal') await page.screenshot({ path: `tests/shots/task-${id}.png` });
    await solveTask(page);
    check((await state('(s) => s.tasksDone')) === done + 1, `mini-game ${id} (${difficulty})`);
  }
}

let n = 100;
for (const difficulty of ['normal', 'nightmare']) {
  for (const id of ['delivery', 'clientCall', 'mergeConflict', 'hrEmail', 'manager', 'prodDown', 'lunchUpdate', 'scopeChange', 'brokenCode', 'internet', 'ceoMeeting', 'dbOutage', 'saturday', 'credit', 'oneLine', 'friday']) {
    const won = await state('(s) => s.eventsWon');
    await set({ ...calm, difficulty, active: null, event: { uid: n++, id, phase: 'popup', timeLeft: 90, timeMax: 90, variant: 1 } });
    await page.waitForSelector('[data-testid="event-modal"]');
    await page.waitForTimeout(250);
    if (difficulty === 'normal') await page.screenshot({ path: `tests/shots/event-${id}.png` });
    await solveEvent(page);
    await page.waitForTimeout(150);
    check((await state('(s) => s.eventsWon')) === won + 1, `event ${id} (${difficulty})`);
  }
}
await set({ difficulty: 'normal' });

// emergencies that need you somewhere first
for (const [id, x, z] of [['ceoMeeting', -7, -3.2], ['dbOutage', 7.4, -5.2], ['friday', 7.4, -5.2]]) {
  await page.evaluate(() => Object.assign(window.__kalesh.world.player, { x: 0, z: 4 }));
  await set({ ...calm, event: { uid: n++, id, phase: 'alert', timeLeft: 60, timeMax: 60, variant: 0 } });
  await page.waitForTimeout(500);
  await page.keyboard.press('KeyE');
  const gated = !(await page.locator('[data-testid="event-modal"]').count());
  await page.evaluate(([px, pz]) => Object.assign(window.__kalesh.world.player, { x: px, z: pz }), [x, z]);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `tests/shots/alert-${id}.png` });
  await page.keyboard.press('KeyE');
  check(gated && (await page.locator('[data-testid="event-modal"]').count()) === 1, `${id} opens only at its station`);
}

// ability button and F key
await set({ ...calm, stress: 60, abilityCooldown: 0 });
await page.keyboard.press('KeyF');
await page.waitForTimeout(200);
check((await state('(s) => s.stress')) < 50 && (await page.locator('[data-testid="ability"]').isDisabled()), 'F uses the ability and starts its cooldown');
await set({ ...calm, abilityCooldown: 0, stress: 60 });
await page.locator('[data-testid="ability"]').click();
check((await state('(s) => s.stress')) < 50, 'ability button works');

// abilities that matter inside a popup must be clickable there
await set({ ...calm, character: 'frontend', abilityCooldown: 0, queue: [{ uid: 9100, defId: 'login', patience: 99, patienceMax: 99 }] });
await state('(s) => s.openTask(9100)');
await set({ active: { uid: 9100, timeLeft: 3, timeMax: 30, attempt: 1 } });
await page.locator('[data-testid="popup-ability"]').click();
check((await state('(s) => s.active.timeLeft')) > 25, 'Hot Reload is clickable inside the task popup');
await set({ stackCharges: 1 });
const beforeStack = await state('(s) => s.tasksDone');
await page.locator('[data-testid="popup-stack"]').click();
check((await state('(s) => s.tasksDone')) === beforeStack + 1, 'StackOverflow is clickable inside the task popup');
await set({ ...calm, active: null, character: 'backend', abilityCooldown: 0, event: { uid: 9101, id: 'prodDown', phase: 'popup', timeLeft: 99, timeMax: 99, variant: 0 } });
await page.locator('[data-testid="popup-ability"]').click();
check((await state('(s) => s.event')) === null, 'Rollback is clickable inside a server emergency');
await set({ ...calm, character: 'junior' });

// read-first card: everything waits until the player is ready
await set({ ...calm, briefings: true, explained: [], queue: [{ uid: 9200, defId: 'login', patience: 99, patienceMax: 99 }], active: null });
await state('(s) => s.openTask(9200)');
const held = await state('(s) => [s.elapsed, s.active.timeLeft].join()');
await page.waitForTimeout(1500);
await page.screenshot({ path: 'tests/shots/briefing.png' });
check((await page.locator('[data-testid="briefing"]').isVisible()) && (await state('(s) => [s.elapsed, s.active.timeLeft].join()')) === held, 'timers wait while instructions are showing');
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
check((await state('(s) => !s.briefing')) && (await page.locator('[data-testid="lit"]').count()) === 1, 'Enter starts the task');
await set({ ...calm, active: null });
check((await page.locator('[data-testid="todo"]').innerText()).match(/yellow arrow|now:/) !== null, 'HUD says what to do next');

// wrong merge choice creates bugs
const bugs = await state('(s) => s.bugsCreated');
await set({ ...calm, event: { uid: 900, id: 'mergeConflict', phase: 'popup', timeLeft: 30, timeMax: 30, variant: 0 } });
await page.locator('.btn.option:not([data-testid])').first().click();
check((await state('(s) => s.bugsCreated')) === bugs + 2, 'wrong merge resolution adds bugs');

// production down: warning, walk-to-server gate, red screen
await set({ ...calm, event: { uid: 901, id: 'prodDown', phase: 'alert', timeLeft: 30, timeMax: 30, variant: 0 } });
await page.waitForTimeout(700);
await page.screenshot({ path: 'tests/shots/03-prod-down.png' });
check(await page.locator('.fx.alarm').isVisible(), 'red screen alarm');
await page.evaluate(() => Object.assign(window.__kalesh.world.player, { x: 7.4, z: -5.2 }));
await page.waitForTimeout(500);
await page.keyboard.press('KeyE');
check(await page.locator('[data-testid="event-modal"]').isVisible(), 'E at server opens restart');
await set(calm);

// manager walks over before talking
await page.evaluate(() => Object.assign(window.__kalesh.world.player, { x: 0, z: 4 }));
await set({ ...calm, event: { uid: 902, id: 'manager', phase: 'alert', timeLeft: 12, timeMax: 12, variant: 0 } });
await page.waitForTimeout(900);
await page.screenshot({ path: 'tests/shots/04-manager.png' });
await page.waitForSelector('[data-testid="event-modal"]', { timeout: 15000 });
const gap = await page.evaluate(() => { const w = window.__kalesh.world; return Math.hypot(w.manager.x - w.player.x, w.manager.z - w.player.z); });
check(gap < 2, `manager arrived (${gap.toFixed(1)}m)`);
await set(calm);

// failure conditions and restart
for (const [patch, outcome] of [[{ stress: 100 }, 'burnout'], [{ energy: 0 }, 'exhausted'], [{ elapsed: 119.8 }, 'victory']]) {
  await set({ ...calm, ...patch });
  await page.waitForSelector('[data-testid="results"]', { timeout: 20000 });
  check((await page.locator('[data-testid="results"]').getAttribute('data-outcome')) === outcome, `${outcome} screen`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `tests/shots/result-${outcome}.png` });
  if (outcome === 'victory') break;
  await page.locator('[data-testid="again"]').click();
  await page.waitForTimeout(500);
  check((await state('(s) => [s.screen, s.stress < 1, s.tasksDone].join()')) === 'playing,true,0', 'play again resets');
}
await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
check(await page.locator('[data-testid="unlocked"]').isVisible(), 'achievements unlock on the results screen');
await page.locator('[data-testid="copy"]').click();
check((await page.evaluate(() => navigator.clipboard.readText())).includes('Can you survive better than me?'), 'copy result text');
const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-testid="download"]').click()]);
await download.saveAs('tests/shots/result-card.png');
check(true, 'result card downloads');
await btn('Menu').click(); check(await page.locator('[data-testid="play"]').isVisible(), 'back to menu');
check(errors.length === 0, `no console errors ${errors.join(' | ')}`);
await close();
