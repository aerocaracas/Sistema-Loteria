import React, { useState, useMemo } from 'react';
import { Ticket, User, Lottery, Draw, BancaConfig, HistoryLogEntry } from '../types';
import agencyLogo from '../assets/images/flor_de_margarita_logo.png';
import { AbsoluteWinnerModal } from './AbsoluteWinnerModal';
import { formatDateToDDMMYYYY } from '../utils/dateUtils';
import { printTicketLocally } from '../utils/printUtils';
import { resolveTicketsWithDraws, normalizeDateToYYYYMMDD } from '../utils/ticketUtils';
import { 
  Ticket as TicketIcon, 
  Search, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  QrCode, 
  Printer, 
  ShieldCheck, 
  User as UserIcon,
  Filter,
  DollarSign,
  TrendingUp,
  Award,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  Calendar,
  AlertTriangle,
  Trophy,
  Crown,
  Send,
  KeyRound
} from 'lucide-react';

const formatCurrentSystemDateTime = (d: Date = new Date()): string => {
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const seconds = d.getSeconds().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const hoursStr = hours.toString().padStart(2, '0');
  return `${day}/${month}/${year} ${hoursStr}:${minutes}:${seconds} ${ampm}`;
};

const sortItemsAscending = (items: any[]): any[] => {
  return [...items].sort((a, b) => {
    const valA = a.animal.number === '00' ? -1 : parseInt(a.animal.number, 10);
    const valB = b.animal.number === '00' ? -1 : parseInt(b.animal.number, 10);
    return valA - valB;
  });
};

const isTripletaTicket = (t: Ticket | null | undefined): boolean => {
  if (!t) return false;
  return (
    t.betType === 'tripleta' ||
    Boolean(t.tripletaLotteries && t.tripletaLotteries.length > 0) ||
    Boolean(t.id && (t.id.startsWith('POL-TRP') || t.id.includes('TRP'))) ||
    Boolean(t.lotteryName && t.lotteryName.toLowerCase().includes('tripleta'))
  );
};

const getTripletaLotteryNames = (t: Ticket): string[] => {
  if (t.tripletaLotteries && t.tripletaLotteries.length > 0) {
    return t.tripletaLotteries.map(l => l.lotteryName);
  }
  if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
    const names = t.hoursBreakdown.map(h => (h as any).lotteryName || h.drawTime).filter(Boolean);
    if (names.length > 0) return Array.from(new Set(names));
  }
  if (t.lotteryName) {
    const cleaned = t.lotteryName.replace(/\s*\([^)]*\)/g, '').trim();
    if (cleaned.includes('+')) return cleaned.split('+').map(s => s.trim());
    return [cleaned];
  }
  return ['Gran Granjita', 'La Granjita', 'Guácharo Activo'];
};

const getTripletaUniqueItems = (t: Ticket) => {
  const uniqueMap = new Map<string, any>();
  
  if (t.items && t.items.length > 0) {
    t.items.forEach(item => {
      if (item && item.animal && !uniqueMap.has(item.animal.number)) {
        uniqueMap.set(item.animal.number, item);
      }
    });
  }
  
  if (uniqueMap.size === 0 && t.tripletaLotteries && t.tripletaLotteries.length > 0) {
    t.tripletaLotteries.forEach(tLot => {
      (tLot.animals || []).forEach(an => {
        if (an && !uniqueMap.has(an.number)) {
          uniqueMap.set(an.number, { animal: an, amount: t.totalAmount, multiplier: 1000 });
        }
      });
    });
  }

  if (uniqueMap.size === 0 && t.hoursBreakdown && t.hoursBreakdown.length > 0) {
    t.hoursBreakdown.forEach(hb => {
      (hb.items || []).forEach(item => {
        if (item && item.animal && !uniqueMap.has(item.animal.number)) {
          uniqueMap.set(item.animal.number, item);
        }
      });
    });
  }

  return Array.from(uniqueMap.values());
};

interface TicketHistoryProps {
  theme?: 'light' | 'dark' | 'system';
  tickets: Ticket[];
  draws?: Draw[];
  bancaConfig?: BancaConfig;
  currentUser: User;
  players?: User[];
  lotteries?: Lottery[];
  mode?: 'loteria' | 'polla' | 'tripleta'; // 'loteria' = Lotería & Apuestas, 'polla' = Polla Millonaria, 'tripleta' = Tripleta Millonaria
  onNavigateToBetting?: () => void;
  onDeleteTicketsByDate?: (date: string, status?: string, gameType?: 'loteria' | 'polla' | 'tripleta') => void;
  onUpdateTickets?: (tickets: Ticket[]) => void;
  onUpdateBancaConfig?: (config: BancaConfig) => void;
  onUserUpdate?: (user: User) => void;
  onUpdatePlayers?: (players: User[]) => void;
  onAddHistoryLog?: (entry: Omit<HistoryLogEntry, 'id' | 'timestamp'>) => void;
}

