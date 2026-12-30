// Tile screenshots into one image for review: node tests/sheet.mjs out.png cols width files...
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const [out, cols, width, ...files] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: cols * width, height: 100 } });
await page.setContent(`<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(${cols},${width}px);gap:2px">${files.map((f) => `<img width="${width}" src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}</body>`);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
