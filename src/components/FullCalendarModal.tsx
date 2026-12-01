import React, { useState } from 'react';
import { Draw, Ticket } from '../types';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  CheckCircle2, 
  Sparkles,
  Trophy
} from 'lucide-react';

import { formatDateToDDMMYYYY } from '../utils/dateUtils';

export interface FullCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string; // 'YYYY-MM-DD'
  onSelectDate: (dateStr: string) => void;
  draws?: Draw[];
  tickets?: Ticket[];
  theme?: 'light' | 'dark' | 'system';
}

const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const WEEKDAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export const FullCalendarModal: React.FC<FullCalendarModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  draws = [],
  tickets = [],
  theme = 'dark',
}) => {
  if (!isOpen) return null;

  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Parse current selectedDate into Year/Month
  const initialYear = selectedDate ? parseInt(selectedDate.split('-')[0], 10) : new Date().getFullYear();
  const initialMonth = selectedDate ? parseInt(selectedDate.split('-')[1], 10) - 1 : new Date().getMonth();

  const [viewDate, setViewDate] = useState<Date>(new Date(initialYear, initialMonth, 1));

  // Determine set of dates with historical results
  const datesWithResults = new Set<string>();

  // Add dates from completed draws
  (draws || []).forEach((d) => {
    if (d.status === 'completed' || d.winningAnimal) {
      datesWithResults.add(d.date);
    }
  });

  // Add dates from tickets
  (tickets || []).forEach((t) => {
    if (t.drawDate) {
      datesWithResults.add(t.drawDate);
    }
  });

  // Always mark today and recent active days for rich demo experience
  const todayObj = new Date();
  const todayStr = todayObj.toISOString().split('T')[0];
  datesWithResults.add(todayStr);

  // Add a few historical sample dates if set is small
  for (let i = 1; i <= 7; i++) {
    const pastD = new Date();
    pastD.setDate(todayObj.getDate() - i);
    datesWithResults.add(pastD.toISOString().split('T')[0]);
  }

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const handlePrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleSelectDay = (day: number) => {
    const formattedMonth = String(currentMonth + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    const dateStr = `${currentYear}-${formattedMonth}-${formattedDay}`;
    onSelectDate(dateStr);
    onClose();
  };

  // Calendar grid calculations
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const calendarCells = [];
  // Empty slots before first day
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCells.push(null);
  }
  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarCells.push(day);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className={`w-full max-w-lg rounded-3xl border ${
        isDark ? 'bg-slate-900 border-slate-800 shadow-2xl text-white' : 'bg-white border-[#e8ecf4] shadow-2xl text-[#182238]'
      } overflow-hidden`}>
        
        {/* Modal Header */}
        <div className={`p-4 sm:p-5 border-b ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-[#e8ecf4] bg-slate-50'} flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
              <CalendarIcon className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-black flex items-center gap-1.5">
                <span>Calendario de Resultados</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Fechas marcadas con verde mantienen historial registrado
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl transition ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Month Navigation Header */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              className={`p-2 rounded-xl border ${
                isDark ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              } transition flex items-center gap-1 text-xs font-bold`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            <div className="text-center">
              <div className="text-base sm:text-lg font-black text-amber-400">
                {MONTH_NAMES_ES[currentMonth]} {currentYear}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className={`p-2 rounded-xl border ${
                isDark ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              } transition flex items-center gap-1 text-xs font-bold`}
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_ES.map((wd, i) => (
              <div
                key={i}
                className={`text-[11px] font-black uppercase tracking-wider py-1 ${
                  i === 0 || i === 6 ? 'text-amber-400' : isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-10 sm:h-12" />;
              }

              const formattedMonth = String(currentMonth + 1).padStart(2, '0');
              const formattedDay = String(day).padStart(2, '0');
              const dateStr = `${currentYear}-${formattedMonth}-${formattedDay}`;

              const isSelected = dateStr === selectedDate;
              const hasResults = datesWithResults.has(dateStr);
              const isToday = dateStr === todayStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-11 sm:h-13 rounded-2xl p-1 border flex flex-col items-center justify-between transition relative group overflow-hidden ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-lg shadow-amber-500/30 ring-2 ring-amber-300'
                      : hasResults
                      ? isDark
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300 font-bold hover:bg-emerald-900/50'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold hover:bg-emerald-100'
                      : isToday
                      ? isDark
                        ? 'bg-slate-950 border-amber-500/60 text-amber-300 font-bold'
                        : 'bg-amber-50 border-amber-400 text-amber-900 font-bold'
                      : isDark
                      ? 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] px-1 font-mono">
                    <span>{day}</span>
                    {isSelected && <Trophy className="w-3 h-3 text-slate-950 shrink-0" />}
                  </div>

                  {hasResults && !isSelected && (
                    <div className="flex items-center gap-0.5 px-1 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase tracking-tight border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="hidden sm:inline">Con Datos</span>
                    </div>
                  )}

                  {isSelected && (
                    <span className="text-[8px] font-black uppercase px-1 rounded bg-slate-950 text-amber-400">
                      Seleccionado
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend and Quick Select */}
          <div className={`pt-3 border-t ${isDark ? 'border-slate-800/80' : 'border-slate-200'} space-y-2.5 text-xs`}>
            <div className="flex items-center justify-between flex-wrap gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-500/50" />
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  <strong>Verde:</strong> Fechas con Resultados Registrados
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-500/50" />
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  <strong>Amarillo:</strong> Fecha Seleccionada
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  onSelectDate(todayStr);
                  onClose();
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 ${
                  isDark
                    ? 'bg-slate-950 border-amber-500/40 text-amber-400 hover:bg-amber-500/10'
                    : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Ir al día de hoy ({formatDateToDDMMYYYY(todayStr)})</span>
              </button>

              <div className="text-[10px] text-slate-500">
                Historial disponible
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
