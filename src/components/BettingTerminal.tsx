import React, { useState, useEffect } from 'react';
import { 
  Animalito, 
  Draw, 
  Lottery, 
  Ticket, 
  User, 
  BetType, 
  BettingConfig, 
  BetItem, 
  TicketHourGroup, 
  TicketTripletaLottery,
  BancaConfig,
  IncomingWhatsAppMessage,
  WhatsAppVipGroup
} from '../types';
import { OFFICIAL_ANIMALITOS, OFFICIAL_LOTTERIES } from '../data/animalitos';
import { INITIAL_BETTING_CONFIG } from '../data/initialState';
import { LotteryConfigModal } from './LotteryConfigModal';
import { MinBetConfigModal } from './MinBetConfigModal';
import { DailyDrawWinnersModal } from './DailyDrawWinnersModal';
import { AbsoluteWinnerModal } from './AbsoluteWinnerModal';
import { FullCalendarModal } from './FullCalendarModal';
import { formatDateToDDMMYYYY } from '../utils/dateUtils';
import { normalizeDateToYYYYMMDD, evaluateTripletaDailyPotEligibility } from '../utils/ticketUtils';
import { printPollaTicketLocally, printPollaDailyTicketsResultsReport } from '../utils/printUtils';
import { calculateFlowchartPrizeDistribution } from '../utils/prizeDistribution';
import agencyLogo from '../assets/images/flor_de_margarita_logo.png';
import { 
  Dices,
  Search, 
  Clock, 
  Trash2, 
  CheckCircle2, 
  Ticket as TicketIcon, 
  Sparkles, 
  Zap, 
  Trophy,
  AlertCircle,
  HelpCircle,
  QrCode,
  Printer,
  Calendar,
  Layers,
  Lock,
  XCircle,
  Plus,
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
  BarChart3,
  Award,
  MessageSquare,
  Flame,
  ListOrdered,
  Filter,
  Check,
  Send
} from 'lucide-react';
import confetti from 'canvas-confetti';

const sortAnimalsAscending = (animals: any[]): any[] => {
  if (!animals) return [];
  return [...animals].sort((a, b) => {
    const numA = String(a.number ?? '').trim();
    const numB = String(b.number ?? '').trim();
    const valA = numA === '00' ? -1 : parseInt(numA, 10);
    const valB = numB === '00' ? -1 : parseInt(numB, 10);
    if (isNaN(valA)) return 1;
    if (isNaN(valB)) return -1;
    return valA - valB;
  });
};

const sortItemsAscending = (items: any[]): any[] => {
  if (!items) return [];
  return [...items].sort((a, b) => {
    const numA = String(a.animal?.number ?? a.number ?? '').trim();
    const numB = String(b.animal?.number ?? b.number ?? '').trim();
    const valA = numA === '00' ? -1 : parseInt(numA, 10);
    const valB = numB === '00' ? -1 : parseInt(numB, 10);
    if (isNaN(valA)) return 1;
    if (isNaN(valB)) return -1;
    return valA - valB;
  });
};

interface BettingTerminalProps {
  initialMainTab?: 'terminal' | 'resultados';
  initialBetType?: BetType;
  initialResultsCategory?: 'polla' | 'tripleta';
  onBetTypeChange?: (betType: BetType) => void;
  onResultsCategoryChange?: (category: 'polla' | 'tripleta') => void;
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

// Time Helper utilities
const MIN_BET_PER_ANIMAL = 600; // Monto mínimo por animalito en Bs.

const parseTimeStringToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const clean = timeStr.trim().toUpperCase();
  
  // 12-hour format matching "09:00 AM", "9:00 AM", "12:00 PM", "04:30 PM", "9:00AM", "09:00 A.M.", etc.
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*([AP]\.?M\.?)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3].replace(/\./g, '').toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }

  // 24-hour format fallback matching "HH:MM"
  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    return hours * 60 + minutes;
  }

  return 0;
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

const formatTo12HourString = (timeStr: string): string => {
  if (!timeStr) return '12:00 PM';
  const totalMinutes = parseTimeStringToMinutes(timeStr);
  let hours = Math.floor(totalMinutes / 60);
  const minutes = (totalMinutes % 60).toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours.toString().padStart(2, '0')}:${minutes} ${ampm}`;
};

const getFirstAMDrawHour = (lottery: Lottery): string => {
  if (!lottery.scheduleHours || lottery.scheduleHours.length === 0) return '09:00 AM';
  // Filter all draws that belong to AM (< 12:00 PM / < 720 minutes)
  const amHours = lottery.scheduleHours
    .map(h => formatTo12HourString(h))
    .filter(h => {
      const mins = parseTimeStringToMinutes(h);
      return mins < 12 * 60; // strictly AM
    })
    .sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));

  if (amHours.length > 0) {
    return amHours[0]; // first AM draw of the day (e.g. 09:00 AM or 10:00 AM)
  }
  // Fallback: the earliest draw formatted in 12h
  const sortedAll = [...lottery.scheduleHours]
    .map(h => formatTo12HourString(h))
    .sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
  return sortedAll[0] || '09:00 AM';
};

const getLastDrawHour = (lottery: Lottery): string => {
  if (!lottery.scheduleHours || lottery.scheduleHours.length === 0) return '07:00 PM';
  const sortedAll = [...lottery.scheduleHours]
    .map(h => formatTo12HourString(h))
    .sort((a, b) => parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b));
  return sortedAll[sortedAll.length - 1] || '07:00 PM';
};

const getPollaCutoffMinutes = (lottery: Lottery, cutoffAdvanceMinutes: number = 15): number => {
  const firstAMStr = getFirstAMDrawHour(lottery);
  const firstAMMinutes = parseTimeStringToMinutes(firstAMStr);
  // Cierre de apuestas: minutos de antelación antes del primer sorteo de la mañana de la lotería seleccionada
  return Math.max(0, firstAMMinutes - cutoffAdvanceMinutes);
};

const getPollaCutoffTimeStr = (lottery: Lottery, cutoffAdvanceMinutes: number = 15): string => {
  const totalMinutes = getPollaCutoffMinutes(lottery, cutoffAdvanceMinutes);
  let normalized = totalMinutes % (24 * 60);
  if (normalized < 0) normalized += 24 * 60;
  let hours = Math.floor(normalized / 60);
  const minutes = (normalized % 60).toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours.toString().padStart(2, '0')}:${minutes} ${ampm}`;
};

const getPollaOpeningMinutes = (lottery: Lottery): number => {
  const lastHourStr = getLastDrawHour(lottery);
  return parseTimeStringToMinutes(lastHourStr);
};

const getPollaOpeningTimeStr = (lottery: Lottery): string => {
  return getLastDrawHour(lottery);
};

