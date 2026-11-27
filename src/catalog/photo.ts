import type { ArtKind } from './art';
import { fabric, hiTone, isDark, type Look } from './art/core';
import { hexToRgb } from '../engine/color-harmony';
import { ctx2d, newCanvas } from '../imaging/image-resize';

/**
 * Photographic catalogue pieces.
 *
 * A "photo base" is a studio photograph of a garment reduced to a neutral shading map (see
 * tools/extract_photo_base.py): the real folds, weave and sheen, with no colour. At runtime it is tinted to
 * any colour (and given a pattern), so one photograph yields every colourway with genuine photographic detail.
 *
 * Which kinds have one is listed in public/catalog-photos/manifest.json — drop a new <kind>.webp in that
 * folder, add the kind to the list, and the catalogue switches to it with no code change.
 */

const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');

let manifest: Promise<Set<string>> | null = null;
let known = new Set<string>();

export function loadPhotoManifest(): Promise<Set<string>> {
  if (!manifest) {
    manifest = fetch(`${BASE}catalog-photos/manifest.json`)
      .then((r) => (r.ok ? r.json() : { kinds: [] }))
      .then((j: { kinds?: string[] }) => (known = new Set(j.kinds ?? [])))
      .catch(() => (known = new Set()));
  }
  return manifest;
}

export const hasPhoto = (kind: ArtKind | string): boolean => known.has(kind);

interface Base {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}
const bases = new Map<string, Promise<Base>>();

function loadBase(kind: string): Promise<Base> {
  let p = bases.get(kind);
  if (!p) {
    p = new Promise<Base>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const c = newCanvas(img.naturalWidth, img.naturalHeight);
        const x = ctx2d(c);
        x.drawImage(img, 0, 0);
        resolve({ w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data });
      };
      img.onerror = () => reject(new Error(`photo base missing: ${kind}`));
      img.src = `${BASE}catalog-photos/${kind}.webp`;
    });
    bases.set(kind, p);
  }
  return p;
}

export async function photoSize(kind: string): Promise<{ w: number; h: number }> {
  const b = await loadBase(kind);
  return { w: b.w, h: b.h };
}

/** Flat colour + pattern, at the photo's pixel size. */
async function colourTexture(look: Look, w: number, h: number): Promise<Uint8ClampedArray> {
  const c = newCanvas(w, h);
  const x = ctx2d(c);
  x.fillStyle = look.base;
  x.fillRect(0, 0, w, h);
  if (look.pattern !== 'solid') {
    const fab = fabric('ph', look);
    if (fab.defs.includes('<pattern')) {
      const scale: Record<string, number> = { check: 0.5, plaid: 0.7, windowpane: 0.8, houndstooth: 0.55, herringbone: 0.85 };
      const k = scale[look.pattern] ?? 1;
      const patDef = fab.defs.slice(0, fab.defs.indexOf('</pattern>') + 10).replace('<pattern ', `<pattern patternTransform="scale(${k})" `);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>${patDef}</defs><rect width="${w}" height="${h}" fill="url(#ph-pat)"/></svg>`;
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      try {
        const im = new Image();
        im.src = url;
        await im.decode();
        x.globalAlpha = look.pattern === 'check' || look.pattern === 'plaid' ? 0.6 : 1;
        x.drawImage(im, 0, 0, w, h);
        x.globalAlpha = 1;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  }
  return x.getImageData(0, 0, w, h).data;
}

/** Deterministic hash noise for fabric flecks. */
const noise = (i: number) => {
  let n = (i * 374761393 + 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

/**
 * Tint a photo base to a colour. Returns a transparent-background canvas at `scale` × the photo's size.
 * Dark colours get a gentle sheen lift so the weave and folds stay visible; the white shirt cuffs and pocket square
 * of the source stay white.
 */
export async function renderPhoto(kind: string, look: Look, scale = 1.5): Promise<HTMLCanvasElement> {
  const base = await loadBase(kind);
  const tex = await colourTexture(look, base.w, base.h);
  const out = newCanvas(base.w, base.h);
  const ox = ctx2d(out);
  const img = ox.createImageData(base.w, base.h);
  const d = img.data;
  const src = base.data;
  const dark = isDark(look.base);
  const rgb = hexToRgb(look.base);
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  // Exposure: very light colours need less lift, very dark ones more sheen.
  const lo = 0.46 + 0.18 * lum;
  const hi = 1.12 + 0.1 * (1 - lum);
  const sheen = dark ? 0.2 : 0.08 + 0.1 * (1 - lum);
  const sheenTone = hexToRgb(hiTone(hiTone(look.base)));
  const grain = look.pattern === 'tweed' ? 0.2 : 0.05;
  for (let i = 0, p = 0; i < src.length; i += 4, p++) {
    const a = src[i + 3];
    if (a === 0) continue;
    const s = src[i] / 255;
    const acc = src[i + 1] / 255;
    const m = lo + (hi - lo) * Math.pow(s, 1.15);
    const sp = Math.pow(s, 2.6) * sheen;
    const g = 1 + (noise(p) - 0.5) * grain;
    let r = tex[i] * m * g + sheenTone.r * sp;
    let gg = tex[i + 1] * m * g + sheenTone.g * sp;
    let b = tex[i + 2] * m * g + sheenTone.b * sp;
    if (acc > 0) {
      const sh = 0.93 + 0.07 * noise(p + 17);
      r += (246 * sh - r) * acc;
      gg += (244 * sh - gg) * acc;
      b += (238 * sh - b) * acc;
    }
    d[i] = r;
    d[i + 1] = gg;
    d[i + 2] = b;
    d[i + 3] = a;
  }
  ox.putImageData(img, 0, 0);
  if (scale === 1) return out;
  const big = newCanvas(base.w * scale, base.h * scale);
  const bx = big.getContext('2d')!;
  bx.imageSmoothingQuality = 'high';
  bx.drawImage(out, 0, 0, big.width, big.height);
  return big;
}
