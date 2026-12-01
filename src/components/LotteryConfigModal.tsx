import React, { useState } from 'react';
import { Lottery } from '../types';
import { 
  Building2, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Clock, 
  Settings, 
  AlertCircle,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

interface LotteryConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  lotteries?: Lottery[];
  onUpdateLotteries?: (lotteries: Lottery[]) => void;
  lotteriesLoteria?: Lottery[];
  onUpdateLotteriesLoteria?: (lotteries: Lottery[]) => void;
  lotteriesPolla?: Lottery[];
  onUpdateLotteriesPolla?: (lotteries: Lottery[]) => void;
  initialModuleTab?: 'loteria' | 'polla';
  theme?: 'dark' | 'light';
}

const EMOJI_OPTIONS = ['🎰', '🦜', '🦁', '🐯', '🚜', '🌴', '👑', '🎯', '🐆', '💎', '🎲', '🦄', '🍀', '🦅', '🐬', '🏆', '🔥', '⭐', '🐓', '🐴', '🦊', '🐘'];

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

const STANDARD_HOURS = [
  '07:00 AM',
  '07:30 AM',
  '08:00 AM',
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '01:00 PM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM',
  '06:30 PM',
  '07:00 PM',
  '07:30 PM',
  '08:00 PM',
  '08:30 PM',
  '09:00 PM',
  '09:30 PM',
  '10:00 PM',
];

const PRESETS: Omit<Lottery, 'id'>[] = [
  {
    name: 'Guácharo Activo',
    code: 'GA',
    logo: '🦜',
    scheduleHours: ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM'],
    payoutMultiplierSingle: 30,
    payoutMultiplierTripleta: 1000,
  },
  {
    name: 'Gran Ruleta',
    code: 'GR',
    logo: '🎯',
    scheduleHours: ['09:00 AM', '11:00 AM', '01:00 PM', '04:00 PM', '06:00 PM', '07:00 PM'],
    payoutMultiplierSingle: 30,
    payoutMultiplierTripleta: 1100,
  },
  {
    name: 'Lotto Jungla',
    code: 'LJ',
    logo: '🦁',
    scheduleHours: ['10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM'],
    payoutMultiplierSingle: 30,
    payoutMultiplierTripleta: 1200,
  },
  {
    name: 'Fauna Activa',
    code: 'FA',
    logo: '🐆',
    scheduleHours: ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '04:00 PM', '05:00 PM', '07:00 PM'],
    payoutMultiplierSingle: 30,
    payoutMultiplierTripleta: 1000,
  },
  {
    name: 'Chance Animalitos',
    code: 'CA',
    logo: '🍀',
    scheduleHours: ['08:00 AM', '10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM'],
    payoutMultiplierSingle: 30,
    payoutMultiplierTripleta: 1000,
  },
];

