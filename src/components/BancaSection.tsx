import React, { useState } from 'react';
import { Draw, Ticket, User, BancaConfig, DailyPotWinner, Lottery, AppTheme } from '../types';
import { normalizeDateToYYYYMMDD, evaluateTripletaDailyPotEligibility } from '../utils/ticketUtils';
import { 
  Landmark, 
  Trophy, 
  Percent, 
  Coins, 
  Award, 
  Scale, 
  DollarSign, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Flame, 
  RotateCcw, 
  Plus, 
  Sliders, 
  Check, 
  ShieldCheck, 
  UserCheck, 
  Clock, 
  Gift,
  Receipt,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  X
} from 'lucide-react';

interface BancaSectionProps {
  theme?: AppTheme;
  bancaConfig: BancaConfig;
  onUpdateBancaConfig: (config: BancaConfig) => void;
  draws: Draw[];
  tickets: Ticket[];
  currentUser: User;
  onUserUpdate: (user: User) => void;
  lotteries: Lottery[];
  players?: User[];
  onAddHistoryLog?: (log: any) => void;
}

export const BancaSection: React.FC<BancaSectionProps> = ({
  theme = 'dark',
  bancaConfig,
  onUpdateBancaConfig,
  draws,
  tickets,
  currentUser,
  onUserUpdate,
  lotteries,
  players = [],
  onAddHistoryLog,
}) => {
  const isDark = theme === 'dark';
  // Local editable state
  const [housePercent, setHousePercent] = useState<number>(bancaConfig.houseRetentionPercent);
  const [potPercent, setPotPercent] = useState<number>(bancaConfig.dailyPotPercent);
  const [requiredHits, setRequiredHits] = useState<number>(bancaConfig.requiredHitsForPot);
  const [potSeed, setPotSeed] = useState<number>(bancaConfig.potInitialSeed);
  const [currentPotBalance, setCurrentPotBalance] = useState<number>(bancaConfig.currentDailyPotBalance);
  
  // Extra pot inject modal / input
  const [extraPotInput, setExtraPotInput] = useState<string>('200');
  const [showInjectModal, setShowInjectModal] = useState(false);

  // Reset pot admin password validation modal state
  const [showResetPotModal, setShowResetPotModal] = useState(false);
  const [resetAdminPassword, setResetAdminPassword] = useState('');
  const [showResetAdminPassword, setShowResetAdminPassword] = useState(false);
  const [resetAdminError, setResetAdminError] = useState('');

  // Manual award state
  const [manualWinnerName, setManualWinnerName] = useState<string>(currentUser.name);
  const [manualWinnerTicket, setManualWinnerTicket] = useState<string>('POL-TRP-0001');
  const [manualWinnerLottery, setManualWinnerLottery] = useState<string>(lotteries[0]?.name || 'Lotto Activo');
  const [showAwardModal, setShowAwardModal] = useState(false);
  const [awardSuccessToast, setAwardSuccessToast] = useState<string | null>(null);

  const [savedSuccessToast, setSavedSuccessToast] = useState(false);

  // Calculations
  const nowDate = new Date();
  const localTodayYMD = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
  const utcTodayYMD = nowDate.toISOString().split('T')[0];

  const isTicketToday = (t: Ticket) => {
    const normDrawDate = normalizeDateToYYYYMMDD(t.drawDate);
    const normCreatedDate = normalizeDateToYYYYMMDD(t.createdAt);
    return (
      normDrawDate === localTodayYMD ||
      normDrawDate === utcTodayYMD ||
      normCreatedDate === localTodayYMD ||
      normCreatedDate === utcTodayYMD
    );
  };

  const isTripletaTicket = (t: Ticket) => {
    const lotteryNameLower = (t.lotteryName || '').toLowerCase();
    const ticketIdUpper = (t.id || '').toUpperCase();
    return (
      t.betType === 'tripleta' ||
      lotteryNameLower.includes('tripleta') ||
      ticketIdUpper.startsWith('TRP-') ||
      ticketIdUpper.includes('-TRP-') ||
      (Array.isArray(t.tripletaLotteries) && t.tripletaLotteries.length > 0)
    );
  };

  const isPollaGameTicket = (t: Ticket) => {
    const lotteryNameLower = (t.lotteryName || '').toLowerCase();
    const ticketIdUpper = (t.id || '').toUpperCase();
    return (
      t.gameType === 'polla' ||
      lotteryNameLower.includes('polla') ||
      ticketIdUpper.startsWith('POL-') ||
      ticketIdUpper.startsWith('TCK-WA-')
    );
  };

  const todayPollaMillonariaTickets = (tickets || []).filter(
    (t) =>
      t.status !== 'cancelled' &&
      t.gameType !== 'loteria' &&
      isTicketToday(t) &&
      isPollaGameTicket(t) &&
      !isTripletaTicket(t)
  );
  const todayPollaMillonariaVolume = todayPollaMillonariaTickets.reduce(
    (acc, t) => acc + (Number(t.totalAmount) || 0),
    0
  );

  const todayTripletaMillonariaTickets = (tickets || []).filter(
    (t) =>
      t.status !== 'cancelled' &&
      t.gameType !== 'loteria' &&
      isTicketToday(t) &&
      isTripletaTicket(t)
  );
  const todayTripletaMillonariaVolume = todayTripletaMillonariaTickets.reduce(
    (acc, t) => acc + (Number(t.totalAmount) || 0),
    0
  );

  const totalTicketsVolume = tickets.reduce((acc, t) => acc + t.totalAmount, 0);
  const todayDrawnDraws = draws.filter((d) => d.status === 'drawn');
  const singleLotteryDrawsCount = lotteries[0]?.scheduleHours?.length || (draws.length > 0 ? draws.length : 8);
  const totalDrawsToday = singleLotteryDrawsCount;

  // Evaluación oficial del Pote Acumulado Diario:
  // Exclusivo para Tripleta Millonaria con N aciertos consecutivos desde los primeros sorteos del día en la misma lotería
  const todayTripletaPotEvaluations = evaluateTripletaDailyPotEligibility(
    tickets,
    draws,
    lotteries,
    localTodayYMD,
    requiredHits
  );
  const qualifyingTripletaPotWinners = todayTripletaPotEvaluations.filter((e) => e.qualifiesForPot);
  
  // Percentage breakdown
  const prizesPercent = Math.max(0, 100 - housePercent - potPercent);

  // Monetary calculations based on real ticket volume
  const houseProfitBs = (totalTicketsVolume * housePercent) / 100;
  const potAccumulatedBs = (totalTicketsVolume * potPercent) / 100;
  const prizePoolBs = (totalTicketsVolume * prizesPercent) / 100;

  // Save all settings
  const handleSaveBancaSettings = () => {
    const updated: BancaConfig = {
      ...bancaConfig,
      houseRetentionPercent: Math.max(0, Math.min(80, housePercent)),
      dailyPotPercent: Math.max(0, Math.min(50, potPercent)),
      requiredHitsForPot: Math.max(1, requiredHits),
      potInitialSeed: Math.max(0, potSeed),
      currentDailyPotBalance: Math.max(0, currentPotBalance),
    };
    onUpdateBancaConfig(updated);
    setSavedSuccessToast(true);
    setTimeout(() => setSavedSuccessToast(false), 2500);
  };

  // Synchronize required hits with a single lottery's daily draw count
  const handleSyncWithDraws = () => {
    setRequiredHits(singleLotteryDrawsCount);
  };

  // Inject extra funds to daily pot
  const handleInjectPotFunds = () => {
    const amt = Number(extraPotInput);
    if (!amt || isNaN(amt) || amt <= 0) return;
    const newBal = currentPotBalance + amt;
    setCurrentPotBalance(newBal);
    onUpdateBancaConfig({
      ...bancaConfig,
      currentDailyPotBalance: newBal,
    });
    setShowInjectModal(false);
    setAwardSuccessToast(`¡Se agregaron Bs. ${amt.toFixed(2)} al Pote Diario!`);
    setTimeout(() => setAwardSuccessToast(null), 3000);
  };

  // Administrators with a configured system password (from players list + currentUser)
  const adminUsersWithPassword = (() => {
    const map = new Map<string, User>();
    (players || []).forEach((p) => {
      if (p.role === 'admin' && p.systemPassword && p.systemPassword.trim().length > 0) {
        map.set(p.id, p);
      }
    });
    if (
      currentUser.role === 'admin' &&
      currentUser.systemPassword &&
      currentUser.systemPassword.trim().length > 0
    ) {
      map.set(currentUser.id, currentUser);
    }
    return Array.from(map.values());
  })();

  const hasConfiguredAdminKey =
    adminUsersWithPassword.length > 0 || Boolean(bancaConfig?.masterKey && bancaConfig.masterKey.trim().length > 0);

  // Open admin validation modal to reset daily pot
  const handleOpenResetPotModal = () => {
    setResetAdminPassword('');
    setShowResetAdminPassword(false);
    setResetAdminError('');
    setShowResetPotModal(true);
  };

  // Validate Administrator user password and reset daily pot
  const handleConfirmResetPot = (e: React.FormEvent) => {
    e.preventDefault();
    setResetAdminError('');

    const inputPass = resetAdminPassword.trim();
    if (!inputPass) {
      setResetAdminError('Por favor ingresa la clave del usuario Administrador.');
      return;
    }

    if (!hasConfiguredAdminKey) {
      setResetAdminError(
        'No hay ninguna clave configurada para un usuario Administrador. Configura la clave en Ajustes → Usuarios y Roles.'
      );
      return;
    }

    const matchedAdmin = adminUsersWithPassword.find(
      (admin) => admin.systemPassword?.trim() === inputPass
    );
    const isMasterKeyMatch =
      Boolean(bancaConfig?.masterKey && bancaConfig.masterKey.trim() === inputPass);

    if (!matchedAdmin && !isMasterKeyMatch) {
      setResetAdminError('Clave de usuario Administrador incorrecta. Operación denegada.');
      return;
    }

    const previousBalance = currentPotBalance;
    const authorizingAdminName = matchedAdmin?.name || currentUser.name;

    setCurrentPotBalance(potSeed);
    onUpdateBancaConfig({
      ...bancaConfig,
      currentDailyPotBalance: potSeed,
    });

    if (onAddHistoryLog) {
      onAddHistoryLog({
        category: 'sistema',
        title: 'Reinicio del Pote Acumulado Diario',
        description: `El Pote Diario fue reiniciado de Bs. ${previousBalance.toFixed(2)} al monto base inicial de Bs. ${potSeed.toFixed(2)} mediante validación con clave del usuario Administrador (${authorizingAdminName}).`,
        user: authorizingAdminName,
        type: 'warning',
      });
    }

    setShowResetPotModal(false);
    setResetAdminPassword('');
    setResetAdminError('');
    setAwardSuccessToast(`Pote Diario reiniciado al monto base (autorizado por ${authorizingAdminName}).`);
    setTimeout(() => setAwardSuccessToast(null), 3000);
  };

  // Award the daily pot to a winner
  const handleAwardDailyPot = () => {
    if (currentPotBalance <= 0) {
      alert('El pote diario acumulado está en Bs. 0.00');
      return;
    }

    const awardAmount = currentPotBalance;
    const newWinner: DailyPotWinner = {
      id: `pot-win-${Date.now()}`,
      userName: manualWinnerName || currentUser.name,
      ticketId: manualWinnerTicket || 'POL-TRP-MANUAL',
      date: localTodayYMD,
      hitsCount: requiredHits,
      totalDraws: totalDrawsToday,
      amountWon: awardAmount,
      lotteryName: `${manualWinnerLottery || lotteries[0]?.name || 'Lotto Activo'} (Tripleta Millonaria)`,
    };

    // If currentUser is the winner, credit balance
    if (manualWinnerName === currentUser.name) {
      onUserUpdate({
        ...currentUser,
        balance: currentUser.balance + awardAmount,
        totalWins: currentUser.totalWins + 1,
      });
    }

    // Reset pot balance to base seed and record winner
    const updated: BancaConfig = {
      ...bancaConfig,
      currentDailyPotBalance: potSeed,
      dailyPotWinners: [newWinner, ...(bancaConfig.dailyPotWinners || [])],
    };
    setCurrentPotBalance(potSeed);
    onUpdateBancaConfig(updated);
    setShowAwardModal(false);
    setAwardSuccessToast(`🏆 ¡POTE DIARIO DE Bs. ${awardAmount.toFixed(2)} ADJUDICADO A ${newWinner.userName}!`);
    setTimeout(() => setAwardSuccessToast(null), 4000);
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {savedSuccessToast && (
        <div className="bg-emerald-500 text-slate-950 px-4 py-3 rounded-2xl font-black text-sm flex items-center justify-between shadow-lg shadow-emerald-500/20">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>Configuración de Banca y Pote Diario guardada y aplicada exitosamente.</span>
          </div>
        </div>
      )}

      {awardSuccessToast && (
        <div className="bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 px-5 py-4 rounded-2xl font-black text-sm flex items-center justify-between shadow-xl shadow-amber-500/30 animate-bounce">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 shrink-0" />
            <span>{awardSuccessToast}</span>
          </div>
        </div>
      )}

      {/* Main Stats Header Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Card 1A: Polla Millonaria (Día) */}
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-5 shadow-lg relative overflow-hidden transition-colors`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Polla Millonaria (Día)</span>
            <div className={`w-8 h-8 rounded-xl shrink-0 ${isDark ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-600'} border flex items-center justify-center`}>
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-xl xl:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
              Bs. {todayPollaMillonariaVolume.toFixed(2)}
            </div>
            <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b] font-medium'} mt-1`}>
              {todayPollaMillonariaTickets.length} {todayPollaMillonariaTickets.length === 1 ? 'boleto procesado' : 'boletos procesados'}
            </div>
          </div>
        </div>

        {/* Card 1B: Tripleta Millonaria (Día) */}
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#fffbeb] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-5 shadow-lg relative overflow-hidden transition-colors`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Tripleta Millonaria (Día)</span>
            <div className={`w-8 h-8 rounded-xl shrink-0 ${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-600'} border flex items-center justify-center`}>
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-xl xl:text-2xl font-black ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              Bs. {todayTripletaMillonariaVolume.toFixed(2)}
            </div>
            <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b] font-medium'} mt-1`}>
              {todayTripletaMillonariaTickets.length} {todayTripletaMillonariaTickets.length === 1 ? 'boleto procesado' : 'boletos procesados'}
            </div>
          </div>
        </div>

        {/* Card 2: Retención Casa */}
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-5 shadow-lg relative overflow-hidden transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Retención de la Casa</span>
            <div className={`w-8 h-8 rounded-xl ${isDark ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-purple-50 border-purple-200 text-purple-600'} border flex items-center justify-center`}>
              <Landmark className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
              {housePercent}% <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-[#64748b]'} font-bold`}>(Bs. {houseProfitBs.toFixed(2)})</span>
            </div>
            <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b] font-medium'} mt-1`}>
              Ganancia líquida de administración
            </div>
          </div>
        </div>

        {/* Card 3: Pote Acumulativo Diario */}
        <div className={`${
          isDark 
            ? 'bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-900 border-[#1d293d]' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-5 shadow-lg relative overflow-hidden transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDark ? 'text-[#90a1b9]' : 'text-[#64748b]'} flex items-center gap-1.5`}>
              <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
              Pote Acumulativo Diario
            </span>
            <div className={`w-8 h-8 rounded-xl ${isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' : 'bg-amber-100 border-amber-300 text-amber-700'} border flex items-center justify-center`}>
              <Trophy className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-black ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              Bs. {currentPotBalance.toFixed(2)}
            </div>
            <div className={`text-[11px] ${isDark ? 'text-amber-400/80' : 'text-amber-800'} font-bold mt-1 flex items-center justify-between gap-1`}>
              <span className={`${isDark ? 'text-[#90a1b9]' : 'text-[#64748b]'} font-normal`}>Solo Tripleta ({potPercent}%)</span>
              <span className={isDark ? 'text-amber-300' : 'text-amber-800'}>Req: {requiredHits} consec.</span>
            </div>
          </div>
        </div>

        {/* Card 4: Fondo de Premios Regulares */}
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-5 shadow-lg relative overflow-hidden transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Fondo Premios Directos</span>
            <div className={`w-8 h-8 rounded-xl ${isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'} border flex items-center justify-center`}>
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-black ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {prizesPercent}% <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-[#64748b]'} font-bold`}>(Bs. {prizePoolBs.toFixed(2)})</span>
            </div>
            <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b] font-medium'} mt-1`}>
              Multiplicador 30x y tripletas
            </div>
          </div>
        </div>

      </div>

      {/* Visual Distribution Bar */}
      <div className={`${
        isDark 
          ? 'bg-slate-900 border-slate-800' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base flex items-center gap-2`}>
              <Scale className="w-5 h-5 text-amber-500" />
              Distribución Porcentual del Total de Apuestas
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
              Desglose de cada 100 Bs. recaudados en las apuestas de la agencia
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-purple-500" />
              <span className={isDark ? 'text-slate-300' : 'text-[#182238]'}>Casa ({housePercent}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className={isDark ? 'text-slate-300' : 'text-[#182238]'}>Pote Diario ({potPercent}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className={isDark ? 'text-slate-300' : 'text-[#182238]'}>Premios ({prizesPercent}%)</span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className={`h-5 w-full ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f1f5f9] border-[#e2e8f0]'} rounded-2xl overflow-hidden flex border p-0.5`}>
          <div 
            style={{ width: `${housePercent}%` }} 
            className="bg-purple-500 h-full rounded-l-xl flex items-center justify-center text-[10px] font-black text-white transition-all duration-300"
            title={`Casa: ${housePercent}%`}
          >
            {housePercent >= 8 && `${housePercent}%`}
          </div>
          <div 
            style={{ width: `${potPercent}%` }} 
            className="bg-amber-400 h-full flex items-center justify-center text-[10px] font-black text-slate-950 transition-all duration-300"
            title={`Pote Diario: ${potPercent}%`}
          >
            {potPercent >= 6 && `${potPercent}%`}
          </div>
          <div 
            style={{ width: `${prizesPercent}%` }} 
            className="bg-emerald-500 h-full rounded-r-xl flex items-center justify-center text-[10px] font-black text-slate-950 transition-all duration-300"
            title={`Premios: ${prizesPercent}%`}
          >
            {prizesPercent >= 8 && `${prizesPercent}% Premios`}
          </div>
        </div>
      </div>

      {/* Main Configurations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Config 1: Porcentaje de la Casa */}
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-6 shadow-xl space-y-5 transition-colors`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl ${isDark ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-purple-50 border-purple-200 text-purple-600'} border flex items-center justify-center shrink-0`}>
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                  Retención de la Casa (% Ganancia)
                </h4>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                  Porcentaje que se descuenta del total de apuestas para la banca.
                </p>
              </div>
            </div>
            <div className={`${isDark ? 'bg-purple-500/10 border-purple-500/30 text-purple-300' : 'bg-purple-50 border-purple-200 text-purple-700'} border px-3 py-1 rounded-xl font-black text-sm`}>
              {housePercent}%
            </div>
          </div>

          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-3`}>
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  %
                </span>
                <input
                  type="number"
                  min="0"
                  max="80"
                  value={housePercent}
                  onChange={(e) => setHousePercent(Number(e.target.value))}
                  className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} focus:border-purple-500 rounded-xl pl-9 pr-3 py-2.5 text-base font-black focus:outline-none transition`}
                  placeholder="15"
                />
              </div>
              <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-semibold`}>de retención</span>
            </div>

            {/* Quick buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'} font-semibold mr-1`}>Ajuste rápido:</span>
              {[10, 12, 15, 18, 20, 25].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setHousePercent(val)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition border ${
                    housePercent === val
                      ? 'bg-purple-600 text-white border-purple-500 shadow-sm font-black'
                      : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        : 'bg-white border-[#e8ecf4] text-[#182238] hover:bg-[#f1f5f9]'
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
          </div>

          {/* User selected target element: Regla de Operación de la Casa */}
          <div className={`${isDark ? 'text-slate-400 bg-slate-950/60 border-slate-800/80' : 'text-[#64748b] bg-[#f8fafc] border-[#e8ecf4]'} text-xs border rounded-2xl p-3.5 space-y-1`}>
            <div className={`font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} flex items-center gap-1.5`}>
              <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
              <span>Regla de Operación de la Casa:</span>
            </div>
            <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Por cada Bs. 1,000 recaudados en jugadas, la casa retiene de forma directa <strong className={`${isDark ? 'text-purple-300' : 'text-purple-700'} font-black`}>Bs. {(1000 * housePercent / 100).toFixed(2)}</strong>.
            </p>
          </div>
        </div>

        {/* Config 2: Pote Acumulativo Diario & Aciertos */}
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-3xl p-6 shadow-xl space-y-5 transition-colors`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl ${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-700'} border flex items-center justify-center shrink-0`}>
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                  Pote Acumulativo Diario
                </h4>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                  Exclusivo para Tripleta Millonaria: % retenido y aciertos consecutivos desde el inicio en la misma lotería.
                </p>
              </div>
            </div>
            <div className={`${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-700'} border px-3 py-1 rounded-xl font-black text-sm shrink-0`}>
              {potPercent}% Pote
            </div>
          </div>

          <div className="space-y-4">
            
            {/* Porcentaje al pote */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-2.5`}>
              <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>
                Porcentaje a Restar para el Pote Diario (%):
              </label>
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    %
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={potPercent}
                    onChange={(e) => setPotPercent(Number(e.target.value))}
                    className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-sm font-black focus:outline-none transition`}
                    placeholder="5"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {[2, 3, 5, 8, 10].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setPotPercent(v)}
                      className={`px-2 py-1 rounded-lg text-xs font-bold transition border ${
                        potPercent === v
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                            : 'bg-white border-[#e8ecf4] text-[#182238] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Número de Aciertos Consecutivos Requeridos — Exclusivo Tripleta Millonaria */}
            <div className={`${isDark ? 'bg-slate-950 border-amber-500/30' : 'bg-[#f8fafc] border-amber-200'} border rounded-2xl p-4 space-y-2.5`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-[#182238]'}`}>
                    Aciertos Consecutivos Requeridos (N):
                  </label>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    isDark
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}>
                    <Sparkles className="w-3 h-3" />
                    Solo Tripleta Millonaria
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSyncWithDraws}
                  className={`text-[11px] font-bold ${isDark ? 'text-amber-400 hover:text-amber-300' : 'text-amber-700 hover:text-amber-800'} underline flex items-center gap-1`}
                >
                  <RotateCcw className="w-3 h-3" />
                  Sincronizar ({totalDrawsToday} sorteos)
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-32">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold">
                    🎯
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={requiredHits}
                    onChange={(e) => setRequiredHits(Math.max(1, Number(e.target.value)))}
                    className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-amber-300' : 'bg-white border-[#e8ecf4] text-amber-700 font-black'} focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-base font-black focus:outline-none transition`}
                  />
                </div>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  aciertos <strong className={isDark ? 'text-amber-300' : 'text-amber-800'}>consecutivos</strong> desde los primeros sorteos del día (<strong className={isDark ? 'text-white' : 'text-[#182238]'}>misma lotería</strong>)
                </div>
              </div>

              <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} leading-relaxed`}>
                El <strong className={isDark ? 'text-white' : 'text-[#182238]'}>Pote Acumulado Diario</strong> solamente se entrega en <strong className={isDark ? 'text-amber-400' : 'text-amber-700 font-bold'}>Tripleta Millonaria</strong>. Se adjudicará al jugador que acierte <strong className={isDark ? 'text-amber-400' : 'text-amber-700 font-bold'}>{requiredHits} {requiredHits === 1 ? 'número consecutivo' : 'números consecutivos'}</strong> a partir de los primeros sorteos del día y <strong className={isDark ? 'text-white' : 'text-[#182238]'}>únicamente en la misma lotería</strong>.
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* Pot Management & Actions Box */}
      <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-6 transition-colors`}>
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-lg flex items-center gap-2`}>
              <Trophy className="w-5 h-5 text-amber-500" />
              Gestión del Pote Acumulado y Adjudicación de Ganadores
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
              Controla el saldo del pote diario, inyecta fondos o adjudica el premio a un ganador verificado
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowInjectModal(true)}
              className={`${isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300' : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'} border font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition`}
            >
              <Plus className="w-4 h-4" />
              Inyectar Saldo al Pote
            </button>

            <button
              type="button"
              onClick={handleOpenResetPotModal}
              title="Reiniciar Pote al monto base inicial (Requiere clave de Administrador)"
              className={`${isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300' : 'bg-[#f1f5f9] hover:bg-[#e2e8f0] border-[#e2e8f0] text-[#182238]'} border font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar Pote
              <Lock className="w-3 h-3 text-amber-500" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (qualifyingTripletaPotWinners.length > 0) {
                  const topWinner = qualifyingTripletaPotWinners[0];
                  setManualWinnerName(topWinner.ticket.userName);
                  setManualWinnerTicket(topWinner.ticket.id);
                  setManualWinnerLottery(topWinner.qualifyingLotteryName);
                }
                setShowAwardModal(true);
              }}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition"
            >
              <Award className="w-4 h-4" />
              Adjudicar Pote a Ganador
            </button>
          </div>
        </div>

        {/* Current Pot Details & Base Seed */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-2`}>
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Saldo del Pote en Juego:</span>
            <div className={`text-3xl font-black ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              Bs. {currentPotBalance.toFixed(2)}
            </div>
            <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>
              Se incrementa automáticamente con el {potPercent}% de cada boleto emitido.
            </p>
          </div>

          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-2`}>
            <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Base Inicial Garantizada (Piso):</span>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Bs.</span>
              <input
                type="number"
                min="0"
                value={potSeed}
                onChange={(e) => setPotSeed(Number(e.target.value))}
                className={`${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} border rounded-xl px-3 py-1 text-lg font-black w-32 focus:outline-none focus:border-amber-500`}
              />
            </div>
            <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>
              Monto mínimo con el que arranca el pote cada nuevo día.
            </p>
          </div>

          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-2`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Condición de Adjudicación:</span>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                Solo Tripleta Millonaria
              </span>
            </div>
            <div className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
              {requiredHits} Aciertos Consecutivos (Misma Lotería)
            </div>
            <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>
              Desde los primeros sorteos del día • Calificados hoy:{' '}
              <span className={`${qualifyingTripletaPotWinners.length > 0 ? 'text-emerald-400' : isDark ? 'text-amber-400' : 'text-amber-700'} font-bold`}>
                {qualifyingTripletaPotWinners.length} {qualifyingTripletaPotWinners.length === 1 ? 'boleto' : 'boletos'}
              </span>
            </p>
          </div>

        </div>

        {/* Historic Table of Pot Winners */}
        <div className="space-y-3">
          <div className={`text-xs font-black ${isDark ? 'text-slate-300' : 'text-[#182238]'} uppercase tracking-wider flex items-center gap-2`}>
            <Award className="w-4 h-4 text-amber-500" />
            <span>Historial de Ganadores del Pote Diario Adjudicados</span>
          </div>

          {bancaConfig.dailyPotWinners && bancaConfig.dailyPotWinners.length > 0 ? (
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`${isDark ? 'bg-slate-900/80 text-slate-400 border-slate-800' : 'bg-[#f1f5f9] text-[#64748b] border-[#e8ecf4]'} border-b`}>
                    <tr>
                      <th className="py-3 px-4 font-bold">Fecha</th>
                      <th className="py-3 px-4 font-bold">Ganador</th>
                      <th className="py-3 px-4 font-bold">Boleto / Ticket</th>
                      <th className="py-3 px-4 font-bold">Lotería</th>
                      <th className="py-3 px-4 font-bold text-center">Aciertos</th>
                      <th className="py-3 px-4 font-bold text-right">Premio Pote</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-850' : 'divide-[#e8ecf4]'}`}>
                    {bancaConfig.dailyPotWinners.slice(0, 6).map((w) => (
                      <tr key={w.id} className={`${isDark ? 'hover:bg-slate-900/40' : 'hover:bg-white/80'} transition`}>
                        <td className={`py-3 px-4 font-medium ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>{w.date}</td>
                        <td className={`py-3 px-4 font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1.5`}>
                          <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{w.userName}</span>
                        </td>
                        <td className={`py-3 px-4 font-mono font-bold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>{w.ticketId}</td>
                        <td className={`py-3 px-4 ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>{w.lotteryName}</td>
                        <td className="py-3 px-4 text-center">
                          <span className={`${isDark ? 'bg-amber-500/10 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-800 border-amber-200'} border px-2 py-0.5 rounded-md font-extrabold text-[11px]`}>
                            {w.hitsCount} / {w.totalDraws}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-black text-right text-emerald-600 dark:text-emerald-400 text-sm">
                          Bs. {w.amountWon.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className={`${isDark ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-[#f8fafc] border-[#e8ecf4] text-[#64748b]'} border rounded-2xl p-6 text-center text-xs`}>
              No se han registrado ganadores del pote diario en esta sesión.
            </div>
          )}
        </div>

      </div>

      {/* Save Button Floating Bar */}
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={handleSaveBancaSettings}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-8 py-3 rounded-2xl text-sm transition shadow-xl shadow-emerald-500/20 flex items-center gap-2"
        >
          <Check className="w-5 h-5" />
          Guardar Configuración de Banca
        </button>
      </div>

      {/* Inject Funds Modal */}
      {showInjectModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-2xl'} border rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4`}>
            <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base flex items-center gap-2`}>
              <Plus className="w-5 h-5 text-amber-500" />
              Inyectar Saldo Extra al Pote Diario
            </h4>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Agrega una bonificación o fondo promocional adicional al pozo acumulado del día.
            </p>

            <div className="space-y-2">
              <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>Monto a Inyectar (Bs.):</label>
              <input
                type="number"
                value={extraPotInput}
                onChange={(e) => setExtraPotInput(e.target.value)}
                className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f8fafc] border-[#e8ecf4] text-[#182238]'} border rounded-xl px-3 py-2.5 text-base font-black focus:outline-none focus:border-amber-500`}
                placeholder="200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInjectModal(false)}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'}`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleInjectPotFunds}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-5 py-2 rounded-xl text-xs transition shadow-lg shadow-amber-500/20"
              >
                Confirmar Inyección
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Pot Admin Password Validation Modal */}
      {showResetPotModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-slate-900 border-amber-500/40' : 'bg-white border-amber-300 shadow-2xl'} border rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl ${isDark ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' : 'bg-amber-100 border-amber-300 text-amber-700'} border flex items-center justify-center shrink-0`}>
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                    Autorización para Reiniciar Pote
                  </h4>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                    Esta acción requiere validación con la clave del usuario Administrador.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetPotModal(false)}
                className={`p-1.5 rounded-xl transition ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Balance preview */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-3.5 space-y-2 text-xs`}>
              <div className="flex items-center justify-between">
                <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Saldo actual del Pote:</span>
                <span className={`font-black font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                  Bs. {currentPotBalance.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/40">
                <span className={isDark ? 'text-slate-300 font-bold' : 'text-[#182238] font-bold'}>Se reiniciará al monto base:</span>
                <span className="font-black font-mono text-emerald-500">
                  Bs. {potSeed.toFixed(2)}
                </span>
              </div>
            </div>

            {!hasConfiguredAdminKey && (
              <div className={`${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800'} border rounded-2xl p-3 text-xs flex items-start gap-2`}>
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <span>
                  Ningún usuario con rol <strong>Administrador</strong> tiene clave asignada. Configura la <strong>Clave de Acceso al Sistema</strong> de un Administrador en <strong>Ajustes → Gestión de Usuarios</strong> para habilitar el reinicio.
                </span>
              </div>
            )}

            <form onSubmit={handleConfirmResetPot} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className={`text-xs font-bold flex items-center justify-between ${isDark ? 'text-amber-400' : 'text-amber-800'}`}>
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    Clave del Usuario Administrador *
                  </span>
                </label>
                <div className="relative">
                  <input
                    type={showResetAdminPassword ? 'text' : 'password'}
                    autoFocus
                    disabled={!hasConfiguredAdminKey}
                    value={resetAdminPassword}
                    onChange={(e) => {
                      setResetAdminPassword(e.target.value);
                      if (resetAdminError) setResetAdminError('');
                    }}
                    placeholder="Ingresa la clave del Administrador..."
                    className={`w-full ${isDark ? 'bg-slate-950 border-amber-500/40 text-white placeholder:text-slate-600' : 'bg-white border-amber-400 text-[#182238] placeholder:text-slate-400'} border rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono font-bold focus:outline-none focus:border-amber-400 disabled:opacity-50`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetAdminPassword((prev) => !prev)}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg transition ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'}`}
                    title={showResetAdminPassword ? 'Ocultar clave' : 'Mostrar clave'}
                  >
                    {showResetAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {resetAdminError && (
                <div className="bg-red-500/15 border border-red-500/30 text-red-400 text-xs rounded-xl p-3 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{resetAdminError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetPotModal(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!hasConfiguredAdminKey || !resetAdminPassword.trim()}
                  className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black px-5 py-2 rounded-xl text-xs transition shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Validar y Reiniciar Pote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Award Winner Modal */}
      {showAwardModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-slate-900 border-amber-500/40' : 'bg-white border-amber-300 shadow-2xl'} border rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5`}>
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl ${isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' : 'bg-amber-100 border-amber-300 text-amber-700'} border flex items-center justify-center shrink-0`}>
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h4 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                  Adjudicar Pote Acumulativo Diario — Tripleta Millonaria
                </h4>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                  Premio exclusivo de <strong className={isDark ? 'text-amber-300' : 'text-amber-800'}>Tripleta Millonaria</strong>:{' '}
                  <strong className={`${isDark ? 'text-amber-400' : 'text-amber-700'} font-black`}>Bs. {currentPotBalance.toFixed(2)}</strong> por{' '}
                  {requiredHits} aciertos consecutivos desde los primeros sorteos del día en la misma lotería.
                </p>
              </div>
            </div>

            {qualifyingTripletaPotWinners.length > 0 && (
              <div className={`${isDark ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'} border rounded-2xl p-3 space-y-2`}>
                <div className={`text-[11px] font-black uppercase tracking-wider ${isDark ? 'text-emerald-400' : 'text-emerald-800'}`}>
                  Boletos de Tripleta Millonaria calificados hoy ({qualifyingTripletaPotWinners.length}):
                </div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {qualifyingTripletaPotWinners.map((ev) => (
                    <button
                      key={ev.ticket.id}
                      type="button"
                      onClick={() => {
                        setManualWinnerName(ev.ticket.userName);
                        setManualWinnerTicket(ev.ticket.id);
                        setManualWinnerLottery(ev.qualifyingLotteryName);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition ${
                        manualWinnerTicket === ev.ticket.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : isDark
                          ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-emerald-500/40'
                          : 'bg-white border-emerald-200 text-slate-800 hover:bg-emerald-50'
                      }`}
                    >
                      <div>
                        <span className="font-black">{ev.ticket.userName}</span>{' '}
                        <span className="font-mono text-amber-400">({ev.ticket.id})</span>
                      </div>
                      <span className="text-[10px] font-black text-emerald-400">
                        {ev.bestConsecutiveHits} consec. · {ev.qualifyingLotteryName}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`space-y-3 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4`}>
              <div className="space-y-1">
                <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>Nombre del Ganador (Tripleta Millonaria):</label>
                <input
                  type="text"
                  value={manualWinnerName}
                  onChange={(e) => setManualWinnerName(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500`}
                />
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>Código de Boleto de Tripleta:</label>
                <input
                  type="text"
                  value={manualWinnerTicket}
                  onChange={(e) => setManualWinnerTicket(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500`}
                />
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>Lotería Única de los Aciertos Consecutivos:</label>
                <select
                  value={manualWinnerLottery}
                  onChange={(e) => setManualWinnerLottery(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500`}
                >
                  {lotteries.map((lot) => (
                    <option key={lot.id} value={lot.name}>
                      {lot.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAwardModal(false)}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'}`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleAwardDailyPot}
                className="bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs transition shadow-xl shadow-amber-500/30 flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                Confirmar y Adjudicar Pote
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
