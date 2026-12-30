import { CanvasTexture, SRGBColorSpace } from 'three';

/** Text painted on a canvas, used for signs and markers (no font downloads). */
export function textTexture(text: string, opts: { w?: number; h?: number; bg?: string; fg?: string; size?: number; round?: boolean } = {}) {
  const { w = 512, h = 128, bg, fg = '#fff', size = 64, round = false } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, round ? h / 2 : 18);
    ctx.fill();
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px system-ui, "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  const lines = text.split('\n');
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.05, w - 24));
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
