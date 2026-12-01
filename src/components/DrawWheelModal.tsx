import React, { useState, useEffect } from 'react';
import { Animalito, Draw, Ticket } from '../types';
import { OFFICIAL_ANIMALITOS } from '../data/animalitos';
import { Sparkles, Trophy, Dices, MessageSquare, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface DrawWheelModalProps {
  draw: Draw;
  onClose: () => void;
  onExecuteDraw: (
    drawId: string,
    winningAnimal: Animalito,
    payoutTotal: number
  ) => void;
  tickets: Ticket[];
}

export const DrawWheelModal: React.FC<DrawWheelModalProps> = ({
  draw,
  onClose,
  onExecuteDraw,
  tickets,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [selectedWinner, setSelectedWinner] = useState<Animalito | null>(null);
  const [drawResultInfo, setDrawResultInfo] = useState<{
    winningTicketsCount: number;
    totalPayout: number;
  } | null>(null);

  const [whatsappSent, setWhatsappSent] = useState(false);

  // Wheel animation logic
  const handleSpinWheel = async () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setDrawResultInfo(null);

    // Random winner from official 38 animalitos
    const randomIndex = Math.floor(Math.random() * OFFICIAL_ANIMALITOS.length);
    const winner = OFFICIAL_ANIMALITOS[randomIndex];

    let current = 0;
    let speed = 50;
    let totalRotations = 0;
    const maxRotations = 45;

    const interval = setInterval(() => {
      setHighlightedIndex((prev) => (prev + 1) % OFFICIAL_ANIMALITOS.length);
      totalRotations++;

      if (totalRotations > maxRotations - 10) {
        speed += 40; // Slow down wheel
      }

      if (totalRotations >= maxRotations) {
        clearInterval(interval);
        setHighlightedIndex(randomIndex);
        setSelectedWinner(winner);
        setIsSpinning(false);
        finalizeDrawResult(winner);
      }
    }, speed);
  };

  const finalizeDrawResult = async (winner: Animalito) => {
    // Find all matching winning tickets for this draw
    const matchingTickets = tickets.filter(
      (t) => t.drawId === draw.id || (t.lotteryName === draw.lotteryName && t.drawTime === draw.time && t.status === 'pending')
    );

    let winningTicketsCount = 0;
    let totalPayout = 0;

    matchingTickets.forEach((t) => {
      t.items.forEach((item) => {
        if (item.animal.id === winner.id) {
          winningTicketsCount++;
          totalPayout += item.amount * item.multiplier;
        }
      });
    });

    setDrawResultInfo({
      winningTicketsCount,
      totalPayout,
    });

    onExecuteDraw(draw.id, winner, totalPayout);

    // Trigger fireworks/confetti
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.6 },
    });

    // Auto trigger WhatsApp Agent Broadcast
    try {
      await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName: '📢 Polla Inv. F.R. El Pocito - VIP',
          drawId: draw.id,
          winningAnimal: winner,
          messageText: `🎉 *POLLA INV. F.R. EL POCITO* 🎉\n🏆 *RESULTADO OFICIAL ${draw.lotteryName.toUpperCase()}* 🏆\n⏰ *Sorteo:* ${draw.time}\n\n🎯 *GANADOR:* #${winner.number} ${winner.name.toUpperCase()} ${winner.emoji}\n💰 *Multiplicador:* 30x Payout\n\n¡Felicidades a los ganadores!`,
        }),
      });
      setWhatsappSent(true);
    } catch (e) {
      console.warn('WhatsApp notification broadcast handled.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-xl shadow-2xl relative overflow-hidden text-center">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
          <div className="text-left">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
              Ruleta de Sorteo en Vivo
            </span>
            <h3 className="text-xl font-black text-white mt-1">
              {draw.lotteryName} - Sorteo {draw.time}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white font-bold text-xl px-2"
          >
            ✕
          </button>
        </div>

        {/* Animated Animal Wheel Showcase */}
        <div className="relative py-6 my-2 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col items-center justify-center overflow-hidden">
          
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 via-transparent to-amber-500/5 pointer-events-none"></div>

          {/* Active Highlighted Display */}
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-950 border-2 border-emerald-500 shadow-2xl flex flex-col items-center justify-center p-2 mb-4 relative animate-pulse">
            
            <span
              className="absolute -top-3 px-3 py-0.5 rounded-full text-xs font-black text-white shadow-md"
              style={{ backgroundColor: OFFICIAL_ANIMALITOS[highlightedIndex].color }}
            >
              #{OFFICIAL_ANIMALITOS[highlightedIndex].number}
            </span>

            <span className="text-5xl sm:text-6xl mb-1">
              {OFFICIAL_ANIMALITOS[highlightedIndex].emoji}
            </span>

            <span className="text-xs sm:text-sm font-black text-white truncate max-w-full">
              {OFFICIAL_ANIMALITOS[highlightedIndex].name}
            </span>
          </div>

          {/* Animal Carousel Strip */}
          <div className="flex gap-2 overflow-hidden w-full max-w-md px-4 py-2 opacity-80">
            {OFFICIAL_ANIMALITOS.slice(0, 12).map((a, i) => (
              <div
                key={a.id}
                className={`p-1.5 rounded-xl border text-center text-xs shrink-0 w-12 ${
                  i === highlightedIndex % 12
                    ? 'border-emerald-500 bg-emerald-500/20 text-white font-bold'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500'
                }`}
              >
                <div>{a.emoji}</div>
                <div className="text-[10px] font-mono">{a.number}</div>
              </div>
            ))}
          </div>

        </div>

        {/* Results Box */}
        {selectedWinner && drawResultInfo && (
          <div className="my-4 p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-2xl text-left space-y-2 text-xs">
            <div className="flex items-center justify-between text-emerald-400 font-bold text-sm">
              <span className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                ¡Resultado Confirmado!
              </span>
              <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">
                Oficial
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-slate-300">
              <div>
                <span className="text-slate-500 block">Animalito Ganador:</span>
                <span className="font-extrabold text-white text-sm">
                  #{selectedWinner.number} - {selectedWinner.name} {selectedWinner.emoji}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Boletos Ganadores:</span>
                <span className="font-extrabold text-amber-400 text-sm">
                  {drawResultInfo.winningTicketsCount} tickets (Total Bs. {drawResultInfo.totalPayout.toFixed(2)})
                </span>
              </div>
            </div>

            {whatsappSent && (
              <div className="flex items-center gap-1.5 text-[11px] text-green-400 font-semibold pt-2 border-t border-slate-800/80">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Notificación instantánea enviada al Grupo de WhatsApp
              </div>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="w-1/3 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-2xl font-bold text-sm transition"
          >
            Cerrar
          </button>
          <button
            onClick={handleSpinWheel}
            disabled={isSpinning}
            className={`w-2/3 py-3 rounded-2xl font-black text-sm tracking-wide transition shadow-xl flex items-center justify-center gap-2 ${
              isSpinning
                ? 'bg-amber-600 text-white animate-pulse'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
            }`}
          >
            <Dices className="w-4 h-4" />
            {isSpinning ? 'GIRANDO RULETA...' : 'GIRAR RULETA Y SORTEAR'}
          </button>
        </div>

      </div>
    </div>
  );
};
