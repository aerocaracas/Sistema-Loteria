import React, { useState, useEffect } from 'react';
import { Animalito, Draw, Lottery, Ticket, User, BetType, BettingConfig, BetItem, TicketHourGroup, BancaConfig, IncomingWhatsAppMessage, WhatsAppVipGroup } from '../types';
import { OFFICIAL_ANIMALITOS, OFFICIAL_LOTTERIES } from '../data/animalitos';
import { INITIAL_BETTING_CONFIG } from '../data/initialState';
import { LotteryConfigModal } from './LotteryConfigModal';
import { MinBetConfigModal } from './MinBetConfigModal';
import { DailyDrawWinnersModal } from './DailyDrawWinnersModal';
import { AbsoluteWinnerModal } from './AbsoluteWinnerModal';
import { FullCalendarModal } from './FullCalendarModal';
import { formatDateToDDMMYYYY } from '../utils/dateUtils';
import { printLoteriaTicketLocally, printPollaDailyTicketsResultsReport } from '../utils/printUtils';
import agencyLogo from '../assets/images/flor_de_margarita_logo.png';
import { normalizeDateToYYYYMMDD, resolveTicketsWithDraws } from '../utils/ticketUtils';
import { 
  Search, 
  Clock, 
  Trash2, 
  CheckCircle2, 
  Ticket as TicketIcon, 
  Sparkles, 
  Zap, 
  AlertCircle,
  QrCode,
  Printer,
  Layers,
  Lock,
  Building2,
  Settings2,
  Sliders,
  DollarSign,
  User as UserIcon,
  UserCheck,
  UserPlus,
  Users,
  ChevronDown,
  Phone,
  Wallet,
  Copy,
  X,
  Trophy,
  Flame,
  Award,
  Dice5,
  Sun,
  Sunset,
  Calendar,
  BarChart3,
  ListOrdered,
  MessageSquare,
  Dices,
  Send
} from 'lucide-react';
import confetti from 'canvas-confetti';

export interface LoteriaApuestasProps {
  initialMainTab?: 'terminal' | 'resultados';
  theme?: 'light' | 'dark' | 'system';
  currentUser: User;
  onUserUpdate: (user: User) => void;
  players?: User[];
  onAddPlayer?: (player: User) => void;
  onUpdatePlayer?: (player: User) => void;
  draws: Draw[];
  onAddTicket: (ticket: Ticket) => void;
  lotteries?: Lottery[];
  onAddLottery?: (lottery: Lottery) => void;
  onUpdateLotteries?: (lotteries: Lottery[]) => void;
  bettingConfig?: BettingConfig;
  onUpdateBettingConfig?: (config: BettingConfig) => void;
  bancaConfig?: BancaConfig;
  incomingMessages?: IncomingWhatsAppMessage[];
  onUpdateDraws?: (draws: Draw[]) => void;
  tickets?: Ticket[];
  onUpdateTickets?: (tickets: Ticket[]) => void;
  onUpdatePlayers?: (players: User[]) => void;
  onAddHistoryLog?: (log: any) => void;
  onOpenWheelModal?: (draw: Draw) => void;
}

export type PollaTerminalProps = LoteriaApuestasProps;

const parseTimeStringToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const clean = timeStr.trim();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*([AP]\.?M\.?)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3].replace(/\./g, '').toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return parseInt(match24[1], 10) * 60 + parseInt(match24[2], 10);
  }
  return 0;
};