export const TicketHistory: React.FC<TicketHistoryProps> = ({
  theme = 'dark',
  tickets = [],
  draws = [],
  bancaConfig,
  currentUser,
  players = [],
  lotteries = [],
  mode = 'loteria',
  onNavigateToBetting,
  onDeleteTicketsByDate,
  onUpdateTickets,
  onUpdateBancaConfig,
  onUserUpdate,
  onUpdatePlayers,
  onAddHistoryLog,
}) => {
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'won' | 'pending' | 'lost'>('all');
  const [playerFilter, setPlayerFilter] = useState<string>('all');
  const [lotteryFilter, setLotteryFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isWinnerModalOpen, setIsWinnerModalOpen] = useState(false);

  // Single ticket deletion modal state
  const [deleteTargetTicket, setDeleteTargetTicket] = useState<Ticket | null>(null);
  const [deleteAdminPassword, setDeleteAdminPassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState<string | null>(null);

  const handleConfirmDeleteSingleTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTargetTicket) return;
    setDeleteError('');

    const inputPass = deleteAdminPassword.trim();
    if (!inputPass) {
      setDeleteError('Por favor ingresa la clave de Administrador.');
      return;
    }

    // Check password against Admin systemPassword, Master Key or fallback keys
    const adminUserWithPass = (players || []).find(
      (p) => p.role === 'admin' && p.systemPassword && p.systemPassword.trim() === inputPass
    );
    const isMasterKeyMatch = bancaConfig?.masterKey && bancaConfig.masterKey.trim() === inputPass;
    const isDefaultAdminPass = inputPass === 'admin' || inputPass === '123456' || inputPass === 'pocito2026';

    const isValidAdminAuth = Boolean(adminUserWithPass || isMasterKeyMatch || isDefaultAdminPass);

    if (!isValidAdminAuth) {
      setDeleteError('Clave de Administrador incorrecta. Operación denegada.');
      return;
    }

    const targetId = deleteTargetTicket.id;
    const refundAmount = deleteTargetTicket.totalAmount || 0;
    const targetUserName = deleteTargetTicket.userName;
    const targetUserId = deleteTargetTicket.userId;

    // 1. Refund the bet amount back to user's wallet
    const playerFound = (players || []).find(
      (p) => p.id === targetUserId || p.name.toLowerCase() === targetUserName.toLowerCase()
    );

    if (playerFound && refundAmount > 0) {
      const updatedPlayer: User = {
        ...playerFound,
        balance: (playerFound.balance || 0) + refundAmount,
        totalBets: Math.max(0, (playerFound.totalBets || 1) - 1),
      };

      if (onUpdatePlayers) {
        const updatedPlayersList = players.map((p) => (p.id === updatedPlayer.id ? updatedPlayer : p));
        onUpdatePlayers(updatedPlayersList);
      }

      if (onUserUpdate && currentUser.id === updatedPlayer.id) {
        onUserUpdate(updatedPlayer);
      }
    }

    // 2. Remove ticket from list
    const updatedTickets = tickets.filter((t) => t.id !== targetId);
    if (onUpdateTickets) {
      onUpdateTickets(updatedTickets);
    }

    // 3. Audit History Log
    if (onAddHistoryLog) {
      onAddHistoryLog({
        category: 'apuesta',
        title: `Boleto ${targetId} Eliminado y Revertido`,
        description: `Boleto de ${targetUserName} por Bs. ${refundAmount.toFixed(2)} fue eliminado mediante autorización de clave de Administrador. Se reembolsaron Bs. ${refundAmount.toFixed(2)} al saldo del usuario.`,
        user: currentUser.name,
        amount: refundAmount,
        type: 'warning',
      });
    }

    setDeleteTargetTicket(null);
    if (selectedTicket?.id === targetId) {
      setSelectedTicket(null);
    }
    setDeleteSuccessMsg(`¡Boleto ${targetId} eliminado con éxito! Se acreditaron Bs. ${refundAmount.toFixed(2)} al saldo de ${targetUserName}.`);
    setTimeout(() => setDeleteSuccessMsg(null), 4500);
  };

  const isPollaMode = mode === 'polla';
  const isTripletaMode = mode === 'tripleta';

  // Helper to distinguish Polla Millonaria tickets vs traditional Loteria & Apuestas
  const isPollaTicket = (t: Ticket) => 
    t.gameType === 'polla' || 
    (t.lotteryName && t.lotteryName.toLowerCase().includes('polla')) ||
    (t.drawTime && t.drawTime.toLowerCase().includes('polla'));

  // Resolve ticket status against completed draws (evaluating passed draw dates with 0 hits as 'lost')
  const evaluatedTickets = useMemo(() => {
    return resolveTicketsWithDraws(tickets, draws);
  }, [tickets, draws]);

  // Scope tickets exclusively to the active mode
  const scopedTickets = evaluatedTickets.filter((t) => {
    if (isTripletaMode) {
      return isTripletaTicket(t);
    }
    if (isPollaMode) {
      return isPollaTicket(t) && !isTripletaTicket(t);
    }
    return !isPollaTicket(t) && !isTripletaTicket(t);
  });

  // Clean by date modal state
  const [isCleanModalOpen, setIsCleanModalOpen] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Extract unique dates with tickets within this scoped category
  const uniqueDates = Array.from(
    new Set(
      scopedTickets
        .map((t) => normalizeDateToYYYYMMDD(t.drawDate || t.createdAt))
        .filter(Boolean)
    )
  ).sort().reverse();

  const [cleanTargetDate, setCleanTargetDate] = useState<string>(
    uniqueDates[0] || todayStr
  );
  const [cleanTargetStatus, setCleanTargetStatus] = useState<'all' | 'pending' | 'won' | 'lost'>('all');
  const [cleanSuccessToast, setCleanSuccessToast] = useState<string | null>(null);

  // Admin & Operator check
  const isAdmin = currentUser.role === 'admin' || currentUser.role === 'operator';

  // Copy Ticket ID helper
  const handleCopyId = (ticketId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(ticketId);
    setCopiedId(ticketId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper function to send ticket details via WhatsApp Agent
  const handleSendToWhatsAppAgent = (ticket: Ticket, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const participant = (players || []).find(
      (p) => p.id === ticket.userId || p.name.toLowerCase() === ticket.userName.toLowerCase()
    );
    const phone = participant?.phone || currentUser.phone || '';
    const cleanPhone = phone.replace(/[^\d+]/g, '');

    let itemsStr = '';
    if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
      itemsStr = ticket.hoursBreakdown
        .map(
          (h) =>
            `⏰ *Sorteo ${h.drawTime}:*\n` +
            h.items.map((i) => `  • #${i.animal.number} ${i.animal.name} ${i.animal.emoji} (Bs. ${i.amount.toFixed(2)})`).join('\n')
        )
        .join('\n\n');
    } else if (ticket.items && ticket.items.length > 0) {
      itemsStr =
        `📋 *Jugadas Registradas:*\n` +
        ticket.items.map((i) => `  • #${i.animal.number} ${i.animal.name} ${i.animal.emoji} (Bs. ${i.amount.toFixed(2)})`).join('\n');
    }

    const message =
      `🌺 *POLLA FLOR DE MARGARITA - COMPROBANTE OFICIAL* 🌺\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `👤 *Participante:* ${ticket.userName}\n` +
      `🎟️ *Boleto ID:* #${ticket.id}\n` +
      `🎰 *Lotería:* ${ticket.lotteryName}\n` +
      `📅 *Fecha Sorteo:* ${formatDateToDDMMYYYY(ticket.drawDate || ticket.createdAt)}\n` +
      `🕒 *Hora Sorteo:* ${ticket.drawTime || 'Múltiple'}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `${itemsStr}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `💵 *TOTAL BOLETO:* Bs. ${ticket.totalAmount.toFixed(2)}\n` +
      `🔐 *Código de Seguridad:* ${ticket.securityCode}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `*** Verifique su Ticket ***\n` +
      `*** Caduca a los 3 días ***\n` +
      `*** Gracias por su Compra ***`;

    const encoded = encodeURIComponent(message);
    if (cleanPhone) {
      window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encoded}`, '_blank');
    }

    if (onAddHistoryLog) {
      onAddHistoryLog({
        category: 'apuesta',
        title: 'Notificación WhatsApp Enviada',
        description: `Boleto #${ticket.id} para ${ticket.userName} (${phone || 'Sin número'}) enviado vía Agente WhatsApp.`,
        user: currentUser.name,
        type: 'info',
      });
    }
  };

  // Helper: A ticket is eligible for deletion starting from the 3rd day (>= 3 days old from elaboration date)
  const isTicketOlderThan3Days = (t: Ticket): boolean => {
    const rawDate = t.createdAt || t.drawDate;
    const ymd = normalizeDateToYYYYMMDD(rawDate);
    if (!ymd) return false;
    const todayYMD = new Date().toISOString().split('T')[0];
    const tDate = new Date(ymd + 'T00:00:00Z').getTime();
    const nowDate = new Date(todayYMD + 'T00:00:00Z').getTime();
    if (isNaN(tDate) || isNaN(nowDate)) return false;
    const diffDays = Math.floor((nowDate - tDate) / (1000 * 60 * 60 * 24));
    return diffDays >= 3; // Expired starting from day 3
  };

  // Tickets matching clean criteria within current mode scope (>= 3 days old)
  const ticketsToClean = scopedTickets.filter((t) => {
    const ticketDateNorm = normalizeDateToYYYYMMDD(t.createdAt || t.drawDate);
    const targetDateNorm = normalizeDateToYYYYMMDD(cleanTargetDate);
    const matchDate = ticketDateNorm === targetDateNorm;
    const matchStatus = cleanTargetStatus === 'all' || t.status === cleanTargetStatus;
    const isOlderThan3Days = isTicketOlderThan3Days(t);
    return matchDate && matchStatus && isOlderThan3Days;
  });
  const cleanTotalAmount = ticketsToClean.reduce((sum, t) => sum + (t.totalAmount || 0), 0);

  const cleanTargetDateAgeDays = (() => {
    const todayYMD = new Date().toISOString().split('T')[0];
    const targetDateNorm = normalizeDateToYYYYMMDD(cleanTargetDate);
    if (!targetDateNorm) return 0;
    const tDate = new Date(targetDateNorm + 'T00:00:00Z').getTime();
    const nowDate = new Date(todayYMD + 'T00:00:00Z').getTime();
    if (isNaN(tDate) || isNaN(nowDate)) return 0;
    return Math.max(0, Math.floor((nowDate - tDate) / (1000 * 60 * 60 * 24)));
  })();

  const isCleanTargetProtected = cleanTargetDateAgeDays < 3;

  // Execute deletion of tickets by date (Admin only - >= 3 days old from elaboration)
  const handleExecuteCleanByDate = () => {
    if (!isAdmin || isCleanTargetProtected) return;
    const count = ticketsToClean.length;
    if (count === 0) return;

    if (onDeleteTicketsByDate) {
      onDeleteTicketsByDate(cleanTargetDate, cleanTargetStatus, mode);
    } else if (onUpdateTickets) {
      const remaining = tickets.filter((t) => {
        const isInCurrentScope = isTripletaMode
          ? isTripletaTicket(t)
          : isPollaMode
          ? isPollaTicket(t) && !isTripletaTicket(t)
          : !isPollaTicket(t) && !isTripletaTicket(t);
        if (!isInCurrentScope) return true; // keep other category intact
        const ticketDateNorm = normalizeDateToYYYYMMDD(t.createdAt || t.drawDate);
        const targetDateNorm = normalizeDateToYYYYMMDD(cleanTargetDate);
        const matchDate = ticketDateNorm === targetDateNorm;
        const matchStatus = cleanTargetStatus === 'all' || t.status === cleanTargetStatus;
        const isOlderThan3Days = isTicketOlderThan3Days(t);
        return !(matchDate && matchStatus && isOlderThan3Days);
      });
      onUpdateTickets(remaining);
    }

    setIsCleanModalOpen(false);
    setCleanSuccessToast(`Se eliminaron ${count} boletos expirados (≥ 3 días) de fecha de elaboración ${cleanTargetDate} (${isTripletaMode ? 'Tripleta Millonaria' : isPollaMode ? 'Polla Millonaria' : 'Lotería'}) con éxito.`);
    setTimeout(() => setCleanSuccessToast(null), 4000);
  };

  // Filter tickets by player, lottery, status, date, and search query
  const filteredTickets = scopedTickets.filter((t) => {
    // Date filter
    const normTicketDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
    const normFilterDate = normalizeDateToYYYYMMDD(dateFilter);
    const matchesDate = dateFilter === 'all' || normTicketDate === normFilterDate;

    // Player filter: 'all' shows everything, or filter by specific userId or 'my_tickets'
    let matchesPlayer = true;
    if (playerFilter === 'my_tickets') {
      matchesPlayer = t.userId === currentUser.id;
    } else if (playerFilter !== 'all') {
      matchesPlayer = t.userId === playerFilter || (t.userName && t.userName.toLowerCase() === playerFilter.toLowerCase());
    }

    // Lottery filter
    const matchesLottery = lotteryFilter === 'all' || 
      t.lotteryId === lotteryFilter || 
      t.lotteryName === lotteryFilter ||
      (t.lotteryName && lotteryFilter && t.lotteryName.toLowerCase().includes(lotteryFilter.toLowerCase()));

    // Status filter
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;

    // Search matching: ID, player name, lottery, security code, animal name, animal number
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch = !term ||
      t.id.toLowerCase().includes(term) ||
      (t.userName && t.userName.toLowerCase().includes(term)) ||
      t.lotteryName.toLowerCase().includes(term) ||
      t.securityCode.toLowerCase().includes(term) ||
      (t.drawTime && t.drawTime.toLowerCase().includes(term)) ||
      (t.drawDate && t.drawDate.includes(term)) ||
      t.items.some(
        (item) =>
          item.animal.name.toLowerCase().includes(term) ||
          item.animal.number.toLowerCase().includes(term)
      );

    return matchesDate && matchesPlayer && matchesLottery && matchesStatus && matchesSearch;
  });

  // Calculate quick metrics for visible or all tickets in this category
  const totalVolume = scopedTickets.reduce((acc, t) => acc + (t.totalAmount || 0), 0);
  const totalWinsPayout = scopedTickets.reduce((acc, t) => acc + (t.actualPayout || 0), 0);
  const totalWonCount = scopedTickets.filter((t) => t.status === 'won').length;
  const totalPendingCount = scopedTickets.filter((t) => t.status === 'pending').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Toast Notification */}
      {cleanSuccessToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-500 text-slate-950 font-black px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-emerald-300 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-slate-950" />
          <span>{cleanSuccessToast}</span>
        </div>
      )}

      {deleteSuccessMsg && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-500 text-slate-950 font-black px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-emerald-300 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-slate-950" />
          <span>{deleteSuccessMsg}</span>
        </div>
      )}

      {/* Top Header */}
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
              {isTripletaMode ? <Sparkles className="w-3.5 h-3.5 text-amber-500" /> : isPollaMode ? <Award className="w-3.5 h-3.5 text-emerald-500" /> : <TicketIcon className="w-3.5 h-3.5 text-emerald-500" />}
              {isTripletaMode ? 'Módulo Oficial Tripleta Millonaria' : isPollaMode ? 'Módulo Oficial Polla Millonaria' : 'Módulo Oficial Boletos & Apuestas'}
            </span>
          </div>
          <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} tracking-tight`}>
            {isTripletaMode ? 'Historial de la Tripleta Millonaria' : isPollaMode ? 'Historial de la Polla Millonaria' : 'Historial de Boletos & Apuestas'}
          </h2>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
            {isTripletaMode
              ? 'Registro oficial y auditoría exclusiva de todas las jugadas de la Tripleta Millonaria en Polla Flor de Margarita.'
              : isPollaMode 
              ? 'Registro oficial y auditoría exclusiva de todas las jugadas de la Polla Millonaria en Polla Flor de Margarita.'
              : 'Registro oficial y auditoría de todas las jugadas tradicionales emitidas en Lotería & Apuestas de Polla Flor de Margarita.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap" />
      </div>

      {/* KPI Metric Summary Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-4 space-y-1 transition-colors`}>
          <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center justify-between`}>
            <span>{isTripletaMode ? 'Total Tripletas' : isPollaMode ? 'Total Pollas' : 'Total Boletos'}</span>
            {isTripletaMode ? <Sparkles className="w-4 h-4 text-amber-400" /> : isPollaMode ? <Award className="w-4 h-4 text-amber-400" /> : <TicketIcon className="w-4 h-4 text-emerald-400" />}
          </div>
          <div className={`text-xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>{scopedTickets.length}</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>{isTripletaMode ? 'Tripletas emitidas' : isPollaMode ? 'Pollas emitidas' : 'Boletos de lotería'}</div>
        </div>

        {/* Boletos Ganadores Indicator */}
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-white shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-4 space-y-1 transition-colors`}>
          <div className={`text-[11px] font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'} flex items-center justify-between`}>
            <span>Boletos Ganadores</span>
            <Trophy className="w-4 h-4 text-amber-400 animate-pulse" />
          </div>
          <div className={`text-xl font-black ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>{totalWonCount}</div>
          <div className={`text-[10px] ${isDark ? 'text-emerald-400/80' : 'text-emerald-600 font-semibold'}`}>Boletos premiados</div>
        </div>

        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-4 space-y-1 transition-colors`}>
          <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center justify-between`}>
            <span>Monto Jugado</span>
            <DollarSign className="w-4 h-4 text-cyan-400" />
          </div>
          <div className={`text-xl font-black ${isDark ? 'text-cyan-400' : 'text-cyan-600'} font-mono`}>
            Bs. {totalVolume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>{isTripletaMode ? 'Volumen en Tripleta' : isPollaMode ? 'Volumen en Polla' : 'Volumen tradicional'}</div>
        </div>

        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-4 space-y-1 transition-colors`}>
          <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center justify-between`}>
            <span>Premios Pagados</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <div className={`text-xl font-black ${isDark ? 'text-amber-400' : 'text-amber-600'} font-mono`}>
            Bs. {totalWinsPayout.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className={`text-[10px] ${isDark ? 'text-amber-500/80' : 'text-amber-700 font-semibold'}`}>{totalWonCount} Ganadores</div>
        </div>

        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-4 space-y-1 transition-colors`}>
          <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center justify-between`}>
            <span>En Espera</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-xl font-black ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{totalPendingCount}</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'}`}>Sorteos pendientes</div>
        </div>
      </div>

