import { Coins, Package, Scale, Shield, Swords } from 'lucide-react';
import { CompendiumBootstrap, ComputedCharacterSheet } from '../../types/api';

interface StepEquipmentProps {
  selectedClass: CompendiumBootstrap['classes'][number];
  selectedBg: CompendiumBootstrap['backgrounds'][number];
  classEquipChoice: 'A' | 'B' | 'C';
  onChangeClassEquipChoice: (c: 'A' | 'B' | 'C') => void;
  bgEquipChoice: 'A' | 'B';
  onChangeBgEquipChoice: (c: 'A' | 'B') => void;
  previewSheet: ComputedCharacterSheet | null;
}

export function StepEquipment({
  selectedClass,
  selectedBg,
  classEquipChoice,
  onChangeClassEquipChoice,
  bgEquipChoice,
  onChangeBgEquipChoice,
  previewSheet,
}: StepEquipmentProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Paso 6 · Equipo y Oro Inicial
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          En D&amp;D 2024 puedes combinar libremente el equipo de tu Clase y el de tu Trasfondo (o elegir oro puro en cualquiera de los dos).
        </p>
      </div>

      {/* Unified Class + Background Equipment Pickers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Class Equipment */}
        <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/80 p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            1. Equipo de Clase ({selectedClass.name})
          </h3>
          {selectedClass.startingEquipment.map(eq => {
            const active = classEquipChoice === eq.code;
            return (
              <button
                key={eq.code}
                type="button"
                onClick={() => onChangeClassEquipChoice(eq.code)}
                className={`w-full cursor-pointer rounded-xl border p-3.5 text-left text-xs transition ${
                  active
                    ? 'border-indigo-400 bg-indigo-50/90 text-slate-900 shadow-xs dark:border-indigo-400/70 dark:bg-indigo-500/20 dark:text-slate-100'
                    : 'border-stone-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">
                    Opción {eq.code}
                  </span>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                    +{eq.goldGp} po
                  </span>
                </div>
                <p className="mt-1.5 leading-relaxed">{eq.label}</p>
              </button>
            );
          })}
        </div>

        {/* Background Equipment */}
        <div className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5]/80 p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            2. Equipo de Trasfondo ({selectedBg.name})
          </h3>

          <button
            type="button"
            onClick={() => onChangeBgEquipChoice('A')}
            className={`w-full cursor-pointer rounded-xl border p-3.5 text-left text-xs transition ${
              bgEquipChoice === 'A'
                ? 'border-emerald-400 bg-emerald-50/85 text-slate-900 shadow-xs dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-slate-100'
                : 'border-stone-200 bg-white text-slate-600 hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">Opción A (Paquete)</span>
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                +{selectedBg.equipmentOptionA.goldGp} po
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed">{selectedBg.equipmentOptionA.label}</p>
          </button>

          <button
            type="button"
            onClick={() => onChangeBgEquipChoice('B')}
            className={`w-full cursor-pointer rounded-xl border p-3.5 text-left text-xs transition ${
              bgEquipChoice === 'B'
                ? 'border-emerald-400 bg-emerald-50/85 text-slate-900 shadow-xs dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-slate-100'
                : 'border-stone-200 bg-white text-slate-600 hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">Opción B (Oro puro)</span>
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                +{selectedBg.goldOptionB} po
              </span>
            </div>
            <p className="mt-1.5 text-slate-500 dark:text-slate-400">
              Recibes {selectedBg.goldOptionB} piezas de oro para comprar tu propio equipo en campaña.
            </p>
          </button>
        </div>
      </div>

      {/* Live Computed Inventory Breakdown from Backend */}
      {previewSheet && (
        <div className="rounded-2xl border border-stone-200/90 bg-white/90 p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900/65">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-indigo-500" />
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Inventario Resultante ({previewSheet.inventory.items.length} entradas)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100/90 px-2.5 py-1 font-bold text-amber-900 dark:bg-amber-400/20 dark:text-amber-200">
                <Coins className="h-3.5 w-3.5" />
                {previewSheet.inventory.goldGp} po totales
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Scale className="h-3.5 w-3.5 text-indigo-500" />
                {previewSheet.combat.totalWeightKg} / {previewSheet.combat.carryingCapacityKg} kg
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100/80 px-2.5 py-1 font-semibold text-sky-900 dark:bg-sky-500/20 dark:text-sky-200">
                <Shield className="h-3.5 w-3.5" />
                CA {previewSheet.combat.armorClass}
              </span>
            </div>
          </div>

          {/* Generated Weapon Attacks Preview */}
          {previewSheet.attacks.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <Swords className="h-3.5 w-3.5" />
                Ataques generados automáticamente
              </div>
              <div className="flex flex-wrap gap-2">
                {previewSheet.attacks.map(atk => (
                  <div
                    key={atk.weaponId}
                    className="rounded-lg border border-stone-200 bg-[#FAF8F5] px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <span className="font-bold text-slate-900 dark:text-slate-100">{atk.name}</span>{' '}
                    <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                      {atk.attackBonus >= 0 ? `+${atk.attackBonus}` : atk.attackBonus}
                    </span>{' '}
                    <span className="text-slate-500 dark:text-slate-400">({atk.damage})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inventory Item Chips */}
          {previewSheet.inventory.items.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elegiste oro puro en ambas fuentes ({previewSheet.inventory.goldGp} po listos para comprar equipo en la hoja).
            </p>
          ) : (
            <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {previewSheet.inventory.items.map(it => (
                <div
                  key={it.id}
                  className="flex items-center justify-between rounded-lg border border-stone-200/80 bg-[#FAF8F5]/90 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {it.name}
                    {it.quantity > 1 && (
                      <strong className="ml-1 text-indigo-600 dark:text-indigo-300">×{it.quantity}</strong>
                    )}
                  </span>
                  <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                    {it.weightKg ? `${Number((it.weightKg * it.quantity).toFixed(2))} kg` : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
