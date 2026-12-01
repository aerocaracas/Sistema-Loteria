import React, { useState } from 'react';
import { Draw, User, Animalito, Ticket, Lottery, BettingConfig, BancaConfig } from '../types';
import { OFFICIAL_ANIMALITOS, OFFICIAL_LOTTERIES } from '../data/animalitos';
import { INITIAL_BETTING_CONFIG } from '../data/initialState';
import { LotteryConfigModal } from './LotteryConfigModal';
import { MinBetConfigModal } from './MinBetConfigModal';
import { DailyDrawWinnersModal } from './DailyDrawWinnersModal';
import { BancaSection } from './BancaSection';
import { BettingClosureManager } from './BettingClosureManager';
import { VENEZUELAN_BANKS } from './BettingTerminal';
import { 
  Settings2, 
  Dices, 
  UserCheck, 
  Wallet, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ShieldCheck,
  TrendingUp,
  Play,
  Building2,
  DollarSign,
  Sliders,
  Sparkles,
  ArrowUpDown,
  X,
  Check,
  RotateCcw,
  Landmark,
  CreditCard,
  Building,
  Trophy
} from 'lucide-react';

interface AdminPanelProps {
  theme?: 'light' | 'dark' | 'system';
  initialSubTab?: string;
  draws: Draw[];
  currentUser: User;
  onUserUpdate: (user: User) => void;
  players?: User[];
  onAddPlayer?: (player: User) => void;
  onUpdatePlayer?: (player: User) => void;
  onOpenWheelModal: (draw: Draw) => void;
  onAddDraw: (draw: Draw) => void;
  tickets: Ticket[];
  lotteries?: Lottery[];
  onAddLottery?: (lottery: Lottery) => void;
  onUpdateLotteries?: (lotteries: Lottery[]) => void;
  lotteriesLoteria?: Lottery[];
  onUpdateLotteriesLoteria?: (lotteries: Lottery[]) => void;
  lotteriesPolla?: Lottery[];
  onUpdateLotteriesPolla?: (lotteries: Lottery[]) => void;
  bettingConfig?: BettingConfig;
  onUpdateBettingConfig?: (config: BettingConfig) => void;
  bancaConfig?: BancaConfig;
  onUpdateBancaConfig?: (config: BancaConfig) => void;
  onUpdateDraws?: (draws: Draw[]) => void;
  onUpdateTickets?: (tickets: Ticket[]) => void;
  onUpdatePlayers?: (players: User[]) => void;
  onAddHistoryLog?: (log: any) => void;
  onNavigateToTab?: (tab: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  theme = 'dark',
  initialSubTab,
  draws,
  currentUser,
  onUserUpdate,
  players,
  onAddPlayer,
  onUpdatePlayer,
  onOpenWheelModal,
  onAddDraw,
  tickets,
  lotteries,
  onAddLottery,
  onUpdateLotteries,
  lotteriesLoteria,
  onUpdateLotteriesLoteria,
  lotteriesPolla,
  onUpdateLotteriesPolla,
  bettingConfig = INITIAL_BETTING_CONFIG,
  onUpdateBettingConfig,
  bancaConfig = {
    houseRetentionPercent: 15,
    dailyPotPercent: 5,
    requiredHitsForPot: 8,
    currentDailyPotBalance: 1850.00,
    potInitialSeed: 500.00,
    dailyPotWinners: [],
  },
  onUpdateBancaConfig = () => {},
  onUpdateDraws = () => {},
  onUpdateTickets = () => {},
  onUpdatePlayers,
  onAddHistoryLog,
  onNavigateToTab,
}) => {
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const availableLotteries = lotteries && lotteries.length > 0 ? lotteries : OFFICIAL_LOTTERIES;
  const availablePlayers = players && players.length > 0 ? players : [currentUser];
  
  const getSubTabFromProp = (prop?: string) => {
    if (!prop) return 'sorteos';
    const clean = prop.replace('admin-', '');
    if (['sorteos', 'cierre', 'banca', 'montos', 'usuarios', 'limites', 'agencias', 'lotteries'].includes(clean)) {
      if (clean === 'lotteries') return 'agencias';
      return clean as 'sorteos' | 'cierre' | 'banca' | 'montos' | 'usuarios' | 'limites' | 'agencias';
    }
    return 'sorteos';
  };

  const [selectedTab, setSelectedTab] = useState<'sorteos' | 'cierre' | 'banca' | 'montos' | 'usuarios' | 'limites' | 'agencias'>(() => getSubTabFromProp(initialSubTab));

  React.useEffect(() => {
    if (initialSubTab) {
      setSelectedTab(getSubTabFromProp(initialSubTab));
    }
  }, [initialSubTab]);

  const [isLotteryConfigOpen, setIsLotteryConfigOpen] = useState(false);
  const [lotteryConfigModalTab, setLotteryConfigModalTab] = useState<'loteria' | 'polla'>('loteria');
  const [activeLotterySettingsTab, setActiveLotterySettingsTab] = useState<'loteria' | 'polla'>('loteria');
  const [isMinBetModalOpen, setIsMinBetModalOpen] = useState(false);
  const [isWinnersModalOpen, setIsWinnersModalOpen] = useState(false);

  // Local state for montos tab
  const [adminMinBet, setAdminMinBet] = useState<number>(bettingConfig.minBetAmount);
  const [adminQuickAmounts, setAdminQuickAmounts] = useState<number[]>([...bettingConfig.quickAmounts]);
  const [adminNewQuickInput, setAdminNewQuickInput] = useState<string>('');
  const [adminSavedToast, setAdminSavedToast] = useState(false);

  // Balance top up modal / input state per player
  const [topUpAmounts, setTopUpAmounts] = useState<{ [id: string]: number }>({});
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerCedula, setNewPlayerCedula] = useState('');
  const [newPlayerPhone, setNewPlayerPhone] = useState('');
  const [newPlayerBankName, setNewPlayerBankName] = useState('Banesco');
  const [newPlayerBankCode, setNewPlayerBankCode] = useState('0134');
  const [showAddPlayerForm, setShowAddPlayerForm] = useState(false);

  // House limits state
  const [maxBetPerAnimal, setMaxBetPerAnimal] = useState<number>(bettingConfig.maxBetPerAnimal ?? 10000);
  const [maxBetPerTicket, setMaxBetPerTicket] = useState<number>(bettingConfig.maxBetPerTicket ?? 5000);

  // Per-Animalito Individual Daily Risk Limits state
  const [animalitoLimits, setAnimalitoLimits] = useState<{ [animalId: string]: number }>(() => {
    const initialMap: { [id: string]: number } = {};
    const defaultLimit = bettingConfig.maxBetPerAnimal ?? 10000;
    OFFICIAL_ANIMALITOS.forEach((a) => {
      initialMap[a.id] = bettingConfig.animalitoLimits?.[a.id] ?? defaultLimit;
    });
    return initialMap;
  });
  const [animalFilterSearch, setAnimalFilterSearch] = useState('');
  const [bulkAnimalLimitInput, setBulkAnimalLimitInput] = useState<number>(bettingConfig.maxBetPerAnimal ?? 10000);
  const [limitsSavedToast, setLimitsSavedToast] = useState(false);

  React.useEffect(() => {
    if (bettingConfig.maxBetPerAnimal !== undefined) {
      setMaxBetPerAnimal(bettingConfig.maxBetPerAnimal);
      setBulkAnimalLimitInput(bettingConfig.maxBetPerAnimal);
    }
    if (bettingConfig.maxBetPerTicket !== undefined) {
      setMaxBetPerTicket(bettingConfig.maxBetPerTicket);
    }
    if (bettingConfig.animalitoLimits) {
      setAnimalitoLimits((prev) => ({
        ...prev,
        ...bettingConfig.animalitoLimits,
      }));
    }
  }, [bettingConfig.maxBetPerAnimal, bettingConfig.maxBetPerTicket, bettingConfig.animalitoLimits]);

  const handleApplyBulkLimit = () => {
    const newMap: { [id: string]: number } = {};
    OFFICIAL_ANIMALITOS.forEach((a) => {
      newMap[a.id] = bulkAnimalLimitInput;
    });
    setAnimalitoLimits(newMap);
    setMaxBetPerAnimal(bulkAnimalLimitInput);
  };

  const handleSaveRiskLimitsConfig = () => {
    const sanitizedAnimalLimits: { [animalId: string]: number } = {};
    OFFICIAL_ANIMALITOS.forEach((a) => {
      const val = Number(animalitoLimits[a.id]);
      sanitizedAnimalLimits[a.id] = !isNaN(val) && val >= 0 ? val : maxBetPerAnimal;
    });

    const cleanMaxPerAnimal = Math.max(0, Number(maxBetPerAnimal) || 0);
    const cleanMaxPerTicket = Math.max(0, Number(maxBetPerTicket) || 0);

    if (onUpdateBettingConfig) {
      onUpdateBettingConfig({
        ...bettingConfig,
        maxBetPerAnimal: cleanMaxPerAnimal,
        maxBetPerTicket: cleanMaxPerTicket,
        animalitoLimits: sanitizedAnimalLimits,
      });
    }

    if (onAddHistoryLog) {
      onAddHistoryLog({
        category: 'ajuste',
        title: 'Límites de Riesgo Actualizados',
        description: `Se guardó la nueva configuración de límites: Límite general por animalito Bs. ${cleanMaxPerAnimal}, límite máximo por boleto Bs. ${cleanMaxPerTicket}.`,
        user: currentUser.name,
        type: 'success',
      });
    }

    setLimitsSavedToast(true);
    setTimeout(() => setLimitsSavedToast(false), 3000);
  };

  const handleGrantBalance = (targetUser: User) => {
    const amt = topUpAmounts[targetUser.id] || 500;
    const updated = {
      ...targetUser,
      balance: targetUser.balance + amt,
    };
    if (onUpdatePlayer) {
      onUpdatePlayer(updated);
    } else if (targetUser.id === currentUser.id) {
      onUserUpdate(updated);
    }
  };

  const handleRegisterNewPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    const newP: User = {
      id: `usr_${Math.floor(1000 + Math.random() * 9000)}`,
      name: newPlayerName.trim(),
      phone: newPlayerPhone.trim() || '+58 412-000-0000',
      cedula: newPlayerCedula.trim() || 'V-00.000.000',
      bankName: newPlayerBankName.trim() || 'Banesco',
      bankCode: newPlayerBankCode.trim() || '0134',
      balance: 1000.00,
      role: 'user',
      totalBets: 0,
      totalWins: 0,
    };
    if (onAddPlayer) {
      onAddPlayer(newP);
    }
    setNewPlayerName('');
    setNewPlayerCedula('');
    setNewPlayerPhone('');
    setNewPlayerBankName('Banesco');
    setNewPlayerBankCode('0134');
    setShowAddPlayerForm(false);
  };

  const handleSaveMontosConfig = () => {
    if (onUpdateBettingConfig) {
      onUpdateBettingConfig({
        ...bettingConfig,
        minBetAmount: adminMinBet > 0 ? adminMinBet : 600,
        quickAmounts: [...adminQuickAmounts].sort((a, b) => a - b),
      });
    }
    setAdminSavedToast(true);
    setTimeout(() => setAdminSavedToast(false), 2500);
  };

  const handleAddAdminQuickAmount = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const val = Number(adminNewQuickInput);
    if (!val || isNaN(val) || val <= 0) return;
    if (adminQuickAmounts.includes(val)) return;
    setAdminQuickAmounts([...adminQuickAmounts, val].sort((a, b) => a - b));
    setAdminNewQuickInput('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Admin Header */}
      <div className={`${
        isDark 
          ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors`}>
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`${
              isDark 
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            } text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 border`}>
              <Settings2 className="w-3.5 h-3.5 text-emerald-500" />
              Módulo Oficial Administración & Banca
            </span>
          </div>
          <h2 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
            Panel de Administración y Control de Banca
          </h2>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
            Gestión centralizada de sorteos, configuración de montos mínimos, configuración de agencias, hora de cierre y límites de riesgo.
          </p>
        </div>
      </div>

      {/* Admin & Banca Sub-Menu Navigation Bar */}
      <div className={`flex items-center gap-1.5 p-2 rounded-2xl border ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} overflow-x-auto scrollbar-thin`}>
        {[
          { id: 'sorteos', label: 'Gestión de Sorteos', icon: Dices },
          { id: 'cierre', label: 'Cierre de Apuestas', icon: Clock },
          { id: 'agencias', label: 'Agencias & Loterías', icon: Building2 },
          { id: 'banca', label: 'Banca & Pote', icon: Wallet },
          { id: 'montos', label: 'Config. Montos', icon: Settings2 },
          { id: 'usuarios', label: 'Billeteras & Pagos', icon: Wallet },
          { id: 'limites', label: 'Límites de Riesgo', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = selectedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id as any)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : isDark
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Agencias & Loterías por Módulo */}
      {selectedTab === 'agencias' && (
        <div className="space-y-6 animate-fade-in">
          {/* Header Banner */}
          <div className={`${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          } border rounded-3xl p-6 space-y-4`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
                    Configuración Independiente
                  </span>
                </div>
                <h2 className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                  <Building2 className="w-5 h-5 text-emerald-500" />
                  Gestión de Agencias & Loterías por Módulo
                </h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-1`}>
                  Administra las operadoras de loterías, logos, horarios y multiplicadores de forma personalizada para cada módulo operativo.
                </p>
              </div>

              {/* Module Switcher Pills */}
              <div className={`p-1.5 rounded-2xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'} flex items-center gap-1.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => setActiveLotterySettingsTab('loteria')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
                    activeLotterySettingsTab === 'loteria'
                      ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                      : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🎟️ Módulo Oficial Lotería</span>
                  <span className="text-[10px] bg-slate-950/20 px-1.5 py-0.2 rounded-full">
                    {(lotteriesLoteria || availableLotteries).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLotterySettingsTab('polla')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
                    activeLotterySettingsTab === 'polla'
                      ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                      : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🏆 Polla Millonaria</span>
                  <span className="text-[10px] bg-slate-950/20 px-1.5 py-0.2 rounded-full">
                    {(lotteriesPolla || availableLotteries).length}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Module Lotteries Grid */}
          {(() => {
            const isPollaTab = activeLotterySettingsTab === 'polla';
            const currentModuleLotteries = isPollaTab ? (lotteriesPolla || availableLotteries) : (lotteriesLoteria || availableLotteries);

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {isPollaTab ? 'Loterías de Polla Millonaria' : 'Loterías de Lotería & Apuestas'}
                    </span>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                      isPollaTab ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}>
                      {currentModuleLotteries.length} agencias configuradas
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLotteryConfigModalTab(activeLotterySettingsTab);
                      setIsLotteryConfigOpen(true);
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 shadow-md cursor-pointer ${
                      isPollaTab
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Configurar Agencias de {isPollaTab ? 'Polla' : 'Lotería'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {currentModuleLotteries.map((lot) => (
                    <div
                      key={lot.id}
                      className={`${
                        isDark 
                          ? 'bg-slate-900 border-slate-800 hover:border-slate-700' 
                          : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'
                      } border rounded-2xl p-5 space-y-3 transition relative overflow-hidden`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-2xl ${
                            isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                          } border flex items-center justify-center text-2xl`}>
                            {lot.logo}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className={`font-black ${isDark ? 'text-white' : 'text-slate-900'} text-sm`}>
                                {lot.name}
                              </h3>
                              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {lot.code}
                              </span>
                            </div>
                            <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-medium`}>
                              {lot.scheduleHours.length} sorteos programados al día
                            </p>
                          </div>
                        </div>
                      </div>

                      {!isPollaTab && (
                        <div className={`p-3 rounded-xl ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'} border text-xs space-y-1.5 font-mono`}>
                          <div className="flex justify-between items-center">
                            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Multiplicador Directa:</span>
                            <span className="text-emerald-500 font-bold">{lot.payoutMultiplierSingle}x</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Multiplicador Tripleta:</span>
                            <span className="text-amber-500 font-bold">{lot.payoutMultiplierTripleta || 1000}x</span>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Horarios:</span>
                        {lot.scheduleHours.slice(0, 4).map((h, hIdx) => (
                          <span
                            key={hIdx}
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                              isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {h}
                          </span>
                        ))}
                        {lot.scheduleHours.length > 4 && (
                          <span className="text-[10px] text-amber-500 font-bold">
                            +{lot.scheduleHours.length - 4} más
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Tab: Cierre de Apuestas (Control de minutos de antelación y módulos operativos) */}
      {selectedTab === 'cierre' && (
        <div className="space-y-6">
          <BettingClosureManager
            theme={theme}
            bettingConfig={bettingConfig}
            onUpdateBettingConfig={onUpdateBettingConfig}
            lotteries={availableLotteries}
            draws={draws}
            currentUser={currentUser}
          />
        </div>
      )}

      {/* Tab: Banca (Retención de la Casa y Pote Acumulativo Diario) */}
      {selectedTab === 'banca' && (
        <BancaSection
          theme={theme}
          bancaConfig={bancaConfig}
          onUpdateBancaConfig={onUpdateBancaConfig}
          draws={draws}
          tickets={tickets}
          currentUser={currentUser}
          onUserUpdate={onUserUpdate}
          lotteries={availableLotteries}
          players={players}
          onAddHistoryLog={onAddHistoryLog}
        />
      )}

      {/* Tab 1: Sorteos Control */}
      {selectedTab === 'sorteos' && (
        <div className="space-y-6">
          


          {/* Existing Scheduled Draws Table */}
          <div className={`${
            isDark 
              ? 'bg-slate-900 border-slate-800 shadow-xl' 
              : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-3xl p-6 space-y-4 transition-colors`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                <Dices className="w-5 h-5 text-emerald-500" />
                Sorteos Programados ({draws.length})
              </h3>
              <button
                type="button"
                onClick={() => setIsWinnersModalOpen(true)}
                className="text-xs font-black text-amber-500 hover:text-amber-600 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-xl transition flex items-center gap-1.5"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Cargar Resultados</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className={`w-full text-left text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                <thead className={`${
                  isDark 
                    ? 'bg-slate-950 text-slate-400 border-slate-800' 
                    : 'bg-slate-50 text-[#64748b] border-[#e8ecf4]'
                } uppercase font-bold text-[10px] border-b`}>
                  <tr>
                    <th className="p-3">Lotería</th>
                    <th className="p-3">Hora</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Ganador</th>
                    <th className="p-3">Recaudación</th>
                    <th className="p-3">Premios Pagados</th>
                    <th className="p-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-[#e8ecf4]'}`}>
                  {draws.map((d) => (
                    <tr key={d.id} className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'}>
                      <td className={`p-3 font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{d.lotteryName}</td>
                      <td className="p-3 font-mono text-emerald-600 font-bold">{d.time}</td>
                      <td className="p-3">
                        {d.status === 'drawn' ? (
                          <span className={`${
                            isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          } px-2.5 py-0.5 rounded-full text-[10px] font-bold`}>
                            Finalizado
                          </span>
                        ) : (
                          <span className={`${
                            isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-700 border border-amber-200'
                          } px-2.5 py-0.5 rounded-full text-[10px] font-bold`}>
                            Abierto / Programado
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-bold">
                        {d.winningAnimal ? (
                          <span className={isDark ? 'text-emerald-400' : 'text-emerald-600'}>
                            #{d.winningAnimal.number} {d.winningAnimal.name} {d.winningAnimal.emoji}
                          </span>
                        ) : (
                          <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>Pendiente</span>
                        )}
                      </td>
                      <td className={`p-3 font-mono font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                        Bs. {(d.totalBetsAmount || 0).toFixed(2)}
                      </td>
                      <td className="p-3 font-mono font-bold text-amber-500">
                        Bs. {(d.totalPayoutAmount || 0).toFixed(2)}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setIsWinnersModalOpen(true)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition inline-flex items-center gap-1 ${
                            d.status === 'drawn'
                              ? isDark 
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                          }`}
                        >
                          <Trophy className="w-3 h-3" />
                          <span>{d.status === 'drawn' ? 'Editar' : 'Ingresar Ganador'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Tab 2: Configuración de Montos Mínimos y Rápidos */}
      {selectedTab === 'montos' && (
        <div className="space-y-6">
          <div className={`${
            isDark 
              ? 'bg-slate-900 border-slate-800 shadow-xl' 
              : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-3xl p-6 space-y-6 transition-colors`}>
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b ${
              isDark ? 'border-slate-800' : 'border-[#e8ecf4]'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl ${
                  isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-600'
                } border flex items-center justify-center shrink-0`}>
                  <Sliders className="w-6 h-6" />
                </div>
                <div>
                  <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-lg flex items-center gap-2`}>
                    Configuración de Monto Mínimo y Montos Rápidos
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                    Controla los límites mínimos de apuesta por animalito y los botones de montos rápidos disponibles para los cajeros y jugadores.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMinBetModalOpen(true)}
                  className={`${
                    isDark 
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' 
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                  } font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition border`}
                >
                  <Sliders className="w-3.5 h-3.5 text-amber-500" />
                  Abrir Asistente Modal
                </button>

                <button
                  type="button"
                  onClick={handleSaveMontosConfig}
                  className={`font-black px-5 py-2.5 rounded-xl text-xs transition flex items-center gap-1.5 shadow-lg ${
                    adminSavedToast
                      ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/20'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  }`}
                >
                  {adminSavedToast ? (
                    <>
                      <Check className="w-4 h-4" />
                      ¡Guardado Exitosamente!
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Guardar Cambios
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Section: Monto Mínimo Configuration */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Left: Monto Mínimo */}
              <div className={`${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
              } border rounded-2xl p-5 space-y-4`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-sm flex items-center gap-2`}>
                      <DollarSign className="w-4 h-4 text-emerald-500" />
                      Monto Mínimo por Apuesta (Bs.)
                    </h4>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                      Ninguna jugada podrá realizarse por debajo de este monto.
                    </p>
                  </div>
                  <div className={`${
                    isDark 
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  } border px-3 py-1 rounded-xl font-black text-sm`}>
                    Bs. {adminMinBet}.00
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="relative">
                    <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      Bs.
                    </span>
                    <input
                      type="number"
                      min="1"
                      value={adminMinBet || ''}
                      onChange={(e) => setAdminMinBet(Number(e.target.value))}
                      className={`w-full ${
                        isDark 
                          ? 'bg-slate-900 border-slate-800 text-white' 
                          : 'bg-white border-[#e2e8f0] text-[#182238]'
                      } border focus:border-amber-500 rounded-xl pl-10 pr-3 py-2.5 text-base font-black focus:outline-none transition`}
                      placeholder="600"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-500'} font-semibold mr-1`}>Preajustes:</span>
                    {[600, 1000, 2000, 5000, 10000, 20000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAdminMinBet(v)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition border ${
                          adminMinBet === v
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                            : isDark
                              ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        Bs. {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Montos Rápidos */}
              <div className={`${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
              } border rounded-2xl p-5 space-y-4`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-sm flex items-center gap-2`}>
                      <Sliders className="w-4 h-4 text-amber-500" />
                      Selector de Montos Rápidos ({adminQuickAmounts.length})
                    </h4>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                      Botones preconfigurados para asignar valores de apuesta con un toque.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAdminQuickAmounts([...adminQuickAmounts].sort((a, b) => a - b))}
                    className={`text-[11px] font-bold ${
                      isDark 
                        ? 'text-slate-400 hover:text-white bg-slate-900 border-slate-800' 
                        : 'text-slate-600 hover:text-slate-900 bg-white border-slate-200'
                    } flex items-center gap-1 border px-2 py-1 rounded-lg transition`}
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    Ordenar
                  </button>
                </div>

                {/* Amount badges */}
                <div className={`flex flex-wrap gap-2 p-3 ${
                  isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-[#e8ecf4]'
                } rounded-xl border min-h-[50px]`}>
                  {adminQuickAmounts.map((amt) => (
                    <div
                      key={amt}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${
                        isDark 
                          ? 'bg-slate-950 border-slate-700 text-emerald-400' 
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      } border font-bold text-xs shadow-sm transition group`}
                    >
                      <span className={`font-mono font-black ${isDark ? 'text-white' : 'text-emerald-800'}`}>Bs. {amt}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (adminQuickAmounts.length > 1) {
                            setAdminQuickAmounts(adminQuickAmounts.filter((x) => x !== amt));
                          }
                        }}
                        className={`w-4 h-4 rounded-full ${
                          isDark 
                            ? 'bg-slate-800 group-hover:bg-red-500/20 text-slate-400 group-hover:text-red-400' 
                            : 'bg-slate-200 group-hover:bg-red-100 text-slate-600 group-hover:text-red-600'
                        } flex items-center justify-center transition`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add new quick amount */}
                <form onSubmit={handleAddAdminQuickAmount} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      Bs.
                    </span>
                    <input
                      type="number"
                      min="1"
                      value={adminNewQuickInput}
                      onChange={(e) => setAdminNewQuickInput(e.target.value)}
                      placeholder="Nuevo monto (ej. 75, 150, 200)"
                      className={`w-full ${
                        isDark 
                          ? 'bg-slate-900 border-slate-800 text-white' 
                          : 'bg-white border-[#e2e8f0] text-[#182238]'
                      } border focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs font-bold focus:outline-none transition`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 transition shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar
                  </button>
                </form>
              </div>

            </div>

            {/* Terminal Live Preview Banner */}
            <div className={`${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
            } border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
              <div>
                <div className={`text-xs font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1.5`}>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Previsualización en Vivo del Terminal:
                </div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <div className={`flex items-center gap-1 ${
                    isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-700'
                  } border px-2.5 py-1 rounded-xl font-bold text-xs`}>
                    <span className={`text-[10px] uppercase font-extrabold ${isDark ? 'text-amber-400/90' : 'text-amber-600'}`}>Mínimo:</span>
                    <span className={`font-black ${isDark ? 'text-white' : 'text-amber-950'}`}>Bs. {adminMinBet}.00</span>
                  </div>

                  <span className={`${isDark ? 'text-slate-500' : 'text-slate-500'} text-xs font-medium`}>| Rápido:</span>
                  {adminQuickAmounts.map((amt, idx) => (
                    <span
                      key={amt}
                      className={`px-2 py-1 rounded-lg text-xs font-bold border ${
                        idx === 0
                          ? isDark 
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500' 
                            : 'bg-emerald-50 text-emerald-700 border-emerald-300 font-black'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 text-slate-300'
                            : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      Bs. {amt}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveMontosConfig}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs transition shadow-lg shadow-amber-500/20 whitespace-nowrap self-end sm:self-center"
              >
                Aplicar al Terminal
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Tab 4: User Wallet Management */}
      {selectedTab === 'usuarios' && (
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 shadow-xl' 
            : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-6 space-y-6 transition-colors`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-lg flex items-center gap-2`}>
                <Wallet className="w-5 h-5 text-emerald-500" />
                Billeteras & Cuentas de Jugadores
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Gestiona los saldos, recargas y perfiles de los jugadores registrados en la taquilla.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddPlayerForm(!showAddPlayerForm)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition self-start sm:self-auto shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-4 h-4" />
              {showAddPlayerForm ? 'Cerrar Formulario' : 'Nuevo Jugador'}
            </button>
          </div>

          {/* Form to add new player */}
          {showAddPlayerForm && (
            <form onSubmit={handleRegisterNewPlayer} className={`${
              isDark ? 'bg-slate-950 border-emerald-500/30' : 'bg-[#f8fafc] border-emerald-500/40 shadow-sm'
            } border rounded-2xl p-4 space-y-3.5`}>
              <div className="text-xs font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Nuevo Jugador / Cliente Pago Móvil</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Ramón Gómez"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    className={`w-full ${
                      isDark 
                        ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-600' 
                        : 'bg-white border-slate-200 text-[#182238] placeholder:text-slate-400'
                    } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Cédula de Identidad *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. V-18.452.123"
                    value={newPlayerCedula}
                    onChange={(e) => setNewPlayerCedula(e.target.value)}
                    className={`w-full ${
                      isDark 
                        ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-600' 
                        : 'bg-white border-slate-200 text-[#182238] placeholder:text-slate-400'
                    } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Teléfono / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. 0412-1234567"
                    value={newPlayerPhone}
                    onChange={(e) => setNewPlayerPhone(e.target.value)}
                    className={`w-full ${
                      isDark 
                        ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-600' 
                        : 'bg-white border-slate-200 text-[#182238] placeholder:text-slate-400'
                    } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs focus:outline-none`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className={`block text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Banco del Pago Móvil</label>
                  <select
                    value={newPlayerBankCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setNewPlayerBankCode(code);
                      const b = VENEZUELAN_BANKS.find(bk => bk.code === code);
                      if (b) setNewPlayerBankName(b.name);
                    }}
                    className={`w-full ${
                      isDark 
                        ? 'bg-slate-900 border-slate-800 text-white' 
                        : 'bg-white border-slate-200 text-[#182238]'
                    } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none`}
                  >
                    {VENEZUELAN_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Código del Banco</label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="0134"
                    value={newPlayerBankCode}
                    onChange={(e) => setNewPlayerBankCode(e.target.value)}
                    className={`w-full ${
                      isDark 
                        ? 'bg-slate-900 border-slate-800 text-emerald-400' 
                        : 'bg-white border-slate-200 text-emerald-700'
                    } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-center focus:outline-none`}
                  />
                </div>
              </div>

              <div className={`flex justify-end gap-2 pt-1 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setShowAddPlayerForm(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold ${
                    isDark 
                      ? 'text-slate-400 hover:text-white bg-slate-900 border-slate-800' 
                      : 'text-slate-600 hover:text-slate-900 bg-white border-slate-200'
                  } border`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-md shadow-emerald-400/20"
                >
                  Guardar Jugador
                </button>
              </div>
            </form>
          )}

          {/* Players List Grid */}
          <div className="space-y-3">
            {availablePlayers.map((player) => {
              const currentAmt = topUpAmounts[player.id] !== undefined ? topUpAmounts[player.id] : 500;
              const isCurrentUser = player.id === currentUser.id;

              return (
                <div
                  key={player.id}
                  className={`${
                    isDark 
                      ? 'bg-slate-950 border-slate-800 hover:border-slate-700' 
                      : 'bg-[#f8fafc] border-[#e8ecf4] hover:border-slate-300 shadow-sm'
                  } border rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl ${
                      isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    } border flex items-center justify-center font-black text-base shrink-0`}>
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-sm`}>{player.name}</span>
                        {player.cedula && (
                          <span className={`${
                            isDark 
                              ? 'bg-slate-900 border-slate-800 text-slate-300' 
                              : 'bg-white border-slate-200 text-slate-700'
                          } border text-[10px] font-bold px-2 py-0.5 rounded-md font-mono`}>
                            🪪 {player.cedula}
                          </span>
                        )}
                        {isCurrentUser && (
                          <span className={`${
                            isDark 
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          } border text-[9px] font-bold px-2 py-0.5 rounded-md`}>
                            Sesión Actual
                          </span>
                        )}
                        <span className={`${
                          isDark ? 'bg-slate-900/60 border-slate-800/80 text-slate-500' : 'bg-slate-100 border-slate-200 text-slate-500'
                        } border text-[9px] px-1.5 py-0.5 rounded-md font-mono`}>
                          {player.id}
                        </span>
                      </div>
                      <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} flex items-center gap-2.5 mt-1 flex-wrap`}>
                        <span className={`${isDark ? 'text-slate-300' : 'text-slate-700'} font-medium`}>📱 {player.phone}</span>
                        <span>•</span>
                        <span className={`${
                          isDark ? 'text-slate-300 bg-slate-900/90 border-slate-800' : 'text-slate-700 bg-white border-slate-200'
                        } px-2 py-0.5 rounded-md border text-[11px] font-mono`}>
                          🏦 {player.bankCode || '0134'} - {player.bankName || 'Banesco'}
                        </span>
                        <span>•</span>
                        <span>🎯 {player.totalBets || 0} Jugadas</span>
                        <span>•</span>
                        <span className="text-amber-500 font-semibold">🏆 {player.totalWins || 0} Aciertos</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end md:self-center flex-wrap">
                    <div className="text-right">
                      <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-bold uppercase`}>Saldo Billetera</div>
                      <div className="text-base font-black text-emerald-600 font-mono">
                        Bs. {player.balance.toFixed(2)}
                      </div>
                    </div>

                    <div className={`flex items-center gap-1.5 ${
                      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                    } border rounded-xl p-1`}>
                      <input
                        type="number"
                        min="10"
                        step="10"
                        value={currentAmt}
                        onChange={(e) =>
                          setTopUpAmounts((prev) => ({
                            ...prev,
                            [player.id]: Number(e.target.value),
                          }))
                        }
                        className={`${
                          isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-[#182238]'
                        } border rounded-lg px-2 py-1.5 text-xs font-bold w-20 text-right focus:outline-none focus:border-emerald-500`}
                      />
                      <button
                        onClick={() => handleGrantBalance(player)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap shadow-sm"
                      >
                        + Recargar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Risk Limits */}
      {selectedTab === 'limites' && (
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 shadow-xl' 
            : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-6 space-y-4 transition-colors`}>
          <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-lg flex items-center gap-2`}>
            <ShieldCheck className="w-5 h-5 text-amber-500" />
            Configuración de Límites de Riesgo y Pasivo
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
            } border rounded-2xl p-5 space-y-4 col-span-1 sm:col-span-2`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                <div>
                  <h4 className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                    <ShieldCheck className="w-4 h-4 text-amber-500" />
                    Límite Máximo Apostado por Animalito (Módulo Lotería & Apuestas)
                  </h4>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-0.5`}>
                    Configura el Límite Máximo Apostado por Día asignado individualmente a cada animalito (exclusivo para Lotería & Apuestas).
                  </p>
                </div>

                {/* Bulk Limit Control Bar */}
                <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800">
                  <span className="text-[11px] font-bold text-slate-400 pl-1">Límite General:</span>
                  <input
                    type="number"
                    value={bulkAnimalLimitInput}
                    onChange={(e) => setBulkAnimalLimitInput(Number(e.target.value))}
                    className="w-20 bg-slate-950 border border-slate-700 rounded-lg py-1 px-2 text-xs font-black text-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyBulkLimit}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold px-2.5 py-1 rounded-lg transition"
                  >
                    Aplicar A Todos
                  </button>
                </div>
              </div>

              {/* Animal Search Bar */}
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  placeholder="🔍 Buscar animalito por nombre o número (ej: 10, Tigre, Ballena)..."
                  value={animalFilterSearch}
                  onChange={(e) => setAnimalFilterSearch(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-amber-500`}
                />
              </div>

              {/* Grid of All Animalitos with Individual Limit Inputs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {OFFICIAL_ANIMALITOS.filter(
                  (a) =>
                    a.name.toLowerCase().includes(animalFilterSearch.toLowerCase()) ||
                    a.number.includes(animalFilterSearch) ||
                    a.id.includes(animalFilterSearch.toLowerCase())
                ).map((a) => {
                  const currentLimit = animalitoLimits[a.id] ?? maxBetPerAnimal ?? 1000;
                  const todayStr = new Date().toISOString().split('T')[0];
                  const todayTotalOnAnimal = (tickets || []).reduce((sum, t) => {
                    if (t.status === 'cancelled') return sum;
                    if (t.gameType === 'polla') return sum; // Exclusively for Lotería & Apuestas
                    if (t.drawDate === todayStr || (t.createdAt && t.createdAt.startsWith(todayStr))) {
                      const itemSum = (t.items || []).filter((i) => i.animal.id === a.id).reduce((s, i) => s + (i.amount || 0), 0);
                      return sum + itemSum;
                    }
                    return sum;
                  }, 0);

                  const isMaxReached = currentLimit > 0 && todayTotalOnAnimal >= currentLimit;

                  return (
                    <div
                      key={a.id}
                      className={`p-3 rounded-2xl border transition-all ${
                        isMaxReached
                          ? 'bg-rose-950/40 border-rose-500/80 text-rose-200 shadow-md ring-1 ring-rose-500/30'
                          : isDark ? 'bg-slate-900/90 border-slate-800 hover:border-amber-500/50' : 'bg-white border-slate-200 hover:border-amber-400 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xl">{a.emoji}</span>
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                          isMaxReached
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          #{a.number}
                        </span>
                      </div>
                      <div className={`font-black text-xs ${isMaxReached ? 'text-rose-200' : isDark ? 'text-white' : 'text-slate-900'} truncate mb-1`}>
                        {a.name}
                      </div>

                      {isMaxReached && (
                        <div className="bg-rose-600 text-white text-[8px] font-black px-1 py-0.5 rounded uppercase tracking-wider text-center mb-1 flex items-center justify-center gap-0.5">
                          🚫 MÁXIMO ALCANZADO
                        </div>
                      )}

                      {/* Individual Max Bet Limit Field */}
                      <div className="space-y-1 pt-1 border-t border-slate-800/60">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase">
                          Límite Máx (Bs.)
                        </label>
                        <div className="relative">
                          <span className="absolute left-2 top-1.5 text-[10px] font-bold text-slate-500">Bs.</span>
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={currentLimit}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value));
                              setAnimalitoLimits({
                                ...animalitoLimits,
                                [a.id]: val,
                              });
                            }}
                            className={`w-full ${
                              isMaxReached
                                ? 'bg-rose-950/80 border-rose-600 text-rose-300 font-black'
                                : isDark ? 'bg-slate-950 border-slate-800 text-amber-400' : 'bg-slate-50 border-slate-300 text-amber-700'
                            } border focus:border-amber-500 rounded-lg py-1 pl-7 pr-1 text-xs font-black focus:outline-none`}
                          />
                        </div>
                        <div className="text-[9px] text-slate-400 flex items-center justify-between pt-0.5 font-mono">
                          <span>Hoy:</span>
                          <span className={isMaxReached ? 'text-rose-400 font-black' : 'text-emerald-400 font-bold'}>
                            Bs. {todayTotalOnAnimal}/{currentLimit || '∞'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Bar: Apply & Save Risk Limits Configuration */}
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t ${isDark ? 'border-slate-800/80' : 'border-slate-200'}`}>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} flex items-center gap-2`}>
                  {limitsSavedToast ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ¡Nueva configuración de límites guardada y aplicada exitosamente!
                    </span>
                  ) : (
                    <span>
                      Presiona el botón para aplicar los cambios y guardar la nueva configuración de límites.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSaveRiskLimitsConfig}
                  className={`font-black px-5 py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shrink-0 cursor-pointer active:scale-95 ${
                    limitsSavedToast
                      ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/20'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{limitsSavedToast ? '¡Configuración Guardada!' : 'Aplicar Cambios y Guardar'}</span>
                </button>
              </div>
            </div>

            <div className={`${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'
            } border rounded-2xl p-4 space-y-2`}>
              <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Límite Máximo por Boleto de Apuesta (Bs.)
              </label>
              <input
                type="number"
                value={maxBetPerTicket}
                onChange={(e) => setMaxBetPerTicket(Number(e.target.value))}
                className={`w-full ${
                  isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-[#182238]'
                } border rounded-xl p-2.5 text-sm font-bold focus:outline-none focus:border-amber-500`}
              />
              <p className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                Monto máximo permitido en una sola transacción (0 = sin límite).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lottery Configuration Modal */}
      <LotteryConfigModal
        isOpen={isLotteryConfigOpen}
        onClose={() => setIsLotteryConfigOpen(false)}
        lotteriesLoteria={lotteriesLoteria || availableLotteries}
        onUpdateLotteriesLoteria={onUpdateLotteriesLoteria || onUpdateLotteries}
        lotteriesPolla={lotteriesPolla || availableLotteries}
        onUpdateLotteriesPolla={onUpdateLotteriesPolla || onUpdateLotteries}
        initialModuleTab={lotteryConfigModalTab}
        theme={theme}
      />

      {/* Minimum Bet & Quick Amounts Modal */}
      <MinBetConfigModal
        isOpen={isMinBetModalOpen}
        onClose={() => setIsMinBetModalOpen(false)}
        theme={theme}
        config={{
          minBetAmount: adminMinBet,
          quickAmounts: adminQuickAmounts,
        }}
        onSaveConfig={(newConfig) => {
          setAdminMinBet(newConfig.minBetAmount);
          setAdminQuickAmounts(newConfig.quickAmounts);
          if (onUpdateBettingConfig) {
            onUpdateBettingConfig(newConfig);
          }
        }}
      />

      {/* Modal para Ingresar Ganadores de Sorteos del Día */}
      <DailyDrawWinnersModal
        isOpen={isWinnersModalOpen}
        onClose={() => setIsWinnersModalOpen(false)}
        theme={theme}
        draws={draws}
        onUpdateDraws={onUpdateDraws}
        lotteries={availableLotteries}
        tickets={tickets}
        onUpdateTickets={onUpdateTickets}
        currentUser={currentUser}
        onUserUpdate={onUserUpdate}
        players={availablePlayers}
        onUpdatePlayers={onUpdatePlayers}
        onAddHistoryLog={onAddHistoryLog}
        onOpenWheelModal={onOpenWheelModal}
      />

    </div>
  );
};
