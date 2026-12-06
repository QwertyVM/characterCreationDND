import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  Coins,
  Download,
  Heart,
  History,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  ABILITY_SHORT,
  CompendiumBootstrap,
  ComputedCharacterSheet,
  SpellDto,
} from '../types/api';
import { LevelUpModal } from '../components/LevelUpModal';

interface CharacterSheetPageProps {
  characterId: string;
  compendium: CompendiumBootstrap;
  onBack: () => void;
}

type SheetTab = 'combat' | 'features' | 'spells' | 'inventory' | 'history';

export function CharacterSheetPage({ characterId, compendium, onBack }: CharacterSheetPageProps) {
  const [sheet, setSheet] = useState<ComputedCharacterSheet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<SheetTab>('combat');
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [busyState, setBusyState] = useState(false);

  // Spell detail modal & compendium lookup
  const [activeSpell, setActiveSpell] = useState<SpellDto | null>(null);
  const [spellQuery, setSpellQuery] = useState('');
  const [spellResults, setSpellResults] = useState<SpellDto[]>([]);

  // Inventory add forms
  const [addWeaponId, setAddWeaponId] = useState(compendium.weapons[0]?.id || '');
  const [addArmorId, setAddArmorId] = useState(compendium.armors[0]?.id || '');
  const [customGear, setCustomGear] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .getCharacter(characterId)
      .then(s => setSheet(s))
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [characterId]);

  useEffect(() => {
    if (tab !== 'spells') return;
    const t = setTimeout(() => {
      if (spellQuery.trim().length >= 2) {
        api.searchSpells({ q: spellQuery.trim() }).then(r => setSpellResults(r.slice(0, 20)));
      } else {
        setSpellResults([]);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [spellQuery, tab]);

  async function patchState(patch: Record<string, unknown>) {
    if (!sheet) return;
    setBusyState(true);
    try {
      const updated = await api.patchState(sheet.id, patch);
      setSheet(updated);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusyState(false);
    }
  }

  async function handleUndoLevel() {
    if (!sheet || sheet.totalLevel <= 1) return;
    if (!confirm(`¿Deshacer el Nivel ${sheet.totalLevel} y volver al Nivel ${sheet.totalLevel - 1}?`)) return;
    setBusyState(true);
    try {
      const updated = await api.undoLastLevel(sheet.id);
      setSheet(updated);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusyState(false);
    }
  }

  async function handleExport() {
    if (!sheet) return;
    const data = await api.exportCharacter(sheet.id);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sheet.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_nv${sheet.totalLevel}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function openSpellDetail(id: string) {
    try {
      const sp = await api.getSpell(id);
      setActiveSpell(sp);
    } catch {}
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-stone-400">
        Cargando hoja de personaje...
      </div>
    );
  }

  if (error || !sheet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-6 text-sm text-red-200">
          {error || 'No se pudo cargar el personaje.'}
        </div>
        <button onClick={onBack} className="mt-4 cursor-pointer text-xs text-amber-300 underline">
          Volver a la galería
        </button>
      </div>
    );
  }

  const fmtSign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Top Hero Header */}
      <div className="mb-6 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-stone-900 via-stone-900/90 to-amber-950/25 p-5 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <button
              onClick={onBack}
              className="mt-1 cursor-pointer rounded-lg border border-stone-700 bg-stone-950 p-2 text-stone-300 hover:bg-stone-800"
              title="Volver a la galería"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold text-amber-100 md:text-3xl">{sheet.name}</h1>
                <span className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                  Nivel {sheet.totalLevel}
                </span>
                <span className="rounded-lg bg-stone-800 px-2.5 py-0.5 text-xs text-stone-300">
                  BC {fmtSign(sheet.proficiencyBonus)}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-300">
                <span className="font-semibold text-amber-300/90">
                  {sheet.classes
                    .map(c => `${c.className} ${c.level}${c.subclassName ? ` (${c.subclassName})` : ''}`)
                    .join(' / ')}
                </span>
                <span>·</span>
                <span>
                  {sheet.species.name}
                  {sheet.species.lineage ? ` (${sheet.species.lineage})` : ''} · {sheet.species.size}
                </span>
                <span>·</span>
                <span>{sheet.background.name}</span>
                <span>·</span>
                <span className="text-stone-400">{sheet.alignment}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => patchState({ action: 'short_rest' })}
              disabled={busyState}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
            >
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              Descanso corto
            </button>
            <button
              onClick={() => patchState({ action: 'long_rest' })}
              disabled={busyState}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
            >
              <Moon className="h-3.5 w-3.5 text-indigo-400" />
              Descanso largo
            </button>
            <button
              onClick={handleExport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              onClick={() => setShowLevelUp(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.98]"
            >
              <ArrowUpCircle className="h-4 w-4" />
              Subir al Nivel {sheet.totalLevel + 1}
            </button>
          </div>
        </div>
      </div>

      {/* Combat Stats Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* HP Interactive */}
        <div className="col-span-2 rounded-2xl border border-rose-500/25 bg-stone-900/90 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-rose-300">
              <Heart className="h-4 w-4 text-rose-400" /> Puntos de Golpe
            </span>
            <span className="text-[11px] text-stone-400">
              Dados: {sheet.combat.hitDice.map(h => `${h.total - h.used}/${h.total}${h.die}`).join(' + ')}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-3xl font-bold text-stone-100">{sheet.combat.currentHp}</span>
              <span className="text-sm text-stone-400"> / {sheet.combat.maxHp}</span>
              {sheet.combat.tempHp > 0 && (
                <span className="ml-2 rounded bg-sky-500/20 px-1.5 py-0.5 text-xs font-semibold text-sky-300">
                  +{sheet.combat.tempHp} temp
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {[-5, -1, 1, 5].map(delta => (
                <button
                  key={delta}
                  disabled={busyState}
                  onClick={() => patchState({ currentHp: sheet.combat.currentHp + delta })}
                  className={`cursor-pointer rounded-md border px-2 py-1 text-xs font-bold ${
                    delta < 0
                      ? 'border-rose-500/30 bg-rose-950/40 text-rose-200 hover:bg-rose-900/50'
                      : 'border-emerald-500/30 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/50'
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* AC */}
        <div
          className="rounded-2xl border border-sky-500/25 bg-stone-900/90 p-4"
          title={sheet.combat.acFormula}
        >
          <div className="flex items-center justify-between gap-1 text-xs font-bold uppercase text-sky-300">
            <span className="flex items-center gap-1.5">
              <Shield className="h-4 w-4" /> Armadura (CA)
            </span>
            {sheet.combat.stealthDisadvantage && (
              <span
                title="Tu armadura equipada impone desventaja en pruebas de Sigilo"
                className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300"
              >
                Desv. Sigilo
              </span>
            )}
          </div>
          <div className="mt-1.5 text-3xl font-bold text-stone-100">{sheet.combat.armorClass}</div>
          <div className="mt-0.5 truncate text-[10px] text-stone-400">{sheet.combat.acFormula}</div>
        </div>

        {/* Initiative & Passives */}
        <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-4">
          <div className="text-xs font-bold uppercase text-stone-400">Iniciativa</div>
          <div className="mt-1.5 text-3xl font-bold text-amber-200">{fmtSign(sheet.combat.initiative)}</div>
          <div className="mt-0.5 text-[10px] text-stone-400">
            Pasivas: Per {sheet.combat.passivePerception} · Inv {sheet.combat.passiveInvestigation} · Persp{' '}
            {sheet.combat.passiveInsight}
          </div>
        </div>

        {/* Speed */}
        <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-stone-400">Velocidad</span>
            {sheet.combat.armorStrPenaltyApplied && (
              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                -3 m (FUE)
              </span>
            )}
          </div>
          <div className="mt-1.5 text-3xl font-bold text-stone-100">{sheet.combat.speed} m</div>
          <div className="mt-0.5 text-[10px] text-stone-400">
            {sheet.species.darkvision > 0 ? `Visión oscuridad ${sheet.species.darkvision} m` : 'Visión normal'}
          </div>
        </div>

        {/* Heroic Inspiration */}
        <button
          onClick={() => patchState({ heroicInspiration: !sheet.combat.heroicInspiration })}
          className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
            sheet.combat.heroicInspiration
              ? 'border-amber-400 bg-amber-500/15'
              : 'border-stone-800 bg-stone-900/90 hover:border-stone-700'
          }`}
        >
          <div className="text-xs font-bold uppercase text-amber-300">Inspiración</div>
          <div className="mt-2 flex items-center gap-2 text-sm font-bold text-stone-100">
            <Sparkles className={`h-5 w-5 ${sheet.combat.heroicInspiration ? 'text-amber-300' : 'text-stone-600'}`} />
            {sheet.combat.heroicInspiration ? 'Activa' : 'Inactiva'}
          </div>
          <div className="mt-1 text-[10px] text-stone-400">PX: {sheet.xp.toLocaleString('es')}</div>
        </button>
      </div>

      {/* Main Sheet Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: 6 Abilities + Saves + 18 Skills */}
        <div className="space-y-5 lg:col-span-4">
          {/* Abilities & Saving Throws */}
          <div className="rounded-2xl border border-stone-800 bg-stone-900/85 p-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
              Características y Salvaciones
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
              {ABILITY_KEYS.map(k => {
                const ab = sheet.abilities[k];
                return (
                  <div key={k} className="rounded-xl border border-stone-800 bg-stone-950/75 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-300">{ABILITY_NAMES[k]}</span>
                      <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[11px] font-semibold text-stone-300">
                        {ab.score}
                      </span>
                    </div>
                    <div className="mt-1 text-2xl font-bold text-amber-300">{fmtSign(ab.modifier)}</div>
                    <div className="mt-1.5 flex items-center justify-between border-t border-stone-800 pt-1.5 text-[11px]">
                      <span className="flex items-center gap-1 text-stone-400">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${
                            ab.saveProficient ? 'bg-amber-400' : 'border border-stone-600'
                          }`}
                        />
                        Salvación
                      </span>
                      <span className={`font-bold ${ab.saveProficient ? 'text-amber-200' : 'text-stone-300'}`}>
                        {fmtSign(ab.savingThrow)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 18 Skills */}
          <div className="rounded-2xl border border-stone-800 bg-stone-900/85 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                Habilidades (18)
              </h2>
              <span className="text-[10px] text-stone-400">● Comp · ★ Pericia</span>
            </div>
            <div className="mt-3 divide-y divide-stone-800/70">
              {sheet.skills.map(sk => (
                <div key={sk.id} className="flex items-center justify-between py-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3 text-center text-[11px] ${
                        sk.expertise
                          ? 'text-amber-300'
                          : sk.proficient
                            ? 'text-emerald-400'
                            : 'text-stone-600'
                      }`}
                    >
                      {sk.expertise ? '★' : sk.proficient ? '●' : '○'}
                    </span>
                    <span className={sk.proficient ? 'font-medium text-stone-100' : 'text-stone-400'}>
                      {sk.name}
                    </span>
                    <span className="text-[10px] text-stone-500">({ABILITY_SHORT[sk.ability]})</span>
                  </div>
                  <span
                    className={`font-mono font-bold ${
                      sk.expertise ? 'text-amber-300' : sk.proficient ? 'text-emerald-300' : 'text-stone-400'
                    }`}
                  >
                    {fmtSign(sk.bonus)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Tabs */}
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-stone-800 bg-stone-900/85 shadow-xl">
            {/* Tab Navigation */}
            <div className="flex flex-wrap gap-1 border-b border-stone-800 p-2">
              {[
                { id: 'combat' as const, label: 'Combate', icon: Swords },
                { id: 'features' as const, label: `Rasgos y Dotes (${sheet.features.length + sheet.feats.length})`, icon: Sparkles },
                { id: 'spells' as const, label: 'Conjuros', icon: BookOpen },
                { id: 'inventory' as const, label: 'Equipo', icon: Coins },
                { id: 'history' as const, label: `Historial (Nv. 1–${sheet.totalLevel})`, icon: History },
              ].map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      tab === t.id
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-300 hover:bg-stone-800 hover:text-stone-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {/* TAB: COMBAT */}
              {tab === 'combat' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                      Ataques con Armas Equipadas
                    </h3>
                    {sheet.attacks.length === 0 ? (
                      <p className="mt-2 text-xs text-stone-400">
                        No tienes armas equipadas. Añade o equipa armas en la pestaña Equipo.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {sheet.attacks.map(atk => (
                          <div
                            key={atk.weaponId}
                            className="rounded-xl border border-stone-800 bg-stone-950/75 p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="text-sm font-bold text-stone-100">{atk.name}</span>
                                {atk.properties.length > 0 && (
                                  <span className="ml-2 text-[11px] text-stone-400">
                                    {atk.properties.join(' · ')}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 font-bold text-amber-300">
                                  Ataque {fmtSign(atk.attackBonus)}
                                </span>
                                <span className="rounded-lg bg-rose-500/15 px-2.5 py-1 font-bold text-rose-200">
                                  {atk.damage} {atk.damageType}
                                </span>
                              </div>
                            </div>
                            {atk.masteryActive && atk.masteryName && (
                              <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-[11px] text-amber-200">
                                <strong>Maestría Activa ({atk.masteryName}):</strong> {atk.masteryDescription}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Weapon Masteries Known */}
                  {sheet.weaponMasteries.length > 0 && (
                    <div>
                      <h3 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                        Maestrías de Armas Dominadas ({sheet.weaponMasteries.length})
                      </h3>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {sheet.weaponMasteries.map(wm => (
                          <div key={wm.weaponId} className="rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs">
                            <span className="font-bold text-amber-300">{wm.weaponName}</span> —{' '}
                            <span className="font-semibold text-stone-200">{wm.masteryName}</span>
                            <p className="mt-1 text-[11px] text-stone-400">{wm.masteryDescription}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Proficiencies */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-stone-800 bg-stone-950/60 p-4 text-xs sm:grid-cols-2">
                    <div>
                      <div className="font-bold text-stone-300">Armaduras</div>
                      <div className="mt-1 text-stone-400">
                        {sheet.proficiencies.armor.length ? sheet.proficiencies.armor.join(', ') : 'Ninguna'}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-stone-300">Armas</div>
                      <div className="mt-1 text-stone-400">
                        {sheet.proficiencies.weapons.length ? sheet.proficiencies.weapons.join(', ') : 'Ninguna'}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-stone-300">Herramientas</div>
                      <div className="mt-1 text-stone-400">
                        {sheet.proficiencies.tools.length ? sheet.proficiencies.tools.join(', ') : 'Ninguna'}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-stone-300">Idiomas</div>
                      <div className="mt-1 text-stone-400">{sheet.proficiencies.languages.join(', ')}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: FEATURES & FEATS */}
              {tab === 'features' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                      Dotes ({sheet.feats.length})
                    </h3>
                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {sheet.feats.map((f, i) => (
                        <div key={i} className="rounded-xl border border-amber-500/20 bg-stone-950/75 p-3.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-amber-200">{f.name}</span>
                            <span className="rounded bg-stone-800 px-2 py-0.5 text-[10px] text-stone-300">
                              {f.source}
                            </span>
                          </div>
                          <p className="mt-1.5 text-stone-400">{f.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                      Rasgos de Clase y Subclase ({sheet.features.length})
                    </h3>
                    <div className="mt-2.5 space-y-2">
                      {sheet.features.map((f, i) => (
                        <div key={i} className="rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-stone-100">{f.name}</span>
                            <span className="text-[11px] text-amber-400/90">{f.source}</span>
                          </div>
                          <p className="mt-1 text-stone-400">{f.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                      Rasgos de Especie — {sheet.species.name}
                    </h3>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {sheet.species.traits.map(tr => (
                        <div key={tr.name} className="rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs">
                          <div className="font-bold text-stone-100">{tr.name}</div>
                          <p className="mt-1 text-stone-400">{tr.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: SPELLS */}
              {tab === 'spells' && (
                <div className="space-y-6">
                  {!sheet.spellcasting.hasSpellcasting ? (
                    <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-6 text-center text-xs text-stone-400">
                      Este personaje aún no tiene lanzamiento de conjuros. Puede adquirirlo eligiendo una subclase lanzadora en nivel 3 (p. ej. Caballero Arcano / Embaucador Arcano) o haciendo Multiclase.
                    </div>
                  ) : (
                    <>
                      {/* Spell Slots */}
                      <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-3">
                        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-indigo-200">
                          Espacios de Conjuro
                        </h3>
                        <div className="flex flex-wrap gap-3">
                          {Object.entries(sheet.spellcasting.spellSlots).map(([lvlStr, info]) => {
                            const lvl = Number(lvlStr);
                            return (
                              <div
                                key={lvl}
                                className="rounded-xl border border-indigo-500/25 bg-stone-950/80 px-3.5 py-2.5"
                              >
                                <div className="text-[11px] font-bold text-indigo-300">Nivel {lvl}</div>
                                <div className="mt-1.5 flex items-center gap-1.5">
                                  {Array.from({ length: info.total }).map((_, idx) => {
                                    const used = idx < info.used;
                                    return (
                                      <button
                                        key={idx}
                                        onClick={() =>
                                          patchState({
                                            toggleSpellSlot: { level: lvl, delta: used ? -1 : 1 },
                                          })
                                        }
                                        title={used ? 'Recuperar espacio' : 'Gastar espacio'}
                                        className={`h-5 w-5 cursor-pointer rounded-md border transition ${
                                          used
                                            ? 'border-stone-700 bg-stone-900'
                                            : 'border-indigo-400 bg-indigo-500/60 hover:bg-indigo-400'
                                        }`}
                                      />
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}

                          {sheet.spellcasting.pactMagic && (
                            <div className="rounded-xl border border-fuchsia-500/35 bg-fuchsia-950/25 px-3.5 py-2.5">
                              <div className="text-[11px] font-bold text-fuchsia-300">
                                Magia del Pacto (Nv. {sheet.spellcasting.pactMagic.slotLevel})
                              </div>
                              <div className="mt-1.5 flex items-center gap-1.5">
                                {Array.from({ length: sheet.spellcasting.pactMagic.slots }).map((_, idx) => {
                                  const used = idx < sheet.spellcasting.pactMagic!.used;
                                  return (
                                    <button
                                      key={idx}
                                      onClick={() =>
                                        patchState({ togglePactSlot: { delta: used ? -1 : 1 } })
                                      }
                                      className={`h-5 w-5 cursor-pointer rounded-md border transition ${
                                        used
                                          ? 'border-stone-700 bg-stone-900'
                                          : 'border-fuchsia-400 bg-fuchsia-500/60 hover:bg-fuchsia-400'
                                      }`}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Per-class prepared spells */}
                      {sheet.spellcasting.classes.map(sc => (
                        <div key={sc.classId} className="space-y-3 rounded-xl border border-stone-800 bg-stone-950/60 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-display text-sm font-bold text-amber-200">
                              {sc.className} ({ABILITY_NAMES[sc.ability]})
                            </h4>
                            <div className="flex gap-2 text-xs">
                              <span className="rounded-lg bg-stone-800 px-2.5 py-1 font-semibold text-indigo-200">
                                CD {sc.spellSaveDc}
                              </span>
                              <span className="rounded-lg bg-stone-800 px-2.5 py-1 font-semibold text-amber-200">
                                Ataque {fmtSign(sc.spellAttackBonus)}
                              </span>
                            </div>
                          </div>

                          {sc.cantrips.length > 0 && (
                            <div>
                              <div className="text-[11px] font-bold uppercase text-stone-400 mb-1.5">
                                Trucos ({sc.cantrips.length}/{sc.cantripsMax})
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {sc.cantrips.map(c => (
                                  <button
                                    key={c.id}
                                    onClick={() => openSpellDetail(c.id)}
                                    className="cursor-pointer rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs text-stone-200 hover:border-indigo-400"
                                  >
                                    {c.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div>
                            <div className="text-[11px] font-bold uppercase text-stone-400 mb-1.5">
                              Conjuros Preparados ({sc.preparedSpells.filter(s => !s.alwaysPrepared).length}/{sc.preparedMax}
                              {sc.preparedSpells.some(s => s.alwaysPrepared)
                                ? ` + ${sc.preparedSpells.filter(s => s.alwaysPrepared).length} siempre prep.`
                                : ''}
                              )
                            </div>
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {sc.preparedSpells.map(sp => (
                                <button
                                  key={sp.id}
                                  onClick={() => openSpellDetail(sp.id)}
                                  className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-800 bg-stone-900/70 px-3 py-2 text-left text-xs hover:border-indigo-400"
                                >
                                  <div>
                                    <span className="font-semibold text-stone-100">{sp.name}</span>
                                    <div className="text-[10px] text-stone-400">
                                      Nv.{sp.level} {sp.school} · {sp.castingTime}
                                      {sp.note ? ` · ${sp.note}` : ''}
                                    </div>
                                  </div>
                                  <div className="flex gap-1 text-[10px]">
                                    {sp.alwaysPrepared && (
                                      <span className="rounded bg-indigo-500/20 px-1.5 text-indigo-200">Siempre</span>
                                    )}
                                    {sp.concentration && <span className="rounded bg-amber-500/20 px-1.5 text-amber-300">C</span>}
                                    {sp.ritual && <span className="rounded bg-emerald-500/20 px-1.5 text-emerald-300">R</span>}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>

                          {sc.spellbook && sc.spellbook.length > 0 && (
                            <div className="border-t border-stone-800 pt-3">
                              <div className="text-[11px] font-bold uppercase text-amber-300/90 mb-1.5">
                                Libro de Conjuros ({sc.spellbook.length} inscritos)
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {sc.spellbook.map(sb => (
                                  <button
                                    key={sb.id}
                                    onClick={() => openSpellDetail(sb.id)}
                                    className="cursor-pointer rounded-lg border border-amber-500/25 bg-stone-900 px-2.5 py-1 text-xs text-stone-200 hover:border-amber-400"
                                  >
                                    {sb.name} (Nv.{sb.level}){sb.ritual ? ' · R' : ''}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Innate & Origin Feat Spellcasting (Species + Magic Initiate) */}
                      {(sheet.spellcasting.innateGroups || []).map(grp => (
                        <div
                          key={grp.source}
                          className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-display text-sm font-bold text-emerald-200">
                              {grp.source} ({ABILITY_NAMES[grp.ability]})
                            </h4>
                            <div className="flex gap-2 text-xs">
                              <span className="rounded-lg bg-stone-800 px-2.5 py-1 font-semibold text-indigo-200">
                                CD {grp.spellSaveDc}
                              </span>
                              <span className="rounded-lg bg-stone-800 px-2.5 py-1 font-semibold text-amber-200">
                                Ataque {fmtSign(grp.spellAttackBonus)}
                              </span>
                            </div>
                          </div>
                          {grp.cantrips.length > 0 && (
                            <div>
                              <div className="text-[11px] font-bold uppercase text-stone-400 mb-1">Trucos innatos</div>
                              <div className="flex flex-wrap gap-1.5">
                                {grp.cantrips.map(c => (
                                  <button
                                    key={c.id}
                                    onClick={() => openSpellDetail(c.id)}
                                    className="cursor-pointer rounded-lg border border-emerald-500/30 bg-stone-900 px-2.5 py-1 text-xs text-stone-100 hover:border-emerald-400"
                                  >
                                    {c.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          {grp.spells.length > 0 && (
                            <div>
                              <div className="text-[11px] font-bold uppercase text-stone-400 mb-1">Conjuros innatos</div>
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {grp.spells.map(sp => (
                                  <button
                                    key={sp.id}
                                    onClick={() => openSpellDetail(sp.id)}
                                    className="flex cursor-pointer items-center justify-between rounded-lg border border-emerald-500/25 bg-stone-900/80 px-3 py-2 text-left text-xs hover:border-emerald-400"
                                  >
                                    <div>
                                      <span className="font-semibold text-stone-100">{sp.name}</span>
                                      <div className="text-[10px] text-stone-400">
                                        Nv.{sp.level} {sp.school} {sp.note ? `· ${sp.note}` : ''}
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </>
                  )}

                  {/* Compendium Spell Lookup */}
                  <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase text-stone-300 mb-2">
                      <Search className="h-3.5 w-3.5 text-amber-400" />
                      Consultar Compendio de Conjuros del Manual 2024
                    </div>
                    <input
                      type="text"
                      value={spellQuery}
                      onChange={e => setSpellQuery(e.target.value)}
                      placeholder="Buscar cualquier conjuro (ej. Bola de fuego, Escudo, Curar heridas)..."
                      className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-xs text-stone-100 outline-none focus:border-amber-400"
                    />
                    {spellResults.length > 0 && (
                      <div className="mt-2.5 grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                        {spellResults.map(sp => (
                          <button
                            key={sp.id}
                            onClick={() => setActiveSpell(sp)}
                            className="cursor-pointer rounded-lg border border-stone-800 bg-stone-900/80 px-3 py-2 text-left text-xs hover:border-amber-400"
                          >
                            <div className="font-semibold text-stone-100">{sp.name}</div>
                            <div className="text-[10px] text-stone-400">
                              {sp.level === 0 ? 'Truco' : `Nivel ${sp.level}`} · {sp.school} · p.{sp.bookPage}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: INVENTORY */}
              {tab === 'inventory' && (
                <div className="space-y-5">
                  {/* Coins & Carrying Capacity */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-stone-950/70 p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <Coins className="h-5 w-5 text-amber-400" />
                      {[
                        { label: 'Oro (po)', key: 'goldGp', val: sheet.inventory.goldGp },
                        { label: 'Plata (pp)', key: 'silverSp', val: sheet.inventory.silverSp },
                        { label: 'Cobre (pc)', key: 'copperCp', val: sheet.inventory.copperCp },
                      ].map(c => (
                        <div key={c.key} className="flex items-center gap-1.5 text-xs">
                          <span className="text-stone-400">{c.label}:</span>
                          <input
                            type="number"
                            min={0}
                            value={c.val}
                            onChange={e => patchState({ [c.key]: Number(e.target.value) })}
                            className="w-20 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-right font-bold text-amber-200"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="text-xs">
                      <span className="text-stone-400">Carga: </span>
                      <span
                        className={`font-bold ${
                          sheet.combat.totalWeightKg > sheet.combat.carryingCapacityKg
                            ? 'text-rose-400'
                            : 'text-emerald-300'
                        }`}
                      >
                        {sheet.combat.totalWeightKg} / {sheet.combat.carryingCapacityKg} kg
                      </span>
                      <span className="ml-1 text-[10px] text-stone-500">
                        ({Math.round(sheet.combat.totalWeightKg * 2)} / {Math.round(sheet.combat.carryingCapacityKg * 2)} lb)
                      </span>
                    </div>
                  </div>

                  {/* Quick Add Weapons / Armors / Gear */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex gap-1.5">
                      <select
                        value={addWeaponId}
                        onChange={e => setAddWeaponId(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-xs text-stone-100"
                      >
                        {compendium.weapons.map(w => (
                          <option key={w.id} value={w.id}>
                            {w.name} ({w.damage})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => patchState({ addWeaponId })}
                        className="cursor-pointer rounded-lg bg-stone-800 px-2.5 text-xs font-bold text-amber-300 hover:bg-stone-700"
                        title="Añadir arma"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <select
                        value={addArmorId}
                        onChange={e => setAddArmorId(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-xs text-stone-100"
                      >
                        {compendium.armors.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.name} (CA {a.baseAc})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => patchState({ addArmorId })}
                        className="cursor-pointer rounded-lg bg-stone-800 px-2.5 text-xs font-bold text-sky-300 hover:bg-stone-700"
                        title="Añadir armadura o escudo"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customGear}
                        onChange={e => setCustomGear(e.target.value)}
                        placeholder="Añadir objeto..."
                        className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-stone-100"
                      />
                      <button
                        onClick={() => {
                          if (!customGear.trim()) return;
                          patchState({ addGearName: customGear.trim() });
                          setCustomGear('');
                        }}
                        className="cursor-pointer rounded-lg bg-stone-800 px-2.5 text-xs font-bold text-emerald-300 hover:bg-stone-700"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="divide-y divide-stone-800/80 rounded-xl border border-stone-800 bg-stone-950/60">
                    {sheet.inventory.items.map(item => (
                      <div key={item.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                        <div className="flex items-center gap-2.5">
                          {(item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'shield') && (
                            <button
                              onClick={() => patchState({ toggleEquipItemId: item.id })}
                              className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                item.equipped
                                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                  : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
                              }`}
                            >
                              {item.equipped ? 'Equipado' : 'Equipar'}
                            </button>
                          )}
                          <span className="font-medium text-stone-100">
                            {item.name}
                            {item.quantity > 1 && (
                              <span className="ml-1.5 font-bold text-amber-300">×{item.quantity}</span>
                            )}
                          </span>
                          {item.weightKg !== undefined && item.weightKg > 0 && (
                            <span className="text-[10px] text-stone-500">
                              {Number((item.weightKg * item.quantity).toFixed(2))} kg
                            </span>
                          )}
                          {item.source && (
                            <span className="hidden rounded bg-stone-900 px-1.5 py-0.5 text-[10px] text-stone-500 sm:inline">
                              {item.source}
                            </span>
                          )}
                          <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-400">
                            {item.kind === 'weapon'
                              ? 'Arma'
                              : item.kind === 'armor'
                                ? 'Armadura'
                                : item.kind === 'shield'
                                  ? 'Escudo'
                                  : 'Equipo'}
                          </span>
                        </div>
                        <button
                          onClick={() => patchState({ removeItemId: item.id })}
                          className="cursor-pointer rounded p-1 text-stone-500 hover:bg-red-950/60 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {sheet.trinket && (
                    <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-xs text-stone-300">
                      <strong className="text-amber-300">Bagatela:</strong> {sheet.trinket}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: LEVEL HISTORY */}
              {tab === 'history' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold uppercase tracking-wider text-amber-200">
                        Línea de Tiempo de Niveles (1 → {sheet.totalLevel})
                      </h3>
                      <p className="text-xs text-stone-400">
                        Cada nivel queda registrado de forma inmutable en SQLite; el motor recalcula tu hoja completa a partir de este historial.
                      </p>
                    </div>
                    {sheet.totalLevel > 1 && (
                      <button
                        onClick={handleUndoLevel}
                        disabled={busyState}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/40"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Deshacer Nivel {sheet.totalLevel}
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {[...sheet.levelHistory].reverse().map(entry => (
                      <div
                        key={entry.totalLevel}
                        className="rounded-xl border border-stone-800 bg-stone-950/75 p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                              Nivel {entry.totalLevel}
                            </span>
                            <span className="font-bold text-stone-100">
                              {entry.className} {entry.classLevel}
                            </span>
                          </div>
                          {entry.hpGained > 0 && (
                            <span className="text-rose-300 font-semibold">
                              +{entry.hpGained} PG (dado: {entry.hpRoll},{' '}
                              {entry.hpMethod === 'max_level1'
                                ? 'máx. Nv.1'
                                : entry.hpMethod === 'fixed'
                                  ? 'fijo'
                                  : 'tirado'}
                              )
                            </span>
                          )}
                        </div>
                        {entry.highlights.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {entry.highlights.map((h, i) => (
                              <span
                                key={i}
                                className="rounded-md border border-stone-700 bg-stone-900 px-2 py-0.5 text-[11px] text-stone-300"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Level Up Modal */}
      {showLevelUp && (
        <LevelUpModal
          sheet={sheet}
          onClose={() => setShowLevelUp(false)}
          onLeveledUp={updated => {
            setSheet(updated);
            setShowLevelUp(false);
          }}
        />
      )}

      {/* Spell Details Modal */}
      {activeSpell && (
        <div
          onClick={() => setActiveSpell(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-indigo-500/35 bg-stone-900 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-indigo-200">{activeSpell.name}</h3>
                <p className="text-xs text-stone-400">
                  {activeSpell.level === 0 ? `Truco de ${activeSpell.school}` : `${activeSpell.school} de nivel ${activeSpell.level}`}
                  {activeSpell.bookPage ? ` · Manual p. ${activeSpell.bookPage}` : ''}
                </p>
              </div>
              <button
                onClick={() => setActiveSpell(null)}
                className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-stone-800 bg-stone-950/70 p-3 text-xs">
              <div>
                <strong className="text-stone-400">Lanzamiento:</strong>{' '}
                <span className="text-stone-100">{activeSpell.castingTime}</span>
              </div>
              <div>
                <strong className="text-stone-400">Alcance:</strong>{' '}
                <span className="text-stone-100">{activeSpell.range}</span>
              </div>
              <div>
                <strong className="text-stone-400">Componentes:</strong>{' '}
                <span className="text-stone-100">{activeSpell.components}</span>
              </div>
              <div>
                <strong className="text-stone-400">Duración:</strong>{' '}
                <span className="text-stone-100">{activeSpell.duration}</span>
              </div>
            </div>
            <div className="mt-4 whitespace-pre-line text-xs leading-relaxed text-stone-200">
              {activeSpell.description}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
