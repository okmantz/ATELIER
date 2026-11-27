import { NAV_ITEMS } from '../app/navigation';
import type { Match } from '../app/routes';
import { Icon } from './Icons';

export function BottomNavigation({ active, onNavigate, onAdd }: { active: Match['tab']; onNavigate: (path: string) => void; onAdd: () => void }) {
  const left = NAV_ITEMS.slice(0, 2);
  const right = NAV_ITEMS.slice(2);
  const item = (n: (typeof NAV_ITEMS)[number]) => (
    <button key={n.tab} type="button" className={`nav-item${active === n.tab ? ' on' : ''}`} onClick={() => onNavigate(n.path)} aria-current={active === n.tab ? 'page' : undefined}>
      <span className="nav-ico">
        <Icon name={n.icon} size={22} />
      </span>
      <span className="nav-label">{n.label}</span>
    </button>
  );
  return (
    <nav className="nav" aria-label="Primary">
      {left.map(item)}
      <button type="button" className="nav-add" onClick={onAdd} aria-label="Add a piece">
        <Icon name="plus" size={26} />
      </button>
      {right.map(item)}
    </nav>
  );
}
