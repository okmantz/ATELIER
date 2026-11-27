import { ctx2d, newCanvas } from './image-resize';

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

export interface SubjectInfo {
  /** Tight bounding box of the garment (no margin), as fractions of the image. */
  tight: CropRect;
  /** Share of the frame the garment fills (0‥1). */
  coverage: number;
  /** 0‥1 — how clearly the garment separates from the backdrop. */
  confidence: number;
}

// ---------------------------------------------------------------------------------------------
// colour helpers (sRGB → CIE Lab, D65)
// ---------------------------------------------------------------------------------------------

const lin = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  lin[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const fLab = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

function toLab(r: number, g: number, b: number, out: Float32Array, o: number) {
  const R = lin[r], G = lin[g], B = lin[b];
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const fx = fLab(x), fy = fLab(y), fz = fLab(z);
  out[o] = 116 * fy - 16;
  out[o + 1] = 500 * (fx - fy);
  out[o + 2] = 200 * (fy - fz);
}

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((p, q) => p - q);
  return s[s.length >> 1];
};

// ---------------------------------------------------------------------------------------------
// binary morphology on a w × h mask
// ---------------------------------------------------------------------------------------------

function dilate(m: Uint8Array, w: number, h: number): Uint8Array {
  const o = new Uint8Array(m.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (m[p] || (x > 0 && m[p - 1]) || (x < w - 1 && m[p + 1]) || (y > 0 && m[p - w]) || (y < h - 1 && m[p + w])) o[p] = 1;
    }
  }
  return o;
}

function erode(m: Uint8Array, w: number, h: number): Uint8Array {
  const o = new Uint8Array(m.length);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (m[p] && m[p - 1] && m[p + 1] && m[p - w] && m[p + w]) o[p] = 1;
    }
  }
  return o;
}

/**
 * Finds the garment in a photo of a piece on a plain surface.
 *
 * 1. Models the backdrop from the border (per side, so lighting gradients and a soft vignette are
 *    tolerated; a side the garment touches is ignored).
 * 2. Scores every pixel in Lab space — chroma difference counts fully, lightness difference counts
 *    less, so cast shadows are not mistaken for cloth — and adds an edge cue for pale-on-pale pieces.
 * 3. Thresholds automatically (Otsu), cleans the mask, keeps the connected pieces that make up the
 *    garment and ignores specks, shadows and stray objects.
 */