const isDrawTimePassed = (timeStr: string, now: Date): boolean => {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const drawMinutes = parseTimeStringToMinutes(timeStr);
  return drawMinutes <= currentMinutes;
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

export const BettingTerminal: React.FC<BettingTerminalProps> = ({
  initialMainTab,
  initialBetType,
  initialResultsCategory,
  onBetTypeChange,
  onResultsCategoryChange,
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
  incomingMessages = [],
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

  // Main Tab Navigation inside BettingTerminal (Terminal vs Sub-menú Resultados)
  const [activeMainTab, setActiveMainTab] = useState<'terminal' | 'resultados'>(initialMainTab || 'terminal');

  useEffect(() => {
    if (initialMainTab) {
      setActiveMainTab(initialMainTab);
    }
  }, [initialMainTab]);
  const [activeResultsCategory, setActiveResultsCategory] = useState<'polla' | 'tripleta'>(initialResultsCategory || 'polla');

  useEffect(() => {
    if (initialResultsCategory) {
      setActiveResultsCategory(initialResultsCategory);
    }
  }, [initialResultsCategory]);

  const [resultsDate, setResultsDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [selectedWaGroupId, setSelectedWaGroupId] = useState<string>('vip-grp-1');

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
      name: '🌟 Polla Flor de Margarita - Grupo Élite',
      description: 'Comunidad cerrada para jugadores frecuentes',
      memberCount: 115,
      firstPlacePercentage: 80,
      secondPlacePercentage: 20,
      isActive: true,
      createdAt: '2026-02-01',
    },
    {
      id: 'vip-grp-3',
      name: '🔥 Polla Animalitos - VIP Express',
      description: 'Canal rápido de sorteos en vivo y alertas de animalitos',
      memberCount: 88,
      firstPlacePercentage: 75,
      secondPlacePercentage: 25,
      isActive: true,
      createdAt: '2026-02-10',
    },
  ];

  // Draw winners modal state
  const [isWinnersModalOpen, setIsWinnersModalOpen] = useState(false);
  const [isAbsoluteWinnerModalOpen, setIsAbsoluteWinnerModalOpen] = useState(false);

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

  const currentSelectedUser = availablePlayers.find((p) => p.id === selectedPlayerId) || currentUser;
  const activePlayerName = isManualPlayerMode
    ? (manualPlayerName.trim() || 'Cliente Taquilla')
    : currentSelectedUser.name;
  const activePlayerPhone = isManualPlayerMode
    ? (manualPlayerPhone.trim() || '+58 (Mostrador)')
    : currentSelectedUser.phone;
  const activePlayerCedula = isManualPlayerMode
    ? (manualPlayerCedula.trim() || 'V-00.000.000')
    : (currentSelectedUser.cedula || 'V-00.000.000');
  const activePlayerBank = isManualPlayerMode
    ? `${manualPlayerBankCode} - ${manualPlayerBankName}`
    : (currentSelectedUser.bankName ? `${currentSelectedUser.bankCode || ''} ${currentSelectedUser.bankName}`.trim() : 'Pago Móvil');

  const activePlayerBalance = isManualPlayerMode ? 999999 : currentSelectedUser.balance;
  const activePlayerId = isManualPlayerMode ? `usr_manual_${Date.now()}` : currentSelectedUser.id;

  const [selectedLotteryId, setSelectedLotteryId] = useState<string>(() => availableLotteries[0]?.id || 'lotto-activo');
  const selectedLottery = availableLotteries.find((l) => l.id === selectedLotteryId) || availableLotteries[0];

  const [isAddLotteryOpen, setIsAddLotteryOpen] = useState(false);
  const [isMinBetModalOpen, setIsMinBetModalOpen] = useState(false);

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

  // Schedule hours for currently selected lottery
  const openScheduleHours = selectedLottery.scheduleHours;

  // Initial selectedTime defaults to first draw or 'TODOS'
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    return availableLotteries[0]?.scheduleHours[0] || '09:00 AM';
  });

  const isAllDrawsSelected = selectedTime === 'TODOS';

  const handleAddNewLottery = (newLot: Lottery) => {
    if (onAddLottery) {
      onAddLottery(newLot);
    }
    setSelectedLotteryId(newLot.id);
    if (newLot.scheduleHours.length > 0) {
      setSelectedTime(newLot.scheduleHours[0]);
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
      balance: 1000.00, // Saldo inicial predeterminado para recargas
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

  // Auto-correct selectedTime when switching lotteries if selectedTime is not in the new lottery
  useEffect(() => {
    if (selectedTime !== 'TODOS' && !selectedLottery.scheduleHours.includes(selectedTime)) {
      setSelectedTime(selectedLottery.scheduleHours[0] || 'TODOS');
    }
  }, [selectedLottery, selectedTime]);

  const [betType, setBetType] = useState<BetType>(initialBetType || 'single');

  useEffect(() => {
    if (initialBetType) {
      setBetType(initialBetType);
    }
  }, [initialBetType]);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  
  // Multi-Hour Independent Animalitos Set Map: { [hourKey: string]: string[] } (list of animal IDs per hour)
  const [selectedAnimalsByHour, setSelectedAnimalsByHour] = useState<{ [hourKey: string]: string[] }>({});
  // Base flat bet amount for ticket
  const [ticketBetAmount, setTicketBetAmount] = useState<number>(600);

  const getAnimalBetAmount = (_animalId: string, _hourKey = currentHourKey): number => {
    return ticketBetAmount;
  };

  const getHourKey = (lotteryId: string, time: string) => `${lotteryId}__${time}`;
  const currentHourKey = getHourKey(selectedLottery.id, selectedTime);

  // Active hour animal IDs
  const activeHourAnimalIds = selectedAnimalsByHour[currentHourKey] || [];

  // Sync ticketBetAmount if minBet changes and current amount is less
  useEffect(() => {
    if (ticketBetAmount < currentMinBet) {
      setTicketBetAmount(currentMinBet || 600);
    }
  }, [currentMinBet, ticketBetAmount]);

  // Tripleta Multilotería state:
  // Exactly 3 mandatory lotteries.
  // The number of animalitos to choose is determined by the first selected lottery's daily draws count.
  // Animalitos are chosen ONCE for all 3 lotteries.
  const [tripletaLotteryIds, setTripletaLotteryIds] = useState<string[]>(() => {
    return availableLotteries.slice(0, 3).map((l) => l.id);
  });
  const [tripletaSelectedAnimals, setTripletaSelectedAnimals] = useState<string[]>([]);

  // Toggle / Select lottery for Tripleta Multilotería (Mandatory 3 lotteries)
  const handleToggleTripletaLottery = (lotteryId: string) => {
    setErrorMessage('');
    if (tripletaLotteryIds.includes(lotteryId)) {
      if (tripletaLotteryIds.length > 1) {
        setTripletaLotteryIds((prev) => prev.filter((id) => id !== lotteryId));
      }
    } else {
      if (tripletaLotteryIds.length < 3) {
        setTripletaLotteryIds((prev) => [...prev, lotteryId]);
      } else {
        // Swap 3rd lottery with new selection
        setTripletaLotteryIds((prev) => [prev[0], prev[1], lotteryId]);
      }
    }
  };

  const handleRemoveTripletaLottery = (lotteryId: string) => {
    if (tripletaLotteryIds.length <= 1) return;
    setTripletaLotteryIds((prev) => prev.filter((id) => id !== lotteryId));
  };

  // Animal selection in Tripleta mode: Single set of animalitos chosen once, determined by 1st lottery's draw count
  const handleTripletaAnimalClick = (animal: Animalito) => {
    setErrorMessage('');
    const firstLotId = tripletaLotteryIds[0];
    const firstLot = availableLotteries.find((l) => l.id === firstLotId);
    const requiredCount = firstLot ? firstLot.scheduleHours.length : 10;

    setTripletaSelectedAnimals((prev) => {
      const idx = prev.indexOf(animal.id);
      if (idx >= 0) {
        return prev.filter((id) => id !== animal.id);
      } else {
        if (prev.length >= requiredCount) {
          setErrorMessage(`Para la Tripleta se eligen exactamente ${requiredCount} animalitos (determinados por los ${requiredCount} sorteos de ${firstLot?.name || 'la 1ª lotería'}).`);
          return prev;
        }
        return [...prev, animal.id];
      }
    });
  };

  // Quick fill animals once for Tripleta mode
  const handleQuickFillTripleta = () => {
    const firstLotId = tripletaLotteryIds[0];
    const firstLot = availableLotteries.find((l) => l.id === firstLotId);
    const requiredCount = firstLot ? firstLot.scheduleHours.length : 10;
    const shuffled = [...OFFICIAL_ANIMALITOS].sort(() => 0.5 - Math.random());
    const pickedIds = shuffled.slice(0, requiredCount).map((a) => a.id);
    setTripletaSelectedAnimals(pickedIds);
    setErrorMessage('');
  };

  const handleClearAllTripleta = () => {
    setTripletaSelectedAnimals([]);
  };

  // Ticket Success Receipt Modal
  const [createdTicketsList, setCreatedTicketsList] = useState<Ticket[]>([]);
  const [createdTicket, setCreatedTicket] = useState<Ticket | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Configuración de cierre de apuestas de la administración para BettingTerminal
  const cutoffAdvance = bettingConfig?.pollaCutoffMinutesAdvance ?? bettingConfig?.cutoffMinutesAdvance ?? 15;
  const isEmergencyOverride = !!bettingConfig?.manualBettingClosureOverride;

  // Apertura y Cierre sincronizados con la lotería seleccionada:
  // 1) Cierre de apuestas: con antelación antes del primer sorteo de la mañana de la lotería seleccionada
  const firstAMDrawTime = getFirstAMDrawHour(selectedLottery);
  const cutoffMinutes = getPollaCutoffMinutes(selectedLottery, cutoffAdvance);
  const cutoffTimeStr = getPollaCutoffTimeStr(selectedLottery, cutoffAdvance);

  // 2) Apertura para apuestas del día siguiente: Sincronizada con la última hora del juego del día de la lotería seleccionada
  const lastDrawTime = getLastDrawHour(selectedLottery);
  const openingMinutes = getPollaOpeningMinutes(selectedLottery);
  const openingTimeStr = getPollaOpeningTimeStr(selectedLottery);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const currentTotalSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  // El período de cierre es desde la antelación previa al 1er sorteo AM hasta la última hora de sorteo de la lotería
  const isPollaClosed = isEmergencyOverride || (currentMinutes >= cutoffMinutes && currentMinutes < openingMinutes);

  // Cálculo de cuenta regresiva en tiempo real:
  let secondsLeftToPollaCutoff = 0;
  let secondsLeftToOpening = 0;

  if (isPollaClosed) {
    const openingSeconds = openingMinutes * 60;
    secondsLeftToOpening = Math.max(0, openingSeconds - currentTotalSeconds);
  } else {
    if (currentMinutes < cutoffMinutes) {
      secondsLeftToPollaCutoff = Math.max(0, cutoffMinutes * 60 - currentTotalSeconds);
    } else {
      // Ya abrió hoy tras la última hora de juego; el próximo cierre es mañana en la mañana (+24h)
      const targetSeconds = (24 * 60 + cutoffMinutes) * 60;
      secondsLeftToPollaCutoff = Math.max(0, targetSeconds - currentTotalSeconds);
    }
  }

  const secondsLeftToDraw = isPollaClosed ? secondsLeftToOpening : secondsLeftToPollaCutoff;

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatSystemTime = (date: Date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours.toString().padStart(2, '0')}:${minutes}:${seconds} ${ampm}`;
  };

  // Mantener la selección sincronizada con el número de sorteos de la lotería seleccionada
  useEffect(() => {
    const maxAnimalsAllowed = selectedLottery.scheduleHours.length;
    setSelectedAnimalsByHour((prev) => {
      let changed = false;
      const updated = { ...prev };
      Object.keys(updated).forEach((k) => {
        if (k.startsWith(selectedLottery.id) && updated[k].length > maxAnimalsAllowed) {
          updated[k] = updated[k].slice(0, maxAnimalsAllowed);
          changed = true;
        }
      });
      return changed ? updated : prev;
    });
  }, [selectedLottery]);

  // Find corresponding active draw
  const activeDraw = draws.find(
    (d) => d.lotteryId === selectedLottery.id && d.time === selectedTime
  ) || {
    id: `draw_${selectedLottery.id}_${selectedTime.replace(/[\s:]/g, '')}`,
    lotteryId: selectedLottery.id,
    lotteryName: selectedLottery.name,
    date: new Date().toISOString().split('T')[0],
    time: selectedTime,
    status: 'scheduled' as const,
    totalBetsAmount: 0,
    totalPayoutAmount: 0,
  };

  // Filter animalitos
  const filteredAnimalitos = OFFICIAL_ANIMALITOS.filter((animal) => {
    const matchesSearch =
      animal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animal.number.includes(searchTerm);
    const matchesGroup = selectedGroup === 'all' || animal.group === selectedGroup;
    return matchesSearch && matchesGroup;
  });

  const animalGroups = Array.from(new Set(OFFICIAL_ANIMALITOS.map((a) => a.group)));

  // Multiplier for active lottery & bet type
  const multiplier =
    betType === 'single'
      ? selectedLottery.payoutMultiplierSingle
      : selectedLottery.payoutMultiplierTripleta;

  // Toggle or add animalito for current active hour
  const handleAnimalClick = (animal: Animalito) => {
    setErrorMessage('');
    if (isEmergencyOverride) {
      setErrorMessage('Las apuestas se encuentran temporalmente pausadas por cierre manual de emergencia de la administración.');
      return;
    }
    if (isPollaClosed) {
      setErrorMessage(`Las apuestas para ${selectedLottery.name} están cerradas. Cierre de apuestas: ${cutoffTimeStr} (${cutoffAdvance} min antes del primer sorteo de las ${firstAMDrawTime}). La apertura para el día siguiente será a las ${lastDrawTime}.`);
      return;
    }
    setSelectedAnimalsByHour((prev) => {
      const currentAnimals = [...(prev[currentHourKey] || [])];
      const index = currentAnimals.indexOf(animal.id);
      if (index >= 0) {
        currentAnimals.splice(index, 1);
      } else {
        if (betType === 'tripleta' && currentAnimals.length >= 3) {
          // In tripleta, maximum 3 animalitos per combo
          setErrorMessage('Para Tripleta solo puedes seleccionar exactamente 3 animalitos.');
          return prev;
        }
        const maxAnimalsAllowed = selectedLottery.scheduleHours.length;
        if (betType === 'single' && currentAnimals.length >= maxAnimalsAllowed) {
          // Limit to max draws in the lottery for the day
          setErrorMessage(`El número de selección está sincronizado con los ${maxAnimalsAllowed} sorteos diarios de ${selectedLottery.name}. No puedes seleccionar más de ${maxAnimalsAllowed} animalitos.`);
          return prev;
        }
        currentAnimals.push(animal.id);
      }
      return {
        ...prev,
        [currentHourKey]: currentAnimals,
      };
    });
  };

  const handleRemoveAnimal = (animalId: string, hourKey = currentHourKey) => {
    setSelectedAnimalsByHour((prev) => {
      const currentAnimals = (prev[hourKey] || []).filter((id) => id !== animalId);
      return {
        ...prev,
        [hourKey]: currentAnimals,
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

  // Quick fill animals for single bet synchronized with the daily draws of the selected lottery
  const handleQuickFillSingle = () => {
    if (isPollaClosed) return;
    const requiredCount = selectedLottery.scheduleHours.length;
    const shuffled = [...OFFICIAL_ANIMALITOS].sort(() => 0.5 - Math.random());
    const pickedIds = shuffled.slice(0, requiredCount).map((a) => a.id);
    setSelectedAnimalsByHour((prev) => ({
      ...prev,
      [currentHourKey]: pickedIds,
    }));
    setErrorMessage('');
  };

  // Copy current hour's selections to all open hours of the selected lottery
  const handleCopyCurrentHourToAllOpen = () => {
    if (activeHourAnimalIds.length === 0) return;
    setSelectedAnimalsByHour((prev) => {
      const copy = { ...prev };
      openScheduleHours.forEach((hour) => {
        const k = getHourKey(selectedLottery.id, hour);
        copy[k] = [...activeHourAnimalIds];
      });
      return copy;
    });
  };

  // Collect all hours that currently have active selections for this lottery
  const hoursWithBets = selectedLottery.scheduleHours.filter((timeStr) => {
    const k = getHourKey(selectedLottery.id, timeStr);
    const animals = selectedAnimalsByHour[k];
    return animals && animals.length > 0;
  });

  // Calculate total selections and totals (Flat single ticket bet amount - not multiplied or summed by number of animalitos)
  const calculateTotals = () => {
    if (betType === 'tripleta') {
      const totalSelectionsCount = tripletaSelectedAnimals.length;
      const grandTotalBet = totalSelectionsCount > 0 ? ticketBetAmount : 0;
      const grandTotalPotentialWin = grandTotalBet * (selectedLottery.payoutMultiplierTripleta || 1000);
      return { grandTotalBet, grandTotalPotentialWin, totalSelectionsCount };
    }

    let totalSelectionsCount = 0;

    // Count selections from every hour that has selections
    hoursWithBets.forEach((timeStr) => {
      const k = getHourKey(selectedLottery.id, timeStr);
      const animalIds = selectedAnimalsByHour[k] || [];
      totalSelectionsCount += animalIds.length;
    });

    // If 'TODOS' is selected and has selections
    const todosKey = getHourKey(selectedLottery.id, 'TODOS');
    const todosAnimalIds = selectedAnimalsByHour[todosKey] || [];
    if (todosAnimalIds.length > 0) {
      const todosCount = Math.max(openScheduleHours.length, 1);
      totalSelectionsCount += todosAnimalIds.length * todosCount;
    }

    // Single flat bet amount for the entire ticket
    const grandTotalBet = totalSelectionsCount > 0 ? ticketBetAmount : 0;
    const grandTotalPotentialWin = grandTotalBet * multiplier;

    return { grandTotalBet, grandTotalPotentialWin, totalSelectionsCount };
  };

  const { grandTotalBet, grandTotalPotentialWin, totalSelectionsCount } = calculateTotals();

  // Active hour potential win
  const activeHourPotentialWin = activeHourAnimalIds.length > 0 ? ticketBetAmount * multiplier : 0;

  // Process Ticket Purchase with Cryptographic Block creation per scheduled hour
  const handlePlaceBet = async () => {
    setErrorMessage('');

    if (isEmergencyOverride) {
      setErrorMessage('Las apuestas se encuentran temporalmente pausadas por cierre manual de emergencia de la administración.');
      return;
    }

    if (isPollaClosed) {
      setErrorMessage(`No se pueden emitir apuestas: La hora tope para ${selectedLottery.name} fue a las ${cutoffTimeStr} (${cutoffAdvance} min antes del sorteo de las ${firstAMDrawTime}). La apertura para nuevas apuestas será a las ${lastDrawTime}.`);
      return;
    }

    if (!activePlayerName.trim()) {
      setErrorMessage('Por favor selecciona o ingresa el nombre del jugador para la jugada.');
      return;
    }

    // TRIPLETA MULTILOTERÍA MODE
    if (betType === 'tripleta') {
      if (tripletaLotteryIds.length !== 3) {
        setErrorMessage('Debes seleccionar exactamente 3 loterías obligatorias para jugar la Tripleta Millonaria.');
        return;
      }

      const firstLot = availableLotteries.find((l) => l.id === tripletaLotteryIds[0]);
      const required = firstLot ? firstLot.scheduleHours.length : 10;

      if (tripletaSelectedAnimals.length !== required) {
        setErrorMessage(`Debes seleccionar exactamente ${required} animalitos para la Tripleta (${tripletaSelectedAnimals.length}/${required} seleccionados), acorde a los ${required} sorteos diarios de ${firstLot?.name || 'la 1ª lotería'}.`);
        return;
      }

      if (ticketBetAmount <= 0) {
        setErrorMessage("El monto de apuesta debe ser mayor a 0.");
        return;
      }

      if (!isManualPlayerMode && activePlayerBalance < ticketBetAmount) {
        setErrorMessage(`Saldo insuficiente para ${activePlayerName}. Saldo: Bs. ${activePlayerBalance.toFixed(2)} | Monto de Apuesta: Bs. ${ticketBetAmount.toFixed(2)}.`);
        return;
      }

      const todayYMD = now.toISOString().split('T')[0];
      const userDailyMax = currentSelectedUser?.dailyBetLimit ?? 15;
      const todayUserBetsCount = (tickets || []).filter(
        (t) => t.userId === activePlayerId && t.status !== 'cancelled' && (t.drawDate === todayYMD || (t.createdAt && t.createdAt.startsWith(todayYMD)))
      ).length;

      if (!isManualPlayerMode && todayUserBetsCount >= userDailyMax) {
        setErrorMessage(`⛔ Límite diario alcanzado: El jugador "${activePlayerName}" ha alcanzado el límite máximo de ${userDailyMax} apuestas diarias (${todayUserBetsCount}/${userDailyMax} realizadas hoy). Puedes modificar este límite en el perfil de datos del usuario (Ajustes).`);
        return;
      }

      setIsSubmitting(true);

      try {
        const timestamp = formatCurrentSystemDateTime(now);
        const ticketId = `POL-TRP-${Math.floor(1000 + Math.random() * 9000)}`;
        const securityCode = `SEC-POL-TRP-${ticketId.replace('POL-TRP-', '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

        const tripletaLotteries = tripletaLotteryIds.map((id) => availableLotteries.find((l) => l.id === id)!);
        const hoursBreakdown: TicketHourGroup[] = [];
        const allItems: BetItem[] = [];

        tripletaLotteries.forEach((lot) => {
          const lotItems: BetItem[] = tripletaSelectedAnimals.map((id) => {
            const animal = OFFICIAL_ANIMALITOS.find((a) => a.id === id)!;
            return {
              animal,
              amount: ticketBetAmount,
              multiplier: lot.payoutMultiplierTripleta || 1000,
              drawTime: `${lot.name} (Jornada Diaria)`,
            };
          });

          hoursBreakdown.push({
            drawTime: `${lot.name} (${lot.scheduleHours.length} sorteos)`,
            drawId: `draw_${lot.id}_tripleta`,
            items: lotItems,
          });

          allItems.push(...lotItems);
        });

        const tripletaMultiplier = selectedLottery.payoutMultiplierTripleta || 1000;

        const tripletaTicketLots: TicketTripletaLottery[] = tripletaLotteries.map((lot) => ({
          lotteryId: lot.id,
          lotteryName: lot.name,
          logo: lot.logo,
          animals: tripletaSelectedAnimals.map((id) => OFFICIAL_ANIMALITOS.find((a) => a.id === id)!),
          totalDraws: lot.scheduleHours.length,
        }));

        const tripletaTicket: Ticket = {
          id: ticketId,
          userId: activePlayerId,
          userName: activePlayerName,
          gameType: 'polla',
          lotteryId: tripletaLotteryIds.join(','),
          lotteryName: `Tripleta: ${tripletaLotteries.map((l) => l.name).join(' + ')}`,
          drawId: `draw_tripleta_${Date.now()}`,
          drawTime: 'Jornada Completa (3 Loterías)',
          drawDate: new Date().toISOString().split('T')[0],
          betType: 'tripleta',
          items: allItems,
          hoursBreakdown,
          tripletaLotteries: tripletaTicketLots,
          totalAmount: ticketBetAmount,
          potentialWin: ticketBetAmount * tripletaMultiplier,
          createdAt: timestamp,
          status: 'pending',
          securityCode,
          qrData: `https://loteria.app/verify/${ticketId}?code=${securityCode}`,
        };

        onAddTicket(tripletaTicket);

        // Deduct single bet amount from player balance
        if (!isManualPlayerMode) {
          if (onUpdatePlayer && currentSelectedUser.id.startsWith('usr_')) {
            onUpdatePlayer({
              ...currentSelectedUser,
              balance: Math.max(0, currentSelectedUser.balance - ticketBetAmount),
              totalBets: (currentSelectedUser.totalBets || 0) + 1,
            });
          }
          if (currentSelectedUser.id === currentUser.id) {
            onUserUpdate({
              ...currentUser,
              balance: Math.max(0, currentUser.balance - ticketBetAmount),
              totalBets: (currentUser.totalBets || 0) + 1,
            });
          }
        }

        setCreatedTicketsList([tripletaTicket]);
        setCreatedTicket(tripletaTicket);
        setTripletaSelectedAnimals([]);
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { y: 0.6 },
        });
      } finally {
        setIsSubmitting(false);
      }

      return;
    }

    // Determine which hour keys to process
    const hourKeysToProcess: { time: string; key: string; animalIds: string[] }[] = [];

    hoursWithBets.forEach((timeStr) => {
      const k = getHourKey(selectedLottery.id, timeStr);
      const animalIds = selectedAnimalsByHour[k];
      if (animalIds && animalIds.length > 0) {
        hourKeysToProcess.push({ time: timeStr, key: k, animalIds });
      }
    });

    const todosKey = getHourKey(selectedLottery.id, 'TODOS');
    const todosAnimals = selectedAnimalsByHour[todosKey];
    if (todosAnimals && todosAnimals.length > 0) {
      hourKeysToProcess.push({ time: `TODOS (${openScheduleHours.length} Sorteos)`, key: todosKey, animalIds: todosAnimals });
    }

    if (hourKeysToProcess.length === 0) {
      setErrorMessage('Por favor selecciona al menos un animalito en alguna hora de sorteo.');
      return;
    }

    // Check limits
    const maxDailyDraws = selectedLottery.scheduleHours.length;
    for (const h of hourKeysToProcess) {
      if (betType === 'tripleta' && h.animalIds.length !== 3) {
        setErrorMessage(`Para jugar TRIPLETA en el sorteo de las ${h.time} debes seleccionar exactamente 3 animalitos.`);
        return;
      }
      if (betType === 'single' && h.animalIds.length > maxDailyDraws) {
        setErrorMessage(`Solo se permite seleccionar un máximo de ${maxDailyDraws} animalitos (sincronizado con los ${maxDailyDraws} sorteos diarios de ${selectedLottery.name}).`);
        return;
      }
    }

    if (grandTotalBet <= 0) {
      setErrorMessage('Ingresa un monto válido para tu apuesta.');
      return;
    }

    if (!isManualPlayerMode && activePlayerBalance < grandTotalBet) {
      setErrorMessage(`Saldo insuficiente para ${activePlayerName}. Saldo: Bs. ${activePlayerBalance.toFixed(2)} | Monto de Apuesta: Bs. ${grandTotalBet.toFixed(2)}.`);
      return;
    }

    const todayYMD = now.toISOString().split('T')[0];
    const userDailyMax = currentSelectedUser?.dailyBetLimit ?? 15;
    const todayUserBetsCount = (tickets || []).filter(
      (t) => t.userId === activePlayerId && t.status !== 'cancelled' && (t.drawDate === todayYMD || (t.createdAt && t.createdAt.startsWith(todayYMD)))
    ).length;

    if (!isManualPlayerMode && todayUserBetsCount >= userDailyMax) {
      setErrorMessage(`⛔ Límite diario alcanzado: El jugador "${activePlayerName}" ha alcanzado el límite máximo de ${userDailyMax} apuestas diarias (${todayUserBetsCount}/${userDailyMax} realizadas hoy). Puedes modificar este límite en el perfil de datos del usuario (Ajustes).`);
      return;
    }

    setIsSubmitting(true);

    try {
      const timestamp = formatCurrentSystemDateTime(now);
      const ticketId = `POL-${Math.floor(1000 + Math.random() * 9000)}`;
      const securityCode = `SEC-POL-${ticketId.replace('POL-', '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      // Build hours breakdown and flat items list
      const hoursBreakdown: TicketHourGroup[] = [];
      const allItems: BetItem[] = [];

      for (const h of hourKeysToProcess) {
        const hourItems: BetItem[] = h.animalIds.map((id) => {
          const animal = OFFICIAL_ANIMALITOS.find((a) => a.id === id)!;
          return {
            animal,
            amount: ticketBetAmount,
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
        gameType: 'polla',
        lotteryId: selectedLottery.id,
        lotteryName: `${selectedLottery.name} (Polla)`,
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

      // Deduct single total bet amount from player balance
      if (!isManualPlayerMode) {
        if (onUpdatePlayer && currentSelectedUser.id.startsWith('usr_')) {
          onUpdatePlayer({
            ...currentSelectedUser,
            balance: Math.max(0, currentSelectedUser.balance - grandTotalBet),
            totalBets: (currentSelectedUser.totalBets || 0) + 1,
          });
        }
        if (currentSelectedUser.id === currentUser.id) {
          onUserUpdate({
            ...currentUser,
            balance: Math.max(0, currentUser.balance - grandTotalBet),
            totalBets: (currentUser.totalBets || 0) + 1,
          });
        }
      }

      setCreatedTicketsList([singleTicket]);
      setCreatedTicket(singleTicket);
      setSelectedAnimalsByHour({});

      // Confetti effect
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 },
      });
    } catch (err: any) {
      setErrorMessage('Error al emitir el boleto: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLocalYMD = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const localTodayYMD = getLocalYMD(now);
  const utcTodayYMD = now.toISOString().split('T')[0];

  const currentPollaTicketsToday = (tickets || []).filter((t) => {
    if (t.status === 'cancelled') return false;
    if (t.gameType === 'loteria') return false;

    const normDrawDate = normalizeDateToYYYYMMDD(t.drawDate);
    const normCreatedDate = normalizeDateToYYYYMMDD(t.createdAt);
    const matchesDate =
      normDrawDate === localTodayYMD ||
      normDrawDate === utcTodayYMD ||
      normCreatedDate === localTodayYMD ||
      normCreatedDate === utcTodayYMD;
    if (!matchesDate) return false;

    const lotteryNameLower = (t.lotteryName || '').toLowerCase();
    const ticketIdUpper = (t.id || '').toUpperCase();

    const isTripletaTicket =
      t.betType === 'tripleta' ||
      lotteryNameLower.includes('tripleta') ||
      ticketIdUpper.startsWith('TRP-') ||
      ticketIdUpper.includes('-TRP-') ||
      (Array.isArray(t.tripletaLotteries) && t.tripletaLotteries.length > 0);

    const isPollaGame =
      t.gameType === 'polla' ||
      lotteryNameLower.includes('polla') ||
      ticketIdUpper.startsWith('POL-') ||
      ticketIdUpper.startsWith('TCK-WA-');

    if (betType === 'tripleta') {
      return isTripletaTicket;
    }

    return isPollaGame && !isTripletaTicket;
  });

  const totalPollaCollectedToday = currentPollaTicketsToday.reduce(
    (sum, t) => sum + (Number(t.totalAmount) || 0),
    0
  );
  const totalPollaCountToday = currentPollaTicketsToday.length;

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
                    {activeResultsCategory === 'tripleta' ? (
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    {activeResultsCategory === 'tripleta' ? 'Sub-Menú Resultados Tripleta' : 'Sub-Menú Resultados Polla'}
                  </span>
                  <button
                    id="print-betting-terminal-daily-tickets-btn"
                    type="button"
                    onClick={() => printPollaDailyTicketsResultsReport(tickets, draws, resultsDate, selectedLottery, bancaConfig)}
                    className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-xs px-3.5 py-1 rounded-full flex items-center gap-1.5 transition shadow-lg shadow-emerald-600/20 cursor-pointer border border-emerald-400/30"
                    title="Imprimir todos los boletos participantes del día con los aciertos logrados en cada sorteo"
                  >
                    <Printer className="w-3.5 h-3.5 text-white" />
                    <span>{activeResultsCategory === 'tripleta' ? '🖨️ Imprimir Boletos & Aciertos Tripleta' : '🖨️ Imprimir Boletos & Aciertos Polla'}</span>
                  </button>
                </div>
                <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                  {activeResultsCategory === 'tripleta'
                    ? '📊 Resultados Tripleta Millonaria'
                    : '📊 Resultados Polla Millonaria & Tripleta Millonaria'}
                </h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-3xl`}>
                  Consulta los aciertos ordenados de mayor a menor con la distribución por horario de Loterías & Apuestas
                </p>
              </div>

              {/* Date & Lottery Filters */}
              <div className="flex flex-col sm:items-end gap-1.5">
                <span className={`text-[11px] font-black uppercase tracking-wider ${isDark ? 'text-amber-400' : 'text-amber-700'} flex items-center gap-1.5`}>
                  <Filter className="w-3.5 h-3.5" />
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
                    {availableLotteries.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 2 Category Navigation Tabs: Polla Millonaria & Tripleta Millonaria */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              {[
                {
                  id: 'polla' as const,
                  label: 'Polla Millonaria',
                  icon: Trophy,
                  badge: 'Mayor a Menor',
                  desc: 'Pote acumulado general de Polla',
                },
                {
                  id: 'tripleta' as const,
                  label: 'Tripleta Millonaria',
                  icon: Award,
                  badge: 'Mayor a Menor',
                  desc: 'Acumulado por combinaciones de Tripleta',
                },
              ].map((cat) => {
                const CatIcon = cat.icon;
                const isSelected = activeResultsCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveResultsCategory(cat.id);
                      onResultsCategoryChange?.(cat.id);
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between gap-2 group ${
                      isSelected
                        ? isDark
                          ? 'bg-amber-500/20 border-amber-500/50 text-white shadow-lg shadow-amber-500/10'
                          : 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                        : isDark
                        ? 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                        : 'bg-white border-[#e8ecf4] text-slate-600 hover:text-[#182238] hover:border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                        isSelected ? 'bg-amber-500 text-slate-950' : isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-100 text-amber-800'
                      }`}>
                        <CatIcon className="w-4 h-4" />
                      </div>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                          : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {cat.badge}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs font-black truncate">{cat.label}</div>
                      <div className="text-[10px] text-slate-400 truncate opacity-80">{cat.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

          </div>

          {/* ========================================================= */}
          {/* CATEGORY 2: GANADORES POLLA MILLONARIA                    */}
          {/* ========================================================= */}
          {activeResultsCategory === 'polla' && (() => {
            const normResultsDate = normalizeDateToYYYYMMDD(resultsDate);

            // Filter all active Polla Millonaria tickets for this lottery and date
            const pollaTickets = (tickets || []).filter((t) => {
              if ((t.status as string) === 'cancelled') return false;

              // Must strictly be a Polla Millonaria ticket
              const isPollaGame =
                t.gameType === 'polla' ||
                (t.lotteryName && t.lotteryName.toLowerCase().includes('polla')) ||
                (t.id && t.id.startsWith('POL-'));
              const isTripleta =
                t.betType === 'tripleta' ||
                (t.lotteryName && t.lotteryName.toLowerCase().includes('tripleta')) ||
                (t.id && t.id.startsWith('TRP-'));

              if (!isPollaGame || isTripleta || t.gameType === 'loteria') return false;

              const cleanSelectedName = (selectedLottery?.name || '').replace(/\s*\([^)]*\)/gi, '').trim().toLowerCase();
              const cleanTicketName = (t.lotteryName || '').replace(/\s*\([^)]*\)/gi, '').trim().toLowerCase();

              const matchesLottery =
                !selectedLottery?.id ||
                selectedLottery.id === 'all' ||
                t.lotteryId === selectedLottery.id ||
                (cleanSelectedName && cleanTicketName && (
                  cleanTicketName.includes(cleanSelectedName) ||
                  cleanSelectedName.includes(cleanTicketName)
                ));

              const normTicketDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
              const matchesDate = !normResultsDate || normTicketDate === normResultsDate;

              return matchesLottery && matchesDate;
            });

            const totalVolume = pollaTickets.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
            const retentionPercent = bancaConfig?.houseRetentionPercent ?? 15;
            const potPercent = bancaConfig?.dailyPotPercent ?? 5;
            const totalDiscount = retentionPercent + potPercent;
            const netPrizePool = totalVolume * ((100 - totalDiscount) / 100);

            // Calculate completed draws with winners for selected lottery & date
            const completedDraws = (draws || []).filter((d) => {
              const matchesLottery =
                d.lotteryId === selectedLottery.id ||
                d.lotteryName === selectedLottery.name ||
                (d.lotteryName && d.lotteryName.includes(selectedLottery.name));
              const matchesDate = d.date === resultsDate;
              return matchesLottery && matchesDate && !!d.winningAnimal;
            });

            const pollaLeaderboard = pollaTickets.map((t) => {
              let hitsCount = 0;
              const hitAnimals: string[] = [];
              const usedDrawIds = new Set<string>();

              // Extract all played items from t.hoursBreakdown and/or t.items
              let ticketItems: { animal: any; drawTime?: string }[] = [];
              if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
                t.hoursBreakdown.forEach((hg) => {
                  if (hg.items && hg.items.length > 0) {
                    hg.items.forEach((item) => {
                      ticketItems.push({
                        animal: item.animal,
                        drawTime: item.drawTime || hg.drawTime,
                      });
                    });
                  }
                });
              } else if (t.items && t.items.length > 0) {
                ticketItems = t.items.map((item) => ({
                  animal: item.animal,
                  drawTime: item.drawTime || t.drawTime,
                }));
              }

              // Compare EACH played animal with EACH completed draw's winning animal
              ticketItems.forEach((item) => {
                if (!item.animal) return;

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

                // 1. Try to match draw with exact same draw time
                let matchedDraw = completedDraws.find((d) => {
                  if (!d.winningAnimal) return false;
                  const drawKey = d.id || `${d.time}_${d.date || ''}`;
                  if (usedDrawIds.has(drawKey)) return false;

                  const dTime = (d.time || '').trim().toLowerCase();
                  const iTime = (item.drawTime || '').trim().toLowerCase();
                  const timeMatches = dTime && iTime && !iTime.startsWith('todos') && (dTime === iTime || dTime.includes(iTime));
                  return timeMatches && isAnimalMatch(d.winningAnimal);
                });

                // 2. Fallback: match ANY unused completed draw of the day where the winning animal matches
                if (!matchedDraw) {
                  matchedDraw = completedDraws.find((d) => {
                    if (!d.winningAnimal) return false;
                    const drawKey = d.id || `${d.time}_${d.date || ''}`;
                    if (usedDrawIds.has(drawKey)) return false;
                    return isAnimalMatch(d.winningAnimal);
                  });
                }

                if (matchedDraw && matchedDraw.winningAnimal) {
                  const drawKey = matchedDraw.id || `${matchedDraw.time}_${matchedDraw.date || ''}`;
                  usedDrawIds.add(drawKey);
                  hitsCount += 1;
                  const label = `#${matchedDraw.winningAnimal.number} ${matchedDraw.winningAnimal.emoji || ''} (${matchedDraw.time})`;
                  if (!hitAnimals.includes(label)) {
                    hitAnimals.push(label);
                  }
                }
              });

              return {
                ticket: t,
                hitsCount,
                hitAnimals,
              };
            });

            // Sort descending by hitsCount, then ticket totalAmount
            pollaLeaderboard.sort((a, b) => b.hitsCount - a.hitsCount || b.ticket.totalAmount - a.ticket.totalAmount);

            // Official Flowchart Prize Distribution
            const distResult = calculateFlowchartPrizeDistribution(pollaLeaderboard, netPrizePool);
            const { gan1Winners, gan2Winners, gan3Winners } = distResult;

            return (
              <div className="space-y-6">
                
                {/* Pot & Winners Summary Cards (According to Official Flowchart) */}
                <div className={`p-5 rounded-2xl border ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'
                } grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`}>
                  
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30">
                    <div className="text-[10px] uppercase font-extrabold text-amber-400 tracking-wider">Recaudación Total (Bs.)</div>
                    <div className="text-lg font-black text-amber-300 font-mono mt-1">
                      Bs. {totalVolume.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-medium">
                      {pollaTickets.length} {pollaTickets.length === 1 ? 'boleto en Polla' : 'boletos en Polla'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-emerald-500/10 border border-amber-500/30">
                    <div className="text-[10px] uppercase font-black text-amber-400">Pote Neto (MR)</div>
                    <div className="text-lg font-black text-amber-300 mt-1">
                      Bs. {netPrizePool.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-amber-400/80 mt-0.5">Descuento -{totalDiscount}%</div>
                  </div>

                  {/* 🥇 GAN1 Summary */}
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                    <div className="text-[10px] uppercase font-black text-amber-400 flex items-center justify-between">
                      <span>🥇 GAN1 (1er Lugar)</span>
                      <span className="text-[9px] bg-amber-500/20 px-1.5 py-0.2 rounded font-bold text-amber-300">{gan1Winners.percentageOfMR.toFixed(0)}% MR</span>
                    </div>
                    <div className="text-lg font-black text-amber-300 mt-1">
                      {gan1Winners.tickets.length > 0 ? `${gan1Winners.tickets[0].hitsCount} Aciertos` : 'Sin Aciertos'}
                    </div>
                    <div className="text-[10px] text-amber-200/80 mt-0.5 font-medium">
                      {gan1Winners.tickets.length > 0
                        ? `${gan1Winners.tickets.length} boleto(s) • Bs. ${gan1Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`
                        : 'Sin ganadores GAN1'}
                    </div>
                  </div>

                  {/* 🥈 GAN2 Summary */}
                  <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30">
                    <div className="text-[10px] uppercase font-black text-sky-400 flex items-center justify-between">
                      <span>🥈 GAN2 (2do Lugar)</span>
                      <span className="text-[9px] bg-sky-500/20 px-1.5 py-0.2 rounded font-bold text-sky-300">{gan2Winners.percentageOfMR.toFixed(0)}% MR</span>
                    </div>
                    <div className="text-lg font-black text-sky-300 mt-1">
                      {gan2Winners.tickets.length > 0 ? `${gan2Winners.tickets[0].hitsCount} Aciertos` : 'Sin 2do lugar'}
                    </div>
                    <div className="text-[10px] text-sky-200/80 mt-0.5 font-medium">
                      {gan2Winners.tickets.length > 0
                        ? `${gan2Winners.tickets.length} boleto(s) • Bs. ${gan2Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`
                        : 'Sin ganadores GAN2'}
                    </div>
                  </div>

                  {/* 🥉 GAN3 Summary */}
                  <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30">
                    <div className="text-[10px] uppercase font-black text-purple-400 flex items-center justify-between">
                      <span>🥉 GAN3 (3er Lugar)</span>
                      <span className="text-[9px] bg-purple-500/20 px-1.5 py-0.2 rounded font-bold text-purple-300">{gan3Winners.percentageOfMR.toFixed(0)}% MR</span>
                    </div>
                    <div className="text-lg font-black text-purple-300 mt-1">
                      {gan3Winners.tickets.length > 0 ? `${gan3Winners.tickets[0].hitsCount} Aciertos` : 'Sin 3er lugar'}
                    </div>
                    <div className="text-[10px] text-purple-200/80 mt-0.5 font-medium">
                      {gan3Winners.tickets.length > 0
                        ? `${gan3Winners.tickets.length} boleto(s) • Bs. ${gan3Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`
                        : 'Sin ganadores GAN3'}
                    </div>
                  </div>

                </div>

                {/* Leaderboard Table */}
                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} space-y-4`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                      <ListOrdered className="w-4 h-4 text-amber-500" />
                      Clasificación y Resultados Polla Millonaria (Diagrama Oficial de Repartición)
                    </h3>
                    <span className="text-xs font-bold text-slate-400">
                      Sorteos Ejecutados: {completedDraws.length} / {selectedLottery.scheduleHours.length}
                    </span>
                  </div>

                  {pollaLeaderboard.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-[#e8ecf4] text-[#64748b]'} font-bold uppercase text-[10px]`}>
                            <th className="py-2.5 px-3">Lugar</th>
                            <th className="py-2.5 px-3">Boleto / Serial</th>
                            <th className="py-2.5 px-3">Jugador</th>
                            <th className="py-2.5 px-3">Aciertos Logrados</th>
                            <th className="py-2.5 px-3">Animalitos Acertados</th>
                            <th className="py-2.5 px-3 text-right">Monto Apostado</th>
                            <th className="py-2.5 px-3 text-right">Premio Asignado</th>
                            <th className="py-2.5 px-3 text-center">Agente WhatsApp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 dark:divide-slate-800">
                          {pollaLeaderboard.map((item, idx) => {
                            const assignedPrize = distResult.getPrizeForTicket(item.ticket.id);
                            const isGan1 = gan1Winners.tickets.some((w) => w.ticket.id === item.ticket.id);
                            const isGan2 = gan2Winners.tickets.some((w) => w.ticket.id === item.ticket.id);
                            const isGan3 = gan3Winners.tickets.some((w) => w.ticket.id === item.ticket.id);

                            return (
                              <tr
                                key={item.ticket.id}
                                className={`transition ${
                                  isGan1
                                    ? isDark ? 'bg-amber-500/10 font-bold' : 'bg-amber-50 font-bold'
                                    : isGan2
                                    ? isDark ? 'bg-sky-500/10 font-bold' : 'bg-sky-50 font-bold'
                                    : isGan3
                                    ? isDark ? 'bg-purple-500/10 font-bold' : 'bg-purple-50 font-bold'
                                    : isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="py-3 px-3">
                                  {isGan1 ? (
                                    gan1Winners.tickets.length === 1 ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 shadow-md">
                                        🥇 1er Lugar (GAN1)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                        🥇 Empate #1
                                      </span>
                                    )
                                  ) : isGan2 ? (
                                    gan2Winners.tickets.length === 1 ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full bg-sky-500 text-slate-950 shadow-md">
                                        🥈 2do Lugar (GAN2)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30">
                                        🥈 Empate #2
                                      </span>
                                    )
                                  ) : isGan3 ? (
                                    gan3Winners.tickets.length === 1 ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full bg-purple-500 text-white shadow-md">
                                        🥉 3er Lugar (GAN3)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                        🥉 Empate #3
                                      </span>
                                    )
                                  ) : (
                                    <span className="font-mono text-slate-400 font-bold">#{idx + 1}</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 font-mono font-bold text-white">
                                  #{item.ticket.id}
                                </td>

                                <td className="py-3 px-3">
                                  <div className="font-bold text-white">{item.ticket.userName}</div>
                                  <div className="text-[10px] text-slate-400">{item.ticket.createdAt}</div>
                                </td>

                                <td className="py-3 px-3">
                                  <span className={`inline-flex items-center gap-1 font-mono font-black text-xs px-2.5 py-1 rounded-lg ${
                                    isGan1
                                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                      : isGan2
                                      ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                                      : isGan3
                                      ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                      : 'bg-slate-800 text-slate-300'
                                  }`}>
                                    {item.hitsCount} {item.hitsCount === 1 ? 'Acierto' : 'Aciertos'}
                                  </span>
                                </td>

                                <td className="py-3 px-3 text-[11px]">
                                  {item.hitAnimals.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {item.hitAnimals.map((a, i) => (
                                        <span key={i} className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold text-[11px]">
                                          {a}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-slate-500 text-[10px]">Sin aciertos en sorteos completados</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 text-right font-mono font-bold text-slate-300">
                                  Bs. {item.ticket.totalAmount.toFixed(2)}
                                </td>

                                <td className="py-3 px-3 text-right">
                                  {assignedPrize > 0 ? (
                                    <div className={`font-black text-sm ${isGan1 ? 'text-amber-400' : isGan2 ? 'text-sky-400' : 'text-purple-400'}`}>
                                      Bs. {assignedPrize.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                  ) : (
                                    <span className="text-slate-500 text-[10px]">Bs. 0.00</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleSendToWhatsAppAgent(item.ticket, assignedPrize, item.hitsCount)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-extrabold text-[10px] inline-flex items-center gap-1 transition cursor-pointer shadow-sm"
                                    title="Enviar notificación por Agente WhatsApp al número telefónico del participante"
                                  >
                                    <Send className="w-3 h-3 text-emerald-400" />
                                    <span>Enviar</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-500 italic bg-slate-950/40 rounded-xl border border-slate-800">
                      No se encontraron boletos de Polla Millonaria registrados para {selectedLottery.name} en la fecha {formatDateToDDMMYYYY(resultsDate)}.
                    </div>
                  )}
                </div>

              </div>
            );
          })()}

          {/* ========================================================= */}
          {/* CATEGORY 3: GANADORES TRIPLETA MILLONARIA                */}
          {/* ========================================================= */}
          {activeResultsCategory === 'tripleta' && (() => {
            const normResultsDate = normalizeDateToYYYYMMDD(resultsDate);
            const cleanSelectedName = (selectedLottery?.name || '').replace(/\s*\([^)]*\)/gi, '').trim().toLowerCase();

            const tripletaTickets = (tickets || []).filter((t) => {
              if ((t.status as string) === 'cancelled') return false;
              const isTripleta =
                t.betType === 'tripleta' ||
                Boolean(t.tripletaLotteries && t.tripletaLotteries.length > 0) ||
                Boolean(t.id && (t.id.startsWith('POL-TRP') || t.id.includes('TRP'))) ||
                Boolean(t.lotteryName && t.lotteryName.toLowerCase().includes('tripleta'));

              if (!isTripleta) return false;

              const normTicketDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
              const matchesDate = !normResultsDate || normTicketDate === normResultsDate;

              const lotIds = (t.lotteryId || '').split(',').map((s) => s.trim()).filter(Boolean);
              const matchesLottery =
                !selectedLottery?.id ||
                selectedLottery.id === 'all' ||
                t.lotteryId === selectedLottery.id ||
                lotIds.includes(selectedLottery.id) ||
                Boolean(
                  t.tripletaLotteries?.some(
                    (tl) =>
                      tl.lotteryId === selectedLottery.id ||
                      (cleanSelectedName && tl.lotteryName.toLowerCase().includes(cleanSelectedName))
                  )
                ) ||
                Boolean(cleanSelectedName && t.lotteryName && t.lotteryName.toLowerCase().includes(cleanSelectedName));

              return matchesDate && matchesLottery;
            });

            const totalVolume = tripletaTickets.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
            const retentionPercent = bancaConfig?.houseRetentionPercent ?? 15;
            const potPercent = bancaConfig?.dailyPotPercent ?? 5;
            const totalDiscount = retentionPercent + potPercent;
            const netPrizePool = totalVolume * ((100 - totalDiscount) / 100);

            const completedDrawsForDate = (draws || []).filter((d) => {
              const normDrawDate = normalizeDateToYYYYMMDD(d.date);
              return normDrawDate === normResultsDate && Boolean(d.winningAnimal);
            });

            const isAnimalNumMatch = (numA?: string, numB?: string) => {
              const a = String(numA ?? '').trim();
              const b = String(numB ?? '').trim();
              if (!a || !b) return false;
              if (a === b) return true;
              if (a === '00' || b === '00' || a === '0' || b === '0') return false;
              return parseInt(a, 10) === parseInt(b, 10);
            };

            const tripletaLeaderboard = tripletaTickets.map((t) => {
              let hitsCount = 0;
              const hitAnimals: string[] = [];
              const usedDrawIds = new Set<string>();

              // Deduplicate played animals for display
              const uniqueItemsMap = new Map<string, BetItem>();
              (t.items || []).forEach((it) => {
                if (it?.animal && !uniqueItemsMap.has(String(it.animal.number))) {
                  uniqueItemsMap.set(String(it.animal.number), it);
                }
              });
              const uniqueItems = Array.from(uniqueItemsMap.values());

              // Scope draws to the lotteries included on this tripleta ticket
              const ticketLotIds = (t.lotteryId || '').split(',').map((s) => s.trim()).filter(Boolean);
              const ticketLotNames = (t.tripletaLotteries || []).map((tl) => tl.lotteryName.toLowerCase().trim());

              const relevantDraws = completedDrawsForDate.filter((d) => {
                if (ticketLotIds.length === 0 && ticketLotNames.length === 0) return true;
                const dName = (d.lotteryName || '').toLowerCase().trim();
                return (
                  ticketLotIds.includes(d.lotteryId) ||
                  ticketLotNames.some((n) => n && (dName.includes(n) || n.includes(dName)))
                );
              });

              relevantDraws.forEach((d) => {
                if (!d.winningAnimal || usedDrawIds.has(d.id)) return;
                const matched = uniqueItems.some((it) => isAnimalNumMatch(it.animal.number, d.winningAnimal?.number));
                if (matched) {
                  hitsCount += 1;
                  usedDrawIds.add(d.id);
                  const label = `#${d.winningAnimal.number} ${d.winningAnimal.emoji || ''} (${d.time})`;
                  if (!hitAnimals.includes(label)) {
                    hitAnimals.push(label);
                  }
                }
              });

              return {
                ticket: t,
                uniqueItems,
                hitsCount,
                hitAnimals,
              };
            });

            tripletaLeaderboard.sort((a, b) => b.hitsCount - a.hitsCount || b.ticket.totalAmount - a.ticket.totalAmount);

            // Official Flowchart Prize Distribution for Tripleta Millonaria
            const distResult = calculateFlowchartPrizeDistribution(tripletaLeaderboard, netPrizePool);
            const { gan1Winners, gan2Winners, gan3Winners } = distResult;

            // Evaluación del Pote Acumulado Diario (exclusivo de Tripleta Millonaria):
            // N aciertos consecutivos desde los primeros sorteos del día en la misma lotería
            const requiredConsecutivePotHits = bancaConfig?.requiredHitsForPot ?? 8;
            const currentDailyPotBalance = bancaConfig?.currentDailyPotBalance ?? 0;
            const dailyPotEvaluations = evaluateTripletaDailyPotEligibility(
              tripletaTickets,
              draws || [],
              availableLotteries,
              resultsDate,
              requiredConsecutivePotHits
            );
            const dailyPotEvalByTicketId = new Map(dailyPotEvaluations.map((ev) => [ev.ticket.id, ev]));
            const qualifyingDailyPotWinners = dailyPotEvaluations.filter((ev) => ev.qualifiesForPot);

            return (
              <div className="space-y-6">
                
                {/* Independent Pot Summary Card */}
                <div className={`p-5 rounded-2xl border ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'
                } grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`}>
                  
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Recaudación Tripleta</div>
                    <div className="text-lg font-black text-white mt-1">
                      Bs. {totalVolume.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{tripletaTickets.length} tripletas jugadas</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-amber-500/10 border border-emerald-500/30">
                    <div className="text-[10px] uppercase font-black text-emerald-400">Pote Neto Tripleta (MR)</div>
                    <div className="text-lg font-black text-emerald-300 mt-1">
                      Bs. {netPrizePool.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-emerald-400/80 mt-0.5">Descuento aplicado -{totalDiscount}%</div>
                  </div>

                  {/* 🥇 GAN1 Tripleta */}
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                    <div className="text-[10px] uppercase font-black text-amber-400 flex items-center justify-between">
                      <span>🥇 GAN1 (1er Lugar)</span>
                      <span className="text-[9px] bg-amber-500/20 px-1.5 py-0.2 rounded font-bold text-amber-300">{gan1Winners.percentageOfMR.toFixed(0)}% MR</span>
                    </div>
                    <div className="text-lg font-black text-amber-300 mt-1">
                      {gan1Winners.tickets.length > 0 ? `${gan1Winners.tickets[0].hitsCount} Aciertos` : 'Sin Aciertos'}
                    </div>
                    <div className="text-[10px] text-amber-200/80 mt-0.5 font-medium">
                      {gan1Winners.tickets.length > 0
                        ? `${gan1Winners.tickets.length} boleto(s) • Bs. ${gan1Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`
                        : 'Sin ganadores GAN1'}
                    </div>
                  </div>

                  {/* 🥈 GAN2 Tripleta */}
                  <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30">
                    <div className="text-[10px] uppercase font-black text-sky-400 flex items-center justify-between">
                      <span>🥈 GAN2 (2do Lugar)</span>
                      <span className="text-[9px] bg-sky-500/20 px-1.5 py-0.2 rounded font-bold text-sky-300">{gan2Winners.percentageOfMR.toFixed(0)}% MR</span>
                    </div>
                    <div className="text-lg font-black text-sky-300 mt-1">
                      {gan2Winners.tickets.length > 0 ? `${gan2Winners.tickets[0].hitsCount} Aciertos` : 'Sin 2do lugar'}
                    </div>
                    <div className="text-[10px] text-sky-200/80 mt-0.5 font-medium">
                      {gan2Winners.tickets.length > 0
                        ? `${gan2Winners.tickets.length} boleto(s) • Bs. ${gan2Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`
                        : 'Sin ganadores GAN2'}
                    </div>
                  </div>

                  {/* 🥉 GAN3 Tripleta */}
                  <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30">
                    <div className="text-[10px] uppercase font-black text-purple-400 flex items-center justify-between">
                      <span>🥉 GAN3 (3er Lugar)</span>
                      <span className="text-[9px] bg-purple-500/20 px-1.5 py-0.2 rounded font-bold text-purple-300">{gan3Winners.percentageOfMR.toFixed(0)}% MR</span>
                    </div>
                    <div className="text-lg font-black text-purple-300 mt-1">
                      {gan3Winners.tickets.length > 0 ? `${gan3Winners.tickets[0].hitsCount} Aciertos` : 'Sin 3er lugar'}
                    </div>
                    <div className="text-[10px] text-purple-200/80 mt-0.5 font-medium">
                      {gan3Winners.tickets.length > 0
                        ? `${gan3Winners.tickets.length} boleto(s) • Bs. ${gan3Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u`
                        : 'Sin ganadores GAN3'}
                    </div>
                  </div>

                </div>

                {/* Pote Acumulado Diario Banner — Exclusivo Tripleta Millonaria */}
                <div className={`p-4 rounded-2xl border ${
                  qualifyingDailyPotWinners.length > 0
                    ? isDark
                      ? 'bg-gradient-to-r from-amber-950/60 via-slate-900 to-emerald-950/50 border-amber-500/50'
                      : 'bg-gradient-to-r from-amber-50 via-white to-emerald-50 border-amber-300 shadow-sm'
                    : isDark
                    ? 'bg-slate-900 border-amber-500/30'
                    : 'bg-white border-amber-200 shadow-sm'
                } flex flex-col md:flex-row md:items-center justify-between gap-3`}>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                          Pote Acumulado Diario — Exclusivo Tripleta Millonaria
                        </span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          Bs. {currentDailyPotBalance.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>
                        Se adjudica al boleto de <strong className={isDark ? 'text-white' : 'text-[#182238]'}>Tripleta Millonaria</strong> con{' '}
                        <strong className={isDark ? 'text-amber-300' : 'text-amber-800'}>{requiredConsecutivePotHits} aciertos consecutivos</strong> a partir de los primeros sorteos del día y únicamente en la misma lotería.
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {qualifyingDailyPotWinners.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {qualifyingDailyPotWinners.map((ev) => (
                          <span
                            key={ev.ticket.id}
                            className="inline-flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 shadow-md"
                          >
                            <Trophy className="w-3.5 h-3.5" />
                            <span>
                              {ev.ticket.userName} (#{ev.ticket.id}) · {ev.bestConsecutiveHits} consec. en {ev.qualifyingLotteryName}
                            </span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}>
                        Sin ganador del Pote Diario aún ({requiredConsecutivePotHits} consec. req.)
                      </span>
                    )}
                  </div>
                </div>

                {/* Leaderboard Table */}
                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} space-y-4`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                      <Award className="w-4 h-4 text-emerald-500" />
                      Clasificación Tripleta Millonaria (Diagrama Oficial de Repartición)
                    </h3>
                  </div>

                  {tripletaLeaderboard.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-[#e8ecf4] text-[#64748b]'} font-bold uppercase text-[10px]`}>
                            <th className="py-2.5 px-3">Lugar</th>
                            <th className="py-2.5 px-3">Boleto / ID</th>
                            <th className="py-2.5 px-3">Jugador</th>
                            <th className="py-2.5 px-3">Combinación Tripleta</th>
                            <th className="py-2.5 px-3">Aciertos</th>
                            <th className="py-2.5 px-3 text-right">Monto Apostado</th>
                            <th className="py-2.5 px-3 text-right">Premio Asignado</th>
                            <th className="py-2.5 px-3 text-center">Agente WhatsApp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 dark:divide-slate-800">
                          {tripletaLeaderboard.map((item, idx) => {
                            const assignedPrize = distResult.getPrizeForTicket(item.ticket.id);
                            const isGan1 = gan1Winners.tickets.some((w) => w.ticket.id === item.ticket.id);
                            const isGan2 = gan2Winners.tickets.some((w) => w.ticket.id === item.ticket.id);
                            const isGan3 = gan3Winners.tickets.some((w) => w.ticket.id === item.ticket.id);

                            return (
                              <tr
                                key={item.ticket.id}
                                className={`transition ${
                                  isGan1
                                    ? isDark ? 'bg-amber-500/10 font-bold' : 'bg-amber-50 font-bold'
                                    : isGan2
                                    ? isDark ? 'bg-sky-500/10 font-bold' : 'bg-sky-50 font-bold'
                                    : isGan3
                                    ? isDark ? 'bg-purple-500/10 font-bold' : 'bg-purple-50 font-bold'
                                    : isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="py-3 px-3">
                                  {isGan1 ? (
                                    gan1Winners.tickets.length === 1 ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 shadow-md">
                                        🥇 1er Lugar (GAN1)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                        🥇 Empate #1
                                      </span>
                                    )
                                  ) : isGan2 ? (
                                    gan2Winners.tickets.length === 1 ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full bg-sky-500 text-slate-950 shadow-md">
                                        🥈 2do Lugar (GAN2)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30">
                                        🥈 Empate #2
                                      </span>
                                    )
                                  ) : isGan3 ? (
                                    gan3Winners.tickets.length === 1 ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full bg-purple-500 text-white shadow-md">
                                        🥉 3er Lugar (GAN3)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                        🥉 Empate #3
                                      </span>
                                    )
                                  ) : (
                                    <span className="font-mono text-slate-400 font-bold">#{idx + 1}</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 font-mono font-bold text-white">
                                  #{item.ticket.id}
                                </td>

                                <td className="py-3 px-3">
                                  <div className="font-bold text-white">{item.ticket.userName}</div>
                                  <div className="text-[10px] text-slate-400">{item.ticket.createdAt}</div>
                                </td>

                                <td className="py-3 px-3">
                                  <div className="flex flex-wrap gap-1">
                                    {sortItemsAscending(item.uniqueItems).map((it, i) => (
                                      <span key={i} className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
                                        #{it.animal.number} {it.animal.emoji}
                                      </span>
                                    ))}
                                  </div>
                                </td>

                                <td className="py-3 px-3">
                                  {(() => {
                                    const potEval = dailyPotEvalByTicketId.get(item.ticket.id);
                                    return (
                                      <div className="flex flex-col items-start gap-1">
                                        <span className={`inline-flex items-center gap-1 font-mono font-black text-xs px-2.5 py-1 rounded-lg ${
                                          isGan1
                                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                            : isGan2
                                            ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                                            : isGan3
                                            ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                            : 'bg-slate-800 text-slate-300'
                                        }`}>
                                          {item.hitsCount} {item.hitsCount === 1 ? 'Acierto' : 'Aciertos'}
                                        </span>
                                        {potEval && potEval.qualifiesForPot ? (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 shadow-sm">
                                            🏆 Pote Diario: {potEval.bestConsecutiveHits}/{potEval.requiredConsecutiveHits} consec. ({potEval.qualifyingLotteryName})
                                          </span>
                                        ) : potEval && potEval.bestConsecutiveHits > 0 ? (
                                          <span className="text-[10px] font-bold text-amber-400/90">
                                            🔥 {potEval.bestConsecutiveHits}/{potEval.requiredConsecutiveHits} consec. ({potEval.qualifyingLotteryName})
                                          </span>
                                        ) : null}
                                      </div>
                                    );
                                  })()}
                                </td>

                                <td className="py-3 px-3 text-right font-mono font-bold text-slate-300">
                                  Bs. {item.ticket.totalAmount.toFixed(2)}
                                </td>

                                <td className="py-3 px-3 text-right">
                                  {assignedPrize > 0 ? (
                                    <div className={`font-black text-sm ${isGan1 ? 'text-amber-400' : isGan2 ? 'text-sky-400' : 'text-purple-400'}`}>
                                      Bs. {assignedPrize.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                  ) : (
                                    <span className="text-slate-500 text-[10px]">Bs. 0.00</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleSendToWhatsAppAgent(item.ticket, assignedPrize > 0 ? assignedPrize : undefined, item.hitsCount)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-extrabold text-[10px] transition cursor-pointer"
                                    title="Enviar notificación por Agente WhatsApp al participante"
                                  >
                                    <Send className="w-3 h-3 text-emerald-400" />
                                    <span>WhatsApp</span>
                                  </button>
                                </td>
                              </tr>
                             );
                           })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-500 italic bg-slate-950/40 rounded-xl border border-slate-800">
                      No se encuentran boletos de Tripleta Millonaria registrados para {selectedLottery.name} en la fecha {formatDateToDDMMYYYY(resultsDate)}.
                    </div>
                  )}
                </div>

              </div>
            );
          })()}

          {/* ========================================================= */}
          {/* CATEGORY 4: GANADORES WHATSAPP                            */}
          {/* ========================================================= */}
          {activeResultsCategory === 'whatsapp' && (() => {
            const currentWaGroup = DEFAULT_WHATSAPP_GROUPS.find((g) => g.id === selectedWaGroupId) || DEFAULT_WHATSAPP_GROUPS[0];
            const retentionPercent = bancaConfig?.houseRetentionPercent ?? 15;

            // Filter incoming WhatsApp plays
            const waMessages = (incomingMessages || []).filter((m) => m.isPollaBet && m.status === 'valid');

            // Sample plays fallback for rich demonstration if no incoming messages match
            const sampleWaPlays = [
              {
                id: 'wa-play-01',
                senderPhone: '+58 412-555-8899',
                senderName: 'Carlos Mendoza',
                rawText: 'apuesta polla 04, 10, 12, 18, 25, 30, monto 50',
                parsedNumbers: ['04', '10', '12', '18', '25', '30'],
                amount: 50.00,
              },
              {
                id: 'wa-play-02',
                senderPhone: '+58 414-789-1234',
                senderName: 'María Rodríguez',
                rawText: 'apuesta polla 01, 04, 12, 18, 24, 28, monto 100',
                parsedNumbers: ['01', '04', '12', '18', '24', '28'],
                amount: 100.00,
              },
              {
                id: 'wa-play-03',
                senderPhone: '+58 424-321-4567',
                senderName: 'José Gregorio Hernández',
                rawText: 'apuesta polla 02, 05, 12, 20, 25, 31, monto 40',
                parsedNumbers: ['02', '05', '12', '20', '25', '31'],
                amount: 40.00,
              },
              {
                id: 'wa-play-04',
                senderPhone: '+58 416-888-9900',
                senderName: 'Frank Ramos',
                rawText: 'apuesta polla 04, 12, 18, 24, 25, 35, monto 80',
                parsedNumbers: ['04', '12', '18', '24', '25', '35'],
                amount: 80.00,
              },
            ];

            const activeWaPlays = waMessages.length > 0
              ? waMessages.map((m) => ({
                  id: m.id,
                  senderPhone: m.senderPhone,
                  senderName: m.senderName || 'Jugador WhatsApp',
                  rawText: m.rawText,
                  parsedNumbers: m.parsedNumbers || [],
                  amount: m.parsedAmount || 30,
                }))
              : sampleWaPlays;

            const totalWaVolume = activeWaPlays.reduce((sum, p) => sum + p.amount, 0);
            const netWaPrizePool = totalWaVolume * ((100 - retentionPercent) / 100);

            const firstPlacePot = netWaPrizePool * (currentWaGroup.firstPlacePercentage / 100);
            const secondPlacePot = netWaPrizePool * (currentWaGroup.secondPlacePercentage / 100);

            // Compute hits against completed draws
            const completedDraws = (draws || []).filter(
              (d) => d.lotteryId === selectedLottery.id && d.date === resultsDate && d.status === 'completed' && d.winningAnimal
            );

            const waLeaderboard = activeWaPlays.map((p) => {
              let hitsCount = 0;
              const hitNumbers: string[] = [];

              p.parsedNumbers.forEach((num) => {
                const match = completedDraws.some((d) => d.winningAnimal?.number === num);
                if (match) {
                  hitsCount += 1;
                  hitNumbers.push(`#${num}`);
                }
              });

              return {
                play: p,
                hitsCount,
                hitNumbers,
              };
            });

            // Sort descending by hitsCount
            waLeaderboard.sort((a, b) => b.hitsCount - a.hitsCount || b.play.amount - a.play.amount);

            // Identify unique hits levels to assign 1st place and 2nd place
            const uniqueHits = Array.from(new Set(waLeaderboard.map((item) => item.hitsCount))).sort((a, b) => b - a);
            const firstHits = uniqueHits[0] || 0;
            const secondHits = uniqueHits[1] || 0;

            const firstWinners = waLeaderboard.filter((item) => item.hitsCount === firstHits && firstHits > 0);
            const secondWinners = waLeaderboard.filter((item) => item.hitsCount === secondHits && secondHits > 0);

            const prizePerFirstWinner = firstWinners.length > 0 ? firstPlacePot / firstWinners.length : 0;
            const prizePerSecondWinner = secondWinners.length > 0 ? secondPlacePot / secondWinners.length : 0;

            return (
              <div className="space-y-6">
                
                {/* Group Selector & Percentages Config Card */}
                <div className={`p-5 rounded-2xl border ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'
                } space-y-4`}>
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 dark:border-slate-800">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                        Configuración del Grupo Seleccionado
                      </div>
                      <h3 className={`text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                        {currentWaGroup.name}
                      </h3>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                        {currentWaGroup.description}
                      </p>
                    </div>

                    <select
                      value={selectedWaGroupId}
                      onChange={(e) => setSelectedWaGroupId(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs font-bold text-white rounded-xl px-3 py-2 focus:outline-none"
                    >
                      {DEFAULT_WHATSAPP_GROUPS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.firstPlacePercentage}% / {g.secondPlacePercentage}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Independent Pot & Percentages Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Fondo Recaudado Grupo</div>
                      <div className="text-lg font-black text-white mt-1">
                        Bs. {totalWaVolume.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{activeWaPlays.length} jugadas procesadas</div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Pote Neto del Grupo</div>
                      <div className="text-lg font-black text-emerald-400 mt-1">
                        Bs. {netWaPrizePool.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Menos retención casa ({retentionPercent}%)</div>
                    </div>

                    <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/15 to-amber-500/5 border border-amber-500/30">
                      <div className="text-[10px] uppercase font-black text-amber-400 flex items-center justify-between">
                        <span>🥇 1er Lugar</span>
                        <span>{currentWaGroup.firstPlacePercentage}%</span>
                      </div>
                      <div className="text-lg font-black text-amber-300 mt-1">
                        Bs. {firstPlacePot.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-amber-400/80 mt-0.5">
                        {firstWinners.length} ganador(es) &bull; Bs. {prizePerFirstWinner.toFixed(2)} c/u
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-500/15 to-cyan-500/5 border border-cyan-500/30">
                      <div className="text-[10px] uppercase font-black text-cyan-400 flex items-center justify-between">
                        <span>🥈 2do Lugar</span>
                        <span>{currentWaGroup.secondPlacePercentage}%</span>
                      </div>
                      <div className="text-lg font-black text-cyan-300 mt-1">
                        Bs. {secondPlacePot.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-cyan-400/80 mt-0.5">
                        {secondWinners.length} ganador(es) &bull; Bs. {prizePerSecondWinner.toFixed(2)} c/u
                      </div>
                    </div>
                  </div>

                </div>

                {/* WhatsApp Leaderboard Table */}
                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} space-y-4`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                      <MessageSquare className="w-4 h-4 text-emerald-500" />
                      Clasificación del Grupo WhatsApp (Ordenados de Mayor a Menor Aciertos)
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-[#e8ecf4] text-[#64748b]'} font-bold uppercase text-[10px]`}>
                          <th className="py-2.5 px-3">Lugar / Premio</th>
                          <th className="py-2.5 px-3">Jugador / Teléfono</th>
                          <th className="py-2.5 px-3">Mensaje / Pronósticos</th>
                          <th className="py-2.5 px-3">Aciertos</th>
                          <th className="py-2.5 px-3 text-right">Monto Apostado</th>
                          <th className="py-2.5 px-3 text-right">Premio Asignado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 dark:divide-slate-800">
                        {waLeaderboard.map((item) => {
                          const isFirstPlace = item.hitsCount === firstHits && firstHits > 0;
                          const isSecondPlace = item.hitsCount === secondHits && secondHits > 0 && !isFirstPlace;

                          const assignedPrize = isFirstPlace
                            ? prizePerFirstWinner
                            : isSecondPlace
                            ? prizePerSecondWinner
                            : 0;

                          return (
                            <tr
                              key={item.play.id}
                              className={`transition ${
                                isFirstPlace
                                  ? 'bg-amber-500/10 font-bold'
                                  : isSecondPlace
                                  ? 'bg-cyan-500/10 font-bold'
                                  : 'hover:bg-slate-800/40'
                              }`}
                            >
                              <td className="py-3 px-3">
                                {isFirstPlace ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 shadow-sm">
                                    🥇 1er Lugar ({currentWaGroup.firstPlacePercentage}%)
                                  </span>
                                ) : isSecondPlace ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 shadow-sm">
                                    🥈 2do Lugar ({currentWaGroup.secondPlacePercentage}%)
                                  </span>
                                ) : (
                                  <span className="text-slate-500 text-[11px] font-medium">Participante</span>
                                )}
                              </td>

                              <td className="py-3 px-3">
                                <div className="font-bold text-white">{item.play.senderName}</div>
                                <div className="text-[10px] text-slate-400 font-mono">{item.play.senderPhone}</div>
                              </td>

                              <td className="py-3 px-3">
                                <div className="font-mono text-[11px] text-slate-300 truncate max-w-xs">
                                  {item.play.rawText}
                                </div>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {item.play.parsedNumbers.map((num, i) => {
                                    const isMatched = item.hitNumbers.includes(`#${num}`);
                                    return (
                                      <span
                                        key={i}
                                        className={`px-1.5 py-0.2 rounded font-mono text-[10px] ${
                                          isMatched
                                            ? 'bg-emerald-500 text-slate-950 font-black'
                                            : 'bg-slate-800 text-slate-400'
                                        }`}
                                      >
                                        #{num}
                                      </span>
                                    );
                                  })}
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                <span className={`inline-flex items-center gap-1 font-mono font-black text-xs px-2 py-0.5 rounded-lg ${
                                  isFirstPlace
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    : isSecondPlace
                                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                    : 'bg-slate-800 text-slate-300'
                                }`}>
                                  {item.hitsCount} Aciertos
                                </span>
                              </td>

                              <td className="py-3 px-3 text-right font-mono font-bold text-slate-300">
                                Bs. {item.play.amount.toFixed(2)}
                              </td>

                              <td className="py-3 px-3 text-right">
                                {assignedPrize > 0 ? (
                                  <div className={`font-black text-sm ${isFirstPlace ? 'text-amber-400' : 'text-cyan-400'}`}>
                                    Bs. {assignedPrize.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                                  </div>
                                ) : (
                                  <span className="text-slate-500 text-[10px]">Bs. 0.00</span>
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
            );
          })()}

        </div>
      ) : (
        /* STANDARD TERMINAL DE APUESTAS VIEW */
        <div className="space-y-6">
          {/* Top Banner & Active Lottery Selector */}
      <div className={`${
        isDark 
          ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-4 sm:p-6 transition-colors`}>
        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
          
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`${
                isDark 
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              } text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 border shadow-sm`}>
                <Trophy className="w-3.5 h-3.5 text-emerald-500" />
                Módulo Oficial de Polla Millonaria
              </span>
            </div>
            <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
              🏆 Selecciona Tú Lotería de Polla
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
              Apertura del día siguiente a las <strong className={isDark ? 'text-emerald-400' : 'text-emerald-700'}>{lastDrawTime}</strong> (última hora de juego de {selectedLottery.name}). Cierre de apuestas a las <strong className={isDark ? 'text-amber-300' : 'text-emerald-700'}>{cutoffTimeStr}</strong> ({cutoffAdvance} min antes del 1er sorteo de las {firstAMDrawTime}). Jugadas sincronizadas: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{selectedLottery.scheduleHours.length} animalitos</strong>.
            </p>
          </div>

          {/* Real-time System Clock & Draw Countdown */}
          <div className="flex flex-nowrap items-center gap-2 sm:gap-3 overflow-x-auto max-w-full">
            {/* Monto Jugado & Total Pollas Stat Card */}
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
                    Bs. {totalPollaCollectedToday.toFixed(2)}
                  </div>
                </div>
                <div className={`h-6 w-px ${isDark ? 'bg-amber-500/30' : 'bg-amber-300'}`} />
                <div>
                  <div className={`text-[10px] ${isDark ? 'text-amber-400' : 'text-amber-800'} uppercase font-extrabold tracking-wider`}>
                    TOTAL POLLAS
                  </div>
                  <div className={`text-xs sm:text-sm font-mono font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    {totalPollaCountToday} {totalPollaCountToday === 1 ? 'Boleto' : 'Boletos'}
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

            {/* Real-time Draw Countdown / Cut-Off Indicator */}
            <div className={`border rounded-2xl p-2.5 px-4 flex items-center gap-3 transition-all shrink-0 ${
              !isPollaClosed && secondsLeftToPollaCutoff > 0
                ? isDark ? 'bg-slate-950 border-slate-800 shadow-inner' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'
                : isDark ? 'bg-rose-950/20 border-rose-500/30 shadow-inner' : 'bg-rose-50 border-rose-200 shadow-sm'
            }`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                !isPollaClosed && secondsLeftToPollaCutoff > 0
                  ? isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : isDark ? 'bg-rose-500/15 border-rose-500/40 text-rose-400' : 'bg-rose-100 border-rose-300 text-rose-600'
              }`}>
                {!isPollaClosed && secondsLeftToPollaCutoff > 0 ? (
                  <Clock className="w-4 h-4 animate-spin" style={{ animationDuration: '8s' }} />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider truncate max-w-[280px] text-rose-500">
                    {!isPollaClosed && secondsLeftToPollaCutoff > 0
                      ? `Cierre recepción (${cutoffTimeStr})`
                      : `Apertura para apuestas (${lastDrawTime || '08:00 PM'})`}
                  </span>
                </div>
                <div className="text-lg sm:text-xl font-mono font-black tracking-widest text-rose-500">
                  {formatCountdown(secondsLeftToDraw)}
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Lotteries Bar - Single Row for all modes */}
        <div 
          className="grid gap-1.5 sm:gap-2.5 w-full"
          style={{ gridTemplateColumns: `repeat(${availableLotteries.length}, minmax(0, 1fr))` }}
        >
          {availableLotteries.map((lottery) => {
            const isSelected = selectedLottery.id === lottery.id;
            const lotteryFirstAM = getFirstAMDrawHour(lottery);
            const lotCutoffMin = getPollaCutoffMinutes(lottery, cutoffAdvance);
            const lotCutoffStr = getPollaCutoffTimeStr(lottery, cutoffAdvance);
            const lotLastHour = getLastDrawHour(lottery);
            const lotOpeningMin = getPollaOpeningMinutes(lottery);
            const currentMin = now.getHours() * 60 + now.getMinutes();
            const isLotteryClosed = isEmergencyOverride || (currentMin >= lotCutoffMin && currentMin < lotOpeningMin);
            const dailyPlays = lottery.scheduleHours.length;

            return (
              <button
                key={lottery.id}
                onClick={() => {
                  setSelectedLotteryId(lottery.id);
                  const open = lottery.scheduleHours.filter(h => !isDrawTimePassed(h, now));
                  if (open.length > 0) {
                    setSelectedTime(open[0]);
                  } else {
                    setSelectedTime('TODOS');
                  }
                }}
                className={`text-left border transition relative overflow-hidden flex min-w-0 p-1.5 sm:p-2.5 rounded-xl flex-col justify-between ${
                  isSelected
                    ? isDark 
                      ? 'bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 border-emerald-500 shadow-lg shadow-emerald-500/15 ring-2 ring-emerald-500/50'
                      : 'bg-gradient-to-br from-emerald-50 via-white to-emerald-100/60 border-emerald-500 shadow-md shadow-emerald-500/10 ring-2 ring-emerald-500/30'
                    : isDark 
                      ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                      : 'bg-white/95 border-[#e8ecf4] hover:border-emerald-300 hover:bg-slate-50/90 shadow-sm'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between mb-1 gap-1 min-w-0">
                    <span className="text-base sm:text-xl shrink-0">{lottery.logo}</span>
                    <span className={`font-bold rounded-md truncate text-[8px] sm:text-[9px] px-1 py-0.5 ${
                      isLotteryClosed
                        ? isDark ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-rose-100 text-rose-700 border border-rose-200'
                        : isSelected
                        ? isDark ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      {isLotteryClosed ? `CERRADA (${lotLastHour})` : `ABIERTA (${lotCutoffStr})`}
                    </span>
                  </div>
                  <div 
                    id={`lottery-name-${lottery.id}`}
                    className={`font-extrabold truncate tracking-wide drop-shadow-sm transition-colors text-[11px] sm:text-sm ${
                      isSelected
                        ? isDark ? 'text-amber-300' : 'text-emerald-950 font-black'
                        : isDark ? 'text-amber-300' : 'text-[#182238]'
                    }`}
                  >
                    {lottery.name}
                  </div>
                  <div className={`font-medium flex items-center gap-1 mt-0.5 truncate text-[8px] sm:text-[10px] ${
                    isDark ? 'text-emerald-400/90' : 'text-emerald-700'
                  }`}>
                    <span>🎯 {dailyPlays} jugadas/día</span>
                  </div>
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

          {/* Polla Closed Notification Banner */}
          {isPollaClosed && (
            <div className={`${isDark ? 'bg-rose-950/40 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'} border rounded-2xl p-4 flex items-center gap-3 shadow-lg`}>
              <div className={`w-10 h-10 rounded-xl ${isDark ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' : 'bg-rose-100 text-rose-600 border-rose-300'} flex items-center justify-center shrink-0 border`}>
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <div className={`font-black text-sm ${isDark ? 'text-white' : 'text-rose-900'}`}>Apuestas Cerradas para {selectedLottery.name}</div>
                <div className={`text-xs ${isDark ? 'text-rose-300/90' : 'text-rose-700'} mt-0.5`}>
                  El cierre de apuestas fue hoy a las <strong className={isDark ? 'text-white' : 'text-rose-900'}>{cutoffTimeStr}</strong> (15 min antes del primer sorteo de las {firstAMDrawTime}). La recepción de apuestas para el día siguiente abrirá hoy a las <strong className={`${isDark ? 'text-amber-300' : 'text-amber-700'} font-bold`}>{lastDrawTime}</strong> (al culminar la última hora de juego de {selectedLottery.name}).
                </div>
              </div>
            </div>
          )}

          {/* Controls Header: Bet Type & Monto */}
          <div className={`${
            isDark 
              ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-2xl p-4 transition-colors`}>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              {/* Bet Mode Toggle */}
              <div className={`flex ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'} p-1 rounded-xl border`}>
                <button
                  id="bet-type-single-btn"
                  onClick={() => {
                    setBetType('single');
                    onBetTypeChange?.('single');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    betType === 'single'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Individual
                </button>
                <button
                  id="bet-type-tripleta-btn"
                  onClick={() => {
                    setBetType('tripleta');
                    onBetTypeChange?.('tripleta');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    betType === 'tripleta'
                      ? 'bg-amber-600 text-white shadow-md'
                      : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Tripleta Millonaria
                </button>
              </div>

              {/* Quick Amount Setter & Minimum Bet Indicator */}
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <div className={`flex items-center gap-1.5 ${
                  isDark 
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                } border px-3 py-1.5 rounded-xl font-bold`}>
                  <span className={`text-[11px] uppercase tracking-wider ${isDark ? 'text-amber-400/90' : 'text-amber-700'} font-extrabold`}>Monto Mínimo:</span>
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
                  <span className={`${isDark ? 'text-slate-400' : 'text-slate-600'} font-bold ml-1 text-xs`}>Monto Base:</span>
                  {currentQuickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTicketBetAmount(amt)}
                      className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                        ticketBetAmount === amt
                          ? isDark
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500 shadow-sm ring-1 ring-emerald-500/30'
                            : 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm ring-1 ring-emerald-400 font-extrabold'
                          : isDark
                            ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                      title="Aplicar monto predeterminado"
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
                          ? 'bg-slate-950 border-slate-800 text-emerald-400' 
                          : 'bg-white border-slate-200 text-emerald-600'
                      } border focus:border-emerald-500 rounded-lg py-1 pl-6 pr-2 text-xs font-bold text-right focus:outline-none`}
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
          </div>

          {/* TRIPLETA MULTILOTERÍA CONTROL PANEL */}
          {betType === 'tripleta' && (
            <div className={`${
              isDark 
                ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
                : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
            } border rounded-2xl p-4 space-y-3.5 transition-colors`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🏆</span>
                    <h3 className={`text-sm font-black ${isDark ? 'text-amber-300' : 'text-amber-700'} tracking-wide`}>
                      Tripleta Multilotería (3 Loterías Distintas)
                    </h3>
                    <span className="text-[10px] bg-amber-500/20 text-amber-400 dark:text-amber-300 font-extrabold px-2 py-0.5 rounded-full border border-amber-500/30">
                      Apuesta Única
                    </span>
                  </div>
                  <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-[#64748b]'} mt-0.5`}>
                    Selecciona <strong className={isDark ? 'text-amber-300' : 'text-amber-700'}>3 loterías obligatorias</strong>. La 1ª lotería determina el número de animalitos a escoger según sus sorteos diarios ({availableLotteries.find((l) => l.id === tripletaLotteryIds[0])?.scheduleHours.length || 10} animalitos).
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleQuickFillTripleta}
                    className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-500 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 flex items-center gap-1.5 transition shadow-sm"
                  >
                    <span>🎲</span>
                    <span>Llenar al azar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllTripleta}
                    className={`text-xs font-bold px-2.5 py-1.5 rounded-xl ${isDark ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-red-400' : 'bg-white text-slate-500 border-slate-200 hover:text-red-600'} border transition`}
                    title="Limpiar selección"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* The 3 Selected Lotteries Cards - Strict single line layout */}
              <div 
                className="grid gap-1.5 sm:gap-2.5 w-full"
                style={{ gridTemplateColumns: `repeat(${tripletaLotteryIds.length}, minmax(0, 1fr))` }}
              >
                {tripletaLotteryIds.map((lId, idx) => {
                  const lot = availableLotteries.find((l) => l.id === lId);
                  if (!lot) return null;
                  const reqCount = lot.scheduleHours.length;
                  const isBase = idx === 0;

                  return (
                    <div
                      key={lId}
                      className={`p-1.5 sm:p-2 px-2 sm:px-3 rounded-xl border transition relative flex items-center justify-between min-w-0 ${
                        isBase
                          ? isDark 
                            ? 'bg-amber-500/15 border-amber-400/80 ring-1 ring-amber-400/40 shadow-sm'
                            : 'bg-amber-50 border-amber-400 ring-1 ring-amber-400/50 shadow-sm'
                          : isDark
                            ? 'bg-slate-950/80 border-slate-800'
                            : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-300 text-[9px] sm:text-[10px] font-black flex items-center justify-center shrink-0 border border-amber-500/30">
                          {idx + 1}
                        </span>
                        <span className="text-sm sm:text-base shrink-0">{lot.logo}</span>
                        <div className="min-w-0 flex flex-col justify-center">
                          <div className={`font-black text-[11px] sm:text-xs ${isDark ? 'text-white' : 'text-[#182238]'} truncate`}>
                            {lot.name}
                          </div>
                          <div className={`text-[9px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} flex items-center gap-1 truncate`}>
                            <span>{reqCount} sorteos</span>
                            {isBase && (
                              <span className="text-amber-500 font-black uppercase text-[8px] bg-amber-500/15 px-1 rounded border border-amber-500/30 shrink-0">
                                ⭐ Base
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {tripletaLotteryIds.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTripletaLottery(lId)}
                          className="text-slate-400 hover:text-red-500 p-0.5 rounded transition shrink-0 ml-1"
                          title="Quitar de la tripleta"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add lottery options if less than 3 */}
              {tripletaLotteryIds.length < 3 && (
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <span className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Agregar lotería obligatoria ({tripletaLotteryIds.length}/3):</span>
                  {availableLotteries
                    .filter((l) => !tripletaLotteryIds.includes(l.id))
                    .map((lot) => (
                      <button
                        key={lot.id}
                        type="button"
                        onClick={() => handleToggleTripletaLottery(lot.id)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg ${isDark ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-amber-500/50 hover:text-white' : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500 hover:text-[#182238]'} border transition flex items-center gap-1.5`}
                      >
                        <span>{lot.logo}</span>
                        <span>+ {lot.name}</span>
                      </button>
                    ))}
                </div>
              )}

              {/* Selection Status Banner */}
              {(() => {
                const firstLot = availableLotteries.find((l) => l.id === tripletaLotteryIds[0]);
                const reqCount = firstLot ? firstLot.scheduleHours.length : 10;
                const currentCount = tripletaSelectedAnimals.length;
                const isComplete = currentCount === reqCount;
                return (
                  <div className={`${isDark ? 'bg-slate-950/90 border-amber-500/30' : 'bg-white border-amber-200 shadow-sm'} border rounded-xl p-2.5 px-3 flex items-center justify-between text-xs`}>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🐾</span>
                      <div>
                        <span className={`${isDark ? 'text-slate-400' : 'text-[#64748b]'} text-[11px]`}>Animalitos seleccionados para las 3 loterías: </span>
                        <strong className={isDark ? 'text-white' : 'text-[#182238]'}>{currentCount} / {reqCount}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-black px-2.5 py-0.5 rounded-lg text-xs ${
                        isComplete
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                      }`}>
                        {currentCount} de {reqCount} {isComplete ? '✓ Completo' : 'animalitos'}
                      </span>
                      {!isComplete && (
                        <button
                          type="button"
                          onClick={handleQuickFillTripleta}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
                        >
                          Completar al azar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}



          {/* 38 Animalitos Grid (Sin barra de desplazamiento interna) */}
          <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filteredAnimalitos.map((animal) => {
              const isTripleta = betType === 'tripleta';
              const isSelected = isTripleta
                ? tripletaSelectedAnimals.includes(animal.id)
                : activeHourAnimalIds.includes(animal.id);

              const todayStr = now.toISOString().split('T')[0];
              const animalTodayTotal = (tickets || []).reduce((sum, t) => {
                if (t.status === 'cancelled') return sum;
                if (t.drawDate === todayStr || (t.createdAt && t.createdAt.startsWith(todayStr))) {
                  const itemSum = (t.items || []).filter((i) => i.animal.id === animal.id).reduce((s, i) => s + (i.amount || 0), 0);
                  return sum + itemSum;
                }
                return sum;
              }, 0);
              const isMaxReached = false;

              return (
                <div
                  key={animal.id}
                  onClick={() => {
                    if (isTripleta) {
                      handleTripletaAnimalClick(animal);
                    } else {
                      handleAnimalClick(animal);
                    }
                  }}
                  className={`relative p-1 sm:p-1.5 rounded-lg border transition select-none group flex flex-col justify-between ${
                    isMaxReached
                      ? 'bg-rose-950/40 border-rose-600/70 opacity-80 cursor-not-allowed text-rose-200'
                      : isPollaClosed && !isTripleta
                      ? isDark ? 'bg-slate-950/40 border-slate-900 opacity-60 cursor-not-allowed' : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      : isSelected
                      ? isTripleta
                        ? isDark
                          ? 'bg-gradient-to-b from-amber-950 to-slate-900 border-amber-400 shadow-lg shadow-amber-500/15 ring-2 ring-amber-400/50 cursor-pointer'
                          : 'bg-gradient-to-b from-amber-50 to-white border-amber-400 shadow-md ring-2 ring-amber-400/50 cursor-pointer'
                        : isDark
                          ? 'bg-gradient-to-b from-emerald-950 to-slate-900 border-emerald-500 shadow-lg shadow-emerald-500/10 ring-2 ring-emerald-500/50 cursor-pointer'
                          : 'bg-gradient-to-b from-emerald-50 to-white border-emerald-500 shadow-md ring-2 ring-emerald-500/50 cursor-pointer'
                      : isDark
                        ? 'bg-slate-900 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/50 cursor-pointer'
                        : 'bg-white border-[#e8ecf4] hover:border-slate-300 hover:bg-slate-50 shadow-sm cursor-pointer'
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
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                        isTripleta ? 'bg-amber-400 text-slate-950' : 'bg-emerald-500 text-slate-950'
                      }`}>
                        <CheckCircle2 className="w-3 h-3" />
                      </span>
                    ) : null}
                  </div>

                  {/* Animal Emoji & Name (Emoji: text-base sm:text-lg, Name: text-[10px] sm:text-[11px]) */}
                  <div className="text-center py-0.5">
                    <div className={`text-base sm:text-lg mb-0.5 transition-transform ${isMaxReached ? 'opacity-50 grayscale' : 'group-hover:scale-110'}`}>
                      {animal.emoji}
                    </div>
                    <div className={`font-extrabold ${isMaxReached ? 'text-rose-300 line-through' : isDark ? 'text-white' : 'text-[#182238]'} text-[10px] sm:text-[11px] truncate`}>
                      {animal.name}
                    </div>
                    <div className={`text-[8px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} truncate`}>{animal.group}</div>
                  </div>

                  {/* Max Limit Reached Banner if applicable */}
                  {isMaxReached ? (
                    <div className="bg-rose-600/90 text-white text-[7px] sm:text-[8px] font-extrabold px-1 py-0.5 rounded uppercase tracking-wider text-center flex items-center justify-center gap-1 shadow-sm mt-0.5">
                      🚫 MÁXIMO
                    </div>
                  ) : (
                    /* Bottom Bet Input or Quick Display (Fuente de 7px a 8px) */
                    <div className={`mt-0.5 pt-0.5 border-t ${isDark ? 'border-slate-800/80' : 'border-[#e8ecf4]'} flex items-center justify-between text-[7px] sm:text-[8px]`}>
                      <span className={`font-bold ${isTripleta ? 'text-amber-500' : 'text-emerald-500'}`}>
                        {isTripleta ? (selectedLottery.payoutMultiplierTripleta || 1000) : multiplier}x
                      </span>
                      {isSelected ? (
                        <span className={`font-black ${isTripleta ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {isTripleta ? '✓ Tripleta' : '✓ Listo'}
                        </span>
                      ) : isPollaClosed && !isTripleta ? (
                        <span className="text-rose-500 font-bold">
                          Cerrado
                        </span>
                      ) : (
                        <span className={`${isDark ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'} font-medium`}>
                          {isTripleta ? '+Tripleta' : '+Añadir'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Live Bet Slip (Boleto de Apuesta) (4 cols) */}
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
                  ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border-amber-500/40 text-white shadow-amber-500/10' 
                  : 'bg-amber-50 hover:bg-amber-100/80 border-amber-200 text-amber-950 shadow-sm'
              } border p-3.5 rounded-2xl transition flex items-center justify-between group active:scale-98`}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-md group-hover:scale-105 transition-transform shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className={`text-xs font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1.5`}>
                    <span>Ingresar Ganador del Sorteo</span>
                    <span className="text-[9px] bg-amber-500/30 text-amber-500 px-1.5 py-0.2 rounded-full font-bold">
                      Resultados
                    </span>
                  </div>
                  <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Cargar animalito ganador por horario
                  </div>
                </div>
              </div>
              <span className={`text-xs font-black ${isDark ? 'bg-slate-950/80 border-slate-800 text-amber-400' : 'bg-white border-amber-200 text-amber-600'} px-2.5 py-1.5 rounded-xl border shrink-0`}>
                Cargar ➔
              </span>
            </button>

            {/* Bet Slip Title */}
            <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
              <div className="flex items-center gap-2">
                <TicketIcon className="w-5 h-5 text-emerald-500" />
                <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>Boleto de Apuesta</h3>
              </div>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                betType === 'single'
                  ? activeHourAnimalIds.length === selectedLottery.scheduleHours.length
                    ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/40 font-black'
                    : 'bg-amber-500/20 text-amber-500 border-amber-500/40'
                  : isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}>
                {betType === 'single'
                  ? `${activeHourAnimalIds.length} / ${selectedLottery.scheduleHours.length} Sincronizados`
                  : `${totalSelectionsCount} ${totalSelectionsCount === 1 ? 'Jugada' : 'Jugadas'}`}
              </span>
            </div>

            {/* SECCIÓN: ESCOGER JUGADOR DE LA APUESTA */}
            <div className={`${
              isDark 
                ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
                : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
            } border rounded-2xl p-3.5 space-y-2.5 shadow-inner transition-colors`}>
              <div className="flex items-center justify-between">
                <label className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'} flex items-center gap-1.5`}>
                  <UserIcon className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Jugador de la Apuesta</span>
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsManualPlayerMode(!isManualPlayerMode)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition ${
                      isManualPlayerMode
                        ? 'bg-amber-500/20 text-amber-500 border-amber-500/40'
                        : isDark ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white' : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                    }`}
                    title="Alternar entre lista de jugadores o nombre manual por taquilla"
                  >
                    {isManualPlayerMode ? '✍️ Manual' : '📋 Lista'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsNewPlayerModalOpen(true)}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500/20 flex items-center gap-1 transition"
                    title="Registrar nuevo jugador en el sistema"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Nuevo</span>
                  </button>
                </div>
              </div>

              {/* Mode: Manual custom player name */}
              {isManualPlayerMode ? (
                <div className="space-y-2">
                  <div>
                    <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Nombre del Cliente *</label>
                    <input
                      type="text"
                      value={manualPlayerName}
                      onChange={(e) => setManualPlayerName(e.target.value)}
                      placeholder="Nombre del Cliente (ej: Ramón Gómez)..."
                      className={`w-full ${
                        isDark ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-600' : 'bg-white border-slate-200 text-[#182238] placeholder:text-slate-400'
                      } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none transition`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Cédula de Identidad</label>
                      <input
                        type="text"
                        value={manualPlayerCedula}
                        onChange={(e) => setManualPlayerCedula(e.target.value)}
                        placeholder="V-18.452.123"
                        className={`w-full ${
                          isDark ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-600' : 'bg-white border-slate-200 text-[#182238] placeholder:text-slate-400'
                        } border focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none transition`}
                      />
                    </div>
                    <div>
                      <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Teléfono / Pago Móvil</label>
                      <input
                        type="text"
                        value={manualPlayerPhone}
                        onChange={(e) => setManualPlayerPhone(e.target.value)}
                        placeholder="0412-1234567"
                        className={`w-full ${
                          isDark ? 'bg-slate-900 border-slate-800 text-slate-300 placeholder:text-slate-600' : 'bg-white border-slate-200 text-slate-700 placeholder:text-slate-400'
                        } border focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none transition`}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Banco Pago Móvil</label>
                      <select
                        value={manualPlayerBankCode}
                        onChange={(e) => {
                          const code = e.target.value;
                          setManualPlayerBankCode(code);
                          const b = VENEZUELAN_BANKS.find(bk => bk.code === code);
                          if (b) setManualPlayerBankName(b.name);
                        }}
                        className={`w-full ${
                          isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'
                        } border focus:border-emerald-500 rounded-xl px-2 py-1.5 text-xs font-medium focus:outline-none transition`}
                      >
                        {VENEZUELAN_BANKS.map((b) => (
                          <option key={b.code} value={b.code}>
                            {b.name} ({b.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-1`}>Cód. Banco</label>
                      <input
                        type="text"
                        value={manualPlayerBankCode}
                        onChange={(e) => setManualPlayerBankCode(e.target.value)}
                        placeholder="0134"
                        className={`w-full ${
                          isDark ? 'bg-slate-900 border-slate-800 text-emerald-400' : 'bg-white border-slate-200 text-emerald-600'
                        } border focus:border-emerald-500 rounded-xl px-2 py-1.5 text-xs text-center font-mono font-bold focus:outline-none`}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* Mode: Registered Players dropdown & frequent quick chips */
                <div className="space-y-2">
                  <div className="relative">
                    <select
                      value={selectedPlayerId}
                      onChange={(e) => {
                        if (e.target.value === '__NEW__') {
                          setIsNewPlayerModalOpen(true);
                        } else if (e.target.value === '__MANUAL__') {
                          setIsManualPlayerMode(true);
                        } else {
                          setSelectedPlayerId(e.target.value);
                          setIsManualPlayerMode(false);
                        }
                      }}
                      className={`w-full ${
                        isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700 text-white' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      } border focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold appearance-none cursor-pointer focus:outline-none transition pr-8`}
                    >
                      {availablePlayers.map((player) => (
                        <option key={player.id} value={player.id}>
                          👤 {player.name} {player.cedula ? `[${player.cedula}]` : ''} {player.bankCode ? `(${player.bankCode} ${player.bankName || ''})` : ''}
                        </option>
                      ))}
                      <option value="__MANUAL__">✍️ Escribir otro cliente / Pago Móvil manual...</option>
                      <option value="__NEW__">➕ Registrar Nuevo Jugador...</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {/* Frequent Player Quick Chips */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {availablePlayers.slice(0, 4).map((p) => {
                      const isSelected = !isManualPlayerMode && selectedPlayerId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlayerId(p.id);
                            setIsManualPlayerMode(false);
                          }}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition truncate max-w-[130px] ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500 ring-1 ring-emerald-500/30'
                              : isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          {p.name.split(' ')[0]} {p.name.split(' ')[1] ? p.name.split(' ')[1][0] + '.' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Player Status Badge */}
              <div className={`${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} border rounded-xl p-2.5 space-y-1.5`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-black text-[11px] shrink-0 border border-emerald-500/30">
                      {activePlayerName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} text-xs truncate leading-tight`}>{activePlayerName}</div>
                      <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} truncate flex items-center gap-2`}>
                        <span>🪪 {activePlayerCedula}</span>
                        <span>•</span>
                        <span>📱 {activePlayerPhone}</span>
                      </div>
                    </div>
                  </div>
                  {!isManualPlayerMode && (
                    <div className="text-right shrink-0">
                      <div className={`text-[9px] uppercase font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Saldo Disp.</div>
                      <div className="text-xs font-black text-emerald-500">
                        Bs. {activePlayerBalance.toFixed(2)}
                      </div>
                      <div className="text-[9px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded mt-1">
                        Hoy: {(tickets || []).filter((t) => t.userId === activePlayerId && t.status !== 'cancelled' && (t.drawDate === now.toISOString().split('T')[0] || (t.createdAt && t.createdAt.startsWith(now.toISOString().split('T')[0])))).length}/{currentSelectedUser?.dailyBetLimit ?? 15} ap.
                      </div>
                    </div>
                  )}
                </div>

                <div className={`text-[10px] ${isDark ? 'bg-slate-950/80 border-slate-800/80' : 'bg-white border-slate-200'} px-2 py-1 rounded-lg border flex items-center justify-between text-slate-400 font-mono`}>
                  <span className={`${isDark ? 'text-slate-500' : 'text-slate-400'}`}>🏦 Pago Móvil:</span>
                  <span className={`${isDark ? 'text-slate-200' : 'text-slate-700'} font-semibold truncate ml-1`}>{activePlayerBank}</span>
                </div>
              </div>
            </div>

            {/* SECCIÓN: SINCRONIZACIÓN DE ANIMALITOS CON SORTEOS DIARIOS */}
            {betType === 'single' && (
              <div className={`${isDark ? 'bg-slate-950 border-emerald-500/30' : 'bg-[#f8fafc] border-emerald-500/30'} border rounded-2xl p-3.5 space-y-2.5 shadow-inner`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-black text-sm shrink-0 border border-emerald-500/30">
                      🎯
                    </div>
                    <div>
                      <div className={`text-xs font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1.5`}>
                        <span>Sincronización de Jugadas</span>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-500 px-1.5 py-0.2 rounded font-mono font-bold">
                          {selectedLottery.name}
                        </span>
                      </div>
                      <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                        {selectedLottery.scheduleHours.length} sorteos diarios ({selectedLottery.scheduleHours[0]} - {selectedLottery.scheduleHours[selectedLottery.scheduleHours.length - 1]})
                      </div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    activeHourAnimalIds.length === selectedLottery.scheduleHours.length
                      ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-500 border-amber-500/40'
                  }`}>
                    {activeHourAnimalIds.length} / {selectedLottery.scheduleHours.length} {activeHourAnimalIds.length === selectedLottery.scheduleHours.length ? '✓ Completo' : ''}
                  </span>
                </div>

                {/* Visual Progress Bar */}
                <div className="space-y-1">
                  <div className={`w-full ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200 border-slate-300'} h-2.5 rounded-full overflow-hidden p-0.5 border`}>
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        activeHourAnimalIds.length === selectedLottery.scheduleHours.length
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                          : 'bg-gradient-to-r from-amber-500 to-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, (activeHourAnimalIds.length / selectedLottery.scheduleHours.length) * 100)}%` }}
                    />
                  </div>
                  <div className={`flex items-center justify-between text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-medium`}>
                    <span>
                      {activeHourAnimalIds.length === selectedLottery.scheduleHours.length
                        ? '🎉 Todos los sorteos diarios cubiertos'
                        : `Faltan ${selectedLottery.scheduleHours.length - activeHourAnimalIds.length} animalito(s) para sincronizar`}
                    </span>
                    {activeHourAnimalIds.length < selectedLottery.scheduleHours.length && !isPollaClosed && (
                      <button
                        type="button"
                        onClick={handleQuickFillSingle}
                        className="text-amber-500 hover:text-amber-600 font-bold flex items-center gap-1 hover:underline ml-1 shrink-0 cursor-pointer"
                      >
                        <span>🎲 Llenar al azar</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Error banner */}
            {errorMessage && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-start gap-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* TRIPLETA MULTILOTERÍA BET SLIP */}
            {betType === 'tripleta' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs font-bold text-amber-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Tripleta Multilotería</span>
                  </div>
                  <span className="text-[10px] bg-amber-500/20 text-amber-500 font-extrabold px-2 py-0.5 rounded-full border border-amber-500/30">
                    3 Loterías Distintas
                  </span>
                </div>

                {/* List of 3 Selected Lotteries */}
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
                  {tripletaLotteryIds.map((lId, idx) => {
                    const lot = availableLotteries.find((l) => l.id === lId);
                    if (!lot) return null;
                    const isBase = idx === 0;

                    return (
                      <div
                        key={lId}
                        className={`p-3 rounded-2xl border transition ${
                          isBase
                            ? 'bg-amber-500/10 border-amber-400/60 ring-1 ring-amber-400/30'
                            : isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-[#f8fafc] border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-amber-500">#{idx + 1}</span>
                            <span className="text-lg">{lot.logo}</span>
                            <span className={`font-bold text-xs ${isDark ? 'text-white' : 'text-[#182238]'}`}>{lot.name}</span>
                          </div>
                          {isBase && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-lg border bg-amber-500/20 text-amber-500 border-amber-500/30">
                              Lotería Base
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Animalitos Display */}
                <div className={`${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-white border-slate-200'} p-3 rounded-2xl border space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Animalitos Elección Única:
                    </span>
                    {(() => {
                      const firstLot = availableLotteries.find((l) => l.id === tripletaLotteryIds[0]);
                      const reqCount = firstLot ? firstLot.scheduleHours.length : 10;
                      const isComplete = tripletaSelectedAnimals.length === reqCount;
                      return (
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                          isComplete
                            ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-500 border-amber-500/30'
                        }`}>
                          {tripletaSelectedAnimals.length} / {reqCount} {isComplete ? '✓' : ''}
                        </span>
                      );
                    })()}
                  </div>

                  {tripletaSelectedAnimals.length === 0 ? (
                    <div className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'} italic py-1`}>
                      Sin animalitos seleccionados. Haz clic en el catálogo para elegir.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {tripletaSelectedAnimals.map((aId) => {
                        const an = OFFICIAL_ANIMALITOS.find((a) => a.id === aId);
                        if (!an) return null;
                        return (
                          <span
                            key={aId}
                            className={`inline-flex items-center gap-1 text-[10px] ${
                              isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                            } px-1.5 py-0.5 rounded-md border`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded text-[9px] font-black text-white flex items-center justify-center"
                              style={{ backgroundColor: an.color }}
                            >
                              {an.number}
                            </span>
                            <span>{an.emoji}</span>
                            <span className="truncate max-w-[60px]">{an.name}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Calculations Summary for Tripleta */}
                <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-slate-200'} border rounded-2xl p-4 space-y-2 text-xs`}>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Modalidad:</span>
                    <span className="font-bold text-amber-500">Tripleta Multilotería</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Loterías Cubiertas:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {tripletaLotteryIds.length} de 3 {tripletaLotteryIds.length === 3 ? '✓' : ''}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Total Pronósticos:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{tripletaSelectedAnimals.length} animalitos</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Multiplicador Tripleta:</span>
                    <span className="font-bold text-amber-500">{selectedLottery.payoutMultiplierTripleta || 1000}x</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400 border-slate-800' : 'text-slate-600 border-slate-200'} pt-1 border-t`}>
                    <span>Monto de Apuesta Única:</span>
                    <span className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-sm`}>Bs. {ticketBetAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Tripleta Guarantee Notice */}
                <div className={`${isDark ? 'bg-amber-950/30 border-amber-500/20 text-amber-300/90' : 'bg-amber-50 border-amber-200 text-amber-900'} border rounded-xl p-2.5 text-[11px] flex items-start gap-2`}>
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Tripleta oficial: Todo incluido en <strong>una sola apuesta de Bs. {ticketBetAmount.toFixed(2)}</strong>. Debes acertar en las 3 loterías distintas.
                  </span>
                </div>

                {/* Tripleta Submit Button */}
                {(() => {
                  const firstLot = availableLotteries.find((l) => l.id === tripletaLotteryIds[0]);
                  const reqCount = firstLot ? firstLot.scheduleHours.length : 10;
                  const isTripletaComplete =
                    tripletaLotteryIds.length === 3 &&
                    tripletaSelectedAnimals.length === reqCount;

                  return (
                    <button
                      onClick={handlePlaceBet}
                      disabled={isSubmitting || !isTripletaComplete || isPollaClosed}
                      className={`w-full py-3.5 rounded-2xl font-black text-sm tracking-wide transition shadow-xl flex items-center justify-center gap-2 ${
                        isSubmitting || !isTripletaComplete || isPollaClosed
                          ? isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/40' : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                          : 'bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 shadow-amber-500/25 active:scale-98 cursor-pointer'
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <Zap className="w-4 h-4 animate-spin" />
                          <span>Emitiendo Boleto Tripleta...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          <span>
                            APOSTAR TRIPLETA (Bs. {ticketBetAmount.toFixed(2)})
                          </span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </div>
            ) : (
              /* STANDARD SINGLE BET SLIP */
              <>
                {/* Multi-Hour Active Horarios Tabs */}
                {hoursWithBets.length > 1 && (
                  <div className={`${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-[#f8fafc] border-slate-200'} border rounded-2xl p-2.5 space-y-1.5`}>
                    <div className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-600'} flex items-center justify-between`}>
                      <span>Horarios con Jugadas ({hoursWithBets.length}):</span>
                      <span className="text-emerald-500 font-black">Bs. {grandTotalBet.toFixed(2)}</span>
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
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                                : isDark ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span>⏰ {hTime}</span>
                            <span className={`text-[9px] px-1 py-0.2 rounded font-black ${isActive ? 'bg-slate-950 text-emerald-400' : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>
                              {bCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Active Hour Title Header */}
                <div className="flex items-center justify-between pt-1">
                  <div className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'} flex items-center gap-1.5`}>
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Jugadas para: <strong className={isDark ? 'text-white' : 'text-[#182238]'}>{selectedTime}</strong></span>
                  </div>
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

                {/* Selected Animals List for Active Hour */}
                {activeHourAnimalIds.length === 0 ? (
                  <div className={`py-8 text-center ${isDark ? 'text-slate-500 bg-slate-950/40 border-slate-800/60' : 'text-slate-500 bg-slate-50 border-slate-200'} rounded-2xl border p-4 space-y-2`}>
                    <div className="text-3xl">🎲</div>
                    <p className="text-xs font-medium">No hay animalitos seleccionados para el sorteo de las <strong className={isDark ? 'text-slate-300' : 'text-slate-700'}>{selectedTime}</strong>.</p>
                    <p className={`text-[11px] ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>Haz clic en los animalitos del catálogo para agregarlos a esta hora.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 scrollbar-thin">
                    {[...activeHourAnimalIds].sort((idA, idB) => {
                      const a = OFFICIAL_ANIMALITOS.find((an) => an.id === idA);
                      const b = OFFICIAL_ANIMALITOS.find((an) => an.id === idB);
                      const valA = a?.number === '00' ? -1 : parseInt(a?.number || '0', 10);
                      const valB = b?.number === '00' ? -1 : parseInt(b?.number || '0', 10);
                      return valA - valB;
                    }).map((id) => {
                      const animal = OFFICIAL_ANIMALITOS.find((a) => a.id === id)!;

                      return (
                        <div
                          key={id}
                          className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-slate-200'} border rounded-2xl p-3 flex items-center justify-between gap-2.5`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 h-7 rounded-lg text-xs font-bold text-white flex items-center justify-center shrink-0 shadow-sm"
                              style={{ backgroundColor: animal.color }}
                            >
                              {animal.number}
                            </span>
                            <div className="min-w-0">
                              <div className={`text-xs font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1 truncate`}>
                                <span>{animal.emoji}</span>
                                <span className="truncate">{animal.name}</span>
                              </div>
                              <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                                Paga {multiplier}x: <span className="text-emerald-500 font-extrabold">Bs. {(ticketBetAmount * multiplier).toFixed(2)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                              Bs. {ticketBetAmount.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAnimal(id)}
                              className="text-slate-400 hover:text-red-500 transition p-1"
                              title="Eliminar este animalito"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Calculations Summary */}
                <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-slate-200'} border rounded-2xl p-4 space-y-2 text-xs`}>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Lotería:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{selectedLottery.name}</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Horario / Sorteo:</span>
                    <span className="font-bold text-emerald-500">
                      {selectedLottery.scheduleHours[selectedLottery.scheduleHours.length - 1] || '07:00 PM'} (Último Sorteo del Día)
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Número de animalitos:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {activeHourAnimalIds.length} {activeHourAnimalIds.length === 1 ? 'animalito' : 'animalitos'}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>Monto de Apuesta (Valor Único):</span>
                    <span className="font-extrabold text-emerald-500">
                      Bs. {ticketBetAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className={`flex justify-between ${isDark ? 'text-slate-400 border-slate-800' : 'text-slate-600 border-slate-200'} pt-1 border-t`}>
                    <span>Total a Apostar del Boleto:</span>
                    <span className={`font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-sm`}>
                      Bs. {grandTotalBet.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Action Submit Button */}
                {(() => {
                  const requiredCount = selectedLottery.scheduleHours.length;
                  const isPollaSelectionComplete = requiredCount > 0 && activeHourAnimalIds.length === requiredCount;

                  return (
                    <button
                      onClick={handlePlaceBet}
                      disabled={isSubmitting || grandTotalBet === 0 || isPollaClosed || !isPollaSelectionComplete}
                      className={`w-full py-3.5 rounded-2xl font-black text-sm tracking-wide transition shadow-xl flex items-center justify-center gap-2 ${
                        isSubmitting || grandTotalBet === 0 || isPollaClosed || !isPollaSelectionComplete
                          ? isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/40 opacity-70' : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300 opacity-70'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25 active:scale-98 cursor-pointer ring-2 ring-emerald-400/50'
                      }`}
                    >
                      {isPollaClosed ? (
                        <>
                          <Lock className="w-4 h-4 text-rose-400" />
                          <span className="text-rose-300 font-bold">APUESTAS CERRADAS (ABRE HOY A LAS {lastDrawTime})</span>
                        </>
                      ) : isSubmitting ? (
                        <>
                          <Zap className="w-4 h-4 animate-spin" />
                          <span>Emitiendo Boletos...</span>
                        </>
                      ) : !isPollaSelectionComplete ? (
                        <>
                          <Zap className="w-4 h-4 text-amber-500" />
                          <span>
                            SELECCIONE {requiredCount - activeHourAnimalIds.length} ANIMALITO(S) MÁS ({activeHourAnimalIds.length}/{requiredCount})
                          </span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          <span>
                            APOSTAR AHORA ({activeHourAnimalIds.length}/{requiredCount} COMPLETO) • Bs. {grandTotalBet.toFixed(2)}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </>
            )}

          </div>
        </div>

      </div>

      {/* Ticket Digital Receipt Modal */}
      {createdTicket && (
        <div id="ticket-receipt-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div id="printable-ticket-receipt-polla" className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4]'} border rounded-3xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden transition-colors`}>
            
            {/* Header pattern */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl"></div>

            <div className="text-center mb-4">
              <div className={`w-12 h-12 rounded-full ${isDark ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-600 border-emerald-200'} flex items-center justify-center mx-auto mb-2 border`}>
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>¡Apuestas Confirmadas!</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                {createdTicketsList.length > 1
                  ? `${createdTicketsList.length} Boletos Registrados Exitosamente (1 por cada horario)`
                  : 'Boleto Registrado Exitosamente'}
              </p>
            </div>

            {/* Ticket Selector if multiple tickets generated */}
            {createdTicketsList.length > 1 && (
              <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1 scrollbar-thin">
                {createdTicketsList.map((t, idx) => (
                  <button
                    key={t.id}
                    onClick={() => setCreatedTicket(t)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 border transition ${
                      createdTicket.id === t.id
                        ? isDark
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md font-black'
                          : 'bg-[#10b981] text-white border-emerald-500 shadow-md font-bold'
                        : isDark 
                          ? 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                          : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900'
                    }`}
                  >
                    ⏰ {t.drawTime} ({t.items.length})
                  </button>
                ))}
              </div>
            )}

            {/* Ticket Thermal Receipt Layout */}
            <div className={`${isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-[#f8fafc] border-slate-200 text-[#182238]'} border rounded-2xl p-4 space-y-3 text-xs font-mono max-h-[400px] overflow-y-auto scrollbar-thin`}>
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
                <div className={`text-[10px] ${isDark ? 'text-amber-400' : 'text-amber-600'} font-semibold uppercase tracking-widest`}>Agencia Oficial Animalitos</div>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Ticket ID: {createdTicket.id}</div>
                <div className={`text-[10px] ${isDark ? 'text-emerald-400' : 'text-emerald-600'} font-bold`}>{createdTicket.createdAt}</div>
              </div>

              <div className="space-y-1">
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  <span>Modalidad:</span>
                  <span className={`font-bold ${createdTicket.betType === 'tripleta' ? (isDark ? 'text-amber-400' : 'text-amber-600') : (isDark ? 'text-white' : 'text-[#182238]')}`}>
                    {createdTicket.betType === 'tripleta' ? 'Polla Tripleta' : 'Jugada Individual'}
                  </span>
                </div>
                {createdTicket.betType !== 'tripleta' && (
                  <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    <span>Lotería(s):</span>
                    <span className={`${isDark ? 'text-white' : 'text-[#182238]'} font-bold`}>
                      {(createdTicket.lotteryName || '')
                        .replace(/\s*\([^)]*Polla[^)]*\)/gi, '')
                        .replace(/\s*\(Polla\)/gi, '')
                        .trim()}
                    </span>
                  </div>
                )}
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  <span>Fecha Sorteo:</span>
                  <span className={`${isDark ? 'text-white' : 'text-[#182238]'} font-bold`}>📅 {formatDateToDDMMYYYY(createdTicket.drawDate || createdTicket.createdAt?.split(' ')[0] || '')}</span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  <span>Sorteo / Horario:</span>
                  <span className={`${isDark ? 'text-emerald-400' : 'text-emerald-600'} font-bold`}>
                    {createdTicket.betType === 'tripleta' ? '🏆 Jornada Completa' : `⏰ ${createdTicket.drawTime}`}
                  </span>
                </div>
                <div className={`flex justify-between ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  <span>Jugador:</span>
                  <span className={isDark ? 'text-white' : 'text-[#182238]'}>{createdTicket.userName}</span>
                </div>
              </div>

              <div className={`border-t border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} py-2.5 space-y-2`}>
                {createdTicket.betType === 'tripleta' ? (
                  <div className="space-y-2">
                    <div className={`text-[10px] ${isDark ? 'text-amber-300' : 'text-amber-700'} font-sans font-bold flex items-center justify-between border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-1`}>
                      <span>PRONÓSTICOS TRIPLETA (3 LOTERÍAS)</span>
                      <span className={isDark ? 'text-amber-400' : 'text-amber-600'}>Paga {Math.round(createdTicket.potentialWin / (createdTicket.totalAmount || 1))}x</span>
                    </div>

                    {/* Single Block for the 3 Lotteries */}
                    <div className={`${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} p-2.5 rounded-xl border space-y-1`}>
                      <div className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider`}>
                        🎰 3 Loterías Seleccionadas:
                      </div>
                      <div className={`text-xs font-black ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                        {createdTicket.tripletaLotteries && createdTicket.tripletaLotteries.length > 0
                          ? createdTicket.tripletaLotteries.map((td) => td.lotteryName).join(' + ')
                          : createdTicket.lotteryName}
                      </div>
                    </div>

                    {/* Single Block for the Animalitos chosen once */}
                    {(() => {
                      const rawList = createdTicket.tripletaLotteries && createdTicket.tripletaLotteries.length > 0
                        ? createdTicket.tripletaLotteries[0]?.animals || []
                        : createdTicket.items ? createdTicket.items.map((i) => i.animal) : [];
                      const animalsList = sortAnimalsAscending(rawList);
                      return (
                        <div className={`${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} p-2.5 rounded-xl border space-y-1.5`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase tracking-wider`}>
                              🐾 Animalitos Seleccionados:
                            </span>
                            <span className={`text-[10px] font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'} font-mono`}>
                              {animalsList.length} animalitos
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            {animalsList.map((an, anIdx) => (
                              <div
                                key={anIdx}
                                className={`flex items-center gap-1 ${isDark ? 'text-white bg-slate-950 border-slate-800' : 'text-[#182238] bg-slate-100 border-slate-200'} font-sans font-bold text-xs p-1 px-1.5 rounded-lg border truncate`}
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
                    <div key={hIdx} className={`space-y-1 ${isDark ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200 shadow-sm'} p-2 rounded-xl border`}>
                      <div className={`flex items-center justify-between text-[11px] font-sans font-bold ${isDark ? 'text-amber-300' : 'text-amber-700'} border-b ${isDark ? 'border-slate-800' : 'border-slate-200'} pb-1`}>
                        <span>⏰ Sorteo: {hGroup.drawTime}</span>
                        <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>({hGroup.items.length} {hGroup.items.length === 1 ? 'animalito' : 'animalitos'})</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {sortItemsAscending(hGroup.items).map((item, idx) => (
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
                    <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-sans font-bold mb-1`}>ANIMALITOS DE ESTE HORARIO:</div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {sortItemsAscending(createdTicket.items).map((item, idx) => (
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
                <span>TOTAL BOLETO:</span>
                <span className={isDark ? 'text-emerald-400' : 'text-emerald-600'}>Bs. {createdTicket.totalAmount.toFixed(2)}</span>
              </div>


              {/* Security Code */}
              <div className={`pt-2 border-t ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-[#64748b]'} text-[10px] text-center`}>
                <div className={`font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>CÓDIGO DE SEGURIDAD:</div>
                <div className={`${isDark ? 'text-white' : 'text-[#182238]'} font-mono font-bold tracking-widest mt-0.5`}>
                  {createdTicket.securityCode}
                </div>
              </div>

              {/* Thermal Receipt Barcode / QR */}
              <div className="flex justify-center pt-2">
                <div className="p-2 bg-white rounded-lg">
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
                id="print-polla-receipt-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  printPollaTicketLocally(createdTicket);
                }}
                className={`flex-1 ${isDark ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20' : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-md'} py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer`}
                title="Abrir ventana e iniciar panel de impresión para seleccionar la impresora local"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir</span>
              </button>
              <button
                type="button"
                id="send-whatsapp-polla-receipt-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleSendToWhatsAppAgent(createdTicket);
                }}
                className="flex-1 bg-[#25D366] hover:bg-[#20ba5a] text-white font-black py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition shadow-lg shadow-emerald-500/20 cursor-pointer"
                title="Enviar boleto digital por el módulo WhatsAppAgentCenter"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                id="accept-polla-receipt-btn"
                onClick={() => {
                  setCreatedTicket(null);
                  setCreatedTicketsList([]);
                }}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 rounded-xl text-xs transition shadow-lg shadow-amber-500/30 cursor-pointer"
              >
                Aceptar
              </button>
            </div>

          </div>
        </div>
      )}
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
                <UserPlus className="w-5 h-5 text-emerald-500" />
                <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>Registrar Nuevo Jugador</h3>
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
                  Nombre Completo del Jugador *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Roberto Alvarado"
                  value={newPlayerModalName}
                  onChange={(e) => setNewPlayerModalName(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 text-[#182238] placeholder:text-slate-400'} border focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none`}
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
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 text-[#182238] placeholder:text-slate-400'} border focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none`}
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
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 text-[#182238] placeholder:text-slate-400'} border focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none`}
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
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'} border focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none`}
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
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-emerald-400' : 'bg-slate-50 border-slate-200 text-emerald-600'} border focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs text-center font-mono font-bold focus:outline-none`}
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
                  className="px-5 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition shadow-lg shadow-emerald-400/20"
                >
                  Guardar y Seleccionar
                </button>
              </div>
            </form>
          </div>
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

      {/* Modal Ganador Absoluto Exclusivo Polla Millonaria */}
      <AbsoluteWinnerModal
        isOpen={isAbsoluteWinnerModalOpen}
        onClose={() => setIsAbsoluteWinnerModalOpen(false)}
        moduleMode="polla"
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
