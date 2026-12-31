// Plays mini-games and event popups purely through the DOM, like a user would.
const tap = async (page, id) => { await page.locator(`[data-testid="${id}"]:visible`).first().click({ timeout: 1500, force: true }); };
const press = (page, selector) => page.evaluate((s) => document.querySelector(s)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), selector);

export async function begin(page) {
  const ready = page.locator('[data-testid="begin"]:visible');
  if (await ready.count()) await ready.click();
}

export async function solveTask(page) {
  await begin(page);
  const modal = page.locator('[data-testid="task-modal"]');
  const id = await modal.getAttribute('data-task');
  const open = async () => (await modal.count()) > 0 && (await modal.isVisible());
  const covered = async () => (await page.locator('[data-testid="event-modal"]').count()) > 0;
  for (let n = 0; n < 40 && (await open()) && !(await covered()); n++) try {
    if (id === 'login') await press(page, '[data-testid="lit"]');
    else if (id === 'standup') {
      await page.evaluate(() => new Promise((done) => {
        const loop = () => {
          const zone = document.querySelector('[data-zone]');
          // an event popup freezes the timing bar, so hand back to the caller
          if (!zone || document.querySelector('[data-testid="event-modal"]')) return done();
          const [a, b] = zone.dataset.zone.split(',').map(Number);
          const x = parseFloat(document.querySelector('.marker').style.left) / 100;
          if (x > a + 0.02 && x < b - 0.02) {
            document.querySelector('[data-testid="nod"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            return done();
          }
          requestAnimationFrame(loop);
        };
        loop();
      }));
    } else if (id === 'css') {
      await page.locator('[data-testid="x"]').fill('50');
      await page.locator('[data-testid="y"]').fill('50');
      await tap(page, 'commit');
    } else if (id === 'jira') {
      for (const b of await modal.locator('[data-testid="answer"]').all()) await b.click({ timeout: 1500 });
      await tap(page, 'commit');
    } else if (id === 'timesheet') {
      const target = Number(await page.locator('[data-testid="total"]').getAttribute('data-target'));
      for (let day = 0; day < 5; day++) {
        const diff = target - parseInt(await page.locator('[data-testid="total"]').innerText(), 10);
        for (let k = 0; k < Math.min(Math.abs(diff), 8); k++) await tap(page, `${diff > 0 ? 'plus' : 'minus'}${day}`);
      }
      await tap(page, 'commit');
    } else await tap(page, 'answer');
    await page.waitForTimeout(40);
  } catch (e) {
    // an event popup hid the task mid-click: hand back so the caller can deal with it
    if (!(await covered())) throw e;
  }
  return id;
}

export async function solveEvent(page) {
  await begin(page);
  const modal = page.locator('[data-testid="event-modal"]');
  const id = await modal.getAttribute('data-event');
  const open = async () => (await modal.count()) > 0;
  const until = async (fn, tries = 400, wait = 60) => { for (let i = 0; i < tries && (await open()); i++) { await fn(); await page.waitForTimeout(wait); } };

  if (id === 'clientCall') await until(() => press(page, '[data-testid="mute"]:not([disabled])').then(() => page.evaluate(() => document.querySelector('[data-testid="mute"]:not([disabled])')?.click())));
  else if (id === 'mergeConflict') await tap(page, 'answer');
  else if (id === 'hrEmail') {
    await page.locator('[data-testid="policy"]').hover();
    await page.mouse.wheel(0, 2000);
    await page.locator('[data-testid="ack"]:not([disabled])').click({ timeout: 5000, force: true });
  } else if (id === 'manager') {
    const v = await page.evaluate(() => window.__kalesh.useGame.getState().event.variant);
    await tap(page, `reply${[0, 1, 0][v]}`);
  } else if (id === 'prodDown') {
    await tap(page, 'off');
    const box = await page.locator('[data-testid="hold"]').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.locator('[data-testid="on"]:not([disabled])').waitFor({ timeout: 10000 });
    await page.mouse.up();
    await tap(page, 'on');
  } else if (id === 'delivery') await until(() => tap(page, 'answer'));
  else if (id === 'lunchUpdate') await until(() => tap(page, 'answer'));
  else if (id === 'scopeChange') {
    for (const f of await page.locator('[data-testid="feature"][data-must="false"][data-on="true"]').elementHandles()) await f.click();
    await tap(page, 'commit');
  } else if (id === 'brokenCode') {
    const rows = page.locator('[data-testid="commit-row"]');
    let lo = 0, hi = (await rows.count()) - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      await rows.nth(mid).locator('[data-testid="test"]').click();
      if ((await rows.nth(mid).getAttribute('data-result')) === 'pass') lo = mid + 1; else hi = mid;
    }
    await rows.nth(lo).locator('[data-testid="revert"]').click();
  } else if (id === 'internet') {
    const names = await page.locator('[data-testid^="plug-"]').evaluateAll((els) => els.map((e) => e.dataset.testid.slice(5)));
    for (const n of names) { await tap(page, `plug-${n}`); await tap(page, `port-${n}`); }
  } else if (id === 'ceoMeeting') {
    await until(() => press(page, '[data-testid="word"][data-buzz="true"] ~ [data-testid="clap"]'));
  } else if (id === 'dbOutage') {
    for (const s of await page.locator('[data-testid="switch"][data-solve="true"]').elementHandles()) await s.click();
  } else if (id === 'saturday') await until(() => press(page, '[data-testid="decline"]'));
  else if (id === 'credit') await until(() => page.evaluate(() => {
    const m = document.querySelector('[data-testid="meter"]');
    if (m && Number(m.dataset.value) < 70) document.querySelector('[data-testid="assert"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  }), 600, 40);
  else if (id === 'oneLine') await until(() => press(page, '[data-testid="mole"]'));
  else if (id === 'friday') {
    await page.locator('[data-testid="simon"][data-ready="true"]').waitFor({ timeout: 15000 });
    const seq = await page.locator('[data-testid="simon"]').getAttribute('data-seq');
    for (const n of seq) { await press(page, `[data-testid="pad${n}"]`); await page.waitForTimeout(80); }
  }
  return id;
}
