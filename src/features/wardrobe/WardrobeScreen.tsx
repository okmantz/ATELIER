import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { useGarments } from '../../storage/useLive';
import { toggleFavorite } from '../../storage/garments';
import type { Garment, GarmentCategory, GenderFocus } from '../../types';
import { CATEGORIES, CATEGORY_LABELS, LAYER_LABELS, SEASONS } from '../../data/taxonomy';
import { COLOR_FAMILIES, colorFamily, hexToHsl } from '../../engine/color-harmony';
import { GarmentCard } from '../../components/GarmentCard';
import { DEFAULT_FILTERS, FilterDrawer, countFilters, type Filters } from '../../components/FilterDrawer';
import { Icon } from '../../components/Icons';
import { Sheet } from '../../components/Sheet';
import { Chip, Empty, ScreenHeader, SkeletonCard } from '../../components/ui';
import { loadSampleWardrobe } from '../../samples/sample-wardrobe';

function applyFilters(list: Garment[], cat: GarmentCategory | 'all', q: string, f: Filters, focus: GenderFocus): Garment[] {
  const query = q.trim().toLowerCase();
  let out = list.filter((g) => {
    if (cat !== 'all' && g.category !== cat) return false;
    if (focus !== 'all' && g.gender !== 'unisex' && g.gender !== focus) return false;
    if (f.status === 'active' ? g.status === 'archived' : f.status !== 'all' && g.status !== f.status) return false;
    if (f.favorites && !g.favorite) return false;
    if (f.season !== 'any' && g.season.length && !g.season.includes(f.season)) return false;
    if (f.families.length && !f.families.includes(colorFamily(g.primaryColor))) return false;
    if (f.layer !== 'any' && g.layer !== f.layer) return false;
    if (query) {
      const hay = `${g.name} ${g.subcategory} ${g.brand ?? ''} ${g.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
  out = [...out];
  switch (f.sort) {
    case 'most-worn':
      out.sort((a, b) => b.wearCount - a.wearCount);
      break;
    case 'least-worn':
      out.sort((a, b) => a.wearCount - b.wearCount);
      break;
    case 'name':
      out.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'color':
      out.sort((a, b) => hexToHsl(a.primaryColor).h - hexToHsl(b.primaryColor).h);
      break;
    default:
      break;
  }
  return out;
}

const SORTS: { value: Filters['sort']; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'most-worn', label: 'Most worn' },
  { value: 'least-worn', label: 'Least worn' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'color', label: 'Colour' },
];

type Density = 'comfortable' | 'compact';
const readDensity = (): Density => {
  try {
    return localStorage.getItem('atelier-density') === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
};

export default function WardrobeScreen() {
  const { settings, updateSettings, navigate, openGarment, toast } = useApp();
  const garments = useGarments();
  const [cat, setCat] = useState<GarmentCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [drawer, setDrawer] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);
  const [density, setDensityState] = useState<Density>(readDensity);

  const setDensity = (d: Density) => {
    setDensityState(d);
    try {
      localStorage.setItem('atelier-density', d);
    } catch {
      /* storage unavailable — the choice just won't persist */
    }
  };

  const visible = useMemo(() => applyFilters(garments ?? [], cat, query, filters, settings.genderFocus), [garments, cat, query, filters, settings.genderFocus]);
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: 0 };
    for (const g of garments ?? []) {
      if (g.status === 'archived') continue;
      if (settings.genderFocus !== 'all' && g.gender !== 'unisex' && g.gender !== settings.genderFocus) continue;
      m.all++;
      m[g.category] = (m[g.category] ?? 0) + 1;
    }
    return m;
  }, [garments, settings.genderFocus]);

  const loadSamples = async () => {
    try {
      setLoadingSample('Preparing sample pieces…');
      await loadSampleWardrobe((d, t) => setLoadingSample(`Preparing sample pieces… ${d}/${t}`));
      toast('Sample wardrobe added — remove it any time in Settings.');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setLoadingSample(null);
    }
  };

  const loading = garments === undefined;
  const empty = !!garments && garments.length === 0;
  const nFilters = countFilters(filters) + (settings.genderFocus !== 'all' ? 1 : 0);
  const narrowed = nFilters > 0 || cat !== 'all' || query.trim() !== '';

  // One removable chip per active filter, so people can always see — and undo — why a piece is hidden.
  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (settings.genderFocus !== 'all') activeChips.push({ key: 'focus', label: settings.genderFocus === 'men' ? 'Men' : 'Women', clear: () => void updateSettings({ genderFocus: 'all' }) });
  if (filters.status !== 'active') activeChips.push({ key: 'status', label: filters.status === 'all' ? 'Everything' : filters.status === 'laundry' ? 'In laundry' : filters.status[0].toUpperCase() + filters.status.slice(1), clear: () => setFilters({ ...filters, status: 'active' }) });
  if (filters.favorites) activeChips.push({ key: 'fav', label: 'Favourites', clear: () => setFilters({ ...filters, favorites: false }) });
  if (filters.season !== 'any') activeChips.push({ key: 'season', label: SEASONS.find((s) => s.id === filters.season)?.label ?? filters.season, clear: () => setFilters({ ...filters, season: 'any' }) });
  if (filters.layer !== 'any') activeChips.push({ key: 'layer', label: `${LAYER_LABELS[filters.layer]} layer`, clear: () => setFilters({ ...filters, layer: 'any' }) });
  for (const fam of filters.families) {
    const info = COLOR_FAMILIES.find((c) => c.id === fam);
    activeChips.push({ key: `c-${fam}`, label: info?.label ?? fam, clear: () => setFilters({ ...filters, families: filters.families.filter((x) => x !== fam) }) });
  }

  const resetAll = () => {
    setFilters(DEFAULT_FILTERS);
    setCat('all');
    setQuery('');
  };

  const subtitle =
    garments && !empty
      ? narrowed
        ? `${visible.length} of ${counts.all} ${counts.all === 1 ? 'piece' : 'pieces'}`
        : `${counts.all} ${counts.all === 1 ? 'piece' : 'pieces'}${settings.genderFocus !== 'all' ? ` · ${settings.genderFocus === 'men' ? 'Men' : 'Women'}` : ''}`
      : undefined;

  return (
    <div className="page page-wardrobe">
      <ScreenHeader eyebrow="Your collection" title="Wardrobe" sub={subtitle} />

      {!empty && (
        <div className="sticky-bar">
          <div className="search-row">
            <label className="searchbar">
              <Icon name="search" size={18} />
              <input placeholder="Search name, brand, type…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search wardrobe" enterKeyHint="search" />
              {query && (
                <button type="button" className="icon-btn sm" onClick={() => setQuery('')} aria-label="Clear search">
                  <Icon name="close" size={16} />
                </button>
              )}
            </label>
            <button type="button" className={`icon-btn boxed${nFilters ? ' on' : ''}`} aria-label={nFilters ? `Filters, ${nFilters} active` : 'Filters'} onClick={() => setDrawer(true)}>
              <Icon name="filter" />
              {nFilters > 0 && <span className="pip">{nFilters}</span>}
            </button>
          </div>
          <div className="tabs" role="group" aria-label="Categories">
            <Chip active={cat === 'all'} onClick={() => setCat('all')}>
              All <small>{counts.all}</small>
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
                {CATEGORY_LABELS[c]} <small>{counts[c] ?? 0}</small>
              </Chip>
            ))}
          </div>
        </div>
      )}

      {!empty && garments && (
        <div className="toolbar">
          <div className="toolbar-main">
            <button type="button" className="select-pill" onClick={() => setSortOpen(true)} aria-haspopup="dialog">
              <Icon name="sliders" size={16} />
              <span>{SORTS.find((x) => x.value === filters.sort)?.label}</span>
              <Icon name="down" size={14} />
            </button>
            <div className="density" role="group" aria-label="Grid size">
              <button type="button" className={density === 'comfortable' ? 'on' : ''} onClick={() => setDensity('comfortable')} aria-label="Larger pictures" aria-pressed={density === 'comfortable'}>
                <Icon name="grid" size={18} />
              </button>
              <button type="button" className={density === 'compact' ? 'on' : ''} onClick={() => setDensity('compact')} aria-label="Compact grid" aria-pressed={density === 'compact'}>
                <Icon name="grid3" size={18} />
              </button>
            </div>
          </div>
          {activeChips.length > 0 && (
            <div className="active-filters" aria-label="Active filters">
              {activeChips.map((c) => (
                <button key={c.key} type="button" className="fchip" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
                  {c.label}
                  <Icon name="close" size={13} />
                </button>
              ))}
              <button type="button" className="fchip-clear" onClick={resetAll}>
                Clear all
              </button>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid" aria-busy="true" aria-label="Loading your wardrobe">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : empty ? (
        <section className="hero-empty">
          <div className="hero-art" aria-hidden="true">
            <span className="h1" />
            <span className="h2" />
            <span className="h3" />
            <Icon name="hanger" size={44} />
          </div>
          <h2 className="serif">Start your wardrobe</h2>
          <p>Choose ready-made pieces from the catalog, or photograph what you own. ATELIER then composes layered outfits — all on your device.</p>
          <div className="add-options">
            <button type="button" className="add-option" onClick={() => navigate('/catalog')}>
              <span className="add-ico"><Icon name="hanger" size={24} /></span>
              <span className="add-text"><b>Browse the catalog<em>Fastest</em></b><small>Suits, shirts, pants, shoes, belts, hats and more.</small></span>
              <Icon name="chevron" size={18} />
            </button>
            <button type="button" className="add-option" onClick={() => navigate('/garment/new?mode=camera')}>
              <span className="add-ico"><Icon name="camera" size={24} /></span>
              <span className="add-text"><b>Photograph a piece</b><small>Guided camera with auto-crop and clean-up.</small></span>
              <Icon name="chevron" size={18} />
            </button>
          </div>
          <button type="button" className="link-btn center" onClick={loadSamples} disabled={!!loadingSample}>
            {loadingSample ?? 'or explore with a sample wardrobe'}
          </button>
        </section>
      ) : visible.length === 0 ? (
        <Empty
          title="Nothing matches."
          action={
            <button type="button" className="btn ghost" onClick={resetAll}>
              Clear filters
            </button>
          }
        >
          Try a different category or loosen the filters.
        </Empty>
      ) : (
        <div className={`grid wardrobe-grid ${density}`}>
          {visible.map((g, i) => (
            <GarmentCard key={g.id} garment={g} index={i} onClick={() => openGarment(g.id)} onFavorite={() => void toggleFavorite(g.id)} />
          ))}
        </div>
      )}

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} eyebrow="Order" title="Sort pieces">
        <ul className="opt-list">
          {SORTS.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                className={filters.sort === o.value ? 'on' : ''}
                onClick={() => {
                  setFilters({ ...filters, sort: o.value });
                  setSortOpen(false);
                }}
              >
                <span>{o.label}</span>
                {filters.sort === o.value && <Icon name="check" size={18} />}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>

      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} filters={filters} onChange={setFilters} focus={settings.genderFocus} onFocus={(v) => void updateSettings({ genderFocus: v })} />
    </div>
  );
}
