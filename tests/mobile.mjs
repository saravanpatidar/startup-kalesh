// Phone-sized viewports with real touch events (portrait and landscape).
import { start } from './browser.mjs';

const check = (ok, label) => { console.log(ok ? '  PASS' : '  FAIL', label); if (!ok) process.exitCode = 1; };

for (const [name, viewport] of [['portrait', { width: 390, height: 844 }], ['landscape', { width: 844, height: 390 }], ['small', { width: 360, height: 640 }]]) {
  console.log(name);
  const { page, context, errors, close } = await start(viewport, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const cdp = await context.newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const centre = async (sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  let uid = 0;
  const set = (patch) => page.evaluate((p) => window.__kalesh.useGame.setState(p), patch);
  const world = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__kalesh.world)));
  const onScreen = (sel) => page.evaluate((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  }, sel);
  /** Every button in the popup can be scrolled to and is what a finger would actually hit. */
  const reachable = (sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} button:not(:disabled)`)].every((b) => {
    b.scrollIntoView({ block: 'nearest' });
    const r = b.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return b === hit || b.contains(hit);
  }), sel);

  await page.waitForTimeout(2000);
  await page.screenshot({ path: `tests/shots/m-${name}-start.png` });
  for (const sel of ['[data-testid="play"]', '[data-testid="diff-nightmare"]', '[data-testid="pick-character"]']) check(await page.locator(sel).isVisible(), `menu shows ${sel}`);
  await page.locator('[data-testid="pick-character"]').tap();
  await page.locator('[data-testid="char-intern"]').tap();
  await page.screenshot({ path: `tests/shots/m-${name}-roster.png` });
  await page.locator('[data-testid="char-done"]').tap();
  await page.locator('[data-testid="diff-normal"]').tap(); // Chill hides the power and energy
  await page.locator('[data-testid="play"]').tap();
  await page.waitForTimeout(1200);
  await set({ nextEventIn: 999, nextPowerIn: 999, briefings: false, briefing: false });
  check(await page.locator('[data-testid="joystick"]').isVisible(), 'joystick shown');
  for (const sel of ['[data-testid="joystick"]', '[data-testid="interact"]', '[data-testid="pause"]', '[data-testid="timer"]', '[data-testid="stress"]', '[data-testid="tasks"]'])
    check(await onScreen(sel), `${sel} on screen`);
  check(await onScreen('[data-testid="ability"]'), 'ability on screen');

  // hold the joystick with one finger, rotate the camera with another
  const j = await centre('[data-testid="joystick"]');
  const before = await world();
  await touch('touchStart', [{ ...j, id: 1 }]);
  await touch('touchMove', [{ x: j.x, y: j.y - 50, id: 1 }]);
  const mid = { x: viewport.width * 0.55, y: viewport.height * 0.5, id: 2 };
  await touch('touchStart', [{ x: j.x, y: j.y - 50, id: 1 }, mid]);
  for (let i = 1; i <= 5; i++) await touch('touchMove', [{ x: j.x, y: j.y - 50, id: 1 }, { ...mid, x: mid.x + i * 12 }]);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `tests/shots/m-${name}-play.png` });
  await touch('touchEnd', []);
  const after = await world();
  check(Math.hypot(after.player.x - before.player.x, after.player.z - before.player.z) > 1, 'joystick moves the player');
  check(Math.abs(after.camera.yaw - before.camera.yaw) > 0.1, 'second finger rotates the camera at the same time');
  await page.waitForTimeout(400);
  const still = await world(); await page.waitForTimeout(500);
  check((await world()).player.z === still.player.z, 'releasing the joystick stops the player');

  await page.evaluate(() => Object.assign(window.__kalesh.world.player, { x: -3.5, z: 2.5 }));
  await set({ queue: [{ uid: 9000, defId: 'jira', patience: 99, patienceMax: 99 }], nextTaskIn: 999 });
  await set({ queue: [{ uid: 9000, defId: 'login', patience: 99, patienceMax: 99 }] });
  await page.waitForTimeout(500);
  await page.locator('[data-testid="ability"]').tap();
  check(await page.locator('[data-testid="ability"]').isDisabled(), 'touch ability button');
  check(await onScreen('[data-testid="ability"]'), 'ability button on screen');
  await set({ difficulty: 'normal' });
  await page.locator('[data-testid="interact"]').tap();
  check(await page.locator('[data-testid="task-modal"]').isVisible(), 'touch interact opens a task');
  await page.locator('[data-testid="lit"]').tap();
  check(await page.locator('[data-testid="task-modal"] .hint').innerText() === '1/9', 'touch key registers once');
  await page.locator('[aria-label="Step away from task"]').tap();

  await set({ character: 'frontend', abilityCooldown: 0, stress: 0, active: null, event: null, queue: [{ uid: 9002, defId: 'login', patience: 99, patienceMax: 99 }] });
  await page.evaluate(() => window.__kalesh.useGame.getState().openTask(9002));
  await page.locator('[data-testid="popup-ability"]').tap();
  check(await page.locator('[data-testid="popup-ability"]').isDisabled(), 'touch: ability inside the task popup');
  await set({ character: 'junior', active: null });
  for (const id of ['login', 'review', 'standup', 'deploy', 'css', 'jira', 'client', 'db', 'timesheet']) {
    await set({ active: null, event: null, stress: 0, energy: 100, queue: [{ uid: 9001, defId: id, patience: 99, patienceMax: 99 }] });
    await page.evaluate(() => window.__kalesh.useGame.getState().openTask(9001));
    await page.waitForTimeout(350);
    if (name !== 'small' && ['jira', 'timesheet'].includes(id)) await page.screenshot({ path: `tests/shots/m-${name}-${id}.png` });
    check(await reachable('[data-testid="task-modal"]'), `${id}: every button reachable`);
  }
  for (const id of ['delivery', 'clientCall', 'mergeConflict', 'hrEmail', 'manager', 'prodDown', 'lunchUpdate', 'scopeChange', 'brokenCode', 'internet', 'ceoMeeting', 'dbOutage', 'saturday', 'credit', 'oneLine', 'friday']) {
    await set({ active: null, difficulty: 'nightmare', event: { uid: ++uid, id, phase: 'popup', timeLeft: 99, timeMax: 99, variant: 0 } });
    await page.waitForTimeout(350);
    if (name !== 'small' && ['hrEmail', 'brokenCode', 'saturday'].includes(id)) await page.screenshot({ path: `tests/shots/m-${name}-${id}.png` });
    if (id === 'hrEmail') {
      const p = await centre('[data-testid="policy"]');
      for (let n = 0; n < 6; n++) {
        await touch('touchStart', [{ x: p.x, y: p.y + 55 }]);
        for (let i = 1; i <= 8; i++) { await touch('touchMove', [{ x: p.x, y: p.y + 55 - i * 14 }]); await page.waitForTimeout(30); }
        await touch('touchEnd', []);
        await page.waitForTimeout(150);
      }
      await page.waitForTimeout(300);
      check(await page.locator('[data-testid="ack"]').isEnabled(), 'HR policy scrolls by swipe');
    }
    check(await reachable('[data-testid="event-modal"]'), `${id}: every button reachable`);
  }
  await set({ event: null, stress: 100 });
  await page.waitForSelector('[data-testid="results"]', { timeout: 20000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `tests/shots/m-${name}-result.png` });
  await page.locator('[data-testid="again"]').tap();
  check(await page.locator('[data-testid="timer"]').isVisible(), 'results scroll and Play Again works');
  check(errors.length === 0, `no console errors ${errors.join(' | ')}`);
  await close();
}
