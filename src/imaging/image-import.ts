import { ctx2d, newCanvas } from './image-resize';

export function rotateQuarter(src: HTMLCanvasElement, turns: number): HTMLCanvasElement {
  const t = ((turns % 4) + 4) % 4;
  if (t === 0) return src;
  const swap = t % 2 === 1;
  const c = newCanvas(swap ? src.height : src.width, swap ? src.width : src.height);
  const x = ctx2d(c);
  x.translate(c.width / 2, c.height / 2);
  x.rotate((t * Math.PI) / 2);
  x.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

export interface CropFractions {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

export function cropFractions(src: HTMLCanvasElement, f: CropFractions): HTMLCanvasElement {
  if (!f.top && !f.left && !f.right && !f.bottom) return src;
  const x0 = Math.round(src.width * f.left);
  const y0 = Math.round(src.height * f.top);
  const w = Math.max(8, Math.round(src.width * (1 - f.left - f.right)));
  const h = Math.max(8, Math.round(src.height * (1 - f.top - f.bottom)));
  const c = newCanvas(w, h);
  ctx2d(c).drawImage(src, x0, y0, w, h, 0, 0, w, h);
  return c;
}

/**
 * Removes a plain backdrop: flood-fills inwards from the border, treating every pixel close to the
 * local backdrop colour as background. The backdrop is modelled per side (so a lighting gradient or
 * vignette is fine), compared in a perceptual space where shadows count for less than real colour
 * differences, and the result is cleaned (specks removed, holes kept) and given a soft, de-fringed edge.
 * Returns null if it would erase almost everything (e.g. white shirt on white wall).
 */
export function removeBackground(src: HTMLCanvasElement, strength: number): HTMLCanvasElement | null {
  const w = src.width;
  const h = src.height;
  const img = ctx2d(src).getImageData(0, 0, w, h);
  const d = img.data;
  const n = w * h;

  // Backdrop colour per side (median of a thin ring), top / bottom / left / right.
  const ringW = Math.max(2, Math.round(Math.min(w, h) * 0.006));
  const bucket: number[][][] = [[[], [], []], [[], [], []], [[], [], []], [[], [], []]];
  const take = (side: number, x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 128) return;
    bucket[side][0].push(d[i]); bucket[side][1].push(d[i + 1]); bucket[side][2].push(d[i + 2]);
  };
  for (let t = 0; t < ringW; t++) {
    for (let x = 0; x < w; x += 3) { take(0, x, t); take(1, x, h - 1 - t); }
    for (let y = 0; y < h; y += 3) { take(2, t, y); take(3, w - 1 - t, y); }
  }
  const med = (a: number[]) => (a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : -1);
  const sideC = bucket.map((b3) => [med(b3[0]), med(b3[1]), med(b3[2])]);
  const valid = sideC.filter((c) => c[0] >= 0);
  if (!valid.length) return src;
  const glob = [0, 1, 2].map((k) => med(valid.map((c) => c[k])));
  const dist3 = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const bgSide = sideC.map((c) => (c[0] < 0 || dist3(c, glob) > 46 ? glob : c));

  const thr = strength * 2.4; // 0..100 → 0..240
  const thr2 = thr * thr;
  // Colour distance with shadows discounted: split the difference into brightness and chroma parts.
  const bgAt = (x: number, y: number, k: number) => {
    const wt0 = 1 / (y + 2), wt1 = 1 / (h - y + 1), wt2 = 1 / (x + 2), wt3 = 1 / (w - x + 1);
    return (bgSide[0][k] * wt0 + bgSide[1][k] * wt1 + bgSide[2][k] * wt2 + bgSide[3][k] * wt3) / (wt0 + wt1 + wt2 + wt3);
  };
  const diff = (p: number) => {
    const i = p * 4;
    const x = p % w, y = (p / w) | 0;
    const br = bgAt(x, y, 0), bg = bgAt(x, y, 1), bb = bgAt(x, y, 2);
    const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
    const lumD = (dr * 0.3 + dg * 0.59 + db * 0.11);
    // chroma part: remove the brightness component
    const cr = dr - lumD, cg = dg - lumD, cb = db - lumD;
    const chroma2 = cr * cr + cg * cg + cb * cb;
    const lum2 = lumD * lumD * 3;
    // A darker pixel with little chroma change is a shadow — count its brightness difference less.
    const k = lumD < 0 && chroma2 < 18 * 18 ? 0.28 : 1;
    return chroma2 * 1.6 + lum2 * k * k;
  };
  const isBg = (p: number) => d[p * 4 + 3] < 16 || diff(p) <= thr2;

  const removed = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  const push = (p: number) => {
    if (removed[p] || !isBg(p)) return;
    removed[p] = 1;
    queue[tail++] = p;
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  if (tail > n * 0.93) return null;

  // Drop small foreground islands (dust, stray threads, shadow remnants) — keep substantial pieces.
  const lab = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  const st = new Int32Array(n);
  for (let p0 = 0; p0 < n; p0++) {
    if (removed[p0] || lab[p0] >= 0) continue;
    let sp = 0, cnt = 0;
    const id = sizes.length;
    st[sp++] = p0; lab[p0] = id;
    while (sp) {
      const p = st[--sp];
      cnt++;
      const x = p % w;
      if (x > 0 && !removed[p - 1] && lab[p - 1] < 0) { lab[p - 1] = id; st[sp++] = p - 1; }
      if (x < w - 1 && !removed[p + 1] && lab[p + 1] < 0) { lab[p + 1] = id; st[sp++] = p + 1; }
      if (p >= w && !removed[p - w] && lab[p - w] < 0) { lab[p - w] = id; st[sp++] = p - w; }
      if (p < w * (h - 1) && !removed[p + w] && lab[p + w] < 0) { lab[p + w] = id; st[sp++] = p + w; }
    }
    sizes.push(cnt);
  }
  const biggest = Math.max(0, ...sizes);
  for (let p = 0; p < n; p++) if (!removed[p] && sizes[lab[p]] < Math.max(biggest * 0.04, n * 0.0008)) removed[p] = 1;

  // Soft, de-fringed cut edge: two rings of pixels next to the removed area get a graded alpha
  // and have the backdrop colour subtracted, so cut-outs don't carry a halo.
  const out = new Uint8ClampedArray(d);
  const ring = new Uint8Array(n); // 1 = touches removed, 2 = one step further in
  const nb = (p: number, test: (q: number) => boolean) => {
    const x = p % w;
    return (x > 0 && test(p - 1)) || (x < w - 1 && test(p + 1)) || (p >= w && test(p - w)) || (p < w * (h - 1) && test(p + w));
  };
  for (let p = 0; p < n; p++) if (!removed[p] && nb(p, (q) => removed[q] === 1)) ring[p] = 1;
  for (let p = 0; p < n; p++) if (!removed[p] && !ring[p] && nb(p, (q) => ring[q] === 1)) ring[p] = 2;
  const thrD = Math.sqrt(thr2);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if (removed[p]) { out[i + 3] = 0; continue; }
    if (!ring[p]) continue;
    const x = p % w, y = (p / w) | 0;
    const br = bgAt(x, y, 0), bg = bgAt(x, y, 1), bb = bgAt(x, y, 2);
    const dist = Math.sqrt(diff(p));
    const ramp = Math.max(0, Math.min(1, (dist - thrD * 0.5) / (thrD * 0.9 + 1)));
    const a = ring[p] === 1 ? Math.max(0.3, Math.min(0.85, ramp)) : Math.max(0.75, Math.min(1, ramp + 0.35));
    if (ring[p] === 1) {
      out[i] = Math.max(0, Math.min(255, (d[i] - br * (1 - a)) / a));
      out[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - bg * (1 - a)) / a));
      out[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - bb * (1 - a)) / a));
    }
    out[i + 3] = Math.round(out[i + 3] * a);
  }
  const c = newCanvas(w, h);
  ctx2d(c).putImageData(new ImageData(out, w, h), 0, 0);
  return c;
}

