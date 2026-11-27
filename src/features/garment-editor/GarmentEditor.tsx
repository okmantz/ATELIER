import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { useGarments } from '../../storage/useLive';
import { addGarment, getImageBlob, updateGarment } from '../../storage/garments';
import type { Gender, GarmentCategory, GarmentFields, LayerSlot, Occasion, Pattern, SeasonName } from '../../types';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  FORMALITY_LABELS,
  LAYER_LABELS,
  OCCASIONS,
  SEASONS,
  defaultSeasonsFor,
  findSub,
  subOptions,
} from '../../data/taxonomy';
import { NAMED_COLORS, nearestColorName } from '../../data/palette';
import { encodeCanvas, hasTransparency, loadImageCanvas, makeThumbnail, resizeCanvas } from '../../imaging/image-resize';
import { FULL_CROP, analyseSubject, withMargin, type CropRect } from '../../imaging/auto-crop';
import { buildImage, rotateAny } from '../../imaging/pipeline';
import { CameraCapture } from '../../components/CameraCapture';
import { ImageCropper } from '../../components/ImageCropper';
import { dominantColor } from '../../imaging/color-sampling';
import { Icon } from '../../components/Icons';
import { ColorSwatch } from '../../components/ColorSwatch';
import { Chip, Field, Range, Segmented, Toggle } from '../../components/ui';

type Stage = 'pick' | 'camera' | 'crop' | 'edit';
const ASPECTS: { id: string; label: string; v: number | null }[] = [
  { id: 'free', label: 'Free', v: null },
  { id: '4:5', label: '4:5', v: 4 / 5 },
  { id: '1:1', label: '1:1', v: 1 },
  { id: '3:4', label: '3:4', v: 3 / 4 },
];
const PATTERNS: Pattern[] = ['solid', 'striped', 'checked', 'floral', 'graphic', 'other'];


function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="fcard">
      <header>
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </header>
      <div className="fcard-body">{children}</div>
    </section>
  );
}

