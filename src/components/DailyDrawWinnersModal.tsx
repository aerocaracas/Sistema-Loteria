import React, { useState } from 'react';
import { Animalito, Draw, Lottery, Ticket, User } from '../types';
import { OFFICIAL_ANIMALITOS, OFFICIAL_LOTTERIES } from '../data/animalitos';
import {
  normalizeAnimalNumber,
  normalizeDateToYYYYMMDD,
  normalizeDrawTime,
  resolveTicketsWithDraws,
} from '../utils/ticketUtils';
import { 
  Trophy, 
  X, 
  Search, 
  Clock, 
  CheckCircle2, 
  Sparkles, 
  RotateCcw, 
  Dices, 
  Flame, 
  Calendar,
  AlertCircle,
  Building2,
  Check,
  Zap,
  Users
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DailyDrawWinnersModalProps {
  isOpen: boolean;
  onClose: () => void;
  draws: Draw[];
  onUpdateDraws: (draws: Draw[]) => void;
  lotteries?: Lottery[];
  tickets: Ticket[];
  onUpdateTickets: (tickets: Ticket[]) => void;
  currentUser: User;
  onUserUpdate: (user: User) => void;
  players?: User[];
  onUpdatePlayers?: (players: User[]) => void;
  onAddHistoryLog?: (log: any) => void;
  onOpenWheelModal?: (draw: Draw) => void;
  theme?: 'dark' | 'light';
}

export const DailyDrawWinnersModal: React.FC<DailyDrawWinnersModalProps> = ({
  isOpen,
  onClose,
  draws,
  onUpdateDraws,
  lotteries,
  tickets,
  onUpdateTickets,
  currentUser,
  onUserUpdate,
  players = [],
  onUpdatePlayers,
  onAddHistoryLog,
  onOpenWheelModal,
  theme = 'dark',
}) => {
  const isDark = theme !== 'light';
  const availableLotteries = lotteries && lotteries.length > 0 ? lotteries : OFFICIAL_LOTTERIES;
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedLotteryId, setSelectedLotteryId] = useState<string>(availableLotteries[0]?.id || 'lotto-activo');
  
  // Selection picker state
  const [activePickingDraw, setActivePickingDraw] = useState<{
    lotteryId: string;
    lotteryName: string;
    time: string;
    date: string;
    drawId?: string;
  } | null>(null);

  const [animalSearch, setAnimalSearch] = useState<string>('');
  const [quickNumberInput, setQuickNumberInput] = useState<{ [key: string]: string }>({});
  const [successToast, setSuccessToast] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentLottery = availableLotteries.find((l) => l.id === selectedLotteryId) || availableLotteries[0];

  // Helper to find draw by lottery, time, and date
  const findDraw = (lotteryId: string, time: string, date: string): Draw | undefined => {
    return draws.find(
      (d) =>
        d.lotteryId === lotteryId &&
        d.time.trim().toUpperCase() === time.trim().toUpperCase() &&
        d.date === date
    );
  };

  const getDrawKey = (lotteryId: string, time: string, date: string) => `${lotteryId}__${time}__${date}`;

  // Execute or update draw winner
  const handleSetWinner = (lottery: Lottery, time: string, date: string, winningAnimal: Animalito) => {
    const existingDraw = findDraw(lottery.id, time, date);
    const drawId = existingDraw ? existingDraw.id : `draw_${lottery.id}_${time.replace(/[\s:]/g, '')}_${date.replace(/-/g, '')}`;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const normDate = normalizeDateToYYYYMMDD(date);
    const normTargetTime = normalizeDrawTime(time);
    const normWinNum = normalizeAnimalNumber(winningAnimal.number);

    // 1. Update/create draw object first so ticket reconciliation has the latest draws
    let updatedDraws: Draw[];
    if (existingDraw) {
      updatedDraws = draws.map((d) =>
        d.id === existingDraw.id
          ? {
              ...d,
              status: 'drawn' as const,
              winningAnimal,
              drawnAt: timestamp,
            }
          : d
      );
    } else {
      const newDraw: Draw = {
        id: drawId,
        lotteryId: lottery.id,
        lotteryName: lottery.name,
        date,
        time,
        status: 'drawn',
        winningAnimal,
        drawnAt: timestamp,
        totalBetsAmount: 0,
        totalPayoutAmount: 0,
      };
      updatedDraws = [...draws, newDraw];
    }

    // 2. Calculate matching tickets and total payout
    let winningTicketsCount = 0;
    let totalPayout = 0;
    const userPayoutDeltaMap: { [userId: string]: number } = {};

    const updatedTickets = tickets.map((t) => {
      const isTripleta = t.betType === 'tripleta' && !!t.tripletaLotteries && t.tripletaLotteries.length > 0;
      const isMatchingLottery = isTripleta
        ? t.tripletaLotteries!.some((tl) => tl.lotteryId === lottery.id)
        : (t.lotteryId === lottery.id || t.lotteryName === lottery.name);
      const tNormDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
      const isMatchingDate = tNormDate === normDate;

      if (!isMatchingLottery || !isMatchingDate) return t;

      let ticketWonInThisDraw = false;
      let ticketPayoutForThisDraw = 0;

      if (isTripleta) {
        if (t.status === 'won') return t;

        const all3Matched = t.tripletaLotteries!.every((tripLot) => {
          return updatedDraws.some(
            (d) =>
              d.lotteryId === tripLot.lotteryId &&
              normalizeDateToYYYYMMDD(d.date) === normDate &&
              d.winningAnimal &&
              tripLot.animals.some(
                (a) => normalizeAnimalNumber(a.number) === normalizeAnimalNumber(d.winningAnimal?.number)
              )
          );
        });

        if (all3Matched) {
          ticketWonInThisDraw = true;
          ticketPayoutForThisDraw = t.potentialWin || (t.totalAmount * (lottery.payoutMultiplierTripleta || 1000));
        }
      } else {
        if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
          const hourGroup = t.hoursBreakdown.find((h) => normalizeDrawTime(h.drawTime) === normTargetTime);
          if (hourGroup) {
            const winningHourItems = hourGroup.items.filter(
              (item) => normalizeAnimalNumber(item.animal.number) === normWinNum
            );
            if (winningHourItems.length > 0) {
              ticketWonInThisDraw = true;
              winningHourItems.forEach((item) => {
                ticketPayoutForThisDraw += item.amount * (item.multiplier || lottery.payoutMultiplierSingle || 30);
              });
            }
          }
        } else {
          const matchingItems = t.items.filter((item) => {
            const itemHour = item.drawTime || t.drawTime;
            const normItemHour = normalizeDrawTime(itemHour);
            const matchesHour =
              !itemHour ||
              normItemHour === 'TODOS' ||
              normItemHour === normTargetTime;
            return matchesHour && normalizeAnimalNumber(item.animal.number) === normWinNum;
          });

          if (matchingItems.length > 0) {
            ticketWonInThisDraw = true;
            matchingItems.forEach((item) => {
              ticketPayoutForThisDraw += item.amount * (item.multiplier || lottery.payoutMultiplierSingle || 30);
            });
          }
        }
      }

      if (ticketWonInThisDraw) {
        winningTicketsCount++;
        totalPayout += ticketPayoutForThisDraw;
        userPayoutDeltaMap[t.userId] = (userPayoutDeltaMap[t.userId] || 0) + ticketPayoutForThisDraw;

        return {
          ...t,
          status: 'won' as const,
          actualPayout: (t.actualPayout || 0) + ticketPayoutForThisDraw,
          payoutStatus: 'unpaid' as const,
        };
      }

      return t;
    });

    // Update totalPayoutAmount on the target draw
    updatedDraws = updatedDraws.map((d) =>
      d.id === drawId ? { ...d, totalPayoutAmount: totalPayout } : d
    );

    // Reconcile all tickets against updatedDraws (marking finished 0-hit tickets as 'lost' and reverting edited draws)
    const reconciledTickets = resolveTicketsWithDraws(updatedTickets, updatedDraws);

    onUpdateTickets(reconciledTickets);
    onUpdateDraws(updatedDraws);

    // 3. Update player balances if any won
    if (Object.keys(userPayoutDeltaMap).length > 0) {
      if (userPayoutDeltaMap[currentUser.id]) {
        onUserUpdate({
          ...currentUser,
          balance: currentUser.balance + userPayoutDeltaMap[currentUser.id],
          totalWins: (currentUser.totalWins || 0) + 1,
        });
      }

      if (onUpdatePlayers && players.length > 0) {
        const updatedPlayersList = players.map((p) => {
          if (userPayoutDeltaMap[p.id]) {
            return {
              ...p,
              balance: p.balance + userPayoutDeltaMap[p.id],
              totalWins: (p.totalWins || 0) + 1,
            };
          }
          return p;
        });
        onUpdatePlayers(updatedPlayersList);
      }
    }

    // 4. Log history entry
    if (onAddHistoryLog) {
      onAddHistoryLog({
        title: 'Ganador de Sorteo Registrado',
        category: 'sorteo',
        user: currentUser.name,
        amount: totalPayout,
        description: `${lottery.name} (${time} - ${date}) | Ganador: #${winningAnimal.number} ${winningAnimal.name} ${winningAnimal.emoji} | ${winningTicketsCount} boletos premiados (Bs. ${totalPayout.toFixed(2)})`,
        type: 'success',
      });
    }

    // 5. Trigger confetti celebration
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // benign
    }

    setSuccessToast(`¡Ganador #${winningAnimal.number} ${winningAnimal.name} registrado para ${lottery.name} (${time})!`);
    setTimeout(() => setSuccessToast(null), 3500);
    setActivePickingDraw(null);
  };

  const handleClearDrawWinner = (lotteryId: string, time: string, date: string) => {
    const existingDraw = findDraw(lotteryId, time, date);
    if (!existingDraw) return;

    onUpdateDraws(
      draws.map((d) =>
        d.id === existingDraw.id
          ? {
              ...d,
              status: 'scheduled' as const,
              winningAnimal: undefined,
              drawnAt: undefined,
            }
          : d
      )
    );

    if (onAddHistoryLog) {
      onAddHistoryLog({
        title: 'Resultado de Sorteo Anulado',
        category: 'sorteo',
        user: currentUser.name,
        description: `Se anuló el ganador registrado para ${existingDraw.lotteryName} (${time} - ${date})`,
        type: 'warning',
      });
    }

    setSuccessToast(`Resultado anulado para ${existingDraw.lotteryName} (${time})`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleQuickSubmitNumber = (lottery: Lottery, time: string, date: string) => {
    const key = getDrawKey(lottery.id, time, date);
    const numInput = (quickNumberInput[key] || '').trim();
    if (!numInput) return;

    // Normalize: e.g. '00', '0', '1', '01', etc.
    let matchedAnimal = OFFICIAL_ANIMALITOS.find((a) => a.number.toLowerCase() === numInput.toLowerCase());
    if (!matchedAnimal && !isNaN(Number(numInput))) {
      const parsed = Number(numInput);
      const strPadded = parsed < 10 && numInput.length > 1 ? `0${parsed}` : `${parsed}`;
      matchedAnimal = OFFICIAL_ANIMALITOS.find((a) => a.number === strPadded || a.number === `${parsed}`);
    }

    if (!matchedAnimal) {
      alert(`No se encontró ningún animalito con el número "${numInput}". Ingresa un número del 0 al 36 o 00.`);
      return;
    }

    handleSetWinner(lottery, time, date, matchedAnimal);
    setQuickNumberInput((prev) => ({ ...prev, [key]: '' }));
  };

  const filteredAnimalitos = OFFICIAL_ANIMALITOS.filter(
    (a) =>
      a.name.toLowerCase().includes(animalSearch.toLowerCase()) ||
      a.number.includes(animalSearch) ||
      a.group.toLowerCase().includes(animalSearch.toLowerCase())
  );

  // Calculate statistics for the selected lottery and date
  const totalScheduleHours = currentLottery.scheduleHours.length;
  const completedDrawsCount = currentLottery.scheduleHours.filter(
    (h) => !!findDraw(currentLottery.id, h, selectedDate)?.winningAnimal
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className={`${
        isDark 
          ? 'bg-slate-900 border-slate-800 shadow-2xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border w-full max-w-5xl rounded-3xl overflow-hidden my-auto flex flex-col max-h-[92vh] transition-colors`}>
        
        {/* Header */}
        <div className={`${
          isDark 
            ? 'bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/50 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4]'
        } p-4 sm:p-6 border-b flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                  Ingresar Ganador por Sorteo del Día
                </h2>
                <span className="bg-amber-500/20 text-amber-500 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  Resultados Oficiales
                </span>
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                Carga el número y animalito ganador para cada sorteo ejecutado. Los boletos y premios se liquidan automáticamente.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-2xl ${
              isDark ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-white border border-[#e8ecf4] text-slate-500 hover:text-slate-800 hover:bg-slate-100 shadow-sm'
            } transition`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success notification toast */}
        {successToast && (
          <div className="bg-emerald-500/15 border-y border-emerald-500/30 px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-emerald-300 animate-pulse">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{successToast}</span>
            </div>
            <button onClick={() => setSuccessToast(null)} className="text-emerald-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Date & Lottery Switcher Controls */}
        <div className={`${
          isDark 
            ? 'bg-slate-950 border-slate-800/80' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4]'
        } p-4 border-b space-y-3 shrink-0`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            
            {/* Date Picker */}
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center gap-1.5`}>
                <Calendar className="w-4 h-4 text-amber-400" />
                Fecha del Sorteo:
              </span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`${
                  isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'
                } border focus:border-amber-500 rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-none`}
              />
              {selectedDate === todayStr && (
                <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-500/30">
                  HOY
                </span>
              )}
            </div>

            {/* Completion Summary */}
            <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
              <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border px-3 py-1.5 rounded-xl flex items-center gap-2`}>
                <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Progreso del día:</span>
                <span className="font-mono font-black text-amber-500">
                  {completedDrawsCount} de {totalScheduleHours} Sorteos
                </span>
                <div className={`w-16 ${isDark ? 'bg-slate-800' : 'bg-[#e8ecf4]'} h-2 rounded-full overflow-hidden`}>
                  <div
                    className="bg-amber-400 h-full transition-all duration-500"
                    style={{ width: `${(completedDrawsCount / Math.max(totalScheduleHours, 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>

          </div>

          {/* Lottery Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {availableLotteries.map((lotto) => {
              const isSelected = selectedLotteryId === lotto.id;
              const lottoCompletedCount = lotto.scheduleHours.filter(
                (h) => !!findDraw(lotto.id, h, selectedDate)?.winningAnimal
              ).length;

              return (
                <button
                  key={lotto.id}
                  type="button"
                  onClick={() => setSelectedLotteryId(lotto.id)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition flex items-center gap-2 shrink-0 border ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-black ring-1 ring-amber-400/50'
                      : isDark 
                        ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700' 
                        : 'bg-white text-[#182238] border-[#e8ecf4] hover:border-amber-300 shadow-sm'
                  }`}
                >
                  <span className="text-base">{lotto.logo}</span>
                  <span>{lotto.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold ${
                      isSelected
                        ? 'bg-slate-950 text-amber-400'
                        : lottoCompletedCount > 0
                        ? 'bg-amber-500/20 text-amber-500'
                        : isDark ? 'bg-slate-800 text-slate-500' : 'bg-[#f1f5f9] text-[#64748b]'
                    }`}
                  >
                    {lottoCompletedCount}/{lotto.scheduleHours.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* Active Lottery Title Banner */}
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} pb-3`}>
            <div>
              <h3 className={`font-extrabold text-base flex items-center gap-2 ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                <span>{currentLottery.logo}</span>
                <span>Horarios Programados para {currentLottery.name}</span>
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Selecciona el animalito ganador para cada hora o escribe directamente su número para guardarlo.
              </p>
            </div>
            <span className={`text-xs ${isDark ? 'text-slate-400 bg-slate-950 border-slate-800' : 'text-[#64748b] bg-white border-[#e8ecf4] shadow-sm'} font-semibold px-3 py-1.5 rounded-xl border self-start sm:self-auto`}>
              Multiplicador: <strong className="text-amber-500">{currentLottery.payoutMultiplierSingle}x</strong>
            </span>
          </div>

          {/* Draws Grid for Selected Lottery */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentLottery.scheduleHours.map((timeStr) => {
              const drawKey = getDrawKey(currentLottery.id, timeStr, selectedDate);
              const existingDraw = findDraw(currentLottery.id, timeStr, selectedDate);
              const winner = existingDraw?.winningAnimal;
              const isFinished = !!winner;

              // Matching tickets count for this hour
              const matchingTicketsCount = tickets.filter((t) => {
                const isMatchingLottery = t.lotteryId === currentLottery.id || t.lotteryName === currentLottery.name;
                const isMatchingDate = t.drawDate === selectedDate || (t.createdAt && t.createdAt.startsWith(selectedDate));
                if (!isMatchingLottery || !isMatchingDate) return false;
                return t.items.some((item) => (item.drawTime || t.drawTime)?.includes(timeStr) || t.drawTime === timeStr);
              }).length;

              return (
                <div
                  key={timeStr}
                  className={`rounded-2xl border p-4 transition-all flex flex-col justify-between relative overflow-hidden ${
                    isFinished
                      ? isDark 
                        ? 'bg-gradient-to-br from-slate-900 to-amber-950/20 border-amber-500/40 shadow-lg shadow-amber-500/5' 
                        : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-amber-500/60 shadow-md'
                      : isDark 
                        ? 'bg-slate-950 border-slate-800 hover:border-slate-700' 
                        : 'bg-white border-[#e8ecf4] hover:border-amber-300 shadow-sm'
                  }`}
                >
                  {/* Top Bar: Time & Status */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-xl ${isFinished ? 'bg-amber-500/20 text-amber-500' : isDark ? 'bg-slate-900 text-slate-400' : 'bg-[#f1f5f9] text-[#64748b]'}`}>
                        <Clock className="w-4 h-4" />
                      </div>
                      <span className={`font-mono font-black text-sm sm:text-base ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                        {timeStr}
                      </span>
                    </div>

                    {isFinished ? (
                      <span className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Ganador Cargado
                      </span>
                    ) : (
                      <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        Pendiente
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  {isFinished && winner ? (
                    <div className="space-y-3 my-2">
                      {/* Winning Animal Banner */}
                      <div className={`${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-2xl p-3.5 flex items-center justify-between gap-3`}>
                        <div className="flex items-center gap-3">
                          <div
                            className="w-12 h-12 rounded-xl text-white font-black text-lg flex items-center justify-center shadow-md shrink-0"
                            style={{ backgroundColor: winner.color }}
                          >
                            {winner.number}
                          </div>
                          <div>
                            <div className={`text-sm font-extrabold flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                              <span>{winner.emoji}</span>
                              <span>{winner.name}</span>
                            </div>
                            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                              Grupo: <span className={`font-semibold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>{winner.group}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} font-bold uppercase`}>Premios Pagados</div>
                          <div className="text-xs font-black text-amber-500">
                            Bs. {(existingDraw.totalPayoutAmount || 0).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons when finished */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePickingDraw({
                              lotteryId: currentLottery.id,
                              lotteryName: currentLottery.name,
                              time: timeStr,
                              date: selectedDate,
                              drawId: existingDraw.id,
                            });
                          }}
                          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-500 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 flex-1 justify-center"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Cambiar Ganador</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleClearDrawWinner(currentLottery.id, timeStr, selectedDate)}
                          className="text-xs font-bold text-red-500 hover:text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-2.5 py-1.5 rounded-xl transition"
                          title="Anular / Limpiar resultado"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 my-2">
                      <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center justify-between`}>
                        <span>Jugadas registradas hoy:</span>
                        <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{matchingTicketsCount} boletos</span>
                      </div>

                      {/* Quick direct number input */}
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            placeholder="Número (0-36, 00)..."
                            value={quickNumberInput[drawKey] || ''}
                            onChange={(e) =>
                              setQuickNumberInput((prev) => ({ ...prev, [drawKey]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleQuickSubmitNumber(currentLottery, timeStr, selectedDate);
                              }
                            }}
                            className={`w-full ${
                              isDark ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-600' : 'bg-white border-[#e8ecf4] text-[#182238] placeholder:text-[#94a3b8] shadow-sm'
                            } border focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none`}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleQuickSubmitNumber(currentLottery, timeStr, selectedDate)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-2 rounded-xl text-xs transition shrink-0 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Guardar</span>
                        </button>
                      </div>

                      {/* Visual selector & live roulette button */}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePickingDraw({
                              lotteryId: currentLottery.id,
                              lotteryName: currentLottery.name,
                              time: timeStr,
                              date: selectedDate,
                              drawId: existingDraw?.id,
                            });
                          }}
                          className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2 px-3 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/10"
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Elegir del Catálogo</span>
                        </button>

                        {onOpenWheelModal && (
                          <button
                            type="button"
                            onClick={() => {
                              const d: Draw = existingDraw || {
                                id: `draw_${currentLottery.id}_${timeStr.replace(/[\s:]/g, '')}`,
                                lotteryId: currentLottery.id,
                                lotteryName: currentLottery.name,
                                date: selectedDate,
                                time: timeStr,
                                status: 'scheduled',
                                totalBetsAmount: 0,
                                totalPayoutAmount: 0,
                              };
                              onOpenWheelModal(d);
                            }}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-400 border border-slate-800 transition"
                            title="Sortear con Ruleta en Vivo"
                          >
                            <Dices className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>

        </div>

        {/* Footer */}
        <div className={`${
          isDark 
            ? 'bg-slate-950 border-slate-800' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4]'
        } p-4 border-t flex items-center justify-between shrink-0`}>
          <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>
            Los resultados registrados se reflejan de inmediato en el historial de apuestas y reportes de la banca.
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`px-6 py-2.5 rounded-2xl ${
              isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-white border border-[#e8ecf4] hover:bg-slate-100 text-[#182238] shadow-sm'
            } font-bold text-xs transition`}
          >
            Cerrar
          </button>
        </div>

      </div>

      {/* Submodal: Interactive Animalito Picker Grid */}
      {activePickingDraw && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className={`${
            isDark 
              ? 'bg-slate-900 border-slate-800 shadow-2xl' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border w-full max-w-3xl rounded-3xl overflow-hidden flex flex-col max-h-[88vh] transition-colors`}>
            
            {/* Submodal Header */}
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-white text-sm">
                    Seleccionar Animalito Ganador ({activePickingDraw.lotteryName} • {activePickingDraw.time})
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Haz clic en el animalito oficial para registrarlo como el ganador de las {activePickingDraw.time}.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActivePickingDraw(null)}
                className="p-1.5 rounded-xl bg-slate-900 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-3 bg-slate-950/60 border-b border-slate-800 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar por número o nombre (ej: 10, Tigre, 00)..."
                  value={animalSearch}
                  onChange={(e) => setAnimalSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-xs font-bold text-white focus:outline-none"
                  autoFocus
                />
              </div>
            </div>

            {/* Animalitos Grid */}
            <div className="p-4 overflow-y-auto flex-1 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {filteredAnimalitos.map((animal) => (
                <button
                  key={animal.id}
                  type="button"
                  onClick={() => {
                    const lotto = availableLotteries.find((l) => l.id === activePickingDraw.lotteryId) || currentLottery;
                    handleSetWinner(lotto, activePickingDraw.time, activePickingDraw.date, animal);
                  }}
                  className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500 hover:bg-slate-850 transition text-center flex flex-col items-center justify-between gap-1 group shadow-sm hover:scale-[1.03]"
                >
                  <div
                    className="w-8 h-8 rounded-lg text-white font-black text-xs flex items-center justify-center shadow-sm"
                    style={{ backgroundColor: animal.color }}
                  >
                    {animal.number}
                  </div>
                  <span className="text-2xl group-hover:scale-110 transition-transform">{animal.emoji}</span>
                  <div className="text-[11px] font-bold text-slate-200 line-clamp-1 group-hover:text-amber-300">
                    {animal.name}
                  </div>
                </button>
              ))}
            </div>

            {/* Submodal Footer */}
            <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setActivePickingDraw(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
              >
                Cancelar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
