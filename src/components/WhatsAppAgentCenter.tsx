import React, { useState } from 'react';
import { 
  WhatsAppNotification, 
  Draw, 
  Animalito, 
  Ticket, 
  User, 
  Lottery, 
  BettingConfig, 
  IncomingWhatsAppMessage,
  AppTheme,
  WhatsAppVipGroup
} from '../types';
import { OFFICIAL_ANIMALITOS, OFFICIAL_LOTTERIES } from '../data/animalitos';
import { FullCalendarModal } from './FullCalendarModal';
import { formatDateToDDMMYYYY } from '../utils/dateUtils';
import { 
  parseIncomingPollaMessage, 
  createPollaTicketFromWhatsApp,
  buildConfirmationReceiptMessage,
  getAnimalitoNumericValue,
  getLottoActivoMorningDrawTime,
  getLottoActivoLastDrawTime
} from '../utils/whatsappPollaAgent';
import { 
  MessageSquare, 
  Send, 
  Sparkles, 
  CheckCheck, 
  Bot, 
  Smartphone, 
  Terminal, 
  Globe2, 
  Copy, 
  Check, 
  RefreshCw, 
  Zap, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  UserCheck, 
  UserPlus, 
  Phone, 
  Ticket as TicketIcon, 
  ArrowUpRight, 
  TrendingUp, 
  Search, 
  Play, 
  FileText, 
  Clock, 
  SlidersHorizontal,
  Sliders,
  Hash,
  AlertCircle,
  ChevronRight,
  Filter,
  Eye,
  Info,
  Trophy,
  Award,
  BarChart3,
  ListOrdered,
  Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface WhatsAppAgentCenterProps {
  initialSubTab?: 'agent' | 'broadcast' | 'history' | 'resultados';
  theme?: AppTheme;
  notifications: WhatsAppNotification[];
  draws: Draw[];
  onAddNotification: (notif: WhatsAppNotification) => void;
  players?: User[];
  onAddPlayer?: (player: User) => void;
  onUpdatePlayer?: (player: User) => void;
  onAddTicket?: (ticket: Ticket) => void;
  lotteries?: Lottery[];
  bettingConfig?: BettingConfig;
  onAddHistoryLog?: (log: any) => void;
  incomingMessages?: IncomingWhatsAppMessage[];
  onAddIncomingMessage?: (msg: IncomingWhatsAppMessage) => void;
  onNavigateToTab?: (tab: string) => void;
}

export const WhatsAppAgentCenter: React.FC<WhatsAppAgentCenterProps> = ({
  initialSubTab,
  theme = 'dark',
  notifications,
  draws,
  onAddNotification,
  players = [],
  onAddPlayer,
  onUpdatePlayer,
  onAddTicket,
  lotteries = OFFICIAL_LOTTERIES,
  bettingConfig,
  onAddHistoryLog,
  incomingMessages = [],
  onAddIncomingMessage,
  onNavigateToTab,
}) => {
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Navigation Sub-tabs inside WhatsApp Module
  const [activeSubTab, setActiveSubTab] = useState<'agent' | 'broadcast' | 'history' | 'resultados'>(initialSubTab || 'agent');

  React.useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);
  const [selectedWaGroupId, setSelectedWaGroupId] = useState<string>('vip-grp-1');
  const [resultsDate, setResultsDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [resultsLotteryId, setResultsLotteryId] = useState<string>('lotto-activo');

  // AGENT SIMULATOR STATE
  const [testPhone, setTestPhone] = useState('+58 412-555-8899');
  const [testSenderName, setTestSenderName] = useState('Carlos Mendoza');
  const [testMessageText, setTestMessageText] = useState('apuesta polla, 04, 10, 15, 23, 30, monto 50');
  const [isProcessingInspection, setIsProcessingInspection] = useState(false);
  const [lastInspectionResult, setLastInspectionResult] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'rejected'>('all');
  const [isAutoAgentActive, setIsAutoAgentActive] = useState(true);

  // Dynamic Agent Validation Rules Configuration (Synchronized with Lotto Activo's first morning draw and last evening draw)
  const lottoActivoMorningDraw = getLottoActivoMorningDrawTime(lotteries);
  const lottoActivoLastDraw = getLottoActivoLastDrawTime(lotteries);
  const [customOpeningTime, setCustomOpeningTime] = useState<string>(bettingConfig?.pollaOpeningTime || lottoActivoLastDraw || '07:00 PM');
  const [customClosingTime, setCustomClosingTime] = useState<string>(bettingConfig?.pollaClosingTime || lottoActivoMorningDraw || '09:00 AM');
  const [customMaxAnimalitos, setCustomMaxAnimalitos] = useState<number>(bettingConfig?.maxAnimalitosPerBet || 10);
  const [simulateScheduleClosed, setSimulateScheduleClosed] = useState<boolean>(bettingConfig?.isPollaClosed || false);

  // Selected message for detail view
  const [selectedMessageDetail, setSelectedMessageDetail] = useState<IncomingWhatsAppMessage | null>(null);

  // BROADCAST STATE (Existing features)
  const configuredVipGroups: WhatsAppVipGroup[] = (() => {
    try {
      const saved = localStorage.getItem('club_suerte_whatsapp_system_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.vipGroups) && parsed.vipGroups.length > 0) {
          return parsed.vipGroups;
        }
      }
    } catch (e) {}
    return [
      { id: '1', name: '📢 Polla Flor de Margarita - VIP Premium', description: '', memberCount: 240, firstPlacePercentage: 70, secondPlacePercentage: 30, isActive: true, createdAt: '' },
      { id: '2', name: '🌟 Polla Flor de Margarita - Grupo Élite', description: '', memberCount: 115, firstPlacePercentage: 80, secondPlacePercentage: 20, isActive: true, createdAt: '' }
    ];
  })();

  const [selectedLottery, setSelectedLottery] = useState('Lotto Activo');
  const [selectedTime, setSelectedTime] = useState('10:00 AM');
  const [selectedAnimal, setSelectedAnimal] = useState<Animalito>(OFFICIAL_ANIMALITOS[10]); // Tigre
  const [groupName, setGroupName] = useState(configuredVipGroups[0]?.name || '📢 Polla Flor de Margarita - VIP Premium');
  
  const [messageDraft, setMessageDraft] = useState<string>(
    `🎉 *POLLA INV. F.R. EL POCITO* 🎉\n🏆 *RESULTADO OFICIAL LOTTO ACTIVO* 🏆\n⏰ *Sorteo:* 10:00 AM\n\n🎯 *GANADOR:* #10 TIGRE 🐯\n💰 *Multiplicador:* 30x Payout\n\n¡Felicidades a todos los ganadores!`
  );

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [webhookResponse, setWebhookResponse] = useState<any>(null);

  const minBet = bettingConfig?.minBetAmount || 600;

  // Preset test templates
  const presets = [
    {
      label: '🟢 Apuesta Válida (5 Animalitos)',
      text: 'apuesta polla, 04, 10, 15, 23, 30, monto 50',
      phone: '+58 412-555-8899',
      name: 'Carlos Mendoza',
      tag: 'Válida',
      tagColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      forceClosed: false,
    },
    {
      label: '🟢 Tripleta Válida (3 Animalitos)',
      text: 'apuesta polla, 02, 11, 28, monto 100',
      phone: '+58 414-789-1234',
      name: 'María Rodríguez',
      tag: 'Válida',
      tagColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      forceClosed: false,
    },
    {
      label: '🔴 Error: Supera Límite (>10 Animalitos)',
      text: 'apuesta polla 01, 03, 07, 10, 14, 18, 22, 25, 29, 32, 35 monto 50',
      phone: '+58 412-999-1122',
      name: 'Ignacio Valera',
      tag: 'Rechazo: Máx Animalitos',
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: false,
    },
    {
      label: `🔴 Error: Jornada en Curso / Esperando Apertura (${customOpeningTime})`,
      text: 'apuesta polla 04, 10, 15, 23, 30, monto 50',
      phone: '+58 414-333-7788',
      name: 'Luisana Bravo',
      tag: `Rechazo: Esperando Apertura ${customOpeningTime}`,
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: true,
    },
    {
      label: '🔴 Error: Desorden (No Ascendente)',
      text: 'apuesta polla 25, 04, 12, monto 50',
      phone: '+58 414-998-7711',
      name: 'Roberto Gómez',
      tag: 'Rechazo: Desorden',
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: false,
    },
    {
      label: '🔴 Error: Animalito Inválido (#99)',
      text: 'apuesta polla 05, 99, 12, monto 50',
      phone: '+58 426-111-2244',
      name: 'Nelson Peña',
      tag: 'Rechazo: Inválido',
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: false,
    },
    {
      label: '🔴 Error: Números Repetidos',
      text: 'apuesta polla, 04, 04, 15, 22, monto 40',
      phone: '+58 416-222-3344',
      name: 'Andrés Suárez',
      tag: 'Rechazo: Duplicado',
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: false,
    },
    {
      label: '🔴 Error: Monto Inferior al Mínimo',
      text: 'apuesta polla, 01, 04, 10, 18, monto 5',
      phone: '+58 412-888-9900',
      name: 'Gabriel Castillo',
      tag: 'Rechazo: Monto',
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: false,
    },
    {
      label: '🔴 Error: Sin Encabezado Requerido',
      text: 'Hola quiero jugar 05 10 20 por 50 bolivares',
      phone: '+58 424-999-8877',
      name: 'Usuario Nuevo',
      tag: 'Rechazo: Sin Encabezado',
      tagColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      forceClosed: false,
    },
  ];

  // PROCESS INCOMING MESSAGE WITH THE AGENT
  const handleInspectAndProcessMessage = async () => {
    if (!testMessageText.trim() || !testPhone.trim()) return;

    setIsProcessingInspection(true);

    try {
      const nowIso = new Date().toISOString().replace('T', ' ').substring(0, 19);
      
      // 1. Run Parser & Rule Inspector with Opening & Closing Schedule & Max Animalitos
      const parseResult = parseIncomingPollaMessage(
        testMessageText, 
        testPhone, 
        testSenderName, 
        {
          minBet,
          maxAnimalitos: customMaxAnimalitos,
          openingTime: customOpeningTime,
          closingTime: customClosingTime,
          isClosed: simulateScheduleClosed
        }
      );

      let createdTicket: Ticket | null = null;
      let targetPlayer: User | null = null;
      let finalReply = parseResult.replyMessage;

      if (parseResult.isValid && parseResult.animalitos && parseResult.amount) {
        // 2. Find or Register the Player by Phone
        const cleanSenderPhone = testPhone.replace(/[\s\-\(\)]/g, '');
        const existingPlayer = players.find(
          (p) => p.phone && p.phone.replace(/[\s\-\(\)]/g, '') === cleanSenderPhone
        );

        if (existingPlayer) {
          targetPlayer = existingPlayer;
          // Update player bets count
          if (onUpdatePlayer) {
            onUpdatePlayer({
              ...existingPlayer,
              totalBets: (existingPlayer.totalBets || 0) + 1,
            });
          }
        } else {
          // Register a new customer with the phone number
          const newPlayerId = `usr_wa_${Date.now()}`;
          const newPlayerName = testSenderName.trim() || `Jugador WhatsApp (${testPhone})`;
          
          const newPlayer: User = {
            id: newPlayerId,
            name: newPlayerName,
            phone: testPhone,
            role: 'user',
            balance: 1000.00, // Initial balance
            totalBets: 1,
            totalWins: 0,
            bankName: 'Pago Móvil WhatsApp',
            bankCode: '0000',
          };

          targetPlayer = newPlayer;
          if (onAddPlayer) {
            onAddPlayer(newPlayer);
          }
        }

        // 3. Automatically Create the Polla Millonaria Ticket
        const activeLottery = lotteries[0] || OFFICIAL_LOTTERIES[0];
        createdTicket = createPollaTicketFromWhatsApp(
          targetPlayer,
          parseResult.animalitos,
          parseResult.amount,
          `${activeLottery.name} (Polla WhatsApp)`,
          activeLottery.id
        );

        // Add ticket to central state and ticket history
        if (onAddTicket) {
          onAddTicket(createdTicket);
        }

        // Build official confirmation receipt
        finalReply = buildConfirmationReceiptMessage(
          createdTicket,
          targetPlayer.name,
          testPhone
        );

        // Log in system history
        if (onAddHistoryLog) {
          onAddHistoryLog({
            title: 'Apuesta Automática Agente WhatsApp',
            category: 'apuesta',
            user: targetPlayer.name,
            amount: parseResult.amount,
            description: `Boleto Polla #${createdTicket.id} procesado por WhatsApp (${parseResult.animalitos.length} animalitos en orden ascendente: ${parseResult.numbers?.join(', ')})`,
            type: 'success',
          });
        }

        // Trigger celebratory confetti
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
        });
      } else {
        // Rejected message log
        if (onAddHistoryLog && parseResult.isPollaBet) {
          onAddHistoryLog({
            title: 'Apuesta WhatsApp Rechazada',
            category: 'apuesta',
            user: testSenderName || testPhone,
            description: `Mensaje de Polla rechazado: ${parseResult.reason}`,
            type: 'warning',
          });
        }
      }

      // 4. Save to incoming WhatsApp messages history
      const newIncomingRecord: IncomingWhatsAppMessage = {
        id: `in_msg_${Date.now()}`,
        senderPhone: testPhone,
        senderName: targetPlayer ? targetPlayer.name : testSenderName || `Contacto ${testPhone}`,
        rawText: testMessageText,
        receivedAt: nowIso,
        isPollaBet: parseResult.isPollaBet,
        status: parseResult.isValid ? 'valid' : 'rejected',
        parsedNumbers: parseResult.numbers,
        parsedAnimalitos: parseResult.animalitos,
        parsedAmount: parseResult.amount,
        rejectionReason: parseResult.reason,
        generatedTicketId: createdTicket ? createdTicket.id : undefined,
        generatedSecurityCode: createdTicket ? createdTicket.securityCode : undefined,
        replyMessageText: finalReply,
        registeredPlayerId: targetPlayer ? targetPlayer.id : undefined,
        registeredPlayerName: targetPlayer ? targetPlayer.name : undefined,
      };

      if (onAddIncomingMessage) {
        onAddIncomingMessage(newIncomingRecord);
      }

      setLastInspectionResult({
        ...parseResult,
        replyMessage: finalReply,
        createdTicket,
        targetPlayer,
        recordId: newIncomingRecord.id,
      });

    } catch (err: any) {
      console.error('Error processing WhatsApp incoming message:', err);
    } finally {
      setIsProcessingInspection(false);
    }
  };

  // Quick preset loader
  const handleApplyPreset = (preset: typeof presets[0]) => {
    setTestMessageText(preset.text);
    setTestPhone(preset.phone);
    setTestSenderName(preset.name);
    if (preset.forceClosed !== undefined) {
      setSimulateScheduleClosed(preset.forceClosed);
    }
  };

  // BROADCAST: Gemini AI Post Generator
  const handleGenerateAI = async () => {
    setIsGeneratingAI(true);
    try {
      const res = await fetch('/api/gemini/generate-whatsapp-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lotteryName: selectedLottery,
          time: selectedTime,
          winningAnimalNumber: selectedAnimal.number,
          winningAnimalName: selectedAnimal.name,
          winningAnimalEmoji: selectedAnimal.emoji,
          multiplier: 30,
        }),
      });

      const data = await res.json();
      if (data.success && data.message) {
        setMessageDraft(data.message);
      }
    } catch (err) {
      console.error('Error in AI generation:', err);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // BROADCAST: Dispatch to group
  const handleDispatchWhatsApp = async () => {
    setIsSending(true);
    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName,
          messageText: messageDraft,
          drawId: `draw_${selectedLottery}_${selectedTime}`,
          winningAnimal: selectedAnimal,
        }),
      });

      const data = await res.json();
      setWebhookResponse(data);

      const newNotif: WhatsAppNotification = {
        id: `wa_${Date.now()}`,
        drawId: `draw_${selectedLottery}_${selectedTime}`,
        drawTime: selectedTime,
        lotteryName: selectedLottery,
        winningAnimal: selectedAnimal,
        messageText: messageDraft,
        sentAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
        status: 'delivered',
        groupName,
      };

      onAddNotification(newNotif);
    } catch (err) {
      console.error('Error sending WhatsApp message:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyText = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filter incoming messages
  const filteredMessages = incomingMessages.filter((msg) => {
    const matchesSearch = 
      msg.senderPhone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (msg.senderName && msg.senderName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      msg.rawText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (msg.generatedTicketId && msg.generatedTicketId.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = 
      statusFilter === 'all' ? true :
      statusFilter === 'valid' ? msg.status === 'valid' :
      msg.status === 'rejected';

    return matchesSearch && matchesStatus;
  });

  // Calculate quick metrics
  const totalInspected = incomingMessages.length;
  const totalValid = incomingMessages.filter((m) => m.status === 'valid').length;
  const totalRejected = incomingMessages.filter((m) => m.status === 'rejected').length;
  const totalVolume = incomingMessages
    .filter((m) => m.status === 'valid' && m.parsedAmount)
    .reduce((acc, m) => acc + (m.parsedAmount || 0), 0);

  return (
    <div id="whatsapp-agent-module-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top Banner */}
      <div className={`${
        isDark 
          ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`${
              isDark 
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            } text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border`}>
              <Bot className="w-3.5 h-3.5" /> Agente Inteligente WhatsApp & Polla
            </span>
          </div>
          <h2 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
            Centro de Agente WhatsApp & Polla Millonaria
          </h2>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
            Inspecciona mensajes entrantes en tiempo real, valida el orden ascendente estricto de pronósticos y emite automáticamente los boletos oficiales de Polla Millonaria con respuesta instantánea.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className={`flex items-center gap-2 ${
            isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'
          } border rounded-2xl p-3 text-xs shadow-inner`}>
            <Globe2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <div>
              <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1.5`}>
                Meta WhatsApp API
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">● Webhook Parser Activo</div>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Counters Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 shadow-md' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-2xl p-3.5 flex items-center justify-between transition-colors`}>
          <div>
            <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Total Mensajes</div>
            <div className={`text-xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>{totalInspected}</div>
          </div>
          <div className={`p-2 rounded-xl ${isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-white border border-[#e8ecf4] text-[#182238] shadow-sm'}`}>
            <MessageSquare className="w-4 h-4" />
          </div>
        </div>

        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 shadow-md' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-2xl p-3.5 flex items-center justify-between transition-colors`}>
          <div>
            <div className={`text-[11px] font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Apuestas Emitidas</div>
            <div className={`text-xl font-black ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{totalValid}</div>
          </div>
          <div className={`p-2 rounded-xl ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-sm'}`}>
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 shadow-md' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-2xl p-3.5 flex items-center justify-between transition-colors`}>
          <div>
            <div className={`text-[11px] font-bold ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>Rechazadas x Reglas</div>
            <div className={`text-xl font-black ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>{totalRejected}</div>
          </div>
          <div className={`p-2 rounded-xl ${
            isDark 
              ? 'bg-rose-500/10 text-rose-400' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] text-rose-600 border border-[#e8ecf4] shadow-sm'
          }`}>
            <XCircle className="w-4 h-4" />
          </div>
        </div>

        <div className={`${
          isDark 
            ? 'bg-slate-900 border-slate-800 shadow-md' 
            : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
        } border rounded-2xl p-3.5 flex items-center justify-between transition-colors`}>
          <div>
            <div className={`text-[11px] font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>Volumen WhatsApp</div>
            <div className={`text-xl font-black ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>{totalVolume.toFixed(2)}</div>
          </div>
          <div className={`p-2 rounded-xl ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600 border border-amber-200 shadow-sm'}`}>
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: AGENTE RECEPTOR Y VALIDADOR DE POLLA MILLONARIA                */}
      {/* ========================================================================= */}
      {activeSubTab === 'agent' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Interactive Inspector & Simulator (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Rules Guide Card */}
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-5 shadow-xl space-y-3 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`flex items-center gap-2 font-black text-sm ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Reglas de Inspección Automática del Agente
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                    simulateScheduleClosed
                      ? isDark 
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                      : isDark 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {simulateScheduleClosed ? '🔴 Apuestas Cerradas' : '🟢 Apuestas Abiertas'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px]">
                <div className={`${isDark ? 'bg-slate-950 border-slate-800/80 text-slate-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} p-2.5 rounded-xl border`}>
                  <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} mb-0.5`}>1. Encabezado</div>
                  <div className={`${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Inicia con <span className="text-emerald-600 dark:text-emerald-400 font-bold">"apuesta polla"</span>.</div>
                </div>
                <div className={`${isDark ? 'bg-slate-950 border-slate-800/80 text-slate-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} p-2.5 rounded-xl border`}>
                  <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} mb-0.5 flex items-center gap-1`}>
                    <Clock className="w-3 h-3 text-emerald-500" /> 2. Apertura & Cierre Lotto Activo
                  </div>
                  <div className={`${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Apertura: <span className="text-emerald-600 dark:text-emerald-400 font-bold">{customOpeningTime}</span> (último juego)<br />
                    Cierre: <span className="text-amber-600 dark:text-amber-400 font-bold">{customClosingTime}</span> (1er juego)
                  </div>
                </div>
                <div className={`${isDark ? 'bg-slate-950 border-slate-800/80 text-slate-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} p-2.5 rounded-xl border`}>
                  <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} mb-0.5`}>3. Límite & Orden</div>
                  <div className={`${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Máx <span className="text-sky-600 dark:text-sky-400 font-bold">{customMaxAnimalitos} animalitos</span> en orden <span className="text-emerald-600 dark:text-emerald-400 font-bold">ascendente</span>.</div>
                </div>
                <div className={`${isDark ? 'bg-slate-950 border-slate-800/80 text-slate-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} p-2.5 rounded-xl border`}>
                  <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} mb-0.5`}>4. Monto & Móvil</div>
                  <div className={`${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Mínimo <span className="text-emerald-600 dark:text-emerald-400 font-bold">Bs. {minBet}.00</span>. Registra emisor.</div>
                </div>
              </div>
            </div>

            {/* Test Simulator Controls */}
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
              <div className="flex items-center justify-between">
                <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base flex items-center gap-2`}>
                  <Smartphone className="w-4 h-4 text-emerald-500" />
                  Simulador de Mensajes Entrantes de WhatsApp
                </h3>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Auto-procesar:</span>
                  <button
                    onClick={() => setIsAutoAgentActive(!isAutoAgentActive)}
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition ${
                      isAutoAgentActive
                        ? isDark 
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' 
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isDark 
                          ? 'bg-slate-800 text-slate-400 border-slate-700' 
                          : 'bg-[#f5f7fb] text-[#64748b] border-[#e8ecf4]'
                    }`}
                  >
                    {isAutoAgentActive ? '● Activo' : '○ Pausado'}
                  </button>
                </div>
              </div>

              {/* Dynamic Validation Rules Config Bar */}
              <div className={`${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3.5 rounded-2xl border space-y-2.5`}>
                <div className={`flex items-center justify-between text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-emerald-500" />
                    Horarios de la Polla Sincronizados con Lotto Activo:
                  </span>
                  <span className={`text-[10px] ${
                    isDark ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  } font-bold px-2 py-0.5 rounded-md border`}>
                    Apertura ({lottoActivoLastDraw}) • Cierre ({lottoActivoMorningDraw})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  {/* Opening Time Selector */}
                  <div>
                    <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1 flex items-center gap-1`}>
                      <Clock className="w-3 h-3 text-emerald-500" />
                      Apertura (Último Juego)
                    </label>
                    <select
                      value={customOpeningTime}
                      onChange={(e) => setCustomOpeningTime(e.target.value)}
                      className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'} border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500 font-mono`}
                    >
                      <option value={lottoActivoLastDraw}>{lottoActivoLastDraw} (Último sorteo Lotto Activo - Oficial)</option>
                      <option value="07:00 PM">07:00 PM (Lotto Activo / Granjita / Rey)</option>
                      <option value="06:00 PM">06:00 PM (Selva Plus)</option>
                      <option value="08:00 PM">08:00 PM</option>
                      <option value="12:00 AM">12:00 AM (Medianoche)</option>
                    </select>
                  </div>

                  {/* Closing Time Selector */}
                  <div>
                    <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1 flex items-center gap-1`}>
                      <Clock className="w-3 h-3 text-amber-500" />
                      Cierre (1er Juego Mañana)
                    </label>
                    <select
                      value={customClosingTime}
                      onChange={(e) => setCustomClosingTime(e.target.value)}
                      className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'} border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500 font-mono`}
                    >
                      <option value={lottoActivoMorningDraw}>{lottoActivoMorningDraw} (1er sorteo Lotto Activo - Oficial)</option>
                      <option value="09:00 AM">09:00 AM (Lotto Activo / La Granjita)</option>
                      <option value="08:45 AM">08:45 AM (15 min antes del 1er juego)</option>
                      <option value="08:30 AM">08:30 AM (30 min antes del 1er juego)</option>
                      <option value="10:00 AM">10:00 AM (Selva Plus)</option>
                      <option value="11:00 AM">11:00 AM (Lotto Rey)</option>
                    </select>
                  </div>

                  {/* Max Animalitos Selector */}
                  <div>
                    <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1 flex items-center gap-1`}>
                      <Hash className="w-3 h-3 text-sky-500" />
                      Máx Animalitos Permitidos
                    </label>
                    <select
                      value={customMaxAnimalitos}
                      onChange={(e) => setCustomMaxAnimalitos(parseInt(e.target.value, 10))}
                      className={`w-full ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'} border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500 font-mono`}
                    >
                      <option value={5}>Máx. 5 animalitos</option>
                      <option value={8}>Máx. 8 animalitos</option>
                      <option value={10}>Máx. 10 animalitos (Defecto)</option>
                      <option value={12}>Máx. 12 animalitos</option>
                      <option value={15}>Máx. 15 animalitos</option>
                    </select>
                  </div>

                  {/* Schedule Closed Simulator Toggle */}
                  <div>
                    <label className={`block text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1 flex items-center gap-1`}>
                      <AlertCircle className="w-3 h-3 text-rose-500" />
                      Estado de Cierre
                    </label>
                    <button
                      type="button"
                      onClick={() => setSimulateScheduleClosed(!simulateScheduleClosed)}
                      className={`w-full py-1.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        simulateScheduleClosed
                          ? isDark 
                            ? 'bg-rose-500/20 text-rose-400 border-rose-500/40 hover:bg-rose-500/30' 
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          : isDark 
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30' 
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {simulateScheduleClosed ? '🔴 Cierre Forzado (Cerrado)' : '🟢 Según Horario Oficial'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Sender Info Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1 flex items-center gap-1`}>
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    Teléfono Remitente (Identificador)
                  </label>
                  <input
                    type="text"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+58 412-555-8899"
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:border-emerald-500`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1 flex items-center gap-1`}>
                    <UserCheck className="w-3.5 h-3.5 text-purple-500" />
                    Nombre del Contacto (Opcional)
                  </label>
                  <input
                    type="text"
                    value={testSenderName}
                    onChange={(e) => setTestSenderName(e.target.value)}
                    placeholder="Carlos Mendoza"
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl p-2.5 text-xs focus:outline-none focus:border-emerald-500`}
                  />
                </div>
              </div>

              {/* Preset Buttons */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1.5 flex items-center gap-1`}>
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Plantillas de Prueba Rápidas:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {presets.map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyPreset(p)}
                      className={`${isDark ? 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300' : 'bg-[#f5f7fb] hover:bg-white hover:shadow-sm border-[#e8ecf4] text-[#182238]'} border rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition flex items-center gap-1.5 text-left`}
                    >
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                        p.tag.includes('Válida')
                          ? isDark 
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isDark 
                            ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' 
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {p.tag}
                      </span>
                      <span className="truncate max-w-[200px]">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Incoming Message Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Texto del Mensaje de WhatsApp
                  </label>
                  <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} font-mono`}>
                    Formato: apuesta polla, [números], [monto]
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={testMessageText}
                  onChange={(e) => setTestMessageText(e.target.value)}
                  placeholder="apuesta polla, 04, 10, 15, 23, 30, monto 50"
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-2xl p-3 text-xs font-mono focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={handleInspectAndProcessMessage}
                  disabled={isProcessingInspection || !testMessageText.trim()}
                  className={`flex-1 py-3.5 rounded-2xl font-black text-xs tracking-wider uppercase transition shadow-xl flex items-center justify-center gap-2 ${
                    isProcessingInspection
                      ? isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : isDark ? 'bg-emerald-600 hover:bg-emerald-500 text-slate-950 shadow-emerald-600/30' : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-md shadow-emerald-500/25'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  {isProcessingInspection
                    ? 'Inspeccionando Mensaje...'
                    : 'INSPECCIONAR & PROCESAR APUESTA AHORA'}
                </button>

                <button
                  onClick={() => {
                    setTestMessageText('');
                    setLastInspectionResult(null);
                  }}
                  className={`px-4 py-3.5 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-[#f5f7fb] hover:bg-[#e8ecf4] text-[#475569] border border-[#e8ecf4]'} rounded-2xl text-xs font-bold transition`}
                  title="Limpiar"
                >
                  Limpiar
                </button>
              </div>

            </div>

            {/* Inspection Analysis Breakdown */}
            {lastInspectionResult && (
              <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-5 shadow-xl space-y-4 animate-fadeIn transition-colors`}>
                <div className={`flex items-center justify-between border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} pb-3`}>
                  <div className={`flex items-center gap-2 font-black text-sm ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    <Terminal className="w-4 h-4 text-emerald-500" />
                    Resultado de la Inspección en Vivo
                  </div>
                  {lastInspectionResult.isValid ? (
                    <span className={`${isDark ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : 'bg-emerald-50 text-emerald-700 border-emerald-200'} text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1 border`}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> APUESTA VÁLIDA & EMITIDA
                    </span>
                  ) : (
                    <span className={`${isDark ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : 'bg-rose-50 text-rose-700 border-rose-200'} text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1 border`}>
                      <XCircle className="w-3.5 h-3.5" /> APUESTA RECHAZADA
                    </span>
                  )}
                </div>

                {/* Breakdown details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-1.5`}>
                    <div className={`text-[10px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold`}>
                      Encabezado
                    </div>
                    <div className={`flex items-center gap-1.5 font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {lastInspectionResult.isPollaBet ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">"apuesta polla"</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-500" />
                          <span className="text-rose-600 dark:text-rose-400">No detectado</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-1.5`}>
                    <div className={`text-[10px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold`}>
                      Horario de Cierre
                    </div>
                    <div className={`flex items-center gap-1.5 font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {simulateScheduleClosed || (lastInspectionResult.reason && lastInspectionResult.reason.toLowerCase().includes('cerradas')) ? (
                        <>
                          <XCircle className="w-4 h-4 text-rose-500" />
                          <span className="text-rose-600 dark:text-rose-400">Cerrado ({customClosingTime})</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">Dentro de hora ({customClosingTime})</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-1.5`}>
                    <div className={`text-[10px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold`}>
                      Jugador / Móvil
                    </div>
                    <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1 truncate`}>
                      <UserCheck className="w-4 h-4 text-purple-500 shrink-0" />
                      <span className="truncate">
                        {lastInspectionResult.targetPlayer?.name || testSenderName || testPhone}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Parsed Animalitos Sequence */}
                {lastInspectionResult.animalitos && lastInspectionResult.animalitos.length > 0 && (
                  <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-2`}>
                    <div className={`text-[10px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'} font-bold flex items-center justify-between`}>
                      <span>Pronósticos Extraídos ({lastInspectionResult.animalitos.length} Animalitos):</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                        ✓ Orden Ascendente Verificado
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {lastInspectionResult.animalitos.map((a: Animalito, i: number) => (
                        <div
                          key={i}
                          className={`${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-sm'} px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold`}
                        >
                          <span className="text-emerald-600 dark:text-emerald-400 font-mono">#{a.number}</span>
                          <span>{a.name}</span>
                          <span className="text-sm">{a.emoji}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Error/Rejection reason if not valid */}
                {!lastInspectionResult.isValid && lastInspectionResult.reason && (
                  <div className={`${isDark ? 'bg-rose-950/40 border-rose-900/60 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'} border p-3.5 rounded-2xl text-xs space-y-1`}>
                    <div className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                      Motivo del Rechazo:
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {lastInspectionResult.reason}
                    </p>
                  </div>
                )}

                {/* Ticket Created Card */}
                {lastInspectionResult.createdTicket && (
                  <div className={`${isDark ? 'bg-gradient-to-r from-emerald-950/60 to-slate-950 border-emerald-600/40 text-white' : 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-300 text-[#182238] shadow-sm'} border p-4 rounded-2xl space-y-2`}>
                    <div className="flex items-center justify-between">
                      <div className={`font-extrabold ${isDark ? 'text-white' : 'text-[#065f46]'} text-xs flex items-center gap-1.5`}>
                        <TicketIcon className="w-4 h-4 text-emerald-500" />
                        Boleto Oficial de Polla Emitido: #{lastInspectionResult.createdTicket.id}
                      </div>
                      <span className={`text-xs font-black ${isDark ? 'text-amber-400' : 'text-amber-600'} font-mono`}>
                        Bs. {lastInspectionResult.createdTicket.totalAmount.toFixed(2)}
                      </span>
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-slate-300' : 'text-[#047857]'} flex items-center justify-between`}>
                      <span>Código: {lastInspectionResult.createdTicket.securityCode}</span>
                      <span>Premio Potencial: Bs. {lastInspectionResult.createdTicket.potentialWin.toFixed(2)}</span>
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>

          {/* Right Column: Live WhatsApp Mobile Phone UI Mockup (5 cols) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className={`w-full max-w-sm ${
              isDark 
                ? 'bg-slate-950 border-slate-800 shadow-2xl' 
                : 'bg-[#f1f5f9] border-[#cbd5e1] shadow-[0_8px_30px_rgba(112,144,176,0.18)]'
            } border-4 rounded-[40px] p-3.5 relative flex flex-col justify-between min-h-[620px]`}>
              
              {/* Phone Speaker Notch */}
              <div className={`w-24 h-3.5 ${isDark ? 'bg-slate-800' : 'bg-[#cbd5e1]'} rounded-full mx-auto mb-3`}></div>

              {/* WhatsApp Contact Header */}
              <div className="bg-[#075e54] text-white p-3 rounded-t-2xl flex items-center gap-3 shadow-md">
                <div className="w-9 h-9 rounded-full bg-emerald-700 flex items-center justify-center text-sm font-bold border border-emerald-500/30">
                  🤖
                </div>
                <div className="flex-1 truncate">
                  <div className="text-xs font-bold truncate">Polla Inv. F.R. El Pocito</div>
                  <div className="text-[9px] text-emerald-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Agente Bot Automatizado (en línea)
                  </div>
                </div>
              </div>

              {/* Chat Conversation Body */}
              <div className="flex-1 bg-[#0b141a] p-3 space-y-3 overflow-y-auto max-h-[460px] rounded-b-2xl">
                
                <div className="text-[9px] text-center text-slate-400 my-1 bg-[#182229] py-0.5 rounded-md w-28 mx-auto font-mono">
                  HOY {new Date().toLocaleDateString('es-VE')}
                </div>

                {/* 1. Client Incoming Message (Gray Bubble) */}
                <div className="bg-[#202c33] text-white rounded-2xl rounded-tl-none p-3 text-xs shadow-md space-y-1 mr-6">
                  <div className="text-[10px] font-bold text-amber-300 mb-0.5 flex items-center justify-between">
                    <span>{testSenderName || 'Cliente WhatsApp'}</span>
                    <span className="text-[9px] text-slate-400 font-mono">{testPhone}</span>
                  </div>

                  <div className="whitespace-pre-wrap leading-relaxed text-[11px] font-sans text-slate-200">
                    {testMessageText || 'Escribe un mensaje en el simulador...'}
                  </div>

                  <div className="flex items-center justify-end text-[9px] text-slate-400 pt-0.5">
                    <span>{new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                {/* 2. Automated Agent Bot Response (Green Bubble) */}
                {lastInspectionResult ? (
                  <div className={`rounded-2xl rounded-tr-none p-3 text-xs shadow-md space-y-1 ml-6 ${
                    lastInspectionResult.isValid ? 'bg-[#005c4b] text-white' : 'bg-[#3b2025] text-rose-100 border border-rose-800/40'
                  }`}>
                    <div className="text-[10px] font-bold text-emerald-200 mb-0.5 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Bot className="w-3 h-3 text-emerald-300" /> Agente Polla Millonaria
                      </span>
                    </div>

                    <div className="whitespace-pre-wrap leading-relaxed text-[11px] font-sans">
                      {lastInspectionResult.replyMessage}
                    </div>

                    <div className="flex items-center justify-end gap-1 text-[9px] text-emerald-200/80 pt-1">
                      <span>{new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</span>
                      <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#005c4b] text-white rounded-2xl rounded-tr-none p-3 text-xs shadow-md space-y-1 ml-6">
                    <div className="text-[10px] font-bold text-emerald-200 mb-0.5 flex items-center justify-between">
                      <span>Agente Bot Lotería 🤖</span>
                    </div>
                    <div className="text-[11px] text-emerald-100 italic">
                      Listo para inspeccionar mensajes con formato: "apuesta polla, [números en orden ascendente], [monto]".
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[9px] text-emerald-200/80 pt-1">
                      <span>{new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</span>
                      <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                    </div>
                  </div>
                )}

              </div>

              {/* Phone Home Bar */}
              <div className={`w-32 h-1 ${isDark ? 'bg-slate-700' : 'bg-[#cbd5e1]'} rounded-full mx-auto mt-3`}></div>

            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: ANUNCIOS OFICIALES DE RESULTADOS (GEMINI IA)                   */}
      {/* ========================================================================= */}
      {activeSubTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Control Panel (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 space-y-4 shadow-xl transition-colors`}>
              <div className="flex items-center justify-between">
                <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base flex items-center gap-2`}>
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  Redactor Inteligente de Anuncios (Gemini IA)
                </h3>
                <button
                  onClick={handleGenerateAI}
                  disabled={isGeneratingAI}
                  className={`${
                    isDark 
                      ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/40' 
                      : 'bg-[#effbf5] hover:bg-[#d1fae5] text-[#10b981] border-[#a7f3d0]'
                  } border px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm`}
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  {isGeneratingAI ? 'Redactando con Gemini...' : 'Redactar con IA'}
                </button>
              </div>

              {/* Target Selectors */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1`}>Lotería</label>
                  <select
                    value={selectedLottery}
                    onChange={(e) => setSelectedLottery(e.target.value)}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                  >
                    {lotteries.map((l) => (
                      <option key={l.id} value={l.name}>{l.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1`}>Horario</label>
                  <select
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                  >
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="04:00 PM">04:00 PM</option>
                    <option value="07:00 PM">07:00 PM</option>
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1`}>Ganador</label>
                  <select
                    value={selectedAnimal.id}
                    onChange={(e) => {
                      const found = OFFICIAL_ANIMALITOS.find((a) => a.id === e.target.value);
                      if (found) setSelectedAnimal(found);
                    }}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                  >
                    {OFFICIAL_ANIMALITOS.map((a) => (
                      <option key={a.id} value={a.id}>
                        #{a.number} {a.name} {a.emoji}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-1`}>Grupo Destino WhatsApp VIP</label>
                <select
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                >
                  {configuredVipGroups.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name} ({g.memberCount || 0} miembros — 🥇 {g.firstPlacePercentage}% | 🥈 {g.secondPlacePercentage}%)
                    </option>
                  ))}
                </select>
              </div>

              {/* Message Draft Textarea */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>Mensaje a Enviar</label>
                  <button
                    onClick={() => handleCopyText(messageDraft)}
                    className={`text-[11px] ${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'} flex items-center gap-1`}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copiado' : 'Copiar Texto'}
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={messageDraft}
                  onChange={(e) => setMessageDraft(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-2xl p-3 text-xs font-mono focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Dispatch Button */}
              <button
                onClick={handleDispatchWhatsApp}
                disabled={isSending}
                className={`w-full py-3.5 rounded-2xl font-black text-xs tracking-wider uppercase transition shadow-xl flex items-center justify-center gap-2 ${
                  isSending
                    ? isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : isDark ? 'bg-emerald-600 hover:bg-emerald-500 text-slate-950 shadow-emerald-600/30' : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-md shadow-emerald-500/25'
                }`}
              >
                <Send className="w-4 h-4" />
                {isSending ? 'Enviando a Grupo de WhatsApp...' : 'ENVIAR MENSAJE AL GRUPO AHORA'}
              </button>

            </div>

            {/* Webhook API Inspector Response Box */}
            {webhookResponse && (
              <div className={`${isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-2xl p-4 text-xs font-mono space-y-2 shadow-inner`}>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold">
                  <Terminal className="w-4 h-4" /> Meta Cloud API (HTTP 200 OK):
                </div>
                <pre className={`text-[10px] ${isDark ? 'text-slate-300 bg-slate-900 border-slate-800' : 'text-[#182238] bg-white border-[#e8ecf4]'} overflow-x-auto max-h-36 p-3 rounded-xl border`}>
                  {JSON.stringify(webhookResponse, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Live Phone UI Mockup (5 cols) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className={`w-full max-w-sm ${
              isDark 
                ? 'bg-slate-950 border-slate-800 shadow-2xl' 
                : 'bg-[#f1f5f9] border-[#cbd5e1] shadow-[0_8px_30px_rgba(112,144,176,0.18)]'
            } border-4 rounded-[40px] p-3.5 relative flex flex-col justify-between min-h-[580px]`}>
              
              {/* Notch */}
              <div className={`w-24 h-3.5 ${isDark ? 'bg-slate-800' : 'bg-[#cbd5e1]'} rounded-full mx-auto mb-3`}></div>

              {/* Header */}
              <div className="bg-[#075e54] text-white p-3 rounded-t-2xl flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold">
                  🏆
                </div>
                <div className="flex-1 truncate">
                  <div className="text-xs font-bold truncate">{groupName}</div>
                  <div className="text-[9px] text-emerald-200">bot, +58 412..., tú</div>
                </div>
              </div>

              {/* Chat Body */}
              <div className="flex-1 bg-[#0b141a] p-3 space-y-3 overflow-y-auto max-h-[420px] rounded-b-2xl">
                <div className="text-[9px] text-center text-slate-400 my-1 bg-[#182229] py-0.5 rounded-md w-24 mx-auto">
                  HOY
                </div>

                <div className="bg-[#005c4b] text-white rounded-2xl p-3 text-xs shadow-md space-y-1 relative ml-4">
                  <div className="text-[10px] font-bold text-emerald-200 mb-1 flex items-center justify-between">
                    <span>~ Agente Bot Lotería 🤖</span>
                  </div>

                  <div className="whitespace-pre-wrap leading-relaxed text-[11px]">
                    {messageDraft}
                  </div>

                  <div className="flex items-center justify-end gap-1 text-[9px] text-emerald-200 pt-1">
                    <span>{new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</span>
                    <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                  </div>
                </div>
              </div>

              {/* Phone Bar */}
              <div className={`w-32 h-1 ${isDark ? 'bg-slate-700' : 'bg-[#cbd5e1]'} rounded-full mx-auto mt-3`}></div>

            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: REGISTRO Y AUDITORÍA DE MENSAJES DE WHATSAPP                   */}
      {/* ========================================================================= */}
      {activeSubTab === 'history' && (
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
              <FileText className="w-5 h-5 text-emerald-500" />
              Auditoría de Mensajes Entrantes & Pronósticos
            </h3>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-400' : 'text-[#94a3b8]'}`} />
                <input
                  type="text"
                  placeholder="Buscar por teléfono, nombre o ticket..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-emerald-500 w-56`}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e: any) => setStatusFilter(e.target.value)}
                className={`${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] focus:bg-white'} border rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-emerald-500 font-bold`}
              >
                <option value="all">Todos los Estados</option>
                <option value="valid">✅ Válidas (Emitidas)</option>
                <option value="rejected">❌ Rechazadas</option>
              </select>
            </div>
          </div>

          {/* Messages Table */}
          <div className="overflow-x-auto">
            <table className={`w-full text-left text-xs ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>
              <thead className={`${isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-[#f5f7fb] text-[#64748b] border-[#e8ecf4]'} uppercase font-bold text-[10px] border-b`}>
                <tr>
                  <th className="p-3">Fecha & Hora</th>
                  <th className="p-3">Teléfono / Jugador</th>
                  <th className="p-3">Mensaje Recibido</th>
                  <th className="p-3">Pronósticos / Monto</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-[#e8ecf4]'}`}>
                {filteredMessages.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={`p-8 text-center ${isDark ? 'text-slate-400' : 'text-[#94a3b8]'} italic`}>
                      No hay registros de mensajes de WhatsApp que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : (
                  filteredMessages.map((msg) => (
                    <tr key={msg.id} className={`${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-[#f8fafc]'} transition`}>
                      <td className={`p-3 font-mono text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} whitespace-nowrap`}>
                        {msg.receivedAt}
                      </td>
                      <td className="p-3">
                        <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-1`}>
                          <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                          {msg.senderPhone}
                        </div>
                        <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                          {msg.senderName || 'Contacto WhatsApp'}
                        </div>
                      </td>
                      <td className="p-3 max-w-xs">
                        <div className={`font-mono text-[11px] ${isDark ? 'text-slate-200 bg-slate-950 border-slate-800' : 'text-[#182238] bg-[#f5f7fb] border-[#e8ecf4]'} truncate px-2 py-1 rounded-lg border`}>
                          {msg.rawText}
                        </div>
                      </td>
                      <td className="p-3">
                        {msg.parsedNumbers && msg.parsedNumbers.length > 0 ? (
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap gap-1">
                              {msg.parsedNumbers.map((num, i) => (
                                <span
                                  key={i}
                                  className={`${isDark ? 'bg-slate-950 border-slate-700 text-emerald-400' : 'bg-white border-[#cbd5e1] text-emerald-700 shadow-sm'} font-mono text-[10px] px-1.5 py-0.5 rounded font-bold border`}
                                >
                                  #{num}
                                </span>
                              ))}
                            </div>
                            {msg.parsedAmount && (
                              <div className={`text-[10px] font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                                Bs. {msg.parsedAmount.toFixed(2)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className={`${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} italic text-[10px]`}>No extraídos</span>
                        )}
                      </td>
                      <td className="p-3">
                        {msg.status === 'valid' ? (
                          <span className={`${
                            isDark 
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          } border px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1`}>
                            <CheckCircle2 className="w-3 h-3" /> Aprobada #{msg.generatedTicketId}
                          </span>
                        ) : (
                          <span className={`${
                            isDark 
                              ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          } border px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1`}>
                            <XCircle className="w-3 h-3" /> Rechazada
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => setSelectedMessageDetail(msg)}
                          className={`${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-[#f5f7fb] hover:bg-[#e8ecf4] text-[#475569] border border-[#e8ecf4]'} px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ml-auto`}
                        >
                          <Eye className="w-3 h-3" /> Ver Detalle
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* RESULTADOS Y GANADORES WHATSAPP SUB-MENU */}
      {activeSubTab === 'resultados' && (() => {
        const currentWaGroup = configuredVipGroups.find((g) => g.id === selectedWaGroupId) || configuredVipGroups[0] || {
          id: 'vip-grp-1',
          name: '📢 Polla Flor de Margarita - VIP Premium',
          description: 'Grupo principal de transmisión oficial y apuestas VIP',
          memberCount: 240,
          firstPlacePercentage: 70,
          secondPlacePercentage: 30,
          isActive: true,
        };
        const retentionPercent = bettingConfig?.houseRetentionPercent ?? 15;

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

        // Compute hits against completed draws of selected lottery/date
        const targetLottery = (lotteries || OFFICIAL_LOTTERIES).find((l) => l.id === resultsLotteryId || l.name === resultsLotteryId) || OFFICIAL_LOTTERIES[0];

        const completedDraws = (draws || []).filter(
          (d) => (d.lotteryId === targetLottery.id || d.lotteryId === targetLottery.name) && d.date === resultsDate && d.status === 'completed' && d.winningAnimal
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
          <div className="space-y-6 animate-fade-in">
            
            {/* Header Banner */}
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
                      Sub-Menú de Resultados WhatsApp
                    </span>
                  </div>
                  <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                    📊 Tabla de Ganadores y Distribución por Grupo VIP
                  </h2>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-3xl`}>
                    Consulta las jugadas recibidas por WhatsApp ordenadas de mayor a menor número de aciertos. Los premios se reparten según el porcentaje configurado para el 1er y 2do lugar de cada grupo.
                  </p>
                </div>

                {/* Date & Lottery Filters */}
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
                    value={resultsLotteryId}
                    onChange={(e) => setResultsLotteryId(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
                  >
                    {(lotteries || OFFICIAL_LOTTERIES).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Group Selector & Percentages Config Card */}
              <div className="mt-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 dark:border-slate-800">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                      Configuración del Grupo Seleccionado
                    </div>
                    <h3 className={`text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      {currentWaGroup.name}
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      {currentWaGroup.description || 'Grupo oficial de recepción de apuestas por WhatsApp'}
                    </p>
                  </div>

                  <select
                    value={selectedWaGroupId}
                    onChange={(e) => setSelectedWaGroupId(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-xs font-bold text-white rounded-xl px-3 py-2 focus:outline-none"
                  >
                    {configuredVipGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.firstPlacePercentage}% / {g.secondPlacePercentage}%)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Independent Pot & Percentages Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Fondo Recaudado Grupo</div>
                    <div className="text-xl font-black text-white mt-1">
                      Bs. {totalWaVolume.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{activeWaPlays.length} jugadas procesadas</div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Pote Neto del Grupo</div>
                    <div className="text-xl font-black text-emerald-400 mt-1">
                      Bs. {netWaPrizePool.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Menos retención casa ({retentionPercent}%)</div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 to-amber-500/5 border border-amber-500/30">
                    <div className="text-[10px] uppercase font-black text-amber-400 flex items-center justify-between">
                      <span>🥇 1er Lugar</span>
                      <span>{currentWaGroup.firstPlacePercentage}%</span>
                    </div>
                    <div className="text-xl font-black text-amber-300 mt-1">
                      Bs. {firstPlacePot.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-amber-400/80 mt-0.5">
                      {firstWinners.length} ganador(es) &bull; Bs. {prizePerFirstWinner.toFixed(2)} c/u
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-500/15 to-cyan-500/5 border border-cyan-500/30">
                    <div className="text-[10px] uppercase font-black text-cyan-400 flex items-center justify-between">
                      <span>🥈 2do Lugar</span>
                      <span>{currentWaGroup.secondPlacePercentage}%</span>
                    </div>
                    <div className="text-xl font-black text-cyan-300 mt-1">
                      Bs. {secondPlacePot.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-cyan-400/80 mt-0.5">
                      {secondWinners.length} ganador(es) &bull; Bs. {prizePerSecondWinner.toFixed(2)} c/u
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* WhatsApp Leaderboard Table */}
            <div className={`p-5 rounded-3xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-sm'} space-y-4`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                  <MessageSquare className="w-4 h-4 text-emerald-500" />
                  Clasificación de Ganadores WhatsApp (Ordenados de Mayor a Menor Aciertos)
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

      {/* Broadcast History Table */}
      <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4`}>
        <h3 className={`text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
          <MessageSquare className="w-4 h-4 text-emerald-500" />
          Historial de Anuncios Oficiales Enviados a WhatsApp
        </h3>

        <div className="overflow-x-auto">
          <table className={`w-full text-left text-xs ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>
            <thead className={`${isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-[#f5f7fb] text-[#64748b] border-[#e8ecf4]'} uppercase font-bold text-[10px] border-b`}>
              <tr>
                <th className="p-3">Sorteo</th>
                <th className="p-3">Ganador</th>
                <th className="p-3">Grupo Destino</th>
                <th className="p-3">Fecha y Hora</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-[#e8ecf4]'}`}>
              {notifications.map((n) => (
                <tr key={n.id} className={`${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-[#f8fafc]'}`}>
                  <td className={`p-3 font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>{n.lotteryName} ({n.drawTime})</td>
                  <td className={`p-3 font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    #{n.winningAnimal.number} {n.winningAnimal.name} {n.winningAnimal.emoji}
                  </td>
                  <td className={`p-3 ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>{n.groupName}</td>
                  <td className="p-3 font-mono">{n.sentAt}</td>
                  <td className="p-3">
                    <span className={`${
                      isDark 
                        ? 'bg-emerald-500/20 text-emerald-400' 
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    } px-2 py-0.5 rounded-full text-[10px] font-bold`}>
                      Delivered (Entregado)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL FOR INSPECTED MESSAGE */}
      {selectedMessageDetail && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-scaleUp`}>
            <div className={`flex items-center justify-between border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} pb-3`}>
              <div className={`flex items-center gap-2 font-black ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                <Bot className="w-5 h-5 text-emerald-500" />
                Detalle del Mensaje WhatsApp
              </div>
              <button
                onClick={() => setSelectedMessageDetail(null)}
                className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'} text-xs font-bold`}
              >
                Cerrar ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-1`}>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase font-bold`}>Remitente:</div>
                <div className={`font-bold ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center justify-between`}>
                  <span>{selectedMessageDetail.senderName}</span>
                  <span className={`font-mono ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{selectedMessageDetail.senderPhone}</span>
                </div>
                <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} font-mono`}>Recibido: {selectedMessageDetail.receivedAt}</div>
              </div>

              <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-1`}>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase font-bold`}>Mensaje Original:</div>
                <div className={`font-mono ${isDark ? 'text-slate-200 bg-slate-900 border-slate-800' : 'text-[#182238] bg-white border-[#e8ecf4]'} p-2.5 rounded-xl border`}>
                  {selectedMessageDetail.rawText}
                </div>
              </div>

              {selectedMessageDetail.rejectionReason && (
                <div className={`${isDark ? 'bg-rose-950/40 border-rose-900/60 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'} border p-3 rounded-2xl space-y-1`}>
                  <div className={`font-bold ${isDark ? 'text-rose-400' : 'text-rose-700'} flex items-center gap-1`}>
                    <AlertTriangle className="w-3.5 h-3.5" /> Motivo del Rechazo:
                  </div>
                  <div>{selectedMessageDetail.rejectionReason}</div>
                </div>
              )}

              <div className={`${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} p-3 rounded-2xl border space-y-1`}>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} uppercase font-bold`}>Respuesta Automatizada Enviada:</div>
                <div className="font-sans text-white bg-[#005c4b] p-3 rounded-xl whitespace-pre-wrap leading-relaxed text-[11px] shadow-sm">
                  {selectedMessageDetail.replyMessageText}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedMessageDetail(null)}
                className={`w-full py-2.5 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-[#f5f7fb] hover:bg-[#e8ecf4] text-[#182238] border border-[#e8ecf4]'} font-bold rounded-xl text-xs transition`}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Calendar Modal */}
      <FullCalendarModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        selectedDate={resultsDate}
        onSelectDate={(newDate) => setResultsDate(newDate)}
        draws={draws}
        tickets={[]}
        theme={theme}
      />

    </div>
  );
};
