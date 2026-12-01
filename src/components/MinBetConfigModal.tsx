import React, { useState, useEffect } from 'react';
import { BettingConfig } from '../types';
import { 
  DollarSign, 
  Settings2, 
  X, 
  Plus, 
  Trash2, 
  RotateCcw, 
  Check, 
  Sliders, 
  Sparkles, 
  AlertCircle,
  ArrowUpDown
} from 'lucide-react';

interface MinBetConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BettingConfig;
  onSaveConfig: (newConfig: BettingConfig) => void;
  theme?: 'dark' | 'light';
}

const PRESET_PROFILES = [
  { name: 'Estándar Oficial', min: 600, amounts: [600, 1000, 2000, 5000, 10000, 20000] },
  { name: 'Económico / Popular', min: 600, amounts: [600, 1000, 1500, 2000, 3000, 5000] },
  { name: 'Accesible Micro', min: 600, amounts: [600, 800, 1000, 1200, 1500, 2000] },
  { name: 'Banca Alta / Mayorista', min: 1000, amounts: [1000, 2000, 5000, 10000, 20000, 50000] },
];

export const MinBetConfigModal: React.FC<MinBetConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  theme = 'dark',
}) => {
  const isDark = theme !== 'light';
  const [minBet, setMinBet] = useState<number>(config.minBetAmount);
  const [quickAmounts, setQuickAmounts] = useState<number[]>([...config.quickAmounts]);
  const [newAmountInput, setNewAmountInput] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Sync state whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setMinBet(config.minBetAmount);
      setQuickAmounts([...config.quickAmounts]);
      setNewAmountInput('');
      setSaveSuccess(false);
      setErrorMessage('');
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleAddQuickAmount = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const val = Number(newAmountInput);
    if (!val || isNaN(val) || val <= 0) {
      setErrorMessage('Ingresa un monto numérico mayor a 0');
      return;
    }
    if (quickAmounts.includes(val)) {
      setErrorMessage(`El monto Bs. ${val} ya se encuentra en la lista`);
      return;
    }
    const updated = [...quickAmounts, val].sort((a, b) => a - b);
    setQuickAmounts(updated);
    setNewAmountInput('');
    setErrorMessage('');
  };

  const handleRemoveQuickAmount = (amountToRemove: number) => {
    if (quickAmounts.length <= 1) {
      setErrorMessage('Debes mantener al menos 1 monto rápido en el selector');
      return;
    }
    setQuickAmounts(quickAmounts.filter((amt) => amt !== amountToRemove));
    setErrorMessage('');
  };

  const handleSortAmounts = () => {
    setQuickAmounts([...quickAmounts].sort((a, b) => a - b));
  };

  const handleApplyPreset = (profile: typeof PRESET_PROFILES[0]) => {
    setMinBet(profile.min);
    setQuickAmounts([...profile.amounts]);
    setErrorMessage('');
  };

  const handleResetDefaults = () => {
    setMinBet(600);
    setQuickAmounts([600, 1000, 2000, 5000, 10000, 20000]);
    setErrorMessage('');
  };

  const handleSave = () => {
    if (minBet < 0) {
      setErrorMessage('El monto mínimo debe ser mayor a 0');
      return;
    }
    if (quickAmounts.length === 0) {
      setErrorMessage('Debes definir al menos un monto rápido');
      return;
    }

    onSaveConfig({
      minBetAmount: minBet,
      quickAmounts: [...quickAmounts].sort((a, b) => a - b),
    });

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`${
        isDark 
          ? 'bg-slate-900 border-slate-800 shadow-2xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col transition-colors`}>
        
        {/* Modal Header */}
        <div className={`p-6 border-b ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-[#e8ecf4] bg-white/60'} flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm`}>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-lg sm:text-xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                Configuración de Montos de Apuesta
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Ajusta el monto mínimo de jugada y los botones de montos rápidos del terminal
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-xl ${
              isDark ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-white border border-[#e8ecf4] text-slate-500 hover:text-slate-800 hover:bg-slate-100 shadow-sm'
            } flex items-center justify-center transition`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6">
          
          {/* Error Message */}
          {errorMessage && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3.5 flex items-center gap-2.5 text-red-400 text-xs font-semibold animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Monto Mínimo por Apuesta */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="font-extrabold text-white text-sm flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  Monto Mínimo por Apuesta (Animalito)
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Establece la cantidad mínima requerida en bolívares (Bs.) para validar cualquier jugada individual.
                </p>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-xl text-amber-300 font-black text-sm shrink-0">
                Bs. {minBet || 0}.00
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[160px]">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Bs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={minBet || ''}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setMinBet(val);
                    if (errorMessage) setErrorMessage('');
                  }}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl pl-10 pr-3 py-2.5 text-sm font-black text-white focus:outline-none transition"
                  placeholder="Ej. 15"
                />
              </div>

              {/* Quick Min Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[600, 1000, 2000, 5000, 10000].map((presetVal) => (
                  <button
                    key={presetVal}
                    type="button"
                    onClick={() => setMinBet(presetVal)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition border ${
                      minBet === presetVal
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-black'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    Bs. {presetVal}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Montos Rápidos en el Terminal */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-white text-sm flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  Botones de Montos Rápidos en el Terminal
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Personaliza los botones de un solo clic que aparecen en la barra de apuestas
                </p>
              </div>

              <button
                type="button"
                onClick={handleSortAmounts}
                className="text-[11px] font-bold text-slate-400 hover:text-white flex items-center gap-1 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg transition"
                title="Ordenar de menor a mayor"
              >
                <ArrowUpDown className="w-3 h-3" />
                Ordenar
              </button>
            </div>

            {/* List of active quick amount pills */}
            <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-900/60 rounded-xl border border-slate-800/80 min-h-[52px]">
              {quickAmounts.map((amt) => (
                <div
                  key={amt}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-bold text-xs shadow-sm hover:border-emerald-500/50 transition group"
                >
                  <span className="font-mono font-black text-white">Bs. {amt}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveQuickAmount(amt)}
                    className="w-4 h-4 rounded-full bg-slate-800 group-hover:bg-red-500/20 text-slate-400 group-hover:text-red-400 flex items-center justify-center transition"
                    title={`Eliminar Bs. ${amt}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add New Quick Amount Field */}
            <form onSubmit={handleAddQuickAmount} className="flex items-center gap-2 pt-1">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Bs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={newAmountInput}
                  onChange={(e) => setNewAmountInput(e.target.value)}
                  placeholder="Agregar nuevo monto rápido (ej. 75, 150)"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl pl-10 pr-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                />
              </div>

              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-sm shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Monto
              </button>
            </form>
          </div>

          {/* Section 3: Vista Previa en Vivo */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 space-y-2">
            <div className="text-[11px] uppercase tracking-wider font-extrabold text-slate-400">
              Vista Previa en el Terminal:
            </div>
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-xl text-amber-300 font-bold text-xs">
                <span className="text-[10px] uppercase tracking-wider text-amber-400/90 font-extrabold">Mínimo:</span>
                <span className="text-white font-black">Bs. {minBet || 0}.00</span>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-slate-400 text-xs font-medium ml-1">Rápido:</span>
                {quickAmounts.map((amt, idx) => (
                  <span
                    key={amt}
                    className={`px-2 py-1 rounded-lg text-xs font-bold border ${
                      idx === 0
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500'
                        : 'bg-slate-900 border-slate-800 text-slate-300'
                    }`}
                  >
                    Bs. {amt}
                  </span>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-900 sticky bottom-0 z-10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-950 border border-slate-800 hover:bg-slate-800 transition flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restablecer Valores Por Defecto
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition shadow-lg flex items-center justify-center gap-2 ${
                saveSuccess
                  ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/20'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
              }`}
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  ¡Configuración Guardada!
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Guardar Configuración
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
