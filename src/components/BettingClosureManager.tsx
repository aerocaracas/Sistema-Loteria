import React, { useState, useEffect } from 'react';
import { Lottery, Draw, User, BettingConfig, AppTheme } from '../types';
import { 
  Clock, 
  Lock, 
  Unlock, 
  ShieldAlert, 
  CheckCircle2, 
  Sliders, 
  Sparkles, 
  AlertTriangle,
  Layers,
  Trophy,
  Dices,
  Info,
  Calendar
} from 'lucide-react';

interface BettingClosureManagerProps {
  theme?: AppTheme;
  bettingConfig?: BettingConfig;
  onUpdateBettingConfig?: (config: BettingConfig) => void;
  lotteries: Lottery[];
  draws: Draw[];
  currentUser?: User;
}

// Helpers for time manipulation
const parseTimeStringToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const clean = timeStr.trim().toUpperCase();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*([AP]\.?M\.?)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3].replace(/\./g, '').toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  return 0;
};

const formatMinutesTo12Hour = (totalMinutes: number): string => {
  let normalized = totalMinutes % (24 * 60);
  if (normalized < 0) normalized += 24 * 60;
  let hours = Math.floor(normalized / 60);
  const minutes = (normalized % 60).toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours.toString().padStart(2, '0')}:${minutes} ${ampm}`;
};

const getFirstAMDrawHour = (lottery: Lottery): string => {
  if (!lottery.scheduleHours || lottery.scheduleHours.length === 0) return '09:00 AM';
  const amHours = lottery.scheduleHours
    .filter((h) => parseTimeStringToMinutes(h) < 12 * 60)
    .sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
  if (amHours.length > 0) return amHours[0];
  const sorted = [...lottery.scheduleHours].sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
  return sorted[0] || '09:00 AM';
};

const getLastDrawHour = (lottery: Lottery): string => {
  if (!lottery.scheduleHours || lottery.scheduleHours.length === 0) return '07:00 PM';
  const sorted = [...lottery.scheduleHours].sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
  return sorted[sorted.length - 1] || '07:00 PM';
};

export const BettingClosureManager: React.FC<BettingClosureManagerProps> = ({
  theme = 'light',
  bettingConfig,
  onUpdateBettingConfig,
  lotteries,
  draws,
  currentUser,
}) => {
  const isDark = theme === 'dark';
  const isAdmin = currentUser?.role === 'admin';

  const [selectedLotteryId, setSelectedLotteryId] = useState<string>(() => {
    return lotteries[0]?.id || '';
  });

  // Local state for advance cutoff minutes
  const activeLoteriaCutoff = bettingConfig?.cutoffMinutesAdvance ?? 15;
  const activePollaCutoff = bettingConfig?.pollaCutoffMinutesAdvance ?? bettingConfig?.cutoffMinutesAdvance ?? 15;

  const [loteriaCutoffInput, setLoteriaCutoffInput] = useState<number>(activeLoteriaCutoff);
  const [pollaCutoffInput, setPollaCutoffInput] = useState<number>(activePollaCutoff);
  const [manualOverride, setManualOverride] = useState<boolean>(bettingConfig?.manualBettingClosureOverride ?? false);
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('Configuración de cierre guardada con éxito');

  // Synchronize if prop changes
  useEffect(() => {
    if (bettingConfig?.cutoffMinutesAdvance !== undefined) {
      setLoteriaCutoffInput(bettingConfig.cutoffMinutesAdvance);
    }
    if (bettingConfig?.pollaCutoffMinutesAdvance !== undefined) {
      setPollaCutoffInput(bettingConfig.pollaCutoffMinutesAdvance);
    } else if (bettingConfig?.cutoffMinutesAdvance !== undefined) {
      setPollaCutoffInput(bettingConfig.cutoffMinutesAdvance);
    }
    if (bettingConfig?.manualBettingClosureOverride !== undefined) {
      setManualOverride(bettingConfig.manualBettingClosureOverride);
    }
  }, [bettingConfig?.cutoffMinutesAdvance, bettingConfig?.pollaCutoffMinutesAdvance, bettingConfig?.manualBettingClosureOverride]);

  // Real-time tick for system time
  const [now, setNow] = useState<Date>(new Date());
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const selectedLottery = lotteries.find((l) => l.id === selectedLotteryId) || lotteries[0] || {
    id: 'default',
    name: 'Lotería',
    code: 'LOT',
    logo: '🎰',
    scheduleHours: ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM'],
    payoutMultiplierSingle: 30,
    payoutMultiplierTripleta: 1000,
  };

  const currentTotalSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Save handler for Loteria & Apuestas (hourly cutoff)
  const handleSaveLoteriaConfig = () => {
    if (!onUpdateBettingConfig) return;
    const cleanMinutes = Math.max(1, Math.min(120, Number(loteriaCutoffInput) || 15));
    onUpdateBettingConfig({
      ...bettingConfig,
      minBetAmount: bettingConfig?.minBetAmount ?? 15,
      quickAmounts: bettingConfig?.quickAmounts ?? [15, 20, 30, 40, 50, 100],
      cutoffMinutesAdvance: cleanMinutes,
      pollaCutoffMinutesAdvance: pollaCutoffInput,
      manualBettingClosureOverride: manualOverride,
      loteriaHourlyCutoffEnabled: true,
      bettingTerminalCutoffMode: 'first_am_to_last_pm',
    });
    setToastMessage('Cierre de Loterías guardado con éxito');
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2800);
  };

  // Quick preset for Loteria
  const handleSelectLoteriaPreset = (mins: number) => {
    setLoteriaCutoffInput(mins);
    if (onUpdateBettingConfig) {
      onUpdateBettingConfig({
        ...bettingConfig,
        minBetAmount: bettingConfig?.minBetAmount ?? 600,
        quickAmounts: bettingConfig?.quickAmounts ?? [1000, 2000, 3000, 5000, 10000, 20000],
        cutoffMinutesAdvance: mins,
        pollaCutoffMinutesAdvance: pollaCutoffInput,
        manualBettingClosureOverride: manualOverride,
        loteriaHourlyCutoffEnabled: true,
        bettingTerminalCutoffMode: 'first_am_to_last_pm',
      });
      setToastMessage(`Antelación de Loterías actualizada a ${mins} min`);
      setShowSavedToast(true);
      setTimeout(() => setShowSavedToast(false), 2500);
    }
  };

  // Save handler for BettingTerminal (Polla Millonaria cutoff)
  const handleSavePollaConfig = () => {
    if (!onUpdateBettingConfig) return;
    const cleanMinutes = Math.max(1, Math.min(120, Number(pollaCutoffInput) || 15));
    onUpdateBettingConfig({
      ...bettingConfig,
      minBetAmount: bettingConfig?.minBetAmount ?? 600,
      quickAmounts: bettingConfig?.quickAmounts ?? [1000, 2000, 3000, 5000, 10000, 20000],
      cutoffMinutesAdvance: loteriaCutoffInput,
      pollaCutoffMinutesAdvance: cleanMinutes,
      manualBettingClosureOverride: manualOverride,
      loteriaHourlyCutoffEnabled: true,
      bettingTerminalCutoffMode: 'first_am_to_last_pm',
    });
    setToastMessage('Cierre de BettingTerminal guardado con éxito');
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2800);
  };

  // Quick preset for BettingTerminal
  const handleSelectPollaPreset = (mins: number) => {
    setPollaCutoffInput(mins);
    if (onUpdateBettingConfig) {
      onUpdateBettingConfig({
        ...bettingConfig,
        minBetAmount: bettingConfig?.minBetAmount ?? 600,
        quickAmounts: bettingConfig?.quickAmounts ?? [1000, 2000, 3000, 5000, 10000, 20000],
        cutoffMinutesAdvance: loteriaCutoffInput,
        pollaCutoffMinutesAdvance: mins,
        manualBettingClosureOverride: manualOverride,
        loteriaHourlyCutoffEnabled: true,
        bettingTerminalCutoffMode: 'first_am_to_last_pm',
      });
      setToastMessage(`Antelación de BettingTerminal actualizada a ${mins} min`);
      setShowSavedToast(true);
      setTimeout(() => setShowSavedToast(false), 2500);
    }
  };

  // Toggle manual override
  const handleToggleManualOverride = () => {
    const nextVal = !manualOverride;
    setManualOverride(nextVal);
    if (onUpdateBettingConfig) {
      onUpdateBettingConfig({
        ...bettingConfig,
        minBetAmount: bettingConfig?.minBetAmount ?? 600,
        quickAmounts: bettingConfig?.quickAmounts ?? [1000, 2000, 3000, 5000, 10000, 20000],
        cutoffMinutesAdvance: loteriaCutoffInput,
        pollaCutoffMinutesAdvance: pollaCutoffInput,
        manualBettingClosureOverride: nextVal,
        loteriaHourlyCutoffEnabled: true,
        bettingTerminalCutoffMode: 'first_am_to_last_pm',
      });
      setToastMessage(nextVal ? 'Cierre de emergencia forzado activo' : 'Cierre de emergencia desactivado');
      setShowSavedToast(true);
      setTimeout(() => setShowSavedToast(false), 2500);
    }
  };

  // Calculations for BettingTerminal (Polla Millonaria)
  const firstAMHour = getFirstAMDrawHour(selectedLottery);
  const firstAMMinutes = parseTimeStringToMinutes(firstAMHour);
  const pollaCutoffMinutes = Math.max(0, firstAMMinutes - pollaCutoffInput);
  const pollaCutoffHourStr = formatMinutesTo12Hour(pollaCutoffMinutes);

  const lastDrawHour = getLastDrawHour(selectedLottery);
  const lastDrawMinutes = parseTimeStringToMinutes(lastDrawHour);

  const formatSystemTime = (date: Date) => {
    return date.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  };

  return (
    <div 
      id="betting-closure-manager-section" 
      className={`${
        isDark 
          ? 'bg-slate-900 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-6 space-y-6 transition-colors`}
    >
      {/* Toast confirmation */}
      {showSavedToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs border border-emerald-400/40 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header: Title and Live System Time */}
      <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b ${
        isDark ? 'border-slate-800' : 'border-[#e8ecf4]'
      }`}>
        <div className="flex items-center gap-3.5">
          <div className={`w-12 h-12 rounded-2xl ${
            isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-600'
          } border flex items-center justify-center shrink-0`}>
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                Control y Reglas de Cierre de Apuestas
              </h3>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                manualOverride
                  ? 'bg-red-500/20 text-red-400 border-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
              }`}>
                {manualOverride ? 'Pausa Manual Activa' : `Loterías: ${loteriaCutoffInput}m | Polla Millonaria: ${pollaCutoffInput}m`}
              </span>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
              Gestión centralizada de minutos de antelación al sorteo y automatización de cierres y aperturas operativas.
            </p>
          </div>
        </div>

        {/* Live Venezuelan Clock and Agency Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div className={`px-3 py-2 rounded-xl border flex items-center gap-2 ${
            isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-50 border-[#e8ecf4] text-slate-700'
          }`}>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
            <span className="text-[11px] font-medium">Hora Sistema:</span>
            <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400">
              {formatSystemTime(now)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Agencia:</span>
            <select
              id="closure-lottery-selector"
              value={selectedLotteryId}
              onChange={(e) => setSelectedLotteryId(e.target.value)}
              className={`text-xs font-bold px-3 py-2 rounded-xl border ${
                isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            >
              {lotteries.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.logo} {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* SECCIÓN 1: Configuración de Cierre para Módulo Lotería & Apuestas (Por Hora de Sorteo) */}
      <div className={`p-5 rounded-2xl border ${
        isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
      } space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold text-blue-500 flex items-center gap-1.5 uppercase tracking-wide">
              <Dices className="w-3.5 h-3.5" /> PARÁMETRO DE ANTICIPACIÓN DE CIERRE DE LOTERÍA & APUESTAS
            </span>
            <h4 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} mt-0.5`}>
              Minutos de antelación aplicados antes de cada hora de sorteo
            </h4>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5 max-w-xl`}>
              Determina cuántos minutos antes de la hora oficial del sorteo se bloquea la recepción de nuevas apuestas individuales por hora para evitar jugadas a última hora.
            </p>
          </div>

          {/* Input and Save Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!isAdmin || loteriaCutoffInput <= 1}
                onClick={() => setLoteriaCutoffInput((prev) => Math.max(1, prev - 1))}
                className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center border transition ${
                  isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-white' : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                } disabled:opacity-40`}
                title="Restar 1 minuto"
              >
                -
              </button>

              <div className="relative">
                <input
                  id="admin-loteria-cutoff-input"
                  type="number"
                  min="1"
                  max="120"
                  disabled={!isAdmin}
                  value={loteriaCutoffInput}
                  onChange={(e) => setLoteriaCutoffInput(Math.max(1, Math.min(120, parseInt(e.target.value, 10) || 1)))}
                  className={`w-20 text-center font-mono font-black text-sm px-2 py-2 rounded-xl border ${
                    isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                  } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
                <span className="text-[10px] block text-center font-bold text-blue-500 mt-0.5">minutos</span>
              </div>

              <button
                type="button"
                disabled={!isAdmin || loteriaCutoffInput >= 120}
                onClick={() => setLoteriaCutoffInput((prev) => Math.min(120, prev + 1))}
                className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center border transition ${
                  isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-white' : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                } disabled:opacity-40`}
                title="Sumar 1 minuto"
              >
                +
              </button>
            </div>

            {isAdmin && (
              <button
                id="admin-save-loteria-cutoff-btn"
                type="button"
                onClick={handleSaveLoteriaConfig}
                className="bg-blue-600 hover:bg-blue-500 text-white font-black px-4 py-2.5 rounded-xl text-xs transition shadow-md shadow-blue-500/20 active:scale-95 shrink-0 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aplicar a Loterías</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick presets buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Atajos rápidos:</span>
          {[
            { mins: 5, label: '5 min' },
            { mins: 10, label: '10 min' },
            { mins: 15, label: '15 min (Estándar)' },
            { mins: 20, label: '20 min' },
            { mins: 30, label: '30 min' },
            { mins: 45, label: '45 min' },
          ].map((preset) => (
            <button
              key={`loteria-${preset.mins}`}
              type="button"
              disabled={!isAdmin}
              onClick={() => handleSelectLoteriaPreset(preset.mins)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                loteriaCutoffInput === preset.mins
                  ? isDark
                    ? 'bg-blue-600 text-white border-blue-500 font-black shadow-sm'
                    : 'bg-blue-600 text-white border-blue-600 font-black shadow-sm'
                  : isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              } disabled:opacity-50`}
            >
              {preset.label}
            </button>
          ))}

          {/* Emergency Manual Closure Switch */}
          {isAdmin && (
            <button
              id="admin-emergency-closure-btn"
              type="button"
              onClick={handleToggleManualOverride}
              className={`ml-auto px-3.5 py-1.5 rounded-xl text-xs font-black transition border flex items-center gap-1.5 ${
                manualOverride
                  ? 'bg-red-500 text-white border-red-600 shadow-md shadow-red-500/20 animate-pulse'
                  : isDark
                  ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-red-400 hover:border-red-500/40'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-red-600 hover:border-red-300'
              }`}
            >
              {manualOverride ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-white" />
                  <span>Cierre Manual de Emergencia Activo</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Forzar Cierre de Emergencia</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* SECCIÓN 2 (NUEVA E IDÉNTICA): Configuración de Cierre para Módulo BettingTerminal (Polla Millonaria) */}
      <div 
        id="betting-terminal-closure-section"
        className={`p-5 rounded-2xl border ${
          isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
        } space-y-4`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold text-purple-400 flex items-center gap-1.5 uppercase tracking-wide">
              <Trophy className="w-3.5 h-3.5 text-purple-400" /> PARÁMETRO DE ANTICIPACIÓN DE CIERRE DE POLLA MILLONARIA
            </span>
            <h4 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} mt-0.5`}>
              Tiempo de cierre de la Polla Millonaria para las apuestas de las loterías
            </h4>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5 max-w-xl`}>
              Determina los minutos de anticipación antes del primer sorteo matutino ({firstAMHour}) para cerrar la emisión de pollas de las loterías. La reapertura para el día siguiente es automática a las {lastDrawHour}.
            </p>
          </div>

          {/* Input and Save Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!isAdmin || pollaCutoffInput <= 1}
                onClick={() => setPollaCutoffInput((prev) => Math.max(1, prev - 1))}
                className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center border transition ${
                  isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-white' : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                } disabled:opacity-40`}
                title="Restar 1 minuto"
              >
                -
              </button>

              <div className="relative">
                <input
                  id="admin-betting-terminal-cutoff-input"
                  type="number"
                  min="1"
                  max="120"
                  disabled={!isAdmin}
                  value={pollaCutoffInput}
                  onChange={(e) => setPollaCutoffInput(Math.max(1, Math.min(120, parseInt(e.target.value, 10) || 1)))}
                  className={`w-20 text-center font-mono font-black text-sm px-2 py-2 rounded-xl border ${
                    isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                  } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                />
                <span className="text-[10px] block text-center font-bold text-purple-400 mt-0.5">minutos</span>
              </div>

              <button
                type="button"
                disabled={!isAdmin || pollaCutoffInput >= 120}
                onClick={() => setPollaCutoffInput((prev) => Math.min(120, prev + 1))}
                className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center border transition ${
                  isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-white' : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                } disabled:opacity-40`}
                title="Sumar 1 minuto"
              >
                +
              </button>
            </div>

            {isAdmin && (
              <button
                id="admin-save-betting-terminal-cutoff-btn"
                type="button"
                onClick={handleSavePollaConfig}
                className="bg-purple-600 hover:bg-purple-500 text-white font-black px-4 py-2.5 rounded-xl text-xs transition shadow-md shadow-purple-500/20 active:scale-95 shrink-0 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aplicar a Polla Millonaria</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick presets buttons & live agency indicator */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Atajos rápidos:</span>
          {[
            { mins: 5, label: '5 min' },
            { mins: 10, label: '10 min' },
            { mins: 15, label: '15 min (Estándar)' },
            { mins: 20, label: '20 min' },
            { mins: 30, label: '30 min' },
            { mins: 45, label: '45 min' },
            { mins: 60, label: '60 min (1h)' },
          ].map((preset) => (
            <button
              key={`betting-terminal-${preset.mins}`}
              type="button"
              disabled={!isAdmin}
              onClick={() => handleSelectPollaPreset(preset.mins)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                pollaCutoffInput === preset.mins
                  ? isDark
                    ? 'bg-purple-600 text-white border-purple-500 font-black shadow-sm'
                    : 'bg-purple-600 text-white border-purple-600 font-black shadow-sm'
                  : isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              } disabled:opacity-50`}
            >
              {preset.label}
            </button>
          ))}

          <div className={`ml-auto px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
          }`}>
            <span className="text-[10px] text-slate-400 font-medium">{selectedLottery.logo} {selectedLottery.name}:</span>
            <span className="text-amber-400 font-black">Cierre: {pollaCutoffHourStr}</span>
            <span className="text-slate-500 text-[10px]">(-{pollaCutoffInput}m de {firstAMHour})</span>
          </div>
        </div>
      </div>
    </div>
  );
};
