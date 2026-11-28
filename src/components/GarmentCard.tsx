import type { Garment } from '../types';
import { LAYER_LABELS } from '../data/taxonomy';
import { Icon } from './Icons';
import { ColorDot } from './ui';
import { useImageUrl } from './useImageUrl';

export function GarmentThumb({ garment, className = '' }: { garment: Garment; className?: string }) {
  const url = useImageUrl(garment.thumbnailId);
  return (
    <div className={`gthumb ${className}`}>
      {url ? <img src={url} alt={garment.name} loading="lazy" draggable={false} /> : <div className="gthumb-ph" style={{ background: garment.primaryColor }} />}
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { laundry: 'Laundry', worn: 'Worn', archived: 'Archived' };

export function GarmentCard({
  garment,
  onClick,
  onFavorite,
  selected,
  index = 0,
}: {
  garment: Garment;
  onClick?: () => void;
  /** When given, the heart becomes a one-tap favourite toggle. */
  onFavorite?: () => void;
  selected?: boolean;
  index?: number;
}) {
  const dim = garment.status === 'laundry' || garment.status === 'archived';
  const showLayer = garment.layer > 0 && garment.category !== 'one-piece';
  return (
    <div className={`gcard${selected ? ' selected' : ''}${dim ? ' dim' : ''}`} style={{ animationDelay: `${Math.min(index, 12) * 24}ms` }}>
      <button type="button" className="gcard-hit" onClick={onClick} aria-pressed={selected === undefined ? undefined : selected} aria-label={`${garment.name}${garment.favorite ? ', favourite' : ''}`}>
        <span className="gcard-media">
          <GarmentThumb garment={garment} />
          {garment.status !== 'clean' && <span className={`badge ${garment.status}`}>{STATUS_LABEL[garment.status]}</span>}
          {showLayer && <span className="badge layer">{LAYER_LABELS[garment.layer]}</span>}
          {selected && (
            <span className="gcard-check">
              <Icon name="check" size={16} />
            </span>
          )}
        </span>
        <span className="gcard-meta">
          <span className="gcard-name">{garment.name}</span>
          <span className="gcard-sub">
            <ColorDot hex={garment.primaryColor} size={10} ring />
            <span className="gcard-sub-text">
              {garment.subcategory}
              {garment.brand ? ` · ${garment.brand}` : ''}
            </span>
          </span>
        </span>
      </button>
      {onFavorite ? (
        <button type="button" className={`gcard-fav${garment.favorite ? ' on' : ''}`} onClick={onFavorite} aria-label={garment.favorite ? `Remove ${garment.name} from favourites` : `Add ${garment.name} to favourites`} aria-pressed={garment.favorite}>
          <Icon name="heart" size={16} filled={garment.favorite} />
        </button>
      ) : (
        garment.favorite && (
          <span className="gcard-fav static on" aria-hidden="true">
            <Icon name="heart" size={15} filled />
          </span>
        )
      )}
    </div>
  );
}
