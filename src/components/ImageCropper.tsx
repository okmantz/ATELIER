import { useEffect, useMemo, useRef, useState } from 'react';
import type { CropRect } from '../imaging/auto-crop';

type Mode = 'move' | 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r';

const MIN = 0.08;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Draggable crop box over an image. Works in image fractions, supports move, edge and corner
 * handles and an optional aspect lock (width / height in image pixels).
 */
export function ImageCropper({ canvas, crop, onChange, aspect, snap }: { canvas: HTMLCanvasElement; crop: CropRect; onChange: (c: CropRect) => void; aspect: number | null; snap?: CropRect | null }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const url = useMemo(() => canvas.toDataURL('image/jpeg', 0.92), [canvas]);
  const drag = useRef<{ mode: Mode; sx: number; sy: number; start: CropRect } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Displayed image rectangle (object-fit: contain, with breathing room for the handles).
  const pad = 18;
  const iw = canvas.width;
  const ih = canvas.height;
  const k = Math.min(Math.max(1, box.w - pad * 2) / iw, Math.max(1, box.h - pad * 2) / ih);
  const dw = iw * k;
  const dh = ih * k;
  const ox = (box.w - dw) / 2;
  const oy = (box.h - dh) / 2;

  const hit = (px: number, py: number): Mode | null => {
    const x0 = ox + crop.x * dw, y0 = oy + crop.y * dh, x1 = x0 + crop.w * dw, y1 = y0 + crop.h * dh;
    const r = 34;
    const near = (a: number, b: number) => Math.abs(a - b) < r;
    const inX = px > x0 - r && px < x1 + r;
    const inY = py > y0 - r && py < y1 + r;
    if (near(px, x0) && near(py, y0)) return 'tl';
    if (near(px, x1) && near(py, y0)) return 'tr';
    if (near(px, x0) && near(py, y1)) return 'bl';
    if (near(px, x1) && near(py, y1)) return 'br';
    if (inX && near(py, y0) && px > x0 + r && px < x1 - r) return 't';
    if (inX && near(py, y1) && px > x0 + r && px < x1 - r) return 'b';
    if (inY && near(px, x0) && py > y0 + r && py < y1 - r) return 'l';
    if (inY && near(px, x1) && py > y0 + r && py < y1 - r) return 'r';
    if (px > x0 && px < x1 && py > y0 && py < y1) return 'move';
    return null;
  };

  const down = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mode = hit(e.clientX - rect.left, e.clientY - rect.top);
    if (!mode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, sx: e.clientX, sy: e.clientY, start: crop };
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !dw || !dh) return;
    const dx = (e.clientX - d.sx) / dw;
    const dy = (e.clientY - d.sy) / dh;
    let { x, y, w, h } = d.start;
    const right = x + w, bottom = y + h;
    if (d.mode === 'move') {
      x = clamp(x + dx, 0, 1 - w);
      y = clamp(y + dy, 0, 1 - h);
    } else {
      let nx = x, ny = y, nr = right, nb = bottom;
      if (d.mode.includes('l')) nx = clamp(x + dx, 0, right - MIN);
      if (d.mode.includes('r') && d.mode !== 'tl' && d.mode !== 'bl') nr = clamp(right + dx, x + MIN, 1);
      if (d.mode === 'tr' || d.mode === 'br') nr = clamp(right + dx, x + MIN, 1);
      if (d.mode === 'tl' || d.mode === 'bl') nx = clamp(x + dx, 0, right - MIN);
      if (d.mode === 't' || d.mode === 'tl' || d.mode === 'tr') ny = clamp(y + dy, 0, bottom - MIN);
      if (d.mode === 'b' || d.mode === 'bl' || d.mode === 'br') nb = clamp(bottom + dy, y + MIN, 1);
      if (d.mode === 'l') nr = right;
      if (d.mode === 'r') nx = x;
      if (aspect) {
        // Keep the pixel aspect ratio; anchor the opposite corner/edge.
        const ratio = (aspect * ih) / iw; // w/h in fraction space
        let nw = nr - nx;
        let nh = nb - ny;
        const corner = d.mode.length === 2;
        if (corner || d.mode === 'l' || d.mode === 'r') nh = nw / ratio;
        else nw = nh * ratio;
        const anchorX = d.mode.includes('l') ? right : d.mode.includes('r') ? x : x + w / 2;
        const anchorY = d.mode.includes('t') ? bottom : d.mode.includes('b') ? y : y + h / 2;
        const maxW = d.mode.includes('l') ? anchorX : d.mode.includes('r') ? 1 - anchorX : Math.min(anchorX, 1 - anchorX) * 2;
        const maxH = d.mode.includes('t') ? anchorY : d.mode.includes('b') ? 1 - anchorY : Math.min(anchorY, 1 - anchorY) * 2;
        const sc = Math.min(1, maxW / nw, maxH / nh);
        nw *= sc;
        nh *= sc;
        nw = Math.max(nw, MIN);
        nh = nw / ratio;
        nx = d.mode.includes('l') ? anchorX - nw : d.mode.includes('r') ? anchorX : anchorX - nw / 2;
        ny = d.mode.includes('t') ? anchorY - nh : d.mode.includes('b') ? anchorY : anchorY - nh / 2;
        nr = nx + nw;
        nb = ny + nh;
      }
      x = nx; y = ny; w = nr - nx; h = nb - ny;
    }
    // Magnetic edges: when no aspect is locked, an edge dragged close to the detected garment edge clicks onto it.
    if (snap && !aspect && d.mode !== 'move') {
      const T = 0.012;
      if (d.mode.includes('l') && Math.abs(x - snap.x) < T) { w += x - snap.x; x = snap.x; }
      if (d.mode.includes('t') && Math.abs(y - snap.y) < T) { h += y - snap.y; y = snap.y; }
      if (d.mode.includes('r') && d.mode !== 'l' && Math.abs(x + w - (snap.x + snap.w)) < T) w = snap.x + snap.w - x;
      if (d.mode.includes('b') && d.mode !== 'tl' && Math.abs(y + h - (snap.y + snap.h)) < T) h = snap.y + snap.h - y;
    }
    onChange({ x, y, w, h });
  };

  const up = () => {
    drag.current = null;
  };

  return (
    <div className="cropper" ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {box.w > 0 && (
        <>
          <img src={url} alt="" draggable={false} style={{ left: ox, top: oy, width: dw, height: dh }} />
          {snap && <div className="snap-box" style={{ left: ox + snap.x * dw, top: oy + snap.y * dh, width: snap.w * dw, height: snap.h * dh }} />}
          <div className="crop-box" style={{ left: ox + crop.x * dw, top: oy + crop.y * dh, width: crop.w * dw, height: crop.h * dh }}>
            <span className="thirds" />
            <i className="h tl" />
            <i className="h tr" />
            <i className="h bl" />
            <i className="h br" />
            <i className="e t" />
            <i className="e b" />
            <i className="e l" />
            <i className="e r" />
          </div>
        </>
      )}
    </div>
  );
}
