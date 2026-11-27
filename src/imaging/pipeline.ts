import { ctx2d, newCanvas } from './image-resize';
import { cleanBackdrop, removeBackground, rotateQuarter, trimToContent } from './image-import';
import { autoEnhance } from './enhance';
import { cropRect, type CropRect } from './auto-crop';

export interface EditState {
  turns: number;
  /** Straighten angle in degrees (−15 … 15). */
  angle: number;
  crop: CropRect;
  /** Auto-enhance amount 0‥100 (0 = off). */
  enhance: number;
  bg: boolean;
  bgStrength: number;
  /** Keep the photo but even out the backdrop to one calm studio tone (alternative to cut-out). */
  studio?: boolean;
}

/** Rotate by quarter turns, then straighten by a small angle, keeping the largest clean rectangle. */
export function rotateAny(src: HTMLCanvasElement, turns: number, angleDeg: number): HTMLCanvasElement {
  const q = rotateQuarter(src, turns);
  if (Math.abs(angleDeg) < 0.05) return q;
  const a = (Math.abs(angleDeg) * Math.PI) / 180;
  const w = q.width;
  const h = q.height;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const k = Math.min(w / (w * cos + h * sin), h / (w * sin + h * cos));
  const c = newCanvas(w * k, h * k);
  const x = ctx2d(c);
  x.imageSmoothingQuality = 'high';
  x.translate(c.width / 2, c.height / 2);
  x.rotate((angleDeg * Math.PI) / 180);
  x.drawImage(q, -w / 2, -h / 2);
  return c;
}

export function buildImage(source: HTMLCanvasElement, st: EditState): { canvas: HTMLCanvasElement; warn: boolean } {
  let c = rotateAny(source, st.turns, st.angle);
  c = cropRect(c, st.crop);
  if (st.enhance > 0) c = autoEnhance(c, st.enhance);
  let warn = false;
  if (st.bg) {
    const r = removeBackground(c, st.bgStrength);
    if (r) c = trimToContent(r, 18);
    else warn = true;
  } else if (st.studio) {
    const r = cleanBackdrop(c, st.bgStrength);
    if (r) c = r;
    else warn = true;
  }
  return { canvas: c, warn };
}
