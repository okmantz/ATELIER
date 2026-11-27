import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { analyseSubject, type CropRect } from '../imaging/auto-crop';

type Range = { min: number; max: number; step: number };
interface Caps {
  torch?: boolean;
  zoom?: Range;
  exposure?: Range;
}

type TrackCaps = MediaTrackCapabilities & { torch?: boolean; zoom?: Range; exposureCompensation?: Range; focusMode?: string[] };
type ImageCaptureLike = {
  takePhoto: (o?: { imageWidth?: number; imageHeight?: number }) => Promise<Blob>;
  getPhotoCapabilities?: () => Promise<{ imageWidth?: { max: number }; imageHeight?: { max: number } }>;
};
declare const ImageCapture: undefined | (new (t: MediaStreamTrack) => ImageCaptureLike);

type Tone = 'idle' | 'warn' | 'ok';
type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

const TICK = 220; // ms between live analyses
const STEADY_TICKS = 4; // consecutive calm frames before "steady"
const AUTO_TICKS = 6; // consecutive good frames before auto-capture

/**
 * In-app camera built for flat-lay garment photos:
 *  - live subject detection draws a box around the piece and coaches you ("move closer", "hold steady");
 *  - optional level indicator (hold the phone flat above the piece) and steadiness check;
 *  - auto-capture once the piece is framed and still, or a 3 s / 10 s timer;
 *  - tap to focus, pinch / slider zoom, exposure, torch, grid;
 *  - full-resolution still via ImageCapture (video frame as fallback).
 */