export const LotteryConfigModal: React.FC<LotteryConfigModalProps> = ({
  isOpen,
  onClose,
  lotteries = [],
  onUpdateLotteries,
  lotteriesLoteria,
  onUpdateLotteriesLoteria,
  lotteriesPolla,
  onUpdateLotteriesPolla,
  initialModuleTab = 'loteria',
  theme = 'dark',
}) => {
  const isDark = theme !== 'light';
  const [activeModuleTab, setActiveModuleTab] = useState<'loteria' | 'polla'>(initialModuleTab);
  const [viewMode, setViewMode] = useState<'list' | 'edit' | 'create'>('list');
  const [editingLotteryId, setEditingLotteryId] = useState<string | null>(null);

  // Active lotteries list and update handler based on module tab
  const activeLotteriesList = activeModuleTab === 'loteria'
    ? (lotteriesLoteria || lotteries)
    : (lotteriesPolla || lotteries);

  const handleCurrentUpdateLotteries = (updated: Lottery[]) => {
    if (activeModuleTab === 'loteria') {
      if (onUpdateLotteriesLoteria) onUpdateLotteriesLoteria(updated);
      else if (onUpdateLotteries) onUpdateLotteries(updated);
    } else {
      if (onUpdateLotteriesPolla) onUpdateLotteriesPolla(updated);
      else if (onUpdateLotteries) onUpdateLotteries(updated);
    }
  };

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [logo, setLogo] = useState('🎰');
  const [singleMultiplier, setSingleMultiplier] = useState(30);
  const [tripletaMultiplier, setTripletaMultiplier] = useState(1000);
  const [selectedHours, setSelectedHours] = useState<string[]>([]);
  const [customHour, setCustomHour] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const startCreate = () => {
    setName('');
    setCode('');
    setLogo('🎰');
    setSingleMultiplier(30);
    setTripletaMultiplier(1000);
    setSelectedHours(['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM']);
    setError('');
    setEditingLotteryId(null);
    setViewMode('create');
  };

  const startEdit = (lottery: Lottery) => {
    setName(lottery.name);
    setCode(lottery.code);
    setLogo(lottery.logo);
    setSingleMultiplier(lottery.payoutMultiplierSingle);
    setTripletaMultiplier(lottery.payoutMultiplierTripleta);
    setSelectedHours([...lottery.scheduleHours]);
    setError('');
    setEditingLotteryId(lottery.id);
    setViewMode('edit');
  };

  const handleApplyPreset = (preset: Omit<Lottery, 'id'>) => {
    setName(preset.name);
    setCode(preset.code);
    setLogo(preset.logo);
    setSingleMultiplier(preset.payoutMultiplierSingle);
    setTripletaMultiplier(preset.payoutMultiplierTripleta);
    setSelectedHours([...preset.scheduleHours]);
    setError('');
  };

  const toggleHour = (hour: string) => {
    if (selectedHours.includes(hour)) {
      if (selectedHours.length === 1) {
        setError('Debe incluir al menos un horario de sorteo');
        return;
      }
      setSelectedHours(selectedHours.filter((h) => h !== hour));
    } else {
      setSelectedHours(
        [...selectedHours, hour].sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b))
      );
      setError('');
    }
  };

  const handleAddCustomHour = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customHour.trim()) return;
    const formatted = customHour.trim().toUpperCase();
    if (!selectedHours.includes(formatted)) {
      setSelectedHours(
        [...selectedHours, formatted].sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b))
      );
      setCustomHour('');
    }
  };

  const handleDeleteLottery = (lotteryId: string) => {
    if (activeLotteriesList.length <= 1) {
      setError('No puedes eliminar la única lotería disponible.');
      return;
    }
    const updated = activeLotteriesList.filter((l) => l.id !== lotteryId);
    handleCurrentUpdateLotteries(updated);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Por favor ingresa el nombre de la lotería.');
      return;
    }

    if (selectedHours.length === 0) {
      setError('Debes configurar al menos un horario de sorteo.');
      return;
    }

    const trimmedCode = code.trim().toUpperCase() || name.substring(0, 2).toUpperCase();

    if (viewMode === 'create') {
      const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      if (activeLotteriesList.some((l) => l.id === id || l.name.toLowerCase() === name.trim().toLowerCase())) {
        setError('Ya existe una lotería registrada con este nombre.');
        return;
      }

      const newLottery: Lottery = {
        id,
        name: name.trim(),
        code: trimmedCode,
        logo,
        scheduleHours: selectedHours,
        payoutMultiplierSingle: Number(singleMultiplier) || 30,
        payoutMultiplierTripleta: Number(tripletaMultiplier) || 1000,
      };

      handleCurrentUpdateLotteries([...activeLotteriesList, newLottery]);
    } else if (viewMode === 'edit' && editingLotteryId) {
      const updated = activeLotteriesList.map((l) => {
        if (l.id === editingLotteryId) {
          return {
            ...l,
            name: name.trim(),
            code: trimmedCode,
            logo,
            scheduleHours: selectedHours,
            payoutMultiplierSingle: Number(singleMultiplier) || 30,
            payoutMultiplierTripleta: Number(tripletaMultiplier) || 1000,
          };
        }
        return l;
      });

      handleCurrentUpdateLotteries(updated);
    }

    setViewMode('list');
    setEditingLotteryId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`${
        isDark 
          ? 'bg-slate-900 border-slate-800 shadow-2xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl w-full max-w-2xl p-6 relative my-8 max-h-[90vh] overflow-y-auto flex flex-col transition-colors`}>
        
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                {viewMode === 'list' && 'Configuración de Agencias & Loterías'}
                {viewMode === 'create' && 'Registrar Nueva Lotería'}
                {viewMode === 'edit' && `Editar Lotería: ${name}`}
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                {viewMode === 'list' && 'Administra horarios, multiplicadores y agencias activas en el sistema'}
                {viewMode === 'create' && 'Completa los datos para habilitar una nueva agencia de animalitos'}
                {viewMode === 'edit' && 'Modifica los parámetros oficiales de esta agencia de animalitos'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-full ${
              isDark 
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' 
                : 'bg-white border border-[#e8ecf4] hover:bg-slate-100 text-slate-500 hover:text-slate-800 shadow-sm'
            } flex items-center justify-center transition`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode: List of lotteries */}
        {viewMode === 'list' && (
          <div className="mt-4 space-y-4">
            
            {/* Module Selector Bar */}
            <div className={`flex items-center gap-1.5 p-1.5 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'} border rounded-2xl`}>
              <button
                type="button"
                onClick={() => setActiveModuleTab('loteria')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                  activeModuleTab === 'loteria'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🎟️ Módulo Lotería ({(lotteriesLoteria || lotteries || []).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModuleTab('polla')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                  activeModuleTab === 'polla'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🏆 Polla Millonaria ({(lotteriesPolla || lotteries || []).length})</span>
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase tracking-wider`}>
                {activeModuleTab === 'loteria' ? 'Loterías de Lotería & Apuestas' : 'Loterías de Polla Millonaria'} ({activeLotteriesList.length})
              </span>
              <button
                type="button"
                onClick={startCreate}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                <Plus className="w-3.5 h-3.5" />
                + Agregar Nueva Lotería
              </button>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-xl p-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {activeLotteriesList.map((lottery) => (
                <div
                  key={lottery.id}
                  className={`${
                    isDark 
                      ? 'bg-slate-950/80 border-slate-800 hover:border-slate-700' 
                      : 'bg-white/90 border-[#e8ecf4] hover:border-emerald-300 shadow-sm'
                  } border rounded-2xl p-4 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{lottery.logo}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-sm sm:text-base`}>
                          {lottery.name}
                        </span>
                        <span className={`${
                          isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600 border border-slate-200'
                        } text-[10px] font-bold px-2 py-0.5 rounded-md`}>
                          {lottery.code}
                        </span>
                      </div>
                      <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} flex flex-wrap items-center gap-2 mt-1`}>
                        <span className="text-emerald-500 font-semibold">Paga {lottery.payoutMultiplierSingle}x</span>
                        <span>•</span>
                        <span className="text-amber-500 font-semibold">Tripleta {lottery.payoutMultiplierTripleta}x</span>
                        <span>•</span>
                        <span className={`${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{lottery.scheduleHours.length} sorteos/día</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => startEdit(lottery)}
                      className={`${
                        isDark 
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                      } text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5`}
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-500" />
                      <span>Configurar</span>
                    </button>
                    {activeLotteriesList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLottery(lottery.id)}
                        className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-bold p-2 rounded-xl transition"
                        title="Eliminar Lotería"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className={`pt-4 border-t ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} flex justify-end`}>
              <button
                type="button"
                onClick={onClose}
                className={`${
                  isDark 
                    ? 'bg-slate-800 hover:bg-slate-700 text-white' 
                    : 'bg-white hover:bg-slate-100 text-slate-800 border border-[#e8ecf4] shadow-sm'
                } font-bold px-5 py-2.5 rounded-xl text-xs transition`}
              >
                Cerrar Ventana
              </button>
            </div>

          </div>
        )}

        {/* Mode: Create / Edit Form */}
        {(viewMode === 'create' || viewMode === 'edit') && (
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            
            {/* Back button & quick preset helper */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="text-slate-400 hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver a la lista de agencias
              </button>
            </div>

            {viewMode === 'create' && (
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Plantillas Rápidas
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="bg-slate-950 border border-slate-800 hover:border-emerald-500/50 hover:bg-emerald-950/20 text-xs font-semibold px-2.5 py-1.5 rounded-xl transition text-slate-300 flex items-center gap-1.5"
                    >
                      <span>{preset.logo}</span>
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-xl p-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Name & Code */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase mb-1`}>
                  Nombre de la Agencia / Lotería *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Guácharo Activo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full ${
                    isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-[#182238]'
                  } border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 font-bold`}
                />
              </div>
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase mb-1`}>
                  Código (2-4 letras)
                </label>
                <input
                  type="text"
                  placeholder="Ej. GA"
                  maxLength={4}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className={`w-full ${
                    isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-[#182238]'
                  } border rounded-xl px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:border-amber-500 font-bold`}
                />
              </div>
            </div>

            {/* Emoji / Logo selector */}
            <div>
              <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase mb-1.5`}>
                Ícono / Logo Representativo
              </label>
              <div className={`flex flex-wrap gap-2 p-2 ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-white/80 border-slate-200'
              } rounded-2xl border max-h-28 overflow-y-auto`}>
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setLogo(emoji)}
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition ${
                      logo === emoji
                        ? 'bg-amber-500/20 border-2 border-amber-500 text-white scale-110'
                        : isDark
                        ? 'bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300'
                        : 'bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Multipliers - Solo para Módulo Oficial Lotería */}
            {activeModuleTab === 'loteria' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase mb-1`}>
                    Pago Jugada Simple
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={singleMultiplier}
                      onChange={(e) => setSingleMultiplier(Number(e.target.value))}
                      className={`w-full ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-[#182238]'
                      } border rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:border-amber-500`}
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-500 text-xs font-bold">x</span>
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase mb-1`}>
                    Pago Tripleta
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="10"
                      max="5000"
                      value={tripletaMultiplier}
                      onChange={(e) => setTripletaMultiplier(Number(e.target.value))}
                      className={`w-full ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-[#182238]'
                      } border rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:border-amber-500`}
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-500 text-xs font-bold">x</span>
                  </div>
                </div>
              </div>
            )}

            {/* Schedule Hours Selector */}
            <div id="lottery-schedule-hours-container">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2">
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase`}>
                  Horarios de Sorteos ({selectedHours.length} activos)
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedHours(STANDARD_HOURS)}
                    className="text-[11px] text-amber-500 hover:text-amber-600 font-bold hover:underline transition"
                  >
                    Todos ({STANDARD_HOURS.length})
                  </button>
                  <span className={`${isDark ? 'text-slate-700' : 'text-slate-300'} text-xs`}>•</span>
                  <button
                    type="button"
                    onClick={() => setSelectedHours(STANDARD_HOURS.filter((h) => h.includes(':00')))}
                    className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'} hover:text-amber-500 font-semibold transition`}
                  >
                    Solo :00
                  </button>
                  <span className={`${isDark ? 'text-slate-700' : 'text-slate-300'} text-xs`}>•</span>
                  <button
                    type="button"
                    onClick={() => setSelectedHours(STANDARD_HOURS.filter((h) => h.includes(':30')))}
                    className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'} hover:text-amber-500 font-semibold transition`}
                  >
                    Solo :30
                  </button>
                  <span className={`${isDark ? 'text-slate-700' : 'text-slate-300'} text-xs`}>•</span>
                  <button
                    type="button"
                    onClick={() => setSelectedHours(['09:00 AM', '12:00 PM', '04:00 PM', '07:00 PM'])}
                    className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'} hover:text-amber-500 font-semibold transition`}
                  >
                    Reducido
                  </button>
                </div>
              </div>

              <div 
                id="lottery-schedule-hours-grid"
                className={`grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto p-2.5 ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-white/80 border-slate-200'
                } rounded-2xl border`}
              >
                {STANDARD_HOURS.map((hour) => {
                  const isSelected = selectedHours.includes(hour);
                  const isHalfHour = hour.includes(':30');
                  return (
                    <button
                      key={hour}
                      id={`lottery-hour-btn-${hour.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                      type="button"
                      onClick={() => toggleHour(hour)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between border ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-500 shadow-sm shadow-amber-500/10'
                          : isDark
                          ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{hour}</span>
                        {isHalfHour && (
                          <span className={`text-[9px] px-1 py-0.5 rounded font-mono font-bold ${
                            isSelected 
                              ? 'bg-amber-400/20 text-amber-500' 
                              : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                          }`}>
                            :30
                          </span>
                        )}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className={`flex gap-3 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`w-1/3 ${
                  isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-white hover:bg-slate-100 text-slate-700 border border-[#e8ecf4]'
                } font-bold py-3 rounded-2xl text-xs transition`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="w-2/3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3 rounded-2xl text-sm transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                {viewMode === 'create' ? 'Guardar y Activar Agencia' : 'Guardar Cambios'}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
