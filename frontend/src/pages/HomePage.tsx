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
      <div className="mb-10 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-stone-900/95 via-stone-900/80 to-amber-950/30 p-8 shadow-2xl">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Manual del Jugador 2024 · D&amp;D 5.5e
            </div>
            <h1 className="font-display text-3xl font-bold tracking-wide text-amber-100 md:text-4xl">
              Grimorio de Personajes
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-300">
              Crea aventureros de Nivel 1 con todas las reglas del Manual 2024 (12 clases, 48 subclases, 16 trasfondos, 10 especies, maestrías de armas y 375 conjuros) y súbelos continuamente hasta Nivel 20+ con soporte completo para multiclase.
            </p>
          </div>
          <button
            onClick={onCreateNew}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-semibold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.98]"
          >
            <Plus className="h-5 w-5" />
            Crear Personaje (Nivel 1)
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-xl font-semibold text-stone-200">
          Tus Aventureros ({characters.length})
        </h2>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nombre, clase, especie o trasfondo..."
          className="w-full rounded-xl border border-stone-700/80 bg-stone-900/90 px-4 py-2 text-sm text-stone-100 placeholder-stone-500 outline-none focus:border-amber-500/70 sm:w-80"
        />
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-stone-800 bg-stone-900/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-800 bg-stone-900/40 px-6 py-16 text-center">
          <ScrollText className="mb-4 h-12 w-12 text-amber-500/50" />
          <h3 className="font-display text-lg font-semibold text-stone-200">
            {characters.length === 0 ? 'Aún no tienes personajes creados' : 'No se encontraron coincidencias'}
          </h3>
          <p className="mt-1 max-w-md text-sm text-stone-400">
            {characters.length === 0
              ? 'Comienza forjando tu primer personaje de Nivel 1 y hazlo crecer nivel a nivel en tus campañas.'
              : 'Prueba con otro término de búsqueda.'}
          </p>
          {characters.length === 0 && (
            <button
              onClick={onCreateNew}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 text-sm font-medium text-amber-200 transition hover:bg-amber-500/25"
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
              className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-stone-800 bg-stone-900/80 p-5 shadow-lg transition hover:border-amber-500/40 hover:bg-stone-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-amber-100 group-hover:text-amber-300">
                      {ch.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-amber-400/90">{ch.classesLabel}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
                    Nv. {ch.totalLevel}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-stone-400">
                  <span className="rounded-md bg-stone-800/90 px-2 py-0.5">{ch.speciesName}</span>
                  <span className="rounded-md bg-stone-800/90 px-2 py-0.5">{ch.backgroundName}</span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-stone-800 pt-4">
                <div className="flex items-center gap-4 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
                    <Heart className="h-4 w-4 text-rose-400" />
                    {ch.maxHp} PG
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
                    <Shield className="h-4 w-4 text-sky-400" />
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
                    className="cursor-pointer rounded-lg p-1.5 text-amber-400 transition hover:bg-amber-500/15"
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={e => handleExport(e, ch.id, ch.name)}
                    title="Exportar JSON"
                    className="cursor-pointer rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-800 hover:text-stone-100"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={e => handleDelete(e, ch.id, ch.name)}
                    title="Eliminar personaje"
                    className="cursor-pointer rounded-lg p-1.5 text-stone-400 transition hover:bg-red-950/60 hover:text-red-300"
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
