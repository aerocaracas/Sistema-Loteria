import React, { useState, useEffect } from 'react';
import { User, AppTheme } from '../types';
import agencyLogo from '../assets/images/flor_de_margarita_logo.png';
import { formatLocalDateToDDMMYYYY } from '../utils/dateUtils';
import { generateAndDownloadTechPdf } from '../utils/techPdfGenerator';
import { 
  Dices, 
  History, 
  ShieldCheck, 
  BarChart3, 
  MessageSquare, 
  Settings2, 
  Wallet, 
  PlusCircle,
  Headphones,
  Trophy,
  Award,
  Bot,
  Send,
  FileText,
  SlidersHorizontal,
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Lock,
  Check,
  Calendar,
  Clock,
  Users,
  Database,
  Building2,
  Sparkles
} from 'lucide-react';

interface HeaderProps {
  currentUser: User;
  onUserUpdate: (updatedUser: User) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  theme?: AppTheme;
  onThemeChange?: (theme: AppTheme) => void;
  onOpenTechPdfModal?: () => void;
}

interface SubMenuItem {
  id: string;
  label: string;
  icon: any;
  desc?: string;
  adminOnly?: boolean;
}

interface MainMenuItem {
  id: string;
  label: string;
  icon: any;
  badge?: string;
  desc?: string;
  adminOnly?: boolean;
  subItems?: SubMenuItem[];
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onUserUpdate,
  activeTab,
  setActiveTab,
  theme = 'dark',
  onThemeChange,
  onOpenTechPdfModal,
}) => {
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState<number>(100);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedSystemDate = formatLocalDateToDDMMYYYY(currentDateTime);
  const formattedSystemTime = currentDateTime.toLocaleTimeString('es-VE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  // Expanded state for accordion menus
  const [expandedMenus, setExpandedMenus] = useState<{ [key: string]: boolean }>({
    polla: false,
    betting: false,
    tripleta: false,
    whatsapp: false,
    admin: false,
    settings: false,
  });

  const isOperatorOrAdmin = currentUser.role === 'admin' || currentUser.role === 'operator';
  const isDark = theme === 'dark';

  // Automatically expand parent if activeTab belongs to its sub-items
  useEffect(() => {
    if (activeTab === 'tickets' || activeTab === 'polla-results') {
      setExpandedMenus((prev) => ({ ...prev, polla: true }));
    } else if (activeTab === 'polla-tickets' || activeTab === 'polla-results-betting') {
      setExpandedMenus((prev) => ({ ...prev, betting: true }));
    } else if (activeTab === 'tripleta-tickets' || activeTab === 'tripleta-results') {
      setExpandedMenus((prev) => ({ ...prev, tripleta: true }));
    } else if (
      activeTab === 'whatsapp' ||
      activeTab === 'whatsapp-agent' ||
      activeTab === 'whatsapp-broadcast' ||
      activeTab === 'whatsapp-history' ||
      activeTab === 'whatsapp-results'
    ) {
      setExpandedMenus((prev) => ({ ...prev, whatsapp: true }));
    } else if (activeTab === 'admin' || activeTab.startsWith('admin-')) {
      setExpandedMenus((prev) => ({ ...prev, admin: true }));
    } else if (activeTab === 'settings' || activeTab.startsWith('settings-')) {
      setExpandedMenus((prev) => ({ ...prev, settings: true }));
    }
  }, [activeTab]);

  const handleTopUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (rechargeAmount <= 0) return;
    onUserUpdate({
      ...currentUser,
      balance: currentUser.balance + rechargeAmount,
    });
    setShowRechargeModal(false);
  };

  const navTree: MainMenuItem[] = [
    {
      id: 'polla',
      label: 'Lotería',
      icon: Dices,
      desc: 'Terminal de apuestas de animalitos',
      subItems: [
        {
          id: 'tickets',
          label: 'Historial Apuestas',
          icon: History,
          desc: 'Boletos activos y premios de lotería',
        },
        {
          id: 'polla-results',
          label: 'Resultado & Ganadores',
          icon: BarChart3,
          desc: 'Ganadores por categoría y distribución de premios',
        },
      ],
    },
    {
      id: 'betting',
      label: 'Polla Millonaria',
      icon: Trophy,
      desc: 'Apuestas combinadas y acumulados',
      subItems: [
        {
          id: 'polla-tickets',
          label: 'Historial Polla',
          icon: Award,
          desc: 'Tickets de pollas jugadas',
        },
        {
          id: 'polla-results-betting',
          label: 'Resultado & Ganadores',
          icon: BarChart3,
          desc: 'Ganadores de Polla Millonaria y Tripleta Millonaria',
        },
      ],
    },
    {
      id: 'tripleta',
      label: 'Tripleta Millonaria',
      icon: Sparkles,
      desc: 'Apuestas combinadas de Tripleta Millonaria',
      subItems: [
        {
          id: 'tripleta-tickets',
          label: 'Historial Tripleta',
          icon: Award,
          desc: 'Tickets de tripletas jugadas',
        },
        {
          id: 'tripleta-results',
          label: 'Resultado & Ganadores',
          icon: BarChart3,
          desc: 'Ganadores y distribución de premios de Tripleta Millonaria',
        },
      ],
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: MessageSquare,
      badge: 'Bot',
      desc: 'Asistente y apuestas por WhatsApp',
      subItems: [
        {
          id: 'whatsapp-agent',
          label: 'Agente Receptor',
          icon: Bot,
          desc: 'Validador e inspección de mensajes',
        },
        {
          id: 'whatsapp-broadcast',
          label: 'Anuncios Sorteos',
          icon: Send,
          desc: 'Difusión de ganadores y publicaciones',
        },
        {
          id: 'whatsapp-results',
          label: 'Resultados WhatsApp',
          icon: Trophy,
          desc: 'Tabla de ganadores y repartición por grupo VIP',
        },
        {
          id: 'whatsapp-history',
          label: 'Auditoría Mensajes',
          icon: FileText,
          desc: 'Historial completo de jugadas recibidas',
        },
      ],
    },
    {
      id: 'financials',
      label: 'Reporte Financiero',
      icon: BarChart3,
      desc: 'Ganancias, balances y caja',
      adminOnly: true,
    },
    {
      id: 'admin',
      label: 'Administración',
      icon: Settings2,
      desc: 'Control de banca, sorteos y límites',
      adminOnly: true,
      subItems: [
        {
          id: 'admin-sorteos',
          label: 'Gestión de Sorteos',
          icon: Dices,
          desc: 'Registro y control de resultados de sorteos',
        },
        {
          id: 'admin-cierre',
          label: 'Cierre de Apuestas',
          icon: Clock,
          desc: 'Minutos de antelación y horas de cierre',
        },
        {
          id: 'admin-agencias',
          label: 'Agencias & Loterías',
          icon: Building2,
          desc: 'Gestión de agencias, operadoras y multiplicadores',
        },
        {
          id: 'admin-banca',
          label: 'Banca & Pote',
          icon: Wallet,
          desc: 'Retención de casa y pote acumulado',
        },
        {
          id: 'admin-montos',
          label: 'Configuración de Montos',
          icon: Settings2,
          desc: 'Apuestas mínimas y botones rápidos',
        },
        {
          id: 'admin-usuarios',
          label: 'Billeteras & Pagos',
          icon: Wallet,
          desc: 'Saldos, recargas y usuarios registrados',
        },
        {
          id: 'admin-limites',
          label: 'Límites de Riesgo',
          icon: ShieldCheck,
          desc: 'Límites de apuestas por animalito y boleto',
        },
      ],
    },
    {
      id: 'settings',
      label: 'Ajustes',
      icon: SlidersHorizontal,
      desc: 'Configuración general del sistema',
      adminOnly: true,
      subItems: [
        {
          id: 'settings-users',
          label: 'Administración de Usuarios',
          icon: Users,
          desc: 'Gestión de usuarios y asignación de roles',
        },
        {
          id: 'settings-whatsapp',
          label: 'Conexión WhatsApp',
          icon: MessageSquare,
          desc: 'Vinculación telefónica y grupos VIP',
        },
        {
          id: 'settings-appearance',
          label: 'Apariencia Claro / Oscuro',
          icon: Sun,
          desc: 'Preferencias visuales y modo de color',
        },
        {
          id: 'settings-backup',
          label: 'Respaldo & Restauración',
          icon: Database,
          desc: 'Copia de seguridad y migración de datos',
        },
        {
          id: 'settings-history',
          label: 'Historia & Auditoría',
          icon: History,
          desc: 'Registro completo de eventos y cambios',
        },
      ],
    },
  ];

  // Filter items according to role
  const visibleNavTree = navTree
    .filter((item) => !(item.adminOnly && currentUser.role !== 'admin'))
    .map((item) => ({
      ...item,
      subItems: item.subItems?.filter((sub) => !(sub.adminOnly && currentUser.role !== 'admin')),
    }));

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  const toggleExpand = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedMenus((prev) => ({ ...prev, [menuId]: !prev[menuId] }));
  };

  // Helper to determine active title for mobile top bar
  const getActiveTabTitle = () => {
    for (const item of navTree) {
      if (item.id === activeTab) return item.label;
      if (item.subItems) {
        for (const sub of item.subItems) {
          if (sub.id === activeTab) return `${item.label} / ${sub.label}`;
        }
      }
    }
    return 'Lotería';
  };

  // Render vertical navigation menu list
  const renderNavList = () => (
    <nav className="space-y-1.5 px-2 py-3">
      <div className="px-3 pb-2 text-[10px] font-black uppercase tracking-wider text-slate-500">
        Menú Principal
      </div>

      {visibleNavTree.map((item) => {
        const Icon = item.icon;
        const isParentActive = activeTab === item.id;
        const isChildActive = item.subItems?.some((sub) => sub.id === activeTab);
        const isExpanded = expandedMenus[item.id];
        const hasSubItems = item.subItems && item.subItems.length > 0;

        return (
          <div key={item.id} className="space-y-1">
            {/* Main Menu Item */}
            <div
              onClick={() => {
                handleSelectTab(item.id);
                if (hasSubItems && !isExpanded) {
                  setExpandedMenus((prev) => ({ ...prev, [item.id]: true }));
                }
              }}
              className={`group flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer select-none border ${
                isParentActive
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/10'
                    : 'bg-[#effbf5] text-[#10b981] border-[#a7f3d0] shadow-sm'
                  : isChildActive
                  ? isDark
                    ? 'bg-slate-800/80 text-emerald-400 border-slate-700'
                    : 'bg-emerald-50/80 text-emerald-700 border-emerald-200'
                  : isDark
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800/60 border-transparent'
                  : 'text-[#475569] hover:text-[#182238] hover:bg-[#f1f5f9] border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                    isParentActive
                      ? isDark
                        ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                        : 'bg-[#10b981] text-white font-black shadow-md shadow-[#10b981]/20'
                      : isChildActive
                      ? isDark
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-emerald-100 text-emerald-700'
                      : isDark
                      ? 'bg-slate-800 text-slate-400 group-hover:text-emerald-400'
                      : 'bg-[#f1f5f9] text-[#64748b] group-hover:text-[#10b981]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.2 rounded-md ${
                          isDark
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Toggle Arrow for Sub-menu */}
              {hasSubItems && (
                <button
                  type="button"
                  onClick={(e) => toggleExpand(item.id, e)}
                  className={`p-1 rounded-lg transition ${
                    isDark
                      ? 'text-slate-400 hover:text-white hover:bg-slate-700'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200'
                  }`}
                  title={isExpanded ? 'Ocultar sub-menú' : 'Desplegar sub-menú'}
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            {/* Sub-menu (Desplegable en la parte inferior de cada menú principal) */}
            {hasSubItems && isExpanded && (
              <div className="pl-6 space-y-1 relative before:absolute before:left-6 before:top-1 before:bottom-1 before:w-0.5 before:bg-emerald-500/30 dark:before:bg-emerald-500/20 rounded-lg py-0.5">
                {item.subItems!.map((sub) => {
                  const SubIcon = sub.icon;
                  const isSubActive = activeTab === sub.id;

                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectTab(sub.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition group ${
                        isSubActive
                          ? isDark
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 shadow-sm font-bold'
                            : 'bg-[#effbf5] text-[#10b981] border border-[#a7f3d0] shadow-sm font-bold'
                          : isDark
                          ? 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                          : 'text-[#64748b] hover:text-[#182238] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={`w-1.5 h-1.5 rounded-full ${isSubActive ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'}`} />
                        <SubIcon className={`w-3.5 h-3.5 ${isSubActive ? (isDark ? 'text-emerald-400' : 'text-[#10b981]') : 'text-slate-400'}`} />
                        <span className="truncate">{sub.label}</span>
                      </div>
                      <ChevronRight className={`w-3 h-3 transition-transform group-hover:translate-x-0.5 ${isSubActive ? 'text-emerald-500' : 'text-slate-500 opacity-50'}`} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* ========================================================= */}
      {/* DESKTOP VERTICAL LEFT SIDEBAR (Visible on md+ screens)   */}
      {/* ========================================================= */}
      <aside
        className={`hidden md:flex flex-col w-64 lg:w-72 h-screen sticky top-0 shrink-0 border-r ${
          isDark
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-[#e8ecf4] text-[#182238] shadow-[2px_0_12px_rgba(112,144,176,0.06)]'
        } transition-colors z-30 select-none`}
      >
        {/* Brand & Agency Header */}
        <div className={`p-4 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} flex items-center gap-3`}>
          <div
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-400 via-emerald-500 to-cyan-400 p-0.5 shadow-lg shadow-emerald-500/20 shrink-0 cursor-pointer transition-transform hover:scale-105"
            onClick={() => handleSelectTab('polla')}
          >
            <div className={`w-full h-full ${isDark ? 'bg-slate-950' : 'bg-slate-900'} rounded-full overflow-hidden flex items-center justify-center`}>
              <img
                src={agencyLogo}
                alt="Flor de Margarita"
                className="w-full h-full object-cover rounded-full"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <div className="min-w-0 cursor-pointer" onClick={() => handleSelectTab('polla')}>
            <h1 className={`text-base font-black ${isDark ? 'text-white' : 'text-[#182238]'} leading-tight truncate`}>
              Polla <span className="text-[#10b981] dark:text-emerald-500 font-extrabold">Flor de Margarita</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full mt-1 ${
                isDark
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                  : 'bg-[#effbf5] border border-[#a7f3d0] text-[#059669]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Agencia Oficial
            </span>
          </div>
        </div>

        {/* User Card & Wallet Section */}
        <div className={`p-3 mx-3 mt-3 rounded-2xl border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} space-y-2.5`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                currentUser.role === 'admin'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : currentUser.role === 'operator'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {currentUser.role === 'admin' ? 'A' : currentUser.role === 'operator' ? 'O' : 'J'}
              </div>
              <div className="min-w-0">
                <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#182238]'} truncate`}>
                  {currentUser.name}
                </div>
                <div className={`text-[10px] capitalize font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {currentUser.role === 'admin' ? 'Administrador' : currentUser.role === 'operator' ? 'Operador' : 'Jugador'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRoleModal(true)}
              className={`p-1.5 rounded-lg border transition ${
                isDark ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' : 'bg-white border-[#e8ecf4] text-amber-600 hover:bg-slate-100'
              }`}
              title="Cambiar rol"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* System Date & Live Time */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className={`font-bold text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {formattedSystemDate}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className={`font-black text-[11px] ${isDark ? 'text-emerald-400' : 'text-[#10b981]'}`}>
                {formattedSystemTime}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {renderNavList()}
        </div>

        {/* Sidebar Footer Controls */}
        <div className={`p-3 border-t ${isDark ? 'border-slate-800 bg-slate-950/50' : 'border-[#e8ecf4] bg-[#f8fafc]'} flex items-center justify-between text-xs gap-1.5`}>
          <div className="flex items-center gap-1.5">
            {onThemeChange && (
              <button
                type="button"
                onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
                className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-bold ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-amber-300 hover:bg-slate-800'
                    : 'bg-white border-[#e8ecf4] text-amber-600 hover:bg-slate-100'
                }`}
                title={`Cambiar a modo ${theme === 'dark' ? 'claro' : 'oscuro'}`}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span className="hidden lg:inline">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
              </button>
            )}

          </div>

          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold ${
              isOperatorOrAdmin
                ? isDark
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isOperatorOrAdmin ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span>{currentUser.role === 'admin' ? 'Admin' : currentUser.role === 'operator' ? 'Operador' : 'Lectura'}</span>
          </div>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MOBILE TOP BAR (Visible only on small screens < md)       */}
      {/* ========================================================= */}
      <div
        className={`md:hidden sticky top-0 z-40 border-b ${
          isDark
            ? 'bg-slate-900/95 border-slate-800 text-slate-100'
            : 'bg-white/95 border-[#e8ecf4] text-[#182238] shadow-sm'
        } backdrop-blur-md px-3 py-2.5 transition-colors`}
      >
        <div className="flex items-center justify-between">
          {/* Logo & Active Tab Title */}
          <div className="flex items-center gap-2.5 min-w-0" onClick={() => setIsMobileMenuOpen(true)}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 via-emerald-500 to-cyan-400 p-0.5 shadow-md shrink-0">
              <div className={`w-full h-full ${isDark ? 'bg-slate-950' : 'bg-slate-900'} rounded-full overflow-hidden flex items-center justify-center`}>
                <img
                  src={agencyLogo}
                  alt="Flor de Margarita"
                  className="w-full h-full object-cover rounded-full"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="text-xs font-black truncate leading-tight">
                Polla <span className="text-[#10b981] font-bold">Flor de Margarita</span>
              </h1>
              <div className="text-[11px] font-bold text-emerald-500 flex items-center gap-1 truncate">
                <span>{getActiveTabTitle()}</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {onThemeChange && (
              <button
                type="button"
                onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
                className={`p-2 rounded-xl border transition ${
                  isDark ? 'bg-slate-950 border-slate-800 text-amber-300' : 'bg-[#f5f7fb] border-[#e8ecf4] text-amber-600'
                }`}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`px-3 py-2 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition ${
                isDark
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                  : 'bg-[#10b981] text-white border-[#10b981] shadow-md shadow-[#10b981]/20'
              }`}
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>{isMobileMenuOpen ? 'Cerrar' : 'Menú'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE MENU DRAWER OVERLAY                                */}
      {/* ========================================================= */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div
            className={`relative w-80 max-w-[85vw] h-full ${
              isDark ? 'bg-slate-900 text-white' : 'bg-white text-[#182238]'
            } shadow-2xl flex flex-col z-10 animate-slide-in-left border-r ${
              isDark ? 'border-slate-800' : 'border-[#e8ecf4]'
            }`}
          >
            <div className={`p-4 border-b ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'} flex items-center justify-between`}>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 via-emerald-500 to-cyan-400 p-0.5 shadow-md">
                  <div className={`w-full h-full ${isDark ? 'bg-slate-950' : 'bg-slate-900'} rounded-full overflow-hidden`}>
                    <img src={agencyLogo} alt="Logo" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-black">Flor de Margarita</h3>
                  <p className="text-[10px] text-slate-400">Menú de Navegación</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`p-1.5 rounded-xl ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile System Date & Time */}
            <div className={`m-3 p-3 rounded-2xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f8fafc] border-[#e8ecf4]'} space-y-1.5`}>
              <div className="text-xs font-bold">{currentUser.name}</div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1 font-bold text-amber-400">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  {formattedSystemDate}
                </span>
                <span className="flex items-center gap-1 font-black text-emerald-400">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  {formattedSystemTime}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {renderNavList()}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* RECHARGE MODAL                                            */}
      {/* ========================================================= */}
      {showRechargeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238] shadow-2xl'} border rounded-2xl p-6 w-full max-w-md shadow-2xl transition-colors`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                <Wallet className="w-5 h-5 text-emerald-500" />
                Recargar Saldo de Jugador
              </h3>
              <button
                type="button"
                onClick={() => setShowRechargeModal(false)}
                className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'} text-lg font-bold`}
              >
                ✕
              </button>
            </div>

            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-4`}>
              Ingresa el monto a abonar en tu billetera digital. Se actualizará inmediatamente en tu cuenta oficial.
            </p>

            <form onSubmit={handleTopUp} className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-[#182238]'} mb-1`}>
                  Monto a Recargar (Bs. Digitales / USD)
                </label>
                <div className="relative">
                  <span className={`absolute left-3 top-2.5 ${isDark ? 'text-slate-400' : 'text-[#64748b]'} text-sm font-bold`}>Bs.</span>
                  <input
                    type="number"
                    step="any"
                    value={rechargeAmount}
                    onChange={(e) => setRechargeAmount(Number(e.target.value))}
                    className={`w-full ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238]'} border rounded-xl py-2 pl-10 pr-4 text-base font-bold focus:outline-none focus:border-emerald-500`}
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRechargeModal(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                    isDark ? 'border-slate-800 text-slate-400 hover:bg-slate-800' : 'border-[#e8ecf4] text-[#64748b] hover:bg-[#f5f7fb]'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-slate-950 transition shadow-lg shadow-emerald-500/20"
                >
                  Abonar Saldo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ROLE CONFIGURATION MODAL                                  */}
      {/* ========================================================= */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#e8ecf4] text-[#182238]'} border rounded-2xl p-6 w-full max-w-md shadow-2xl transition-colors`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                Configurar Rol de Usuario
              </h3>
              <button
                type="button"
                onClick={() => setShowRoleModal(false)}
                className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-[#64748b] hover:text-[#182238]'} text-lg font-bold`}
              >
                ✕
              </button>
            </div>

            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mb-4`}>
              Selecciona el nivel de acceso operativo para probar el comportamiento del sistema.
            </p>

            <div className="space-y-3 mb-6">
              {[
                {
                  role: 'admin' as const,
                  title: 'Administrador (Control Total)',
                  desc: 'Acceso a reporte financiero, administración, sorteos, ajustes y emisión de boletos.',
                  icon: ShieldCheck,
                  color: 'amber',
                },
                {
                  role: 'operator' as const,
                  title: 'Operador Activo',
                  desc: 'Permite operar terminales de lotería, pollas y asistente de WhatsApp.',
                  icon: Headphones,
                  color: 'blue',
                },
                {
                  role: 'user' as const,
                  title: 'Jugador Estándar',
                  desc: 'Solo consulta boletos y saldo sin permisos de administración u operación.',
                  icon: Lock,
                  color: 'slate',
                },
              ].map((r) => {
                const Icon = r.icon;
                const isSelected = currentUser.role === r.role;
                return (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => {
                      onUserUpdate({ ...currentUser, role: r.role });
                      setShowRoleModal(false);
                    }}
                    className={`w-full p-3.5 rounded-xl border text-left transition flex items-start gap-3 ${
                      isSelected
                        ? isDark
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                          : 'bg-[#effbf5] border-[#a7f3d0] text-[#182238]'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-[#f8fafc] border-[#e8ecf4] text-[#64748b] hover:border-emerald-300'
                    }`}
                  >
                    <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold">{r.title}</div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-500" />}
                      </div>
                      <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-0.5`}>{r.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowRoleModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white hover:bg-slate-700 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