/**
 * "Studio clean": keeps the photo but evens out the backdrop — the surface becomes one calm, uniform
 * tone (removing wrinkles, texture, uneven light and soft shadows) while the garment is untouched.
 * `tone` is the target backdrop colour.
 */
export function cleanBackdrop(src: HTMLCanvasElement, strength: number, tone = '#F3F0EA'): HTMLCanvasElement | null {
  const cut = removeBackground(src, strength);
  if (!cut) return null;
  const w = cut.width, h = cut.height;
  const c = newCanvas(w, h);
  const g = ctx2d(c);
  g.fillStyle = tone;
  g.fillRect(0, 0, w, h);
  // soft contact shadow under the piece
  const sh = newCanvas(w, h);
  const sg = ctx2d(sh);
  sg.drawImage(cut, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = 'rgba(40,30,20,0.9)';
  sg.fillRect(0, 0, w, h);
  g.save();
  g.filter = `blur(${Math.max(4, Math.round(Math.min(w, h) * 0.012))}px)`;
  g.globalAlpha = 0.22;
  g.drawImage(sh, 0, Math.round(h * 0.012));
  g.restore();
  g.drawImage(cut, 0, 0);
  return c;
}

/** Crops transparent margins (if any) and adds a small even padding. */
export function trimToContent(src: HTMLCanvasElement, padding = 16): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const { data } = ctx2d(src).getImageData(0, 0, w, h);
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0 || (minX === 0 && minY === 0 && maxX === w - 1 && maxY === h - 1)) return src;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const c = newCanvas(cw + padding * 2, ch + padding * 2);
  ctx2d(c).drawImage(src, minX, minY, cw, ch, padding, padding, cw, ch);
  return c;
}
