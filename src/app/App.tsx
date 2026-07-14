import React, { Suspense, useState, useRef, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { ChevronDown, CircleUserRound } from 'lucide-react';
import { motion } from 'motion/react';

const TranscriptsView = React.lazy(() =>
  import('./components/TranscriptsView').then(module => ({ default: module.TranscriptsView }))
);

const publicAsset = (fileName: string) => `${import.meta.env.BASE_URL}${fileName}`;

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transcripts'>('dashboard');
  const [transcriptFilters, setTranscriptFilters] = useState<{ topic?: string; driver?: string }>({});
  const [selectedPersona, setSelectedPersona] = useState('Executive');
  const [showPersonaDropdown, setShowPersonaDropdown] = useState(false);
  const personaDropdownRef = useRef<HTMLDivElement>(null);

  const handleNavigateToTranscripts = (topic: string, driver: string) => {
    setTranscriptFilters({ topic, driver });
    setActiveTab('transcripts');
    const url = new URL(window.location.href);
    url.searchParams.set('topic', topic);
    url.searchParams.set('driver', driver);
    url.hash = 'transcripts';
    window.history.pushState(null, '', url);
  };

  const handleBackToDashboard = () => {
    setTranscriptFilters({});
    setActiveTab('dashboard');
    const url = new URL(window.location.href);
    url.searchParams.delete('topic');
    url.searchParams.delete('driver');
    url.hash = '';
    window.history.pushState(null, '', url);
  };

  const handleClearTranscriptFilters = () => {
    setTranscriptFilters({});
    const url = new URL(window.location.href);
    url.searchParams.delete('topic');
    url.searchParams.delete('driver');
    window.history.replaceState(null, '', url);
  };

  useEffect(() => {
    const syncFromUrl = () => {
      const url = new URL(window.location.href);
      if (url.hash === '#transcripts') {
        setActiveTab('transcripts');
        setTranscriptFilters({
          topic: url.searchParams.get('topic') ?? undefined,
          driver: url.searchParams.get('driver') ?? undefined,
        });
      } else {
        setActiveTab('dashboard');
        setTranscriptFilters({});
      }
    };

    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  // Close persona dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (personaDropdownRef.current && !personaDropdownRef.current.contains(event.target as Node)) {
        setShowPersonaDropdown(false);
      }
    };

    if (showPersonaDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showPersonaDropdown]);

  return (
    <div className="min-h-screen bg-[#FAFBFD] text-[#4A4A4A] selection:bg-[#0076CE]/20 selection:text-[#4A4A4A]">

      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">

            {/* Logo Section */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleBackToDashboard}
                className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0076CE] focus-visible:ring-offset-2"
                aria-label="Return to the JibeAI dashboard"
              >
                <img src={publicAsset('jibeai-logo.png')} alt="JibeAI" className="h-9 w-auto" />
              </button>
            </div>

            {/* User Profile / Settings */}
            <div className="flex items-center gap-4">
               <div className="relative" ref={personaDropdownRef}>
                 <button
                   onClick={() => setShowPersonaDropdown(!showPersonaDropdown)}
                   type="button"
                   aria-haspopup="menu"
                   aria-expanded={showPersonaDropdown}
                   className="flex items-center gap-3 hover:bg-slate-50 rounded-md px-2 py-1 transition-colors"
                 >
                   <div className="text-right hidden sm:block">
                     <div className="text-sm font-bold text-[#4A4A4A] leading-none">JibeAI Workspace</div>
                     <div className="text-xs text-slate-500 mt-0.5">{selectedPersona}</div>
                   </div>
                   <div className="h-10 w-10 rounded-full bg-slate-100 border-2 border-slate-300 shadow-sm flex items-center justify-center" aria-hidden="true">
                     <CircleUserRound className="w-6 h-6 text-slate-500" />
                   </div>
                   <ChevronDown className="w-4 h-4 text-slate-400" />
                 </button>

                 {showPersonaDropdown && (
                   <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-slate-200 py-1 z-50" role="menu">
                     <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">
                       Select Persona
                     </div>
                     {['Executive', 'Manager', 'Supervisor'].map((persona) => (
                       <button
                         key={persona}
                         type="button"
                         role="menuitemradio"
                         aria-checked={selectedPersona === persona}
                         onClick={() => {
                           setSelectedPersona(persona);
                           setShowPersonaDropdown(false);
                         }}
                         className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors ${
                           selectedPersona === persona ? 'bg-[#0076CE]/10 text-[#0076CE] font-semibold' : 'text-[#4A4A4A]'
                         }`}
                       >
                         {persona}
                       </button>
                     ))}
                   </div>
                 )}
               </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main>
        {activeTab === 'dashboard' ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Dashboard onNavigateToTranscripts={handleNavigateToTranscripts} />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Suspense fallback={<div className="px-4 py-12 text-sm text-slate-500">Loading transcripts…</div>}>
              <TranscriptsView
                filters={transcriptFilters}
                onBack={handleBackToDashboard}
                onClearFilters={handleClearTranscriptFilters}
              />
            </Suspense>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default App;
