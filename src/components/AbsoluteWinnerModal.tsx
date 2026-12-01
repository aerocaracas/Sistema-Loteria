import React, { useState, useMemo } from 'react';
import { Ticket, Draw, User, BancaConfig, BetItem, DailyPotWinner, HistoryLogEntry } from '../types';
import { OFFICIAL_LOTTERIES } from '../data/animalitos';
import { 
  Trophy, 
  Award, 
  Crown, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Users, 
  DollarSign, 
  Share2, 
  Sparkles, 
  Flame, 
  AlertCircle, 
  Copy, 
  Check, 
  X, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Target
} from 'lucide-react';

interface AbsoluteWinnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: 'dark' | 'light';
  tickets: Ticket[];
  draws?: Draw[];
  bancaConfig?: BancaConfig;
  currentUser: User;
  players?: User[];
  onUserUpdate?: (user: User) => void;
  onUpdatePlayers?: (players: User[]) => void;
  onUpdateTickets?: (tickets: Ticket[]) => void;
  onUpdateBancaConfig?: (config: BancaConfig) => void;
  onAddHistoryLog?: (entry: Omit<HistoryLogEntry, 'id' | 'timestamp'>) => void;
  moduleMode?: 'polla' | 'loteria' | 'all';
}

export interface TicketAnalysis {
  ticket: Ticket;
  hitsCount: number;
  totalPicks: number;
  hitPercentage: number;
  evaluatedPicks: {
    item: BetItem;
    drawTime: string;
    isHit: boolean;
    isDrawn: boolean;
    winningNumber?: string;
    winningAnimalName?: string;
  }[];
}

