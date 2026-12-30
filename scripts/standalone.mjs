// Builds the whole game into one HTML file that runs by double-clicking it.
import { build } from 'vite';
import { writeFileSync } from 'node:fs';

const result = await build({
  logLevel: 'error',
  build: {
    write: false,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const files = (Array.isArray(result) ? result[0] : result).output;
const js = files.filter((f) => f.type === 'chunk').map((f) => f.code).join('\n').replaceAll('</script', '<\\/script');
const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n');
let html = files.find((f) => f.fileName === 'index.html').source;
// function replacers: the bundle contains "$" sequences that must not be expanded
html = html
  .replace(/<script type="module"[^>]*><\/script>/g, '')
  .replace(/<link rel="(?:modulepreload|stylesheet)"[^>]*>/g, '')
  .replace('</head>', () => `<style>${css}</style>\n</head>`)
  .replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
writeFileSync('startup-kalesh.html', html);
console.log(`startup-kalesh.html (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
