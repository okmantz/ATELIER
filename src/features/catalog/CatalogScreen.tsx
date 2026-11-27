import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { useAccount } from '../../account/AccountContext';
import { Icon } from '../../components/Icons';
import { GROUPS, TYPES, customColor, searchTypes, variantFor, type CatType, type ColorDef, type GroupId, type Variant } from '../../catalog/catalog';
import { addVariantToWardrobe, previewUrlAsync } from '../../catalog/render';
import { loadPhotoManifest } from '../../catalog/photo';

type Group = GroupId | 'all';

function matchColors(type: CatType, q: string): ColorDef[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return type.colors;
  const names = type.colors.map((c) => `${c.name} ${c.word ?? ''}`.toLowerCase());
  const colorWords = words.filter((w) => names.some((n) => n.includes(w)));
  if (!colorWords.length) return type.colors;
  const hit = type.colors.filter((_, i) => colorWords.every((w) => names[i].includes(w)));
  return hit.length ? hit : type.colors;
}

/** Picture for a catalogue card; only prepared once the card is (nearly) on screen. */
function usePreview(v: Variant, enabled: boolean): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void previewUrlAsync(v).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [v, enabled]);
  return url;
}

function useSeen<T extends Element>(): [React.RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

function VariantCard({ v, selected, onToggle }: { v: Variant; selected: boolean; onToggle: () => void }) {
  const [ref, seen] = useSeen<HTMLButtonElement>();
  const url = usePreview(v, seen);
  const label = v.color.word && !/^(wayfarer)$/.test(v.color.word) ? `${v.color.name} · ${v.color.word}` : v.color.name;
  return (
    <button ref={ref} type="button" className={`ccard${selected ? ' on' : ''}`} onClick={onToggle} aria-pressed={selected}>
      <span className="ccard-img">
        {url ? <img src={url} alt={`${label} ${v.type.label}`} draggable={false} /> : <span className="ccard-ph" aria-hidden />}
        <span className="ccard-check">
          <Icon name="check" size={15} />
        </span>
      </span>
      <span className="ccard-name">{label}</span>
    </button>
  );
}

function TrayThumb({ v }: { v: Variant }) {
  const url = usePreview(v, true);
  return url ? <img src={url} alt="" /> : <span className="ccard-ph" aria-hidden />;
}

function CustomTile({ onPick }: { onPick: (hex: string) => void }) {
  return (
    <label className="ccard custom" title="Pick any colour">
      <span className="ccard-img">
        <span className="custom-wheel" />
        <Icon name="plus" size={22} />
        <input type="color" defaultValue="#3E5C86" onChange={(e) => onPick(e.target.value)} aria-label="Custom colour" />
      </span>
      <span className="ccard-name">Custom colour</span>
    </label>
  );
}

function Section({ type, colors, selected, toggle, extra, addCustom, expanded, onExpand }: {
  type: CatType;
  colors: ColorDef[];
  selected: Map<string, Variant>;
  toggle: (v: Variant) => void;
  extra: ColorDef[];
  addCustom: (hex: string) => void;
  expanded: boolean;
  onExpand: () => void;
}) {
  const all = [...colors, ...extra];
  return (
    <section className="csec">
      <header className="csec-head">
        <div>
          <h2>{type.label}</h2>
          {type.blurb && <p>{type.blurb}</p>}
        </div>
        <button type="button" className="link-btn" onClick={onExpand}>
          {expanded ? 'Show less' : `See all ${all.length}`}
        </button>
      </header>
      <div className={expanded ? 'cgrid' : 'crow'}>
        {all.map((c) => {
          const v = variantFor(type, c);
          return <VariantCard key={v.key} v={v} selected={selected.has(v.key)} onToggle={() => toggle(v)} />;
        })}
        <CustomTile onPick={addCustom} />
      </div>
    </section>
  );
}

export default function CatalogScreen() {
  const { back, navigate, toast, settings } = useApp();
  const { mode } = useAccount();
  const [group, setGroup] = useState<Group>('suits');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Map<string, Variant>>(new Map());
  const [custom, setCustom] = useState<Record<string, ColorDef[]>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [photosReady, setPhotosReady] = useState(false);
  useEffect(() => {
    void loadPhotoManifest().finally(() => setPhotosReady(true));
  }, []);

  const focus = settings.genderFocus;
  const types = useMemo(() => {
    let list = TYPES.filter((t) => focus === 'all' || t.gender === 'unisex' || t.gender === focus);
    if (query.trim()) list = searchTypes(list, query);
    else if (group !== 'all') list = list.filter((t) => t.group === group);
    return list;
  }, [group, query, focus]);

  const toggle = (v: Variant) =>
    setSelected((m) => {
      const n = new Map(m);
      if (n.has(v.key)) n.delete(v.key);
      else n.set(v.key, v);
      return n;
    });

  const pieces = useMemo(() => [...selected.values()].reduce((n, v) => n + v.type.pieces.length, 0), [selected]);

  const add = async () => {
    if (!selected.size || busy) return;
    const list = [...selected.values()];
    try {
      let done = 0;
      let total = 0;
      for (const v of list) {
        setBusy(`Adding ${++done} of ${list.length}…`);
        total += await addVariantToWardrobe(v);
      }
      const where = mode === 'cloud' ? 'saved to your account' : 'saved';
      toast(total === 1 ? `Added and ${where}.` : `${total} pieces added and ${where}.`);
      navigate('/wardrobe');
    } catch (e) {
      toast((e as Error).message, 'error');
      setBusy(null);
    }
  };

  const counts = useMemo(() => {
    const m: Partial<Record<Group, number>> = {};
    for (const t of TYPES) if (focus === 'all' || t.gender === 'unisex' || t.gender === focus) m[t.group] = (m[t.group] ?? 0) + t.colors.length;
    return m;
  }, [focus]);

  return (
    <div className="catalog">
      <header className="cat-top">
        <div className="cat-bar">
          <button type="button" className="icon-btn" onClick={() => back('/wardrobe')} aria-label="Close">
            <Icon name="close" />
          </button>
          <div className="cat-title">
            <span className="eyebrow">Catalog</span>
            <h1>Choose your pieces</h1>
          </div>
          <span style={{ width: 44 }} />
        </div>
        <label className="searchbar">
          <Icon name="search" size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search suits, belts, loafers…" inputMode="search" />
          {query && (
            <button type="button" className="icon-btn sm" onClick={() => setQuery('')} aria-label="Clear search">
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
        {!query && (
          <div className="tabs" role="tablist">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={group === g.id}
                className={`tab${group === g.id ? ' on' : ''}`}
                onClick={() => {
                  setGroup(g.id);
                  scroller.current?.scrollTo({ top: 0 });
                  window.scrollTo({ top: 0 });
                }}
              >
                {g.label}
                <small>{counts[g.id] ?? 0}</small>
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="cat-body" ref={scroller}>
        {!query && group !== 'all' && <p className="cat-blurb">{GROUPS.find((g) => g.id === group)?.blurb}. Tap to select — pick as many as you like.</p>}
        {query && <p className="cat-blurb">{types.length ? `Results for “${query}”` : `Nothing matches “${query}”.`}</p>}
        {photosReady && types.map((t) => (
          <Section
            key={t.id}
            type={t}
            colors={matchColors(t, query)}
            selected={selected}
            toggle={toggle}
            extra={custom[t.id] ?? []}
            addCustom={(hex) => {
              const c = customColor(hex);
              setCustom((m) => ({ ...m, [t.id]: [...(m[t.id] ?? []).filter((x) => x.hex !== hex), c] }));
              toggle(variantFor(t, c));
            }}
            expanded={!!expanded[t.id] || !!query}
            onExpand={() => setExpanded((m) => ({ ...m, [t.id]: !m[t.id] }))}
          />
        ))}
        {!types.length && (
          <div className="empty">
            <h3 className="serif">No matches.</h3>
            <p>Try a simpler word like “suit”, “belt”, “loafers” or a colour.</p>
          </div>
        )}
        <div style={{ height: 120 }} />
      </div>

      <div className={`tray${selected.size ? ' show' : ''}`} aria-hidden={!selected.size}>
        <div className="tray-thumbs">
          {[...selected.values()].slice(-4).map((v) => (
            <TrayThumb key={v.key} v={v} />
          ))}
          {selected.size > 4 && <span className="tray-more">+{selected.size - 4}</span>}
        </div>
        <div className="tray-text">
          <b>{selected.size} selected</b>
          <small>{pieces === selected.size ? 'ready to add' : `adds ${pieces} pieces`}</small>
        </div>
        <button type="button" className="btn ghost sm" onClick={() => setSelected(new Map())} disabled={!!busy}>
          Clear
        </button>
        <button type="button" className="btn primary" onClick={add} disabled={!!busy}>
          {busy ?? 'Add to wardrobe'}
        </button>
      </div>
    </div>
  );
}
