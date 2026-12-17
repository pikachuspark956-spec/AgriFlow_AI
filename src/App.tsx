import { useState } from 'react';
import {
  BarChart3, Calendar, Droplets, FlaskConical, History as HistoryIcon, Info,
  Leaf, Scale, Sun, Sprout,
} from 'lucide-react';
import { AppProvider } from './lib/app-state';
import Dashboard from './pages/Dashboard';
import SmartIrrigation from './pages/SmartIrrigation';
import Weather from './pages/Weather';
import CropManagement from './pages/CropManagement';
import MethodComparison from './pages/MethodComparison';
import WaterOptimizer from './pages/WaterOptimizer';
import Scheduler from './pages/Scheduler';
import Simulator from './pages/Simulator';
import History from './pages/History';
import About from './pages/About';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'irrigation', label: 'Smart Irrigation', icon: Droplets },
  { id: 'weather', label: 'Weather', icon: Sun },
  { id: 'crop', label: 'Crop Management', icon: Sprout },
  { id: 'methods', label: 'Method Comparison', icon: Scale },
  { id: 'optimizer', label: 'Water Optimizer', icon: Droplets },
  { id: 'scheduler', label: 'Scheduler', icon: Calendar },
  { id: 'simulator', label: 'Simulator', icon: FlaskConical },
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'about', label: 'About', icon: Info },
];

export default function App() {
  const [page, setPage] = useState('dashboard');

  return (
    <AppProvider>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <header className="bg-green-800 text-white sticky top-0 z-20 shadow">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between h-14">
              <button onClick={() => setPage('dashboard')} className="flex items-center gap-2 font-bold">
                <Leaf className="w-5 h-5" />
                <span>AgriFlow AI</span>
                <span className="hidden sm:inline text-xs font-normal text-green-200">Smart Weather-Based Irrigation</span>
              </button>
            </div>
            <nav className="flex gap-1 overflow-x-auto pb-1 -mb-px text-sm">
              {NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setPage(id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-t-lg border-b-2 transition-colors ${
                    page === id
                      ? 'border-green-300 text-white bg-green-700/40 font-medium'
                      : 'border-transparent text-green-100 hover:bg-green-700/30'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-6">
          {page === 'dashboard' && <Dashboard onNavigate={setPage} />}
          {page === 'irrigation' && <SmartIrrigation />}
          {page === 'weather' && <Weather />}
          {page === 'crop' && <CropManagement />}
          {page === 'methods' && <MethodComparison />}
          {page === 'optimizer' && <WaterOptimizer />}
          {page === 'scheduler' && <Scheduler />}
          {page === 'simulator' && <Simulator />}
          {page === 'history' && <History />}
          {page === 'about' && <About />}
        </main>

        <footer className="max-w-7xl mx-auto px-4 py-6 text-xs text-gray-400">
          AgriFlow AI prototype — weather from Open-Meteo. ML estimates are trained on synthetic data and are not
          field-validated; use as decision support only.
        </footer>
      </div>
    </AppProvider>
  );
}
