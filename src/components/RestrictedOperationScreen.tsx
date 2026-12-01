import React from 'react';
import { User, AppTheme } from '../types';
import { ShieldAlert, Headphones, ShieldCheck, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';

interface RestrictedOperationScreenProps {
  currentUser: User;
  onUserUpdate: (updatedUser: User) => void;
  onNavigateToTab: (tab: string) => void;
  tabName?: string;
  theme?: AppTheme;
}

export const RestrictedOperationScreen: React.FC<RestrictedOperationScreenProps> = ({
  currentUser,
  onUserUpdate,
  onNavigateToTab,
  tabName = 'este módulo',
  theme = 'dark',
}) => {
  const isDark = theme === 'dark';

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-in">
      <div className={`${
        isDark 
          ? 'bg-slate-900/90 border-slate-800 shadow-2xl' 
          : 'bg-white border-[#e8ecf4] shadow-[0_4px_24px_rgba(112,144,176,0.12)]'
      } border rounded-3xl p-6 sm:p-10 text-center relative overflow-hidden`}>
        
        {/* Glow Accent */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-24 bg-amber-500/10 blur-3xl rounded-full pointer-events-none" />

        {/* Security Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider mb-6 bg-amber-500/10 text-amber-500 border border-amber-500/20">
          <ShieldAlert className="w-4 h-4" />
          <span>Acceso Restringido a Operación</span>
        </div>

        {/* Big Icon */}
        <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center mb-6 shadow-xl shadow-amber-500/10">
          <Lock className="w-10 h-10" />
        </div>

        {/* Main Directive Title */}
        <h2 className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'} tracking-tight mb-3`}>
          Únicamente los usuarios con el Rol Administrador y Operador son los que pueden operar el sistema
        </h2>

        {/* Explanation */}
        <p className={`text-sm sm:text-base ${isDark ? 'text-slate-400' : 'text-slate-600'} max-w-xl mx-auto leading-relaxed mb-8`}>
          El usuario activo actual (<strong className={isDark ? 'text-white font-bold' : 'text-slate-900 font-bold'}>{currentUser.name}</strong>) 
          tiene asignado el rol de <span className="inline-block px-2 py-0.5 rounded-lg bg-slate-700/40 text-slate-300 font-bold text-xs mx-1">Jugador</span>. 
          Los jugadores solo pueden consultar sus boletos personales y saldo. Para acceder a {tabName}, operar la taquilla, sorteos o configuración, debes tener el rol de <strong>Operador</strong> o <strong>Administrador</strong>.
        </p>

        {/* Role Activation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto text-left mb-8">
          {/* Card: Operador */}
          <button
            type="button"
            id="restricted-screen-activate-operator-btn"
            onClick={() => {
              onUserUpdate({
                ...currentUser,
                role: 'operator',
              });
            }}
            className={`p-4 rounded-2xl border transition-all text-left group hover:scale-[1.02] ${
              isDark 
                ? 'bg-blue-950/40 border-blue-800/60 hover:bg-blue-900/50 hover:border-blue-500' 
                : 'bg-blue-50/70 border-blue-200 hover:bg-blue-100 hover:border-blue-400'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider">Habilitar</span>
                <h4 className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Rol Operador</h4>
              </div>
            </div>
            <p className={`text-xs ${isDark ? 'text-blue-200/70' : 'text-blue-900/80'} leading-relaxed`}>
              Opera la taquilla, genera boletos para clientes, procesa sorteos y atiende el centro de WhatsApp.
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-black text-blue-400 group-hover:translate-x-1 transition-transform">
              <span>Activar Operador</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          {/* Card: Administrador */}
          <button
            type="button"
            id="restricted-screen-activate-admin-btn"
            onClick={() => {
              onUserUpdate({
                ...currentUser,
                role: 'admin',
              });
            }}
            className={`p-4 rounded-2xl border transition-all text-left group hover:scale-[1.02] ${
              isDark 
                ? 'bg-amber-950/40 border-amber-800/60 hover:bg-amber-900/50 hover:border-amber-500' 
                : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100 hover:border-amber-400'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">Habilitar</span>
                <h4 className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Rol Administrador</h4>
              </div>
            </div>
            <p className={`text-xs ${isDark ? 'text-amber-200/70' : 'text-amber-900/80'} leading-relaxed`}>
              Control total del sistema: gestión de banca, configuración de loterías, usuarios y auditoría.
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-black text-amber-400 group-hover:translate-x-1 transition-transform">
              <span>Activar Administrador</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>

        {/* Back link */}
        <div className="pt-4 border-t border-slate-800/60 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigateToTab('tickets')}
            className={`text-xs font-semibold ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'} transition`}
          >
            &larr; Volver a Mis Boletos
          </button>
          <span className="text-slate-600">&bull;</span>
          <button
            type="button"
            onClick={() => onNavigateToTab('polla')}
            className={`text-xs font-semibold ${isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-600 hover:text-emerald-700'} transition`}
          >
            Ver Terminal de Loterías
          </button>
        </div>

      </div>
    </div>
  );
};
