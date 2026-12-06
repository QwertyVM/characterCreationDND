import { useEffect, useState } from 'react';
import { Plus, Shield, Heart, Trash2, Download, Sparkles, ArrowUpCircle, ScrollText } from 'lucide-react';
import { api } from '../api/client';
import { CharacterSummary } from '../types/api';

interface HomePageProps {
  onCreateNew: () => void;
  onOpenCharacter: (id: string) => void;
}

export function HomePage({ onCreateNew, onOpenCharacter }: HomePageProps) {
  const [characters, setCharacters] = useState<CharacterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listCharacters();
      setCharacters(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(e: React.MouseEvent, id: string, name: string) {
    e.stopPropagation();
    if (!confirm(`¿Eliminar permanentemente a "${name}" y todo su historial de niveles?`)) return;
    try {
      await api.deleteCharacter(id);
      setCharacters(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function handleExport(e: React.MouseEvent, id: string, name: string) {
    e.stopPropagation();
    try {
      const data = await api.exportCharacter(id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_dnd2024.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const filtered = characters.filter(c => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.classesLabel.toLowerCase().includes(q) ||
      c.speciesName.toLowerCase().includes(q) ||
      c.backgroundName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Hero Banner */}
      <div className="mb-10 rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/45 to-amber-50/45 p-8 shadow-sm dark:border-slate-800 dark:from-[#1B1F29] dark:via-[#1E2333] dark:to-[#221F2B]">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Manual del Jugador 2024 · D&amp;D 5.5e
            </div>
            <h1 className="font-display text-3xl font-bold tracking-wide text-slate-900 md:text-4xl dark:text-slate-100">
              Grimorio de Personajes
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Crea aventureros de Nivel 1 con todas las reglas del Manual 2024 (12 clases, 48 subclases, 16 trasfondos, 10 especies, maestrías de armas y 385 conjuros) y súbelos continuamente hasta Nivel 20+ con soporte completo para multiclase.
            </p>
          </div>
          <button
            onClick={onCreateNew}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600 active:scale-[0.98] dark:bg-indigo-400 dark:text-slate-950 dark:hover:bg-indigo-300"
          >
            <Plus className="h-5 w-5" />
            Crear Personaje (Nivel 1)
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-xl font-semibold text-slate-800 dark:text-slate-200">
          Tus Aventureros ({characters.length})
        </h2>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nombre, clase, especie o trasfondo..."
          className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-400 sm:w-80 dark:border-slate-700 dark:bg-[#1B1F29] dark:text-slate-100 dark:placeholder-slate-500"
        />
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-stone-200 bg-white/70 dark:border-slate-800 dark:bg-[#1B1F29]/70"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center dark:border-slate-800 dark:bg-[#1B1F29]/50">
          <ScrollText className="mb-4 h-12 w-12 text-indigo-400/70" />
          <h3 className="font-display text-lg font-semibold text-slate-800 dark:text-slate-200">
            {characters.length === 0 ? 'Aún no tienes personajes creados' : 'No se encontraron coincidencias'}
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {characters.length === 0
              ? 'Comienza forjando tu primer personaje de Nivel 1 y hazlo crecer nivel a nivel en tus campañas.'
              : 'Prueba con otro término de búsqueda.'}
          </p>
          {characters.length === 0 && (
            <button
              onClick={onCreateNew}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200"
            >
              <Plus className="h-4 w-4" />
              Forjar primer personaje
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map(ch => (
            <div
              key={ch.id}
              onClick={() => onOpenCharacter(ch.id)}
              className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-stone-200/90 bg-white/95 p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-[#1B1F29]/95 dark:hover:border-indigo-400/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                      {ch.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                      {ch.classesLabel}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
                    Nv. {ch.totalLevel}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 dark:bg-slate-800">{ch.speciesName}</span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 dark:bg-slate-800">{ch.backgroundName}</span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-stone-200/80 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-4 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-300">
                    <Heart className="h-4 w-4 text-rose-500 dark:text-rose-400" />
                    {ch.maxHp} PG
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-300">
                    <Shield className="h-4 w-4 text-sky-500 dark:text-sky-400" />
                    CA {ch.armorClass}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      onOpenCharacter(ch.id);
                    }}
                    title="Abrir hoja y subir de nivel"
                    className="cursor-pointer rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-500/15"
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={e => handleExport(e, ch.id, ch.name)}
                    title="Exportar JSON"
                    className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-stone-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={e => handleDelete(e, ch.id, ch.name)}
                    title="Eliminar personaje"
                    className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
