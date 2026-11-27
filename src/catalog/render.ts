import { ART } from './art';
import { type Art, type Look, place, svgDoc } from './art/core';
import { studioFinish } from './art/studio';
import type { PieceDef, Variant } from './catalog';
import { TYPES, fieldsFor, pieceName, variantFor } from './catalog';
import type { ColorDef } from './catalog';
import type { RenderSpec } from '../types';
import type { ArtKind } from './art';
import { addGarment, updateGarment } from '../storage/garments';
import { db } from '../storage/database';
import { encodeCanvas, makeThumbnail, newCanvas, ctx2d } from '../imaging/image-resize';
import { trimToContent } from '../imaging/image-import';
import { hasPhoto, loadPhotoManifest, renderPhoto } from './photo';

export function pieceArt(v: Variant, piece: PieceDef, uid: string): Art {
  return studioFinish(ART[piece.art](v.look, uid), uid, v.look);
}

/** One illustration for a whole catalogue entry. Suits are shown as the full set. */
export function previewArt(v: Variant, uid: string): Art {
  const { type } = v;
  if (type.preview) {
    const parts = type.pieces.map((p, i) => pieceArt(v, p, `${uid}p${i}`));
    const [jacket, a, b] = parts;
    const trousers = type.preview === 'suit3' ? b : a;
    const vest = type.preview === 'suit3' ? a : undefined;
    const tw = 600 * 0.6;
    let body = '';
    const defs = parts.map((p) => p.defs).join('');
    if (vest) {
      body += place(trousers, 250, 470, 0.58);
      body += place(vest, 440, 70, 0.62);
      body += place(jacket, 20, 10, 0.64);
      return { w: 800, h: 1000, defs, body };
    }
    body += place(trousers, 120, 455, 0.58);
    body += place(jacket, 120, 0, tw / 600 + 0.0);
    return { w: 600, h: 960, defs, body };
  }
  return pieceArt(v, type.pieces[0], uid);
}

const cache = new Map<string, string>();