export const AbsoluteWinnerModal: React.FC<AbsoluteWinnerModalProps> = ({
  isOpen,
  onClose,
  theme = 'dark',
  tickets,
  draws = [],
  bancaConfig,
  currentUser,
  players = [],
  onUserUpdate,
  onUpdatePlayers,
  onUpdateTickets,
  onUpdateBancaConfig,
  onAddHistoryLog,
  moduleMode,
}) => {
  const isDark = theme === 'dark';
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Available dates from tickets
  const availableDates = useMemo(() => {
    const dates = Array.from(
      new Set(
        tickets
          .map((t) => t.drawDate || (t.createdAt ? t.createdAt.split(' ')[0] : ''))
          .filter(Boolean)
      )
    ).sort().reverse();
    return dates.length > 0 ? dates : [todayStr];
  }, [tickets, todayStr]);

  const [selectedDate, setSelectedDate] = useState<string>(availableDates[0] || todayStr);
  const [selectedDrawTime, setSelectedDrawTime] = useState<string>('all');
  const [selectedLotteryId, setSelectedLotteryId] = useState<string>('all');
  const [filterGameType, setFilterGameType] = useState<'all' | 'polla' | 'loteria'>(
    moduleMode === 'loteria' ? 'loteria' : 'polla'
  );
  const [copiedText, setCopiedText] = useState(false);
  const [awardedSuccess, setAwardedSuccess] = useState<string | null>(null);

  const activeGameType = moduleMode && moduleMode !== 'all' ? moduleMode : filterGameType;

  // Available lotteries list
  const availableLotteries = useMemo(() => {
    const map = new Map<string, string>();
    tickets.forEach((t) => {
      if (t.lotteryId && t.lotteryName) {
        map.set(t.lotteryId, t.lotteryName);
      }
    });
    OFFICIAL_LOTTERIES.forEach((l) => {
      if (!map.has(l.id)) {
        map.set(l.id, l.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [tickets]);

  // Helper: check if ticket is polla
  const isPollaTicket = (t: Ticket) => 
    t.gameType === 'polla' || 
    (t.lotteryName && t.lotteryName.toLowerCase().includes('polla')) ||
    (t.drawTime && t.drawTime.toLowerCase().includes('polla'));

  // Filter tickets for the target date, lottery, and game type
  const targetTickets = useMemo(() => {
    return tickets.filter((t) => {
      const ticketDate = t.drawDate || (t.createdAt ? t.createdAt.split(' ')[0] : '');
      const matchDate = !selectedDate || ticketDate === selectedDate;
      if (!matchDate) return false;

      const matchLottery = 
        selectedLotteryId === 'all' || 
        t.lotteryId === selectedLotteryId || 
        (t.lotteryName && t.lotteryName.toLowerCase().includes(selectedLotteryId.toLowerCase()));
      if (!matchLottery) return false;

      if (activeGameType === 'polla') return isPollaTicket(t);
      if (activeGameType === 'loteria') return !isPollaTicket(t);
      return true;
    });
  }, [tickets, selectedDate, selectedLotteryId, activeGameType]);

  // Pot amount calculation based on specific draw time or full day bets minus house margin and daily pot fees
  const houseMarginPercent = bancaConfig?.houseMarginPercentage ?? 15;
  const dailyPotPercent = bancaConfig?.dailyPotPercentage ?? 5;
  const totalDiscountPercent = houseMarginPercent + dailyPotPercent;

  const dayBetVolume = useMemo(() => {
    return targetTickets.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
  }, [targetTickets]);

  // Gross played volume for the specific selected draw time (or all draws)
  const drawGrossVolume = useMemo(() => {
    if (selectedDrawTime === 'all') {
      return dayBetVolume;
    }
    let total = 0;
    targetTickets.forEach((t) => {
      if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
        t.hoursBreakdown.forEach((group) => {
          if (group.drawTime === selectedDrawTime) {
            group.items.forEach((item) => {
              total += item.amount || 0;
            });
          }
        });
      } else {
        const tTime = t.drawTime || 'Sorteo';
        if (tTime === selectedDrawTime || tTime.includes(selectedDrawTime)) {
          total += t.totalAmount || 0;
        }
      }
    });
    return total;
  }, [targetTickets, selectedDrawTime, dayBetVolume]);

  // Net real amount after deducting house margin % and daily pot % for that draw/day
  const drawNetVolume = useMemo(() => {
    if (drawGrossVolume > 0) {
      return Math.max(0, drawGrossVolume * (1 - totalDiscountPercent / 100));
    }
    return bancaConfig?.currentDailyPotBalance || 1000;
  }, [drawGrossVolume, totalDiscountPercent, bancaConfig]);

  // Draws executed for the selected date
  const targetDateDraws = useMemo(() => {
    return draws.filter((d) => !d.date || d.date === selectedDate);
  }, [draws, selectedDate]);

  const completedDraws = useMemo(() => {
    return targetDateDraws.filter((d) => d.status === 'drawn' || d.status === 'completed' || d.winningAnimal);
  }, [targetDateDraws]);

  // Evaluate hits for each ticket
  const analyzedTickets: TicketAnalysis[] = useMemo(() => {
    return targetTickets.map((ticket) => {
      const evaluatedPicks: TicketAnalysis['evaluatedPicks'] = [];
      let hitsCount = 0;
      const usedDrawIds = new Set<string>();

      let ticketItems: { item: any; drawTime?: string }[] = [];
      if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
        ticket.hoursBreakdown.forEach((group) => {
          if (group.items && group.items.length > 0) {
            group.items.forEach((item) => {
              ticketItems.push({ item, drawTime: group.drawTime });
            });
          }
        });
      } else if (ticket.items && ticket.items.length > 0) {
        ticketItems = ticket.items.map((item) => ({
          item,
          drawTime: item.drawTime || ticket.drawTime,
        }));
      }

      ticketItems.forEach(({ item, drawTime }) => {
        if (!item?.animal) return;

        const isAnimalMatch = (wAnimal: any) => {
          if (!wAnimal) return false;
          if (item.animal.id && wAnimal.id && item.animal.id === wAnimal.id) return true;
          const num1 = String(item.animal.number ?? '').trim();
          const num2 = String(wAnimal.number ?? '').trim();
          if (num1 && num2 && num1 === num2) return true;
          if (num1 && num2 && num1 !== '00' && num2 !== '00' && num1 !== '0' && num2 !== '0') {
            const p1 = parseInt(num1, 10);
            const p2 = parseInt(num2, 10);
            if (!isNaN(p1) && !isNaN(p2) && p1 === p2) return true;
          }
          if (item.animal.name && wAnimal.name && item.animal.name.toLowerCase().trim() === wAnimal.name.toLowerCase().trim()) return true;
          return false;
        };

        // 1. Try matching exact draw time
        let matchingDraw = completedDraws.find((d) => {
          if (!d.winningAnimal) return false;
          const drawKey = d.id || `${d.time}_${d.date || ''}`;
          if (usedDrawIds.has(drawKey)) return false;

          const dTime = (d.time || '').trim().toLowerCase();
          const iTime = (drawTime || '').trim().toLowerCase();
          const timeMatches = dTime && iTime && !iTime.startsWith('todos') && (dTime === iTime || dTime.includes(iTime));
          return timeMatches && isAnimalMatch(d.winningAnimal);
        });

        // 2. Fallback: match ANY unused completed draw of the day where winning animal matches
        if (!matchingDraw) {
          matchingDraw = completedDraws.find((d) => {
            if (!d.winningAnimal) return false;
            const drawKey = d.id || `${d.time}_${d.date || ''}`;
            if (usedDrawIds.has(drawKey)) return false;
            return isAnimalMatch(d.winningAnimal);
          });
        }

        const isHit = Boolean(matchingDraw && matchingDraw.winningAnimal);
        if (matchingDraw && matchingDraw.winningAnimal) {
          const drawKey = matchingDraw.id || `${matchingDraw.time}_${matchingDraw.date || ''}`;
          usedDrawIds.add(drawKey);
          hitsCount++;
        }

        evaluatedPicks.push({
          item,
          drawTime: drawTime || matchingDraw?.time || 'Sorteo',
          isHit,
          isDrawn: Boolean(matchingDraw),
          winningNumber: matchingDraw?.winningAnimal?.number,
          winningAnimalName: matchingDraw?.winningAnimal?.name,
        });
      });

      const totalPicks = Math.max(1, evaluatedPicks.length);
      const hitPercentage = Math.round((hitsCount / totalPicks) * 100);

      return {
        ticket,
        hitsCount,
        totalPicks,
        hitPercentage,
        evaluatedPicks,
      };
    }).sort((a, b) => {
      if (b.hitsCount !== a.hitsCount) return b.hitsCount - a.hitsCount;
      if (b.hitPercentage !== a.hitPercentage) return b.hitPercentage - a.hitPercentage;
      return b.ticket.totalAmount - a.ticket.totalAmount;
    });
  }, [targetTickets, targetDateDraws]);

  // Determine maximum hits
  const maxHits = analyzedTickets.length > 0 ? Math.max(...analyzedTickets.map((t) => t.hitsCount)) : 0;

  // Winning tickets for the selected draw time or overall top hits
  const winningTickets = useMemo(() => {
    if (analyzedTickets.length === 0) return [];

    if (selectedDrawTime === 'all') {
      if (maxHits === 0) return [];
      return analyzedTickets.filter((t) => t.hitsCount === maxHits);
    }

    // Filter tickets that hit the winning animal in that specific draw time
    return analyzedTickets.filter((t) =>
      t.evaluatedPicks.some((p) => p.drawTime === selectedDrawTime && p.isHit)
    );
  }, [selectedDrawTime, analyzedTickets, maxHits]);

  const isTie = winningTickets.length > 1;
  const prizePool = drawNetVolume;
  const prizePerWinner = winningTickets.length > 0 ? prizePool / winningTickets.length : 0;

  // Award prize officially
  const handleAwardPrize = () => {
    if (winningTickets.length === 0) return;

    let updatedUsersCount = 0;
    const winnerNames = winningTickets.map((w) => w.ticket.userName).join(', ');

    // 1. Credit balance to winners
    winningTickets.forEach((winner) => {
      const winnerUserId = winner.ticket.userId;
      const winnerName = winner.ticket.userName;

      if (winnerUserId === currentUser.id) {
        if (onUserUpdate) {
          onUserUpdate({
            ...currentUser,
            balance: currentUser.balance + prizePerWinner,
            totalWins: currentUser.totalWins + 1,
          });
        }
        updatedUsersCount++;
      } else if (players.length > 0 && onUpdatePlayers) {
        const targetPlayer = players.find((p) => p.id === winnerUserId || p.name.toLowerCase() === winnerName.toLowerCase());
        if (targetPlayer) {
          const updatedPlayers = players.map((p) =>
            p.id === targetPlayer.id
              ? { ...p, balance: p.balance + prizePerWinner, totalWins: p.totalWins + 1 }
              : p
          );
          onUpdatePlayers(updatedPlayers);
          updatedUsersCount++;
        }
      }
    });

    // 2. Mark tickets as won with awarded payout
    if (onUpdateTickets) {
      const winningTicketIds = new Set(winningTickets.map((w) => w.ticket.id));
      const updatedTickets = tickets.map((t) => {
        if (winningTicketIds.has(t.id)) {
          return {
            ...t,
            status: 'won' as const,
            actualPayout: prizePerWinner,
          };
        }
        return t;
      });
      onUpdateTickets(updatedTickets);
    }

    // 3. Register daily pot winners
    if (onUpdateBancaConfig && bancaConfig) {
      const newPotWinners: DailyPotWinner[] = winningTickets.map((w) => ({
        id: `pot-win-${w.ticket.id}-${Date.now()}`,
        userName: w.ticket.userName,
        ticketId: w.ticket.id,
        date: selectedDate,
        hitsCount: w.hitsCount,
        totalDraws: w.totalPicks,
        amountWon: prizePerWinner,
        lotteryName: w.ticket.lotteryName,
      }));

      onUpdateBancaConfig({
        ...bancaConfig,
        currentDailyPotBalance: bancaConfig.potInitialSeed || 0,
        dailyPotWinners: [...newPotWinners, ...(bancaConfig.dailyPotWinners || [])],
      });
    }

    // 4. Audit Log
    if (onAddHistoryLog) {
      onAddHistoryLog({
        title: '🏆 Adjudicación de Premio del Sorteo',
        category: 'banca',
        user: currentUser.name,
        amount: prizePool,
        description: `Se adjudicó el premio neto de la jugada (${selectedDrawTime === 'all' ? 'Jornada Completa' : `Sorteo ${selectedDrawTime}`}) de la fecha ${selectedDate}. Recaudación Bruta: Bs. ${drawGrossVolume.toFixed(2)} | Monto Neto Real (-${totalDiscountPercent}%): Bs. ${prizePool.toFixed(2)} entre ${winningTickets.length} ganador(es) (${winnerNames}) (Bs. ${prizePerWinner.toFixed(2)} c/u).`,
        type: 'success',
      });
    }

    setAwardedSuccess(`¡Premio de Bs. ${prizePool.toFixed(2)} (${selectedDrawTime === 'all' ? 'Jornada Completa' : `Sorteo ${selectedDrawTime}`}) adjudicado exitosamente a ${winnerNames}!`);
    setTimeout(() => setAwardedSuccess(null), 5000);
  };

  // WhatsApp formatted broadcast text
  const broadcastText = useMemo(() => {
    if (winningTickets.length === 0) {
      return `📢 *RESULTADOS DEL SORTEO (${selectedDrawTime === 'all' ? 'JORNADA COMPLETA' : selectedDrawTime})*\n📍 *Polla Flor de Margarita*\n📅 *Fecha:* ${selectedDate}\n\nLos sorteos están en desarrollo. ¡Mucha suerte a todos los participantes! 🎰`;
    }

    const winnerLines = winningTickets
      .map(
        (w, i) =>
          `🥇 *#${i + 1} ${w.ticket.userName}*\n🎟️ Ticket: \`${w.ticket.id}\`\n🎯 *Aciertos:* ${w.hitsCount} de ${w.totalPicks} sorteos (${w.hitPercentage}%)\n💰 *Premio Ganado:* Bs. ${prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })}`
      )
      .join('\n\n');

    return `🏆 *¡GANADOR(ES) DEL SORTEO DE LAS ${selectedDrawTime === 'all' ? 'JORNADA COMPLETA' : selectedDrawTime.toUpperCase()}!* 🏆\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `📍 *Polla Flor de Margarita*\n` +
      `📅 *Fecha de la Jugada:* ${selectedDate}\n` +
      `🕒 *Hora del Sorteo:* ${selectedDrawTime === 'all' ? 'Todos los Sorteos del Día' : selectedDrawTime}\n` +
      `💵 *Recaudación Bruta del Sorteo:* Bs. ${drawGrossVolume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}\n` +
      `💰 *Monto Neto Real A Repartir (-${totalDiscountPercent}%):* Bs. ${prizePool.toLocaleString('es-VE', { minimumFractionDigits: 2 })}\n` +
      `👥 *Ganadores:* ${winningTickets.length} ${isTie ? '(Empate)' : '(Ganador Único)'}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${winnerLines}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `🎉 *¡Felicitaciones a los ganadores!* Pueden verificar su ticket oficial con código de seguridad en taquilla. 🎰🔥`;
  }, [winningTickets, selectedDate, selectedDrawTime, drawGrossVolume, totalDiscountPercent, prizePool, isTie, prizePerWinner]);

  const handleCopyWhatsApp = () => {
    navigator.clipboard.writeText(broadcastText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleOpenWhatsAppWeb = () => {
    const encoded = encodeURIComponent(broadcastText);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  if (!isOpen) return null;

  return (
    <div id="absolute-winner-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div 
        id="absolute-winner-modal-dialog" 
        className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 text-white shadow-2xl' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_24px_rgba(112,144,176,0.15)] text-[#182238]'
        } border rounded-3xl max-w-4xl w-full p-6 sm:p-8 space-y-6 relative my-8 max-h-[90vh] overflow-y-auto transition-colors`}
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-5 right-5 p-2 rounded-xl transition ${
            isDark 
              ? 'text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800' 
              : 'text-[#64748b] hover:text-[#182238] bg-white border border-[#e8ecf4] hover:bg-slate-100 shadow-sm'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pr-10">
          <div className={`p-3 rounded-2xl border ${
            isDark 
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' 
              : 'bg-gradient-to-br from-amber-50 to-yellow-100/80 border-amber-200 text-amber-700 shadow-sm'
          }`}>
            <Trophy className="w-8 h-8 fill-amber-400/20" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                {moduleMode === 'loteria' 
                  ? 'Ganador Absoluto — Loterías y Apuestas' 
                  : moduleMode === 'polla' 
                  ? 'Ganador Absoluto — Polla Millonaria' 
                  : 'Ganador Absoluto del Día'}
              </h2>
              <span className="bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-sm">
                🏆 MÁXIMOS ACIERTOS
              </span>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
              {moduleMode === 'loteria'
                ? 'Evaluación independiente de boletos del Módulo Loterías y Apuestas para identificar los mayores aciertos del día.'
                : moduleMode === 'polla'
                ? 'Evaluación independiente de boletos de la Polla Millonaria para determinar el ganador absoluto del pote acumulado.'
                : 'Identifica el ticket o tickets que más acertaron en la jornada. Si hay más de un ganador, el premio de la polla se divide en partes iguales.'}
            </p>
          </div>
        </div>

        {/* Toast Alert */}
        {awardedSuccess && (
          <div className="bg-emerald-500 text-slate-950 px-4 py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20 animate-pulse">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{awardedSuccess}</span>
          </div>
        )}

        {/* Date & Filter Bar */}
        <div className={`${
          isDark 
            ? 'bg-slate-950/80 border-slate-800' 
            : 'bg-white border-[#e8ecf4] shadow-sm'
        } border rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3`}>
          <div>
            <label className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider block mb-1`}>
              🎰 Lotería del Día
            </label>
            <select
              value={selectedLotteryId}
              onChange={(e) => setSelectedLotteryId(e.target.value)}
              className={`w-full ${
                isDark 
                  ? 'bg-slate-900 border-slate-700 text-white' 
                  : 'bg-[#f8fafc] border-[#e8ecf4] text-[#182238]'
              } border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500`}
            >
              <option value="all">Todas las Loterías ({availableLotteries.length})</option>
              {availableLotteries.map((lotto) => (
                <option key={lotto.id} value={lotto.id}>
                  {lotto.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider block mb-1`}>
              📅 Fecha de la Jugada
            </label>
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className={`w-full ${
                isDark 
                  ? 'bg-slate-900 border-slate-700 text-white' 
                  : 'bg-[#f8fafc] border-[#e8ecf4] text-[#182238]'
              } border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500`}
            >
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {d} {d === todayStr ? '(Hoy)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider block mb-1`}>
              🕒 Hora / Sorteo Específico
            </label>
            <select
              value={selectedDrawTime}
              onChange={(e) => setSelectedDrawTime(e.target.value)}
              className={`w-full ${
                isDark 
                  ? 'bg-slate-900 border-slate-700 text-white' 
                  : 'bg-[#f8fafc] border-[#e8ecf4] text-[#182238]'
              } border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500`}
            >
              <option value="all">Todos los Sorteos del Día</option>
              {targetDateDraws.map((d) => (
                <option key={d.id || d.time} value={d.time}>
                  {d.time} {d.winningAnimal ? `(Ganador: #${d.winningAnimal.number} ${d.winningAnimal.name})` : '(Sorteo Pendiente)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider block mb-1`}>
              💰 Monto Neto acumulado del Día (Bs.)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-xs font-bold text-amber-500">Bs.</span>
              <input
                type="text"
                readOnly
                value={prizePool.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                className={`w-full ${
                  isDark 
                    ? 'bg-slate-950 border-slate-800 text-amber-400' 
                    : 'bg-[#f1f5f9] border-[#e8ecf4] text-amber-700'
                } border font-mono font-black rounded-xl pl-10 pr-3 py-2 text-xs focus:outline-none cursor-not-allowed`}
              />
            </div>
            <p className={`text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-500'} mt-1`}>
              {selectedDrawTime === 'all'
                ? `Recaudación total día (Bs. ${dayBetVolume.toFixed(2)}) -${totalDiscountPercent}% (casa + pote).`
                : `Recaudación sorteo ${selectedDrawTime} (Bs. ${drawGrossVolume.toFixed(2)}) -${totalDiscountPercent}% (casa + pote).`}
            </p>
          </div>
        </div>

        {/* Key Metrics Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-2xl p-3.5 space-y-1`}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold uppercase tracking-wider`}>Tickets Jugados</div>
            <div className={`text-xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>{targetTickets.length}</div>
            <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'}`}>En fecha {selectedDate}</div>
          </div>

          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-2xl p-3.5 space-y-1`}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold uppercase tracking-wider`}>Sorteos Ejecutados</div>
            <div className={`text-xl font-black ${isDark ? 'text-cyan-400' : 'text-teal-600'}`}>{completedDraws.length}</div>
            <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'}`}>Con animalito ganador</div>
          </div>

          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-2xl p-3.5 space-y-1`}>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold uppercase tracking-wider`}>Máximo de Aciertos</div>
            <div className={`text-xl font-black ${isDark ? 'text-amber-400' : 'text-amber-600'} flex items-center gap-1`}>
              <span>{maxHits}</span>
              <Target className="w-4 h-4 text-amber-500" />
            </div>
            <div className={`text-[10px] ${isDark ? 'text-amber-500/80' : 'text-amber-600'} font-bold`}>Récord del día</div>
          </div>

          <div className={`${isDark ? 'bg-slate-950 border-emerald-500/30 bg-emerald-500/5' : 'bg-[#f0fdf4] border-emerald-200 shadow-sm'} border rounded-2xl p-3.5 space-y-1`}>
            <div className={`text-[10px] ${isDark ? 'text-emerald-400' : 'text-emerald-700'} font-bold uppercase tracking-wider flex items-center gap-1`}>
              <span>Boletos Ganadores</span>
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className={`text-xl font-black ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
              {winningTickets.length}
            </div>
            <div className={`text-[10px] ${isDark ? 'text-emerald-400/80' : 'text-emerald-600'} font-bold`}>
              {winningTickets.length === 1 ? '1 boleto en 1er lugar' : `${winningTickets.length} boletos premiados`}
            </div>
          </div>
        </div>

        {/* Drawn Animals of the Day Badge Bar */}
        {completedDraws.length > 0 && (
          <div className={`${isDark ? 'bg-slate-950/60 border-slate-800/80' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-2xl p-4 space-y-2`}>
            <div className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider flex items-center justify-between`}>
              <span>🎯 Animalitos Ganadores Registrados ({completedDraws.length} sorteos)</span>
              <span className={`text-[10px] ${isDark ? 'text-amber-400/80' : 'text-amber-600'} font-mono`}>Auditoría oficial</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {completedDraws.map((d) => (
                <div
                  key={d.id}
                  className={`${isDark ? 'bg-slate-900 border-slate-700/80' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-xl px-2.5 py-1.5 flex items-center gap-2 shadow-sm`}
                >
                  <span className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>{d.time}</span>
                  {d.winningAnimal ? (
                    <span className={`text-xs font-black ${isDark ? 'text-amber-300' : 'text-amber-700'} flex items-center gap-1`}>
                      <span>{d.winningAnimal.emoji}</span>
                      <span>#{d.winningAnimal.number} {d.winningAnimal.name}</span>
                    </span>
                  ) : (
                    <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} italic`}>Pendiente</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WINNER PODIUM SECTION */}
        {winningTickets.length === 0 ? (
          <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-3xl p-8 text-center space-y-3`}>
            <div className="text-4xl">🎰</div>
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
              {targetTickets.length === 0
                ? `No hay jugadas registradas para la fecha ${selectedDate}`
                : completedDraws.length === 0
                ? 'Los sorteos de la jornada aún no se han ejecutado'
                : 'Ningún boleto ha registrado aciertos hasta el momento'}
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} max-w-md mx-auto`}>
              A medida que se carguen los resultados oficiales de los sorteos, el sistema calculará automáticamente los boletos con mayor cantidad de aciertos.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            
            {/* Podium Alert Box */}
            <div className={`${
              isDark 
                ? 'bg-gradient-to-br from-amber-500/20 via-yellow-500/10 to-slate-900 border-amber-500/50' 
                : 'bg-gradient-to-br from-amber-50 via-yellow-50/50 to-white border-amber-300 shadow-sm'
            } border-2 rounded-3xl p-6 shadow-xl relative overflow-hidden space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-amber-500 text-slate-950 rounded-2xl shadow-lg shadow-amber-500/30">
                    <Crown className="w-7 h-7 fill-slate-950" />
                  </div>
                  <div>
                    <div className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-amber-400' : 'text-amber-700'} flex items-center gap-1.5`}>
                      <span>🏆 RESULTADO OFICIAL DEL DÍA</span>
                      <span>•</span>
                      <span>{maxHits} ACIERTOS</span>
                    </div>
                    <h3 className={`text-lg sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {isTie 
                        ? `¡EMPATE EN 1ER LUGAR: ${winningTickets.length} GANADORES!` 
                        : `¡GANADOR ABSOLUTO: ${winningTickets[0].ticket.userName}!`}
                    </h3>
                  </div>
                </div>

                <div className={`${isDark ? 'bg-slate-950/80 border-amber-500/30' : 'bg-white border-amber-300/60 shadow-sm'} border rounded-2xl p-3 text-right`}>
                  <div className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase`}>Premio por Ganador</div>
                  <div className={`text-xl sm:text-2xl font-black ${isDark ? 'text-amber-400' : 'text-amber-600'} font-mono`}>
                    Bs. {prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                  </div>
                  {isTie && (
                    <div className={`text-[10px] ${isDark ? 'text-amber-300/80' : 'text-amber-700'} font-bold`}>
                      Total Pote: Bs. {prizePool.toLocaleString('es-VE', { minimumFractionDigits: 2 })} (÷ {winningTickets.length})
                    </div>
                  )}
                </div>
              </div>

              {isTie && (
                <div className={`${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-200/90' : 'bg-amber-100/60 border-amber-200 text-amber-900'} border rounded-2xl p-3 text-xs flex items-center gap-2`}>
                  <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    <strong>Regla de Desempate Aplicada:</strong> Hubo un empate de <strong>{maxHits} aciertos</strong> entre {winningTickets.length} tickets. El premio total de <strong>Bs. {prizePool.toFixed(2)}</strong> se divide equitativamente: <strong>Bs. {prizePerWinner.toFixed(2)}</strong> para cada ganador.
                  </span>
                </div>
              )}

              {/* Grid of Winning Tickets */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {winningTickets.map((winner, idx) => (
                  <div
                    key={winner.ticket.id}
                    className={`${
                      isDark 
                        ? 'bg-slate-900/90 border-amber-500/40 hover:border-amber-400' 
                        : 'bg-white border-amber-200 hover:border-amber-400 shadow-sm'
                    } border rounded-2xl p-4 space-y-3 relative transition`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="bg-amber-500 text-slate-950 text-xs font-black px-2 py-0.5 rounded-lg shadow-sm">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>{winner.ticket.userName}</div>
                          <div className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>{winner.ticket.id}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-xs font-black ${isDark ? 'text-amber-400' : 'text-amber-600'} font-mono`}>
                          Bs. {prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          {winner.hitsCount}/{winner.totalPicks} Aciertos ({winner.hitPercentage}%)
                        </div>
                      </div>
                    </div>

                    {/* Breakdown of Picks */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
                      <div className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider`}>Jugadas del Boleto:</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {winner.evaluatedPicks.map((pick, pIdx) => (
                          <div
                            key={pIdx}
                            className={`p-1.5 rounded-xl text-[11px] font-bold border flex items-center justify-between ${
                              pick.isHit
                                ? isDark 
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' 
                                  : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : pick.isDrawn
                                ? isDark 
                                  ? 'bg-red-500/10 border-red-500/20 text-slate-400 line-through' 
                                  : 'bg-red-50 border-red-200 text-slate-400 line-through'
                                : isDark 
                                  ? 'bg-slate-950 border-slate-800 text-slate-400' 
                                  : 'bg-[#f8fafc] border-[#e8ecf4] text-[#64748b]'
                            }`}
                          >
                            <div className="flex items-center gap-1 truncate">
                              <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'}`}>{pick.drawTime}</span>
                              <span className="truncate">#{pick.item.animal.number} {pick.item.animal.name}</span>
                            </div>
                            {pick.isHit ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : pick.isDrawn ? (
                              <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            ) : (
                              <Clock className={`w-3.5 h-3.5 ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} shrink-0`} />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Complete Ranking Table */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-3xl p-5 space-y-3`}>
              <div className="flex items-center justify-between">
                <h4 className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} uppercase tracking-wider flex items-center gap-2`}>
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  <span>Tabla General de Posiciones ({analyzedTickets.length} Boletos)</span>
                </h4>
                <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>Ordenados por mayor número de aciertos</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-[#e8ecf4] text-[#64748b]'} text-[10px] font-bold uppercase`}>
                      <th className="py-2.5 px-3">Lugar</th>
                      <th className="py-2.5 px-3">Jugador / Boleto</th>
                      <th className="py-2.5 px-3 text-center">Aciertos</th>
                      <th className="py-2.5 px-3 text-center">% Efectividad</th>
                      <th className="py-2.5 px-3 text-right">Monto Jugado</th>
                      <th className="py-2.5 px-3 text-right">Premio</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-850' : 'divide-[#e8ecf4]'}`}>
                    {analyzedTickets.map((tAnalysis, index) => {
                      const isWinner = tAnalysis.hitsCount === maxHits && maxHits > 0;
                      return (
                        <tr
                          key={tAnalysis.ticket.id}
                          className={`${
                            isDark 
                              ? 'hover:bg-slate-900/50' 
                              : 'hover:bg-[#f8fafc]'
                          } transition ${
                            isWinner ? (isDark ? 'bg-amber-500/10 font-bold' : 'bg-amber-50/70 font-bold') : ''
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            {isWinner ? (
                              <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-md">
                                🥇 1º
                              </span>
                            ) : index === 1 ? (
                              <span className={`${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-[#182238]'} font-bold text-[10px] px-2 py-0.5 rounded-md`}>
                                🥈 2º
                              </span>
                            ) : index === 2 ? (
                              <span className={`${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-[#64748b]'} font-bold text-[10px] px-2 py-0.5 rounded-md`}>
                                🥉 3º
                              </span>
                            ) : (
                              <span className={`${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} font-mono`}>{index + 1}º</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{tAnalysis.ticket.userName}</div>
                            <div className={`text-[10px] font-mono ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'}`}>{tAnalysis.ticket.id}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold">
                            <span className={isWinner ? (isDark ? 'text-amber-400 font-black' : 'text-amber-600 font-black') : (isDark ? 'text-slate-300' : 'text-[#182238]')}>
                              {tAnalysis.hitsCount} / {tAnalysis.totalPicks}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-mono`}>{tAnalysis.hitPercentage}%</span>
                          </td>
                          <td className={`py-2.5 px-3 text-right font-mono ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                            Bs. {tAnalysis.ticket.totalAmount.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold">
                            {isWinner ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-black">
                                Bs. {prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className={`${isDark ? 'text-slate-600' : 'text-[#cbd5e1]'}`}>-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* Action Buttons Footer */}
        <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleCopyWhatsApp}
              className={`flex-1 sm:flex-none ${
                isDark 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' 
                  : 'bg-white border border-[#e8ecf4] hover:bg-[#f8fafc] text-[#182238] shadow-sm'
              } px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition`}
            >
              {copiedText ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              <span>{copiedText ? 'Copiado para WhatsApp' : 'Copiar Anuncio WhatsApp'}</span>
            </button>

            <button
              onClick={handleOpenWhatsAppWeb}
              className={`flex-1 sm:flex-none ${
                isDark 
                  ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/30' 
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 shadow-sm'
              } border px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition`}
            >
              <Share2 className="w-4 h-4" />
              <span>Enviar a WhatsApp</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className={`flex-1 sm:flex-none ${
                isDark 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' 
                  : 'bg-white border border-[#e8ecf4] hover:bg-[#f8fafc] text-[#64748b] hover:text-[#182238] shadow-sm'
              } px-4 py-2.5 rounded-2xl text-xs font-bold transition`}
            >
              Cerrar
            </button>

            {winningTickets.length > 0 && (
              <button
                onClick={handleAwardPrize}
                className="flex-1 sm:flex-none bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black px-5 py-2.5 rounded-2xl text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition transform hover:scale-105 active:scale-95"
              >
                <Trophy className="w-4 h-4 fill-slate-950" />
                <span>Adjudicar Premio ({isTie ? `${winningTickets.length} Ganadores` : '1 Ganador'})</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