export function CameraCapture({ onCapture, onClose, onGallery, onFallback }: { onCapture: (blob: Blob) => void; onClose: () => void; onGallery: () => void; onFallback: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [caps, setCaps] = useState<Caps>({});
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [exposure, setExposure] = useState(0);
  const [grid, setGrid] = useState(false);
  const [auto, setAuto] = useState(false);
  const [timer, setTimer] = useState<0 | 3 | 10>(0);
  const [count, setCount] = useState<number | null>(null);
  const [focusPt, setFocusPt] = useState<{ x: number; y: number; k: number } | null>(null);
  const [shot, setShot] = useState(false);
  const [box, setBox] = useState<CropRect | null>(null);
  const [hint, setHint] = useState<{ text: string; tone: Tone }>({ text: 'Lay the piece flat on a plain surface', tone: 'idle' });
  const [tilt, setTilt] = useState<{ x: number; y: number } | null>(null);
  const [levelOn, setLevelOn] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // live-analysis state kept out of React renders
  const live = useRef({ prevSmall: null as Uint8ClampedArray | null, prevBox: null as CropRect | null, calm: 0, good: 0, busy: false, auto: false, count: null as number | null });
  live.current.auto = auto;
  live.current.count = count;
  const timerRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    let alive = true;
    setReady(false);
    setError(null);
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser can’t open the camera here.');
        return;
      }
      try {
        stop();
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 4096 }, height: { ideal: 3072 } },
        });
        if (!alive) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.current = s;
        const track = s.getVideoTracks()[0];
        const c = (track.getCapabilities?.() ?? {}) as TrackCaps;
        setCaps({ torch: !!c.torch, zoom: c.zoom, exposure: c.exposureCompensation && c.exposureCompensation.max > c.exposureCompensation.min ? c.exposureCompensation : undefined });
        setZoom(c.zoom?.min ?? 1);
        setExposure(0);
        setTorch(false);
        // Continuous autofocus where the device supports it.
        if (c.focusMode?.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => undefined);
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => undefined);
        }
        setReady(true);
      } catch (e) {
        const name = (e as DOMException)?.name;
        setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'Camera access was blocked. Allow it in your browser settings, or use your phone’s camera instead.' : 'The camera couldn’t be started on this device.');
      }
    })();
    return () => {
      alive = false;
      stop();
    };
  }, [facing, stop]);

  const track = () => stream.current?.getVideoTracks()[0];

  // ---- measure the stage so the detection box can be drawn in screen pixels --------------------
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // ---- level indicator --------------------------------------------------------------------------
  useEffect(() => {
    if (!levelOn) return;
    const on = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      setTilt({ x: Math.max(-30, Math.min(30, e.gamma)), y: Math.max(-30, Math.min(30, e.beta)) });
    };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, [levelOn]);

  const toggleLevel = async () => {
    if (levelOn) {
      setLevelOn(false);
      setTilt(null);
      return;
    }
    const D = (typeof DeviceOrientationEvent !== 'undefined' ? DeviceOrientationEvent : undefined) as OrientationCtor | undefined;
    if (D?.requestPermission) {
      try {
        if ((await D.requestPermission()) !== 'granted') return;
      } catch {
        return;
      }
    }
    setLevelOn(true);
  };

  const tiltDeg = tilt ? Math.hypot(tilt.x, tilt.y) : null;

  // ---- capture ----------------------------------------------------------------------------------
  const capture = useCallback(async () => {
    const v = video.current;
    const t = track();
    if (!v || !t) return;
    setShot(true);
    setTimeout(() => setShot(false), 160);
    try {
      if (typeof ImageCapture !== 'undefined') {
        const ic = new ImageCapture(t);
        let opts: { imageWidth?: number; imageHeight?: number } | undefined;
        try {
          const pc = await ic.getPhotoCapabilities?.();
          if (pc?.imageWidth?.max && pc?.imageHeight?.max) opts = { imageWidth: pc.imageWidth.max, imageHeight: pc.imageHeight.max };
        } catch {
          /* use defaults */
        }
        const blob = await ic.takePhoto(opts).catch(() => ic.takePhoto().catch(() => null));
        if (blob && blob.size > 20000) {
          onCapture(blob);
          return;
        }
      }
    } catch {
      /* fall back to the video frame */
    }
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0);
    c.toBlob((b) => b && onCapture(b), 'image/jpeg', 0.96);
  }, [onCapture]);

  const cancelCountdown = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setCount(null);
  };

  const startCountdown = useCallback(
    (secs: number) => {
      if (timerRef.current) return;
      if (secs <= 0) {
        void capture();
        return;
      }
      setCount(secs);
      const step = (left: number) => {
        timerRef.current = window.setTimeout(() => {
          if (left <= 1) {
            timerRef.current = null;
            setCount(null);
            void capture();
          } else {
            setCount(left - 1);
            step(left - 1);
          }
        }, 1000);
      };
      step(secs);
    },
    [capture],
  );

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const shutter = () => {
    if (!ready) return;
    if (count != null) cancelCountdown();
    else startCountdown(timer);
  };

  // ---- live analysis loop -----------------------------------------------------------------------
  useEffect(() => {
    if (!ready) return;
    const small = document.createElement('canvas');
    const mini = document.createElement('canvas');
    mini.width = 32;
    mini.height = 32;
    const sctx = small.getContext('2d', { willReadFrequently: true });
    const mctx = mini.getContext('2d', { willReadFrequently: true });
    const id = window.setInterval(() => {
      const v = video.current;
      const L = live.current;
      if (!v || !sctx || !mctx || !v.videoWidth || L.busy || L.count != null) return;
      L.busy = true;
      try {
        const k = 200 / Math.max(v.videoWidth, v.videoHeight);
        small.width = Math.round(v.videoWidth * k);
        small.height = Math.round(v.videoHeight * k);
        sctx.drawImage(v, 0, 0, small.width, small.height);

        // motion: mean absolute difference of a 32×32 greyscale thumbnail
        mctx.drawImage(v, 0, 0, 32, 32);
        const m = mctx.getImageData(0, 0, 32, 32).data;
        let motion = 0;
        if (L.prevSmall) {
          for (let i = 0; i < m.length; i += 4) motion += Math.abs(m[i] - L.prevSmall[i]) + Math.abs(m[i + 1] - L.prevSmall[i + 1]) + Math.abs(m[i + 2] - L.prevSmall[i + 2]);
          motion /= (m.length / 4) * 3;
        } else motion = 99;
        L.prevSmall = new Uint8ClampedArray(m);

        const info = analyseSubject(small);
        const r = info?.tight ?? null;
        let moved = 0;
        if (r && L.prevBox) moved = Math.max(Math.abs(r.x - L.prevBox.x), Math.abs(r.y - L.prevBox.y), Math.abs(r.w - L.prevBox.w), Math.abs(r.h - L.prevBox.h));
        L.prevBox = r;
        L.calm = motion < 4.5 && moved < 0.025 ? L.calm + 1 : 0;
        const steady = L.calm >= STEADY_TICKS;

        let text = 'Lay the piece flat on a plain surface';
        let tone: Tone = 'idle';
        let good = false;
        if (!info || !r || info.confidence < 0.12) {
          setBox(null);
        } else {
          setBox(r);
          const cover = info.coverage;
          const edgeHit = r.x < 0.012 || r.y < 0.012 || r.x + r.w > 0.988 || r.y + r.h > 0.988;
          if (edgeHit) { text = 'Keep the whole piece in frame'; tone = 'warn'; }
          else if (cover < 0.2) { text = 'Move closer'; tone = 'warn'; }
          else if (cover > 0.88) { text = 'Move back a little'; tone = 'warn'; }
          else if (!steady) { text = 'Hold steady…'; tone = 'idle'; }
          else { text = 'Perfect — ready'; tone = 'ok'; good = true; }
        }
        if (tiltDegRef.current != null && tiltDegRef.current > 12 && tone !== 'warn') { text = 'Hold the phone flat above the piece'; tone = 'warn'; good = false; }
        setHint((h) => (h.text === text && h.tone === tone ? h : { text, tone }));

        L.good = good ? L.good + 1 : 0;
        if (L.auto && L.good >= AUTO_TICKS) {
          L.good = 0;
          startCountdown(0);
        }
      } finally {
        L.busy = false;
      }
    }, TICK);
    return () => window.clearInterval(id);
  }, [ready, startCountdown]);

  const tiltDegRef = useRef<number | null>(null);
  tiltDegRef.current = tiltDeg;

  // ---- controls ---------------------------------------------------------------------------------
  const applyTorch = async (on: boolean) => {
    setTorch(on);
    try {
      await track()?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
    } catch {
      setTorch(false);
    }
  };

  const applyZoom = async (z: number) => {
    setZoom(z);
    try {
      await track()?.applyConstraints({ advanced: [{ zoom: z } as MediaTrackConstraintSet] });
    } catch {
      /* ignore */
    }
  };

  const applyExposure = async (e: number) => {
    setExposure(e);
    try {
      await track()?.applyConstraints({ advanced: [{ exposureCompensation: e } as MediaTrackConstraintSet] });
    } catch {
      /* ignore */
    }
  };

  // tap to focus + pinch to zoom
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ startDist: 0, startZoom: 1, moved: false, downAt: 0, sx: 0, sy: 0 });

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 1) {
      g.moved = false;
      g.downAt = Date.now();
      g.sx = e.clientX;
      g.sy = e.clientY;
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.startDist = Math.hypot(a.x - b.x, a.y - b.y);
      g.startZoom = zoom;
      g.moved = true;
    }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 2 && caps.zoom) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const z = Math.max(caps.zoom.min, Math.min(Math.min(caps.zoom.max, caps.zoom.min + 4), g.startZoom * (d / Math.max(1, g.startDist))));
      void applyZoom(z);
    } else if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 10) g.moved = true;
  };
  const onUp = async (e: React.PointerEvent<HTMLDivElement>) => {
    const had = pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!had || g.moved || Date.now() - g.downAt > 450 || pointers.current.size) return;
    const r = e.currentTarget.getBoundingClientRect();
    setFocusPt({ x: e.clientX - r.left, y: e.clientY - r.top, k: Date.now() });
    setTimeout(() => setFocusPt(null), 900);
    try {
      await track()?.applyConstraints({
        advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }] } as unknown as MediaTrackConstraintSet],
      });
    } catch {
      /* focus control isn't available everywhere */
    }
  };

  // ---- detection box in screen pixels (video is object-fit: cover) -------------------------------
  const v = video.current;
  let boxStyle: React.CSSProperties | null = null;
  if (box && v?.videoWidth && size.w) {
    const sc = Math.max(size.w / v.videoWidth, size.h / v.videoHeight);
    const dw = v.videoWidth * sc;
    const dh = v.videoHeight * sc;
    const ox = (size.w - dw) / 2;
    const oy = (size.h - dh) / 2;
    const mirror = facing === 'user';
    const bx = mirror ? 1 - box.x - box.w : box.x;
    boxStyle = { left: ox + bx * dw, top: oy + box.y * dh, width: box.w * dw, height: box.h * dh };
  }

  const bubble = tilt ? { transform: `translate(${(tilt.x / 30) * 18}px, ${(tilt.y / 30) * 18}px)` } : undefined;

  return (
    <div className="camera" role="dialog" aria-label="Camera">
      <div className="camera-stage" ref={stage} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <video ref={video} playsInline muted autoPlay className={facing === 'user' ? 'mirror' : ''} />
        {ready && grid && <span className="thirds full" aria-hidden="true" />}
        {ready && boxStyle && (
          <div className={`det-box ${hint.tone}`} style={boxStyle} aria-hidden="true">
            <i className="c tl" />
            <i className="c tr" />
            <i className="c bl" />
            <i className="c br" />
          </div>
        )}
        {focusPt && <span key={focusPt.k} className="focus-ring" style={{ left: focusPt.x, top: focusPt.y }} />}
        {shot && <span className="flash" />}
        {count != null && (
          <button type="button" className="countdown" onClick={cancelCountdown} aria-label="Cancel countdown">
            <b>{count}</b>
            <small>Tap to cancel</small>
          </button>
        )}
        {!ready && !error && <div className="camera-msg">Starting camera…</div>}
        {error && (
          <div className="camera-msg error">
            <p>{error}</p>
            <button type="button" className="btn primary" onClick={onFallback}>
              Use the phone’s camera app
            </button>
            <button type="button" className="btn ghost light" onClick={onGallery}>
              Choose from gallery
            </button>
          </div>
        )}
      </div>

      <div className="camera-top">
        <button type="button" className="cam-btn" onClick={onClose} aria-label="Close camera">
          <Icon name="close" size={22} />
        </button>
        <div className="cam-top-right">
          {caps.torch && (
            <button type="button" className={`cam-btn${torch ? ' on' : ''}`} onClick={() => applyTorch(!torch)} aria-label="Torch" aria-pressed={torch}>
              <Icon name="flash" size={20} />
            </button>
          )}
          <button type="button" className={`cam-btn${grid ? ' on' : ''}`} onClick={() => setGrid((g) => !g)} aria-label="Grid" aria-pressed={grid}>
            <Icon name="grid" size={20} />
          </button>
          <button type="button" className={`cam-btn${showAdjust ? ' on' : ''}`} onClick={() => setShowAdjust((s) => !s)} aria-label="Adjust zoom and exposure" aria-pressed={showAdjust}>
            <Icon name="sliders" size={20} />
          </button>
        </div>
      </div>

      {ready && (
        <div className="cam-mid">
          <div className={`cam-hint ${hint.tone}`} role="status" aria-live="polite">
            {hint.tone === 'ok' && <Icon name="check" size={16} />}
            {count != null ? 'Hold still…' : hint.text}
          </div>
          {levelOn && tilt && (
            <div className={`level${tiltDeg != null && tiltDeg < 6 ? ' ok' : ''}`} aria-label={`Tilt ${tiltDeg?.toFixed(0)} degrees`}>
              <i />
              <b style={bubble} />
            </div>
          )}
        </div>
      )}

      <div className="camera-bottom">
        {showAdjust && (
          <div className="cam-adjust">
            {caps.zoom && caps.zoom.max > caps.zoom.min && (
              <label>
                <span>Zoom {zoom.toFixed(1)}×</span>
                <input className="cam-zoom" type="range" aria-label="Zoom" min={caps.zoom.min} max={Math.min(caps.zoom.max, caps.zoom.min + 4)} step={caps.zoom.step || 0.1} value={zoom} onChange={(e) => applyZoom(Number(e.target.value))} />
              </label>
            )}
            {caps.exposure && (
              <label>
                <span>Exposure {exposure > 0 ? '+' : ''}{exposure.toFixed(1)}</span>
                <input className="cam-zoom" type="range" aria-label="Exposure" min={caps.exposure.min} max={caps.exposure.max} step={caps.exposure.step || 0.1} value={exposure} onChange={(e) => applyExposure(Number(e.target.value))} />
              </label>
            )}
            {!caps.zoom && !caps.exposure && <p>Your browser doesn’t expose zoom or exposure controls. Pinch-free framing: move the phone closer or further away.</p>}
          </div>
        )}
        <div className="cam-modes">
          <button type="button" className={`cam-chip${auto ? ' on' : ''}`} onClick={() => setAuto((a) => !a)} aria-pressed={auto}>
            <Icon name="wand" size={15} /> Auto
          </button>
          <button type="button" className={`cam-chip${timer ? ' on' : ''}`} onClick={() => setTimer((t) => (t === 0 ? 3 : t === 3 ? 10 : 0))} aria-label="Self-timer">
            <Icon name="timer" size={15} /> {timer ? `${timer}s` : 'Timer'}
          </button>
          <button type="button" className={`cam-chip${levelOn ? ' on' : ''}`} onClick={toggleLevel} aria-pressed={levelOn}>
            <Icon name="level" size={15} /> Level
          </button>
        </div>
        <div className="cam-row">
          <button type="button" className="cam-btn lg" onClick={onGallery} aria-label="Choose from gallery">
            <Icon name="image" size={24} />
          </button>
          <button type="button" className={`shutter${hint.tone === 'ok' ? ' ready' : ''}`} onClick={shutter} disabled={!ready} aria-label={count != null ? 'Cancel' : 'Take photo'}>
            <span />
          </button>
          <button type="button" className="cam-btn lg" onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} aria-label="Switch camera">
            <Icon name="flip" size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