export function analyseSubject(src: CanvasImageSource & { width: number; height: number }): SubjectInfo | null {
  const sw = (src as HTMLCanvasElement).width;
  const sh = (src as HTMLCanvasElement).height;
  if (!sw || !sh) return null;
  const s = 240 / Math.max(sw, sh);
  const w = Math.max(16, Math.round(sw * Math.min(1, s)));
  const h = Math.max(16, Math.round(sh * Math.min(1, s)));
  const c = newCanvas(w, h);
  const x = ctx2d(c);
  x.imageSmoothingQuality = 'medium';
  x.drawImage(src, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const n = w * h;

  const lab = new Float32Array(n * 3);
  for (let p = 0; p < n; p++) toLab(d[p * 4], d[p * 4 + 1], d[p * 4 + 2], lab, p * 3);

  // ---- backdrop model: median Lab of a 3 px ring, per side -------------------------------------
  const ring = 3;
  const sides: number[][][] = [[[], [], []], [[], [], []], [[], [], []], [[], [], []]]; // top, bottom, left, right
  const push = (side: number, p: number) => {
    sides[side][0].push(lab[p * 3]);
    sides[side][1].push(lab[p * 3 + 1]);
    sides[side][2].push(lab[p * 3 + 2]);
  };
  for (let t = 0; t < ring; t++) {
    for (let px = 0; px < w; px++) { push(0, t * w + px); push(1, (h - 1 - t) * w + px); }
    for (let py = 0; py < h; py++) { push(2, py * w + t); push(3, py * w + (w - 1 - t)); }
  }
  const sideMed = sides.map((s3) => [median(s3[0]), median(s3[1]), median(s3[2])]);
  const gl = [0, 1, 2].map((k) => median(sideMed.map((m) => m[k])));
  const dE = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const bgSide = sideMed.map((m) => (dE(m, gl) > 16 ? gl : m)); // a side the garment touches falls back to the consensus

  const dist = new Float32Array(n);
  const L = new Float32Array(n);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const p = py * w + px;
      const wt = [1 / (py + 2), 1 / (h - py + 1), 1 / (px + 2), 1 / (w - px + 1)];
      const tot = wt[0] + wt[1] + wt[2] + wt[3];
      let bl = 0, ba = 0, bb = 0;
      for (let k = 0; k < 4; k++) {
        bl += bgSide[k][0] * wt[k];
        ba += bgSide[k][1] * wt[k];
        bb += bgSide[k][2] * wt[k];
      }
      bl /= tot; ba /= tot; bb /= tot;
      const dL = Math.abs(lab[p * 3] - bl);
      const dC = Math.hypot(lab[p * 3 + 1] - ba, lab[p * 3 + 2] - bb);
      // Darker-than-backdrop with the same hue is most likely a shadow: discount it.
      const shadowish = lab[p * 3] < bl && dC < 12;
      dist[p] = Math.max(dC, dL * (shadowish ? 0.32 : 0.62));
      L[p] = lab[p * 3];
    }
  }

  // Edge cue (Sobel on lightness): helps white-on-white and tone-on-tone pieces.
  const edgeM = new Float32Array(n);
  for (let py = 1; py < h - 1; py++) {
    for (let px = 1; px < w - 1; px++) {
      const p = py * w + px;
      const gx = L[p - w + 1] + 2 * L[p + 1] + L[p + w + 1] - L[p - w - 1] - 2 * L[p - 1] - L[p + w - 1];
      const gy = L[p + w - 1] + 2 * L[p + w] + L[p + w + 1] - L[p - w - 1] - 2 * L[p - w] - L[p - w + 1];
      edgeM[p] = Math.hypot(gx, gy) / 4;
    }
  }

  // ---- Otsu threshold on the distance ----------------------------------------------------------
  const BINS = 64;
  let dmax = 0;
  for (let p = 0; p < n; p++) if (dist[p] > dmax) dmax = dist[p];
  const scale = (BINS - 1) / Math.max(dmax, 1);
  const hist = new Float64Array(BINS);
  for (let p = 0; p < n; p++) hist[Math.min(BINS - 1, Math.floor(dist[p] * scale))]++;
  let sumAll = 0;
  for (let i = 0; i < BINS; i++) sumAll += i * hist[i];
  let wB = 0, sumB = 0, best = -1, bestT = 0;
  for (let i = 0; i < BINS; i++) {
    wB += hist[i];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sumB += i * hist[i];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; bestT = i; }
  }
  const otsu = (bestT + 1) / scale;
  const thr = Math.max(6, Math.min(18, otsu * 0.5));

  let mask: Uint8Array = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    if (dist[p] > thr || (edgeM[p] > 9 && dist[p] > thr * 0.4)) mask[p] = 1;
  }
  // close small gaps, then drop specks
  mask = erode(dilate(dilate(mask, w, h), w, h), w, h);
  mask = dilate(erode(mask, w, h), w, h);

  // ---- connected components --------------------------------------------------------------------
  const label = new Int32Array(n).fill(-1);
  const comps: { area: number; x0: number; y0: number; x1: number; y1: number; border: number }[] = [];
  const stack = new Int32Array(n);
  for (let p0 = 0; p0 < n; p0++) {
    if (!mask[p0] || label[p0] >= 0) continue;
    const id = comps.length;
    const comp = { area: 0, x0: w, y0: h, x1: 0, y1: 0, border: 0 };
    let sp = 0;
    stack[sp++] = p0;
    label[p0] = id;
    while (sp) {
      const p = stack[--sp];
      const px = p % w, py = (p / w) | 0;
      comp.area++;
      if (px < comp.x0) comp.x0 = px;
      if (px > comp.x1) comp.x1 = px;
      if (py < comp.y0) comp.y0 = py;
      if (py > comp.y1) comp.y1 = py;
      if (px === 0 || py === 0 || px === w - 1 || py === h - 1) comp.border++;
      if (px > 0 && mask[p - 1] && label[p - 1] < 0) { label[p - 1] = id; stack[sp++] = p - 1; }
      if (px < w - 1 && mask[p + 1] && label[p + 1] < 0) { label[p + 1] = id; stack[sp++] = p + 1; }
      if (py > 0 && mask[p - w] && label[p - w] < 0) { label[p - w] = id; stack[sp++] = p - w; }
      if (py < h - 1 && mask[p + w] && label[p + w] < 0) { label[p + w] = id; stack[sp++] = p + w; }
    }
    comps.push(comp);
  }
  if (!comps.length) return null;
  const biggest = Math.max(...comps.map((k) => k.area));
  // Keep the main piece and anything substantial near it (a suit is jacket + trousers + waistcoat).
  const keep = comps.filter((k) => k.area >= Math.max(biggest * 0.06, n * 0.004));
  if (!keep.length) return null;
  let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
  for (const k of keep) {
    x0 = Math.min(x0, k.x0); y0 = Math.min(y0, k.y0); x1 = Math.max(x1, k.x1); y1 = Math.max(y1, k.y1); area += k.area;
  }
  const bw = (x1 - x0 + 1) / w;
  const bh = (y1 - y0 + 1) / h;
  if (bw * bh < 0.03 || bw * bh > 0.985) return null;
  // The "subject" swallowed the whole frame border → we've found the backdrop, not the garment.
  const borderTouch = keep.reduce((a, k) => a + k.border, 0);
  if (borderTouch > (w + h) * 1.4 && bw * bh > 0.9) return null;

  // confidence: separation between the foreground and the backdrop
  let fgSum = 0, fgN = 0, bgSum = 0, bgN = 0;
  for (let p = 0; p < n; p++) {
    if (mask[p]) { fgSum += dist[p]; fgN++; } else { bgSum += dist[p]; bgN++; }
  }
  const sep = fgN && bgN ? fgSum / fgN - bgSum / bgN : 0;
  const confidence = Math.max(0, Math.min(1, sep / 22));

  return {
    tight: { x: x0 / w, y: y0 / h, w: bw, h: bh },
    coverage: area / n,
    confidence,
  };
}

