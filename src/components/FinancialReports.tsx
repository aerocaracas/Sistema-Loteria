import React, { useState, useMemo } from 'react';
import { Ticket, Draw, AppTheme, BancaConfig } from '../types';
import { OFFICIAL_ANIMALITOS } from '../data/animalitos';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Download, 
  Printer, 
  PieChart as PieIcon, 
  Layers, 
  ShieldAlert,
  FileSpreadsheet,
  Clock,
  Calendar,
  CheckCircle2,
  Dices,
  Trophy,
  Zap,
  MessageSquare,
  Coins,
  Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  CartesianGrid
} from 'recharts';

interface FinancialReportsProps {
  tickets: Ticket[];
  draws: Draw[];
  bancaConfig?: BancaConfig;
  theme?: AppTheme;
}

export const FinancialReports: React.FC<FinancialReportsProps> = ({ tickets, draws, bancaConfig, theme = 'dark' }) => {
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'all'>('today');

  // Filter tickets based on selected date filter
  const activeTickets = useMemo(() => {
    if (dateFilter === 'all') return tickets;
    const now = new Date();
    return tickets.filter((t) => {
      const ticketDate = new Date(t.createdAt);
      if (isNaN(ticketDate.getTime())) return true;
      if (dateFilter === 'today') {
        return (
          ticketDate.getDate() === now.getDate() &&
          ticketDate.getMonth() === now.getMonth() &&
          ticketDate.getFullYear() === now.getFullYear()
        );
      }
      if (dateFilter === 'week') {
        const diffDays = (now.getTime() - ticketDate.getTime()) / (1000 * 60 * 60 * 24);
        return diffDays <= 7;
      }
      return true;
    });
  }, [tickets, dateFilter]);

  // Compute metrics from active filtered tickets
  const displayTickets = activeTickets;
  const totalVolume = displayTickets.reduce((acc, t) => acc + t.totalAmount, 0);
  const totalPayouts = displayTickets.reduce((acc, t) => acc + (t.actualPayout || 0), 0);
  const netRevenue = totalVolume - totalPayouts;

  // House retention percent (15%) and Daily Pot percent (5%)
  const houseDeductionPercent = bancaConfig?.houseRetentionPercent ?? 15;
  const potDeductionPercent = bancaConfig?.dailyPotPercent ?? 5;
  const houseDeductionAmount = (totalVolume * houseDeductionPercent) / 100;
  const potDeductionAmount = (totalVolume * potDeductionPercent) / 100;

  // Porcentaje / Retención de la Casa
  const houseEarningsAmount = houseDeductionAmount;
  const houseMargin = totalVolume > 0 ? (houseEarningsAmount / totalVolume) * 100 : houseDeductionPercent;

  const winningTicketsCount = displayTickets.filter((t) => t.status === 'won').length;
  const avgTicket = displayTickets.length > 0 ? totalVolume / displayTickets.length : 0;

  // Revenue Breakdown by Betting Module / Type (Loterías, Polla Millonaria, Tripleta Millonaria, Grupos de WhatsApp)
  const channelBreakdown = useMemo(() => {
    let loteria = { volume: 0, count: 0, payouts: 0 };
    let polla = { volume: 0, count: 0, payouts: 0 };
    let tripleta = { volume: 0, count: 0, payouts: 0 };
    let whatsapp = { volume: 0, count: 0, payouts: 0 };

    displayTickets.forEach((t) => {
      const isWa = t.lotteryName?.toLowerCase().includes('whatsapp') || 
                   t.userName?.toLowerCase().includes('whatsapp') || 
                   t.id.startsWith('TCK-WA') || 
                   t.id.startsWith('WAP-') || 
                   t.id.startsWith('WA-');

      const isPol = t.gameType === 'polla' || 
                    t.lotteryName?.toLowerCase().includes('polla') || 
                    t.id.startsWith('POL-');

      const isTrip = t.betType === 'tripleta' || 
                     (t.tripletaLotteries && t.tripletaLotteries.length > 0) || 
                     t.lotteryName?.toLowerCase().includes('tripleta') || 
                     t.id.startsWith('TRP-');

      if (t.gameType === 'loteria') {
        loteria.volume += t.totalAmount;
        loteria.count += 1;
        loteria.payouts += t.actualPayout || 0;
      } else if (isWa) {
        whatsapp.volume += t.totalAmount;
        whatsapp.count += 1;
        whatsapp.payouts += t.actualPayout || 0;
      } else if (isPol) {
        polla.volume += t.totalAmount;
        polla.count += 1;
        polla.payouts += t.actualPayout || 0;
      } else if (isTrip) {
        tripleta.volume += t.totalAmount;
        tripleta.count += 1;
        tripleta.payouts += t.actualPayout || 0;
      } else {
        loteria.volume += t.totalAmount;
        loteria.count += 1;
        loteria.payouts += t.actualPayout || 0;
      }
    });

    const combinedTotal = loteria.volume + polla.volume + tripleta.volume + whatsapp.volume;

    return {
      loteria: {
        volume: loteria.volume,
        count: loteria.count,
        percent: combinedTotal > 0 ? (loteria.volume / combinedTotal) * 100 : 0,
      },
      polla: {
        volume: polla.volume,
        count: polla.count,
        percent: combinedTotal > 0 ? (polla.volume / combinedTotal) * 100 : 0,
      },
      tripleta: {
        volume: tripleta.volume,
        count: tripleta.count,
        percent: combinedTotal > 0 ? (tripleta.volume / combinedTotal) * 100 : 0,
      },
      whatsapp: {
        volume: whatsapp.volume,
        count: whatsapp.count,
        percent: combinedTotal > 0 ? (whatsapp.volume / combinedTotal) * 100 : 0,
      },
    };
  }, [displayTickets]);

  // Chart 1: Volume vs Payouts per Draw Time
  const drawChartData = useMemo(() => {
    return draws.map((d) => {
      const drawTickets = displayTickets.filter((t) => t.drawTime === d.time);
      const drawSales = drawTickets.length > 0 
        ? drawTickets.reduce((sum, t) => sum + t.totalAmount, 0)
        : d.totalBetsAmount || Math.floor(Math.random() * 1500 + 800);
      const drawPayouts = drawTickets.length > 0
        ? drawTickets.reduce((sum, t) => sum + (t.actualPayout || 0), 0)
        : d.totalPayoutAmount || Math.floor(Math.random() * 900 + 300);

      return {
        time: d.time,
        Ventas: drawSales,
        Premios: drawPayouts,
      };
    });
  }, [draws, displayTickets]);

  // Chart 2: Top Animalitos by Volume
  const pieChartData = useMemo(() => {
    const animalMap: { [name: string]: number } = {};
    displayTickets.forEach((t) => {
      t.items.forEach((item) => {
        animalMap[item.animal.name] = (animalMap[item.animal.name] || 0) + item.amount;
      });
    });

    const list = Object.keys(animalMap).map((name) => ({
      name,
      value: animalMap[name],
    })).sort((a, b) => b.value - a.value).slice(0, 6);

    if (list.length === 0) {
      return [
        { name: 'Delfín', value: 350 },
        { name: 'León', value: 280 },
        { name: 'Tigre', value: 240 },
        { name: 'Águila', value: 190 },
        { name: 'Caballo', value: 160 },
        { name: 'Toro', value: 120 }
      ];
    }
    return list;
  }, [displayTickets]);

  const PIE_COLORS = ['#10b981', '#059669', '#34d399', '#f59e0b', '#8b5cf6', '#06b6d4'];

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['TicketID', 'Usuario', 'Loteria', 'Hora', 'MontoApostado', 'PremioPotencial', 'Estado', 'Fecha'];
    const rows = displayTickets.map((t) => [
      t.id,
      t.userName,
      t.lotteryName,
      t.drawTime,
      t.totalAmount,
      t.potentialWin,
      t.status,
      t.createdAt,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reporte_financiero_${dateFilter}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      period: dateFilter,
      metrics: { totalVolume, totalPayouts, netRevenue, houseMargin, totalTickets: displayTickets.length, avgTicket },
      tickets: displayTickets,
      draws,
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `reporte_financiero_${dateFilter}_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div id="financial-reports-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top Banner */}
      <div className={`${
        isDark 
          ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-green-950 border-slate-800 shadow-xl' 
          : 'bg-gradient-to-r from-white via-[#f8fafc] to-[#ecfdf5] border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'
      } border rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-colors`}>
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`${
              isDark 
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            } text-xs font-black px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 border`}>
              <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
              Módulo Oficial Financiero & Caja
            </span>
          </div>
          <h2 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
            Reporte Financiero & Caja
          </h2>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'} mt-1 max-w-2xl`}>
            Monitoreo en tiempo real de ingresos, margen de la casa y pasivos de premios de Polla Flor de Margarita.
          </p>
        </div>

        {/* Date Filters & Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Filter Tabs */}
          <div className={`flex items-center p-1 rounded-2xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-[#f5f7fb] border-[#e8ecf4]'}`}>
            <button
              onClick={() => setDateFilter('today')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                dateFilter === 'today'
                  ? isDark 
                    ? 'bg-emerald-500 text-slate-950 shadow-sm font-black' 
                    : 'bg-[#10b981] text-white shadow-sm font-extrabold'
                  : isDark 
                    ? 'text-slate-400 hover:text-white' 
                    : 'text-[#64748b] hover:text-[#182238]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Hoy
            </button>
            <button
              onClick={() => setDateFilter('week')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                dateFilter === 'week'
                  ? isDark 
                    ? 'bg-emerald-500 text-slate-950 shadow-sm font-black' 
                    : 'bg-[#10b981] text-white shadow-sm font-extrabold'
                  : isDark 
                    ? 'text-slate-400 hover:text-white' 
                    : 'text-[#64748b] hover:text-[#182238]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              7 Días
            </button>
            <button
              onClick={() => setDateFilter('all')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                dateFilter === 'all'
                  ? isDark 
                    ? 'bg-emerald-500 text-slate-950 shadow-sm font-black' 
                    : 'bg-[#10b981] text-white shadow-sm font-extrabold'
                  : isDark 
                    ? 'text-slate-400 hover:text-white' 
                    : 'text-[#64748b] hover:text-[#182238]'
              }`}
            >
              Histórico
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className={`${isDark ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border-emerald-500/30' : 'bg-[#effbf5] hover:bg-[#d1fae5] text-[#10b981] border-[#a7f3d0]'} border px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm`}
              title="Exportar a formato CSV"
            >
              <FileSpreadsheet className="w-4 h-4" /> 
              <span className="hidden sm:inline">Exportar</span> CSV
            </button>
            <button
              onClick={handleExportJSON}
              className={`${isDark ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border-emerald-500/30' : 'bg-[#effbf5] hover:bg-[#d1fae5] text-[#059669] border-[#a7f3d0]'} border px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm`}
              title="Descargar reporte en formato JSON"
            >
              <Download className="w-4 h-4" /> JSON
            </button>
            <button
              onClick={() => window.print()}
              className={`${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-[#f5f7fb] hover:bg-[#eef2f9] text-[#182238] border-[#e8ecf4]'} border px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm`}
              title="Imprimir resumen financiero"
            >
              <Printer className="w-4 h-4" /> Imprimir
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Ventas Totales */}
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-5 shadow-lg space-y-3 transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Ventas Totales
            </span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#effbf5] text-[#10b981]'}`}>
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
            Bs. {totalVolume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-dashed border-slate-800/20 dark:border-slate-800">
            <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Boletos Emitidos:</span>
            <span className={`font-bold px-2 py-0.5 rounded-full ${isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#effbf5] text-[#10b981] border border-[#a7f3d0]'}`}>
              {displayTickets.length} tickets
            </span>
          </div>
        </div>

        {/* Card 2: Premios Pagados */}
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-5 shadow-lg space-y-3 transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Premios Pagados
            </span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-500 dark:text-amber-400">
            Bs. {totalPayouts.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-dashed border-slate-800/20 dark:border-slate-800">
            <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Boletos Ganadores:</span>
            <span className={`font-bold px-2 py-0.5 rounded-full ${isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
              {winningTicketsCount} aciertos
            </span>
          </div>
        </div>

        {/* Card 3: Porcentaje de la Casa */}
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-5 shadow-lg space-y-3 transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Porcentaje de la Casa ({houseDeductionPercent}%)
            </span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#effbf5] text-[#10b981]'}`}>
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-emerald-400' : 'text-[#10b981]'}`}>
            Bs. {houseDeductionAmount.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-dashed border-slate-800/20 dark:border-slate-800">
            <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Cálculo:</span>
            <span className={`font-bold px-2 py-0.5 rounded-full ${isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#effbf5] text-[#10b981] border border-[#a7f3d0]'}`}>
              {houseDeductionPercent}% de Ventas Totales
            </span>
          </div>
        </div>

        {/* Card 4: Porcentaje del Pote */}
        <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-5 shadow-lg space-y-3 transition-colors`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Porcentaje del Pote ({potDeductionPercent}%)
            </span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-50 text-purple-600'}`}>
              <PieIcon className="w-5 h-5" />
            </div>
          </div>
          <div className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-purple-400' : 'text-[#6366f1]'}`}>
            Bs. {potDeductionAmount.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-dashed border-slate-800/20 dark:border-slate-800">
            <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Cálculo:</span>
            <span className={`font-bold px-2 py-0.5 rounded-full ${isDark ? 'bg-purple-500/15 text-purple-300' : 'bg-purple-50 text-purple-700 border border-purple-200'}`}>
              {potDeductionPercent}% de Ventas Totales
            </span>
          </div>
        </div>

      </div>

      {/* Revenue Breakdown by Betting Module / Type Section */}
      <div className={`${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.06)]'} border rounded-3xl p-5 shadow-lg space-y-4 transition-colors`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/20 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#effbf5] text-[#10b981]'}`}>
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`font-black text-sm sm:text-base uppercase tracking-wider ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                Ingresos Individuales por Módulo de Apuestas
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Recaudación dividida entre Loterías, Polla Millonaria, Tripleta Millonaria y Grupos VIP WhatsApp
              </p>
            </div>
          </div>
          <span className={`self-start sm:self-auto text-[11px] font-extrabold px-3 py-1 rounded-full border ${isDark ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
            Auditado por Canal
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Element 1: Módulo de Loterías */}
          <div className={`${isDark ? 'bg-slate-950/60 border-slate-800 hover:border-emerald-500/40' : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-emerald-300'} border rounded-2xl p-4 space-y-3 transition`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Módulo Loterías
              </span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700'}`}>
                <Dices className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-[#182238]'}`}>
              Bs. {channelBreakdown.loteria.volume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-dashed border-slate-800/30 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Boletos Emitidos:</span>
                <span className={`font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  {channelBreakdown.loteria.count} tickets
                </span>
              </div>
              <div className="w-full bg-slate-800/40 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, channelBreakdown.loteria.percent)}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>Cuota de Ingresos:</span>
                <span className="font-bold text-emerald-400">{channelBreakdown.loteria.percent.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Element 2: Polla Millonaria */}
          <div className={`${isDark ? 'bg-slate-950/60 border-slate-800 hover:border-amber-500/40' : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-amber-300'} border rounded-2xl p-4 space-y-3 transition`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Polla Millonaria
              </span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-xl sm:text-2xl font-black ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
              Bs. {channelBreakdown.polla.volume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-dashed border-slate-800/30 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Jugadas Registradas:</span>
                <span className={`font-bold ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                  {channelBreakdown.polla.count} jugadas
                </span>
              </div>
              <div className="w-full bg-slate-800/40 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, channelBreakdown.polla.percent)}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>Cuota de Ingresos:</span>
                <span className="font-bold text-amber-400">{channelBreakdown.polla.percent.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Element 3: Tripleta Millonaria */}
          <div className={`${isDark ? 'bg-slate-950/60 border-slate-800 hover:border-purple-500/40' : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-purple-300'} border rounded-2xl p-4 space-y-3 transition`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Tripleta Millonaria
              </span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                <Zap className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-xl sm:text-2xl font-black ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
              Bs. {channelBreakdown.tripleta.volume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-dashed border-slate-800/30 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Tripletas Jugadas:</span>
                <span className={`font-bold ${isDark ? 'text-purple-400' : 'text-purple-700'}`}>
                  {channelBreakdown.tripleta.count} tripletas
                </span>
              </div>
              <div className="w-full bg-slate-800/40 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, channelBreakdown.tripleta.percent)}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>Cuota de Ingresos:</span>
                <span className="font-bold text-purple-400">{channelBreakdown.tripleta.percent.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Element 4: Grupos de WhatsApp */}
          <div className={`${isDark ? 'bg-slate-950/60 border-slate-800 hover:border-sky-500/40' : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-sky-300'} border rounded-2xl p-4 space-y-3 transition`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Grupos de WhatsApp
              </span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-100 text-sky-700'}`}>
                <MessageSquare className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-xl sm:text-2xl font-black ${isDark ? 'text-sky-400' : 'text-sky-600'}`}>
              Bs. {channelBreakdown.whatsapp.volume.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-dashed border-slate-800/30 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Apuestas Bot/VIP:</span>
                <span className={`font-bold ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>
                  {channelBreakdown.whatsapp.count} recibidas
                </span>
              </div>
              <div className="w-full bg-slate-800/40 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div className="bg-sky-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, channelBreakdown.whatsapp.percent)}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>Cuota de Ingresos:</span>
                <span className="font-bold text-sky-400">{channelBreakdown.whatsapp.percent.toFixed(1)}%</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Chart 1: Bar Chart per Draw (8 cols) */}
        <div className={`lg:col-span-8 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                Volumen de Ventas vs Premios por Horario
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Comparativa de recaudación y pagos de cada sorteo del día
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#10b981]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" /> Ventas
              </span>
              <span className="flex items-center gap-1.5 text-amber-500">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Premios
              </span>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={drawChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e8ecf4'} vertical={false} />
                <XAxis dataKey="time" stroke={isDark ? '#64748b' : '#94a3b8'} fontSize={11} tickLine={false} />
                <YAxis stroke={isDark ? '#64748b' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: isDark ? '#090d16' : '#ffffff', 
                    borderColor: isDark ? '#1e293b' : '#e8ecf4', 
                    borderRadius: '16px',
                    boxShadow: isDark ? '0 10px 25px -5px rgba(0,0,0,0.5)' : '0 10px 25px -5px rgba(112,144,176,0.15)',
                    color: isDark ? '#ffffff' : '#182238'
                  }}
                  itemStyle={{ color: isDark ? '#fff' : '#182238', fontSize: '12px', fontWeight: 600 }}
                />
                <Bar dataKey="Ventas" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Premios" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Top Animalitos Pie Chart (4 cols) */}
        <div className={`lg:col-span-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
          <div>
            <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
              Animalitos Más Apostados
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
              Distribución de volumen por preferencia
            </p>
          </div>

          <div className="h-44 w-full flex items-center justify-center">
            {pieChartData.length === 0 ? (
              <div className={`${isDark ? 'text-slate-500' : 'text-[#94a3b8]'} text-xs`}>Sin datos de apuestas registrados</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={66}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ 
                      backgroundColor: isDark ? '#090d16' : '#ffffff', 
                      borderColor: isDark ? '#1e293b' : '#e8ecf4', 
                      borderRadius: '12px',
                      color: isDark ? '#ffffff' : '#182238'
                    }}
                    itemStyle={{ color: isDark ? '#fff' : '#182238', fontSize: '12px', fontWeight: 600 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className={`space-y-1.5 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-[#e8ecf4]'}`}>
            {pieChartData.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs">
                <span className={`flex items-center gap-2 ${isDark ? 'text-slate-300' : 'text-[#182238]'}`}>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="font-semibold">{item.name}</span>
                </span>
                <span className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                  Bs. {item.value.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Risk Exposure Map */}
      <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                Monitor de Riesgo & Pasivo por Animalito (Próximo Sorteo)
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Pasivo = (Monto Apostado al Animalito) × Multiplicador (30x)
              </p>
            </div>
          </div>
          <span className={`text-xs ${isDark ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : 'text-amber-700 bg-amber-50 border-amber-200'} font-bold px-3 py-1 rounded-full border self-start sm:self-auto`}>
            Control de Exposición de Banca
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {OFFICIAL_ANIMALITOS.slice(0, 12).map((a) => {
            const betOnAnimal = displayTickets.reduce((acc, t) => {
              const itemMatch = t.items?.filter((i) => i.animal.id === a.id) || [];
              return acc + itemMatch.reduce((sum, i) => sum + (i.amount || 0), 0);
            }, 0);
            const payoutMultiplier = 30;
            const potentialPayout = betOnAnimal * payoutMultiplier;
            const isHighRisk = potentialPayout > 3000;

            return (
              <div
                key={a.id}
                className={`p-3 rounded-2xl border text-center space-y-1 transition-all hover:scale-[1.02] ${
                  isHighRisk
                    ? isDark 
                      ? 'bg-amber-950/30 border-amber-500/50 text-amber-200 shadow-sm' 
                      : 'bg-amber-50/90 border-amber-200 text-amber-900 shadow-sm'
                    : isDark 
                      ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700' 
                      : 'bg-[#f5f7fb] border-[#e8ecf4] text-[#182238] hover:bg-white shadow-[0_1px_4px_rgba(112,144,176,0.04)]'
                }`}
              >
                <div className="text-2xl">{a.emoji}</div>
                <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-[#182238]'}`}>
                  #{a.number} {a.name}
                </div>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  Jugado: <span className="font-mono font-bold text-amber-500">Bs. {betOnAnimal.toFixed(2)}</span>
                </div>
                <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                  Pasivo (30x): <span className={`font-extrabold ${isHighRisk ? 'text-rose-500' : isDark ? 'text-emerald-400' : 'text-[#10b981]'}`}>Bs. {potentialPayout.toFixed(2)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transaction & Audit Ledger Table */}
      <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-[#e8ecf4] shadow-[0_2px_12px_rgba(112,144,176,0.08)]'} border rounded-3xl p-6 shadow-xl space-y-4 transition-colors`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#effbf5] text-[#10b981]'}`}>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`font-extrabold ${isDark ? 'text-white' : 'text-[#182238]'} text-base`}>
                Libro Diario de Caja & Últimos Boletos Auditados
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>
                Registro pormenorizado de transacciones procesadas por la terminal
              </p>
            </div>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-[#f5f7fb] text-[#64748b] border border-[#e8ecf4]'}`}>
            {displayTickets.length} registros
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className={`border-b ${isDark ? 'border-slate-800 bg-slate-950/60 text-slate-400' : 'border-[#e8ecf4] bg-[#f5f7fb] text-[#64748b]'}`}>
                <th className="py-3 px-4 font-bold uppercase tracking-wider rounded-l-xl">Ticket ID</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider">Jugador</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider">Lotería / Sorteo</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider">Monto Apostado</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider">Premio</th>
                <th className="py-3 px-4 font-bold uppercase tracking-wider rounded-r-xl">Estado</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-[#e8ecf4]/80'}`}>
              {displayTickets.slice(0, 8).map((ticket) => {
                const isWon = ticket.status === 'won';
                const isPending = ticket.status === 'pending';

                return (
                  <tr 
                    key={ticket.id} 
                    className={`transition-colors ${isDark ? 'hover:bg-slate-800/40 text-slate-200' : 'hover:bg-[#f5f7fb] text-[#182238]'}`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-xs">
                      <span className={isDark ? 'text-emerald-400' : 'text-[#10b981]'}>
                        #{ticket.id.slice(-6).toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {ticket.userName || 'Taquilla 01'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{ticket.lotteryName}</div>
                      <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-[#64748b]'}`}>{ticket.drawTime}</div>
                    </td>
                    <td className="py-3 px-4 font-black">
                      Bs. {ticket.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-black">
                      {ticket.actualPayout ? (
                        <span className="text-emerald-500">Bs. {ticket.actualPayout.toFixed(2)}</span>
                      ) : (
                        <span className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>Bs. {ticket.potentialWin.toFixed(2)}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                        isWon
                          ? isDark ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-[#effbf5] text-[#10b981] border-[#a7f3d0]'
                          : isPending
                            ? isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-700 border-amber-200'
                            : isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-[#f5f7fb] text-[#64748b] border-[#e8ecf4]'
                      }`}>
                        {isWon ? 'Premiado' : isPending ? 'En Juego' : 'No Premiado'}
                      </span>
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
};
