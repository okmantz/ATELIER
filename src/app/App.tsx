import { lazy, Suspense, useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import { matchRoute } from './routes';
import { BottomNavigation } from '../components/BottomNavigation';
import { AddSheet } from '../components/AddSheet';
import { Icon } from '../components/Icons';
import WardrobeScreen from '../features/wardrobe/WardrobeScreen';
import GarmentDetail from '../features/wardrobe/GarmentDetail';
import GarmentEditor from '../features/garment-editor/GarmentEditor';
import CatalogScreen from '../features/catalog/CatalogScreen';
import DiscoverScreen from '../features/outfit-discovery/DiscoverScreen';
import StudioScreen from '../features/outfit-studio/StudioScreen';
import CalendarScreen from '../features/calendar/CalendarScreen';
import SettingsScreen from '../features/settings/SettingsScreen';

const StudioEditor = lazy(() => import('../features/outfit-studio/StudioEditor'));

function Shell() {
  const { route, navigate } = useApp();
  const [addOpen, setAddOpen] = useState(false);
  const m = matchRoute(route);
  const editKey = m.name === 'garment-edit' ? `edit-${m.param}` : m.name === 'garment-new' ? `new-${route}` : m.name;

  return (
    <div className="app">
      <main className="screen" key={editKey}>
        {m.name === 'wardrobe' && <WardrobeScreen />}
        {m.name === 'catalog' && <CatalogScreen />}
        {m.name === 'discover' && <DiscoverScreen />}
        {m.name === 'studio' && <StudioScreen />}
        {m.name === 'studio-edit' && (
          <Suspense fallback={<div className="boot"><span className="serif">Preparing the studio…</span></div>}>
            <StudioEditor />
          </Suspense>
        )}
        {m.name === 'calendar' && <CalendarScreen />}
        {m.name === 'settings' && <SettingsScreen />}
        {m.name === 'garment-new' && <GarmentEditor />}
        {m.name === 'garment-edit' && <GarmentEditor id={m.param} />}
      </main>
      {!m.fullscreen && m.name !== 'settings' && (
        <button type="button" className="gear" onClick={() => navigate('/settings')} aria-label="Settings">
          <Icon name="settings" size={22} />
        </button>
      )}
      {!m.fullscreen && <BottomNavigation active={m.name === 'settings' ? 'settings' : m.tab} onNavigate={navigate} onAdd={() => setAddOpen(true)} />}
      <AddSheet open={addOpen} onClose={() => setAddOpen(false)} onGo={navigate} />
      <GarmentDetail />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
