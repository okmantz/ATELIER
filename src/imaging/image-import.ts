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
 * Removes a plain backdrop: flood-fills inwards from the border, treating every pixel within
 * `strength` colour-distance of the backdrop colour as background. Pure image processing.
 * Returns null if it would erase almost everything (e.g. white shirt on white wall).
 */
export function removeBackground(src: HTMLCanvasElement, strength: number): HTMLCanvasElement | null {
  const w = src.width;
  const h = src.height;
  const img = ctx2d(src).getImageData(0, 0, w, h);
  const d = img.data;

  // Backdrop colour = average of border samples.
  let r = 0, g = 0, b = 0, n = 0;
  const sample = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 128) return;
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
  };
  for (let x = 0; x < w; x += 4) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += 4) { sample(0, y); sample(w - 1, y); }
  if (!n) return src;
  r /= n; g /= n; b /= n;

  const thr = strength * 2.4; // 0..100 → 0..240 euclidean RGB distance
  const thr2 = thr * thr;
  const isBg = (p: number) => {
    const i = p * 4;
    if (d[i + 3] < 16) return true;
    const dr = d[i] - r, dg = d[i + 1] - g, db_ = d[i + 2] - b;
    return dr * dr + dg * dg + db_ * db_ <= thr2;
  };

  const removed = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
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
  if (tail > w * h * 0.93) return null;

  // Soft, de-fringed cut edge: two rings of pixels next to the removed area get a graded alpha
  // and have the backdrop colour subtracted, so cut-outs don't carry a halo.
  const out = new Uint8ClampedArray(d);
  const ring = new Uint8Array(w * h); // 1 = touches removed, 2 = one step further in
  const nb = (p: number, test: (q: number) => boolean) => {
    const x = p % w;
    return (x > 0 && test(p - 1)) || (x < w - 1 && test(p + 1)) || (p >= w && test(p - w)) || (p < w * (h - 1) && test(p + w));
  };
  for (let p = 0; p < w * h; p++) if (!removed[p] && nb(p, (q) => removed[q] === 1)) ring[p] = 1;
  for (let p = 0; p < w * h; p++) if (!removed[p] && !ring[p] && nb(p, (q) => ring[q] === 1)) ring[p] = 2;
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (removed[p]) {
      out[i + 3] = 0;
      continue;
    }
    if (!ring[p]) continue;
    const dr = d[i] - r, dg = d[i + 1] - g, db_ = d[i + 2] - b;
    const dist = Math.sqrt(dr * dr + dg * dg + db_ * db_);
    const ramp = Math.max(0, Math.min(1, (dist - thr * 0.5) / (thr * 0.9 + 1)));
    const a = ring[p] === 1 ? Math.max(0.3, Math.min(0.85, ramp)) : Math.max(0.75, Math.min(1, ramp + 0.35));
    if (ring[p] === 1) {
      for (let k = 0; k < 3; k++) {
        const bgv = k === 0 ? r : k === 1 ? g : b;
        out[i + k] = Math.max(0, Math.min(255, (d[i + k] - bgv * (1 - a)) / a));
      }
    }
    out[i + 3] = Math.round(out[i + 3] * a);
  }
  const c = newCanvas(w, h);
  ctx2d(c).putImageData(new ImageData(out, w, h), 0, 0);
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
