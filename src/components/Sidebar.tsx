import { NAV_ITEMS } from '../app/navigation';
import type { Match } from '../app/routes';
import { Icon } from './Icons';

/** Desktop navigation rail. On phones this is hidden and the floating dock is used instead. */
export function Sidebar({ active, onNavigate, onAdd }: { active: Match['tab']; onNavigate: (path: string) => void; onAdd: () => void }) {
  return (
    <aside className="sidebar" aria-label="Sidebar">
      <button type="button" className="brand" onClick={() => onNavigate('/wardrobe')} aria-label="ATELIER — go to wardrobe">
        <span className="brand-mark serif">ATELIER</span>
        <span className="brand-tag">A wardrobe, composed.</span>
      </button>

      <button type="button" className="btn primary side-add" onClick={onAdd}>
        <Icon name="plus" size={18} /> Add a piece
      </button>

      <nav className="side-nav" aria-label="Primary">
        {NAV_ITEMS.map((n) => (
          <button key={n.tab} type="button" className={`side-item${active === n.tab ? ' on' : ''}`} onClick={() => onNavigate(n.path)} aria-current={active === n.tab ? 'page' : undefined}>
            <Icon name={n.icon} size={20} />
            <span>{n.label === 'Plan' ? 'Plan' : n.label}</span>
          </button>
        ))}
      </nav>

      <div className="side-foot">
        <button type="button" className={`side-item${active === 'settings' ? ' on' : ''}`} onClick={() => onNavigate('/settings')} aria-current={active === 'settings' ? 'page' : undefined}>
          <Icon name="settings" size={20} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
