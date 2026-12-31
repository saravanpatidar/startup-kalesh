import type { ShiftStats } from '../game/systems/scoring';
import { performanceTitle } from '../game/systems/scoring';
import { rupees, salarySlip } from './slip';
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

/** The salary slip as a 1080x1350 picture, ready to post. */
export function drawCard(s: ShiftStats, earned: string[] = []): HTMLCanvasElement {
  const slip = salarySlip(s);
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const x = c.getContext('2d')!;
  x.fillStyle = '#3a0ca3';
  x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#fffdf3';
  x.fillRect(50, 50, 980, 1250);
  const text = (t: string, px: number, y: number, size: number, color = '#1b1440', align: CanvasTextAlign = 'center', weight = 700) => {
    x.fillStyle = color;
    x.font = `${weight} ${size}px system-ui, sans-serif`;
    x.textAlign = align;
    x.fillText(t, px, y, 900);
  };
  text('STARTUP KALESH', 540, 140, 72, '#f72585', 'center', 900);
  text('SALARY SLIP · Kalesh Technologies Pvt. Ltd.', 540, 190, 30);
  text(slip.designation, 540, 270, 56, '#3a0ca3', 'center', 900);
  text(`${runLabel(s)} · Score ${s.score}`, 540, 318, 30);
  text(`${s.tasksDone} tasks · ${s.bugsCreated} bugs · ${s.stress}% stress`, 540, 362, 30);
  let y = 440;
  const rows = (title: string, list: [string, number][], sign: string) => {
    text(title, 110, y, 34, '#f72585', 'left', 900);
    y += 50;
    for (const [label, n] of list) {
      text(label, 110, y, 32, '#1b1440', 'left', 500);
      text(sign + rupees(n), 970, y, 32, '#1b1440', 'right');
      y += 46;
    }
    y += 20;
  };
  rows('EARNINGS', slip.earnings, '');
  rows('DEDUCTIONS', slip.deductions, '−');
  text('NET PAY', 110, y + 30, 56, '#1b1440', 'left', 900);
  text(rupees(slip.net), 970, y + 30, 56, '#1f9d55', 'right', 900);
  text(`Boss: “${slip.remark}”`, 540, y + 110, 32);
  text(earned.slice(0, 3).join('   '), 540, 1200, 28, '#3a0ca3');
  text('Can you survive better than me?', 540, 1265, 38, '#f72585', 'center', 900);
  // stamped in the gap beside NET PAY
  x.translate(540, y + 14);
  x.rotate(-0.15);
  text(slip.stamp, 0, 0, 40, s.outcome === 'victory' ? '#1f9d55' : '#d00000', 'center', 900);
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
