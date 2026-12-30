// Shared helper: launch the locally installed Chrome against the dev server.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

export async function start(viewport = { width: 1280, height: 760 }, extra = {}) {
  const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
  await server.listen();
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  const context = await browser.newContext({ viewport, ...extra });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('http://localhost:5199');
  return { page, context, errors, close: async () => { await browser.close(); await server.close(); } };
}
