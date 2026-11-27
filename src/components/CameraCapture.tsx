import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';

interface Caps {
  torch?: boolean;
  zoom?: { min: number; max: number; step: number };
  focus?: boolean;
}

type TrackCaps = MediaTrackCapabilities & { torch?: boolean; zoom?: { min: number; max: number; step: number }; focusMode?: string[] };
type ImageCaptureLike = { takePhoto: (o?: unknown) => Promise<Blob>; getPhotoCapabilities?: () => Promise<{ imageWidth?: { max: number }; imageHeight?: { max: number } }> };
declare const ImageCapture: undefined | (new (t: MediaStreamTrack) => ImageCaptureLike);

/**
 * In-app camera: full-screen viewfinder with a framing guide, tap-to-focus, torch, zoom and a
 * full-resolution still capture (ImageCapture where available, otherwise the video frame).
 */
export function CameraCapture({ onCapture, onClose, onGallery, onFallback }: { onCapture: (blob: Blob) => void; onClose: () => void; onGallery: () => void; onFallback: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [caps, setCaps] = useState<Caps>({});
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [grid, setGrid] = useState(true);
  const [focusPt, setFocusPt] = useState<{ x: number; y: number; k: number } | null>(null);
  const [shot, setShot] = useState(false);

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
        setCaps({ torch: !!c.torch, zoom: c.zoom, focus: !!c.focusMode?.length });
        setZoom(c.zoom?.min ?? 1);
        setTorch(false);
        // Ask for continuous autofocus where the device supports it.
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

  const focusAt = async (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setFocusPt({ x: e.clientX - r.left, y: e.clientY - r.top, k: Date.now() });
    setTimeout(() => setFocusPt(null), 900);
    try {
      await track()?.applyConstraints({
        advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: px, y: py }] } as unknown as MediaTrackConstraintSet],
      });
    } catch {
      /* focus control isn't available everywhere */
    }
  };

  const capture = async () => {
    const v = video.current;
    const t = track();
    if (!v || !t || !ready) return;
    setShot(true);
    setTimeout(() => setShot(false), 160);
    try {
      if (typeof ImageCapture !== 'undefined') {
        const ic = new ImageCapture(t);
        const blob = await ic.takePhoto().catch(() => null);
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
  };

  return (
    <div className="camera" role="dialog" aria-label="Camera">
      <div className="camera-stage" onPointerDown={focusAt}>
        <video ref={video} playsInline muted autoPlay className={facing === 'user' ? 'mirror' : ''} />
        {ready && (
          <div className="guide" aria-hidden="true">
            <div className="guide-frame">
              <i className="c tl" />
              <i className="c tr" />
              <i className="c bl" />
              <i className="c br" />
              {grid && <span className="thirds" />}
            </div>
          </div>
        )}
        {focusPt && <span key={focusPt.k} className="focus-ring" style={{ left: focusPt.x, top: focusPt.y }} />}
        {shot && <span className="flash" />}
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
        <p>Lay the piece flat · fill the frame · even light</p>
        <div className="cam-top-right">
          {caps.torch && (
            <button type="button" className={`cam-btn${torch ? ' on' : ''}`} onClick={() => applyTorch(!torch)} aria-label="Torch" aria-pressed={torch}>
              <Icon name="flash" size={20} />
            </button>
          )}
          <button type="button" className={`cam-btn${grid ? ' on' : ''}`} onClick={() => setGrid((g) => !g)} aria-label="Grid" aria-pressed={grid}>
            <Icon name="grid" size={20} />
          </button>
        </div>
      </div>

      <div className="camera-bottom">
        {caps.zoom && caps.zoom.max > caps.zoom.min && (
          <input className="cam-zoom" type="range" aria-label="Zoom" min={caps.zoom.min} max={Math.min(caps.zoom.max, caps.zoom.min + 4)} step={caps.zoom.step || 0.1} value={zoom} onChange={(e) => applyZoom(Number(e.target.value))} />
        )}
        <div className="cam-row">
          <button type="button" className="cam-btn lg" onClick={onGallery} aria-label="Choose from gallery">
            <Icon name="image" size={24} />
          </button>
          <button type="button" className="shutter" onClick={capture} disabled={!ready} aria-label="Take photo">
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
