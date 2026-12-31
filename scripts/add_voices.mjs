// Build a saved voice pack into the game: node scripts/add_voices.mjs kalesh-voices.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Give the path of kalesh-voices.json');
const lines = JSON.parse(readFileSync(new URL('../src/audio/lines.json', import.meta.url), 'utf8'));
const out = new URL('../src/audio/recorded/', import.meta.url);
mkdirSync(out, { recursive: true });
let n = 0;
for (const [key, url] of Object.entries(JSON.parse(readFileSync(file, 'utf8')))) {
  const match = /^data:audio\/(webm|ogg|mp4|mpeg)[^,]*;base64,(.+)$/.exec(String(url));
  if (!Object.hasOwn(lines, key) || !match) continue;
  const ext = { mp4: 'm4a', mpeg: 'mp3' }[match[1]] ?? match[1];
  writeFileSync(new URL(`${key}.${ext}`, out), Buffer.from(match[2], 'base64'));
  n++;
}
console.log(`${n} recordings added. Now run: npm run standalone`);
