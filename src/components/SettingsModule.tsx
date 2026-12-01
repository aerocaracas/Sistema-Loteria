import React, { useState, useRef } from 'react';
import { 
  User, 
  Lottery, 
  Draw, 
  Ticket, 
  BancaConfig, 
  BettingConfig, 
  AppTheme, 
  HistoryLogEntry, 
  BackupData,
  WhatsAppVipGroup 
} from '../types';
import { 
  Users, 
  Sun, 
  Moon, 
  Laptop, 
  Database, 
  History, 
  Search, 
  Plus, 
  Trash2, 
  Edit, 
  ShieldCheck, 
  UserCheck, 
  Headphones,
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  Wallet, 
  Phone, 
  CreditCard, 
  FileText, 
  Filter, 
  Calendar, 
  Check, 
  Sparkles,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  Sliders,
  Settings,
  Layers,
  Clock,
  ArrowRight,
  Info,
  MessageSquare,
  Smartphone,
  QrCode,
  Link,
  Unlink,
  Send,
  Zap,
  CheckCheck,
  Bot,
  Copy,
  ExternalLink,
  Globe,
  Crown,
  Trophy,
  Award,
  Users2,
  Percent,
  Building2
} from 'lucide-react';
import { INITIAL_USER, INITIAL_PLAYERS, INITIAL_DRAWS, INITIAL_TICKETS, INITIAL_BANCA_CONFIG, INITIAL_BETTING_CONFIG, INITIAL_HISTORY_LOGS } from '../data/initialState';
import { OFFICIAL_LOTTERIES } from '../data/animalitos';
import { getLottoActivoMorningDrawTime, getLottoActivoLastDrawTime } from '../utils/whatsappPollaAgent';

