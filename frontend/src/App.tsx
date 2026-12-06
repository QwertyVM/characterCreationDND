import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { api } from './api/client';
import { CompendiumBootstrap } from './types/api';
import { HomePage } from './pages/HomePage';
import { CreateWizardPage } from './pages/CreateWizardPage';
import { CharacterSheetPage } from './pages/CharacterSheetPage';
import { ThemeToggle } from './components/ThemeToggle';

type View =
  | { type: 'home' }
  | { type: 'create' }
  | { type: 'sheet'; characterId: string };

export function App() {
  const [compendium, setCompendium] = useState<CompendiumBootstrap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<View>({ type: 'home' });

  useEffect(() => {
    api
      .getBootstrap()
      .then(data => setCompendium(data))
      .catch(e => setLoadError((e as Error).message));
  }, []);

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100">
      {/* Persistent Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF8F5]/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#13161D]/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <button
            onClick={() => setView({ type: 'home' })}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold tracking-wider text-slate-900 dark:text-slate-100">
                GRIMORIO 2024
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Creador y Progresión D&amp;D 5.5e
              </div>
            </div>
          </button>

          <div className="flex items-center gap-3">
            {compendium && (
              <div className="hidden items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 md:flex">
                <span>{compendium.classes.length} Clases</span>
                <span className="text-stone-300 dark:text-slate-700">·</span>
                <span>{compendium.subclasses.length} Subclases</span>
                <span className="text-stone-300 dark:text-slate-700">·</span>
                <span>{compendium.backgrounds.length} Trasfondos</span>
                <span className="text-stone-300 dark:text-slate-700">·</span>
                <span>{compendium.species.length} Especies</span>
                <span className="text-stone-300 dark:text-slate-700">·</span>
                <span>{compendium.feats.length} Dotes</span>
              </div>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main View */}
      <main>
        {loadError ? (
          <div className="mx-auto max-w-2xl px-4 py-16">
            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-6 text-sm text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-200">
              <div className="font-bold">No se pudo conectar con el API Backend</div>
              <p className="mt-1 text-xs opacity-90">{loadError}</p>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                Asegúrate de tener el backend corriendo en <code>http://localhost:3001</code> (
                <code>npm run dev:backend</code>).
              </p>
            </div>
          </div>
        ) : !compendium ? (
          <div className="py-24 text-center text-sm text-slate-500 dark:text-slate-400">
            Cargando compendio del Manual del Jugador 2024...
          </div>
        ) : view.type === 'home' ? (
          <HomePage
            onCreateNew={() => setView({ type: 'create' })}
            onOpenCharacter={id => setView({ type: 'sheet', characterId: id })}
          />
        ) : view.type === 'create' ? (
          <CreateWizardPage
            compendium={compendium}
            onCancel={() => setView({ type: 'home' })}
            onCreated={sheet => setView({ type: 'sheet', characterId: sheet.id })}
          />
        ) : (
          <CharacterSheetPage
            characterId={view.characterId}
            compendium={compendium}
            onBack={() => setView({ type: 'home' })}
          />
        )}
      </main>
    </div>
  );
}

export default App;
