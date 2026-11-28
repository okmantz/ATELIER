import { lazy, Suspense, useEffect, useState } from 'react';
import { AccountProvider, useAccount } from '../account/AccountContext';
import AuthScreen from '../account/AuthScreen';
import { AppProvider, useApp } from './AppContext';
import { matchRoute } from './routes';
import { BottomNavigation } from '../components/BottomNavigation';
import { Sidebar } from '../components/Sidebar';
import { AddSheet } from '../components/AddSheet';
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
  const { route, navigate, toast } = useApp();
  const { notice, clearNotice } = useAccount();
  useEffect(() => {
    if (notice) {
      toast(notice);
      clearNotice();
    }
  }, [notice, toast, clearNotice]);
  const [addOpen, setAddOpen] = useState(false);
  const m = matchRoute(route);
  const editKey = m.name === 'garment-edit' ? `edit-${m.param}` : m.name === 'garment-new' ? `new-${route}` : m.name;

  return (
    <div className={`app${m.fullscreen ? ' app-full' : ''}`}>
      {!m.fullscreen && <Sidebar active={m.name === 'settings' ? 'settings' : m.tab} onNavigate={navigate} onAdd={() => setAddOpen(true)} />}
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
      {!m.fullscreen && <BottomNavigation active={m.name === 'settings' ? 'settings' : m.tab} onNavigate={navigate} onAdd={() => setAddOpen(true)} />}
      <AddSheet open={addOpen} onClose={() => setAddOpen(false)} onGo={navigate} />
      <GarmentDetail />
    </div>
  );
}

function Gate() {
  const { phase, dbName } = useAccount();
  if (phase === 'boot') return <div className="boot"><span className="serif">ATELIER</span></div>;
  if (phase === 'auth') return <AuthScreen />;
  // Keyed by database: signing in/out or switching account re-mounts everything on the right wardrobe.
  return (
    <AppProvider key={dbName}>
      <Shell />
    </AppProvider>
  );
}

export default function App() {
  return (
    <AccountProvider>
      <Gate />
    </AccountProvider>
  );
}