export default function GarmentEditor({ id }: { id?: string }) {
  const { navigate, back, toast, route } = useApp();
  const garments = useGarments();
  const existing = id ? garments?.find((g) => g.id === id) : undefined;
  const mode = useMemo(() => new URLSearchParams(route.split('?')[1] ?? '').get('mode'), [route]);

  // --- image pipeline ------------------------------------------------------------------------
  const [stage, setStage] = useState<Stage>(id ? 'edit' : mode === 'camera' ? 'camera' : 'pick');
  const [source, setSource] = useState<HTMLCanvasElement | null>(null); // full resolution
  const [work, setWork] = useState<HTMLCanvasElement | null>(null); // preview resolution
  const [turns, setTurns] = useState(0);
  const [angle, setAngle] = useState(0);
  const [crop, setCrop] = useState<CropRect>(FULL_CROP);
  const [aspect, setAspect] = useState('free');
  const [enhance, setEnhance] = useState(0);
  const [bgOn, setBgOn] = useState(false);
  const [studio, setStudio] = useState(false);
  const [tight, setTight] = useState<CropRect | null>(null);
  const [margin, setMargin] = useState(0.05);
  const [bgStrength, setBgStrength] = useState(30);
  const [bgWarn, setBgWarn] = useState(false);
  const [processed, setProcessed] = useState<HTMLCanvasElement | null>(null);
  const [imageDirty, setImageDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tool, setTool] = useState<'enhance' | 'bg' | null>(null);
  const detect = (c: HTMLCanvasElement) => {
    const info = analyseSubject(c);
    setTight(info?.tight ?? null);
    return info ? withMargin(info.tight, margin) : null;
  };
  const preview = useRef<HTMLCanvasElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  // --- form -----------------------------------------------------------------------------------
  const [gender, setGender] = useState<Gender>('unisex');
  const [category, setCategory] = useState<GarmentCategory>('tops');
  const [subcategory, setSubcategory] = useState('T-shirt');
  const [layer, setLayer] = useState<LayerSlot>(1);
  const [warmth, setWarmth] = useState(1);
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [primary, setPrimary] = useState('#8A8D91');
  const [colorTouched, setColorTouched] = useState(false);
  const [secondary, setSecondary] = useState<string[]>([]);
  const [pattern, setPattern] = useState<Pattern>('solid');
  const [seasons, setSeasons] = useState<SeasonName[]>(['spring', 'summer', 'autumn', 'winter']);
  const [occasions, setOccasions] = useState<Occasion[]>(['casual']);
  const [formality, setFormality] = useState(2);
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [price, setPrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [favorite, setFavorite] = useState(false);
  const loadedFor = useRef<string | undefined>();

  const setSourceFrom = (full: HTMLCanvasElement) => {
    setSource(full);
    setWork(resizeCanvas(full, 1100));
  };

  // Load an existing garment into the form once.
  useEffect(() => {
    if (!existing || loadedFor.current === existing.id) return;
    loadedFor.current = existing.id;
    setGender(existing.gender);
    setCategory(existing.category);
    setSubcategory(existing.subcategory);
    setLayer(existing.layer);
    setWarmth(existing.warmth);
    setName(existing.name);
    setNameTouched(true);
    setPrimary(existing.primaryColor);
    setColorTouched(true);
    setSecondary(existing.secondaryColors);
    setPattern(existing.pattern);
    setSeasons(existing.season);
    setOccasions(existing.occasions);
    setFormality(existing.formality);
    setBrand(existing.brand ?? '');
    setSize(existing.size ?? '');
    setPrice(existing.purchasePrice != null ? String(existing.purchasePrice) : '');
    setPurchaseDate(existing.purchaseDate ?? '');
    setNotes(existing.notes ?? '');
    setFavorite(existing.favorite);
    getImageBlob(existing.imageId)
      .then((b) => (b ? loadImageCanvas(b, 2400) : null))
      .then((c) => c && setSourceFrom(c))
      .catch(() => toast('Could not open the saved photo.', 'error'));
  }, [existing, toast]);

  // Gallery shortcut from the "Add" sheet.
  useEffect(() => {
    if (!id && mode === 'gallery') gallery.current?.click();
  }, [id, mode]);

  // The rotated / straightened image the crop box sits on.
  const rotated = useMemo(() => (work ? rotateAny(work, turns, angle) : null), [work, turns, angle]);

  // Run the pipeline on the preview-sized image whenever an edit control changes.
  useEffect(() => {
    if (!work || stage !== 'edit') return;
    const t = setTimeout(() => {
      const r = buildImage(work, { turns, angle, crop, enhance, bg: bgOn, bgStrength, studio });
      setBgWarn(r.warn);
      setProcessed(r.canvas);
    }, 100);
    return () => clearTimeout(t);
  }, [work, stage, turns, angle, crop, enhance, bgOn, bgStrength, studio]);

  // Paint the preview and suggest a colour.
  useEffect(() => {
    if (!processed || !preview.current) return;
    const el = preview.current;
    el.width = processed.width;
    el.height = processed.height;
    el.getContext('2d')?.drawImage(processed, 0, 0);
    if (!colorTouched) setPrimary(dominantColor(processed));
  }, [processed, colorTouched, stage]);

  const colorName = useMemo(() => nearestColorName(primary), [primary]);
  useEffect(() => {
    if (!nameTouched && source) setName(`${colorName} ${subcategory.toLowerCase()}`.replace(/^./, (c) => c.toUpperCase()));
  }, [colorName, subcategory, nameTouched, source]);

  const subs = useMemo(() => subOptions(category, gender), [category, gender]);
  const layerable = category === 'tops' || category === 'outerwear' || category === 'one-piece';

  const applySub = (cat: GarmentCategory, sub: string) => {
    const def = findSub(cat, sub);
    setSubcategory(sub);
    if (!def) return;
    setLayer(def.layer);
    setWarmth(def.warmth || 1);
    setFormality(def.formality);
    setSeasons(defaultSeasonsFor(def.warmth, cat));
  };
  const pickCategory = (c: GarmentCategory) => {
    setCategory(c);
    const first = subOptions(c, gender)[0];
    if (first) applySub(c, first.name);
  };
  const pickGender = (g: Gender) => {
    setGender(g);
    const list = subOptions(category, g);
    if (list.length && !list.some((s) => s.name === subcategory)) applySub(category, list[0].name);
  };

  /** A new photo arrived (camera or gallery): open it, suggest a crop, go to the crop step. */
  const receive = async (file?: Blob | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const full = await loadImageCanvas(file, 2400);
      const small = resizeCanvas(full, 1100);
      setSource(full);
      setWork(small);
      setTurns(0);
      setAngle(0);
      const found = detect(small);
      setCrop(found ?? FULL_CROP);
      if (!found) toast('Couldn’t spot the piece automatically — drag the corners to frame it.');
      setAspect('free');
      setEnhance(40);
      setBgOn(false);
      setStudio(false);
      setTool(null);
      setImageDirty(true);
      setColorTouched(false);
      setStage('crop');
    } catch {
      toast('That image could not be opened. Try a JPEG or PNG.', 'error');
      setStage('pick');
    } finally {
      setBusy(false);
      if (camera.current) camera.current.value = '';
      if (gallery.current) gallery.current.value = '';
    }
  };

  const openCrop = () => {
    if (!work) return;
    setStage('crop');
  };

  const autoCrop = () => {
    if (!rotated) return;
    setCrop(detect(rotated) ?? FULL_CROP);
    setAspect('free');
  };

  const rotate = (dir: 1 | -1) => {
    if (!work) return;
    const nextTurns = turns + dir;
    setTurns(nextTurns);
    setImageDirty(true);
    setCrop(detect(rotateAny(work, nextTurns, angle)) ?? FULL_CROP);
  };

  const setAspectLock = (a: (typeof ASPECTS)[number]) => {
    setAspect(a.id);
    setImageDirty(true);
    if (!a.v || !rotated) return;
    // Fit the largest box of this aspect around the current centre.
    const ar = rotated.width / rotated.height;
    const cx = crop.x + crop.w / 2;
    const cy = crop.y + crop.h / 2;
    let w = crop.w;
    let h = (w * ar) / a.v;
    if (h > 1) { h = 1; w = (h * a.v) / ar; }
    if (w > 1) { w = 1; h = (w * ar) / a.v; }
    setCrop({ x: Math.min(1 - w, Math.max(0, cx - w / 2)), y: Math.min(1 - h, Math.max(0, cy - h / 2)), w, h });
  };

  const toggleIn = <T,>(list: T[], v: T, set: (l: T[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const restart = () => {
    setSource(null);
    setWork(null);
    setProcessed(null);
    setImageDirty(false);
    setNameTouched(false);
    setColorTouched(false);
    setBgOn(false);
    setStudio(false);
    setTight(null);
    setEnhance(0);
    setTurns(0);
    setAngle(0);
    setCrop(FULL_CROP);
    setStage('pick');
    window.scrollTo(0, 0);
  };

  const save = async (another: boolean) => {
    if (!existing && !source) {
      toast('Add a photo first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const fields: GarmentFields = {
        name: name.trim() || `${colorName} ${subcategory}`,
        gender,
        category,
        subcategory,
        layer: layerable ? layer : 0,
        warmth,
        primaryColor: primary,
        secondaryColors: secondary,
        pattern,
        season: seasons,
        occasions,
        formality,
        brand: brand.trim() || undefined,
        size: size.trim() || undefined,
        purchasePrice: price ? Number(price) : undefined,
        purchaseDate: purchaseDate || undefined,
        notes: notes.trim() || undefined,
        status: existing?.status ?? 'clean',
        favorite,
        sample: existing?.sample,
      };
      let images: { full: Awaited<ReturnType<typeof encodeCanvas>>; thumb: Awaited<ReturnType<typeof encodeCanvas>>; hasAlpha: boolean } | undefined;
      if (source && (imageDirty || !existing)) {
        // Full-resolution pass for the stored image.
        const { canvas } = buildImage(source, { turns, angle, crop, enhance, bg: bgOn, bgStrength, studio });
        const alpha = hasTransparency(canvas);
        images = { full: await encodeCanvas(resizeCanvas(canvas, 2000), alpha), thumb: await makeThumbnail(canvas, 480), hasAlpha: alpha };
      }
      if (existing) {
        await updateGarment(existing.id, fields, images);
        toast('Saved.');
        back('/wardrobe');
      } else if (images) {
        await addGarment({ fields, full: images.full, thumb: images.thumb, hasAlpha: images.hasAlpha });
        toast('Added to your wardrobe.');
        if (another) restart();
        else navigate('/wardrobe');
      }
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (id && garments && !existing) {
    return (
      <div className="page">
        <p className="hint">This piece no longer exists.</p>
        <button className="btn ghost" onClick={() => navigate('/wardrobe')}>
          Back to wardrobe
        </button>
      </div>
    );
  }

  const inputs = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => receive(e.target.files?.[0])} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => receive(e.target.files?.[0])} />
    </>
  );

  // ---- camera ---------------------------------------------------------------------------------
  if (stage === 'camera') {
    return (
      <>
        {inputs}
        <CameraCapture
          onCapture={(b) => receive(b)}
          onClose={() => (source ? setStage('edit') : setStage('pick'))}
          onGallery={() => gallery.current?.click()}
          onFallback={() => camera.current?.click()}
        />
      </>
    );
  }

  // ---- crop -----------------------------------------------------------------------------------
  if (stage === 'crop' && rotated) {
    const lock = ASPECTS.find((a) => a.id === aspect)?.v ?? null;
    const sf = source && work ? source.width / work.width : 1;
    const cropW = Math.round(rotated.width * crop.w * sf);
    const cropH = Math.round(rotated.height * crop.h * sf);
    const lowRes = Math.min(cropW, cropH) < 640;
    return (
      <div className="cropscreen">
        {inputs}
        <header className="crop-top">
          <button type="button" className="btn ghost sm light" onClick={() => (existing || processed ? setStage('edit') : restart())}>
            Cancel
          </button>
          <h1>Crop &amp; straighten</h1>
          <button type="button" className="btn primary sm light" onClick={() => { setImageDirty(true); setStage('edit'); }}>
            Done
          </button>
        </header>
        <div className="crop-stage">
          <ImageCropper canvas={rotated} crop={crop} aspect={lock} snap={tight} onChange={(c) => { setCrop(c); setImageDirty(true); }} />
          {lowRes && <span className="crop-warn">Low resolution — move closer or crop less</span>}
          <span className="crop-size">{cropW} × {cropH}</span>
        </div>
        <div className="crop-tools">
          <div className="crop-row">
            <button type="button" className="tool dark" onClick={() => rotate(-1)}>
              <Icon name="rotateL" size={18} /> Rotate
            </button>
            <button type="button" className="tool dark" onClick={() => rotate(1)}>
              <Icon name="rotateR" size={18} /> Rotate
            </button>
            <button type="button" className="tool dark accent" onClick={autoCrop}>
              <Icon name="wand" size={18} /> Auto-crop
            </button>
            <button type="button" className="tool dark" onClick={() => { setCrop(FULL_CROP); setAspect('free'); }}>
              Reset
            </button>
          </div>
          <div className="crop-row">
            {ASPECTS.map((a) => (
              <button key={a.id} type="button" className={`tool dark${aspect === a.id ? ' on' : ''}`} onClick={() => setAspectLock(a)}>
                {a.label}
              </button>
            ))}
          </div>
          {tight && (
            <label className="straighten">
              <span>Margin</span>
              <Range label="Margin around the piece" value={Math.round(margin * 100)} min={0} max={25} onChange={(v) => { setMargin(v / 100); setCrop(withMargin(tight, v / 100)); setAspect('free'); setImageDirty(true); }} />
              <b>{Math.round(margin * 100)}%</b>
            </label>
          )}
          <label className="straighten">
            <span>Straighten</span>
            <Range label="Straighten" value={Math.round(angle * 2)} min={-30} max={30} onChange={(v) => { setAngle(v / 2); setImageDirty(true); }} />
            <b>{angle > 0 ? '+' : ''}{angle.toFixed(1)}°</b>
          </label>
        </div>
      </div>
    );
  }

  // ---- pick (no photo yet) --------------------------------------------------------------------
  if (stage === 'pick' || !source) {
    if (stage === 'edit' && existing) {
      // existing garment still loading its photo
    } else {
      return (
        <div className="page pickpage">
          {inputs}
          <header className="editor-bar">
            <button type="button" className="icon-btn" onClick={() => back('/wardrobe')} aria-label="Cancel">
              <Icon name="close" />
            </button>
            <span className="eyebrow">New piece</span>
            <span style={{ width: 44 }} />
          </header>
          <div className="capture">
            <h1 className="display">{busy ? 'Opening photo…' : 'Add a piece.'}</h1>
            <p className="lede">Skip the photo with a ready-made picture from the catalog, or capture the real thing.</p>
            <div className="add-options">
              <button type="button" className="add-option" onClick={() => navigate('/catalog')}>
                <span className="add-ico"><Icon name="hanger" size={24} /></span>
                <span className="add-text"><b>Choose from the catalog<em>Fastest</em></b><small>Suits, pants, belts, hats, shoes, ties… all with a clean picture.</small></span>
                <Icon name="chevron" size={18} />
              </button>
              <button type="button" className="add-option" onClick={() => setStage('camera')} disabled={busy}>
                <span className="add-ico"><Icon name="camera" size={24} /></span>
                <span className="add-text"><b>Take a photo</b><small>Framing guide, tap to focus, auto-crop &amp; clean-up.</small></span>
                <Icon name="chevron" size={18} />
              </button>
              <button type="button" className="add-option" onClick={() => gallery.current?.click()} disabled={busy}>
                <span className="add-ico"><Icon name="image" size={24} /></span>
                <span className="add-text"><b>Import from gallery</b><small>Use a photo you already have.</small></span>
                <Icon name="chevron" size={18} />
              </button>
            </div>
            <ul className="tips">
              <li>Lay the piece flat on a plain, contrasting surface.</li>
              <li>Use daylight or an even light — avoid harsh shadows.</li>
              <li>Fill the frame; we’ll trim and straighten it for you.</li>
            </ul>
          </div>
        </div>
      );
    }
  }

  // ---- edit -----------------------------------------------------------------------------------
  return (
    <div className="page editor">
      {inputs}
      <header className="editor-bar">
        <button type="button" className="icon-btn" onClick={() => (existing ? back('/wardrobe') : restart())} aria-label="Cancel">
          <Icon name="close" />
        </button>
        <span className="eyebrow">{existing ? 'Edit piece' : 'New piece'}</span>
        <span style={{ width: 44 }} />
      </header>

      <section className="workspace">
        <div className="checker">
          {!processed && <span className="hint">Preparing…</span>}
          <canvas ref={preview} className="workspace-canvas" />
        </div>
        <div className="tools">
          <button type="button" className="tool" onClick={openCrop}>
            <Icon name="crop" size={18} /> Crop
          </button>
          <button type="button" className="tool" onClick={() => rotate(1)}>
            <Icon name="rotateR" size={18} /> Rotate
          </button>
          <button type="button" className={`tool${enhance > 0 ? ' on' : ''}`} onClick={() => { setTool(tool === 'enhance' ? null : 'enhance'); if (enhance === 0) { setEnhance(40); setImageDirty(true); } }}>
            <Icon name="wand" size={18} /> Enhance
          </button>
          <button type="button" className={`tool${bgOn ? ' on' : ''}`} onClick={() => { setBgOn((b) => !b); setStudio(false); setTool('bg'); setImageDirty(true); }}>
            <Icon name="sparkle" size={18} /> Erase backdrop
          </button>
          <button type="button" className={`tool${studio ? ' on' : ''}`} onClick={() => { setStudio((v) => !v); setBgOn(false); setTool('bg'); setImageDirty(true); }}>
            <Icon name="star" size={18} /> Studio clean
          </button>
          <button type="button" className="tool" onClick={() => setStage('camera')}>
            <Icon name="camera" size={18} /> Retake
          </button>
          <button type="button" className="tool" onClick={() => gallery.current?.click()}>
            <Icon name="image" size={18} /> Replace
          </button>
        </div>
        {tool === 'enhance' && (
          <div className="subpanel">
            <label>
              <span className="eyebrow">Enhance · {enhance}%</span>
              <Range label="Enhance" value={enhance} min={0} max={100} onChange={(v) => { setEnhance(v); setImageDirty(true); }} />
            </label>
            <p className="hint">Balances light and contrast and sharpens detail without shifting colours.</p>
          </div>
        )}
        {(bgOn || studio) && (
          <div className="subpanel">
            <label>
              <span className="eyebrow">Backdrop strength</span>
              <Range label="Backdrop strength" value={bgStrength} min={4} max={80} onChange={(v) => { setBgStrength(v); setImageDirty(true); }} />
            </label>
            <p className="hint">
              {bgWarn
                ? 'That would erase almost the whole photo. Lower the strength, or use a contrasting backdrop.'
                : studio
                  ? 'Keeps the photo but replaces the surface with one clean studio tone and a soft shadow.'
                  : 'Works best on a plain backdrop that differs from the garment. Raise the strength to remove shadows.'}
            </p>
          </div>
        )}
      </section>

      <div className="form">
        <Card title="Basics">
          <Field label="Name">
            <input className="input" value={name} onChange={(e) => { setName(e.target.value); setNameTouched(true); }} placeholder="e.g. Navy wool blazer" />
          </Field>
          <Field label="For">
            <Segmented<Gender>
              value={gender}
              onChange={pickGender}
              options={[
                { value: 'women', label: 'Women' },
                { value: 'men', label: 'Men' },
                { value: 'unisex', label: 'Unisex' },
              ]}
            />
          </Field>
          <Field label="Category">
            <div className="chips">
              {CATEGORIES.map((c) => (
                <Chip key={c} active={category === c} onClick={() => pickCategory(c)}>
                  {CATEGORY_LABELS[c]}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Type">
            <div className="chips">
              {subs.map((s) => (
                <Chip key={s.name} active={subcategory === s.name} onClick={() => applySub(category, s.name)}>
                  {s.name}
                </Chip>
              ))}
            </div>
          </Field>
        </Card>

        <Card title="Colour & pattern">
          <Field label="Main colour" right={<span className="hint inline">{colorName}</span>}>
            <div className="swatches">
              {NAMED_COLORS.map((c) => (
                <ColorSwatch key={c.hex} hex={c.hex} label={c.name} selected={primary.toLowerCase() === c.hex.toLowerCase()} onClick={() => { setPrimary(c.hex); setColorTouched(true); }} />
              ))}
              <label className="swatch custom" title="Pick any colour" style={{ background: primary }}>
                <input type="color" value={primary} onChange={(e) => { setPrimary(e.target.value); setColorTouched(true); }} aria-label="Custom colour" />
                <Icon name="edit" size={14} />
              </label>
            </div>
            {source && (
              <button type="button" className="link" onClick={() => { setColorTouched(false); if (processed) setPrimary(dominantColor(processed)); }}>
                Suggest from photo
              </button>
            )}
          </Field>
          <Field label="Accent colours" hint="Optional — up to two.">
            <div className="swatches">
              {NAMED_COLORS.map((c) => (
                <ColorSwatch
                  key={c.hex}
                  hex={c.hex}
                  size={26}
                  label={c.name}
                  selected={secondary.includes(c.hex)}
                  onClick={() => setSecondary((s) => (s.includes(c.hex) ? s.filter((x) => x !== c.hex) : s.length < 2 ? [...s, c.hex] : s))}
                />
              ))}
            </div>
          </Field>
          <Field label="Pattern">
            <div className="chips">
              {PATTERNS.map((p) => (
                <Chip key={p} active={pattern === p} onClick={() => setPattern(p)}>
                  {p[0].toUpperCase() + p.slice(1)}
                </Chip>
              ))}
            </div>
          </Field>
        </Card>

        <Card title="Style & use" hint="These help the outfit engine choose what goes together.">
          {layerable && (
            <Field label="Layering position" hint="Where it sits when outfits are stacked: against the skin, over a base, or outermost.">
              <Segmented<number> value={layer} onChange={(v) => setLayer(v as LayerSlot)} options={[1, 2, 3, 4].map((n) => ({ value: n, label: LAYER_LABELS[n] }))} />
            </Field>
          )}
          <Field label="Seasons">
            <div className="chips">
              {SEASONS.map((s) => (
                <Chip key={s.id} active={seasons.includes(s.id)} onClick={() => toggleIn(seasons, s.id, setSeasons)}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Occasions">
            <div className="chips">
              {OCCASIONS.map((o) => (
                <Chip key={o.id} active={occasions.includes(o.id)} onClick={() => toggleIn(occasions, o.id, setOccasions)}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Formality" right={<span className="hint inline">{formality}/5 · {FORMALITY_LABELS[formality]}</span>}>
            <Range label="Formality" value={formality} min={1} max={5} onChange={setFormality} />
          </Field>
          {layerable && (
            <Field label="Warmth" right={<span className="hint inline">{warmth}/5</span>} hint="How insulating is it? Used to balance layers against the season.">
              <Range label="Warmth" value={warmth} min={1} max={5} onChange={setWarmth} />
            </Field>
          )}
        </Card>

        <details className="fcard fold">
          <summary>
            <h2>More details</h2>
            <p>Brand, size, price, notes</p>
            <Icon name="down" size={18} />
          </summary>
          <div className="fcard-body">
            <div className="two">
              <Field label="Brand">
                <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} />
              </Field>
              <Field label="Size">
                <input className="input" value={size} onChange={(e) => setSize(e.target.value)} />
              </Field>
              <Field label="Price paid">
                <input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ''))} />
              </Field>
              <Field label="Purchased">
                <input className="input" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
              </Field>
            </div>
            <Field label="Notes">
              <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
        </details>

        <div className="fcard row-card">
          <span>Mark as favourite</span>
          <Toggle on={favorite} onChange={setFavorite} label="Favourite" />
        </div>
      </div>

      <footer className="editor-foot">
        {!existing && (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => save(true)}>
            Save &amp; add another
          </button>
        )}
        <button type="button" className="btn primary" disabled={busy} onClick={() => save(false)}>
          {busy ? 'Saving…' : existing ? 'Save changes' : 'Save to wardrobe'}
        </button>
      </footer>
    </div>
  );
}
