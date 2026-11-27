import { ctx2d, newCanvas } from './image-resize';

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

/**
 * Finds the garment in a photo of a piece laid on a plain surface: estimates the backdrop from the
 * border, marks pixels that differ in colour or have strong edges, and returns the padded bounding
 * box (as fractions). Returns null when there is nothing convincing to crop to.
 */
export function detectSubject(src: HTMLCanvasElement, padding = 0.05): CropRect | null {
  const s = 220 / Math.max(src.width, src.height);
  const w = Math.max(8, Math.round(src.width * Math.min(1, s)));
  const h = Math.max(8, Math.round(src.height * Math.min(1, s)));
  const c = newCanvas(w, h);
  const x = ctx2d(c);
  x.imageSmoothingQuality = 'medium';
  x.drawImage(src, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;

  // Backdrop colour: median of a 3 px border ring.
  const rs: number[] = [], gs: number[] = [], bs: number[] = [];
  const ring = (px: number, py: number) => {
    const i = (py * w + px) * 4;
    if (d[i + 3] < 128) return;
    rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]);
  };
  for (let t = 0; t < 3; t++) {
    for (let px = 0; px < w; px++) { ring(px, t); ring(px, h - 1 - t); }
    for (let py = 0; py < h; py++) { ring(t, py); ring(w - 1 - t, py); }
  }
  if (!rs.length) return null;
  const med = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
  const br = med(rs), bg = med(gs), bb = med(bs);

  const dist = new Float32Array(w * h);
  const lum = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
    dist[p] = Math.sqrt(dr * dr + dg * dg + db * db);
    lum[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }
  const sorted = Float32Array.from(dist).sort();
  const p90 = sorted[Math.floor(sorted.length * 0.9)];
  const thr = Math.max(26, Math.min(70, p90 * 0.35));

  const fg = new Uint8Array(w * h);
  for (let py = 1; py < h - 1; py++) {
    for (let px = 1; px < w - 1; px++) {
      const p = py * w + px;
      const gx = lum[p + 1] - lum[p - 1];
      const gy = lum[p + w] - lum[p - w];
      const edge = Math.abs(gx) + Math.abs(gy);
      if (dist[p] > thr || (edge > 34 && dist[p] > thr * 0.45)) fg[p] = 1;
    }
  }

  // Row / column projections so stray specks don't stretch the box.
  const rowMin = Math.max(2, w * 0.012);
  const colMin = Math.max(2, h * 0.012);
  let y0 = -1, y1 = -1, x0 = -1, x1 = -1;
  for (let py = 0; py < h; py++) {
    let cnt = 0;
    for (let px = 0; px < w; px++) cnt += fg[py * w + px];
    if (cnt >= rowMin) { if (y0 < 0) y0 = py; y1 = py; }
  }
  for (let px = 0; px < w; px++) {
    let cnt = 0;
    for (let py = 0; py < h; py++) cnt += fg[py * w + px];
    if (cnt >= colMin) { if (x0 < 0) x0 = px; x1 = px; }
  }
  if (x0 < 0 || y0 < 0) return null;
  const bw = (x1 - x0 + 1) / w;
  const bh = (y1 - y0 + 1) / h;
  if (bw * bh < 0.05 || bw * bh > 0.95) return null;

  const padX = bw * padding + 0.01;
  const padY = bh * padding + 0.01;
  const nx = Math.max(0, x0 / w - padX);
  const ny = Math.max(0, y0 / h - padY);
  const nr = Math.min(1, (x1 + 1) / w + padX);
  const nb = Math.min(1, (y1 + 1) / h + padY);
  return { x: nx, y: ny, w: nr - nx, h: nb - ny };
}

export function cropRect(src: HTMLCanvasElement, r: CropRect): HTMLCanvasElement {
  if (r.x <= 0.0005 && r.y <= 0.0005 && r.w >= 0.999 && r.h >= 0.999) return src;
  const sx = Math.round(src.width * r.x);
  const sy = Math.round(src.height * r.y);
  const cw = Math.max(8, Math.min(src.width - sx, Math.round(src.width * r.w)));
  const ch = Math.max(8, Math.min(src.height - sy, Math.round(src.height * r.h)));
  const c = newCanvas(cw, ch);
  ctx2d(c).drawImage(src, sx, sy, cw, ch, 0, 0, cw, ch);
  return c;
}
