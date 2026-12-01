import React, { useState, useEffect } from 'react';
import { 
  User, 
  Draw, 
  Ticket, 
  WhatsAppNotification, 
  Animalito, 
  Lottery, 
  BettingConfig, 
  BancaConfig,
  AppTheme,
  HistoryLogEntry,
  IncomingWhatsAppMessage,
  BackupData
} from './types';
import { 
  INITIAL_USER, 
  INITIAL_PLAYERS, 
  INITIAL_DRAWS, 
  INITIAL_TICKETS, 
  INITIAL_WHATSAPP_LOGS, 
  INITIAL_INCOMING_WHATSAPP_MESSAGES,
  INITIAL_BETTING_CONFIG, 
  INITIAL_BANCA_CONFIG,
  INITIAL_HISTORY_LOGS
} from './data/initialState';
import { resolveTicketsWithDraws, normalizeDateToYYYYMMDD } from './utils/ticketUtils';
import { OFFICIAL_LOTTERIES } from './data/animalitos';
import { Header } from './components/Header';
import { BettingTerminal } from './components/BettingTerminal';
import { LoteriaApuestas } from './components/PollaTerminal';
import { TicketHistory } from './components/TicketHistory';
import { FinancialReports } from './components/FinancialReports';
import { WhatsAppAgentCenter } from './components/WhatsAppAgentCenter';
import { AdminPanel } from './components/AdminPanel';
import { DrawWheelModal } from './components/DrawWheelModal';
import { SettingsModule } from './components/SettingsModule';
import { RestrictedOperationScreen } from './components/RestrictedOperationScreen';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_user');
      const user: User = saved ? JSON.parse(saved) : INITIAL_USER;
      if (user.role !== 'admin' && user.role !== 'operator') {
        return { ...user, role: 'operator' };
      }
      return user;
    } catch {
      return INITIAL_USER;
    }
  });

  const [players, setPlayers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_players');
      return saved ? JSON.parse(saved) : INITIAL_PLAYERS;
    } catch {
      return INITIAL_PLAYERS;
    }
  });

  const [activeTab, setActiveTab] = useState<string>('polla');
  
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_theme') as AppTheme;
      return saved || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [historyLogs, setHistoryLogs] = useState<HistoryLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_history_logs');
      return saved ? JSON.parse(saved) : INITIAL_HISTORY_LOGS;
    } catch {
      return INITIAL_HISTORY_LOGS;
    }
  });

  const [lotteriesLoteria, setLotteriesLoteria] = useState<Lottery[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_lotteries_loteria');
      if (saved) return JSON.parse(saved);
      const oldSaved = localStorage.getItem('club_suerte_lotteries');
      return oldSaved ? JSON.parse(oldSaved) : OFFICIAL_LOTTERIES;
    } catch {
      return OFFICIAL_LOTTERIES;
    }
  });

  const [lotteriesPolla, setLotteriesPolla] = useState<Lottery[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_lotteries_polla');
      if (saved) return JSON.parse(saved);
      const oldSaved = localStorage.getItem('club_suerte_lotteries');
      return oldSaved ? JSON.parse(oldSaved) : OFFICIAL_LOTTERIES;
    } catch {
      return OFFICIAL_LOTTERIES;
    }
  });

  const [draws, setDraws] = useState<Draw[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_draws');
      return saved ? JSON.parse(saved) : INITIAL_DRAWS;
    } catch {
      return INITIAL_DRAWS;
    }
  });

  const [tickets, setTickets] = useState<Ticket[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_tickets');
      return saved ? JSON.parse(saved) : INITIAL_TICKETS;
    } catch {
      return INITIAL_TICKETS;
    }
  });

  const [notifications, setNotifications] = useState<WhatsAppNotification[]>(INITIAL_WHATSAPP_LOGS);

  const [incomingMessages, setIncomingMessages] = useState<IncomingWhatsAppMessage[]>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_wa_incoming');
      return saved ? JSON.parse(saved) : INITIAL_INCOMING_WHATSAPP_MESSAGES;
    } catch {
      return INITIAL_INCOMING_WHATSAPP_MESSAGES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_wa_incoming', JSON.stringify(incomingMessages));
    } catch (e) {
      console.error('Error saving incoming messages to localStorage', e);
    }
  }, [incomingMessages]);

  // Reset active tab if non-admin tries to view admin, settings or financials
  useEffect(() => {
    if (currentUser.role !== 'admin' && (activeTab === 'admin' || activeTab === 'settings' || activeTab === 'financials')) {
      setActiveTab('polla');
    }
  }, [currentUser.role, activeTab]);

  // Sync theme with document & localStorage
  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_theme', theme);
    } catch (e) {
      console.warn('Could not save theme to localStorage', e);
    }
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [theme]);
  
  const [bettingConfig, setBettingConfig] = useState<BettingConfig>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_betting_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...INITIAL_BETTING_CONFIG,
          ...parsed,
          minBetAmount: Math.max(600, Number(parsed.minBetAmount) || 600),
          quickAmounts: (() => {
            const filtered = (parsed.quickAmounts && Array.isArray(parsed.quickAmounts))
              ? parsed.quickAmounts.filter((amt: number) => Number(amt) >= 600)
              : [];
            return filtered.length > 0 ? filtered : INITIAL_BETTING_CONFIG.quickAmounts;
          })(),
        };
      }
      return INITIAL_BETTING_CONFIG;
    } catch {
      return INITIAL_BETTING_CONFIG;
    }
  });

  const [bancaConfig, setBancaConfig] = useState<BancaConfig>(() => {
    try {
      const saved = localStorage.getItem('club_suerte_banca_config');
      return saved ? JSON.parse(saved) : INITIAL_BANCA_CONFIG;
    } catch {
      return INITIAL_BANCA_CONFIG;
    }
  });

  const [modalDraw, setModalDraw] = useState<Draw | null>(null);

  // Sync theme
  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_theme', theme);
    } catch (e) {
      console.error('Error saving theme to localStorage', e);
    }
  }, [theme]);

  // Sync history logs
  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_history_logs', JSON.stringify(historyLogs));
    } catch (e) {
      console.error('Error saving history logs to localStorage', e);
    }
  }, [historyLogs]);

  // Sync bettingConfig
  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_betting_config', JSON.stringify(bettingConfig));
    } catch (e) {
      console.error('Error saving bettingConfig to localStorage', e);
    }
  }, [bettingConfig]);

  // Sync state changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_tickets', JSON.stringify(tickets));
    } catch (e) {
      console.error('Error saving tickets to localStorage', e);
    }
  }, [tickets]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_players', JSON.stringify(players));
    } catch (e) {
      console.error('Error saving players to localStorage', e);
    }
  }, [players]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_user', JSON.stringify(currentUser));
    } catch (e) {
      console.error('Error saving currentUser to localStorage', e);
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_banca_config', JSON.stringify(bancaConfig));
    } catch (e) {
      console.error('Error saving bancaConfig to localStorage', e);
    }
  }, [bancaConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_betting_config', JSON.stringify(bettingConfig));
    } catch (e) {
      console.error('Error saving bettingConfig to localStorage', e);
    }
  }, [bettingConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_lotteries_loteria', JSON.stringify(lotteriesLoteria));
    } catch (e) {
      console.error('Error saving lotteriesLoteria to localStorage', e);
    }
  }, [lotteriesLoteria]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_lotteries_polla', JSON.stringify(lotteriesPolla));
    } catch (e) {
      console.error('Error saving lotteriesPolla to localStorage', e);
    }
  }, [lotteriesPolla]);

  useEffect(() => {
    try {
      localStorage.setItem('club_suerte_draws', JSON.stringify(draws));
    } catch (e) {
      console.error('Error saving draws to localStorage', e);
    }
  }, [draws]);

  // Automatically reconcile ticket status against completed draws (mark finished tickets with 0 hits as 'lost' and revert false winners)
  useEffect(() => {
    setTickets((prev) => {
      const resolved = resolveTicketsWithDraws(prev, draws);
      const changed = resolved.some(
        (t, i) => t.status !== prev[i]?.status || (t.actualPayout || 0) !== (prev[i]?.actualPayout || 0)
      );
      return changed ? resolved : prev;
    });
  }, [draws]);

  const handleAddHistoryLog = (logData: Omit<HistoryLogEntry, 'id' | 'timestamp'>) => {
    const newLog: HistoryLogEntry = {
      ...logData,
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
    };
    setHistoryLogs((prev) => [newLog, ...prev]);
  };

  const handleClearHistoryLogs = () => {
    setHistoryLogs([]);
  };

  const handleAddPlayer = (newPlayer: User) => {
    setPlayers((prev) => [newPlayer, ...prev]);
    handleAddHistoryLog({
      title: 'Creación de Usuario',
      category: 'usuario',
      user: currentUser.name,
      description: `Se registró el usuario ${newPlayer.name} (${newPlayer.role}) con saldo inicial Bs. ${newPlayer.balance.toFixed(2)}`,
      type: 'success'
    });
  };

  const handleUpdatePlayer = (updatedPlayer: User) => {
    setPlayers((prev) => prev.map((p) => (p.id === updatedPlayer.id ? updatedPlayer : p)));
    if (currentUser.id === updatedPlayer.id) {
      setCurrentUser(updatedPlayer);
    }
    handleAddHistoryLog({
      title: 'Actualización de Usuario',
      category: 'usuario',
      user: currentUser.name,
      description: `Se actualizó perfil de ${updatedPlayer.name}. Saldo: Bs. ${updatedPlayer.balance.toFixed(2)}, Rol: ${updatedPlayer.role}`,
      type: 'info'
    });
  };

  const handleDeletePlayer = (playerId: string) => {
    const p = players.find(x => x.id === playerId);
    setPlayers((prev) => prev.filter(x => x.id !== playerId));
    if (p) {
      handleAddHistoryLog({
        title: 'Eliminación de Usuario',
        category: 'usuario',
        user: currentUser.name,
        description: `Se eliminó al usuario ${p.name}`,
        type: 'warning'
      });
    }
  };

  const handleAddTicket = (newTicket: Ticket) => {
    setTickets((prev) => [newTicket, ...prev]);
    // Accumulate daily pot contribution automatically
    const potContribution = (newTicket.totalAmount * bancaConfig.dailyPotPercent) / 100;
    setBancaConfig((prev) => ({
      ...prev,
      currentDailyPotBalance: Number((prev.currentDailyPotBalance + potContribution).toFixed(2)),
    }));
    handleAddHistoryLog({
      title: 'Ticket Emitido',
      category: 'apuesta',
      user: newTicket.userName,
      amount: newTicket.totalAmount,
      description: `Ticket ${newTicket.securityCode || newTicket.id} por Bs. ${newTicket.totalAmount.toFixed(2)} (${newTicket.items.length} jugadas)`,
      type: 'success'
    });
  };

  const handleDeleteTicketsByDate = (date: string, status?: string, gameType?: 'loteria' | 'polla' | 'tripleta') => {
    let deletedCount = 0;
    let deletedAmount = 0;

    const isTripletaTicket = (t: Ticket) =>
      t.betType === 'tripleta' ||
      Boolean(t.tripletaLotteries && t.tripletaLotteries.length > 0) ||
      Boolean(t.id && (t.id.startsWith('POL-TRP') || t.id.includes('TRP'))) ||
      Boolean(t.lotteryName && t.lotteryName.toLowerCase().includes('tripleta'));

    const isPollaTicket = (t: Ticket) => 
      t.gameType === 'polla' || 
      t.isPolla ||
      Boolean(t.id && t.id.startsWith('POL')) ||
      Boolean(t.lotteryName && t.lotteryName.toLowerCase().includes('polla')) ||
      Boolean(t.drawTime && t.drawTime.toLowerCase().includes('polla'));

    // Helper: 3 or more days old from elaboration/creation date (a partir del 3er día)
    const isOlderThan3Days = (t: Ticket) => {
      const rawDate = t.createdAt || t.drawDate;
      const ymd = normalizeDateToYYYYMMDD(rawDate);
      if (!ymd) return false;
      const todayYMD = new Date().toISOString().split('T')[0];
      const tDate = new Date(ymd + 'T00:00:00Z').getTime();
      const nowDate = new Date(todayYMD + 'T00:00:00Z').getTime();
      if (isNaN(tDate) || isNaN(nowDate)) return false;
      const diffDays = Math.floor((nowDate - tDate) / (1000 * 60 * 60 * 24));
      return diffDays >= 3;
    };

    const targetDateNorm = normalizeDateToYYYYMMDD(date);

    setTickets((prev) => {
      const remaining: Ticket[] = [];
      for (const t of prev) {
        const ticketDateNorm = normalizeDateToYYYYMMDD(t.createdAt || t.drawDate);
        const matchesDate = ticketDateNorm === targetDateNorm;
        const matchesStatus = !status || status === 'all' || t.status === status;
        const matchesGameType =
          !gameType ||
          (gameType === 'tripleta'
            ? isTripletaTicket(t)
            : gameType === 'polla'
            ? isPollaTicket(t) && !isTripletaTicket(t)
            : !isPollaTicket(t) && !isTripletaTicket(t));
        const matchesAge = isOlderThan3Days(t);

        if (matchesDate && matchesStatus && matchesGameType && matchesAge) {
          deletedCount++;
          deletedAmount += (t.totalAmount || 0);
        } else {
          remaining.push(t);
        }
      }
      return remaining;
    });

    if (deletedCount > 0) {
      const typeLabel = gameType === 'polla' ? 'de Polla Millonaria' : gameType === 'loteria' ? 'de Lotería' : '';
      handleAddHistoryLog({
        title: `Limpieza de Boletos ${typeLabel}`.trim(),
        category: 'apuesta',
        user: currentUser.name,
        amount: deletedAmount,
        description: `Se eliminaron ${deletedCount} boletos ${typeLabel} expirados (≥ 3 días de elaborados) de fecha ${date}${status && status !== 'all' ? ` (${status})` : ''}`,
        type: 'warning'
      });
    }
  };

  const handleAddLottery = (newLotto: Lottery) => {
    setLotteriesLoteria((prev) => [...prev, newLotto]);
    setLotteriesPolla((prev) => [...prev, newLotto]);
    handleAddHistoryLog({
      title: 'Nueva Lotería',
      category: 'ajuste',
      user: currentUser.name,
      description: `Lotería ${newLotto.name} agregada al catálogo de sorteos`,
      type: 'info'
    });
  };

  const handleUpdateLotteries = (updatedLottos: Lottery[]) => {
    setLotteriesLoteria(updatedLottos);
    setLotteriesPolla(updatedLottos);
  };

  const handleRestoreDatabase = (backup: BackupData) => {
    // 1. Lotteries
    if (Array.isArray(backup.lotteries) && backup.lotteries.length > 0) {
      setLotteriesLoteria(backup.lotteries);
      setLotteriesPolla(backup.lotteries);
      try {
        localStorage.setItem('club_suerte_lotteries_loteria', JSON.stringify(backup.lotteries));
        localStorage.setItem('club_suerte_lotteries_polla', JSON.stringify(backup.lotteries));
      } catch (e) {
        console.error('Error saving lotteries to localStorage', e);
      }
    }

    // 2. Draws
    if (Array.isArray(backup.draws)) {
      setDraws(backup.draws);
      try {
        localStorage.setItem('club_suerte_draws', JSON.stringify(backup.draws));
      } catch (e) {
        console.error('Error saving draws to localStorage', e);
      }
    }

    // 3. Tickets
    if (Array.isArray(backup.tickets)) {
      setTickets(backup.tickets);
      try {
        localStorage.setItem('club_suerte_tickets', JSON.stringify(backup.tickets));
      } catch (e) {
        console.error('Error saving tickets to localStorage', e);
      }
    }

    // 4. Players
    if (Array.isArray(backup.players) && backup.players.length > 0) {
      setPlayers(backup.players);
      try {
        localStorage.setItem('club_suerte_players', JSON.stringify(backup.players));
      } catch (e) {
        console.error('Error saving players to localStorage', e);
      }
    }

    // 5. Banca config
    if (backup.bancaConfig) {
      setBancaConfig(backup.bancaConfig);
      try {
        localStorage.setItem('club_suerte_banca_config', JSON.stringify(backup.bancaConfig));
      } catch (e) {
        console.error('Error saving bancaConfig to localStorage', e);
      }
    }

    // 6. Betting config
    if (backup.bettingConfig) {
      setBettingConfig(backup.bettingConfig);
      try {
        localStorage.setItem('club_suerte_betting_config', JSON.stringify(backup.bettingConfig));
      } catch (e) {
        console.error('Error saving bettingConfig to localStorage', e);
      }
    }

    // 7. Current User (safeguard: role must be operator or admin)
    if (backup.currentUser) {
      const safeRole = backup.currentUser.role === 'admin' ? 'admin' : 'operator';
      const safeUser: User = { ...backup.currentUser, role: safeRole };
      setCurrentUser(safeUser);
      try {
        localStorage.setItem('club_suerte_user', JSON.stringify(safeUser));
      } catch (e) {
        console.error('Error saving currentUser to localStorage', e);
      }
    }

    // 8. History Logs
    if (Array.isArray(backup.historyLogs) && backup.historyLogs.length > 0) {
      const restoredNotice: HistoryLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        category: 'sistema',
        title: 'Copia de Seguridad Restaurada',
        description: `Base de datos restaurada con éxito. Registros: ${backup.tickets?.length || 0} tickets, ${backup.players?.length || 0} jugadores y ${backup.draws?.length || 0} sorteos.`,
        user: currentUser.name,
        type: 'success',
      };
      const merged = [restoredNotice, ...backup.historyLogs];
      setHistoryLogs(merged);
      try {
        localStorage.setItem('club_suerte_history_logs', JSON.stringify(merged));
      } catch (e) {
        console.error('Error saving history logs to localStorage', e);
      }
    } else {
      handleAddHistoryLog({
        title: 'Copia de Seguridad Restaurada',
        category: 'sistema',
        user: currentUser.name,
        description: `Base de datos restaurada con éxito. Registros: ${backup.tickets?.length || 0} tickets y ${backup.players?.length || 0} jugadores.`,
        type: 'success',
      });
    }
  };

  const handleExecuteDraw = (drawId: string, winningAnimal: Animalito) => {
    // 1. Mark draw completed with winning animal
    const targetDraw = draws.find(d => d.id === drawId);
    setDraws((prev) =>
      prev.map((d) =>
        d.id === drawId
          ? {
              ...d,
              status: 'completed' as const,
              winningAnimal,
            }
          : d
      )
    );

    handleAddHistoryLog({
      title: 'Sorteo Ejecutado',
      category: 'sorteo',
      user: currentUser.name,
      description: `${targetDraw?.lotteryName || 'Sorteo'} ${targetDraw?.time || ''} - Ganador: #${winningAnimal.number} ${winningAnimal.name}`,
      type: 'success'
    });

    // 2. Evaluate all tickets containing bets for this draw
    let totalWinsForUser = 0;
    setTickets((prev) =>
      prev.map((t) => {
        const itemForThisDraw = t.items.find(
          (item) => item.drawId === drawId || (item.lotteryId === targetDraw?.lotteryId && item.drawTime === targetDraw?.time)
        );

        if (itemForThisDraw) {
          const isWinner = itemForThisDraw.animalNumber === winningAnimal.number;
          if (isWinner) {
            const payout = itemForThisDraw.amount * 30; // 30x standard animalito payout
            if (t.userId === currentUser.id) {
              totalWinsForUser += (payout - (t.actualPayout || 0));
            }
            return {
              ...t,
              status: 'won' as const,
              actualPayout: payout,
            };
          } else if (t.status === 'pending') {
            // Check if all hours in the ticket have completed before marking lost
            return {
              ...t,
              status: 'lost' as const,
              actualPayout: 0,
            };
          }
        }
        return t;
      })
    );

    // 3. Credit winning user balance if applicable
    if (totalWinsForUser > 0) {
      setCurrentUser((prev) => ({
        ...prev,
        balance: prev.balance + totalWinsForUser,
        totalWins: prev.totalWins + 1,
      }));
    }
  };

  const isDark = theme === 'dark';
  const isOperatorOrAdmin = currentUser.role === 'admin' || currentUser.role === 'operator';

  return (
    <div 
      data-theme={theme}
      className={`min-h-screen ${isDark ? 'dark bg-slate-950 text-slate-100' : 'light light-theme bg-[#f0f2f8] text-[#182238]'} font-sans selection:bg-[#10b981] selection:text-white antialiased transition-colors md:flex`}
    >
      
      {/* App Navigation Sidebar (Vertical Left Sidebar) */}
      <Header
        currentUser={currentUser}
        onUserUpdate={setCurrentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        onThemeChange={setTheme}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-12">
        {(activeTab === 'polla' || activeTab === 'polla-results') && (
          <LoteriaApuestas
            initialMainTab={activeTab === 'polla-results' ? 'resultados' : 'terminal'}
            theme={theme}
            currentUser={currentUser}
            onUserUpdate={setCurrentUser}
            players={players}
            onAddPlayer={handleAddPlayer}
            onUpdatePlayer={handleUpdatePlayer}
            draws={draws}
            onAddTicket={handleAddTicket}
            lotteries={lotteriesLoteria}
            onAddLottery={(newLot) => setLotteriesLoteria((prev) => [...prev, newLot])}
            onUpdateLotteries={setLotteriesLoteria}
            bettingConfig={bettingConfig}
            onUpdateBettingConfig={setBettingConfig}
            bancaConfig={bancaConfig}
            incomingMessages={incomingMessages}
            onUpdateDraws={setDraws}
            tickets={tickets}
            onUpdateTickets={setTickets}
            onUpdatePlayers={setPlayers}
            onAddHistoryLog={handleAddHistoryLog}
            onOpenWheelModal={(d) => setModalDraw(d)}
          />
        )}

        {activeTab === 'tickets' && (
          <TicketHistory
            theme={theme}
            mode="loteria"
            tickets={tickets}
            draws={draws}
            bancaConfig={bancaConfig}
            currentUser={currentUser}
            players={players}
            lotteries={lotteriesLoteria}
            onNavigateToBetting={() => setActiveTab('polla')}
            onDeleteTicketsByDate={handleDeleteTicketsByDate}
            onUpdateTickets={setTickets}
            onUpdateBancaConfig={setBancaConfig}
            onUserUpdate={setCurrentUser}
            onUpdatePlayers={setPlayers}
            onAddHistoryLog={handleAddHistoryLog}
          />
        )}

        {(activeTab === 'betting' || activeTab === 'tripleta' || activeTab === 'polla-results-betting' || activeTab === 'tripleta-results') && (
          <BettingTerminal
            initialMainTab={activeTab === 'polla-results-betting' || activeTab === 'tripleta-results' ? 'resultados' : 'terminal'}
            initialBetType={activeTab === 'tripleta' || activeTab === 'tripleta-results' ? 'tripleta' : 'single'}
            initialResultsCategory={activeTab === 'tripleta-results' ? 'tripleta' : 'polla'}
            onBetTypeChange={(type) => setActiveTab(type === 'tripleta' ? 'tripleta' : 'betting')}
            onResultsCategoryChange={(category) => setActiveTab(category === 'tripleta' ? 'tripleta-results' : 'polla-results-betting')}
            theme={theme}
            currentUser={currentUser}
            onUserUpdate={setCurrentUser}
            players={players}
            onAddPlayer={handleAddPlayer}
            onUpdatePlayer={handleUpdatePlayer}
            draws={draws}
            onAddTicket={handleAddTicket}
            lotteries={lotteriesPolla}
            onAddLottery={(newLot) => setLotteriesPolla((prev) => [...prev, newLot])}
            onUpdateLotteries={setLotteriesPolla}
            bettingConfig={bettingConfig}
            onUpdateBettingConfig={setBettingConfig}
            bancaConfig={bancaConfig}
            incomingMessages={incomingMessages}
            onUpdateDraws={setDraws}
            tickets={tickets}
            onUpdateTickets={setTickets}
            onUpdatePlayers={setPlayers}
            onAddHistoryLog={handleAddHistoryLog}
            onOpenWheelModal={(d) => setModalDraw(d)}
          />
        )}

        {activeTab === 'polla-tickets' && (
          <TicketHistory
            theme={theme}
            mode="polla"
            tickets={tickets}
            draws={draws}
            bancaConfig={bancaConfig}
            currentUser={currentUser}
            players={players}
            lotteries={lotteriesPolla}
            onNavigateToBetting={() => setActiveTab('betting')}
            onDeleteTicketsByDate={handleDeleteTicketsByDate}
            onUpdateTickets={setTickets}
            onUpdateBancaConfig={setBancaConfig}
            onUserUpdate={setCurrentUser}
            onUpdatePlayers={setPlayers}
            onAddHistoryLog={handleAddHistoryLog}
          />
        )}

        {activeTab === 'tripleta-tickets' && (
          <TicketHistory
            theme={theme}
            mode="tripleta"
            tickets={tickets}
            draws={draws}
            bancaConfig={bancaConfig}
            currentUser={currentUser}
            players={players}
            lotteries={lotteriesPolla}
            onNavigateToBetting={() => setActiveTab('tripleta')}
            onDeleteTicketsByDate={handleDeleteTicketsByDate}
            onUpdateTickets={setTickets}
            onUpdateBancaConfig={setBancaConfig}
            onUserUpdate={setCurrentUser}
            onUpdatePlayers={setPlayers}
            onAddHistoryLog={handleAddHistoryLog}
          />
        )}

        {activeTab === 'financials' && (
          !isOperatorOrAdmin ? (
            <RestrictedOperationScreen
              currentUser={currentUser}
              onUserUpdate={setCurrentUser}
              onNavigateToTab={setActiveTab}
              tabName="el Reporte Financiero"
              theme={theme}
            />
          ) : (
            <FinancialReports
              tickets={tickets}
              draws={draws}
              bancaConfig={bancaConfig}
              theme={theme}
            />
          )
        )}

        {(activeTab === 'whatsapp' || activeTab.startsWith('whatsapp-')) && (
          !isOperatorOrAdmin ? (
            <RestrictedOperationScreen
              currentUser={currentUser}
              onUserUpdate={setCurrentUser}
              onNavigateToTab={setActiveTab}
              tabName="el Centro de WhatsApp y Bot"
              theme={theme}
            />
          ) : (
            <WhatsAppAgentCenter
              initialSubTab={
                activeTab === 'whatsapp-results'
                  ? 'resultados'
                  : activeTab === 'whatsapp-broadcast'
                  ? 'broadcast'
                  : activeTab === 'whatsapp-history'
                  ? 'history'
                  : 'agent'
              }
              theme={theme}
              notifications={notifications}
              draws={draws}
              onAddNotification={(n) => setNotifications((prev) => [n, ...prev])}
              players={players}
              onAddPlayer={handleAddPlayer}
              onUpdatePlayer={handleUpdatePlayer}
              onAddTicket={handleAddTicket}
              lotteries={lotteriesPolla}
              bettingConfig={bettingConfig}
              onAddHistoryLog={handleAddHistoryLog}
              incomingMessages={incomingMessages}
              onAddIncomingMessage={(msg) => setIncomingMessages((prev) => [msg, ...prev])}
              onNavigateToTab={(tab) => setActiveTab(tab)}
            />
          )
        )}

        {(activeTab === 'admin' || activeTab.startsWith('admin-')) && (
          !isOperatorOrAdmin ? (
            <RestrictedOperationScreen
              currentUser={currentUser}
              onUserUpdate={setCurrentUser}
              onNavigateToTab={setActiveTab}
              tabName="el Panel de Administración y Control"
              theme={theme}
            />
          ) : (
            <AdminPanel
              theme={theme}
              initialSubTab={activeTab}
              draws={draws}
              currentUser={currentUser}
              onUserUpdate={setCurrentUser}
              players={players}
              onAddPlayer={handleAddPlayer}
              onUpdatePlayer={handleUpdatePlayer}
              onOpenWheelModal={(d) => setModalDraw(d)}
              onAddDraw={(d) => setDraws((prev) => [...prev, d])}
              tickets={tickets}
              lotteries={lotteriesLoteria}
              onAddLottery={(newLot) => setLotteriesLoteria((prev) => [...prev, newLot])}
              onUpdateLotteries={setLotteriesLoteria}
              lotteriesLoteria={lotteriesLoteria}
              onUpdateLotteriesLoteria={setLotteriesLoteria}
              lotteriesPolla={lotteriesPolla}
              onUpdateLotteriesPolla={setLotteriesPolla}
              bettingConfig={bettingConfig}
              onUpdateBettingConfig={setBettingConfig}
              bancaConfig={bancaConfig}
              onUpdateBancaConfig={setBancaConfig}
              onUpdateDraws={setDraws}
              onUpdateTickets={setTickets}
              onUpdatePlayers={setPlayers}
              onAddHistoryLog={handleAddHistoryLog}
              onNavigateToTab={(tab) => setActiveTab(tab)}
            />
          )
        )}

        {(activeTab === 'settings' || activeTab.startsWith('settings-')) && (
          !isOperatorOrAdmin ? (
            <RestrictedOperationScreen
              currentUser={currentUser}
              onUserUpdate={setCurrentUser}
              onNavigateToTab={setActiveTab}
              tabName="la Configuración y Ajustes del Sistema"
              theme={theme}
            />
          ) : (
            <SettingsModule
              initialSubSection={activeTab}
              currentUser={currentUser}
              onUserUpdate={setCurrentUser}
              players={players}
              onAddPlayer={handleAddPlayer}
              onUpdatePlayer={handleUpdatePlayer}
              onDeletePlayer={handleDeletePlayer}
              onUpdatePlayers={setPlayers}
              onRestoreDatabase={handleRestoreDatabase}
              theme={theme}
              onThemeChange={setTheme}
              lotteries={lotteriesLoteria}
              onUpdateLotteries={setLotteriesLoteria}
              lotteriesLoteria={lotteriesLoteria}
              onUpdateLotteriesLoteria={setLotteriesLoteria}
              lotteriesPolla={lotteriesPolla}
              onUpdateLotteriesPolla={setLotteriesPolla}
              draws={draws}
              onUpdateDraws={setDraws}
              tickets={tickets}
              onUpdateTickets={setTickets}
              bancaConfig={bancaConfig}
              onUpdateBancaConfig={setBancaConfig}
              bettingConfig={bettingConfig}
              onUpdateBettingConfig={setBettingConfig}
              historyLogs={historyLogs}
              onAddHistoryLog={handleAddHistoryLog}
              onClearHistoryLogs={handleClearHistoryLogs}
            />
          )
        )}
      </main>

      {/* Wheel Spin Sorteo Modal */}
      {modalDraw && (
        <DrawWheelModal
          draw={modalDraw}
          onClose={() => setModalDraw(null)}
          onExecuteDraw={handleExecuteDraw}
          tickets={tickets}
        />
      )}

      {/* Footer */}
      <footer className={`border-t ${isDark ? 'border-slate-800/80 bg-slate-950' : 'border-slate-200 bg-white'} py-6 text-center text-xs space-y-1 transition-colors mt-auto`}>
        <p className={`font-bold ${isDark ? 'text-slate-400' : 'text-slate-700'}`}>
          Polla Flor de Margarita &copy; {new Date().getFullYear()} — Agencia Oficial de Animalitos
        </p>
        <p className={`text-[11px] ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
          Sistema integral de gestión automatizada de apuestas y loterias Polla Flor de Margarita
        </p>
      </footer>
      </div>

    </div>
  );
}