// Cierre de apuestas: minutos de antelación antes de la hora programada para cada sorteo
const getDrawCutoffMinutes = (timeStr: string, cutoffAdvanceMinutes: number = 15): number => {
  const drawMinutes = parseTimeStringToMinutes(timeStr);
  return Math.max(0, drawMinutes - cutoffAdvanceMinutes);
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

const getDrawCutoffTimeStr = (timeStr: string, cutoffAdvanceMinutes: number = 15): string => {
  const cutoffMinutes = getDrawCutoffMinutes(timeStr, cutoffAdvanceMinutes);
  return formatMinutesTo12Hour(cutoffMinutes);
};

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

// Determina si un sorteo ya cerró sus apuestas (aplica cierre de antelación antes del sorteo)
const isDrawTimePassed = (timeStr: string, now: Date, cutoffAdvanceMinutes: number = 15): boolean => {
  const currentSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const cutoffMinutes = getDrawCutoffMinutes(timeStr, cutoffAdvanceMinutes);
  const cutoffSeconds = cutoffMinutes * 60;
  return currentSeconds >= cutoffSeconds;
};

// Determina si una hora pertenece al turno de la mañana (antes de las 12:00 PM)
const isMorningHour = (timeStr: string): boolean => {
  const mins = parseTimeStringToMinutes(timeStr);
  return mins < 12 * 60;
};

// Ordena los horarios cronológicamente
const sortHoursChronologically = (hours: string[]): string[] => {
  return [...hours].sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
};

const formatTo12HourString = (timeStr: string): string => {
  if (!timeStr) return '12:00 PM';
  return formatMinutesTo12Hour(parseTimeStringToMinutes(timeStr));
};

const getLastDrawHour = (lottery: Lottery): string => {
  if (!lottery.scheduleHours || lottery.scheduleHours.length === 0) return '07:00 PM';
  const sortedAll = [...lottery.scheduleHours]
    .map(h => formatTo12HourString(h))
    .sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
  return sortedAll[sortedAll.length - 1] || '07:00 PM';
};

export const VENEZUELAN_BANKS = [
  { code: '0102', name: 'Banco de Venezuela' },
  { code: '0104', name: 'Venezolano de Crédito' },
  { code: '0105', name: 'Banco Mercantil' },
  { code: '0108', name: 'BBVA Provincial' },
  { code: '0114', name: 'Bancaribe' },
  { code: '0115', name: 'Banco Exterior' },
  { code: '0128', name: 'Banco Caroní' },
  { code: '0134', name: 'Banesco' },
  { code: '0137', name: 'Sofitasa' },
  { code: '0138', name: 'Banco Plaza' },
  { code: '0151', name: 'BFC Banco Fondo Común' },
  { code: '0156', name: '100% Banco' },
  { code: '0157', name: 'DelSur' },
  { code: '0163', name: 'Banco del Tesoro' },
  { code: '0166', name: 'Banco Agrícola de Venezuela' },
  { code: '0168', name: 'Bancrecer' },
  { code: '0169', name: 'Mi Banco' },
  { code: '0171', name: 'Banco Activo' },
  { code: '0172', name: 'Bancamiga' },
  { code: '0174', name: 'Banplus' },
  { code: '0175', name: 'Banco Bicentenario' },
  { code: '0177', name: 'BANFANB' },
  { code: '0191', name: 'BNC (Banco Nacional de Crédito)' },
];

const DEFAULT_WHATSAPP_GROUPS: WhatsAppVipGroup[] = [
  {
    id: 'vip-grp-1',
    name: '📢 Polla Flor de Margarita - VIP Premium',
    description: 'Grupo principal de transmisión oficial y apuestas VIP',
    memberCount: 240,
    firstPlacePercentage: 70,
    secondPlacePercentage: 30,
    isActive: true,
    createdAt: '2026-01-15',
  },
  {
    id: 'vip-grp-2',
    name: '🔥 Polla Express - Grupo Rápido',
    description: 'Grupo de apuestas rápidas y cierre express',
    memberCount: 180,
    firstPlacePercentage: 60,
    secondPlacePercentage: 40,
    isActive: true,
    createdAt: '2026-02-01',
  },
  {
    id: 'vip-grp-3',
    name: '💎 Club de Suerte VIP - Diamante',
    description: 'Apostadores de alto volumen y jugadas especiales',
    memberCount: 95,
    firstPlacePercentage: 80,
    secondPlacePercentage: 20,
    isActive: true,
    createdAt: '2026-02-10',
  },
];

export const LoteriaApuestas: React.FC<LoteriaApuestasProps> = ({
  initialMainTab,
  theme = 'dark',
  currentUser,
  onUserUpdate,
  players,
  onAddPlayer,
  onUpdatePlayer,
  draws,
  onAddTicket,
  lotteries,
  onAddLottery,
  onUpdateLotteries,
  bettingConfig = INITIAL_BETTING_CONFIG,
  onUpdateBettingConfig,
  bancaConfig,
  incomingMessages,
  onUpdateDraws = () => {},
  tickets = [],
  onUpdateTickets = () => {},
  onUpdatePlayers,
  onAddHistoryLog,
  onOpenWheelModal,
}) => {
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const availableLotteries = lotteries && lotteries.length > 0 ? lotteries : OFFICIAL_LOTTERIES;
  const availablePlayers = players && players.length > 0 ? players : [currentUser];

  // Main Tab Navigation inside LoteriaApuestas (Terminal vs Sub-menú Resultados)
  const [activeMainTab, setActiveMainTab] = useState<'terminal' | 'resultados'>(initialMainTab || 'terminal');
  const [activeResultsCategory, setActiveResultsCategory] = useState<'loterias' | 'polla' | 'tripleta' | 'whatsapp'>('loterias');
  const [resultsDate, setResultsDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [selectedWaGroupId, setSelectedWaGroupId] = useState<string>('vip-grp-1');

  useEffect(() => {
    if (initialMainTab) {
      setActiveMainTab(initialMainTab);
    }
  }, [initialMainTab]);

  // Draw winners modal state
  const [isWinnersModalOpen, setIsWinnersModalOpen] = useState(false);

  // Helper function to send ticket details via WhatsApp Agent
  const handleSendToWhatsAppAgent = (ticket: Ticket, prizeAmount?: number, hitsCount?: number) => {
    const participant = availablePlayers.find(
      (p) => p.id === ticket.userId || p.name.toLowerCase() === ticket.userName.toLowerCase()
    );
    const phone = participant?.phone || currentUser.phone || '';
    const cleanPhone = phone.replace(/[^\d+]/g, '');

    const hitsText = hitsCount !== undefined ? `\n🎯 *Aciertos:* ${hitsCount}` : '';
    const prizeText = prizeAmount ? `\n💰 *Premio Asignado:* Bs. ${prizeAmount.toLocaleString('es-VE', { minimumFractionDigits: 2 })}` : '';
    
    const message = `🤖 *AGENTE WHATSAPP - NOTIFICACIÓN OFICIAL DE JUGADA*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `👤 *Participante:* ${ticket.userName}\n` +
      `📱 *Teléfono:* ${phone || 'N/A'}\n` +
      `🎟️ *Ticket ID:* #${ticket.id}\n` +
      `🎰 *Lotería:* ${ticket.lotteryName}\n` +
      `📅 *Fecha:* ${formatDateToDDMMYYYY(ticket.drawDate || ticket.createdAt)}\n` +
      `🕒 *Hora:* ${ticket.drawTime || 'Múltiple'}\n` +
      `💵 *Monto Apostado:* Bs. ${ticket.totalAmount.toFixed(2)}` +
      `${hitsText}` +
      `${prizeText}\n` +
      `🔐 *Código de Seguridad:* ${ticket.securityCode}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `✅ *Enviado por Agente Receptor WhatsApp - Polla Flor de Margarita*`;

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

  // Player selection state
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(currentUser.id);
  const [isManualPlayerMode, setIsManualPlayerMode] = useState<boolean>(false);
  const [manualPlayerName, setManualPlayerName] = useState<string>('');
  const [manualPlayerPhone, setManualPlayerPhone] = useState<string>('');
  const [manualPlayerCedula, setManualPlayerCedula] = useState<string>('');
  const [manualPlayerBankName, setManualPlayerBankName] = useState<string>('Banesco');
  const [manualPlayerBankCode, setManualPlayerBankCode] = useState<string>('0134');

  // Modal player registration state
  const [isNewPlayerModalOpen, setIsNewPlayerModalOpen] = useState<boolean>(false);
  const [newPlayerModalName, setNewPlayerModalName] = useState<string>('');
  const [newPlayerModalCedula, setNewPlayerModalCedula] = useState<string>('');
  const [newPlayerModalPhone, setNewPlayerModalPhone] = useState<string>('');
  const [newPlayerModalBankName, setNewPlayerModalBankName] = useState<string>('Banesco');
  const [newPlayerModalBankCode, setNewPlayerModalBankCode] = useState<string>('0134');

  // MÓDULO OFICIAL LOTERÍA: Usuario único "Cliente Taquilla" sin límite de apuestas y sin requisito de saldo
  const activePlayerName = 'Cliente Taquilla';
  const activePlayerPhone = '+58 (Mostrador Directo)';
  const activePlayerCedula = 'V-00.000.000 (Taquilla)';
  const activePlayerBank = 'Pago Móvil / Efectivo Directo';
  const activePlayerBalance = 999999999;
  const activePlayerId = 'usr_cliente_taquilla';

  const [selectedLotteryId, setSelectedLotteryId] = useState<string>(() => availableLotteries[0]?.id || 'lotto-activo');
  const selectedLottery = selectedLotteryId === 'all'
    ? { 
        id: 'all', 
        name: 'Todas las Loterías', 
        scheduleHours: Array.from(new Set(availableLotteries.flatMap((l) => l.scheduleHours))).sort() 
      }
    : (availableLotteries.find((l) => l.id === selectedLotteryId) || availableLotteries[0]);

  const [isAddLotteryOpen, setIsAddLotteryOpen] = useState(false);
  const [isMinBetModalOpen, setIsMinBetModalOpen] = useState(false);
  const [isAbsoluteWinnerModalOpen, setIsAbsoluteWinnerModalOpen] = useState(false);

  const currentMinBet = bettingConfig.minBetAmount || 600;
  const rawQuickAmounts = (bettingConfig.quickAmounts && bettingConfig.quickAmounts.length > 0)
    ? bettingConfig.quickAmounts.filter(amt => amt >= 600)
    : [600, 1000, 2000, 5000, 10000, 20000];
  const currentQuickAmounts = rawQuickAmounts.length > 0 ? rawQuickAmounts : [600, 1000, 2000, 5000, 10000, 20000];
  
  // Real-time System Clock
  const [now, setNow] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Cierre de apuestas dinámico según configuración de administración
  const cutoffAdvance = bettingConfig?.cutoffMinutesAdvance ?? 15;
  const isEmergencyOverride = !!bettingConfig?.manualBettingClosureOverride;

  // Agrupar y organizar horarios: primero los de la mañana, luego los de la tarde
  const sortedAllHours = sortHoursChronologically(selectedLottery.scheduleHours);
  const morningScheduleHours = sortedAllHours.filter(isMorningHour);
  const afternoonScheduleHours = sortedAllHours.filter((h) => !isMorningHour(h));

  // Filter open schedule hours for currently selected lottery (ordenados cronológicamente)
  const openScheduleHours = isEmergencyOverride
    ? []
    : sortedAllHours.filter((timeStr) => !isDrawTimePassed(timeStr, now, cutoffAdvance));
  const openMorningHours = isEmergencyOverride
    ? []
    : morningScheduleHours.filter((h) => !isDrawTimePassed(h, now, cutoffAdvance));
  const openAfternoonHours = isEmergencyOverride
    ? []
    : afternoonScheduleHours.filter((h) => !isDrawTimePassed(h, now, cutoffAdvance));

  const [scheduleShiftFilter, setScheduleShiftFilter] = useState<'all' | 'morning' | 'afternoon'>('all');

  // Initial selectedTime defaults to first open draw or 'TODOS'
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    const open = availableLotteries[0].scheduleHours.filter(h => !isDrawTimePassed(h, new Date(), cutoffAdvance));
    return open.length > 0 ? open[0] : availableLotteries[0].scheduleHours[0];
  });

  const isAllDrawsSelected = selectedTime === 'TODOS';

  const handleAddNewLottery = (newLot: Lottery) => {
    if (onAddLottery) {
      onAddLottery(newLot);
    }
    setSelectedLotteryId(newLot.id);
    const open = newLot.scheduleHours.filter((h) => !isDrawTimePassed(h, now, cutoffAdvance));
    if (open.length > 0) {
      setSelectedTime(open[0]);
    } else {
      setSelectedTime('TODOS');
    }
  };

  const handleCreateNewPlayerFromModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerModalName.trim()) return;

    const newP: User = {
      id: `usr_${Math.floor(1000 + Math.random() * 9000)}`,
      name: newPlayerModalName.trim(),
      phone: newPlayerModalPhone.trim() || '+58 412-000-0000',
      cedula: newPlayerModalCedula.trim() || 'V-00.000.000',
      bankName: newPlayerModalBankName.trim() || 'Banesco',
      bankCode: newPlayerModalBankCode.trim() || '0134',
      balance: 1000.00,
      role: 'user',
      totalBets: 0,
      totalWins: 0,
    };

    if (onAddPlayer) {
      onAddPlayer(newP);
    }
    setSelectedPlayerId(newP.id);
    setIsManualPlayerMode(false);
    setNewPlayerModalName('');
    setNewPlayerModalCedula('');
    setNewPlayerModalPhone('');
    setNewPlayerModalBankName('Banesco');
    setNewPlayerModalBankCode('0134');
    setIsNewPlayerModalOpen(false);
  };

  useEffect(() => {
    if (selectedTime !== 'TODOS') {
      if (!selectedLottery.scheduleHours.includes(selectedTime) || isDrawTimePassed(selectedTime, now, cutoffAdvance)) {
        if (openScheduleHours.length > 0) {
          setSelectedTime(openScheduleHours[0]);
        } else {
          setSelectedTime('TODOS');
        }
      }
    }
  }, [selectedLottery, now, selectedTime, openScheduleHours, cutoffAdvance]);

  const betType: BetType = 'single';
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  
  // Multi-Hour Independent Animalitos Map with per-number amounts: { [hourKey: string]: Record<string, number> }
  const [selectedAnimalsByHour, setSelectedAnimalsByHour] = useState<{ [hourKey: string]: Record<string, number> }>({});
  const [ticketBetAmount, setTicketBetAmount] = useState<number>(600);

  const getHourKey = (lotteryId: string, time: string) => `${lotteryId}__${time}`;
  const currentHourKey = getHourKey(selectedLottery.id, selectedTime);

  const activeHourMap = selectedAnimalsByHour[currentHourKey] || {};
  const activeHourAnimalIds = Object.keys(activeHourMap);

  useEffect(() => {
    if (ticketBetAmount < currentMinBet) {
      setTicketBetAmount(currentMinBet || 600);
    }
  }, [currentMinBet, ticketBetAmount]);

  const [createdTicketsList, setCreatedTicketsList] = useState<Ticket[]>([]);
  const [createdTicket, setCreatedTicket] = useState<Ticket | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const lastDrawTime = getLastDrawHour(selectedLottery);

  // Polla Millonaria / Live Draws time calculation
  const targetUpcomingDrawTime = selectedTime && selectedTime !== 'TODOS' && !isDrawTimePassed(selectedTime, now, cutoffAdvance)
    ? selectedTime
    : (openScheduleHours.length > 0 ? openScheduleHours[0] : null);

  const calculateSecondsToDraw = (timeStr?: string | null): number => {
    if (!timeStr) return 0;
    const cutoffMinutes = getDrawCutoffMinutes(timeStr, cutoffAdvance);
    const targetSeconds = cutoffMinutes * 60;
    const currentSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const diff = targetSeconds - currentSeconds;
    return diff > 0 ? diff : 0;
  };

  const secondsLeftToDraw = calculateSecondsToDraw(targetUpcomingDrawTime);
  const isPollaClosed = isEmergencyOverride || openScheduleHours.length === 0;

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatSystemTime = (date: Date) => {
    return date.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  };

  const filteredAnimalitos = OFFICIAL_ANIMALITOS.filter((animal) => {
    const matchesSearch =
      animal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animal.number.includes(searchTerm);
    const matchesGroup = selectedGroup === 'all' || animal.group === selectedGroup;
    return matchesSearch && matchesGroup;
  });

  const animalGroups = Array.from(new Set(OFFICIAL_ANIMALITOS.map((a) => a.group)));

  const multiplier =
    betType === 'single'
      ? selectedLottery.payoutMultiplierSingle
      : selectedLottery.payoutMultiplierTripleta;

  // Maximum allowed animalitos matches the total number of draws configured for the lottery
  const maxAnimalsAllowed = selectedLottery.scheduleHours.length;

  const handleAnimalClick = (animal: Animalito) => {
    if (isEmergencyOverride) {
      setErrorMessage('Las apuestas se encuentran temporalmente pausadas por cierre manual de emergencia de la administración.');
      return;
    }
    if (selectedTime !== 'TODOS' && isDrawTimePassed(selectedTime, now, cutoffAdvance)) {
      const cutoffStr = getDrawCutoffTimeStr(selectedTime, cutoffAdvance);
      setErrorMessage(`Las apuestas para el sorteo de las ${selectedTime} cerraron a las ${cutoffStr} (${cutoffAdvance} minutos antes del sorteo).`);
      return;
    }
    if (selectedTime === 'TODOS' && openScheduleHours.length === 0) {
      setErrorMessage(`Todos los sorteos del día para esta lotería han cerrado sus apuestas (cierre ${cutoffAdvance} minutos antes de cada sorteo).`);
      return;
    }
    if (isPollaClosed) {
      setErrorMessage(`Todos los sorteos de la jornada han cerrado sus apuestas (cierre ${cutoffAdvance} minutos antes de cada sorteo).`);
      return;
    }
    setErrorMessage('');
    setSelectedAnimalsByHour((prev) => {
      const currentMap = { ...(prev[currentHourKey] || {}) };
      if (currentMap[animal.id] !== undefined) {
        delete currentMap[animal.id];
      } else {
        currentMap[animal.id] = Math.max(1, ticketBetAmount);
      }
      return {
        ...prev,
        [currentHourKey]: currentMap,
      };
    });
  };

  const handleRemoveAnimal = (animalId: string, hourKey = currentHourKey) => {
    setSelectedAnimalsByHour((prev) => {
      const currentMap = { ...(prev[hourKey] || {}) };
      delete currentMap[animalId];
      return {
        ...prev,
        [hourKey]: currentMap,
      };
    });
  };

  const handleUpdateAnimalAmount = (animalId: string, amount: number, hourKey = currentHourKey) => {
    setSelectedAnimalsByHour((prev) => {
      const currentMap = { ...(prev[hourKey] || {}) };
      if (currentMap[animalId] !== undefined) {
        currentMap[animalId] = Math.max(1, amount);
      }
      return {
        ...prev,
        [hourKey]: currentMap,
      };
    });
  };

  const handleApplyBetAmountToAll = (amount: number, hourKey = currentHourKey) => {
    const validAmt = Math.max(1, amount);
    setSelectedAnimalsByHour((prev) => {
      const currentMap = { ...(prev[hourKey] || {}) };
      Object.keys(currentMap).forEach((id) => {
        currentMap[id] = validAmt;
      });
      return {
        ...prev,
        [hourKey]: currentMap,
      };
    });
  };

  const handleClearHour = (hourKey = currentHourKey) => {
    setSelectedAnimalsByHour((prev) => {
      const copy = { ...prev };
      delete copy[hourKey];
      return copy;
    });
  };

  const handleClearAllHours = () => {
    setSelectedAnimalsByHour({});
  };

  const hoursWithBets = selectedLottery.scheduleHours.filter((timeStr) => {
    const k = getHourKey(selectedLottery.id, timeStr);
    const map = selectedAnimalsByHour[k];
    return map && Object.keys(map).length > 0;
  });

  const calculateTotals = () => {
    let totalSelectionsCount = 0;
    let grandTotalBet = 0;
    let grandTotalPotentialWin = 0;

    hoursWithBets.forEach((timeStr) => {
      const k = getHourKey(selectedLottery.id, timeStr);
      const animalMap = selectedAnimalsByHour[k] || {};
      Object.entries(animalMap).forEach(([_id, amt]: [string, number]) => {
        const numAmt = Number(amt) || 0;
        grandTotalBet += numAmt;
        totalSelectionsCount += 1;
        grandTotalPotentialWin += numAmt * multiplier;
      });
    });

    const todosKey = getHourKey(selectedLottery.id, 'TODOS');
    const todosAnimalMap = selectedAnimalsByHour[todosKey] || {};
    const todosEntries = Object.entries(todosAnimalMap);
    if (todosEntries.length > 0) {
      const todosCount = Math.max(openScheduleHours.length, 1);
      todosEntries.forEach(([_id, amt]: [string, number]) => {
        const numAmt = Number(amt) || 0;
        grandTotalBet += numAmt * todosCount;
        totalSelectionsCount += todosCount;
        grandTotalPotentialWin += numAmt * todosCount * multiplier;
      });
    }

    return { grandTotalBet, grandTotalPotentialWin, totalSelectionsCount };
  };

  const { grandTotalBet, grandTotalPotentialWin, totalSelectionsCount } = calculateTotals();

  const todayYMDStr = now.toISOString().split('T')[0];
  const currentLotteryTicketsToday = (tickets || []).filter((t) => {
    if (t.status === 'cancelled') return false;
    const matchesDate =
      t.drawDate === todayYMDStr ||
      (t.createdAt && t.createdAt.startsWith(todayYMDStr));
    const matchesLottery =
      t.lotteryId === selectedLottery.id ||
      t.lotteryName === selectedLottery.name ||
      (t.lotteryName && t.lotteryName.includes(selectedLottery.name));
    return matchesDate && matchesLottery;
  });

  const totalLotteryCollectedToday = currentLotteryTicketsToday.reduce(
    (sum, t) => sum + (t.totalAmount || 0),
    0
  );
  const totalLotteryTicketsCountToday = currentLotteryTicketsToday.length;

  const handlePlaceBet = async () => {
    setErrorMessage('');

    if (isEmergencyOverride) {
      setErrorMessage('Las apuestas se encuentran temporalmente pausadas por cierre manual de emergencia de la administración.');
      return;
    }

    if (isPollaClosed) {
      setErrorMessage(`Todos los sorteos del día para esta lotería han cerrado sus apuestas (cierre ${cutoffAdvance} minutos antes de cada sorteo). No se aceptan más jugadas.`);
      return;
    }

    if (!activePlayerName.trim()) {
      setErrorMessage('Por favor selecciona o ingresa el nombre del jugador para la jugada.');
      return;
    }

    // Process SINGLE BET with independent amounts per animalito
    const hourKeysToProcess: { time: string; animalMap: Record<string, number> }[] = [];

    hoursWithBets.forEach((timeStr) => {
      const k = getHourKey(selectedLottery.id, timeStr);
      const animalMap = selectedAnimalsByHour[k];
      if (animalMap && Object.keys(animalMap).length > 0) {
        hourKeysToProcess.push({ time: timeStr, animalMap });
      }
    });

    const todosKey = getHourKey(selectedLottery.id, 'TODOS');
    const todosAnimals = selectedAnimalsByHour[todosKey];
    if (todosAnimals && Object.keys(todosAnimals).length > 0) {
      hourKeysToProcess.push({ time: `TODOS (${openScheduleHours.length} Sorteos)`, animalMap: todosAnimals });
    }

    if (hourKeysToProcess.length === 0) {
      setErrorMessage('Por favor selecciona al menos un animalito en alguna hora de sorteo de la Polla.');
      return;
    }

    // Verificar que ninguna de las horas seleccionadas esté cerrada (cierre con antelación)
    const closedHoursSelected = hourKeysToProcess.filter((h) => {
      if (h.time.startsWith('TODOS')) {
        return openScheduleHours.length === 0;
      }
      return isDrawTimePassed(h.time, now, cutoffAdvance);
    });

    if (closedHoursSelected.length > 0) {
      setErrorMessage(
        `Las apuestas para el sorteo de las ${closedHoursSelected.map((h) => `${h.time} (cierre a las ${getDrawCutoffTimeStr(h.time, cutoffAdvance)})`).join(', ')} ya cerraron (${cutoffAdvance} minutos antes del sorteo).`
      );
      return;
    }

    for (const h of hourKeysToProcess) {
      if (Object.keys(h.animalMap).length > maxAnimalsAllowed) {
        setErrorMessage(`Solo se permite seleccionar un máximo de ${maxAnimalsAllowed} animalitos por jugada de Polla (${maxAnimalsAllowed} sorteos diarios en ${selectedLottery.name}).`);
        return;
      }
    }

    if (grandTotalBet <= 0) {
      setErrorMessage('Ingresa un monto válido para tu jugada de Polla.');
      return;
    }

    const localTodayYMD = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const utcTodayYMD = now.toISOString().split('T')[0];

    const getAnimalMaxLimit = (animalId: string): number => {
      if (bettingConfig?.animalitoLimits && bettingConfig.animalitoLimits[animalId] !== undefined) {
        return Number(bettingConfig.animalitoLimits[animalId]);
      }
      if (bettingConfig?.maxBetPerAnimal !== undefined) {
        return Number(bettingConfig.maxBetPerAnimal);
      }
      return 10000;
    };

    // Validar Límite Máximo por Animalito POR HORA DE SORTEO para el MÓDULO OFICIAL LOTERÍA
    for (const h of hourKeysToProcess) {
      for (const [aId, amt] of Object.entries(h.animalMap)) {
        const animalObj = OFFICIAL_ANIMALITOS.find((a) => a.id === aId);
        const maxAnimalLimit = getAnimalMaxLimit(aId);
        const currentAnimalTotalForHour = (tickets || []).reduce((sum, t) => {
          if ((t.status as string) === 'cancelled') return sum;
          if (t.gameType === 'polla' || t.isPolla) return sum;
          const matchesLottery =
            t.lotteryId === selectedLottery.id ||
            t.lotteryName === selectedLottery.name ||
            (t.lotteryName && t.lotteryName.includes(selectedLottery.name));
          const normDrawDate = normalizeDateToYYYYMMDD(t.drawDate);
          const normCreatedDate = normalizeDateToYYYYMMDD(t.createdAt);
          const matchesDate =
            normDrawDate === localTodayYMD ||
            normDrawDate === utcTodayYMD ||
            normCreatedDate === localTodayYMD ||
            normCreatedDate === utcTodayYMD;

          if (matchesLottery && matchesDate) {
            if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
              const hg = t.hoursBreakdown.find((g) => g.drawTime === h.time);
              if (hg) {
                const itemSum = hg.items
                  .filter((i) => i.animal.id === aId)
                  .reduce((s, i) => s + (i.amount || 0), 0);
                return sum + itemSum;
              }
            } else {
              const itemSum = (t.items || [])
                .filter((i) => i.animal.id === aId && (!i.drawTime || i.drawTime === h.time))
                .reduce((s, i) => s + (i.amount || 0), 0);
              return sum + itemSum;
            }
          }
          return sum;
        }, 0);

        if (maxAnimalLimit > 0 && (currentAnimalTotalForHour + amt) > maxAnimalLimit) {
          setErrorMessage(`⛔ El animalito #${animalObj?.number || aId} ${animalObj?.name || ''} supera su Límite Máximo para el sorteo de las ${h.time} en ${selectedLottery.name} (Acumulado para las ${h.time}: Bs. ${currentAnimalTotalForHour.toFixed(2)} + Apuesta: Bs. ${amt.toFixed(2)} > Límite: ${maxAnimalLimit} Bs.). Al culminar este sorteo, el número se libera automáticamente para el siguiente horario.`);
          return;
        }
      }
    }

    setIsSubmitting(true);

    try {
      const timestamp = formatCurrentSystemDateTime(now);
      const ticketId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
      const securityCode = `SEC-TCK-${ticketId.replace('TCK-', '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      const hoursBreakdown: TicketHourGroup[] = [];
      const allItems: BetItem[] = [];

      for (const h of hourKeysToProcess) {
        const hourItems: BetItem[] = Object.entries(h.animalMap).map(([id, amt]) => {
          const animal = OFFICIAL_ANIMALITOS.find((a) => a.id === id)!;
          return {
            animal,
            amount: amt,
            multiplier,
            drawTime: h.time,
          };
        });

        hoursBreakdown.push({
          drawTime: h.time,
          drawId: `draw_${selectedLottery.id}_${h.time.replace(/[\s:]/g, '')}`,
          items: hourItems,
        });

        allItems.push(...hourItems);
      }

      const drawTimeLabel = hourKeysToProcess.length === 1 
        ? hourKeysToProcess[0].time 
        : `${hourKeysToProcess.length} Horarios (${hourKeysToProcess.map(h => h.time).join(', ')})`;

      const singleTicket: Ticket = {
        id: ticketId,
        userId: activePlayerId,
        userName: activePlayerName,
        gameType: 'loteria',
        lotteryId: selectedLottery.id,
        lotteryName: selectedLottery.name,
        drawId: `draw_${selectedLottery.id}_${hourKeysToProcess[0].time.replace(/[\s:]/g, '')}`,
        drawTime: drawTimeLabel,
        drawDate: new Date().toISOString().split('T')[0],
        betType,
        items: allItems,
        hoursBreakdown,
        totalAmount: grandTotalBet,
        potentialWin: grandTotalPotentialWin,
        createdAt: timestamp,
        status: 'pending',
        securityCode,
        qrData: `https://loteria.app/verify/${ticketId}?code=${securityCode}`,
      };

      onAddTicket(singleTicket);

      setCreatedTicketsList([singleTicket]);
      setCreatedTicket(singleTicket);
      setSelectedAnimalsByHour({});

      confetti({
        particleCount: 75,
        spread: 80,
        origin: { y: 0.7 },
      });
    } catch (err: any) {
      setErrorMessage('Error al emitir el boleto de Polla: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

      {activeMainTab === 'resultados' ? (
        <div className="space-y-6 animate-fade-in">
          
          {/* Header Banner for Sub-menú Resultados */}
          <div className={`${
            isDark 
              ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border-slate-800 shadow-xl' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#fffbeb] border-[#e8ecf4] shadow-sm'
          } border rounded-3xl p-5 sm:p-6 transition-colors`}>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/60 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="bg-amber-500/10 text-amber-500 border border-amber-500/30 text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    Sub-Menú de Resultados Lotería y Apuestas
                  </span>
                </div>
                <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                  📊 Resultados por Categoría y Distribución de Premios
                </h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-3xl`}>
                  Consulta los aciertos ordenados de mayor a menor con la distribución por horario de Loterías & Apuestas
                </p>
              </div>

              {/* Date & Lottery Filters */}
              <div className="flex flex-col sm:items-end gap-1.5">
                <span className={`text-[11px] font-black uppercase tracking-wider ${isDark ? 'text-amber-400' : 'text-amber-700'} flex items-center gap-1.5`}>
                  <Calendar className="w-3.5 h-3.5" />
                  Seleccione Fecha & Lotería
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsCalendarModalOpen(true)}
                    className="flex items-center gap-2 bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-xl px-3.5 py-2 text-xs text-white font-bold transition cursor-pointer group shadow-sm"
                    title="Abrir calendario completo con fechas de resultados anteriores"
                  >
                    <Calendar className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                    <span>{formatDateToDDMMYYYY(resultsDate)}</span>
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 ml-1">
                      Calendario
                    </span>
                  </button>

                  <select
                    value={selectedLottery.id}
                    onChange={(e) => setSelectedLotteryId(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
                  >
                    <option value="all">🌐 Todas las Loterías</option>
                    {availableLotteries.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>



          </div>

          {/* CATEGORY 1: GANADORES LOTERÍAS */}
          {activeResultsCategory === 'loterias' && (() => {
            const isAnimalMatch = (playedAnimal: any, wAnimal: any) => {
              if (!playedAnimal || !wAnimal) return false;
              if (playedAnimal.id && wAnimal.id && playedAnimal.id === wAnimal.id) return true;
              const num1 = String(playedAnimal.number ?? '').trim();
              const num2 = String(wAnimal.number ?? '').trim();
              if (!num1 || !num2) return false;
              if (num1 === num2) return true;
              if (num1 === '00' && num2 === '00') return true;
              if (num1 === '0' && num2 === '0') return true;
              const p1 = parseInt(num1, 10);
              const p2 = parseInt(num2, 10);
              if (!isNaN(p1) && !isNaN(p2) && p1 === p2 && num1 !== '00' && num2 !== '00' && num1 !== '0' && num2 !== '0') return true;
              if (playedAnimal.name && wAnimal.name && playedAnimal.name.toLowerCase().trim() === wAnimal.name.toLowerCase().trim()) return true;
              return false;
            };

            const matchDrawTime = (t1?: string, t2?: string): boolean => {
              if (!t1 || !t2) return true;
              const s1 = t1.trim().toLowerCase().replace(/\s+/g, '');
              const s2 = t2.trim().toLowerCase().replace(/\s+/g, '');
              if (!s1 || !s2 || s1.startsWith('todos') || s2.startsWith('todos') || s1.includes('múltiple') || s2.includes('múltiple')) return true;
              if (s1 === s2) return true;
              const clean1 = s1.startsWith('0') ? s1.substring(1) : s1;
              const clean2 = s2.startsWith('0') ? s2.substring(1) : s2;
              return clean1 === clean2 || clean1.includes(clean2) || clean2.includes(clean1);
            };

            const isTicketWinningForDraw = (ticket: Ticket, drawTime: string, wAnimal: any) => {
              if (!ticket || !wAnimal || (ticket.status as string) === 'cancelled') return false;

              // 1. Check hoursBreakdown
              if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
                for (const hg of ticket.hoursBreakdown) {
                  const timeMatches = matchDrawTime(hg.drawTime, drawTime);
                  if (timeMatches && hg.items && hg.items.length > 0) {
                    if (hg.items.some((it) => isAnimalMatch(it.animal, wAnimal))) {
                      return true;
                    }
                  }
                }
              }

              // 2. Check flat items
              if (ticket.items && ticket.items.length > 0) {
                for (const item of ticket.items) {
                  const timeMatches = matchDrawTime(item.drawTime || ticket.drawTime, drawTime);
                  if (timeMatches && isAnimalMatch(item.animal, wAnimal)) {
                    return true;
                  }
                }
              }

              return false;
            };

            const getTicketDrawBetInfo = (t: Ticket, drawTime: string, wAnimal: any) => {
              let betAmt = 0;
              let mult = 30;
              if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
                const hg = t.hoursBreakdown.find((g) => matchDrawTime(g.drawTime, drawTime));
                if (hg && hg.items) {
                  const matchingItems = hg.items.filter((i) => isAnimalMatch(i.animal, wAnimal));
                  matchingItems.forEach((i) => {
                    betAmt += i.amount || 0;
                    if (i.multiplier) mult = i.multiplier;
                  });
                }
              } else if (t.items && t.items.length > 0) {
                const matchingItems = t.items.filter((i) => {
                  const timeMatches = matchDrawTime(i.drawTime || t.drawTime, drawTime);
                  return timeMatches && isAnimalMatch(i.animal, wAnimal);
                });
                matchingItems.forEach((i) => {
                  betAmt += i.amount || 0;
                  if (i.multiplier) mult = i.multiplier;
                });
              }

              if (betAmt === 0) betAmt = t.totalAmount || 0;
              const payout = t.actualPayout || betAmt * mult;
              return { betAmt, mult, payout };
            };

            // All tickets for selected lottery and date (normalized date comparison)
            const normResultsDate = normalizeDateToYYYYMMDD(resultsDate);
            const loteriaTickets = (tickets || []).filter((t) => {
              if ((t.status as string) === 'cancelled') return false;
              if (t.gameType === 'polla' || t.lotteryName?.toLowerCase().includes('polla')) return false;

              const matchesLottery =
                !selectedLottery?.id ||
                selectedLottery.id === 'all' ||
                t.lotteryId === selectedLottery.id ||
                t.lotteryName === selectedLottery.name ||
                (t.lotteryName && selectedLottery.name && t.lotteryName.toLowerCase().includes(selectedLottery.name.toLowerCase())) ||
                (selectedLottery.name && t.lotteryName && selectedLottery.name.toLowerCase().includes(t.lotteryName.toLowerCase()));

              const normTicketDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
              const matchesDate = !normResultsDate || normTicketDate === normResultsDate;

              return matchesLottery && matchesDate;
            });

            return (
              <div className="space-y-4">
                <div className={`p-4 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4]'} flex items-center justify-between flex-wrap gap-2`}>
                  <div>
                    <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Ganadores de Lotería Simple — {selectedLottery.name} ({formatDateToDDMMYYYY(resultsDate)})
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      Detalle de los animalitos ganadores por cada hora y los boletos con premio directo.
                    </p>
                  </div>
                  <div className="text-xs font-bold text-amber-500 bg-amber-500/10 px-3 py-1 rounded-xl border border-amber-500/20">
                    Total Boletos Registrados hoy: {loteriaTickets.length}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {selectedLottery.scheduleHours.map((time) => {
                    const targetDraw =
                      (draws || []).find(
                        (d) =>
                          (selectedLottery.id === 'all' ||
                            d.lotteryId === selectedLottery.id ||
                            d.lotteryName === selectedLottery.name) &&
                          (d.date === resultsDate || normalizeDateToYYYYMMDD(d.date) === normResultsDate) &&
                          (d.time === time || matchDrawTime(d.time, time)) &&
                          Boolean(d.winningAnimal)
                      ) ||
                      (draws || []).find(
                        (d) =>
                          (selectedLottery.id === 'all' ||
                            d.lotteryId === selectedLottery.id ||
                            d.lotteryName === selectedLottery.name) &&
                          (d.date === resultsDate || normalizeDateToYYYYMMDD(d.date) === normResultsDate) &&
                          (d.time === time || matchDrawTime(d.time, time))
                      );
                    const isDrawn = targetDraw?.status === 'completed' && targetDraw.winningAnimal;
                    const winningAnimal = targetDraw?.winningAnimal;

                    const localTodayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                    const utcTodayStr = now.toISOString().split('T')[0];
                    const isToday = normResultsDate === localTodayStr || normResultsDate === utcTodayStr;
                    const isPastDate = Boolean(normResultsDate) && normResultsDate < localTodayStr && normResultsDate !== utcTodayStr;
                    const drawMinutes = parseTimeStringToMinutes(time);
                    const currentMinutesNow = now.getHours() * 60 + now.getMinutes();
                    const isSchedulePassed = isPastDate || (isToday && currentMinutesNow >= drawMinutes);
                    const isRealizado = isSchedulePassed || Boolean(isDrawn);

                    const winningTicketsForDraw = loteriaTickets.filter((t) => {
                      if (!winningAnimal) return false;
                      return isTicketWinningForDraw(t, time, winningAnimal);
                    });

                    return (
                      <div
                        key={time}
                        className={`p-4 rounded-2xl border ${
                          isDrawn
                            ? isDark
                              ? 'bg-slate-950/90 border-emerald-500/30'
                              : 'bg-white border-emerald-200 shadow-sm'
                            : isDark
                            ? 'bg-slate-950/50 border-slate-800/80 opacity-70'
                            : 'bg-slate-50 border-slate-200 opacity-80'
                        } space-y-3`}
                      >
                        <div className="flex items-center justify-between border-b pb-2.5 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-emerald-500" />
                            <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                              Sorteo {time}
                            </span>
                          </div>
                          {isRealizado ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 shrink-0">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>Realizado</span>
                              {winningAnimal && (
                                <span
                                  className="ml-0.5 px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 font-black"
                                  title={`${winningAnimal.emoji} ${winningAnimal.name}`}
                                >
                                  #{winningAnimal.number}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 shrink-0">
                              Pendiente
                            </span>
                          )}
                        </div>

                        {isDrawn && winningAnimal && (
                          <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/20 to-cyan-500/10 border border-emerald-500/30 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-lg shadow-md">
                                #{winningAnimal.number}
                              </div>
                              <div>
                                <div className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                                  Número Ganador
                                </div>
                                <div className="text-sm font-bold text-white flex items-center gap-1">
                                  <span>{winningAnimal.emoji}</span>
                                  <span>{winningAnimal.name}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                            <span>Boletos Ganadores ({winningTicketsForDraw.length})</span>
                          </div>
                          {winningTicketsForDraw.length > 0 ? (
                            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                              {winningTicketsForDraw.map((t) => {
                                const { betAmt, payout } = getTicketDrawBetInfo(t, time, winningAnimal);
                                return (
                                  <div
                                    key={t.id}
                                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs hover:border-emerald-500/40 transition"
                                  >
                                    <div>
                                      <div className="font-bold text-white flex items-center gap-1">
                                        <span className="font-mono text-emerald-400">#{t.id}</span>
                                        <span className="text-[10px] text-slate-300">({t.userName})</span>
                                      </div>
                                      <div className="text-[10px] text-slate-400 font-mono">
                                        Apostado: Bs. {betAmt.toFixed(2)}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className="text-right">
                                        <div className="font-black text-amber-400 font-mono text-xs">
                                          Bs. {payout.toFixed(2)}
                                        </div>
                                        <span className="text-[9px] font-bold text-emerald-400 uppercase">Premio Directo</span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleSendToWhatsAppAgent(t, payout)}
                                        className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-extrabold text-[10px] flex items-center gap-1 transition cursor-pointer shrink-0"
                                        title="Enviar notificación por Agente WhatsApp al número telefónico del participante"
                                      >
                                        <Send className="w-3 h-3 text-emerald-400" />
                                        <span>WhatsApp</span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-500 italic p-2 rounded-xl bg-slate-900/40 border border-slate-800/60 text-center">
                              {isDrawn ? 'No hubo acertantes directos para esta hora.' : 'Sin datos hasta ejecutar el sorteo.'}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}



        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Banner & Active Lottery Selector */}
      <div className={`${
        isDark 
          ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-4 sm:p-6 relative overflow-hidden transition-colors`}>
        
        {/* Glow Accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} relative z-10`}>
          
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`${
                isDark 
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              } text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border`}>
                <Zap className="w-3.5 h-3.5 text-emerald-500" />
                Módulo Oficial Lotería
              </span>
            </div>
            <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
              🎰 Terminal Lotería
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
              Emisión de jugadas directas y tripletas por horario de sorteo durante toda la jornada.
            </p>
          </div>

          {/* Real-time System Clock & Draw Countdown */}
          <div className="flex flex-nowrap items-center gap-2 sm:gap-3 overflow-x-auto max-w-full">
            {/* Monto Jugado & Total Boletos Stat Card */}
            <div className={`flex items-center gap-3 ${
              isDark ? 'bg-amber-950/40 border-amber-500/40 text-amber-200' : 'bg-amber-50 border-amber-300 text-amber-950 shadow-sm'
            } border rounded-2xl p-2.5 px-3.5 shadow-inner shrink-0`}>
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm shrink-0 shadow-md">
                💰
              </div>
              <div className="flex items-center gap-3">
                <div>
                  <div className={`text-[10px] ${isDark ? 'text-amber-400' : 'text-amber-800'} uppercase font-extrabold tracking-wider`}>
                    Monto Jugado
                  </div>
                  <div className={`text-xs sm:text-sm font-mono font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    Bs. {totalLotteryCollectedToday.toFixed(2)}
                  </div>
                </div>
                <div className={`h-6 w-px ${isDark ? 'bg-amber-500/30' : 'bg-amber-300'}`} />
                <div>
                  <div className={`text-[10px] ${isDark ? 'text-amber-400' : 'text-amber-800'} uppercase font-extrabold tracking-wider`}>
                    TOTAL BOLETOS
                  </div>
                  <div className={`text-xs sm:text-sm font-mono font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    {totalLotteryTicketsCountToday} {totalLotteryTicketsCountToday === 1 ? 'Boleto' : 'Boletos'}
                  </div>
                </div>
              </div>
            </div>

            {/* System Clock */}
            <div className={`flex items-center gap-2 ${
              isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'
            } border rounded-2xl p-2.5 px-3.5 shadow-inner shrink-0`}>
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <div>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase font-bold tracking-wider`}>
                  Hora Sistema
                </div>
                <div className={`text-xs sm:text-sm font-mono font-black ${isDark ? 'text-slate-200' : 'text-[#182238]'}`}>
                  {formatSystemTime(now)}
                </div>
              </div>
            </div>

            {/* Real-time Draw Countdown */}
            <div 
              id="polla-draw-countdown-widget"
              className={`flex items-center gap-3 ${
                isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'
              } border rounded-2xl p-2.5 px-4 shadow-inner shrink-0`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                secondsLeftToDraw > 0
                  ? isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : isDark ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-600'
              }`}>
                <Clock className={`w-4 h-4 ${secondsLeftToDraw > 0 ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold tracking-wider truncate max-w-[280px] flex items-center gap-1.5 text-rose-500 font-extrabold">
                  <span>
                    {secondsLeftToDraw > 0 && targetUpcomingDrawTime
                      ? `Cierre Apuestas (${targetUpcomingDrawTime})`
                      : `Apertura para apuestas (${lastDrawTime || '08:00 PM'})`}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <div className="text-lg sm:text-xl font-mono font-black tracking-widest text-rose-500">
                    {secondsLeftToDraw > 0 ? formatCountdown(secondsLeftToDraw) : '00:00'}
                  </div>
                  {secondsLeftToDraw > 0 && targetUpcomingDrawTime && (
                    <span className="text-[10px] font-bold text-rose-400">
                      Corta {getDrawCutoffTimeStr(targetUpcomingDrawTime, cutoffAdvance)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Lotteries Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative z-10">
          {availableLotteries.map((lottery) => {
            const isSelected = selectedLottery.id === lottery.id;
            const openCount = lottery.scheduleHours.filter(h => !isDrawTimePassed(h, now, cutoffAdvance)).length;

            return (
              <button
                key={lottery.id}
                onClick={() => {
                  setSelectedLotteryId(lottery.id);
                  const open = lottery.scheduleHours.filter(h => !isDrawTimePassed(h, now, cutoffAdvance));
                  if (open.length > 0) {
                    setSelectedTime(open[0]);
                  } else {
                    setSelectedTime('TODOS');
                  }
                }}
                className={`p-3.5 rounded-2xl text-left border transition relative overflow-hidden flex flex-col justify-between ${
                  isSelected
                    ? isDark 
                      ? 'bg-gradient-to-br from-amber-950/70 to-slate-900 border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40'
                      : 'bg-gradient-to-br from-amber-50 via-white to-amber-100/60 border-amber-500 shadow-md shadow-amber-500/10 ring-2 ring-amber-500/30'
                    : isDark 
                      ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                      : 'bg-white/95 border-[#e8ecf4] hover:border-amber-300 hover:bg-slate-50/90 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-2xl">{lottery.logo}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      openCount === 0
                        ? isDark ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-red-100 text-red-700 border border-red-200'
                        : isSelected
                        ? isDark ? 'bg-amber-500/30 text-amber-200' : 'bg-amber-100 text-amber-900 border border-amber-300'
                        : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      {openCount === 0 ? 'CERRADO' : `${openCount} SORTEOS`}
                    </span>
                  </div>
                  <div 
                    id={`polla-lottery-name-${lottery.id}`}
                    className={`font-bold text-sm sm:text-base line-clamp-1 transition-colors ${
                      isSelected 
                        ? isDark ? 'text-amber-200' : 'text-amber-950 font-black' 
                        : isDark ? 'text-white' : 'text-[#182238]'
                    }`}
                  >
                    {lottery.name}
                  </div>
                </div>
                <div className={`text-xs flex justify-between mt-2 pt-2 border-t transition-colors ${
                  isDark ? 'text-slate-400 border-slate-800/40' : 'text-[#64748b] border-[#e8ecf4]'
                }`}>
                  <span>Paga {lottery.payoutMultiplierSingle}x</span>
                  <span className={`font-semibold ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                    Tripleta {lottery.payoutMultiplierTripleta}x
                  </span>
                </div>
              </button>
            );
          })}
        </div>

      </div>

      {/* Main Betting Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Animalitos Catalog & Selector (8 cols) */}
        <div className="lg:col-span-8 space-y-4">

          {/* Schedule Hours Carousel/Picker (ARRIBA) */}
          <div className={`${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'
          } border rounded-2xl p-4 space-y-2.5 transition-colors`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} uppercase tracking-wider`}>
                    Horario de Sorteos ({selectedLottery.name})
                  </label>
                  <span className="text-[11px] text-amber-500 font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-md border border-amber-500/25 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />
                    Cierre: {cutoffAdvance} min antes de cada sorteo
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hoursWithBets.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllHours}
                      className="text-[11px] font-bold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-2.5 py-1 rounded-lg transition flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Limpiar ({hoursWithBets.length} {hoursWithBets.length === 1 ? 'hora' : 'horas'})</span>
                    </button>
                  )}
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-medium`}>
                    {openScheduleHours.length} de {selectedLottery.scheduleHours.length} sorteos abiertos
                  </span>
                </div>
              </div>

              {/* Schedule Hours 2-Row Display */}
              <div className="space-y-3">
                <button
                  disabled={openScheduleHours.length === 0}
                  onClick={() => setSelectedTime('TODOS')}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black transition border flex items-center justify-between gap-2 ${
                    isAllDrawsSelected
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/30 ring-2 ring-amber-400/50'
                      : openScheduleHours.length === 0
                      ? isDark ? 'bg-slate-950/40 border-slate-900 text-slate-600 cursor-not-allowed opacity-50' : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                      : isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20' : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    <span>
                      {openScheduleHours.length > 0
                        ? `🏆 JUGAR TODOS LOS SORTEOS ABIERTOS (${openScheduleHours.length} HORARIOS)`
                        : '🏆 SIN SORTEOS DISPONIBLES HOY (TODOS CERRADOS)'}
                    </span>
                  </div>
                  {selectedAnimalsByHour[getHourKey(selectedLottery.id, 'TODOS')] && Object.keys(selectedAnimalsByHour[getHourKey(selectedLottery.id, 'TODOS')]).length > 0 && (
                    <span className="bg-slate-950 text-amber-400 font-black text-xs px-2.5 py-0.5 rounded-full border border-amber-400/50">
                      {Object.keys(selectedAnimalsByHour[getHourKey(selectedLottery.id, 'TODOS')]).length} animalitos seleccionados
                    </span>
                  )}
                </button>

                {/* Turno Selector Tabs */}
                <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                  <span className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Turnos:
                  </span>
                  <button
                    type="button"
                    onClick={() => setScheduleShiftFilter('all')}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${
                      scheduleShiftFilter === 'all'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-sm'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Todos ({sortedAllHours.length})
                  </button>
                  {morningScheduleHours.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setScheduleShiftFilter('morning')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition flex items-center gap-1.5 ${
                        scheduleShiftFilter === 'morning'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-sm'
                          : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                      <span>Mañana ({openMorningHours.length}/{morningScheduleHours.length})</span>
                    </button>
                  )}
                  {afternoonScheduleHours.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setScheduleShiftFilter('afternoon')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition flex items-center gap-1.5 ${
                        scheduleShiftFilter === 'afternoon'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-sm'
                          : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Sunset className="w-3.5 h-3.5 text-orange-500" />
                      <span>Tarde ({openAfternoonHours.length}/{afternoonScheduleHours.length})</span>
                    </button>
                  )}
                </div>

                {/* 1. HORARIOS DE LA MAÑANA (PRIMERO) */}
                {(scheduleShiftFilter === 'all' || scheduleShiftFilter === 'morning') && morningScheduleHours.length > 0 && (
                  <div className={`p-3 rounded-2xl border ${
                    isDark ? 'bg-slate-950/70 border-slate-800/80' : 'bg-[#f8fafc] border-slate-200/80'
                  } space-y-2.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-lg ${
                          isDark ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-amber-100 text-amber-800 border border-amber-200'
                        } flex items-center justify-center`}>
                          <Sun className="w-3.5 h-3.5 text-amber-500" />
                        </div>
                        <span className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                          Sorteos de la Mañana (AM)
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        openMorningHours.length > 0
                          ? isDark ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isDark ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        {openMorningHours.length > 0 ? `${openMorningHours.length} de ${morningScheduleHours.length} abiertos` : 'Mañana cerrada'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                      {morningScheduleHours.map((timeStr) => {
                        const isSelected = selectedTime === timeStr;
                        const isPassed = isEmergencyOverride || isDrawTimePassed(timeStr, now, cutoffAdvance);
                        const cutoffStr = getDrawCutoffTimeStr(timeStr, cutoffAdvance);
                        const hourK = getHourKey(selectedLottery.id, timeStr);
                        const hourAnimals = Object.keys(selectedAnimalsByHour[hourK] || {});
                        const hourCount = hourAnimals.length;

                        return (
                          <button
                            key={timeStr}
                            disabled={isPassed}
                            onClick={() => !isPassed && setSelectedTime(timeStr)}
                            className={`p-2 sm:p-2.5 rounded-xl text-xs font-bold transition border flex items-center justify-between gap-1.5 relative overflow-hidden ${
                              isPassed
                                ? isDark
                                  ? 'bg-slate-950/40 border-slate-900 text-slate-600 opacity-50 cursor-not-allowed'
                                  : 'bg-slate-100/70 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                                : isSelected
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-md shadow-amber-500/20 ring-2 ring-amber-400/50'
                                : hourCount > 0
                                ? isDark
                                  ? 'bg-slate-900 border-amber-500/50 text-white hover:bg-slate-850 ring-1 ring-amber-500/30'
                                  : 'bg-amber-50/70 border-amber-400 text-amber-950 ring-1 ring-amber-400/30'
                                : isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-[#182238] hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isPassed ? (
                                <Lock className="w-3.5 h-3.5 text-red-500 shrink-0" />
                              ) : (
                                <Clock className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected ? 'text-slate-950' : hourCount > 0 ? 'text-amber-500' : isDark ? 'text-slate-400' : 'text-slate-500'
                                }`} />
                              )}
                              <div className="flex flex-col text-left leading-tight min-w-0">
                                <span className={`truncate ${isPassed ? 'line-through' : ''}`}>{timeStr}</span>
                                <span className={`text-[9px] font-normal no-underline ${
                                  isPassed 
                                    ? 'text-red-400/80 font-medium' 
                                    : isSelected 
                                    ? 'text-slate-950 font-semibold' 
                                    : isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}>
                                  {isPassed ? `Cerró ${cutoffStr}` : `Cierra ${cutoffStr}`}
                                </span>
                              </div>
                            </div>

                            {isPassed ? (
                              <span className="no-underline text-[9px] font-black px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                                CERRADO
                              </span>
                            ) : hourCount > 0 ? (
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${
                                isSelected
                                  ? 'bg-slate-950 text-amber-400'
                                  : 'bg-amber-500 text-slate-950 shadow-sm'
                              }`}>
                                <span>{hourCount}</span>
                                <span className="text-[9px]">🎯</span>
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. HORARIOS DE LA TARDE (SEGUNDO) */}
                {(scheduleShiftFilter === 'all' || scheduleShiftFilter === 'afternoon') && afternoonScheduleHours.length > 0 && (
                  <div className={`p-3 rounded-2xl border ${
                    isDark ? 'bg-slate-950/70 border-slate-800/80' : 'bg-[#f8fafc] border-slate-200/80'
                  } space-y-2.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-lg ${
                          isDark ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-orange-100 text-orange-800 border border-orange-200'
                        } flex items-center justify-center`}>
                          <Sunset className="w-3.5 h-3.5 text-orange-500" />
                        </div>
                        <span className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                          Sorteos de la Tarde (PM)
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        openAfternoonHours.length > 0
                          ? isDark ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isDark ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        {openAfternoonHours.length > 0 ? `${openAfternoonHours.length} de ${afternoonScheduleHours.length} abiertos` : 'Tarde cerrada'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                      {afternoonScheduleHours.map((timeStr) => {
                        const isSelected = selectedTime === timeStr;
                        const isPassed = isEmergencyOverride || isDrawTimePassed(timeStr, now, cutoffAdvance);
                        const cutoffStr = getDrawCutoffTimeStr(timeStr, cutoffAdvance);
                        const hourK = getHourKey(selectedLottery.id, timeStr);
                        const hourAnimals = Object.keys(selectedAnimalsByHour[hourK] || {});
                        const hourCount = hourAnimals.length;

                        return (
                          <button
                            key={timeStr}
                            disabled={isPassed}
                            onClick={() => !isPassed && setSelectedTime(timeStr)}
                            className={`p-2 sm:p-2.5 rounded-xl text-xs font-bold transition border flex items-center justify-between gap-1.5 relative overflow-hidden ${
                              isPassed
                                ? isDark
                                  ? 'bg-slate-950/40 border-slate-900 text-slate-600 opacity-50 cursor-not-allowed'
                                  : 'bg-slate-100/70 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                                : isSelected
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-md shadow-amber-500/20 ring-2 ring-amber-400/50'
                                : hourCount > 0
                                ? isDark
                                  ? 'bg-slate-900 border-amber-500/50 text-white hover:bg-slate-850 ring-1 ring-amber-500/30'
                                  : 'bg-amber-50/70 border-amber-400 text-amber-950 ring-1 ring-amber-400/30'
                                : isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-[#182238] hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isPassed ? (
                                <Lock className="w-3.5 h-3.5 text-red-500 shrink-0" />
                              ) : (
                                <Clock className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected ? 'text-slate-950' : hourCount > 0 ? 'text-amber-500' : isDark ? 'text-slate-400' : 'text-slate-500'
                                }`} />
                              )}
                              <div className="flex flex-col text-left leading-tight min-w-0">
                                <span className={`truncate ${isPassed ? 'line-through' : ''}`}>{timeStr}</span>
                                <span className={`text-[9px] font-normal no-underline ${
                                  isPassed 
                                    ? 'text-red-400/80 font-medium' 
                                    : isSelected 
                                    ? 'text-slate-950 font-semibold' 
                                    : isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}>
                                  {isPassed ? `Cerró ${cutoffStr}` : `Cierra ${cutoffStr}`}
                                </span>
                              </div>
                            </div>

                            {isPassed ? (
                              <span className="no-underline text-[9px] font-black px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                                CERRADO
                              </span>
                            ) : hourCount > 0 ? (
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${
                                isSelected
                                  ? 'bg-slate-950 text-amber-400'
                                  : 'bg-amber-500 text-slate-950 shadow-sm'
                              }`}>
                                <span>{hourCount}</span>
                                <span className="text-[9px]">🎯</span>
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

          {/* Controls Header: Polla Badge & Monto de la Polla (ABAJO) */}
          <div className={`${
            isDark 
              ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between transition-colors`}>
            
            {/* Polla Mode Badge */}
            <div className={`flex items-center gap-2 ${
              isDark 
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                : 'bg-amber-50 border-amber-200 text-amber-800'
            } border px-3.5 py-2 rounded-xl font-bold text-xs`}>
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>Loterías ({selectedLottery.payoutMultiplierSingle}x)</span>
            </div>

            {/* Quick Amount Setter & Minimum Bet Indicator */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className={`flex items-center gap-1.5 ${
                isDark 
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              } border px-3 py-1.5 rounded-xl font-bold`}>
                <span className={`text-[11px] uppercase tracking-wider ${isDark ? 'text-amber-400/90' : 'text-amber-700'} font-extrabold`}>MONTO MÍNIMO:</span>
                <span className={`${isDark ? 'text-white' : 'text-slate-900'} font-black`}>Bs. {currentMinBet}.00</span>
                <button
                  type="button"
                  onClick={() => setIsMinBetModalOpen(true)}
                  title="Configurar Monto Mínimo"
                  className={`ml-1 ${isDark ? 'text-slate-400 hover:text-amber-400 hover:bg-amber-500/20' : 'text-slate-500 hover:text-amber-700 hover:bg-amber-100'} p-0.5 rounded transition`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Selector de Monto Apostado */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`${isDark ? 'text-slate-400' : 'text-slate-600'} font-bold ml-1 text-xs`}>Entrada Polla:</span>
                {currentQuickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTicketBetAmount(amt)}
                    className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                      ticketBetAmount === amt
                        ? isDark
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500 shadow-sm ring-1 ring-amber-500/30'
                          : 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm ring-1 ring-amber-400 font-extrabold'
                        : isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    Bs. {amt}
                  </button>
                ))}

                <div className="relative w-24">
                  <span className={`absolute left-2 top-1.5 text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Bs.</span>
                  <input
                    type="number"
                    step="any"
                    value={ticketBetAmount}
                    onChange={(e) => setTicketBetAmount(Math.max(0, Number(e.target.value)))}
                    className={`w-full ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-amber-400' 
                        : 'bg-white border-slate-200 text-amber-600'
                    } border focus:border-amber-500 rounded-lg py-1 pl-6 pr-2 text-xs font-bold text-right focus:outline-none`}
                    placeholder="Monto"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setIsMinBetModalOpen(true)}
                  className={`p-1 rounded-lg ${
                    isDark 
                      ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-amber-500/40' 
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-500/40'
                  } border transition`}
                  title="Ajustar montos rápidos"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>



          {/* Polla Closed Warning Notice */}
          {isPollaClosed && (
            <div className="bg-rose-950/50 border border-rose-500/40 rounded-2xl p-4 flex items-center gap-3 text-rose-200 shadow-lg shadow-rose-950/30">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="flex-1 text-xs">
                <div className="font-black text-rose-300 text-sm tracking-wide uppercase">
                  Polla Millonaria Cerrada (10:00 AM)
                </div>
                <div className="text-slate-300 mt-0.5">
                  El período reglamentario para registrar apuestas en la Polla Millonaria ha finalizado a las 10:00 AM. No se admiten nuevas selecciones ni boletos para esta jornada.
                </div>
              </div>
            </div>
          )}

          {/* 38 Animalitos Grid (Sin barra de desplazamiento interna) */}
          <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filteredAnimalitos.map((animal) => {
              const isSelected = activeHourAnimalIds.includes(animal.id);

              const localTodayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
              const utcTodayStr = now.toISOString().split('T')[0];
              const activeDrawHour = selectedTime === 'TODOS' ? (openScheduleHours[0] || '09:00 AM') : selectedTime;

              const animalDrawHourTotal = (tickets || []).reduce((sum, t) => {
                if ((t.status as string) === 'cancelled') return sum;
                if (t.gameType === 'polla' || t.isPolla) return sum;
                const matchesLottery =
                  t.lotteryId === selectedLottery.id ||
                  t.lotteryName === selectedLottery.name ||
                  (t.lotteryName && t.lotteryName.includes(selectedLottery.name));
                const normDrawDate = normalizeDateToYYYYMMDD(t.drawDate);
                const normCreatedDate = normalizeDateToYYYYMMDD(t.createdAt);
                const matchesDate =
                  normDrawDate === localTodayStr ||
                  normDrawDate === utcTodayStr ||
                  normCreatedDate === localTodayStr ||
                  normCreatedDate === utcTodayStr;

                if (matchesLottery && matchesDate) {
                  if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
                    const hg = t.hoursBreakdown.find((g) => g.drawTime === activeDrawHour);
                    if (hg) {
                      const itemSum = hg.items
                        .filter((i) => i.animal.id === animal.id)
                        .reduce((s, i) => s + (i.amount || 0), 0);
                      return sum + itemSum;
                    }
                  } else {
                    const itemSum = (t.items || [])
                      .filter((i) => i.animal.id === animal.id && (!i.drawTime || i.drawTime === activeDrawHour))
                      .reduce((s, i) => s + (i.amount || 0), 0);
                    return sum + itemSum;
                  }
                }
                return sum;
              }, 0);

              const maxAnimalLimit =
                bettingConfig?.animalitoLimits && bettingConfig.animalitoLimits[animal.id] !== undefined
                  ? Number(bettingConfig.animalitoLimits[animal.id])
                  : bettingConfig?.maxBetPerAnimal !== undefined
                  ? Number(bettingConfig.maxBetPerAnimal)
                  : 10000;
              const isMaxReached = maxAnimalLimit > 0 && animalDrawHourTotal >= maxAnimalLimit;

              return (
                <div
                  key={animal.id}
                  onClick={() => {
                    if (isMaxReached) {
                      setErrorMessage(`🚫 El animalito #${animal.number} ${animal.name} alcanzó el monto máximo apostado para el sorteo de las ${activeDrawHour} en ${selectedLottery.name} (Bs. ${animalDrawHourTotal.toFixed(2)} / Máx: ${maxAnimalLimit} Bs.). Al finalizar el sorteo de las ${activeDrawHour}, los números se liberan para el siguiente sorteo.`);
                      return;
                    }
                    handleAnimalClick(animal);
                  }}
                  className={`relative p-1 sm:p-1.5 rounded-lg border transition select-none group flex flex-col justify-between ${
                    isMaxReached
                      ? 'bg-rose-950/40 border-rose-600/70 opacity-80 cursor-not-allowed text-rose-200'
                      : isPollaClosed
                      ? isDark ? 'bg-slate-900/40 border-slate-800/40 opacity-50 cursor-not-allowed' : 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                      : isSelected
                      ? isDark 
                        ? 'bg-gradient-to-b from-amber-950/80 to-slate-900 border-amber-500 shadow-lg shadow-amber-500/10 ring-2 ring-amber-500/50 cursor-pointer' 
                        : 'bg-amber-50 border-amber-400 shadow-md ring-2 ring-amber-400/60 cursor-pointer'
                      : isDark
                        ? 'bg-slate-900 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/50 cursor-pointer'
                        : 'bg-white border-[#e8ecf4] hover:border-amber-400 hover:bg-slate-50 cursor-pointer shadow-sm'
                  }`}
                >
                  {/* Top Badge: Number (24px x 24px - w-6 h-6, font 12px text-xs) */}
                  <div className="flex items-center justify-between mb-0.5">
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs !text-white shadow-sm shrink-0 ${
                        isMaxReached ? 'line-through opacity-75' : ''
                      }`}
                      style={{ backgroundColor: isMaxReached ? '#ef4444' : animal.color, color: '#ffffff' }}
                    >
                      {animal.number}
                    </span>

                    {isMaxReached ? (
                      <span className="bg-rose-600 text-white text-[7px] sm:text-[8px] font-black px-1 py-0.5 rounded shadow flex items-center gap-0.5">
                        <Lock className="w-2 h-2" /> MÁX
                      </span>
                    ) : isSelected ? (
                      <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-bold shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                      </span>
                    ) : null}
                  </div>

                  {/* Animal Emoji & Name (Emoji: text-base sm:text-lg, Name: text-[10px] sm:text-[11px]) */}
                  <div className="text-center py-0.5">
                    <div className={`text-base sm:text-lg mb-0.5 ${isMaxReached ? 'opacity-50 grayscale' : 'group-hover:scale-110'} transition-transform`}>
                      {animal.emoji}
                    </div>
                    <div className={`font-extrabold ${isMaxReached ? 'text-rose-300 line-through' : isDark ? 'text-white' : 'text-[#182238]'} text-[10px] sm:text-[11px] truncate`}>
                      {animal.name}
                    </div>
                    <div className={`text-[8px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} truncate`}>{animal.group}</div>
                  </div>

                  {/* Bottom Bet Input or Quick Display (Fuente de 7px a 8px) */}
                  {isMaxReached ? (
                    <div className="bg-rose-600/90 text-white text-[7px] sm:text-[8px] font-extrabold px-1 py-0.5 rounded uppercase tracking-wider text-center flex items-center justify-center gap-1 shadow-sm mt-0.5">
                      🚫 MÁXIMO
                    </div>
                  ) : (
                    <div className={`mt-0.5 pt-0.5 border-t ${isDark ? 'border-slate-800/80' : 'border-slate-100'} flex items-center justify-between text-[7px] sm:text-[8px]`}>
                      <span className={`font-bold ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                        {multiplier}x
                      </span>
                      {isPollaClosed ? (
                        <span className="text-rose-500 font-bold flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" /> Cerrado
                        </span>
                      ) : isSelected ? (
                        <span className={`font-black ${isDark ? 'text-amber-300' : 'text-amber-800'} flex items-center gap-0.5`}>
                          <span className="text-emerald-400 font-bold">🎯</span>
                          <span>Bs. {(activeHourMap[animal.id] || ticketBetAmount)}</span>
                        </span>
                      ) : (
                        <span className={`${isDark ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'} font-medium`}>
                          +Polla
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Live Bet Slip (Boleto de Polla) (4 cols) */}
        <div className="lg:col-span-4">
          <div className={`${
            isDark 
              ? 'bg-slate-900 border-slate-800 shadow-2xl' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-3xl p-5 sticky top-24 space-y-4 transition-colors`}>
            
            {/* Botón Destacado: Ingresar Ganadores de Sorteos del Día */}
            <button
              type="button"
              onClick={() => setIsWinnersModalOpen(true)}
              className={`w-full ${
                isDark
                  ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border-amber-500/40 hover:border-amber-400 shadow-amber-500/10'
                  : 'bg-gradient-to-r from-amber-100 via-amber-50 to-orange-100 hover:from-amber-200 hover:to-orange-200 border-amber-300 shadow-amber-500/10'
              } border p-3.5 rounded-2xl transition shadow-lg flex items-center justify-between group active:scale-98`}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-md group-hover:scale-105 transition-transform shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-1.5`}>
                    <span>Ingresar Ganador del Sorteo</span>
                    <span className="text-[9px] bg-amber-500/30 text-amber-900 dark:text-amber-300 px-1.5 py-0.2 rounded-full font-bold">
                      Resultados
                    </span>
                  </div>
                  <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Cargar animalito ganador por horario
                  </div>
                </div>
              </div>
              <span className={`text-xs font-black px-2.5 py-1.5 rounded-xl border shrink-0 ${
                isDark 
                  ? 'text-amber-400 bg-slate-950/80 border-slate-800 group-hover:border-amber-500/40' 
                  : 'text-amber-900 bg-white border-amber-200 group-hover:border-amber-400'
              }`}>
                Cargar ➔
              </span>
            </button>

            {/* Bet Slip Title */}
            <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h3 className={`font-extrabold text-base ${isDark ? 'text-white' : 'text-[#182238]'}`}>Boleto Terminal Lotería</h3>
              </div>
              <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold px-2.5 py-0.5 rounded-full">
                {totalSelectionsCount} {totalSelectionsCount === 1 ? 'Jugada' : 'Jugadas'}
              </span>
            </div>

            {/* Player / Client Profile Card - MÓDULO OFICIAL LOTERÍA (Cliente Taquilla Único) */}
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} border rounded-2xl p-3 space-y-2 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-black text-xs shrink-0 border border-amber-500/30 shadow-sm">
                    🏪
                  </div>
                  <div className="min-w-0">
                    <div className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-xs truncate leading-tight`}>
                      Cliente Taquilla (Mostrador)
                    </div>
                  </div>
                </div>
                <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                  Taquilla
                </span>
              </div>
            </div>

            {/* Multi-Hour Active Horarios Tabs */}
            {hoursWithBets.length > 1 && (
              <div className={`${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-2.5 space-y-1.5`}>
                <div className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-600'} flex items-center justify-between`}>
                  <span>Horarios de Polla ({hoursWithBets.length}):</span>
                  <span className={`${isDark ? 'text-amber-400' : 'text-amber-600'} font-black`}>Bs. {grandTotalBet.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {hoursWithBets.map((hTime) => {
                    const hKey = getHourKey(selectedLottery.id, hTime);
                    const bCount = (selectedAnimalsByHour[hKey] || []).length;
                    const isActive = selectedTime === hTime;

                    return (
                      <button
                        key={hTime}
                        type="button"
                        onClick={() => setSelectedTime(hTime)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition flex items-center gap-1 ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                            : isDark
                              ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span>⏰ {hTime}</span>
                        <span className={`text-[9px] px-1 py-0.2 rounded font-black ${isActive ? 'bg-slate-950 text-amber-400' : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-600'}`}>
                          {bCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Error banner */}
            {errorMessage && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-start gap-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}


                {/* Active Hour Title Header */}
                <div className="flex items-center justify-between pt-1 flex-wrap gap-1">
                  <div className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} flex items-center gap-1.5`}>
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>Polla para: <strong className={isDark ? 'text-white' : 'text-[#182238]'}>{selectedTime}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeHourAnimalIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleApplyBetAmountToAll(ticketBetAmount)}
                        className="text-[10px] font-bold text-amber-500 hover:underline bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20"
                        title="Aplicar monto base a todos los seleccionados en esta hora"
                      >
                        Aplicar Bs. {ticketBetAmount} a todos
                      </button>
                    )}
                    {activeHourAnimalIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleClearHour(currentHourKey)}
                        className="text-[10px] font-bold text-red-500 hover:underline"
                      >
                        Limpiar hora
                      </button>
                    )}
                  </div>
                </div>

                {/* Selected Animals List for Active Hour */}
                {activeHourAnimalIds.length === 0 ? (
                  <div className={`py-8 text-center ${isDark ? 'text-slate-500 bg-slate-950/40 border-slate-800/60' : 'text-slate-500 bg-slate-50 border-slate-200'} rounded-2xl border p-4 space-y-2`}>
                    <div className="text-3xl">🏆</div>
                    <p className="text-xs font-medium">No hay animalitos seleccionados para la Polla de las <strong className={isDark ? 'text-slate-300' : 'text-slate-800'}>{selectedTime}</strong>.</p>
                    <p className={`text-[11px] ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>Haz clic en los animalitos del catálogo para agregarlos a la Polla.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin">
                    {[...activeHourAnimalIds].sort((idA, idB) => {
                      const a = OFFICIAL_ANIMALITOS.find((an) => an.id === idA);
                      const b = OFFICIAL_ANIMALITOS.find((an) => an.id === idB);
                      const valA = a?.number === '00' ? -1 : parseInt(a?.number || '0', 10);
                      const valB = b?.number === '00' ? -1 : parseInt(b?.number || '0', 10);
                      return valA - valB;
                    }).map((id) => {
                      const animal = OFFICIAL_ANIMALITOS.find((a) => a.id === id)!;
                      const itemAmount = activeHourMap[id] ?? ticketBetAmount;
                      const itemPotentialWin = itemAmount * multiplier;

                      return (
                        <div
                          key={id}
                          className={`${
                            isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                          } border rounded-2xl p-2.5 space-y-2`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-7 h-7 rounded-lg text-xs font-black text-white flex items-center justify-center shrink-0 shadow-sm"
                                style={{ backgroundColor: animal.color }}
                              >
                                {animal.number}
                              </span>
                              <div>
                                <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1`}>
                                  <span>{animal.emoji}</span>
                                  <span>{animal.name}</span>
                                </div>
                                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Premio: <span className={`${isDark ? 'text-amber-400' : 'text-amber-600'} font-bold`}>Bs. {itemPotentialWin.toFixed(2)}</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveAnimal(id)}
                              className="text-slate-400 hover:text-red-500 transition p-1"
                              title="Eliminar de esta hora"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Independent Amount Control per Selected Number */}
                          <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800/50 dark:border-slate-800">
                            <span className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              Monto Apostado:
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleUpdateAnimalAmount(id, Math.max(1, itemAmount - 5))}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                  isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                }`}
                                title="Restar Bs. 5"
                              >
                                -5
                              </button>

                              <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 rounded-xl px-2 py-0.5">
                                <span className="text-[10px] font-bold text-amber-500">Bs.</span>
                                <input
                                  type="number"
                                  min={1}
                                  step="5"
                                  value={itemAmount}
                                  onChange={(e) => handleUpdateAnimalAmount(id, Number(e.target.value))}
                                  className={`w-14 bg-transparent text-xs font-black ${isDark ? 'text-amber-300' : 'text-amber-800'} focus:outline-none text-right`}
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleUpdateAnimalAmount(id, itemAmount + 5)}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                  isDark ? 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800' : 'bg-white border-slate-200 text-amber-700 hover:bg-slate-100'
                                }`}
                                title="Sumar Bs. 5"
                              >
                                +5
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Calculations Summary */}
                <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-4 space-y-2 text-xs`}>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Lotería:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{selectedLottery.name}</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Horario / Sorteo:</span>
                    <span className={`font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                      {selectedTime === 'TODOS' || !selectedTime ? 'Todos los Sorteos' : selectedTime}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Número de animalitos:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {activeHourAnimalIds.length} {activeHourAnimalIds.length === 1 ? 'animalito' : 'animalitos'}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Monto Base / Entrada:</span>
                    <span className={`font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                      Bs. {ticketBetAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Monto Total Hora Activa:</span>
                    <span className={`font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                      Bs. {(Object.values(activeHourMap) as number[]).reduce((sum: number, v: number) => sum + (v || 0), 0).toFixed(2)}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400 border-slate-800' : 'text-slate-600 border-slate-200'} pt-1 border-t`}>
                    <span>Total Boleto de Lotería:</span>
                    <span className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-sm`}>
                      Bs. {grandTotalBet.toFixed(2)}
                    </span>
                  </div>
                </div>

            {/* Notice */}
            <div className={`${isDark ? 'bg-amber-950/30 border-amber-500/20 text-amber-200/90' : 'bg-amber-50 border-amber-200 text-amber-900'} border rounded-xl p-2.5 text-[11px] flex items-start gap-2`}>
              <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                Cierre estricto: Las apuestas cierran {cutoffAdvance} minutos antes de cada sorteo del día. Apertura inmediata para la siguiente hora al finalizar el sorteo. Boleto oficial garantizado y registrado bajo auditoría de Polla Flor de Margarita.
              </span>
            </div>

            {/* Action Submit Button */}
            <button
              onClick={handlePlaceBet}
              disabled={isSubmitting || grandTotalBet === 0 || isPollaClosed}
              className={`w-full py-3.5 rounded-2xl font-black text-sm tracking-wide transition shadow-xl flex items-center justify-center gap-2 ${
                isSubmitting || grandTotalBet === 0 || isPollaClosed
                  ? isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50' : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-amber-500/25 active:scale-98'
              }`}
            >
              {isPollaClosed ? (
                <>
                  <Lock className="w-4 h-4 text-rose-400" />
                  <span>APUESTAS CERRADAS (-15 MIN ANTES DE SORTEOS)</span>
                </>
              ) : isSubmitting ? (
                <>
                  <Trophy className="w-4 h-4 animate-spin" />
                  <span>Registrando Apuesta...</span>
                </>
              ) : (
                <>
                  <Trophy className="w-4 h-4" />
                  <span>APOSTAR AHORA (Bs. {grandTotalBet.toFixed(2)})</span>
                </>
              )}
            </button>

          </div>
        </div>

      </div>

      {/* Ticket Digital Receipt Modal */}
      {createdTicket && (
        <div id="ticket-receipt-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div id="printable-ticket-receipt-loteria" className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4]'} border rounded-3xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden`}>
            
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl"></div>

            <div className="text-center mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center mx-auto mb-2 border border-amber-500/30">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>¡Lotería Registrada Exitosamente!</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Boleto Oficial de Lotería Emitido
              </p>
            </div>

            {/* Ticket Thermal Receipt Layout */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-2xl p-4 space-y-3 text-xs font-mono max-h-[400px] overflow-y-auto scrollbar-thin`}>
              <div className={`text-center border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-2`}>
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
                <div className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-sm tracking-wider`}>
                  POLLA FLOR DE MARGARITA
                </div>
                <div className="text-[10px] text-amber-500 font-semibold uppercase tracking-widest">🏆 BOLETO DE LOTERÍA OFICIAL</div>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>ID Ticket: {createdTicket.id}</div>
                <div className="text-[10px] text-amber-500 font-bold">{createdTicket.createdAt}</div>
              </div>

              <div className="space-y-1">
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Modalidad:</span>
                  <span className={`font-bold ${createdTicket.betType === 'tripleta' ? (isDark ? 'text-amber-400' : 'text-amber-600') : (isDark ? 'text-white' : 'text-[#182238]')}`}>
                    {createdTicket.betType === 'tripleta' ? 'Polla Tripleta' : 'Jugada Lotería'}
                  </span>
                </div>
                {createdTicket.betType !== 'tripleta' && (
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Lotería:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {(createdTicket.lotteryName || '')
                        .replace(/\s*\([^)]*Polla[^)]*\)/gi, '')
                        .replace(/\s*\(Polla\)/gi, '')
                        .trim()}
                    </span>
                  </div>
                )}
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Fecha Sorteo:</span>
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>📅 {formatDateToDDMMYYYY(createdTicket.drawDate || createdTicket.createdAt?.split(' ')[0] || '')}</span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Hora Sorteo:</span>
                  <span className="text-amber-500 font-bold">⏰ {createdTicket.drawTime}</span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span>Participante:</span>
                  <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{createdTicket.userName}</span>
                </div>
              </div>

              <div className={`border-t border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} py-2.5 space-y-2`}>
                {createdTicket.tripletaLotteries && createdTicket.tripletaLotteries.length > 0 ? (
                  <div className="space-y-2">
                    <div className={`text-[10px] font-sans font-black text-amber-500 uppercase tracking-wide flex items-center justify-between border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-1`}>
                      <span>TRIPLETA MULTILOTERÍA (3 LOTERÍAS)</span>
                      <span>{createdTicket.items[0]?.multiplier || 1000}x</span>
                    </div>

                    {/* Single Block for the 3 Lotteries */}
                    <div className={`${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'} p-2.5 rounded-xl border space-y-1`}>
                      <div className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider`}>
                        🎰 3 Loterías Seleccionadas:
                      </div>
                      <div className={`text-xs font-black ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                        {createdTicket.tripletaLotteries
                          .map((tl) => tl.lotteryName)
                          .join(' + ')}
                      </div>
                    </div>

                    {/* Single Block for the Animalitos chosen once */}
                    {(() => {
                      const animalsList = createdTicket.tripletaLotteries[0]?.animals || [];
                      return (
                        <div className={`${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'} p-2.5 rounded-xl border space-y-1.5`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider`}>
                              🐾 Animalitos Seleccionados:
                            </span>
                            <span className={`text-[10px] font-bold text-amber-500 font-mono`}>
                              {animalsList.length} animalitos
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            {animalsList.map((an, aIdx) => (
                              <div
                                key={aIdx}
                                className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-950 border-slate-800' : 'text-slate-800 bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}
                              >
                                <span className="text-amber-500 font-mono font-black">#{an.number}</span>
                                <span>{an.emoji}</span>
                                <span className="truncate">{an.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : createdTicket.hoursBreakdown && createdTicket.hoursBreakdown.length > 0 ? (
                  createdTicket.hoursBreakdown.map((hGroup, hIdx) => (
                    <div key={hIdx} className={`space-y-1 ${isDark ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} p-2 rounded-xl border`}>
                      <div className={`flex items-center justify-between text-[11px] font-sans font-bold text-amber-500 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-1`}>
                        <span>⏰ Sorteo: {hGroup.drawTime}</span>
                        <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>({hGroup.items.length} {hGroup.items.length === 1 ? 'animalito' : 'animalitos'})</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {hGroup.items.map((item, idx) => (
                          <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}>
                            <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                            <span>{item.animal.emoji}</span>
                            <span className="truncate">{item.animal.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div>
                    <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-sans font-bold mb-1`}>ANIMALITOS SELECCIONADOS:</div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {createdTicket.items.map((item, idx) => (
                        <div key={idx} className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-900/80 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}>
                          <span className="text-amber-500 font-mono font-black">#{item.animal.number}</span>
                          <span>{item.animal.emoji}</span>
                          <span className="truncate">{item.animal.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className={`flex justify-between text-sm font-bold ${isDark ? 'text-white' : 'text-[#182238]'} pt-1`}>
                <span>MONTO TOTAL:</span>
                <span className="text-amber-500">Bs. {createdTicket.totalAmount.toFixed(2)}</span>
              </div>


              <div className={`pt-2 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'} text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} text-center`}>
                <div className={`font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>CÓDIGO DE SEGURIDAD:</div>
                <div className={`${isDark ? 'text-white' : 'text-[#182238]'} font-mono font-bold tracking-widest mt-0.5`}>
                  {createdTicket.securityCode}
                </div>
              </div>

              <div className="flex justify-center pt-2">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <QrCode className="w-16 h-16 text-slate-950" />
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
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  printLoteriaTicketLocally(createdTicket);
                }}
                className={`w-1/2 ${isDark ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20' : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-md'} py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer`}
                title="Abrir ventana e iniciar panel de impresión para seleccionar la impresora local"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Ticket</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreatedTicket(null);
                  setCreatedTicketsList([]);
                }}
                className="w-1/2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 rounded-xl text-xs transition shadow-lg shadow-amber-500/30 cursor-pointer"
              >
                Aceptar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Lottery Configuration Modal */}
      <LotteryConfigModal
        isOpen={isAddLotteryOpen}
        onClose={() => setIsAddLotteryOpen(false)}
        lotteries={availableLotteries}
        onUpdateLotteries={(updated) => {
          if (onUpdateLotteries) {
            onUpdateLotteries(updated);
          }
          if (updated.length > 0 && !updated.some((l) => l.id === selectedLottery.id)) {
            setSelectedLotteryId(updated[0].id);
          }
        }}
      />

      {/* Minimum Bet & Quick Amounts Modal */}
      <MinBetConfigModal
        isOpen={isMinBetModalOpen}
        onClose={() => setIsMinBetModalOpen(false)}
        config={bettingConfig}
        onSaveConfig={(newConfig) => {
          if (onUpdateBettingConfig) {
            onUpdateBettingConfig(newConfig);
          }
        }}
      />

      {/* New Player Registration Modal */}
      {isNewPlayerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4]'} border rounded-3xl p-6 w-full max-w-md shadow-2xl relative`}>
            <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} mb-4`}>
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-500" />
                <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>Registrar Participante de Polla</h3>
              </div>
              <button
                onClick={() => setIsNewPlayerModalOpen(false)}
                className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'} p-1 rounded-lg transition`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewPlayerFromModal} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Roberto Alvarado"
                  value={newPlayerModalName}
                  onChange={(e) => setNewPlayerModalName(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 text-[#182238] placeholder:text-slate-400'} border focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                    Cédula de Identidad *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. V-18.452.123"
                    value={newPlayerModalCedula}
                    onChange={(e) => setNewPlayerModalCedula(e.target.value)}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 text-[#182238] placeholder:text-slate-400'} border focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. 0412-555-1234"
                    value={newPlayerModalPhone}
                    onChange={(e) => setNewPlayerModalPhone(e.target.value)}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 text-[#182238] placeholder:text-slate-400'} border focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                    Banco del Pago Móvil
                  </label>
                  <select
                    value={newPlayerModalBankCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setNewPlayerModalBankCode(code);
                      const b = VENEZUELAN_BANKS.find(bk => bk.code === code);
                      if (b) setNewPlayerModalBankName(b.name);
                    }}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'} border focus:border-amber-500 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none`}
                  >
                    {VENEZUELAN_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                    Código Banco
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="0134"
                    value={newPlayerModalBankCode}
                    onChange={(e) => setNewPlayerModalBankCode(e.target.value)}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-amber-400' : 'bg-slate-50 border-slate-200 text-amber-600'} border focus:border-amber-500 rounded-xl px-3 py-2.5 text-xs text-center font-mono font-bold focus:outline-none`}
                  />
                </div>
              </div>

              <div className={`flex justify-end gap-2 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setIsNewPlayerModalOpen(false)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold ${isDark ? 'text-slate-400 hover:text-white bg-slate-950 border-slate-800' : 'text-slate-600 hover:text-slate-900 bg-slate-100 border-slate-200'} border transition`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 transition shadow-lg shadow-amber-400/20"
                >
                  Guardar y Seleccionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      )}

      {/* Modal para Ingresar Ganadores de Sorteos del Día */}
      <DailyDrawWinnersModal
        isOpen={isWinnersModalOpen}
        onClose={() => setIsWinnersModalOpen(false)}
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

      {/* Modal Ganador Absoluto Exclusivo Loterias y Apuestas */}
      <AbsoluteWinnerModal
        isOpen={isAbsoluteWinnerModalOpen}
        onClose={() => setIsAbsoluteWinnerModalOpen(false)}
        moduleMode="loteria"
        theme={isDark ? 'dark' : 'light'}
        tickets={tickets || []}
        draws={draws}
        currentUser={currentUser}
        players={availablePlayers}
        onUserUpdate={onUserUpdate}
        onUpdatePlayers={onUpdatePlayers}
        onUpdateTickets={onUpdateTickets}
        onAddHistoryLog={onAddHistoryLog}
      />

      {/* Calendario Completo interactivo con marcado de fechas de resultados anteriores */}
      <FullCalendarModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        selectedDate={resultsDate}
        onSelectDate={(newDate) => setResultsDate(newDate)}
        draws={draws}
        tickets={tickets}
        theme={theme}
      />

    </div>
  );
};

export const PollaTerminal = LoteriaApuestas;