/** Adds a margin (fraction of the garment's own size) and clamps to the image. */
export function withMargin(tight: CropRect, margin = 0.05): CropRect {
  const padX = tight.w * margin + 0.008;
  const padY = tight.h * margin + 0.008;
  const x = Math.max(0, tight.x - padX);
  const y = Math.max(0, tight.y - padY);
  const r = Math.min(1, tight.x + tight.w + padX);
  const b = Math.min(1, tight.y + tight.h + padY);
  return { x, y, w: r - x, h: b - y };
}

/** Suggested crop for a photo of a piece on a plain surface, or null when nothing convincing is found. */
export function detectSubject(src: HTMLCanvasElement, padding = 0.05): CropRect | null {
  const info = analyseSubject(src);
  return info ? withMargin(info.tight, padding) : null;
}

export function cropRect(src: HTMLCanvasElement, r: CropRect): HTMLCanvasElement {
  if (r.x <= 0.0005 && r.y <= 0.0005 && r.w >= 0.999 && r.h >= 0.999) return src;
  const sx = Math.round(src.width * r.x);
  const sy = Math.round(src.height * r.y);
  const cw = Math.max(8, Math.min(src.width - sx, Math.round(src.width * r.w)));
  const ch = Math.max(8, Math.min(src.height - sy, Math.round(src.height * r.h)));
  const c = newCanvas(cw, ch);
  const g = ctx2d(c);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, sx, sy, cw, ch, 0, 0, cw, ch);
  return c;
}

/** Variance of the Laplacian on a downscaled copy: a quick sharpness score (higher = sharper). */
export function sharpness(src: CanvasImageSource & { width: number; height: number }, rect?: CropRect): number {
  const sw = (src as HTMLCanvasElement).width;
  const sh = (src as HTMLCanvasElement).height;
  const r = rect ?? FULL_CROP;
  const s = 360 / Math.max(sw * r.w, sh * r.h);
  const w = Math.max(16, Math.round(sw * r.w * Math.min(1, s)));
  const h = Math.max(16, Math.round(sh * r.h * Math.min(1, s)));
  const c = newCanvas(w, h);
  const g = ctx2d(c);
  g.drawImage(src, sw * r.x, sh * r.y, sw * r.w, sh * r.h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const l = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) l[p] = 0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2];
  let sum = 0, sum2 = 0, cnt = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const v = 4 * l[p] - l[p - 1] - l[p + 1] - l[p - w] - l[p + w];
      sum += v; sum2 += v * v; cnt++;
    }
  }
  const mean = sum / Math.max(1, cnt);
  return sum2 / Math.max(1, cnt) - mean * mean;
}
