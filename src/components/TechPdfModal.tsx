import React from 'react';
import { FileText, Download, X, CheckCircle2, Cpu, Code2, Sparkles, Layers, ShieldCheck } from 'lucide-react';
import { generateAndDownloadTechPdf } from '../utils/techPdfGenerator';

interface TechPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: 'dark' | 'light';
}

export const TechPdfModal: React.FC<TechPdfModalProps> = ({
  isOpen,
  onClose,
  theme = 'dark',
}) => {
  if (!isOpen) return null;
  const isDark = theme !== 'light';

  const handleDownload = () => {
    generateAndDownloadTechPdf();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className={`relative w-full max-w-2xl rounded-3xl ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      } border shadow-2xl p-6 sm:p-8 space-y-6 my-auto animate-in fade-in zoom-in-95 duration-200`}>
        
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-4 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black flex items-center gap-2">
                <span>Ficha Técnica de Tecnología</span>
                <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">PDF Oficial</span>
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Club de la Suerte Frank Ramos - Arquitectura y Stack de Desarrollo
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Big Action Download Callout */}
        <div className="bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-cyan-500/20 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-sm font-black text-amber-400 flex items-center justify-center sm:justify-start gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Documento Generado Exitosamente</span>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Haz clic abajo para guardar el archivo <strong>.pdf</strong> directamente en tu dispositivo.
            </p>
          </div>

          <button
            onClick={handleDownload}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer active:scale-95"
          >
            <Download className="w-5 h-5" />
            <span>DESCARGAR PDF AHORA</span>
          </button>
        </div>

        {/* Screen Preview Summary */}
        <div className="space-y-4 max-h-[340px] overflow-y-auto pr-2 custom-scrollbar text-xs font-sans">
          
          {/* Section 1 */}
          <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'} space-y-2`}>
            <div className="flex items-center gap-2 font-bold text-amber-400 text-xs uppercase tracking-wider">
              <Code2 className="w-4 h-4" />
              <span>1. Arquitectura Base y Frameworks</span>
            </div>
            <ul className="space-y-1.5 pl-2 text-slate-300 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>React 19 (^19.0.1):</strong> SPA con Hooks reactivos, renderizado modular y estado estricto.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Vite 6 (^6.2.3):</strong> Bundler ESM ultrarrápido y servidor HMR de alta velocidad.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>TypeScript (~5.8.2):</strong> Tipado estático riguroso en boletos, sorteos y reglas.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Node.js + Express (^4.21.2):</strong> Servidor backend API RESTful y endpoints de IA.</span>
              </li>
            </ul>
          </div>

          {/* Section 2 */}
          <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'} space-y-2`}>
            <div className="flex items-center gap-2 font-bold text-emerald-400 text-xs uppercase tracking-wider">
              <Layers className="w-4 h-4" />
              <span>2. UI, Estilos y Componentes Visuales</span>
            </div>
            <ul className="space-y-1.5 pl-2 text-slate-300 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Tailwind CSS v4 (^4.1.14):</strong> Estilos utilitarios, tema oscuro/claro y respuesta móvil.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Lucide React Icons (^0.546.0):</strong> Iconos vectoriales en SVG para tableros de juego.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Motion (^12.23.24):</strong> Animaciones de entrada para modales y notificaciones.</span>
              </li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'} space-y-2`}>
            <div className="flex items-center gap-2 font-bold text-cyan-400 text-xs uppercase tracking-wider">
              <Cpu className="w-4 h-4" />
              <span>3. Inteligencia Artificial y Módulos Especializados</span>
            </div>
            <ul className="space-y-1.5 pl-2 text-slate-300 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Google GenAI SDK (^2.4.0):</strong> Gemini 2.5 Flash para generación de posts de WhatsApp.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Agente WhatsApp Receptor:</strong> Parser automático de mensajes ("apuesta polla").</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Recharts (^3.10.1):</strong> Gráficos interactivos de balances y ganancias.</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Documento Verificado</span>
          </div>

          <button
            onClick={handleDownload}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Descargar PDF</span>
          </button>
        </div>

      </div>
    </div>
  );
};
