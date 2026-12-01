export interface Animalito {
  id: string;
  number: string;
  name: string;
  emoji: string;
  color: string;
  group: string;
}

export interface Lottery {
  id: string;
  name: string;
  code: string;
  logo: string;
  scheduleHours: string[]; // ej: ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM"]
  payoutMultiplierSingle: number; // ej: 30x
  payoutMultiplierTripleta: number; // ej: 1000x
}

export interface Draw {
  id: string;
  lotteryId: string;
  lotteryName: string;
  date: string; // YYYY-MM-DD
  time: string; // ej: "10:00 AM"
  status: 'scheduled' | 'closed' | 'drawn' | 'cancelled';
  winningAnimal?: Animalito;
  drawnAt?: string;
  totalBetsAmount: number;
  totalPayoutAmount: number;
}

export interface BetItem {
  animal: Animalito;
  amount: number;
  multiplier: number;
  drawTime?: string; // Hora de sorteo específica opcional para esta jugada
}

export type BetType = 'single' | 'tripleta' | 'polla_general_tripleta';

export interface TicketHourGroup {
  drawTime: string;
  drawId?: string;
  items: BetItem[];
}

export interface TicketTripletaLottery {
  lotteryId: string;
  lotteryName: string;
  logo?: string;
  animals: Animalito[];
  totalDraws: number;
}

export interface Ticket {
  id: string;
  userId: string;
  userName: string;
  gameType?: 'loteria' | 'polla'; // 'loteria' = Lotería & Apuestas, 'polla' = Polla Millonaria
  isPolla?: boolean;
  lotteryId: string;
  lotteryName: string;
  drawId: string;
  drawTime: string;
  drawDate: string;
  betType: BetType;
  items: BetItem[];
  hoursBreakdown?: TicketHourGroup[]; // Lista organizada por hora de los animalitos jugados
  tripletaLotteries?: TicketTripletaLottery[]; // Para jugadas de Tripleta en 3 loterías distintas
  totalAmount: number;
  potentialWin: number;
  actualPayout?: number;
  createdAt: string;
  status: 'pending' | 'won' | 'lost' | 'paid';
  securityCode: string;
  qrData: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  cedula?: string; // Cédula de Identidad (ej: V-18.452.123)
  bankName?: string; // Banco del Pago Móvil (ej: Banesco, Banco de Venezuela)
  bankCode?: string; // Código del Banco (ej: 0134, 0102)
  balance: number;
  role: 'user' | 'operator' | 'admin';
  totalBets: number;
  totalWins: number;
  dailyBetLimit?: number; // Límite de apuestas permitidas por día (por defecto 15)
  systemPassword?: string; // Clave del sistema para Administrador y Operador
}

export interface WhatsAppNotification {
  id: string;
  drawId: string;
  drawTime: string;
  lotteryName: string;
  winningAnimal: Animalito;
  messageText: string;
  sentAt: string;
  status: 'delivered' | 'sent' | 'simulated';
  groupName: string;
}

export interface WhatsAppVipGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  firstPlacePercentage: number; // Porcentaje del pote para 1er Lugar (ej: 70%)
  secondPlacePercentage: number; // Porcentaje del pote para 2do Lugar (ej: 30%)
  isActive: boolean;
  createdAt: string;
}

export interface IncomingWhatsAppMessage {
  id: string;
  senderPhone: string;
  senderName?: string;
  rawText: string;
  receivedAt: string;
  isPollaBet: boolean;
  status: 'valid' | 'rejected' | 'pending';
  parsedNumbers?: string[];
  parsedAnimalitos?: Animalito[];
  parsedAmount?: number;
  rejectionReason?: string;
  generatedTicketId?: string;
  generatedSecurityCode?: string;
  replyMessageText: string;
  registeredPlayerId?: string;
  registeredPlayerName?: string;
}

export interface FinancialMetric {
  totalVolume: number;
  totalPayouts: number;
  netRevenue: number;
  houseMarginPercent: number;
  totalTickets: number;
  totalDraws: number;
  winningTicketsCount: number;
}

export interface BettingConfig {
  minBetAmount: number;
  quickAmounts: number[];
  maxAnimalitosPerBet?: number;
  pollaOpeningTime?: string;
  pollaClosingTime?: string;
  isPollaClosed?: boolean;
  cutoffMinutesAdvance?: number; // Minutos de antelación para el cierre respecto a la hora del sorteo (ej: 15 min)
  pollaCutoffMinutesAdvance?: number; // Minutos de antelación para el cierre del módulo BettingTerminal (Polla Millonaria)
  loteriaHourlyCutoffEnabled?: boolean; // Cierre por cada hora en Lotería & Apuestas
  bettingTerminalCutoffMode?: 'first_am_to_last_pm' | 'custom'; // Cierre en 1ra hora AM y apertura en última hora PM
  manualBettingClosureOverride?: boolean; // Bloqueo de emergencia manual
  usdTasaCambio?: number;
  usdTasaLastUpdated?: string;
  maxBetPerAnimal?: number;
  maxBetPerTicket?: number;
  animalitoLimits?: { [animalId: string]: number };
}

export interface DailyPotWinner {
  id: string;
  userName: string;
  ticketId: string;
  date: string;
  hitsCount: number;
  totalDraws: number;
  amountWon: number;
  lotteryName: string;
}

export interface BancaConfig {
  houseRetentionPercent: number; // % que se queda la casa por las apuestas (ej: 15%)
  dailyPotPercent: number; // % para el pote acumulativo diario (ej: 5%)
  requiredHitsForPot: number; // Número de aciertos manuales requeridos (ej: 8 sorteos diarios)
  currentDailyPotBalance: number; // Saldo actual acumulado del pote diario en Bs.
  potInitialSeed: number; // Base inicial del pote diario en Bs.
  dailyPotWinners: DailyPotWinner[];
}

export type AppTheme = 'dark' | 'light' | 'system';

export interface HistoryLogEntry {
  id: string;
  timestamp: string;
  category: 'apuesta' | 'sorteo' | 'usuario' | 'ajuste' | 'banca' | 'sistema';
  title: string;
  description: string;
  user?: string;
  amount?: number;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface BackupData {
  version: string;
  exportedAt: string;
  appName: string;
  lotteries: Lottery[];
  draws: Draw[];
  tickets: Ticket[];
  players: User[];
  currentUser: User;
  bancaConfig: BancaConfig;
  bettingConfig: BettingConfig;
  historyLogs: HistoryLogEntry[];
}

