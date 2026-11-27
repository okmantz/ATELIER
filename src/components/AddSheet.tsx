import { Sheet } from './Sheet';
import { Icon, type IconName } from './Icons';

interface Option {
  icon: IconName;
  title: string;
  text: string;
  path: string;
  badge?: string;
}

const OPTIONS: Option[] = [
  { icon: 'hanger', title: 'Choose from the catalog', text: 'Pick suits, pants, belts, hats, shoes and more — each comes with a clean, ready-made picture. No photo needed.', path: '/catalog', badge: 'Fastest' },
  { icon: 'camera', title: 'Take a photo', text: 'Use the camera with a framing guide. We auto-crop and clean up the shot for you.', path: '/garment/new?mode=camera' },
  { icon: 'image', title: 'Import from gallery', text: 'Use a photo you already have, then crop and tidy it.', path: '/garment/new?mode=gallery' },
];

export function AddSheet({ open, onClose, onGo }: { open: boolean; onClose: () => void; onGo: (path: string) => void }) {
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Add to wardrobe" title="How would you like to add it?">
      <div className="add-options">
        {OPTIONS.map((o) => (
          <button
            key={o.path}
            type="button"
            className="add-option"
            onClick={() => {
              onClose();
              onGo(o.path);
            }}
          >
            <span className="add-ico">
              <Icon name={o.icon} size={24} />
            </span>
            <span className="add-text">
              <b>
                {o.title}
                {o.badge && <em>{o.badge}</em>}
              </b>
              <small>{o.text}</small>
            </span>
            <Icon name="chevron" size={18} />
          </button>
        ))}
      </div>
    </Sheet>
  );
}
