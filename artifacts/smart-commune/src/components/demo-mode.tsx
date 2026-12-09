import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { ChevronLeft, ChevronRight, Play, X, RotateCcw, MonitorPlay } from 'lucide-react';

const steps = [
  { path: '/', title: 'Tableau de bord', description: 'Vue consolidée et KPI en temps réel' },
  { path: '/projects', title: 'Portefeuille projets', description: 'Suivi de l’exécution et des budgets' },
  { path: '/admin?tab=import', title: 'Import de données (ETL)', description: 'Pipeline d’intégration et nettoyage' },
  { path: '/ai-insights', title: 'Insights IA', description: 'Détection des risques et prédictions' },
  { path: '/assistant', title: 'Assistant IA', description: 'Requêtage naturel sur PostgreSQL' },
  { path: '/architecture', title: 'Architecture système', description: 'Vue détaillée de l’ingénierie' },
];

interface DemoContextType {
  isActive: boolean;
  stepIndex: number;
  start: () => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
  restart: () => void;
}

const DemoContext = createContext<DemoContextType | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [isActive, setIsActive] = useState(() => {
    return localStorage.getItem('smart_commune_demo') === '1' || window.location.search.includes('demo=1');
  });

  useEffect(() => {
    if (isActive) {
      localStorage.setItem('smart_commune_demo', '1');
      if (window.location.search.includes('demo=1')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('demo');
        window.history.replaceState({}, '', url);
      }
    } else {
      localStorage.removeItem('smart_commune_demo');
    }
  }, [isActive]);

  const rawPath = location + window.location.search;
  
  // Find current step index based on location (loose match for admin tab)
  const stepIndex = steps.findIndex(s => {
    if (s.path.includes('?')) {
      return rawPath.includes(s.path.split('?')[0]) && rawPath.includes(s.path.split('?')[1]);
    }
    return location === s.path;
  });

  const navigateTo = (path: string) => {
    setLocation(path);
  };

  const start = () => { setIsActive(true); navigateTo(steps[0].path); };
  const stop = () => setIsActive(false);
  const next = () => { if (stepIndex >= 0 && stepIndex < steps.length - 1) navigateTo(steps[stepIndex + 1].path); };
  const prev = () => { if (stepIndex > 0) navigateTo(steps[stepIndex - 1].path); };
  const restart = () => navigateTo(steps[0].path);

  return (
    <DemoContext.Provider value={{ isActive, stepIndex, start, stop, next, prev, restart }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemoMode() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemoMode must be used within DemoProvider');
  return ctx;
}

export function DemoOverlay() {
  const { isActive, stepIndex, next, prev, stop, restart } = useDemoMode();

  if (!isActive) return null;

  const currentStep = stepIndex >= 0 ? steps[stepIndex] : null;

  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex w-[90%] max-w-lg -translate-x-1/2 flex-col gap-3 rounded-2xl border border-[#2b715e]/30 bg-[#203a38]/95 p-4 text-[#e9eee7] shadow-2xl shadow-[#1f6b64]/20 backdrop-blur-md animate-in slide-in-from-bottom-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="mt-0.5 flex h-7 min-w-9 shrink-0 items-center justify-center rounded-full bg-[#e3a24d] px-1.5 font-mono-ui text-[10px] font-bold text-[#203a38]">
          {stepIndex >= 0 ? `${stepIndex + 1}/${steps.length}` : '—'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-xs font-bold text-[#e3a24d]">
            MODE PRÉSENTATION
            <span className="flex h-2 w-2 relative">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e3a24d] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e3a24d]" />
            </span>
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold">{currentStep?.title || 'Navigation libre'}</p>
          <p className="truncate text-[11px] text-[#aabdb3]">{currentStep?.description || 'Explorez l’application librement.'}</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <button 
          onClick={restart} 
          title="Recommencer"
          aria-label="Recommencer la démonstration"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ffffff16] text-[#b5c8bf] transition-colors hover:bg-[#ffffff26] hover:text-white"
        >
          <RotateCcw className="size-4" />
        </button>
        <div className="flex h-8 items-center overflow-hidden rounded-lg bg-[#ffffff16]">
          <button 
            onClick={prev} 
            disabled={stepIndex <= 0}
            aria-label="Étape précédente"
            className="flex h-full w-10 items-center justify-center text-[#b5c8bf] transition-colors hover:bg-[#ffffff26] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="h-4 w-px bg-[#ffffff26]" />
          <button 
            onClick={next} 
            disabled={stepIndex >= steps.length - 1}
            aria-label="Étape suivante"
            className="flex h-full w-10 items-center justify-center text-[#b5c8bf] transition-colors hover:bg-[#ffffff26] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <button 
          onClick={stop} 
          title="Quitter le mode présentation"
          aria-label="Quitter le mode présentation"
          className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#d96a52]/20 text-[#d96a52] transition-colors hover:bg-[#d96a52]/40"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function DemoToggle() {
  const { isActive, start, stop } = useDemoMode();
  
  return (
    <button 
      onClick={isActive ? stop : start}
      data-testid="button-demo-mode"
      aria-pressed={isActive}
      className={`flex items-center gap-3 rounded-lg p-2 text-xs font-semibold transition-colors ${
        isActive 
          ? 'bg-[#e3a24d]/20 text-[#e3a24d]' 
          : 'text-[#87928a] hover:bg-[#eeeade] hover:text-[#53635d]'
      }`}
    >
      <MonitorPlay className="size-4" />
      {isActive ? 'Arrêter la démo' : 'Démarrer la démo'}
    </button>
  );
}
