import { ctx2d, newCanvas } from './image-resize';

/**
 * One-tap clean-up for phone photos of garments: levels stretch (uniform across channels so hues
 * don't shift), a touch of vibrance and a light unsharp mask. `amount` is 0‥100.
 */
export function autoEnhance(src: HTMLCanvasElement, amount: number): HTMLCanvasElement {
  if (amount <= 0) return src;
  const w = src.width;
  const h = src.height;
  const img = ctx2d(src).getImageData(0, 0, w, h);
  const d = img.data;
  const k = Math.min(1, amount / 100);

  // Neutral-backdrop white balance: if the surface the piece lies on is nearly grey/white, a colour
  // cast on it (warm indoor light, cool shade) is removed from the whole picture.
  {
    const rs: number[] = [], gs: number[] = [], bs: number[] = [];
    const t = Math.max(2, Math.round(Math.min(w, h) * 0.01));
    const grab = (x: number, y: number) => {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 200) { rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]); }
    };
    for (let q = 0; q < t; q++) {
      for (let x = 0; x < w; x += 4) { grab(x, q); grab(x, h - 1 - q); }
      for (let y = 0; y < h; y += 4) { grab(q, y); grab(w - 1 - q, y); }
    }
    const md = (a: number[]) => (a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : 0);
    const br = md(rs), bg = md(gs), bb = md(bs);
    const lum = (br + bg + bb) / 3;
    const spread = Math.max(br, bg, bb) - Math.min(br, bg, bb);
    if (rs.length > 20 && lum > 95 && spread < 46 && spread > 3) {
      const gr = Math.max(0.86, Math.min(1.16, lum / Math.max(1, br)));
      const gg = Math.max(0.86, Math.min(1.16, lum / Math.max(1, bg)));
      const gb = Math.max(0.86, Math.min(1.16, lum / Math.max(1, bb)));
      const m = 0.85 * k;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.min(255, d[i] * (1 + (gr - 1) * m));
        d[i + 1] = Math.min(255, d[i + 1] * (1 + (gg - 1) * m));
        d[i + 2] = Math.min(255, d[i + 2] * (1 + (gb - 1) * m));
      }
    }
  }

  // Luminance histogram (opaque pixels only).
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++;
    n++;
  }
  if (!n) return src;
  const pct = (p: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= n * p) return v;
    }
    return 255;
  };
  const lo = Math.min(pct(0.004), 36);
  const hi = Math.max(pct(0.996), 190);
  const scale = 255 / Math.max(40, hi - lo);
  const sat = 1 + 0.12 * k;

  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const stretched = (v - lo) * scale;
    // gentle S-curve keeps midtones natural
    const t = Math.max(0, Math.min(255, stretched)) / 255;
    const curved = t + 0.06 * Math.sin(t * Math.PI * 2) * -1 * 0.5;
    lut[v] = Math.round(255 * Math.max(0, Math.min(1, v * (1 - k) / 255 + curved * k)));
  }
  const out = new Uint8ClampedArray(d.length);
  for (let i = 0; i < d.length; i += 4) {
    let r = lut[d[i]];
    let g = lut[d[i + 1]];
    let b = lut[d[i + 2]];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    r = l + (r - l) * sat;
    g = l + (g - l) * sat;
    b = l + (b - l) * sat;
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = d[i + 3];
  }

  // Unsharp mask (3×3 box blur difference), applied only where there's real detail.
  const amountS = 0.55 * k;
  const sharp = new Uint8ClampedArray(out);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = (y * w + x) * 4;
      if (out[p + 3] < 16) continue;
      for (let c = 0; c < 3; c++) {
        const blur =
          (out[p + c - 4] + out[p + c + 4] + out[p + c - w * 4] + out[p + c + w * 4] + out[p + c - w * 4 - 4] + out[p + c - w * 4 + 4] + out[p + c + w * 4 - 4] + out[p + c + w * 4 + 4] + out[p + c]) / 9;
        const diff = out[p + c] - blur;
        if (Math.abs(diff) > 2) sharp[p + c] = out[p + c] + diff * amountS * 1.6;
      }
    }
  }
  const c = newCanvas(w, h);
  ctx2d(c).putImageData(new ImageData(sharp, w, h), 0, 0);
  return c;
}
