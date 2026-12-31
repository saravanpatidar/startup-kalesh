// Record a line with a fake microphone, keep it over a reload, and hear it win over the robot.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const check = (ok, name) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) process.exitCode = 1; };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 }, acceptDownloads: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => {
  window.__src = [];
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.__src.push(this.src.slice(0, 24)); return play.call(this); };
});
await page.goto(pathToFileURL('startup-kalesh.html').href);
await page.locator('[data-testid="voices"]').click();
await page.locator('[data-testid="rec-start"]').click();
await page.waitForTimeout(1500);
await page.locator('[data-testid="rec-start"]').click();
await page.locator('[data-testid="del-start"]').waitFor();
check(true, 'a line can be recorded');
await page.screenshot({ path: 'tests/shots/studio.png' });
const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-testid="save-pack"]').click()]);
const pack = 'tests/shots/kalesh-voices.json';
await download.saveAs(pack);
check(JSON.parse(readFileSync(pack, 'utf8')).start.startsWith('data:audio/'), 'the voice pack holds the recording');
check(execFileSync('node', ['scripts/add_voices.mjs', pack]).toString().startsWith('1 recordings'), 'the pack can be built into the game');
execFileSync('sh', ['-c', 'rm src/audio/recorded/start.*']);
await page.reload();
await page.waitForTimeout(800);
await page.locator('[data-testid="play"]').click();
await page.waitForTimeout(1200);
check((await page.evaluate(() => window.__src)).some((s) => s.startsWith('data:audio/webm')), 'the recording is kept and played instead of the robot');
check(errors.length === 0, `no errors ${errors.join()}`);
await browser.close();