/** Small data-URL illustration for catalogue cards. */
export function previewUrl(v: Variant): string {
  let u = cache.get(v.key);
  if (!u) {
    const art = previewArt(v, 'c' + cache.size);
    u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDoc(art, 36))}`;
    cache.set(v.key, u);
  }
  return u;
}

export async function rasterize(art: Art, maxDim = 1200): Promise<HTMLCanvasElement> {
  const PAD = SVG_PAD; // room for the studio finish's soft shadow
  const svg = svgDoc(art, PAD);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const w = art.w + PAD * 2;
    const h = art.h + PAD * 2;
    const s = maxDim / Math.max(w, h);
    const c = newCanvas(w * s, h * s);
    const x = ctx2d(c);
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, c.width, c.height);
    return trimToContent(c, 16);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Render a single wardrobe piece (full-resolution) for a catalogue variant. */
export async function renderPiece(v: Variant, piece: PieceDef): Promise<HTMLCanvasElement> {
  await loadPhotoManifest();
  if (hasPhoto(piece.art)) return renderPhoto(piece.art, v.look, 1.5);
  return rasterize(pieceArt(v, piece, 'r'));
}

/** True when every piece of this catalogue entry has a studio photograph (so its preview is a photo composite). */
export const isPhotoVariant = (v: Variant): boolean => v.type.pieces.every((p) => hasPhoto(p.art));

// Layout of a three-piece suit, taken from the reference photo (1199 × 1312): jacket left, waistcoat and trousers stacked right.
const LAYOUT_3 = { w: 1199, h: 1312, blazer: [108, 41], waistcoat: [785, 86], dressTrousers: [813, 574] } as const;

/** Photo composite of a catalogue entry on a transparent background, laid out like the studio reference. */
async function photoComposite(v: Variant): Promise<HTMLCanvasElement> {
  const kinds = v.type.pieces.map((p) => p.art);
  const parts = await Promise.all(kinds.map((k) => renderPhoto(k, v.look, 1)));
  const pad = 70;
  let W: number;
  let H: number;
  let at: [number, number][];
  if (kinds.length === 3 && kinds[0] === 'blazer' && kinds[1] === 'waistcoat') {
    W = LAYOUT_3.w;
    H = LAYOUT_3.h;
    at = [LAYOUT_3.blazer, LAYOUT_3.waistcoat, LAYOUT_3.dressTrousers] as unknown as [number, number][];
  } else if (kinds.length === 2) {
    const [a, b] = parts;
    W = a.width + b.width + pad * 3;
    H = Math.max(a.height, b.height) + pad * 2;
    at = [
      [pad, H - pad - a.height],
      [pad * 2 + a.width, H - pad - b.height],
    ];
  } else {
    const a = parts[0];
    W = a.width + pad * 2;
    H = a.height + pad * 2;
    at = [[pad, pad]];
  }
  const c = newCanvas(W, H);
  const x = ctx2d(c);
  x.imageSmoothingQuality = 'high';
  parts.forEach((p, i) => {
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.55)';
    x.shadowBlur = 34;
    x.shadowOffsetY = 16;
    x.drawImage(p, at[i][0], at[i][1]);
    x.restore();
  });
  return c;
}

const previewJobs = new Map<string, Promise<string>>();
let previewChain: Promise<unknown> = Promise.resolve();

/** Preview picture URL for a catalogue card. Vector entries resolve instantly; photo entries are tinted one at a time. */
export function previewUrlAsync(v: Variant): Promise<string> {
  let job = previewJobs.get(v.key);
  if (!job) {
    job = (async () => {
      await loadPhotoManifest();
      if (!isPhotoVariant(v)) return previewUrl(v);
      const result = previewChain.then(async () => {
        await new Promise((r) => setTimeout(r, 0)); // keep scrolling smooth
        const c = await photoComposite(v);
        const small = newCanvas(Math.min(720, c.width), (Math.min(720, c.width) / c.width) * c.height);
        const sx = ctx2d(small);
        sx.imageSmoothingQuality = 'high';
        sx.drawImage(c, 0, 0, small.width, small.height);
        const blob = await new Promise<Blob | null>((res) => small.toBlob(res, 'image/webp', 0.86));
        return blob ? URL.createObjectURL(blob) : small.toDataURL('image/png');
      });
      previewChain = result.catch(() => undefined);
      return result;
    })();
    previewJobs.set(v.key, job);
  }
  return job;
}

const SVG_PAD = 48;

/**
 * Adds every piece of a catalogue entry (a suit adds jacket, waistcoat and trousers). Returns the garment count.
 *
 * Saving is instant: each piece is stored straight away with a crisp vector picture, so it shows up in the wardrobe
 * (and is safe in the database) without waiting. The finished high-resolution picture is then prepared in the background.
 */
export async function addVariantToWardrobe(v: Variant, favorite = false): Promise<number> {
  const setName = v.type.pieces.length > 1 ? `${v.color.name}${v.look.pattern !== 'solid' ? ' ' + v.look.pattern : ''} ${v.type.label.toLowerCase()}` : undefined;
  await loadPhotoManifest();
  for (let i = 0; i < v.type.pieces.length; i++) {
    const piece = v.type.pieces[i];
    if (hasPhoto(piece.art)) {
      // Photographic pieces are tinted in milliseconds — store the finished picture directly.
      const canvas = await renderPhoto(piece.art, v.look, 1.5);
      const full = await encodeCanvas(canvas, true);
      const thumb = await makeThumbnail(canvas, 480);
      await addGarment({ fields: { ...fieldsFor(v, piece, setName), favorite }, full, thumb, hasAlpha: true });
      continue;
    }
    const art = pieceArt(v, piece, 'q' + i);
    const blob = new Blob([svgDoc(art, SVG_PAD)], { type: 'image/svg+xml' });
    const img = { blob, width: art.w + SVG_PAD * 2, height: art.h + SVG_PAD * 2 };
    const render: RenderSpec = { typeId: v.type.id, piece: i, color: { ...v.color } };
    const fields = { ...fieldsFor(v, piece, setName), favorite, pending: 'render' as const, render };
    await addGarment({ fields, full: img, thumb: img, hasAlpha: true });
  }
  void processPendingRenders();
  return v.type.pieces.length;
}

let rendering = false;

/** Replaces the instant vector pictures of catalogue pieces with finished high-resolution ones, one at a time. */
export async function processPendingRenders(): Promise<void> {
  if (rendering) return;
  rendering = true;
  const home = db;
  try {
    for (;;) {
      if (db !== home) break; // the account changed underneath us
      const next = (await db.garments.toArray()).find((g) => g.pending === 'render');
      if (!next) break;
      try {
        await loadPhotoManifest();
        const type = TYPES.find((t) => t.id === next.render?.typeId);
        const piece = type?.pieces[next.render?.piece ?? 0];
        if (!type || !piece || !next.render) throw new Error('unknown catalogue piece');
        const canvas = await renderPiece(variantFor(type, next.render.color as ColorDef), piece);
        const full = await encodeCanvas(canvas, true);
        const thumb = await makeThumbnail(canvas, 480);
        await updateGarment(next.id, { pending: undefined, render: undefined }, { full, thumb, hasAlpha: true });
      } catch (e) {
        console.warn('Could not finish picture', e);
        // Keep the vector picture and stop retrying this piece.
        await updateGarment(next.id, { pending: undefined, render: undefined }).catch(() => undefined);
      }
      await new Promise((r) => setTimeout(r, 25)); // let the interface breathe between pieces
    }
  } finally {
    rendering = false;
  }
}

/** Renders any garment kind in a given colour with the studio finish (used by the sample wardrobe). */
export async function renderKind(kind: ArtKind, hex: string, pattern?: Look['pattern']): Promise<HTMLCanvasElement> {
  const t = TYPES.find((x) => x.pieces[0].art === kind);
  const look: Look = { base: hex, pattern: pattern ?? t?.pattern ?? 'solid', metal: t?.metal };
  return rasterize(studioFinish(ART[kind](look, 'k'), 'k', look));
}

export { pieceName };