interface SettingsModuleProps {
  initialSubSection?: string;
  currentUser: User;
  onUserUpdate: (updatedUser: User) => void;
  players: User[];
  onAddPlayer: (newPlayer: User) => void;
  onUpdatePlayer: (updatedPlayer: User) => void;
  onDeletePlayer?: (playerId: string) => void;
  onUpdatePlayers?: (players: User[]) => void;
  onRestoreDatabase?: (backup: BackupData) => void;
  theme: AppTheme;
  onThemeChange: (newTheme: AppTheme) => void;
  lotteries: Lottery[];
  onUpdateLotteries: (lotteries: Lottery[]) => void;
  lotteriesLoteria?: Lottery[];
  onUpdateLotteriesLoteria?: (lotteries: Lottery[]) => void;
  lotteriesPolla?: Lottery[];
  onUpdateLotteriesPolla?: (lotteries: Lottery[]) => void;
  draws: Draw[];
  onUpdateDraws: (draws: Draw[]) => void;
  tickets: Ticket[];
  onUpdateTickets: (tickets: Ticket[]) => void;
  bancaConfig: BancaConfig;
  onUpdateBancaConfig: (config: BancaConfig) => void;
  bettingConfig: BettingConfig;
  onUpdateBettingConfig: (config: BettingConfig) => void;
  historyLogs: HistoryLogEntry[];
  onAddHistoryLog: (log: Omit<HistoryLogEntry, 'id' | 'timestamp'>) => void;
  onClearHistoryLogs?: () => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  initialSubSection,
  currentUser,
  onUserUpdate,
  players,
  onAddPlayer,
  onUpdatePlayer,
  onDeletePlayer,
  onUpdatePlayers,
  onRestoreDatabase,
  theme,
  onThemeChange,
  lotteries,
  onUpdateLotteries,
  lotteriesLoteria,
  onUpdateLotteriesLoteria,
  lotteriesPolla,
  onUpdateLotteriesPolla,
  draws,
  onUpdateDraws,
  tickets,
  onUpdateTickets,
  bancaConfig,
  onUpdateBancaConfig,
  bettingConfig,
  onUpdateBettingConfig,
  historyLogs,
  onAddHistoryLog,
  onClearHistoryLogs,
}) => {
  const getSubSectionFromProp = (prop?: string) => {
    if (!prop) return 'users';
    const clean = prop.replace('settings-', '');
    if (['users', 'appearance', 'backup', 'history', 'whatsapp'].includes(clean)) {
      return clean as 'users' | 'appearance' | 'backup' | 'history' | 'whatsapp';
    }
    return 'users';
  };

  const [activeSection, setActiveSection] = useState<'users' | 'appearance' | 'backup' | 'history' | 'whatsapp'>(() => getSubSectionFromProp(initialSubSection));

  React.useEffect(() => {
    if (initialSubSection) {
      setActiveSection(getSubSectionFromProp(initialSubSection));
    }
  }, [initialSubSection]);

  // ==========================
  // WhatsApp Configuration & Phone Linking State
  // ==========================
  const lottoActivoMorning = getLottoActivoMorningDrawTime(lotteries);
  const lottoActivoLast = getLottoActivoLastDrawTime(lotteries);

  const DEFAULT_VIP_GROUPS: WhatsAppVipGroup[] = [
    {
      id: 'vip-grp-1',
      name: '📢 Polla Flor de Margarita - VIP Premium',
      description: 'Grupo principal de transmisión oficial de resultados y recepción de apuestas VIP',
      memberCount: 240,
      firstPlacePercentage: 70,
      secondPlacePercentage: 30,
      isActive: true,
      createdAt: '2026-01-15',
    },
    {
      id: 'vip-grp-2',
      name: '🌟 Polla Flor de Margarita - Grupo Élite',
      description: 'Comunidad cerrada para jugadores frecuentes con distribución especial del pote',
      memberCount: 115,
      firstPlacePercentage: 80,
      secondPlacePercentage: 20,
      isActive: true,
      createdAt: '2026-02-01',
    },
    {
      id: 'vip-grp-3',
      name: '🔥 Polla Animalitos - VIP Express',
      description: 'Canal rápido de sorteos en vivo y alertas de animalitos ganadores',
      memberCount: 88,
      firstPlacePercentage: 75,
      secondPlacePercentage: 25,
      isActive: false,
      createdAt: '2026-02-20',
    }
  ];

  const [waConfig, setWaConfig] = useState(() => {
    let savedObj: any = {};
    try {
      const saved = localStorage.getItem('club_suerte_whatsapp_system_config');
      if (saved) {
        savedObj = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Error reading waConfig from localStorage', e);
    }
    return {
      phoneNumber: savedObj.phoneNumber || '+58 412-555-8899',
      businessName: savedObj.businessName || 'Polla Flor de Margarita Oficial',
      operatorName: savedObj.operatorName || 'Administrador de Taquilla',
      status: (savedObj.status || 'connected') as 'connected' | 'disconnected' | 'pairing',
      linkedAt: savedObj.linkedAt || '08/03/2026, 08:30 AM',
      instanceId: savedObj.instanceId || 'POCITO-WA-PRO-01',
      autoAgentEnabled: savedObj.autoAgentEnabled ?? true,
      syncWithLottoActivo: savedObj.syncWithLottoActivo ?? true,
      openingTime: savedObj.openingTime || bettingConfig?.pollaOpeningTime || lottoActivoLast || '07:00 PM',
      closingTime: savedObj.closingTime || bettingConfig?.pollaClosingTime || lottoActivoMorning || '09:00 AM',
      maxAnimalitosPerBet: savedObj.maxAnimalitosPerBet || bettingConfig?.maxAnimalitosPerBet || 10,
      enforceAscendingOrder: savedObj.enforceAscendingOrder ?? true,
      rejectOutsideSchedule: savedObj.rejectOutsideSchedule ?? true,
      notifyResults: savedObj.notifyResults ?? true,
      notifyWinners: savedObj.notifyWinners ?? true,
      welcomeMessage: savedObj.welcomeMessage || '¡Hola! Bienvenido a Polla Flor de Margarita Oficial 🎰. Envía tu jugada en formato: "apuesta polla 04, 10, 15, 23, 30 monto 50" para registrar tu boleto automáticamente.',
      supportPhone: savedObj.supportPhone || '+58 414-789-0011',
      gatewayProvider: (savedObj.gatewayProvider || 'cloud_api') as 'cloud_api' | 'baileys' | 'simulated',
      webhookUrl: savedObj.webhookUrl || 'https://api.elpocito.com/webhook/whatsapp',
      webhookSecret: savedObj.webhookSecret || 'wh_sec_pocito_2026_x89',
      pairingCode: savedObj.pairingCode || '8492-3105',
      vipGroups: (Array.isArray(savedObj.vipGroups) && savedObj.vipGroups.length > 0)
        ? savedObj.vipGroups
        : DEFAULT_VIP_GROUPS,
    };
  });

  // Modal and Interaction States for WhatsApp
  const [showLinkPhoneModal, setShowLinkPhoneModal] = useState(false);
  const [linkPhonePrefix, setLinkPhonePrefix] = useState('+58 412');
  const [linkPhoneNumber, setLinkPhoneNumber] = useState('555-8899');
  const [linkBusinessName, setLinkBusinessName] = useState(waConfig.businessName);
  const [linkOperatorName, setLinkOperatorName] = useState(waConfig.operatorName);

  const [showQrModal, setShowQrModal] = useState(false);
  const [qrCountdown, setQrCountdown] = useState(58);

  const [testPingState, setTestPingState] = useState<'idle' | 'sending' | 'success'>('idle');
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedPairingCode, setCopiedPairingCode] = useState(false);
  const [waSaveFeedback, setWaSaveFeedback] = useState<string>('');

  // VIP Groups Modal State
  const [showVipGroupModal, setShowVipGroupModal] = useState(false);
  const [editingVipGroupId, setEditingVipGroupId] = useState<string | null>(null);
  const [vipGroupName, setVipGroupName] = useState('');
  const [vipGroupDescription, setVipGroupDescription] = useState('');
  const [vipGroupMemberCount, setVipGroupMemberCount] = useState(100);
  const [vipGroupFirstPct, setVipGroupFirstPct] = useState(70);
  const [vipGroupSecondPct, setVipGroupSecondPct] = useState(30);
  const [vipGroupIsActive, setVipGroupIsActive] = useState(true);

  const handleOpenCreateVipGroup = () => {
    setEditingVipGroupId(null);
    setVipGroupName('');
    setVipGroupDescription('');
    setVipGroupMemberCount(100);
    setVipGroupFirstPct(70);
    setVipGroupSecondPct(30);
    setVipGroupIsActive(true);
    setShowVipGroupModal(true);
  };

  const handleOpenEditVipGroup = (group: WhatsAppVipGroup) => {
    setEditingVipGroupId(group.id);
    setVipGroupName(group.name);
    setVipGroupDescription(group.description || '');
    setVipGroupMemberCount(group.memberCount || 0);
    setVipGroupFirstPct(group.firstPlacePercentage ?? 70);
    setVipGroupSecondPct(group.secondPlacePercentage ?? 30);
    setVipGroupIsActive(group.isActive);
    setShowVipGroupModal(true);
  };

  const handleSaveVipGroupForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vipGroupName.trim()) return;

    let updatedGroups: WhatsAppVipGroup[] = [];
    if (editingVipGroupId) {
      updatedGroups = (waConfig.vipGroups || []).map((g: WhatsAppVipGroup) =>
        g.id === editingVipGroupId
          ? {
              ...g,
              name: vipGroupName.trim(),
              description: vipGroupDescription.trim(),
              memberCount: Number(vipGroupMemberCount) || 0,
              firstPlacePercentage: Number(vipGroupFirstPct) || 0,
              secondPlacePercentage: Number(vipGroupSecondPct) || 0,
              isActive: vipGroupIsActive,
            }
          : g
      );
    } else {
      const newGroup: WhatsAppVipGroup = {
        id: `vip-grp-${Date.now()}`,
        name: vipGroupName.trim(),
        description: vipGroupDescription.trim(),
        memberCount: Number(vipGroupMemberCount) || 0,
        firstPlacePercentage: Number(vipGroupFirstPct) || 70,
        secondPlacePercentage: Number(vipGroupSecondPct) || 30,
        isActive: vipGroupIsActive,
        createdAt: new Date().toISOString().split('T')[0],
      };
      updatedGroups = [...(waConfig.vipGroups || []), newGroup];
    }

    const updated = { ...waConfig, vipGroups: updatedGroups };
    saveWhatsAppConfig(updated, editingVipGroupId ? 'Grupo VIP WhatsApp Actualizado' : 'Nuevo Grupo VIP Creado');
    setShowVipGroupModal(false);
  };

  const handleDeleteVipGroup = (groupId: string) => {
    if (window.confirm('¿Está seguro de eliminar este grupo VIP de WhatsApp?')) {
      const updatedGroups = (waConfig.vipGroups || []).filter((g: WhatsAppVipGroup) => g.id !== groupId);
      const updated = { ...waConfig, vipGroups: updatedGroups };
      saveWhatsAppConfig(updated, 'Grupo VIP de WhatsApp Eliminado');
    }
  };

  const handleToggleVipGroupActive = (groupId: string) => {
    const updatedGroups = (waConfig.vipGroups || []).map((g: WhatsAppVipGroup) =>
      g.id === groupId ? { ...g, isActive: !g.isActive } : g
    );
    const updated = { ...waConfig, vipGroups: updatedGroups };
    saveWhatsAppConfig(updated, 'Estado de Grupo VIP Modificado');
  };

  const handleUpdateGroupPercentageInline = (groupId: string, field: 'first' | 'second', value: number) => {
    const validVal = Math.max(0, Math.min(100, value));
    const updatedGroups = (waConfig.vipGroups || []).map((g: WhatsAppVipGroup) => {
      if (g.id === groupId) {
        if (field === 'first') {
          return { ...g, firstPlacePercentage: validVal };
        } else {
          return { ...g, secondPlacePercentage: validVal };
        }
      }
      return g;
    });
    setWaConfig({ ...waConfig, vipGroups: updatedGroups });
  };

  // Save WA Config
  const saveWhatsAppConfig = (updated: typeof waConfig, logTitle?: string) => {
    setWaConfig(updated);
    try {
      localStorage.setItem('club_suerte_whatsapp_system_config', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    if (logTitle) {
      onAddHistoryLog({
        category: 'sistema',
        title: logTitle,
        description: `Configuración de WhatsApp actualizada. Teléfono: ${updated.phoneNumber}. Estado: ${updated.status === 'connected' ? 'Conectado' : 'Desconectado'}.`,
        user: currentUser.name,
        type: 'info',
      });
      setWaSaveFeedback('¡Configuraciones de WhatsApp guardadas con éxito!');
      setTimeout(() => setWaSaveFeedback(''), 3500);
    }
  };

  // Synchronize with Lotto Activo
  const handleSyncLottoActivoTimes = () => {
    const morningTime = getLottoActivoMorningDrawTime(lotteries);
    const eveningTime = getLottoActivoLastDrawTime(lotteries);

    const updated = {
      ...waConfig,
      openingTime: eveningTime,
      closingTime: morningTime,
      syncWithLottoActivo: true,
    };
    saveWhatsAppConfig(updated, 'Sincronización de Horarios WhatsApp con Lotto Activo');
    onUpdateBettingConfig({
      ...bettingConfig,
      pollaOpeningTime: eveningTime,
      pollaClosingTime: morningTime,
    });
  };

  // Confirm Link Phone
  const handleConfirmLinkPhone = (e: React.FormEvent) => {
    e.preventDefault();
    const fullPhone = `${linkPhonePrefix} ${linkPhoneNumber}`.trim();
    const updated = {
      ...waConfig,
      phoneNumber: fullPhone,
      businessName: linkBusinessName.trim() || waConfig.businessName,
      operatorName: linkOperatorName.trim() || waConfig.operatorName,
      status: 'connected' as const,
      linkedAt: new Date().toLocaleString('es-VE'),
    };
    saveWhatsAppConfig(updated, 'Número Telefónico WhatsApp Vinculado');
    setShowLinkPhoneModal(false);
  };

  // Disconnect / Unlink WhatsApp
  const handleDisconnectWhatsApp = () => {
    const updated = {
      ...waConfig,
      status: 'disconnected' as const,
    };
    saveWhatsAppConfig(updated, 'Desvinculación de Línea WhatsApp');
  };

  // Test Ping
  const handleSendTestPing = () => {
    setTestPingState('sending');
    setTimeout(() => {
      setTestPingState('success');
      onAddHistoryLog({
        category: 'sistema',
        title: 'Mensaje de Prueba WhatsApp Enviado',
        description: `Ping exitoso enviado al número vinculado ${waConfig.phoneNumber} (${waConfig.businessName}).`,
        user: currentUser.name,
        type: 'success',
      });
      setTimeout(() => {
        setTestPingState('idle');
      }, 4000);
    }, 1000);
  };

  // ==========================
  // 1. User Management State
  // ==========================
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'user' | 'operator' | 'admin'>('all');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [rechargingUser, setRechargingUser] = useState<User | null>(null);
  const [rechargeAmount, setRechargeAmount] = useState<number>(100);
  const [rechargeNote, setRechargeNote] = useState('Recarga Manual');
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<User | null>(null);

  // New User Form State
  const [newUserData, setNewUserData] = useState({
    name: '',
    phone: '+58 4',
    cedula: 'V-',
    bankName: 'Banesco',
    bankCode: '0134',
    initialBalance: 500,
    role: 'user' as 'user' | 'operator' | 'admin',
    dailyBetLimit: 15,
    systemPassword: '',
  });

  // ==========================
  // 2. Backup & Restore State
  // ==========================
  const [backupSuccessMessage, setBackupSuccessMessage] = useState<string>('');
  const [restorePreview, setRestorePreview] = useState<BackupData | null>(null);
  const [restoreError, setRestoreError] = useState<string>('');
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [resetMasterKeyInput, setResetMasterKeyInput] = useState('');
  const [resetMasterKeyError, setResetMasterKeyError] = useState('');
  const [showResetMasterKey, setShowResetMasterKey] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==========================
  // 3. History / Audit State
  // ==========================
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState<string>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [showAddLogModal, setShowAddLogModal] = useState(false);
  const [newLogTitle, setNewLogTitle] = useState('');
  const [newLogDesc, setNewLogDesc] = useState('');
  const [newLogCategory, setNewLogCategory] = useState<'ajuste' | 'usuario' | 'apuesta' | 'banca' | 'sistema'>('ajuste');

  // Filtered Users
  const filteredUsers = players.filter((p) => {
    const matchesSearch = 
      p.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      p.phone.includes(userSearch) ||
      (p.cedula && p.cedula.toLowerCase().includes(userSearch.toLowerCase())) ||
      (p.bankName && p.bankName.toLowerCase().includes(userSearch.toLowerCase()));
    const matchesRole = userRoleFilter === 'all' || p.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Filtered History
  const filteredHistory = historyLogs.filter((log) => {
    const matchesCategory = historyCategoryFilter === 'all' || log.category === historyCategoryFilter;
    const matchesSearch = 
      log.title.toLowerCase().includes(historySearch.toLowerCase()) ||
      log.description.toLowerCase().includes(historySearch.toLowerCase()) ||
      (log.user && log.user.toLowerCase().includes(historySearch.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Handle Add User Submit
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserData.name.trim()) return;

    const newPlayer: User = {
      id: `usr_${Date.now().toString().slice(-6)}`,
      name: newUserData.name.trim(),
      phone: newUserData.phone.trim(),
      cedula: newUserData.cedula.trim(),
      bankName: newUserData.bankName.trim(),
      bankCode: newUserData.bankCode.trim(),
      balance: Number(newUserData.initialBalance) || 0,
      role: newUserData.role,
      totalBets: 0,
      totalWins: 0,
      dailyBetLimit: Number(newUserData.dailyBetLimit) || 15,
      systemPassword: (newUserData.role === 'admin' || newUserData.role === 'operator') ? newUserData.systemPassword.trim() : undefined,
    };

    onAddPlayer(newPlayer);
    onAddHistoryLog({
      category: 'usuario',
      title: `Nuevo Usuario Creado: ${newPlayer.name}`,
      description: `Registrado con rol ${newPlayer.role === 'admin' ? 'Administrador' : newPlayer.role === 'operator' ? 'Operador de Sistema' : 'Jugador'} y saldo inicial de Bs. ${newPlayer.balance.toFixed(2)}.`,
      user: currentUser.name,
      amount: newPlayer.balance,
      type: 'success',
    });

    setShowAddUserModal(false);
    setNewUserData({
      name: '',
      phone: '+58 4',
      cedula: 'V-',
      bankName: 'Banesco',
      bankCode: '0134',
      initialBalance: 500,
      role: 'user',
      dailyBetLimit: 15,
      systemPassword: '',
    });
  };

  // Handle Edit User Submit
  const handleSaveEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    onUpdatePlayer(editingUser);
    if (currentUser.id === editingUser.id) {
      onUserUpdate(editingUser);
    }

    onAddHistoryLog({
      category: 'usuario',
      title: `Usuario Modificado: ${editingUser.name}`,
      description: `Datos actualizados: Tel: ${editingUser.phone}, Cédula: ${editingUser.cedula || 'N/A'}, Rol: ${editingUser.role}, Saldo: Bs. ${editingUser.balance.toFixed(2)}.`,
      user: currentUser.name,
      type: 'info',
    });

    setEditingUser(null);
  };

  // Handle Quick Balance Adjustment
  const handleProcessRecharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rechargingUser || rechargeAmount === 0 || isNaN(rechargeAmount)) return;

    const newBalance = Number((rechargingUser.balance + rechargeAmount).toFixed(2));
    const updated: User = {
      ...rechargingUser,
      balance: newBalance,
    };

    onUpdatePlayer(updated);
    if (currentUser.id === updated.id) {
      onUserUpdate(updated);
    }

    onAddHistoryLog({
      category: 'usuario',
      title: `Abono de Saldo a ${updated.name}`,
      description: `Monto: +Bs. ${rechargeAmount.toFixed(2)}. Motivo: ${rechargeNote}. Nuevo saldo: Bs. ${newBalance.toFixed(2)}.`,
      user: currentUser.name,
      amount: rechargeAmount,
      type: 'success',
    });

    setRechargingUser(null);
    setRechargeAmount(100);
    setRechargeNote('Recarga Manual');
  };

  // Handle Delete User
  const handleConfirmDeleteUser = () => {
    if (!deleteConfirmUser) return;
    
    // Check if trying to delete the only admin
    const adminsCount = players.filter((p) => p.role === 'admin').length;
    if (deleteConfirmUser.role === 'admin' && adminsCount <= 1) {
      alert('No se puede eliminar el único administrador del sistema.');
      setDeleteConfirmUser(null);
      return;
    }

    if (onDeletePlayer) {
      onDeletePlayer(deleteConfirmUser.id);
    } else {
      // Fallback: filter out of players list
      const updatedPlayers = players.filter((p) => p.id !== deleteConfirmUser.id);
      localStorage.setItem('club_suerte_players', JSON.stringify(updatedPlayers));
      window.location.reload();
    }

    onAddHistoryLog({
      category: 'usuario',
      title: `Usuario Eliminado: ${deleteConfirmUser.name}`,
      description: `El usuario con Cédula ${deleteConfirmUser.cedula || 'N/A'} fue removido de la base de datos.`,
      user: currentUser.name,
      type: 'warning',
    });

    setDeleteConfirmUser(null);
  };

  // ==========================
  // Backup: Export JSON
  // ==========================
  const handleExportBackup = () => {
    const backup: BackupData = {
      version: '2.4.0',
      exportedAt: new Date().toISOString(),
      appName: 'Polla Inv. F.R. El Pocito',
      lotteries,
      draws,
      tickets,
      players,
      currentUser,
      bancaConfig,
      bettingConfig,
      historyLogs,
    };

    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(backup, null, 2))}`;
    const downloadAnchor = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute('download', `respaldo_polla_el_pocito_${today}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    onAddHistoryLog({
      category: 'sistema',
      title: 'Respaldo del Sistema Descargado',
      description: `Archivo JSON exportado con ${tickets.length} tickets, ${players.length} usuarios y ${lotteries.length} loterías.`,
      user: currentUser.name,
      type: 'info',
    });

    setBackupSuccessMessage('¡Respaldo descargado con éxito en tu dispositivo!');
    setTimeout(() => setBackupSuccessMessage(''), 4000);
  };

  // ==========================
  // Backup: Import / Restore JSON
  // ==========================
  const processFile = (file: File) => {
    setRestoreError('');
    setRestorePreview(null);
    setSelectedFileName('');
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json' && file.type !== '') {
      setRestoreError('El archivo debe tener formato .JSON para poder ser procesado.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawContent = event.target?.result as string;
        if (!rawContent || !rawContent.trim()) {
          throw new Error('El archivo seleccionado está vacío.');
        }

        const sanitized = rawContent.trim().replace(/^\uFEFF/, '');
        const parsedAny = JSON.parse(sanitized);

        // Accept direct BackupData or wrapped object { data: ... } or { backup: ... }
        const parsed: BackupData = (parsedAny && typeof parsedAny === 'object' && ('backup' in parsedAny || 'data' in parsedAny))
          ? (parsedAny.backup || parsedAny.data)
          : parsedAny;

        if (!parsed || typeof parsed !== 'object') {
          throw new Error('El archivo no contiene una estructura JSON válida.');
        }

        // Validate that it has at least some meaningful applet data
        const hasTickets = Array.isArray(parsed.tickets);
        const hasPlayers = Array.isArray(parsed.players);
        const hasDraws = Array.isArray(parsed.draws);
        const hasLotteries = Array.isArray(parsed.lotteries);
        const hasBanca = Boolean(parsed.bancaConfig);
        const hasLogs = Array.isArray(parsed.historyLogs);

        if (!hasTickets && !hasPlayers && !hasDraws && !hasLotteries && !hasBanca && !hasLogs) {
          throw new Error('El archivo JSON no contiene tablas o registros reconocibles de la banca (tickets, jugadores, sorteos, loterías o configuración).');
        }

        setSelectedFileName(file.name);
        setRestorePreview(parsed);
      } catch (err: any) {
        setRestoreError(err.message || 'Error al procesar el archivo JSON de respaldo.');
      }
    };
    reader.onerror = () => {
      setRestoreError('No se pudo leer el archivo seleccionado en este dispositivo.');
    };
    reader.readAsText(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleResetFileInput = () => {
    setRestorePreview(null);
    setSelectedFileName('');
    setRestoreError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleApplyRestore = () => {
    if (!restorePreview) return;
    setIsRestoring(true);
    setRestoreError('');

    try {
      if (onRestoreDatabase) {
        onRestoreDatabase(restorePreview);
      } else {
        // Direct fallbacks if onRestoreDatabase wasn't provided
        if (restorePreview.lotteries && onUpdateLotteries) onUpdateLotteries(restorePreview.lotteries);
        if (restorePreview.draws && onUpdateDraws) onUpdateDraws(restorePreview.draws);
        if (restorePreview.tickets && onUpdateTickets) onUpdateTickets(restorePreview.tickets);
        if (restorePreview.bancaConfig && onUpdateBancaConfig) onUpdateBancaConfig(restorePreview.bancaConfig);
        if (restorePreview.bettingConfig && onUpdateBettingConfig) onUpdateBettingConfig(restorePreview.bettingConfig);
        if (restorePreview.players) {
          if (onUpdatePlayers) {
            onUpdatePlayers(restorePreview.players);
          } else if (onUpdatePlayer) {
            restorePreview.players.forEach((p) => onUpdatePlayer(p));
          }
        }
        if (restorePreview.currentUser) {
          const safeRole = restorePreview.currentUser.role === 'admin' ? 'admin' : 'operator';
          onUserUpdate({ ...restorePreview.currentUser, role: safeRole });
        }
      }

      onAddHistoryLog({
        category: 'sistema',
        title: 'Restauración de Respaldo Aplicada',
        description: `Base de datos restaurada desde archivo ${selectedFileName || 'de copia de seguridad'}. Registros: ${restorePreview.tickets?.length || 0} tickets, ${restorePreview.players?.length || 0} usuarios y ${restorePreview.draws?.length || 0} sorteos.`,
        user: currentUser.name,
        type: 'success',
      });

      setBackupSuccessMessage('¡Copia de seguridad restaurada exitosamente! Todos los datos fueron restablecidos.');
      handleResetFileInput();
      setTimeout(() => setBackupSuccessMessage(''), 5000);
    } catch (err: any) {
      setRestoreError('Error al restaurar los datos: ' + (err.message || String(err)));
    } finally {
      setIsRestoring(false);
    }
  };

  // ==========================
  // Factory Reset
  // ==========================
  const handleFactoryReset = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setResetMasterKeyError('');

    const cleanInput = resetMasterKeyInput.trim();
    if (cleanInput !== '*H3rn4nd3z*' && cleanInput !== 'H3rn4nd3z') {
      setResetMasterKeyError('Clave maestra incorrecta. No tienes autorización para reiniciar el sistema.');
      return;
    }

    localStorage.clear();
    onUpdateLotteries(OFFICIAL_LOTTERIES);
    onUpdateDraws(INITIAL_DRAWS);
    onUpdateTickets(INITIAL_TICKETS);
    onUpdateBancaConfig(INITIAL_BANCA_CONFIG);
    onUpdateBettingConfig(INITIAL_BETTING_CONFIG);
    onUserUpdate(INITIAL_USER);
    onThemeChange('dark');
    
    if (onClearHistoryLogs) {
      onClearHistoryLogs();
    }

    setShowResetConfirmModal(false);
    setResetMasterKeyInput('');
    setBackupSuccessMessage('El sistema ha sido reiniciado exitosamente a sus valores de fábrica.');
    setTimeout(() => {
      window.location.reload();
    }, 1200);
  };

  // Add custom manual audit log
  const handleCreateManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogTitle.trim()) return;

    onAddHistoryLog({
      category: newLogCategory,
      title: newLogTitle.trim(),
      description: newLogDesc.trim() || 'Nota administrativa registrada manualmente.',
      user: currentUser.name,
      type: 'info',
    });

    setShowAddLogModal(false);
    setNewLogTitle('');
    setNewLogDesc('');
  };

  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div id="settings-module-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top Banner & Title */}
      <div className={`${
        isDark 
          ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-6 transition-colors`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`${
                isDark 
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              } text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 border`}>
                <Settings className="w-3.5 h-3.5 text-emerald-500" />
                Módulo Oficial de Configuración
              </span>
              <span className={`${
                isDark 
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' 
                  : 'bg-[#effbf5] text-[#10b981] border-[#a7f3d0]'
              } text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border`}>
                <Sparkles className="w-3 h-3 text-emerald-500" /> Control Total del Sistema
              </span>
            </div>
            <h1 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'} tracking-tight`}>
              Módulo de Ajustes & Configuración
            </h1>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
              Gestión integral de usuarios, temas de apariencia claro/oscuro, copias de respaldo y registro de historia del sistema.
            </p>
          </div>

          {/* Quick Theme Switch Pills */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <div className={`flex items-center p-1 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'}`}>
              <button
                onClick={() => onThemeChange('dark')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-amber-300 shadow-sm'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'
                }`}
                title="Modo Oscuro"
              >
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Oscuro</span>
              </button>
              <button
                onClick={() => onThemeChange('light')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  theme === 'light'
                    ? 'bg-white text-[#10b981] shadow-sm border border-[#a7f3d0] font-extrabold'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'
                }`}
                title="Modo Claro"
              >
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Claro</span>
              </button>
              <button
                onClick={() => onThemeChange('system')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  theme === 'system'
                    ? isDark ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-[#effbf5] text-[#10b981] border border-[#a7f3d0]'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'
                }`}
                title="Modo Automático del Sistema"
              >
                <Laptop className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Auto</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Success Notification Banner */}
      {backupSuccessMessage && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 p-4 rounded-xl flex items-center justify-between gap-3 animate-fade-in shadow-lg">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{backupSuccessMessage}</span>
          </div>
          <button onClick={() => setBackupSuccessMessage('')} className="text-emerald-400 hover:text-white text-xs font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Settings Sub-Section Navigation Bar */}
      <div className={`flex items-center gap-1.5 p-2 rounded-2xl border ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} overflow-x-auto scrollbar-thin`}>
        {[
          { id: 'users', label: 'Usuarios & Taquilla', icon: Users },
          { id: 'whatsapp', label: 'Conexión WhatsApp', icon: MessageSquare },
          { id: 'appearance', label: 'Apariencia', icon: Sun },
          { id: 'backup', label: 'Respaldo & BD', icon: Database },
          { id: 'history', label: 'Historia & Auditoría', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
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

      {/* ========================================================================= */}
      {/* SECTION 1: USER MANAGEMENT                                                */}
      {/* ========================================================================= */}
      {activeSection === 'users' && (
        <div className="space-y-6">
          
          {/* Metrics summary bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} border rounded-2xl p-4`}>
              <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Total Usuarios</div>
              <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'} mt-1`}>{players.length}</div>
              <div className={`text-[11px] ${isDark ? 'text-emerald-400' : 'text-emerald-700'} mt-1 font-bold flex items-center gap-1`}>
                <UserCheck className="w-3.5 h-3.5" /> Registrados en Taquilla
              </div>
            </div>

            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} border rounded-2xl p-4`}>
              <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Jugadores Activos</div>
              <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'} mt-1`}>
                {players.filter((p) => p.role === 'user').length}
              </div>
              <div className={`text-[11px] ${isDark ? 'text-teal-400' : 'text-teal-700'} mt-1 font-bold`}>
                Clientes Finales
              </div>
            </div>

            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} border rounded-2xl p-4`}>
              <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Operadores</div>
              <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'} mt-1`}>
                {players.filter((p) => p.role === 'operator').length}
              </div>
              <div className={`text-[11px] ${isDark ? 'text-blue-400' : 'text-blue-700'} mt-1 font-bold flex items-center gap-1`}>
                <Headphones className="w-3.5 h-3.5" /> Taquilla & Operación
              </div>
            </div>

            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} border rounded-2xl p-4`}>
              <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Administradores</div>
              <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'} mt-1`}>
                {players.filter((p) => p.role === 'admin').length}
              </div>
              <div className={`text-[11px] ${isDark ? 'text-amber-400' : 'text-amber-700'} mt-1 font-bold`}>
                Acceso de Gestión
              </div>
            </div>
          </div>

          {/* User Filter & Action Bar */}
          <div 
            id="settings-users-filter-bar"
            className={`${
              isDark 
                ? 'bg-slate-900 border-slate-800' 
                : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
            } border rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 transition-colors`}
          >
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              {/* Search */}
              <div className="relative w-full sm:w-72">
                <Search className={`w-4 h-4 absolute left-3.5 top-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                <input
                  id="settings-users-search-input"
                  type="text"
                  placeholder="Buscar por nombre, teléfono, cédula..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className={`w-full ${
                    isDark 
                      ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500' 
                      : 'bg-white border-[#e8ecf4] text-slate-900 placeholder-slate-500'
                  } border rounded-xl py-2 pl-10 pr-4 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Role filter */}
              <div id="settings-users-role-filters" className="flex items-center gap-1 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                <button
                  id="settings-users-filter-all"
                  onClick={() => setUserRoleFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                    userRoleFilter === 'all'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isDark 
                        ? 'bg-slate-800 text-slate-400 hover:text-white' 
                        : 'bg-slate-100 text-slate-800 hover:text-slate-950 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 opacity-80" />
                  <span>Todos ({players.length})</span>
                </button>
                <button
                  id="settings-users-filter-user"
                  onClick={() => setUserRoleFilter('user')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                    userRoleFilter === 'user'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isDark 
                        ? 'bg-slate-800 text-slate-400 hover:text-white' 
                        : 'bg-slate-100 text-slate-800 hover:text-slate-950 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Jugadores ({players.filter((p) => p.role === 'user').length})</span>
                </button>
                <button
                  id="settings-users-filter-operator"
                  onClick={() => setUserRoleFilter('operator')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                    userRoleFilter === 'operator'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : isDark 
                        ? 'bg-slate-800 text-slate-400 hover:text-white' 
                        : 'bg-slate-100 text-slate-800 hover:text-slate-950 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5 text-blue-400" />
                  <span>Operadores ({players.filter((p) => p.role === 'operator').length})</span>
                </button>
                <button
                  id="settings-users-filter-admin"
                  onClick={() => setUserRoleFilter('admin')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                    userRoleFilter === 'admin'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isDark 
                        ? 'bg-slate-800 text-slate-400 hover:text-white' 
                        : 'bg-slate-100 text-slate-800 hover:text-slate-950 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admins ({players.filter((p) => p.role === 'admin').length})</span>
                </button>
              </div>
            </div>

            {/* Add User Button */}
            <button
              id="settings-add-user-btn"
              onClick={() => setShowAddUserModal(true)}
              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Usuario</span>
            </button>
          </div>

          {/* User Table / List */}
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl overflow-hidden shadow-sm`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={`${isDark ? 'bg-slate-950/80 text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-800 border-slate-200'} border-b font-extrabold uppercase tracking-wider`}>
                  <tr>
                    <th className="py-3.5 px-4">Usuario / Jugador</th>
                    <th className="py-3.5 px-4">Contacto & Cédula</th>
                    <th className="py-3.5 px-4">Pago Móvil / Banco</th>
                    <th className="py-3.5 px-4">Rol</th>
                    <th className="py-3.5 px-4 text-right">Saldo Billetera</th>
                    <th className="py-3.5 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={`py-8 text-center ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                        No se encontraron usuarios con los criterios de búsqueda.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((player) => {
                      const isSelf = currentUser.id === player.id;
                      return (
                        <tr key={player.id} className={`${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'} transition-colors`}>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-full ${
                                player.role === 'admin' 
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                                  : player.role === 'operator'
                                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              } flex items-center justify-center font-bold text-xs shrink-0`}>
                                {player.name.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-1.5`}>
                                  {player.name}
                                  {isSelf && (
                                    <span className="bg-emerald-500/20 text-emerald-400 text-[9px] font-black px-1.5 py-0.2 rounded">
                                      TÚ (ACTIVO)
                                    </span>
                                  )}
                                </div>
                                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500 font-mono'}`}>ID: {player.id}</div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{player.phone}</div>
                            <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'} font-mono`}>{player.cedula || 'V-Sin registrar'}</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                              {player.bankName || 'No especificado'}
                            </div>
                            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'} font-mono`}>Cód: {player.bankCode || '0102'}</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              player.role === 'admin'
                                ? isDark ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-amber-100 text-amber-900 border border-amber-300'
                                : player.role === 'operator'
                                ? isDark ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'bg-blue-100 text-blue-900 border border-blue-300'
                                : isDark ? 'bg-slate-700/50 text-slate-300 border border-slate-600/50' : 'bg-slate-100 text-slate-800 border border-slate-300'
                            }`}>
                              {player.role === 'admin' ? (
                                <ShieldCheck className="w-3 h-3" />
                              ) : player.role === 'operator' ? (
                                <Headphones className="w-3 h-3" />
                              ) : (
                                <UserCheck className="w-3 h-3" />
                              )}
                              {player.role === 'admin' ? 'Administrador' : player.role === 'operator' ? 'Operador' : 'Jugador'}
                            </span>
                            {player.role !== 'user' && (
                              <div className={`text-[9px] font-mono flex items-center gap-1 mt-1 ${player.systemPassword ? 'text-amber-400 font-bold' : 'text-slate-400/80'}`}>
                                <KeyRound className="w-2.5 h-2.5 text-amber-400" />
                                <span>{player.systemPassword ? 'Clave Sistema ✓' : 'Sin Clave'}</span>
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className={`font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'} text-sm`}>
                              Bs. {player.balance.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                            </div>
                            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                              {player.totalBets} apuestas • Límite: <strong className="text-amber-400 font-black">{player.dailyBetLimit ?? 15} ap/día</strong>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Quick switch user - Only available for Operator and Administrator roles */}
                              {!isSelf && player.role !== 'user' && (
                                <button
                                  id={`settings-users-switch-session-${player.id}`}
                                  onClick={() => {
                                    onUserUpdate(player);
                                    onAddHistoryLog({
                                      category: 'usuario',
                                      title: `Sesión Iniciada como ${player.name}`,
                                      description: 'Cambio rápido de usuario activo en taquilla.',
                                      user: player.name,
                                      type: 'info',
                                    });
                                  }}
                                  className={`p-1.5 rounded-lg ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} transition`}
                                  title={`Iniciar sesión como ${player.role === 'admin' ? 'Administrador' : 'Operador'}`}
                                >
                                  <UserCheck className="w-3.5 h-3.5 text-teal-400" />
                                </button>
                              )}

                              {/* Quick Recharge */}
                              <button
                                onClick={() => setRechargingUser(player)}
                                className={`p-1.5 rounded-lg ${isDark ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'} transition`}
                                title="Recargar Saldo"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit */}
                              <button
                                onClick={() => setEditingUser(player)}
                                className={`p-1.5 rounded-lg ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} transition`}
                                title="Editar Datos"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete */}
                              <button
                                onClick={() => setDeleteConfirmUser(player)}
                                className={`p-1.5 rounded-lg ${isDark ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-400' : 'bg-rose-50 hover:bg-rose-100 text-rose-600'} transition`}
                                title="Eliminar Usuario"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: APPEARANCE (CLARO / OSCURO)                                    */}
      {/* ========================================================================= */}
      {activeSection === 'appearance' && (
        <div className="space-y-6">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6`}>
            <div className="max-w-3xl">
              <h2 className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                <Sun className="w-5 h-5 text-amber-400" />
                Tema Visual & Modo de Apariencia
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-1`}>
                Personaliza la experiencia visual del sistema. Puedes alternar al instante entre el modo nocturno inmersivo o el modo claro de alta legibilidad para entornos iluminados.
              </p>
            </div>

            {/* Theme Selectors Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              
              {/* Dark Theme Option */}
              <div 
                onClick={() => onThemeChange('dark')}
                className={`cursor-pointer rounded-2xl p-5 border-2 transition-all relative overflow-hidden ${
                  theme === 'dark'
                    ? 'border-emerald-500 bg-slate-950 shadow-lg shadow-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/70 opacity-70 hover:opacity-100'
                }`}
              >
                {theme === 'dark' && (
                  <div className="absolute top-3 right-3 bg-emerald-500 text-slate-950 rounded-full p-1 shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-3">
                  <Moon className="w-5 h-5 text-amber-400" />
                </div>
                <div className="font-bold text-white text-base">Modo Oscuro (Dark)</div>
                <div className="text-xs text-slate-400 mt-1">
                  Estilo casino nocturno con fondo pizarra profundo (`#020617`), ideal para agencias y terminales de taquilla.
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                  <div className="w-3 h-3 rounded-full bg-slate-800"></div>
                  <span className="text-[10px] text-slate-500 font-mono ml-auto">Slate Dark 950</span>
                </div>
              </div>

              {/* Light Theme Option */}
              <div 
                onClick={() => onThemeChange('light')}
                className={`cursor-pointer rounded-2xl p-5 border-2 transition-all relative overflow-hidden ${
                  theme === 'light'
                    ? 'border-emerald-500 bg-white shadow-lg shadow-emerald-500/10'
                    : 'border-slate-300 bg-slate-50 opacity-70 hover:opacity-100'
                }`}
              >
                {theme === 'light' && (
                  <div className="absolute top-3 right-3 bg-emerald-500 text-white rounded-full p-1 shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-3">
                  <Sun className="w-5 h-5 text-amber-500" />
                </div>
                <div className="font-bold text-slate-900 text-base">Modo Claro (Light)</div>
                <div className="text-xs text-slate-600 mt-1">
                  Estilo diurno nítido con alto contraste tipográfico, bordes definidos y fondo blanco perla.
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                  <span className="text-[10px] text-slate-400 font-mono ml-auto">Clean White</span>
                </div>
              </div>

              {/* System Option */}
              <div 
                onClick={() => onThemeChange('system')}
                className={`cursor-pointer rounded-2xl p-5 border-2 transition-all relative overflow-hidden ${
                  theme === 'system'
                    ? 'border-emerald-500 bg-slate-900 shadow-lg shadow-emerald-500/10'
                    : isDark ? 'border-slate-800 bg-slate-950 opacity-70 hover:opacity-100' : 'border-slate-300 bg-white opacity-70 hover:opacity-100'
                }`}
              >
                {theme === 'system' && (
                  <div className="absolute top-3 right-3 bg-emerald-500 text-white rounded-full p-1 shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center mb-3">
                  <Laptop className="w-5 h-5 text-teal-400" />
                </div>
                <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'} text-base`}>Automático (Sistema)</div>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-1`}>
                  Se sincroniza en tiempo real con las preferencias de color del sistema operativo del navegador.
                </div>
                <div className={`mt-4 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'} flex items-center justify-between`}>
                  <span className="text-[10px] text-slate-400">Detección OS</span>
                  <span className="text-[10px] text-emerald-400 font-bold">Auto Switch</span>
                </div>
              </div>

            </div>

            {/* Additional UI Settings */}
            <div className={`mt-8 pt-6 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'} space-y-4`}>
              <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'} uppercase tracking-wider`}>
                Preferencias de Interfaz y Formato
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} flex items-center justify-between`}>
                  <div>
                    <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>Formato Horario 12 Horas (AM/PM)</div>
                    <div className="text-[11px] text-slate-400">Estandarizado en sorteos y terminales</div>
                  </div>
                  <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Activo (12h)
                  </span>
                </div>

                <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} flex items-center justify-between`}>
                  <div>
                    <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>Notificaciones de Audio en Taquilla</div>
                    <div className="text-[11px] text-slate-400">Sonidos al emitir ticket y registrar ganador</div>
                  </div>
                  <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Habilitado
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: BACKUP & RESTORE                                               */}
      {/* ========================================================================= */}
      {activeSection === 'backup' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Export Card */}
            <div 
              id="settings-backup-export-card"
              className={`${
                isDark 
                  ? 'bg-slate-900 border-slate-800' 
                  : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
              } border rounded-2xl p-6 flex flex-col justify-between transition-colors`}
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mb-4">
                  <Download className="w-6 h-6" />
                </div>
                <h3 className={`text-base sm:text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Descargar Copia de Seguridad Completa
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-1.5 leading-relaxed`}>
                  Exporta toda la base de datos de la agencia en un archivo estructurado <code>.json</code> para resguardo seguro o migración de datos.
                </p>

                <div className={`mt-4 p-3.5 rounded-xl ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} border text-xs space-y-1.5`}>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Usuarios & Jugadores:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{players.length} registros</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tickets de Apuestas:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{tickets.length} tickets</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sorteos y Resultados:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{draws.length} sorteos</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Loterías Configuradas:</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{lotteries.length} operadoras</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/80">
                <button
                  onClick={handleExportBackup}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-600/30"
                >
                  <Download className="w-4 h-4" />
                  <span>Generar & Descargar Respaldo JSON</span>
                </button>
              </div>
            </div>

            {/* Restore Card */}
            <div 
              id="settings-backup-restore-card"
              className={`${
                isDark 
                  ? 'bg-slate-900 border-slate-800' 
                  : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
              } border rounded-2xl p-6 flex flex-col justify-between transition-colors`}
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-400 border border-teal-500/30 flex items-center justify-center mb-4">
                  <Upload className="w-6 h-6" />
                </div>
                <h3 className={`text-base sm:text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Restaurar Copia de Seguridad
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-1.5 leading-relaxed`}>
                  Carga un archivo de respaldo JSON generado previamente para restablecer el estado completo del sistema (tickets, usuarios, loterías, sorteos y configuración).
                </p>

                {/* Upload Zone */}
                <div className="mt-4">
                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed ${
                      isDragging 
                        ? 'border-teal-500 bg-teal-500/15 scale-[1.01]' 
                        : isDark 
                          ? 'border-slate-700 bg-slate-950 hover:border-emerald-500' 
                          : 'border-slate-300 bg-white/70 hover:border-emerald-500'
                    } rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition text-center select-none`}
                  >
                    <Upload className={`w-7 h-7 ${isDragging ? 'text-teal-400 animate-bounce' : 'text-slate-400'} mb-2`} />
                    <span className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {selectedFileName ? 'Cambiar archivo seleccionado' : 'Haz clic para seleccionar archivo .JSON'}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      {isDragging ? '¡Suelta el archivo aquí!' : 'O arrastra y suelta tu archivo de respaldo aquí'}
                    </span>
                  </div>
                  <input
                    ref={fileInputRef}
                    id="backup-file-input"
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {/* Error message */}
                {restoreError && (
                  <div className="mt-3 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl text-xs flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{restoreError}</span>
                    </div>
                    <button 
                      onClick={() => setRestoreError('')} 
                      className="text-rose-400 hover:text-white text-xs font-bold shrink-0 ml-1"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Restore Preview Summary */}
                {restorePreview && (
                  <div className={`mt-3.5 p-4 rounded-xl border ${
                    isDark 
                      ? 'bg-slate-950/80 border-teal-500/30 text-slate-200' 
                      : 'bg-white border-teal-500/30 text-slate-800 shadow-sm'
                  } space-y-2.5`}>
                    <div className="flex items-center justify-between pb-2 border-b border-teal-500/20">
                      <div className="font-bold text-teal-600 dark:text-teal-400 flex items-center gap-1.5 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-teal-500" />
                        <span>Respaldo Válido Reconocido</span>
                      </div>
                      <button
                        onClick={handleResetFileInput}
                        className="text-slate-400 hover:text-rose-400 text-[11px] flex items-center gap-1 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Descartar</span>
                      </button>
                    </div>

                    <div className="text-[11px] space-y-1">
                      {selectedFileName && (
                        <div className="flex items-center gap-1.5 font-medium truncate">
                          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{selectedFileName}</span>
                        </div>
                      )}
                      {restorePreview.exportedAt && (
                        <div className="text-slate-500">
                          Exportado el: <span className="font-semibold text-slate-700 dark:text-slate-300">{new Date(restorePreview.exportedAt).toLocaleString('es-VE')}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                      <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-50'} text-center`}>
                        <div className="text-[10px] text-slate-400 font-semibold">Tickets</div>
                        <div className="text-xs font-black text-teal-600 dark:text-teal-400">{restorePreview.tickets?.length || 0}</div>
                      </div>
                      <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-50'} text-center`}>
                        <div className="text-[10px] text-slate-400 font-semibold">Jugadores</div>
                        <div className="text-xs font-black text-teal-600 dark:text-teal-400">{restorePreview.players?.length || 0}</div>
                      </div>
                      <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-50'} text-center`}>
                        <div className="text-[10px] text-slate-400 font-semibold">Sorteos</div>
                        <div className="text-xs font-black text-teal-600 dark:text-teal-400">{restorePreview.draws?.length || 0}</div>
                      </div>
                      <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-50'} text-center`}>
                        <div className="text-[10px] text-slate-400 font-semibold">Loterías</div>
                        <div className="text-xs font-black text-teal-600 dark:text-teal-400">{restorePreview.lotteries?.length || 0}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/80">
                <button
                  id="settings-backup-apply-restore-btn"
                  disabled={!restorePreview || isRestoring}
                  onClick={handleApplyRestore}
                  className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                    restorePreview && !isRestoring
                      ? 'bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-600/30 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
                  <span>
                    {isRestoring
                      ? 'Restaurando base de datos...'
                      : restorePreview
                      ? 'Confirmar & Restaurar Base de Datos'
                      : 'Carga un Respaldo para Restaurar'}
                  </span>
                </button>
              </div>
            </div>

          </div>

          {/* Danger Zone: Factory Reset */}
          <div 
            id="settings-danger-zone-card"
            className={`${
              isDark 
                ? 'bg-rose-950/20 border-rose-900/40' 
                : 'bg-gradient-to-r from-white via-rose-50/40 to-rose-50 border-rose-200 shadow-sm'
            } border rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors`}
          >
            <div>
              <div className={`flex flex-wrap items-center gap-2 ${isDark ? 'text-rose-400' : 'text-rose-800'} font-bold text-sm`}>
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Zona de Seguridad: Reinicio de Fábrica</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/25">
                  <Lock className="w-3 h-3" /> Clave Maestra Protegida
                </span>
              </div>
              <p className={`text-xs ${isDark ? 'text-rose-300/80' : 'text-rose-900'} mt-1.5 max-w-xl leading-relaxed`}>
                Restablece todos los tickets, usuarios y configuraciones a su estado inicial predeterminado. Requiere obligatoriamente autorización con clave maestra.
              </p>
            </div>
            <button
              id="settings-danger-zone-reset-btn"
              onClick={() => {
                setResetMasterKeyInput('');
                setResetMasterKeyError('');
                setShowResetMasterKey(false);
                setShowResetConfirmModal(true);
              }}
              className={`${
                isDark 
                  ? 'bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border-rose-600/40' 
                  : 'bg-rose-100 hover:bg-rose-200 text-rose-800 hover:text-rose-950 border-rose-300 font-bold shadow-sm'
              } border px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar a Fábrica</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 4: HISTORY & AUDIT TRAIL                                          */}
      {/* ========================================================================= */}
      {activeSection === 'history' && (
        <div className="space-y-6">
          
          {/* History Control Header */}
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3`}>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              
              {/* Search History */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar en historial..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 pl-10 pr-4 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Category Filter */}
              <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'apuesta', label: 'Apuestas' },
                  { id: 'sorteo', label: 'Sorteos' },
                  { id: 'usuario', label: 'Usuarios' },
                  { id: 'ajuste', label: 'Ajustes' },
                  { id: 'banca', label: 'Banca' },
                  { id: 'sistema', label: 'Sistema' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setHistoryCategoryFilter(cat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                      historyCategoryFilter === cat.id
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : isDark 
                          ? 'bg-slate-800 text-slate-400 hover:text-white' 
                          : 'bg-slate-100 text-slate-700 hover:text-slate-950 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={() => setShowAddLogModal(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Nota</span>
              </button>
            </div>
          </div>

          {/* History Timeline / Table */}
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} border rounded-2xl overflow-hidden`}>
            <div className={`p-4 border-b ${isDark ? 'border-slate-800/80' : 'border-slate-200'} flex items-center justify-between`}>
              <h3 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                <Clock className="w-4 h-4 text-emerald-500" />
                Línea de Tiempo de Eventos & Transacciones ({filteredHistory.length})
              </h3>
              <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Orden cronológico reciente</span>
            </div>

            <div className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200'}`}>
              {filteredHistory.length === 0 ? (
                <div className={`py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-600'} text-xs font-medium`}>
                  No hay registros de historial para mostrar con los filtros aplicados.
                </div>
              ) : (
                filteredHistory.map((log) => {
                  const getCategoryBadge = (cat: string) => {
                    switch (cat) {
                      case 'apuesta':
                        return isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-800 border-emerald-300';
                      case 'sorteo':
                        return isDark ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' : 'bg-purple-50 text-purple-800 border-purple-300';
                      case 'usuario':
                        return isDark ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' : 'bg-blue-50 text-blue-800 border-blue-300';
                      case 'ajuste':
                        return isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-800 border-amber-300';
                      case 'banca':
                        return isDark ? 'bg-teal-500/20 text-teal-300 border-teal-500/30' : 'bg-teal-50 text-teal-800 border-teal-300';
                      default:
                        return isDark ? 'bg-slate-700/40 text-slate-300 border-slate-600/40' : 'bg-slate-100 text-slate-800 border-slate-300';
                    }
                  };

                  return (
                    <div key={log.id} className={`p-4 ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'} transition flex items-start justify-between gap-4`}>
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 w-2 h-2 rounded-full ${
                          log.type === 'success' ? 'bg-emerald-400 ring-4 ring-emerald-500/20' :
                          log.type === 'warning' ? 'bg-amber-400 ring-4 ring-amber-500/20' :
                          log.type === 'error' ? 'bg-rose-400 ring-4 ring-rose-500/20' :
                          'bg-blue-400 ring-4 ring-blue-500/20'
                        } shrink-0`} />

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[10px] uppercase font-extrabold px-2 py-0.2 rounded border ${getCategoryBadge(log.category)}`}>
                              {log.category}
                            </span>
                            <span className={`text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{log.title}</span>
                          </div>

                          <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-800 font-normal'} mt-1`}>
                            {log.description}
                          </p>

                          <div className={`flex items-center gap-3 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'} mt-2`}>
                            {log.user && <span>👤 Responsable: <strong className={isDark ? 'text-slate-200' : 'text-slate-900 font-bold'}>{log.user}</strong></span>}
                            {log.amount !== undefined && (
                              <span className={`${isDark ? 'text-emerald-400' : 'text-emerald-700'} font-bold`}>
                                Monto: Bs. {log.amount.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={`text-right shrink-0 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'} font-mono`}>
                        {new Date(log.timestamp).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
                        <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                          {new Date(log.timestamp).toLocaleDateString('es-VE')}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 5: WHATSAPP CONFIGURATION & PHONE LINKING                         */}
      {/* ========================================================================= */}
      {activeSection === 'whatsapp' && (
        <div id="settings-whatsapp-section" className="space-y-6">

          {/* Feedback Toast Banner */}
          {waSaveFeedback && (
            <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 p-4 rounded-xl flex items-center justify-between gap-3 animate-fade-in shadow-lg">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{waSaveFeedback}</span>
              </div>
              <button 
                type="button" 
                onClick={() => setWaSaveFeedback('')} 
                className="text-emerald-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Ping Success Banner */}
          {testPingState === 'success' && (
            <div className="bg-blue-500/15 border border-blue-500/40 text-blue-400 p-4 rounded-xl flex items-center justify-between gap-3 animate-fade-in shadow-lg">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <CheckCheck className="w-5 h-5 text-blue-400 shrink-0" />
                <span>
                  ¡Mensaje de prueba (Ping) entregado exitosamente al teléfono <strong>{waConfig.phoneNumber}</strong>! Conexión bidireccional activa.
                </span>
              </div>
              <button 
                type="button" 
                onClick={() => setTestPingState('idle')} 
                className="text-blue-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Card 1: Principal Phone Binding & Live Status */}
          <div className={`${
            isDark 
              ? 'bg-slate-900 border-slate-800' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-2xl p-5 sm:p-6 transition-colors`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              
              {/* Left: Phone & Identity */}
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20 shrink-0">
                  <div className={`w-full h-full ${isDark ? 'bg-slate-950' : 'bg-white'} rounded-2xl flex items-center justify-center`}>
                    <Smartphone className="w-7 h-7 text-emerald-500" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className={`text-lg sm:text-xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Línea WhatsApp del Sistema
                    </h2>
                    
                    {waConfig.status === 'connected' ? (
                      <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>Vinculado & En Línea</span>
                      </span>
                    ) : (
                      <span className="bg-rose-500/10 border border-rose-500/30 text-rose-500 text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                        <span>Desvinculado / Desconectado</span>
                      </span>
                    )}

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-[#effbf5] text-[#10b981]'}`}>
                      ID: {waConfig.instanceId}
                    </span>
                  </div>

                  {/* Phone Number Display */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${isDark ? 'text-emerald-400' : 'text-[#10b981]'}`}>
                      {waConfig.phoneNumber}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-md font-extrabold ${
                      waConfig.phoneNumber.includes('412') ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30' :
                      waConfig.phoneNumber.includes('414') || waConfig.phoneNumber.includes('424') ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30' :
                      'bg-slate-700/30 text-slate-300'
                    }`}>
                      {waConfig.phoneNumber.includes('412') ? 'Digitel' : 
                       waConfig.phoneNumber.includes('414') || waConfig.phoneNumber.includes('424') ? 'Movistar' : 
                       waConfig.phoneNumber.includes('416') || waConfig.phoneNumber.includes('426') ? 'Movilnet' : 'WhatsApp'}
                    </span>
                  </div>

                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 flex items-center gap-1.5`}>
                    <span>Agencia: <strong>{waConfig.businessName}</strong></span>
                    <span>&bull;</span>
                    <span>Operador: <strong>{waConfig.operatorName}</strong></span>
                    <span>&bull;</span>
                    <span className="hidden sm:inline">Vinculado el: {waConfig.linkedAt}</span>
                  </p>
                </div>
              </div>

              {/* Right: Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowLinkPhoneModal(true)}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm ${
                    isDark 
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20' 
                      : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-[#10b981]/25'
                  }`}
                  title="Cambiar o vincular un nuevo número telefónico"
                >
                  <Link className="w-4 h-4" />
                  <span>Vincular / Cambiar Teléfono</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      : 'bg-[#effbf5] hover:bg-[#d1fae5] text-[#10b981] border-[#a7f3d0]'
                  }`}
                  title="Ver código QR para escanear con la app WhatsApp en el teléfono"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Código QR / Dispositivos</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendTestPing}
                  disabled={testPingState === 'sending'}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
                    testPingState === 'sending'
                      ? 'opacity-60 cursor-not-allowed bg-slate-800 text-slate-400'
                      : isDark
                      ? 'bg-slate-950 hover:bg-slate-800 text-teal-400 border-teal-500/30'
                      : 'bg-[#f5f7fb] hover:bg-[#eef2f9] text-[#182238] border-[#e8ecf4]'
                  }`}
                  title="Enviar ping de prueba al teléfono vinculado"
                >
                  {testPingState === 'sending' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-emerald-500" />
                      <span>Probar Conexión</span>
                    </>
                  )}
                </button>

                {waConfig.status === 'connected' ? (
                  <button
                    type="button"
                    onClick={handleDisconnectWhatsApp}
                    className="px-3 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                    title="Desvincular temporalmente este número"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    <span>Desvincular</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      saveWhatsAppConfig({ ...waConfig, status: 'connected', linkedAt: new Date().toLocaleString('es-VE') }, 'Línea WhatsApp Reconectada');
                    }}
                    className="px-3 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Reconectar</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 2-Column Grid: Game Rules & Time Synchronization */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Left Column: Sincronización Horaria y Reglas con Lotto Activo */}
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-5 sm:p-6 space-y-5 transition-colors`}>
              <div className="flex items-center justify-between border-b pb-4 border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center font-bold">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Sincronización Horaria & Lotto Activo
                    </h3>
                    <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      Apertura y cierre automático para apuestas recibidas por WhatsApp
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSyncLottoActivoTimes}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 transition flex items-center gap-1.5"
                  title="Sincronizar automáticamente con el primer y último sorteo de Lotto Activo"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Auto-Sincronizar</span>
                </button>
              </div>

              {/* Time inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                    Hora de Apertura de Polla (Tarde/Noche)
                  </label>
                  <input
                    type="text"
                    value={waConfig.openingTime}
                    onChange={(e) => setWaConfig({ ...waConfig, openingTime: e.target.value })}
                    placeholder="07:00 PM"
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                  />
                  <p className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} mt-1`}>
                    Sincronizado con último sorteo de la tarde de Lotto Activo.
                  </p>
                </div>

                <div>
                  <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                    Hora de Cierre de Polla (Mañana)
                  </label>
                  <input
                    type="text"
                    value={waConfig.closingTime}
                    onChange={(e) => setWaConfig({ ...waConfig, closingTime: e.target.value })}
                    placeholder="09:00 AM"
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                  />
                  <p className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} mt-1`}>
                    Sincronizado con el primer sorteo matutino de Lotto Activo.
                  </p>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Máximo de Animalitos Permitidos por Jugada
                </label>
                <input
                  type="number"
                  min="2"
                  max="36"
                  value={waConfig.maxAnimalitosPerBet}
                  onChange={(e) => setWaConfig({ ...waConfig, maxAnimalitosPerBet: Number(e.target.value) })}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                />
                <p className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} mt-1`}>
                  Rechaza apuestas por WhatsApp que superen este número de pronósticos (ej: 10).
                </p>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2">
                <label className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={waConfig.rejectOutsideSchedule}
                    onChange={(e) => setWaConfig({ ...waConfig, rejectOutsideSchedule: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <div>
                    <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Bloqueo Estricto Fuera de Horario
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      El agente de WhatsApp rechazará automáticamente cualquier jugada enviada cuando la jornada de Lotto Activo esté en curso.
                    </div>
                  </div>
                </label>

                <label className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={waConfig.enforceAscendingOrder}
                    onChange={(e) => setWaConfig({ ...waConfig, enforceAscendingOrder: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <div>
                    <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Validar Orden Numérico Ascendente
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      Exige que los animalitos vengan ordenados de menor a mayor (ej: 04, 10, 15, 23, 30) para evitar duplicados y errores.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Right Column: Automatizaciones & Mensajes */}
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-2xl p-5 sm:p-6 space-y-5 transition-colors`}>
              <div className="flex items-center gap-2.5 border-b pb-4 border-slate-800/80">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center font-bold">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    Automatizaciones & Mensajería IA
                  </h3>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Comportamiento del bot, confirmación de tickets y notificaciones
                  </p>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3">
                <label className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={waConfig.autoAgentEnabled}
                    onChange={(e) => setWaConfig({ ...waConfig, autoAgentEnabled: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <div>
                    <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Aceptar y Procesar Apuestas por WhatsApp
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      Genera boletos oficiales y descuenta el saldo del jugador registrado automáticamente al recibir el mensaje.
                    </div>
                  </div>
                </label>

                <label className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={waConfig.notifyResults}
                    onChange={(e) => setWaConfig({ ...waConfig, notifyResults: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <div>
                    <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Difusión de Resultados a Grupos
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      Envía automáticamente el animalito ganador oficial a los grupos VIP de WhatsApp al completarse el sorteo.
                    </div>
                  </div>
                </label>

                <label className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={waConfig.notifyWinners}
                    onChange={(e) => setWaConfig({ ...waConfig, notifyWinners: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <div>
                    <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                      Notificación Directa a Ganadores
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                      Escribe directamente por WhatsApp al jugador ganador con el monto acreditado a su cuenta.
                    </div>
                  </div>
                </label>
              </div>

              {/* Editable Welcome Message */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Mensaje de Bienvenida & Formato de Apuesta
                </label>
                <textarea
                  rows={2}
                  value={waConfig.welcomeMessage}
                  onChange={(e) => setWaConfig({ ...waConfig, welcomeMessage: e.target.value })}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-medium focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Support Phone */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Teléfono de Soporte / Atención al Cliente
                </label>
                <input
                  type="text"
                  value={waConfig.supportPhone}
                  onChange={(e) => setWaConfig({ ...waConfig, supportPhone: e.target.value })}
                  placeholder="+58 414-789-0011"
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                />
              </div>

            </div>
          </div>

          {/* Card 2.5: WhatsApp VIP Groups Management & Winner Percentage Allocation */}
          <div 
            id="settings-whatsapp-vip-groups-section"
            className={`${
              isDark 
                ? 'bg-slate-900 border-slate-800' 
                : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
            } border rounded-2xl p-5 sm:p-6 space-y-6 transition-colors`}
          >
            {/* Header with Title and Add Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 border-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-lg shadow-amber-500/20 shrink-0">
                  <div className={`w-full h-full ${isDark ? 'bg-slate-950' : 'bg-slate-900'} rounded-[14px] flex items-center justify-center text-amber-400`}>
                    <Crown className="w-5 h-5" />
                  </div>
                </div>
                <div>
                  <h3 className={`text-base sm:text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'} flex items-center gap-2`}>
                    <span>Administración de Grupos VIP de WhatsApp</span>
                    <span className="text-[10px] uppercase font-extrabold bg-amber-500/15 border border-amber-500/30 text-amber-400 px-2.5 py-0.5 rounded-full">
                      {(waConfig.vipGroups || []).length} Grupos Configurados
                    </span>
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Administre sus comunidades VIP de difusión y configure los porcentajes de repartición del pote asignados al 1er Lugar y 2do Lugar para cada grupo.
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="btn-add-whatsapp-vip-group"
                onClick={handleOpenCreateVipGroup}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 ${
                  isDark
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/25'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Grupo VIP</span>
              </button>
            </div>

            {/* List of VIP Groups */}
            <div className="space-y-4">
              {(!waConfig.vipGroups || waConfig.vipGroups.length === 0) ? (
                <div className={`text-center py-8 px-4 rounded-xl border border-dashed ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
                  <Crown className="w-8 h-8 mx-auto mb-2 opacity-50 text-amber-400" />
                  <p className="text-xs font-bold">No hay grupos VIP registrados</p>
                  <p className="text-[11px] mt-0.5">Haga clic en "Agregar Grupo VIP" para dar de alta su primera comunidad de WhatsApp.</p>
                </div>
              ) : (
                waConfig.vipGroups.map((group: WhatsAppVipGroup) => {
                  const firstPct = Number(group.firstPlacePercentage) || 0;
                  const secondPct = Number(group.secondPlacePercentage) || 0;
                  const totalPct = firstPct + secondPct;
                  const isInvalidPct = totalPct !== 100;

                  return (
                    <div
                      key={group.id}
                      className={`border rounded-2xl p-4 sm:p-5 space-y-4 transition-all ${
                        isDark
                          ? 'bg-slate-950/70 border-slate-800'
                          : 'bg-[#f8fafc] border-[#e8ecf4] shadow-sm'
                      }`}
                    >
                      {/* Top Bar of Group */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-slate-800/60">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
                          <h4 className={`text-sm sm:text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                            {group.name}
                          </h4>

                          <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                            group.isActive 
                              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${group.isActive ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
                            <span>{group.isActive ? 'Difusión Activa' : 'Inactivo'}</span>
                          </span>

                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                            isDark ? 'bg-slate-800 text-slate-300' : 'bg-[#eef2f9] text-[#182238]'
                          }`}>
                            <Users className="w-3 h-3 text-amber-400" />
                            <span>{group.memberCount} Miembros</span>
                          </span>
                        </div>

                        {/* Right Action buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleVipGroupActive(group.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                              group.isActive
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                            }`}
                          >
                            {group.isActive ? 'Desactivar' : 'Activar'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditVipGroup(group)}
                            className={`p-1.5 rounded-lg border transition ${
                              isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                            title="Editar Datos del Grupo"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteVipGroup(group.id)}
                            className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition"
                            title="Eliminar Grupo VIP"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Group Description */}
                      {group.description && (
                        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                          {group.description}
                        </p>
                      )}

                      {/* Configuración Porcentual de Ganadores (1er y 2do Lugar) */}
                      <div className={`p-4 rounded-xl border ${
                        isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-[#e2e8f0]'
                      } space-y-3.5`}>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                              Porcentajes de Ganadores (Pote del Grupo)
                            </span>
                          </div>
                          
                          <span className={`text-[11px] font-bold ${isInvalidPct ? 'text-rose-400 font-extrabold' : 'text-emerald-400'}`}>
                            Suma Total: {totalPct}% {isInvalidPct && '⚠️ Debe sumar 100%'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* 1er Lugar % */}
                          <div>
                            <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1 flex items-center justify-between`}>
                              <span className="flex items-center gap-1.5">
                                <span>🥇</span>
                                <span>Porcentaje 1er Lugar (Primer Puesto)</span>
                              </span>
                              <span className="text-amber-400 font-extrabold">{firstPct}%</span>
                            </label>
                            <div className="relative flex items-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={firstPct}
                                onChange={(e) => handleUpdateGroupPercentageInline(group.id, 'first', Number(e.target.value))}
                                className={`w-full ${
                                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'
                                } border rounded-xl py-2 pl-3 pr-8 text-xs font-black focus:outline-none focus:border-amber-400`}
                              />
                              <span className="absolute right-3 text-xs font-extrabold text-slate-400">%</span>
                            </div>
                          </div>

                          {/* 2do Lugar % */}
                          <div>
                            <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1 flex items-center justify-between`}>
                              <span className="flex items-center gap-1.5">
                                <span>🥈</span>
                                <span>Porcentaje 2do Lugar (Segundo Puesto)</span>
                              </span>
                              <span className="text-purple-400 font-extrabold">{secondPct}%</span>
                            </label>
                            <div className="relative flex items-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={secondPct}
                                onChange={(e) => handleUpdateGroupPercentageInline(group.id, 'second', Number(e.target.value))}
                                className={`w-full ${
                                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'
                                } border rounded-xl py-2 pl-3 pr-8 text-xs font-black focus:outline-none focus:border-purple-400`}
                              />
                              <span className="absolute right-3 text-xs font-extrabold text-slate-400">%</span>
                            </div>
                          </div>
                        </div>

                        {/* Visual Percentage Distribution Progress Bar */}
                        <div>
                          <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex p-0.5 border border-slate-700">
                            <div
                              style={{ width: `${Math.min(100, Math.max(0, firstPct))}%` }}
                              className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-l-full transition-all duration-300"
                              title={`🥇 1er Lugar: ${firstPct}%`}
                            />
                            <div
                              style={{ width: `${Math.min(100, Math.max(0, secondPct))}%` }}
                              className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-r-full transition-all duration-300"
                              title={`🥈 2do Lugar: ${secondPct}%`}
                            />
                          </div>

                          <div className="flex justify-between items-center text-[10px] font-bold mt-1.5">
                            <span className="text-amber-400 flex items-center gap-1">
                              🥇 1er Lugar: <strong>{firstPct}%</strong> <span className="text-slate-400 hidden sm:inline">(Ej. Bs. {firstPct * 10} de Bs. 1,000)</span>
                            </span>
                            <span className="text-purple-400 flex items-center gap-1">
                              🥈 2do Lugar: <strong>{secondPct}%</strong> <span className="text-slate-400 hidden sm:inline">(Ej. Bs. {secondPct * 10} de Bs. 1,000)</span>
                            </span>
                          </div>
                        </div>

                        {/* Alert if sum != 100% */}
                        {isInvalidPct && (
                          <div className="bg-rose-500/15 border border-rose-500/30 text-rose-400 p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 animate-pulse">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                            <span>La suma del 1er Lugar ({firstPct}%) y 2do Lugar ({secondPct}%) es {totalPct}%. La repartición debe sumar exactamente 100%.</span>
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Note & Save Button for VIP Groups */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Los porcentajes de 1er y 2do lugar se aplicarán automáticamente al calcular la repartición del premio en los sorteos diarios.
              </p>

              <button
                type="button"
                onClick={() => saveWhatsAppConfig(waConfig, 'Porcentajes de Grupos VIP Guardados')}
                className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg ${
                  isDark
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/25'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Guardar Grupos VIP & Porcentajes</span>
              </button>
            </div>
          </div>

          {/* Card 3: Gateway & Webhook Technical Setup */}
          <div className={`${
            isDark 
              ? 'bg-slate-900 border-slate-800' 
              : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
          } border rounded-2xl p-5 sm:p-6 space-y-5 transition-colors`}>
            <div className={`flex items-center justify-between border-b pb-4 ${isDark ? 'border-slate-800/80' : 'border-[#e8ecf4]'}`}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center font-bold">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    Pasarela de Conexión & Webhooks (Meta / Baileys)
                  </h3>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Configuración de API y endpoint para recepción en tiempo real
                  </p>
                </div>
              </div>

              {/* Gateway pill selector */}
              <div 
                id="settings-whatsapp-gateway-selector"
                className={`flex items-center gap-1.5 p-1 rounded-xl border ${
                  isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-[#f0f2f8] border-[#e2e8f0]'
                }`}
              >
                {(['cloud_api', 'baileys', 'simulated'] as const).map((prov) => (
                  <button
                    key={prov}
                    id={`wa-gateway-provider-${prov}`}
                    type="button"
                    onClick={() => setWaConfig({ ...waConfig, gatewayProvider: prov })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      waConfig.gatewayProvider === prov
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : isDark
                        ? 'text-slate-400 hover:text-white'
                        : 'text-slate-700 hover:text-slate-900 hover:bg-white/80'
                    }`}
                  >
                    {prov === 'cloud_api' ? 'Meta Cloud API' : prov === 'baileys' ? 'Baileys Multi-Device' : 'Simulador'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Webhook URL */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Webhook URL (Recepción de Mensajes Entrantes)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={waConfig.webhookUrl}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(waConfig.webhookUrl);
                      setCopiedWebhook(true);
                      setTimeout(() => setCopiedWebhook(false), 2500);
                    }}
                    className={`p-2 rounded-xl border transition shrink-0 ${
                      copiedWebhook 
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                        : isDark ? 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white' : 'bg-[#eef2f9] text-[#182238] border-[#e8ecf4]'
                    }`}
                    title="Copiar URL del Webhook"
                  >
                    {copiedWebhook ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Secret Token */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Token Secreto de Verificación
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={waConfig.webhookSecret}
                    onChange={(e) => setWaConfig({ ...waConfig, webhookSecret: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(waConfig.webhookSecret);
                      setCopiedPairingCode(true);
                      setTimeout(() => setCopiedPairingCode(false), 2500);
                    }}
                    className={`p-2 rounded-xl border transition shrink-0 ${
                      copiedPairingCode 
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                        : isDark ? 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white' : 'bg-[#eef2f9] text-[#182238] border-[#e8ecf4]'
                    }`}
                    title="Copiar Token Secreto"
                  >
                    {copiedPairingCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Save Action */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-800/80">
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Los cambios se guardan localmente y se sincronizan con el módulo de Agente WhatsApp.
              </p>

              <button
                type="button"
                onClick={() => saveWhatsAppConfig(waConfig, 'Configuración General de WhatsApp Guardada')}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg ${
                  isDark
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                    : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-[#10b981]/25'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Guardar Todas las Configuraciones</span>
              </button>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ADD USER                                                         */}
      {/* ========================================================================= */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-in`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                <Plus className="w-5 h-5 text-emerald-400" />
                Registrar Nuevo Usuario
              </h3>
              <button
                onClick={() => setShowAddUserModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Roberto Alfonzo"
                  value={newUserData.name}
                  onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Teléfono / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    placeholder="+58 412-1234567"
                    value={newUserData.phone}
                    onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Cédula de Identidad</label>
                  <input
                    type="text"
                    placeholder="V-25.123.456"
                    value={newUserData.cedula}
                    onChange={(e) => setNewUserData({ ...newUserData, cedula: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Banco / Pago Móvil</label>
                  <input
                    type="text"
                    placeholder="Banesco / BDV"
                    value={newUserData.bankName}
                    onChange={(e) => setNewUserData({ ...newUserData, bankName: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Código Bancario</label>
                  <input
                    type="text"
                    placeholder="0134"
                    value={newUserData.bankCode}
                    onChange={(e) => setNewUserData({ ...newUserData, bankCode: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Saldo Inicial (Bs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={newUserData.initialBalance}
                    onChange={(e) => setNewUserData({ ...newUserData, initialBalance: Number(e.target.value) })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-bold text-emerald-400 focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>Rol en Sistema</label>
                  <select
                    id="settings-add-user-role-select"
                    value={newUserData.role}
                    onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value as 'user' | 'operator' | 'admin' })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  >
                    <option value="user">Jugador (Estándar)</option>
                    <option value="operator">Operador (Taquilla & Operación del Sistema)</option>
                    <option value="admin">Administrador (Control Total)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Límite de Apuestas Diarias (Máx. Por Día)</span>
                  <span className="text-[10px] text-amber-400 font-bold">Por defecto: 15 / día</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={newUserData.dailyBetLimit}
                  onChange={(e) => setNewUserData({ ...newUserData, dailyBetLimit: Math.max(1, Number(e.target.value)) })}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-extrabold text-amber-400 focus:outline-none focus:border-amber-500`}
                />
              </div>

              {(newUserData.role === 'admin' || newUserData.role === 'operator') && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 animate-fade-in">
                  <label className="block text-xs font-bold text-amber-400 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                      <span>Clave de Acceso al Sistema *</span>
                    </span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 font-extrabold px-2 py-0.5 rounded-full uppercase border border-amber-500/30">
                      {newUserData.role === 'admin' ? 'Administrador' : 'Operador'}
                    </span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Ej: ClaveAcceso2026*"
                    value={newUserData.systemPassword}
                    onChange={(e) => setNewUserData({ ...newUserData, systemPassword: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-amber-500/50 text-white placeholder:text-slate-600' : 'bg-white border-amber-500/50 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-mono font-bold focus:outline-none focus:border-amber-400`}
                  />
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Clave personal requerida para autorizaciones y operaciones clave del rol de {newUserData.role === 'admin' ? 'Administrador' : 'Operador'}.
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2.5 rounded-xl font-semibold text-xs transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Guardar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT USER                                                        */}
      {/* ========================================================================= */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-in`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                <Edit className="w-5 h-5 text-teal-400" />
                Editar Datos de Usuario
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Teléfono</label>
                  <input
                    type="text"
                    required
                    value={editingUser.phone}
                    onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Cédula</label>
                  <input
                    type="text"
                    value={editingUser.cedula || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, cedula: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Banco Pago Móvil</label>
                  <input
                    type="text"
                    value={editingUser.bankName || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, bankName: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Código Banco</label>
                  <input
                    type="text"
                    value={editingUser.bankCode || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, bankCode: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Saldo Billetera (Bs.)</label>
                  <input
                    type="number"
                    step="1"
                    value={editingUser.balance}
                    onChange={(e) => setEditingUser({ ...editingUser, balance: Number(e.target.value) })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-bold text-emerald-400 focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>Rol</label>
                  <select
                    id="settings-edit-user-role-select"
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as 'user' | 'operator' | 'admin' })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                  >
                    <option value="user">Jugador (Estándar)</option>
                    <option value="operator">Operador (Taquilla & Operación del Sistema)</option>
                    <option value="admin">Administrador (Control Total)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Límite de Apuestas Diarias</span>
                  <span className="text-[10px] text-amber-400 font-bold">Máximo por día (Predeterminado: 15)</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={editingUser.dailyBetLimit ?? 15}
                  onChange={(e) => setEditingUser({ ...editingUser, dailyBetLimit: Math.max(1, Number(e.target.value)) })}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-extrabold text-amber-400 focus:outline-none focus:border-amber-500`}
                />
              </div>

              {(editingUser.role === 'admin' || editingUser.role === 'operator') && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 animate-fade-in">
                  <label className="block text-xs font-bold text-amber-400 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                      <span>Clave de Acceso al Sistema</span>
                    </span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 font-extrabold px-2 py-0.5 rounded-full uppercase border border-amber-500/30">
                      {editingUser.role === 'admin' ? 'Administrador' : 'Operador'}
                    </span>
                  </label>
                  <input
                    type="password"
                    placeholder="Ingresa nueva clave para actualizar..."
                    value={editingUser.systemPassword || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, systemPassword: e.target.value })}
                    className={`w-full ${isDark ? 'bg-slate-950 border-amber-500/50 text-white placeholder:text-slate-600' : 'bg-white border-amber-500/50 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-mono font-bold focus:outline-none focus:border-amber-400`}
                  />
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Clave personal de autorización de operaciones de {editingUser.role === 'admin' ? 'Administrador' : 'Operador'}.
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2.5 rounded-xl font-semibold text-xs transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-teal-600 hover:bg-teal-500 text-white py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-teal-600/30 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Actualizar Datos
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: QUICK RECHARGE USER                                              */}
      {/* ========================================================================= */}
      {rechargingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-in`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                <Wallet className="w-5 h-5 text-emerald-400" />
                Abonar Saldo a Jugador
              </h3>
              <button
                onClick={() => setRechargingUser(null)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs mb-4">
              <div className="flex justify-between text-slate-400">
                <span>Beneficiario:</span>
                <span className="font-bold text-white">{rechargingUser.name}</span>
              </div>
              <div className="flex justify-between text-slate-400 mt-1">
                <span>Saldo Actual:</span>
                <span className="font-bold text-emerald-400">Bs. {rechargingUser.balance.toFixed(2)}</span>
              </div>
            </div>

            <form onSubmit={handleProcessRecharge} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Monto a Abonar (Bs.)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(Number(e.target.value))}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2.5 px-3 text-base font-bold text-emerald-400 focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Quick Presets */}
              <div className="grid grid-cols-4 gap-2">
                {[50, 100, 250, 500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setRechargeAmount(amt)}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      rechargeAmount === amt
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    +Bs. {amt}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Concepto / Motivo</label>
                <input
                  type="text"
                  value={rechargeNote}
                  onChange={(e) => setRechargeNote(e.target.value)}
                  placeholder="Ej: Pago Móvil BDV / Efectivo en Taquilla"
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRechargingUser(null)}
                  className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2.5 rounded-xl font-semibold text-xs transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Confirmar Abono
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: DELETE USER CONFIRM                                              */}
      {/* ========================================================================= */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6 w-full max-w-sm shadow-2xl text-center`}>
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>¿Eliminar Usuario?</h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} mt-1.5`}>
              ¿Estás seguro de que deseas eliminar a <strong>{deleteConfirmUser.name}</strong>? Se borrará su registro de taquilla.
            </p>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setDeleteConfirmUser(null)}
                className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-xl text-xs font-semibold transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDeleteUser}
                className="w-1/2 bg-rose-600 hover:bg-rose-500 text-white py-2 rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: FACTORY RESET CONFIRM WITH MASTER KEY                            */}
      {/* ========================================================================= */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div 
            id="factory-reset-modal"
            className={`${isDark ? 'bg-slate-900 border-rose-800/80 text-white' : 'bg-white border-rose-200 text-slate-900 shadow-2xl'} border rounded-2xl p-6 w-full max-w-md animate-scale-in text-center`}
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-500 border border-rose-500/30 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-rose-500" />
            </div>
            <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
              ¿Confirmar Reinicio de Fábrica?
            </h3>
            <p className={`text-xs ${isDark ? 'text-rose-300/80' : 'text-rose-800/90'} mt-1.5 leading-relaxed`}>
              Esta acción borrará todas las apuestas registradas, usuarios creados y configuraciones, restableciendo la agencia a sus valores de fábrica.
            </p>

            <form onSubmit={handleFactoryReset} className="mt-5 text-left space-y-3">
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1.5 flex items-center justify-between`}>
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-rose-500" />
                    Clave Maestra de Autorización *
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">Requerida</span>
                </label>
                <div className="relative">
                  <input
                    id="factory-reset-master-key-input"
                    type={showResetMasterKey ? 'text' : 'password'}
                    autoFocus
                    required
                    placeholder="Ingresa la clave maestra..."
                    value={resetMasterKeyInput}
                    onChange={(e) => {
                      setResetMasterKeyInput(e.target.value);
                      if (resetMasterKeyError) setResetMasterKeyError('');
                    }}
                    className={`w-full ${
                      resetMasterKeyError 
                        ? 'border-rose-500 ring-2 ring-rose-500/20' 
                        : isDark ? 'border-slate-700 focus:border-rose-500' : 'border-slate-300 focus:border-rose-500'
                    } ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'} border rounded-xl py-2.5 pl-3.5 pr-10 text-xs font-mono font-bold focus:outline-none transition`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetMasterKey(!showResetMasterKey)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 transition"
                    title={showResetMasterKey ? 'Ocultar clave' : 'Mostrar clave'}
                  >
                    {showResetMasterKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {resetMasterKeyError && (
                  <div className="mt-2 p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg text-xs flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{resetMasterKeyError}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-3">
                <button
                  type="button"
                  id="factory-reset-cancel-btn"
                  onClick={() => {
                    setShowResetConfirmModal(false);
                    setResetMasterKeyInput('');
                    setResetMasterKeyError('');
                  }}
                  className={`w-1/2 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} py-2.5 rounded-xl text-xs font-bold transition`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="factory-reset-confirm-btn"
                  disabled={!resetMasterKeyInput.trim()}
                  className={`w-1/2 ${
                    resetMasterKeyInput.trim()
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/40 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  } py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Validar & Reiniciar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: ADD MANUAL AUDIT LOG                                             */}
      {/* ========================================================================= */}
      {showAddLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-in`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
                <History className="w-5 h-5 text-emerald-400" />
                Registrar Nota de Auditoría
              </h3>
              <button
                onClick={() => setShowAddLogModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManualLog} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Título del Evento *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Cierre de caja de turno de la mañana"
                  value={newLogTitle}
                  onChange={(e) => setNewLogTitle(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Categoría</label>
                <select
                  value={newLogCategory}
                  onChange={(e) => setNewLogCategory(e.target.value as any)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                >
                  <option value="ajuste">Ajuste de Sistema</option>
                  <option value="usuario">Usuario / Taquilla</option>
                  <option value="apuesta">Apuesta / Sorteo</option>
                  <option value="banca">Banca / Pote</option>
                  <option value="sistema">Sistema General</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Detalle / Observaciones</label>
                <textarea
                  rows={3}
                  placeholder="Escribe los detalles o justificación de esta acción..."
                  value={newLogDesc}
                  onChange={(e) => setNewLogDesc(e.target.value)}
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddLogModal(false)}
                  className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2.5 rounded-xl font-semibold text-xs transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Guardar Nota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: LINK / CHANGE WHATSAPP PHONE                                       */}
      {/* ========================================================================= */}
      {showLinkPhoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-2xl'} border rounded-2xl p-6 w-full max-w-lg animate-scale-in`}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-500">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base sm:text-lg font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    Vincular Teléfono WhatsApp
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Configura la línea que manejará la atención y recepción de jugadas
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLinkPhoneModal(false)}
                className={`p-1.5 rounded-lg ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'} transition font-bold`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmLinkPhone} className="space-y-4">
              {/* Country / Carrier Prefix & Number */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Número de Teléfono WhatsApp *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={linkPhonePrefix}
                    onChange={(e) => setLinkPhonePrefix(e.target.value)}
                    className={`sm:col-span-1 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2.5 px-3 text-xs font-bold focus:outline-none focus:border-emerald-500`}
                  >
                    <option value="+58 412">+58 412 (Digitel)</option>
                    <option value="+58 414">+58 414 (Movistar)</option>
                    <option value="+58 424">+58 424 (Movistar)</option>
                    <option value="+58 416">+58 416 (Movilnet)</option>
                    <option value="+58 426">+58 426 (Movilnet)</option>
                    <option value="+58">+58 (Venezuela)</option>
                    <option value="+1">+1 (EE.UU / Int)</option>
                    <option value="+57">+57 (Colombia)</option>
                    <option value="+34">+34 (España)</option>
                  </select>

                  <input
                    type="text"
                    required
                    value={linkPhoneNumber}
                    onChange={(e) => setLinkPhoneNumber(e.target.value)}
                    placeholder="555-8899"
                    className={`sm:col-span-2 ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2.5 px-3 text-xs font-mono font-bold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
                <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1`}>
                  Resultado completo: <strong>{linkPhonePrefix} {linkPhoneNumber}</strong>
                </p>
              </div>

              {/* Agency / Business Name */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Nombre Público de la Agencia / Taquilla
                </label>
                <input
                  type="text"
                  required
                  value={linkBusinessName}
                  onChange={(e) => setLinkBusinessName(e.target.value)}
                  placeholder="Polla Inv. F.R. El Pocito Oficial"
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2.5 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              {/* Operator Name */}
              <div>
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1.5`}>
                  Operador / Agente Responsable
                </label>
                <input
                  type="text"
                  required
                  value={linkOperatorName}
                  onChange={(e) => setLinkOperatorName(e.target.value)}
                  placeholder="Administrador de Taquilla"
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2.5 px-3 text-xs font-semibold focus:outline-none focus:border-emerald-500`}
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>Al vincular, este número quedará activo como la línea central para interactuar con los jugadores y validar apuestas.</span>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLinkPhoneModal(false)}
                  className={`w-1/2 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} py-2.5 rounded-xl font-bold text-xs transition`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`w-1/2 ${isDark ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-[#10b981] hover:bg-[#059669]'} text-white py-2.5 rounded-xl font-bold text-xs transition shadow-lg flex items-center justify-center gap-1.5`}
                >
                  <Link className="w-4 h-4" />
                  <span>Guardar y Vincular Línea</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: QR CODE & PAIRING CODE FOR WHATSAPP                                */}
      {/* ========================================================================= */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-2xl'} border rounded-2xl p-6 w-full max-w-md animate-scale-in text-center`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-left">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-500">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                    Escanear Código QR
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    Dispositivos vinculados de WhatsApp
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className={`p-1.5 rounded-lg ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'} font-bold`}
              >
                ✕
              </button>
            </div>

            {/* QR Code Container */}
            <div className="my-4 flex flex-col items-center justify-center">
              <div className="bg-white p-4 rounded-2xl shadow-inner border border-slate-200 relative group">
                <svg
                  className="w-56 h-56"
                  viewBox="0 0 256 256"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect width="256" height="256" fill="white" />
                  {/* Outer Finder patterns */}
                  <rect x="20" y="20" width="60" height="60" rx="8" fill="#111827" />
                  <rect x="30" y="30" width="40" height="40" rx="4" fill="white" />
                  <rect x="40" y="40" width="20" height="20" rx="2" fill="#111827" />

                  <rect x="176" y="20" width="60" height="60" rx="8" fill="#111827" />
                  <rect x="186" y="30" width="40" height="40" rx="4" fill="white" />
                  <rect x="196" y="40" width="20" height="20" rx="2" fill="#111827" />

                  <rect x="20" y="176" width="60" height="60" rx="8" fill="#111827" />
                  <rect x="30" y="186" width="40" height="40" rx="4" fill="white" />
                  <rect x="40" y="196" width="20" height="20" rx="2" fill="#111827" />

                  {/* Simulated matrix dots */}
                  <rect x="100" y="25" width="15" height="15" fill="#111827" />
                  <rect x="130" y="25" width="25" height="15" fill="#111827" />
                  <rect x="100" y="55" width="20" height="20" fill="#111827" />
                  <rect x="140" y="50" width="15" height="25" fill="#111827" />

                  <rect x="25" y="100" width="25" height="15" fill="#111827" />
                  <rect x="65" y="100" width="15" height="25" fill="#111827" />
                  <rect x="25" y="130" width="20" height="25" fill="#111827" />
                  <rect x="60" y="140" width="20" height="15" fill="#111827" />

                  <rect x="100" y="100" width="56" height="56" rx="12" fill="#10b981" />
                  <circle cx="128" cy="128" r="18" fill="white" />
                  <path d="M123 123h10v10h-10z" fill="#10b981" />

                  <rect x="175" y="100" width="20" height="20" fill="#111827" />
                  <rect x="210" y="105" width="25" height="15" fill="#111827" />
                  <rect x="180" y="135" width="45" height="15" fill="#111827" />

                  <rect x="100" y="175" width="25" height="20" fill="#111827" />
                  <rect x="140" y="175" width="20" height="20" fill="#111827" />
                  <rect x="100" y="210" width="45" height="25" fill="#111827" />
                  <rect x="160" y="210" width="15" height="25" fill="#111827" />

                  <rect x="190" y="175" width="20" height="20" fill="#111827" />
                  <rect x="220" y="180" width="15" height="25" fill="#111827" />
                  <rect x="195" y="215" width="40" height="20" fill="#111827" />
                </svg>
              </div>

              {/* Countdown */}
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-3">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-500 animate-spin" />
                <span>El código QR expira en <strong>{qrCountdown}s</strong></span>
                <button
                  type="button"
                  onClick={() => setQrCountdown(60)}
                  className="text-emerald-500 hover:underline font-bold ml-1"
                >
                  Refrescar
                </button>
              </div>
            </div>

            {/* Pairing Code alternative */}
            <div className={`p-3.5 rounded-xl ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'} border text-left my-3`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                    O vincula con Código de 8 dígitos:
                  </div>
                  <div className="text-base font-black font-mono tracking-widest text-emerald-500 mt-0.5">
                    {waConfig.pairingCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(waConfig.pairingCode);
                    setCopiedPairingCode(true);
                    setTimeout(() => setCopiedPairingCode(false), 2000);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    copiedPairingCode
                      ? 'bg-emerald-500 text-white'
                      : isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-[#effbf5] text-[#10b981] hover:bg-[#d1fae5] border border-[#a7f3d0]'
                  }`}
                >
                  {copiedPairingCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPairingCode ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            {/* Step-by-step instructions */}
            <ol className={`text-left text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} space-y-1.5 list-decimal list-inside px-1`}>
              <li>Abre <strong>WhatsApp</strong> en tu teléfono móvil.</li>
              <li>Toca <strong>Menú (o Ajustes) &gt; Dispositivos vinculados</strong>.</li>
              <li>Toca <strong>Vincular un dispositivo</strong> y apunta tu cámara al código QR.</li>
            </ol>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className={`w-full ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'} py-2.5 rounded-xl font-bold text-xs transition`}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear / Editar Grupo VIP */}
      {showVipGroupModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${
            isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'
          } border rounded-2xl p-6 max-w-lg w-full space-y-5 shadow-2xl animate-fade-in`}>
            
            <div className="flex items-center justify-between border-b pb-4 border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center font-bold">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black">
                    {editingVipGroupId ? 'Editar Grupo VIP de WhatsApp' : 'Crear Nuevo Grupo VIP'}
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Configuración de grupo de difusión y distribución de premios.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowVipGroupModal(false)}
                className="text-slate-400 hover:text-white text-sm font-bold p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveVipGroupForm} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">Nombre del Grupo VIP *</label>
                <input
                  type="text"
                  required
                  value={vipGroupName}
                  onChange={(e) => setVipGroupName(e.target.value)}
                  placeholder="ej: 📢 Polla Flor de Margarita - VIP Pro"
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-bold focus:outline-none focus:border-amber-400`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Descripción del Grupo</label>
                <textarea
                  rows={2}
                  value={vipGroupDescription}
                  onChange={(e) => setVipGroupDescription(e.target.value)}
                  placeholder="ej: Comunidad VIP con transmisión en vivo y distribución especial del pote de premios."
                  className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-medium focus:outline-none focus:border-amber-400`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Nº de Miembros</label>
                  <input
                    type="number"
                    step="any"
                    value={vipGroupMemberCount}
                    onChange={(e) => setVipGroupMemberCount(Number(e.target.value))}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-bold focus:outline-none focus:border-amber-400`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">🥇 1er Lugar (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={vipGroupFirstPct}
                    onChange={(e) => setVipGroupFirstPct(Number(e.target.value))}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-black focus:outline-none focus:border-amber-400 text-amber-400`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">🥈 2do Lugar (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={vipGroupSecondPct}
                    onChange={(e) => setVipGroupSecondPct(Number(e.target.value))}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 px-3 text-xs font-black focus:outline-none focus:border-purple-400 text-purple-400`}
                  />
                </div>
              </div>

              {(vipGroupFirstPct + vipGroupSecondPct !== 100) && (
                <p className="text-[11px] font-bold text-amber-400">
                  ⚠️ La suma de porcentajes da {vipGroupFirstPct + vipGroupSecondPct}%. Se recomienda que sume 100%.
                </p>
              )}

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={vipGroupIsActive}
                  onChange={(e) => setVipGroupIsActive(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400 w-4 h-4"
                />
                <span className="text-xs font-bold">Grupo VIP Activo para Difusión de Resultados</span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowVipGroupModal(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                    isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingVipGroupId ? 'Guardar Cambios' : 'Crear Grupo VIP'}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
