import { ART } from './art';
import { type Art, type Look, place, svgDoc } from './art/core';
import { studioFinish } from './art/studio';
import type { PieceDef, Variant } from './catalog';
import { TYPES, fieldsFor, pieceName } from './catalog';
import type { ArtKind } from './art';
import { addGarment } from '../storage/garments';
import { encodeCanvas, makeThumbnail, newCanvas, ctx2d } from '../imaging/image-resize';
import { trimToContent } from '../imaging/image-import';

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

export async function rasterize(art: Art, maxDim = 1400): Promise<HTMLCanvasElement> {
  const PAD = 48; // room for the studio finish's soft shadow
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
  return rasterize(pieceArt(v, piece, 'r'));
}

/** Adds every piece of a catalogue entry (a suit adds jacket, waistcoat and trousers). Returns the garment count. */
export async function addVariantToWardrobe(v: Variant, favorite = false): Promise<number> {
  const setName = v.type.pieces.length > 1 ? `${v.color.name}${v.look.pattern !== 'solid' ? ' ' + v.look.pattern : ''} ${v.type.label.toLowerCase()}` : undefined;
  for (const piece of v.type.pieces) {
    const canvas = await renderPiece(v, piece);
    const full = await encodeCanvas(canvas, true);
    const thumb = await makeThumbnail(canvas, 480);
    const fields = { ...fieldsFor(v, piece, setName), favorite };
    await addGarment({ fields, full, thumb, hasAlpha: true });
  }
  return v.type.pieces.length;
}

/** Renders any garment kind in a given colour with the studio finish (used by the sample wardrobe). */
export async function renderKind(kind: ArtKind, hex: string, pattern?: Look['pattern']): Promise<HTMLCanvasElement> {
  const t = TYPES.find((x) => x.pieces[0].art === kind);
  const look: Look = { base: hex, pattern: pattern ?? t?.pattern ?? 'solid', metal: t?.metal };
  return rasterize(studioFinish(ART[kind](look, 'k'), 'k', look));
}

export { pieceName };
