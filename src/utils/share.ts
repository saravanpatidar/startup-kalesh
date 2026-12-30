import type { ShiftStats } from '../game/systems/scoring';
import { performanceTitle } from '../game/systems/scoring';
import { CHARACTERS } from '../game/player/characters';
import { DIFFICULTIES } from '../game/systems/difficulty';

const runLabel = (s: ShiftStats) => `${CHARACTERS[s.character].name} · ${s.daily ? `Daily ${s.daily}` : DIFFICULTIES[s.difficulty].name}`;

export function shareText(s: ShiftStats): string {
  return [
    s.outcome === 'victory' ? 'I survived Startup Kalesh!' : `Startup Kalesh ended me after ${s.seconds}s!`,
    '',
    runLabel(s),
    `Title: ${performanceTitle(s)}`,
    `Score: ${s.score}`,
    `Tasks completed: ${s.tasksDone}`,
    `Stress: ${s.stress}%`,
    `Bugs created: ${s.bugsCreated}`,
    '',
    'Can you survive better than me?',
  ].join('\n');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/** A 1080x1080 result card drawn on a canvas. */
export function drawCard(s: ShiftStats, earned: string[] = []): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const x = c.getContext('2d')!;
  const bg = x.createLinearGradient(0, 0, 1080, 1080);
  bg.addColorStop(0, '#3a0ca3');
  bg.addColorStop(1, '#f72585');
  x.fillStyle = bg;
  x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = '#14102e';
  x.beginPath();
  x.roundRect(60, 60, 960, 960, 48);
  x.fill();
  const line = (text: string, y: number, size: number, color = '#fff', weight = 800) => {
    x.fillStyle = color;
    x.font = `${weight} ${size}px system-ui, sans-serif`;
    x.textAlign = 'center';
    x.fillText(text, 540, y, 900);
  };
  line('STARTUP KALESH', 180, 84, '#ffd166', 900);
  line('One Sprint. 100 Bugs. Zero Sleep.', 235, 34, '#a9a3d9', 600);
  line(s.outcome === 'victory' ? 'I SURVIVED THE SHIFT!' : 'THE SHIFT WON.', 340, 56);
  line(performanceTitle(s), 440, 72, '#4cc9f0', 900);
  line(runLabel(s), 488, 30, '#ffd166', 700);
  line(String(s.score), 590, 130, '#80ed99', 900);
  line('FINAL SCORE', 635, 30, '#a9a3d9');
  line(`✅ ${s.tasksDone} tasks     🐞 ${s.bugsCreated} bugs`, 735, 46);
  line(`🔥 ${s.stress}% stress     ⚡ ${s.energy}% energy`, 805, 46);
  line(earned.slice(0, 3).join('   '), 885, 32, '#ffd166');
  line('Can you survive better than me?', 965, 40, '#fff', 700);
  return c;
}

export function downloadCard(s: ShiftStats, earned: string[] = []) {
  const a = document.createElement('a');
  a.download = 'startup-kalesh-result.png';
  a.href = drawCard(s, earned).toDataURL('image/png');
  a.click();
}

export async function nativeShare(s: ShiftStats, earned: string[] = []) {
  const blob = await new Promise<Blob | null>((r) => drawCard(s, earned).toBlob(r, 'image/png'));
  const file = blob && new File([blob], 'startup-kalesh.png', { type: 'image/png' });
  const data: ShareData = { text: shareText(s) };
  if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
  try { await navigator.share(data); } catch { /* user cancelled */ }
}