"      {/* Filter & Search Bar Controls */}"
      <div id="tickets-filter-search-bar" className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-4 space-y-3 transition-colors`}>
        
        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className={`w-4 h-4 ${isDark ? 'text-slate-500' : 'text-slate-400'} absolute left-3.5 top-3.5`} />
            <input
              type="text"
              placeholder="Buscar por Ticket ID (TCK-...), Nombre de Jugador, Animalito (#10 Tigre), Lotería..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full ${
                isDark 
                  ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:border-emerald-500' 
                  : 'bg-[#f8fafc] border-[#cbd5e1] text-[#182238] placeholder:text-[#94a3b8] focus:border-emerald-500'
              } border rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm focus:outline-none transition`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className={`absolute right-3 top-3 text-xs ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                ✕
              </button>
            )}
          </div>

          {/* Date Filter Selector */}
          <div className="sm:w-52">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className={`w-full ${
                isDark 
                  ? 'bg-slate-950 border-slate-800 text-slate-200 focus:border-emerald-500' 
                  : 'bg-[#f8fafc] border-[#cbd5e1] text-[#182238] focus:border-emerald-500'
              } border text-xs font-semibold rounded-2xl px-3 py-2.5 focus:outline-none transition`}
            >
              <option value="all">📅 Todas las Fechas</option>
              {uniqueDates.map((date) => (
                <option key={date} value={date}>
                  {date === todayStr ? `Hoy (${date})` : date}
                </option>
              ))}
            </select>
          </div>

          {/* Player Filter Selector */}
          <div className="sm:w-56">
            <select
              value={playerFilter}
              onChange={(e) => setPlayerFilter(e.target.value)}
              className={`w-full ${
                isDark 
                  ? 'bg-slate-950 border-slate-800 text-slate-200 focus:border-emerald-500' 
                  : 'bg-[#f8fafc] border-[#cbd5e1] text-[#182238] focus:border-emerald-500'
              } border text-xs font-semibold rounded-2xl px-3 py-2.5 focus:outline-none transition`}
            >
              <option value="all">👥 Todos los Clientes</option>
              <option value="my_tickets">👤 Mis Boletos ({currentUser.name})</option>
              {players.length > 0 && (
                <optgroup label="Clientes Registrados">
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.phone})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Lottery Filter Selector */}
          {lotteries.length > 0 && (
            <div className="sm:w-48">
              <select
                value={lotteryFilter}
                onChange={(e) => setLotteryFilter(e.target.value)}
                className={`w-full ${
                  isDark 
                    ? 'bg-slate-950 border-slate-800 text-slate-200 focus:border-emerald-500' 
                    : 'bg-[#f8fafc] border-[#cbd5e1] text-[#182238] focus:border-emerald-500'
                } border text-xs font-semibold rounded-2xl px-3 py-2.5 focus:outline-none transition`}
              >
                <option value="all">🎰 Todas las Loterías</option>
                {lotteries.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Clean Button in Bar (Only for Admin) */}
          {isAdmin && (
            <button
              onClick={() => setIsCleanModalOpen(true)}
              title="Limpiar o depurar boletos por fecha (Solo Administrador)"
              className="bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/30 px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
              <span className="hidden lg:inline">Limpiar por Fecha</span>
            </button>
          )}
        </div>

        {/* Status Filter Chips */}
        <div className={`flex items-center justify-between flex-wrap gap-2 pt-2 border-t ${isDark ? 'border-slate-800/80' : 'border-[#e8ecf4]'}`}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-[#64748b]'} mr-1 flex items-center gap-1`}>
              <Filter className="w-3 h-3" /> Estado:
            </span>
            {[
              { id: 'all', label: 'Todos', count: scopedTickets.length },
              { id: 'pending', label: 'Pendientes', count: totalPendingCount },
              { id: 'won', label: 'Ganadores', count: totalWonCount },
              { id: 'lost', label: 'Perdedores', count: scopedTickets.filter(t => t.status === 'lost').length },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  statusFilter === f.id
                    ? (isPollaMode || isTripletaMode)
                      ? 'bg-amber-500 text-slate-950 shadow-md font-black' 
                      : 'bg-emerald-500 text-slate-950 shadow-md font-black'
                    : isDark
                      ? 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      : 'bg-[#f8fafc] text-[#64748b] hover:text-[#182238] border border-[#e2e8f0]'
                }`}
              >
                <span>{f.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  statusFilter === f.id 
                    ? 'bg-slate-950/20 text-slate-950 font-black' 
                    : isDark ? 'bg-slate-800 text-slate-300' : 'bg-[#e2e8f0] text-slate-700 font-bold'
                }`}>
                  {f.count}
                </span>
              </button>
            ))}
          </div>

          <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-medium flex items-center gap-2`}>
            {dateFilter !== 'all' && (
              <span className={`${isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50 border border-amber-200 text-amber-800'} px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1`}>
                <Calendar className="w-3 h-3" /> {dateFilter}
                <button onClick={() => setDateFilter('all')} className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-amber-800 hover:text-amber-950'} ml-1`}>✕</button>
              </span>
            )}
            <span>Mostrando <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{filteredTickets.length}</span> de <span className={`font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{scopedTickets.length}</span> {isTripletaMode ? 'tripletas' : isPollaMode ? 'pollas' : 'boletos'}</span>
          </div>
        </div>

      </div>

      {/* Ticket List Cards Grid */}
      {filteredTickets.length === 0 ? (
        <div className={`${isDark ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-white border-[#e8ecf4] text-[#64748b] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-12 text-center space-y-4 shadow-xl transition-colors`}>
          <div className="text-5xl">{isTripletaMode ? '✨' : isPollaMode ? '🏆' : '🎟️'}</div>
          <div className="space-y-1">
            <p className={`text-base font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
              {isTripletaMode
                ? 'No se encontraron apuestas de Tripleta Millonaria'
                : isPollaMode 
                ? 'No se encontraron apuestas de Polla Millonaria' 
                : 'No se encontraron boletos de Lotería & Apuestas'}
            </p>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} max-w-md mx-auto`}>
              {scopedTickets.length === 0
                ? isTripletaMode
                  ? 'Aún no se han emitido jugadas en la Tripleta Millonaria. Puedes realizar una jugada en el terminal de la Tripleta.'
                  : isPollaMode 
                  ? 'Aún no se han emitido jugadas en la Polla Millonaria. Puedes realizar una jugada en el terminal de la Polla.' 
                  : 'Aún no se han emitido boletos en Lotería & Apuestas. Puedes realizar una apuesta desde el Terminal.'
                : 'Prueba cambiando los filtros de búsqueda, estado o jugador.'}
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2 flex-wrap">
            {(searchTerm || statusFilter !== 'all' || playerFilter !== 'all' || lotteryFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setPlayerFilter('all');
                  setLotteryFilter('all');
                }}
                className={`${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'} px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restablecer Filtros
              </button>
            )}
            {onNavigateToBetting && (
              <button
                onClick={onNavigateToBetting}
                className={`px-4 py-2 rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5 ${
                  (isPollaMode || isTripletaMode)
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold' 
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {isTripletaMode ? <Sparkles className="w-3.5 h-3.5" /> : isPollaMode ? <Award className="w-3.5 h-3.5" /> : <TicketIcon className="w-3.5 h-3.5" />}
                {isTripletaMode ? 'Ir a Terminal Tripleta Millonaria' : isPollaMode ? 'Ir a Terminal Polla Millonaria' : 'Ir a Terminal de Apuestas'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div id="tickets-history-cards-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTickets.map((ticket) => {
            return (
              <div
                id={`ticket-card-${ticket.id}`}
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className={`${
                  isDark 
                    ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/50 shadow-lg' 
                    : 'bg-white border-[#e8ecf4] hover:border-emerald-500/60 shadow-[0_2px_12px_rgba(112,144,176,0.08)] hover:shadow-md'
                } border rounded-3xl p-5 space-y-3 transition relative flex flex-col justify-between cursor-pointer group`}
              >
                <div>
                  {/* Status & ID Badge Header */}
                  <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800/80' : 'border-[#e8ecf4]'}`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        id={`ticket-card-id-${ticket.id}`}
                        className={`font-mono text-xs font-black px-2.5 py-1 rounded-lg border group-hover:border-emerald-500/40 transition ${
                          isDark
                            ? 'text-white bg-slate-950 border-slate-800'
                            : 'text-slate-900 bg-slate-100 border-slate-300 shadow-sm'
                        }`}
                      >
                        {ticket.id}
                      </span>
                      <button
                        title="Copiar ID del Boleto"
                        onClick={(e) => handleCopyId(ticket.id, e)}
                        className={`${isDark ? 'text-slate-500 hover:text-emerald-400' : 'text-slate-400 hover:text-emerald-600'} p-1 rounded transition`}
                      >
                        {copiedId === ticket.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        id={`delete-ticket-btn-${ticket.id}`}
                        title="Eliminar Boleto y Revertir Apuesta (Requiere Clave de Administrador)"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTargetTicket(ticket);
                          setDeleteAdminPassword('');
                          setDeleteError('');
                        }}
                        className={`${
                          isDark
                            ? 'text-slate-500 hover:text-red-400 hover:bg-red-500/10'
                            : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                        } p-1 rounded-lg transition`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      {ticket.status === 'won' && (
                        <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> GANADOR
                        </span>
                      )}
                      {ticket.status === 'pending' && (
                        <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <Clock className="w-3 h-3" /> PENDIENTE
                        </span>
                      )}
                      {ticket.status === 'lost' && (
                        <span className={`${isDark ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-rose-50 text-rose-700 border-rose-200'} border text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1`}>
                          <XCircle className="w-3 h-3" /> PERDEDOR
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Player & Creation Info */}
                  <div className="pt-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <UserIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} truncate`}>
                        {ticket.userName || 'Cliente Taquilla'}
                      </span>
                    </div>
                    <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'} font-mono shrink-0`}>
                      {ticket.createdAt}
                    </span>
                  </div>

                  {/* Lottery & Date / Time */}
                  <div className="pt-1.5 flex justify-between items-center text-xs gap-1 flex-wrap">
                    <span className={`font-extrabold ${isDark ? 'text-emerald-300 bg-emerald-950/40 border-emerald-800/40' : 'text-emerald-800 bg-emerald-50 border-emerald-200'} border px-2 py-0.5 rounded-md text-[11px]`}>
                      {isTripletaTicket(ticket) ? 'Polla Tripleta' : ticket.lotteryName}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`${isDark ? 'text-amber-300 bg-slate-950 border-slate-800' : 'text-amber-800 bg-amber-50 border-amber-200'} font-bold px-2 py-0.5 rounded-md border text-[11px] font-mono flex items-center gap-1`}>
                        <Calendar className="w-3 h-3 text-amber-500" /> {formatDateToDDMMYYYY(ticket.drawDate || (ticket.createdAt ? ticket.createdAt.split(' ')[0] : ''))}
                      </span>
                      <span className={`${isDark ? 'text-slate-300 bg-slate-950 border-slate-800' : 'text-slate-800 bg-slate-100 border-slate-200'} font-bold px-2 py-0.5 rounded-md border text-[11px] font-mono`}>
                        ⏰ {ticket.drawTime}
                      </span>
                    </div>
                  </div>

                  {/* Items Summary list */}
                  <div className={`my-2.5 p-2.5 ${isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-[#f8fafc] border-[#e2e8f0]'} rounded-2xl border space-y-2`}>
                    {isTripletaTicket(ticket) ? (
                      <div className="space-y-2">
                        <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-[#e2e8f0]'}`}>
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-500 mb-1 flex items-center gap-1">
                            <span>🎰 Loterías Seleccionadas:</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                            {getTripletaLotteryNames(ticket).map((lotName, idx) => (
                              <span key={idx} className={`px-2 py-0.5 rounded-md border ${isDark ? 'bg-slate-950 border-slate-800 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                                {idx + 1}. {lotName}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'} px-1`}>
                            Animalitos Seleccionados (Tripleta):
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-0.5">
                            {sortItemsAscending(getTripletaUniqueItems(ticket)).map((item, idx) => (
                              <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1.5 px-2 rounded-lg border truncate`}>
                                <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                                <span>{item.animal.emoji}</span>
                                <span className="truncate">{item.animal.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0 ? (
                      ticket.hoursBreakdown.map((hGroup, hIdx) => (
                        <div key={hIdx} className={`space-y-1 ${isDark ? 'bg-slate-900/40 border-slate-800/60' : 'bg-white border-[#e2e8f0]'} p-2 rounded-xl border`}>
                          <div className={`flex items-center justify-between text-[10px] font-bold ${isDark ? 'text-amber-300 border-slate-800/60' : 'text-amber-700 border-[#e2e8f0]'} border-b pb-1`}>
                            <span>⏰ Sorteo {hGroup.drawTime}</span>
                            <span className={`text-[9px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-normal`}>{hGroup.items.length} {hGroup.items.length === 1 ? 'jugada' : 'jugadas'}</span>
                          </div>
                          {(ticket.id?.startsWith('POL') || ticket.isPolla || ticket.lotteryName?.toLowerCase().includes('polla') || isPollaMode) ? (
                            <div className="grid grid-cols-2 gap-1.5 pt-1">
                              {sortItemsAscending(hGroup.items).map((item, idx) => (
                                <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}>
                                  <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                                  <span>{item.animal.emoji}</span>
                                  <span className="truncate">{item.animal.name}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            sortItemsAscending(hGroup.items).map((item, idx) => (
                              <div key={idx} className={`flex justify-between items-center text-xs px-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-sm">{item.animal.emoji}</span>
                                  <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} text-[11px] truncate`}>#{item.animal.number} {item.animal.name}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                                  {(!ticket.id?.startsWith('POL') && !ticket.isPolla && !ticket.lotteryName?.toLowerCase().includes('polla') && !isPollaMode) && (
                                    <span className="text-amber-500 font-bold">({item.multiplier}x)</span>
                                  )}
                                  <span className="text-emerald-500 font-bold">Bs. {item.amount.toFixed(2)}</span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      ))
                    ) : (
                      (ticket.id?.startsWith('POL') || ticket.isPolla || ticket.lotteryName?.toLowerCase().includes('polla') || isPollaMode) ? (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          {sortItemsAscending(ticket.items).map((item, idx) => (
                            <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}>
                              <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                              <span>{item.animal.emoji}</span>
                              <span className="truncate">{item.animal.name}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <>
                          <div className={`flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-[#64748b]'} px-1`}>
                            <span>Animalito Jugado</span>
                            <span>Monto</span>
                          </div>
                          {sortItemsAscending(ticket.items).map((item, idx) => (
                            <div key={idx} className={`flex justify-between items-center text-xs px-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                              <div className="flex items-center gap-1.5">
                                <span className="text-base">{item.animal.emoji}</span>
                                <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>#{item.animal.number} {item.animal.name}</span>
                                {(!ticket.id?.startsWith('POL') && !ticket.isPolla && !ticket.lotteryName?.toLowerCase().includes('polla') && !isPollaMode) && (
                                  <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#64748b]'} font-mono`}>({item.multiplier}x)</span>
                                )}
                              </div>
                              <span className="font-mono font-bold text-emerald-500">
                                Bs. {item.amount.toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </>
                      )
                    )}
                  </div>
                </div>

                {/* Amounts & Action Button */}
                <div className={`pt-2 border-t ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} space-y-2`}>
                  <div className="flex justify-between items-center text-xs">
                    <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Total Apostado:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} font-mono`}>Bs. {ticket.totalAmount.toFixed(2)}</span>
                  </div>



                  <div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTicket(ticket);
                      }}
                      className={`w-full ${
                        isDark 
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                      } py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer`}
                    >
                      <QrCode className="w-4 h-4 text-amber-500" />
                      <span>Ver Comprobante</span>
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Ticket Modal Receipt */}
      {selectedTicket && (
        <div id="ticket-receipt-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
          <div id="ticket-receipt-modal-dialog" className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-2xl'} border rounded-3xl p-6 w-full max-w-sm shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-200`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-base flex items-center gap-2`}>
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                <span>Comprobante de Boleto</span>
              </h3>
              <button
                onClick={() => setSelectedTicket(null)}
                className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'} font-bold text-lg p-1`}
              >
                ✕
              </button>
            </div>

            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-3 font-mono text-xs shadow-inner`}>
              <div className={`text-center border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-2.5`}>
                <div className="flex justify-center mb-2">
                  <div className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full ${isDark ? 'bg-slate-900' : 'bg-white'} border-2 border-amber-400/50 p-0.5 shadow-lg shadow-amber-500/10 flex items-center justify-center overflow-hidden`}>
                    <img
                      src={agencyLogo}
                      alt="Logo Polla Flor de Margarita"
                      className="w-full h-full object-cover rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <div className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-sm`}>POLLA FLOR DE MARGARITA</div>
                <div className="text-[10px] text-amber-500 font-semibold uppercase tracking-widest">Agencia Oficial Animalitos</div>
                <div className={`text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-600'} font-bold mt-1`}>ID: {selectedTicket.id}</div>
                <div className={`text-[10px] ${isDark ? 'text-emerald-400' : 'text-emerald-600'} font-bold`}>{selectedTicket.createdAt || formatCurrentSystemDateTime()}</div>
              </div>

              <div className="space-y-1.5">
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Cliente / Jugador:</span>
                  <span className={`${isDark ? 'text-white' : 'text-[#182238]'} font-bold`}>{selectedTicket.userName || 'Cliente Taquilla'}</span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Lotería:</span>
                  <span className={`${isDark ? 'text-white' : 'text-[#182238]'} font-bold`}>
                    {(selectedTicket.lotteryName || '')
                      .replace(/\s*\([^)]*Polla[^)]*\)/gi, '')
                      .replace(/\s*\(Polla\)/gi, '')
                      .trim()}
                  </span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Fecha del Sorteo:</span>
                  <span className={`${isDark ? 'text-amber-400 font-black' : 'text-amber-700 font-black'}`}>{formatDateToDDMMYYYY(selectedTicket.drawDate || (selectedTicket.createdAt ? selectedTicket.createdAt.split(' ')[0] : ''))}</span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Hora de Sorteo:</span>
                  <span className={`${isDark ? 'text-white' : 'text-[#182238]'} font-bold`}>{selectedTicket.drawTime}</span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Estado:</span>
                  <span className={`font-black uppercase ${
                    selectedTicket.status === 'won' ? 'text-emerald-500' : selectedTicket.status === 'pending' ? 'text-amber-500' : 'text-rose-500'
                  }`}>
                    {selectedTicket.status === 'won' ? '🏆 GANADOR' : selectedTicket.status === 'pending' ? '⏳ PENDIENTE' : '❌ PERDEDOR'}
                  </span>
                </div>
              </div>

              <div className={`border-t border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} py-2.5 space-y-2`}>
                {isTripletaTicket(selectedTicket) ? (
                  <div className="space-y-2.5">
                    <div className={`text-[10px] font-sans font-black text-amber-500 uppercase tracking-wide flex items-center justify-between border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-1`}>
                      <span>TRIPLETA MULTILOTERÍA</span>
                      <span>{selectedTicket.items?.[0]?.multiplier || 1000}x</span>
                    </div>

                    <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'} space-y-1.5`}>
                      <div className="text-[10px] font-mono font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1">
                        <span>🎰 Loterías Seleccionadas ({getTripletaLotteryNames(selectedTicket).length}):</span>
                      </div>
                      <div className="flex flex-col gap-1.5 pt-0.5">
                        {getTripletaLotteryNames(selectedTicket).map((lotName, idx) => (
                          <div key={idx} className={`flex items-center gap-2 text-xs font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] flex items-center justify-center font-black shrink-0 border border-emerald-500/30">
                              {idx + 1}
                            </span>
                            <span className="truncate">🎰 {lotName}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider px-0.5">
                        Animalitos Jugados:
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        {sortItemsAscending(getTripletaUniqueItems(selectedTicket)).map((item, idx) => (
                          <div key={idx} className={`flex items-center gap-1.5 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1.5 px-2 rounded-xl border truncate`}>
                            <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                            <span>{item.animal.emoji}</span>
                            <span className="truncate">{item.animal.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : selectedTicket.hoursBreakdown && selectedTicket.hoursBreakdown.length > 0 ? (
                  selectedTicket.hoursBreakdown.map((hGroup, hIdx) => (
                    <div key={hIdx} className={`space-y-1 ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'} p-2.5 rounded-xl border`}>
                      <div className={`flex items-center justify-between text-[11px] font-sans font-bold text-amber-500 border-b ${isDark ? 'border-slate-800/80' : 'border-slate-200'} pb-1`}>
                        <span>⏰ Sorteo: {hGroup.drawTime}</span>
                        <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>({hGroup.items.length} {hGroup.items.length === 1 ? 'animalito' : 'animalitos'})</span>
                      </div>
                      {(selectedTicket.id?.startsWith('POL') || selectedTicket.isPolla || selectedTicket.lotteryName?.toLowerCase().includes('polla') || isPollaMode) ? (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          {sortItemsAscending(hGroup.items).map((item, idx) => (
                            <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}>
                              <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                              <span>{item.animal.emoji}</span>
                              <span className="truncate">{item.animal.name}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        sortItemsAscending(hGroup.items).map((item, idx) => (
                          <div key={idx} className={`flex justify-between items-center ${isDark ? 'text-white' : 'text-slate-800'} font-sans font-bold text-xs pl-1`}>
                            <span>
                              {item.animal.emoji} #{item.animal.number} {item.animal.name}
                            </span>
                            <div className="flex items-center gap-2 font-mono">
                              <span className="text-amber-500 text-[11px]">({item.multiplier}x)</span>
                              <span className="text-emerald-500 font-bold">Bs. {item.amount.toFixed(2)}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ))
                ) : (
                  <div>
                    <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'} uppercase font-bold tracking-wider mb-1`}>Detalle de Jugadas:</div>
                    {(selectedTicket.id?.startsWith('POL') || selectedTicket.isPolla || selectedTicket.lotteryName?.toLowerCase().includes('polla') || isPollaMode) ? (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {sortItemsAscending(selectedTicket.items).map((item, idx) => (
                          <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}>
                            <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                            <span>{item.animal.emoji}</span>
                            <span className="truncate">{item.animal.name}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      sortItemsAscending(selectedTicket.items).map((item, idx) => (
                        <div key={idx} className={`flex justify-between ${isDark ? 'text-white' : 'text-slate-800'} font-sans font-bold`}>
                          <span>
                            {item.animal.emoji} #{item.animal.number} {item.animal.name}
                            {` (${item.multiplier}x)`}
                          </span>
                          <span className="text-emerald-500 font-mono">Bs. {item.amount.toFixed(2)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className={`flex justify-between text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} pt-1`}>
                <span>TOTAL APOSTADO:</span>
                <span className="text-emerald-500 font-mono">Bs. {selectedTicket.totalAmount.toFixed(2)}</span>
              </div>



              {/* Security Code */}
              <div className={`pt-2 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'} text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} text-center space-y-0.5`}>
                <div className={`font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>CÓDIGO DE SEGURIDAD:</div>
                <div className={`${isDark ? 'text-emerald-400' : 'text-emerald-600'} font-mono font-black tracking-widest`}>{selectedTicket.securityCode}</div>
              </div>

              <div className="flex justify-center pt-2">
                <div className="p-2 bg-white rounded-xl shadow-md border border-slate-200">
                  <QrCode className="w-20 h-20 text-slate-950" />
                </div>
              </div>

              {/* Footer Legend */}
              <div className={`pt-2 border-t ${isDark ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'} text-[10px] text-center font-mono font-bold space-y-0.5 leading-tight`}>
                <div>*** Verifique su Ticket ***</div>
                <div>*** Caduca a los 3 días ***</div>
                <div>*** Gracias por su Compra ***</div>
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={(e) => handleSendToWhatsAppAgent(selectedTicket, e)}
                className="w-1/3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg shadow-emerald-600/30"
                title="Enviar comprobante oficial del ticket por WhatsApp al número del cliente"
              >
                <Send className="w-4 h-4 text-white" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  printTicketLocally(selectedTicket);
                }}
                className={`w-1/3 ${isDark ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20' : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-md'} py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer`}
                title="Abrir ventana e iniciar panel de impresión para seleccionar la impresora local"
              >
                <Printer className="w-4 h-4" /> Imprimir
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteTargetTicket(selectedTicket);
                  setDeleteAdminPassword('');
                  setDeleteError('');
                }}
                className="bg-red-500/15 hover:bg-red-500/25 text-red-400 hover:text-red-300 border border-red-500/30 font-bold px-2.5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                title="Anular boleto y reembolsar saldo al usuario (Requiere clave de Admin)"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" /> Anular
              </button>
              <button
                onClick={() => setSelectedTicket(null)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-1.5 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean by Date Confirmation Modal (Admin only) */}
      {isAdmin && isCleanModalOpen && (
        <div id="ticket-clean-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
          <div id="ticket-clean-modal-dialog" className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-2xl'} border rounded-3xl p-6 w-full max-w-lg shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-200 space-y-5`}>
            
            {/* Modal Header */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-500">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-lg tracking-tight`}>
                      {isTripletaMode ? 'Limpiar Historial de Tripleta Millonaria' : isPollaMode ? 'Limpiar Historial de Polla Millonaria' : 'Limpiar Historial de Lotería & Apuestas'}
                    </h3>
                    <span className="text-[10px] bg-red-500/20 text-red-500 border border-red-500/30 px-2 py-0.5 rounded-full font-bold">
                      🛡️ Admin
                    </span>
                  </div>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    {isTripletaMode
                      ? 'Depuración exclusiva de jugadas de Tripleta Millonaria por fecha'
                      : isPollaMode 
                      ? 'Depuración exclusiva de jugadas de Polla Millonaria por fecha' 
                      : 'Depuración exclusiva de boletos de Lotería tradicional por fecha'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCleanModalOpen(false)}
                className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'} font-bold text-lg p-1`}
              >
                ✕
              </button>
            </div>

            {/* Date Picker & Quick Select */}
            <div className={`space-y-3 ${isDark ? 'bg-slate-950/80 border-slate-800/80' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-4`}>
              <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} flex items-center gap-1.5`}>
                <Calendar className="w-4 h-4 text-emerald-500" />
                <span>1. Selecciona la Fecha del Sorteo a limpiar:</span>
              </label>

              <input
                type="date"
                value={cleanTargetDate}
                onChange={(e) => setCleanTargetDate(e.target.value)}
                className={`w-full ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'} border focus:border-red-500 text-sm font-semibold rounded-xl px-4 py-2.5 focus:outline-none transition`}
              />

              {uniqueDates.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'} font-bold uppercase tracking-wider`}>Fechas con boletos registrados:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {uniqueDates.slice(0, 6).map((d) => {
                      const countOnDate = scopedTickets.filter(t => t.drawDate === d || (t.createdAt && t.createdAt.startsWith(d))).length;
                      const isSelected = cleanTargetDate === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setCleanTargetDate(d)}
                          className={`text-xs px-2.5 py-1 rounded-xl font-bold transition flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-red-500 text-slate-950 shadow-md font-black'
                              : isDark ? 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800' : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200'
                          }`}
                        >
                          <span>{d === todayStr ? 'Hoy' : formatDateToDDMMYYYY(String(d))}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                            isSelected ? 'bg-slate-950/30 text-slate-950 font-black' : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {countOnDate}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Status Filter Option */}
            <div className="space-y-2">
              <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                2. Filtrar por tipo de boletos:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'pending', label: 'Pendientes' },
                  { id: 'won', label: 'Ganadores' },
                  { id: 'lost', label: 'No Ganadores' },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCleanTargetStatus(st.id as any)}
                    className={`py-2 px-2 text-xs font-bold rounded-xl border transition text-center ${
                      cleanTargetStatus === st.id
                        ? isDark ? 'bg-slate-800 border-red-500/80 text-red-400 shadow-sm font-black' : 'bg-red-50 border-red-300 text-red-700 shadow-sm font-black'
                        : isDark ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Impact Summary Box */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-4 space-y-2`}>
              <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase tracking-wider flex items-center justify-between`}>
                <span>Resumen de impacto</span>
                <span className={`text-xs font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Fecha: {cleanTargetDate}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className={`${isDark ? 'bg-slate-900/80 border-slate-800/80' : 'bg-white border-slate-200'} rounded-xl p-3 border`}>
                  <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-bold`}>Boletos a eliminar</div>
                  <div className={`text-xl font-black ${ticketsToClean.length > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                    {ticketsToClean.length}
                  </div>
                </div>
                <div className={`${isDark ? 'bg-slate-900/80 border-slate-800/80' : 'bg-white border-slate-200'} rounded-xl p-3 border`}>
                  <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-bold`}>Monto Total</div>
                  <div className={`text-xl font-black font-mono ${ticketsToClean.length > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                    Bs. {cleanTotalAmount.toFixed(2)}
                  </div>
                </div>
              </div>

              {isCleanTargetProtected ? (
                <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center mt-2 font-bold flex flex-col gap-1">
                  <span>⛔ Protegido: Los boletos elaborados el {formatDateToDDMMYYYY(cleanTargetDate)} ({cleanTargetDateAgeDays} día(s) de antigüedad) no han cumplido el período de caducidad (3 días).</span>
                  <span className="text-[10px] opacity-80 font-normal">Únicamente es posible eliminar boletos con 3 o más días transcurridos desde su fecha de elaboración.</span>
                </div>
              ) : ticketsToClean.length === 0 ? (
                <div className="text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 text-center mt-2 font-medium">
                  No hay boletos expirados (a partir del 3er día) para la fecha de elaboración y estado seleccionados.
                </div>
              ) : null}
            </div>

            {/* Warning Note */}
            <div className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                Regla de Caducidad Oficial: Solamente los boletos con 3 o más días de elaborados (a partir del tercer día) pueden ser eliminados permanentemente del sistema. La acción quedará registrada en el módulo de auditoría.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsCleanModalOpen(false)}
                className={`w-1/3 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} py-3 rounded-2xl text-xs font-bold transition`}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={ticketsToClean.length === 0 || isCleanTargetProtected}
                onClick={handleExecuteCleanByDate}
                className="w-2/3 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-3 rounded-2xl text-xs shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {isCleanTargetProtected
                    ? 'Boletos Protegidos (<= 3 Días)'
                    : ticketsToClean.length > 0
                    ? `Eliminar ${ticketsToClean.length} Boletos Expirados`
                    : 'Sin Boletos para Eliminar'}
                </span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Absolute Winner Modal */}
      <AbsoluteWinnerModal
        isOpen={isWinnerModalOpen}
        onClose={() => setIsWinnerModalOpen(false)}
        moduleMode={mode}
        theme={theme}
        tickets={tickets}
        draws={draws}
        bancaConfig={bancaConfig}
        currentUser={currentUser}
        players={players}
        onUserUpdate={onUserUpdate}
        onUpdatePlayers={onUpdatePlayers}
        onUpdateTickets={onUpdateTickets}
        onUpdateBancaConfig={onUpdateBancaConfig}
        onAddHistoryLog={onAddHistoryLog}
      />

      {/* Delete Single Ticket Authorization Modal */}
      {deleteTargetTicket && (
        <div id="delete-ticket-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-scale-in relative`}>
            
            <div className="flex items-start justify-between border-b pb-3 border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center font-bold shrink-0 border border-red-500/30">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${isDark ? 'text-white' : 'text-slate-900'} leading-tight`}>
                    Eliminar Boleto & Revertir Apuesta
                  </h3>
                  <p className="text-[11px] text-amber-500 font-bold flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Requiere Autorización de Administrador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTargetTicket(null)}
                className="text-slate-400 hover:text-white font-bold text-lg p-1"
              >
                ✕
              </button>
            </div>

            {/* Ticket Info Preview Card */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-3.5 space-y-2 text-xs`}>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Boleto a Eliminar:</span>
                <span className="font-mono font-black text-white bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                  {deleteTargetTicket.id}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Participante:</span>
                <span className="font-bold text-white">{deleteTargetTicket.userName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Lotería / Sorteo:</span>
                <span className="font-bold text-amber-400">{deleteTargetTicket.lotteryName} ({deleteTargetTicket.drawTime})</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-800/80">
                <span className="text-slate-300 font-bold uppercase tracking-wider text-[11px]">Monto a Reembolsar:</span>
                <span className="text-emerald-400 font-black text-sm font-mono bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  +Bs. {deleteTargetTicket.totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleConfirmDeleteSingleTicket} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold text-amber-400 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    <span>Clave de Administrador *</span>
                  </span>
                  <span className="text-[10px] opacity-80">Se verificará la clave del sistema</span>
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  placeholder="Ingresa clave de Administrador..."
                  value={deleteAdminPassword}
                  onChange={(e) => setDeleteAdminPassword(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-amber-500/40 text-white placeholder:text-slate-600' : 'bg-white border-amber-500/40 text-slate-900'} border rounded-xl py-2.5 px-3.5 text-xs font-mono font-bold focus:outline-none focus:border-amber-400`}
                />
              </div>

              {deleteError && (
                <div className="bg-red-500/15 border border-red-500/30 text-red-400 text-xs rounded-xl p-3 font-semibold flex items-center gap-2 animate-shake">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{deleteError}</span>
                </div>
              )}

              <p className="text-[10px] text-slate-400 leading-relaxed bg-amber-500/5 p-2.5 rounded-xl border border-amber-500/20">
                ⚡ Al confirmar, el boleto será removido permanentemente y se acreditarán <strong>Bs. {deleteTargetTicket.totalAmount.toFixed(2)}</strong> de vuelta al saldo disponible de <strong>{deleteTargetTicket.userName}</strong>.
              </p>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetTicket(null)}
                  className="w-1/3 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2.5 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 text-white py-2.5 rounded-xl text-xs font-black transition shadow-lg shadow-red-600/30 flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Revertir & Eliminar</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
