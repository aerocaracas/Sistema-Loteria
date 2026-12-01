import { Ticket } from '../types';
import agencyLogo from '../assets/images/flor_de_margarita_logo.png';
import { formatDateToDDMMYYYY } from './dateUtils';
import { normalizeDateToYYYYMMDD } from './ticketUtils';
import { calculateFlowchartPrizeDistribution } from './prizeDistribution';

/**
 * Helper to strip (Polla) or (Polla Millonaria) suffixes for paper print tickets
 */
export const cleanLotteryNameForPrint = (name?: string): string => {
  if (!name) return '';
  return name
    .replace(/\s*\([^)]*Polla[^)]*\)/gi, '')
    .replace(/\s*\(Polla\)/gi, '')
    .replace(/\s*\(Polla Millonaria\)/gi, '')
    .trim();
};

export const sortAnimalsAscending = (animals: any[]): any[] => {
  if (!animals) return [];
  return [...animals].sort((a, b) => {
    const numA = String(a.number ?? '').trim();
    const numB = String(b.number ?? '').trim();
    const valA = numA === '00' ? -1 : parseInt(numA, 10);
    const valB = numB === '00' ? -1 : parseInt(numB, 10);
    if (isNaN(valA)) return 1;
    if (isNaN(valB)) return -1;
    return valA - valB;
  });
};

export const sortItemsAscending = (items: any[]): any[] => {
  if (!items) return [];
  return [...items].sort((a, b) => {
    const numA = String(a.animal?.number ?? a.number ?? '').trim();
    const numB = String(b.animal?.number ?? b.number ?? '').trim();
    const valA = numA === '00' ? -1 : parseInt(numA, 10);
    const valB = numB === '00' ? -1 : parseInt(numB, 10);
    if (isNaN(valA)) return 1;
    if (isNaN(valB)) return -1;
    return valA - valB;
  });
};

/**
 * IMPRESIÓN PERSONALIZADA PARA EL MÓDULO OFICIAL LOTERÍA
 */
export const printLoteriaTicketLocally = (ticket: Ticket) => {
  if (!ticket) return;

  const drawDateStr = formatDateToDDMMYYYY(ticket.drawDate || (ticket.createdAt ? ticket.createdAt.split(' ')[0] : ''));

  let itemsHtml = '';
  if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
    itemsHtml = ticket.hoursBreakdown
      .map(
        (hg) => `
        <div style="margin-bottom: 6px; border-bottom: 1px dotted #ccc; padding-bottom: 4px;">
          <div style="font-weight: bold; font-size: 11px; color: #000;">⏰ Hora Sorteo: ${hg.drawTime}</div>
          ${sortItemsAscending(hg.items)
            .map(
              (item) => `
            <div style="display: flex; justify-content: space-between; font-size: 11px;">
              <span>#${item.animal.number} ${item.animal.name} (${item.multiplier}x)</span>
              <span style="font-weight: bold;">Bs. ${item.amount.toFixed(2)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      `
      )
      .join('');
  } else if (ticket.items && ticket.items.length > 0) {
    itemsHtml = sortItemsAscending(ticket.items)
      .map(
        (item) => `
        <div style="display: flex; justify-content: space-between; font-size: 11px; margin: 3px 0;">
          <span>#${item.animal.number} ${item.animal.name} (${item.multiplier}x)</span>
          <span style="font-weight: bold;">Bs. ${item.amount.toFixed(2)}</span>
        </div>
      `
      )
      .join('');
  }

  const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Comprobante Lotería #${ticket.id}</title>
  <style>
    @page { margin: 5mm 10mm 5mm 5mm; size: auto; }
    body {
      font-family: 'Courier New', Courier, monospace, sans-serif;
      font-size: 11px;
      color: #000000;
      background: #ffffff;
      margin: 0 auto;
      padding: 12px 22px 12px 12px;
      width: 250px;
      box-sizing: border-box;
      word-break: break-word;
      text-align: center;
    }
    .logo {
      width: 75px;
      height: 75px;
      border-radius: 50%;
      object-fit: cover;
      margin-bottom: 6px;
      border: 1px solid #000;
    }
    .header-title {
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.5px;
      margin-top: 4px;
    }
    .header-sub {
      font-size: 10px;
      font-weight: bold;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .divider {
      border-top: 1px dashed #000000;
      margin: 8px 0;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin: 3px 0;
      text-align: left;
    }
    .bold { font-weight: bold; }
    .items-container {
      margin: 8px 0;
      text-align: left;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 900;
      margin-top: 6px;
    }
    .security-box {
      margin-top: 10px;
      font-size: 10px;
      text-align: center;
    }
    .security-code {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 2px;
      margin-top: 3px;
    }
    .footer-msg {
      font-size: 10px;
      margin-top: 10px;
      font-style: italic;
    }
    .no-print {
      margin-top: 16px;
      text-align: center;
    }
    .btn-print {
      background-color: #10b981;
      color: #ffffff;
      font-weight: bold;
      padding: 10px 18px;
      border: none;
      border-radius: 8px;
      font-size: 12px;
      cursor: pointer;
    }
    @media print {
      .no-print { display: none !important; }
      body { width: 100% !important; padding: 5px !important; }
    }
  </style>
</head>
<body>
  <img src="${agencyLogo}" class="logo" alt="Logo Lotería" />
  <div class="header-title">POLLA FLOR DE MARGARITA</div>
  <div class="header-sub">🏆 BOLETO DE LOTERÍA OFICIAL</div>
  <div class="divider"></div>
  
  <div class="info-row"><span>ID Ticket:</span> <span class="bold">#${ticket.id}</span></div>
  <div class="info-row"><span>Emisión:</span> <span class="bold">${ticket.createdAt}</span></div>
  <div class="info-row"><span>Modalidad:</span> <span class="bold">${ticket.betType === 'tripleta' ? 'Polla Tripleta' : 'Jugada Lotería'}</span></div>
  ${ticket.betType === 'tripleta' ? '' : `<div class="info-row"><span>Lotería:</span> <span class="bold">${cleanLotteryNameForPrint(ticket.lotteryName)}</span></div>`}
  <div class="info-row"><span>Fecha Sorteo:</span> <span class="bold">${drawDateStr}</span></div>
  <div class="info-row"><span>${ticket.betType === 'tripleta' ? 'Sorteos:' : 'Hora Sorteo:'}</span> <span>${ticket.betType === 'tripleta' ? 'Jornada Completa' : (ticket.drawTime || 'Múltiple')}</span></div>
  <div class="info-row"><span>Participante:</span> <span class="bold">${ticket.userName}</span></div>
  
  <div class="divider"></div>
  <div class="items-container">
    <div class="bold" style="margin-bottom: 6px; font-size: 11px;">ANIMALITOS SELECCIONADOS:</div>
    ${itemsHtml}
  </div>
  <div class="divider"></div>
  
  <div class="total-row"><span>MONTO TOTAL:</span> <span>Bs. ${ticket.totalAmount.toFixed(2)}</span></div>
  
  <div class="divider"></div>
  <div class="security-box">
    <div>CÓDIGO DE SEGURIDAD:</div>
    <div class="security-code">${ticket.securityCode}</div>
  </div>
  
  <div class="footer-msg bold" style="font-style: normal; font-size: 10px; margin-top: 12px; line-height: 1.4;">
    *** Verifique su Ticket ***<br />
    *** Caduca a los 3 días ***<br />
    *** Gracias por su Compra ***
  </div>

  <div class="no-print">
    <button class="btn-print" onclick="window.focus(); window.print();">
      🖨️ Imprimir Ticket Lotería
    </button>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        try {
          window.focus();
          window.print();
        } catch (e) {
          console.log(e);
        }
      }, 250);
    };
  </script>
</body>
</html>`;

  try {
    const printWin = window.open('', '_blank', 'width=420,height=650,scrollbars=yes,resizable=yes');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(receiptHtml);
      printWin.document.close();
    } else {
      window.focus();
      window.print();
    }
  } catch (e) {
    console.error('Error al abrir ventana de impresión Lotería:', e);
    window.focus();
    window.print();
  }
};

/**
 * IMPRESIÓN PERSONALIZADA PARA EL MÓDULO OFICIAL POLLA MILLONARIA
 */
export const printPollaTicketLocally = (ticket: Ticket) => {
  if (!ticket) return;

  const isTripleta = ticket.betType === 'tripleta' || (ticket.tripletaLotteries && ticket.tripletaLotteries.length > 0);

  let itemsHtml = '';
  if (isTripleta && ticket.tripletaLotteries) {
    const tripletaLotNames = ticket.tripletaLotteries
      .map((tl) => cleanLotteryNameForPrint(tl.lotteryName))
      .join(' + ');
    const uniqueAnimals = sortAnimalsAscending(ticket.tripletaLotteries[0]?.animals || []);

    itemsHtml = `
      <div style="margin-bottom: 6px; padding-bottom: 4px;">
        <div style="font-weight: bold; font-size: 11px; margin-bottom: 2px;">🎰 3 LOTERÍAS SELECCIONADAS:</div>
        <div style="font-size: 11px; font-weight: bold; color: #000; margin-bottom: 6px;">
          ${tripletaLotNames || cleanLotteryNameForPrint(ticket.lotteryName)}
        </div>
        <div style="font-weight: bold; font-size: 11px; margin-bottom: 2px; border-top: 1px dotted #ccc; padding-top: 4px;">🐾 ANIMALITOS SELECCIONADOS (${uniqueAnimals.length}):</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 3px 6px; text-align: left; margin-top: 3px;">
          ${uniqueAnimals
            .map(
              (a) => `
            <div style="font-size: 11px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              #${a.number} ${a.name} ${a.emoji || ''}
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
    itemsHtml = ticket.hoursBreakdown
      .map(
        (hg) => `
        <div style="margin-bottom: 6px; border-bottom: 1px dotted #ccc; padding-bottom: 4px;">
          <div style="font-weight: bold; font-size: 11px;">⏰ Sorteos Polla: ${hg.drawTime}</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 3px 6px; text-align: left; margin-top: 3px;">
            ${sortItemsAscending(hg.items)
              .map(
                (item) => `
              <div style="font-size: 11px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                #${item.animal.number} ${item.animal.name} ${item.animal.emoji || ''}
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
      )
      .join('');
  } else if (ticket.items && ticket.items.length > 0) {
    itemsHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 3px 6px; text-align: left; margin-top: 3px;">
        ${sortItemsAscending(ticket.items)
          .map(
            (item) => `
          <div style="font-size: 11px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            #${item.animal.number} ${item.animal.name} ${item.animal.emoji || ''}
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Comprobante Polla Millonaria #${ticket.id}</title>
  <style>
    @page { margin: 5mm 10mm 5mm 5mm; size: auto; }
    body {
      font-family: 'Courier New', Courier, monospace, sans-serif;
      font-size: 11px;
      color: #000000;
      background: #ffffff;
      margin: 0 auto;
      padding: 12px 22px 12px 12px;
      width: 250px;
      box-sizing: border-box;
      word-break: break-word;
      text-align: center;
    }
    .logo {
      width: 75px;
      height: 75px;
      border-radius: 50%;
      object-fit: cover;
      margin-bottom: 6px;
      border: 1px solid #000;
    }
    .header-title {
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.5px;
      margin-top: 4px;
    }
    .header-sub {
      font-size: 10px;
      font-weight: bold;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .divider {
      border-top: 1px dashed #000000;
      margin: 8px 0;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin: 3px 0;
      text-align: left;
    }
    .bold { font-weight: bold; }
    .items-container {
      margin: 8px 0;
      text-align: left;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 900;
      margin-top: 6px;
    }
    .security-box {
      margin-top: 10px;
      font-size: 10px;
      text-align: center;
    }
    .security-code {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 2px;
      margin-top: 3px;
    }
    .footer-msg {
      font-size: 10px;
      margin-top: 10px;
      font-style: italic;
    }
    .no-print {
      margin-top: 16px;
      text-align: center;
    }
    .btn-print {
      background-color: #f59e0b;
      color: #000000;
      font-weight: bold;
      padding: 10px 18px;
      border: none;
      border-radius: 8px;
      font-size: 12px;
      cursor: pointer;
    }
    @media print {
      .no-print { display: none !important; }
      body { width: 100% !important; padding: 5px !important; }
    }
  </style>
</head>
<body>
  <img src="${agencyLogo}" class="logo" alt="Logo Polla" />
  <div class="header-title">POLLA FLOR DE MARGARITA</div>
  <div class="header-sub">${isTripleta ? '🏆 BOLETO DE TRIPLETA MILLONARIA' : '🏆 BOLETO OFICIAL DE POLLA MILLONARIA'}</div>
  <div class="divider"></div>
  
  <div class="info-row"><span>Ticket ID:</span> <span class="bold">#${ticket.id}</span></div>
  <div class="info-row"><span>Emisión:</span> <span class="bold">${ticket.createdAt}</span></div>
  <div class="info-row"><span>Modalidad:</span> <span class="bold">${isTripleta ? 'Polla Tripleta' : 'Jugada Polla'}</span></div>
  ${isTripleta ? '' : `<div class="info-row"><span>Lotería(s):</span> <span class="bold">${cleanLotteryNameForPrint(ticket.lotteryName)}</span></div>`}
  <div class="info-row"><span>Fecha Sorteo:</span> <span class="bold">${formatDateToDDMMYYYY(ticket.drawDate || ticket.createdAt?.split(' ')[0] || '')}</span></div>
  <div class="info-row"><span>${isTripleta ? 'Sorteos:' : 'Sorteos Polla:'}</span> <span>${isTripleta ? 'Jornada Completa' : (ticket.drawTime || 'Múltiple')}</span></div>
  <div class="info-row"><span>Jugador:</span> <span class="bold">${ticket.userName}</span></div>
  
  <div class="divider"></div>
  <div class="items-container">
    <div class="bold" style="margin-bottom: 6px; font-size: 11px;">${isTripleta ? 'PRONÓSTICOS TRIPLETA:' : 'ANIMALITOS DE LA POLLA:'}</div>
    ${itemsHtml}
  </div>
  <div class="divider"></div>
  
  <div class="total-row"><span>TOTAL BOLETO:</span> <span>Bs. ${ticket.totalAmount.toFixed(2)}</span></div>
  
  <div class="divider"></div>
  <div class="security-box">
    <div>CÓDIGO DE SEGURIDAD POLLA:</div>
    <div class="security-code">${ticket.securityCode}</div>
  </div>
  
  <div class="footer-msg bold" style="font-style: normal; font-size: 10px; margin-top: 12px; line-height: 1.4;">
    *** Verifique su Ticket ***<br />
    *** Caduca a los 3 días ***<br />
    *** Gracias por su Compra ***
  </div>

  <div class="no-print">
    <button class="btn-print" onclick="window.focus(); window.print();">
      🖨️ Imprimir Ticket Polla
    </button>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        try {
          window.focus();
          window.print();
        } catch (e) {
          console.log(e);
        }
      }, 250);
    };
  </script>
</body>
</html>`;

  try {
    const printWin = window.open('', '_blank', 'width=420,height=650,scrollbars=yes,resizable=yes');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(receiptHtml);
      printWin.document.close();
    } else {
      window.focus();
      window.print();
    }
  } catch (e) {
    console.error('Error al abrir ventana de impresión Polla:', e);
    window.focus();
    window.print();
  }
};

/**
 * Fallback para compatibilidad
 */
export const printTicketLocally = (ticket: Ticket) => {
  if (!ticket) return;
  if (ticket.gameType === 'loteria') {
    printLoteriaTicketLocally(ticket);
  } else {
    printPollaTicketLocally(ticket);
  }
};

/**
 * IMPRESIÓN DEL REPORTE COMPLETO DE CLASIFICACIÓN Y RESULTADOS POLLA MILLONARIA
 */
export const printPollaDailyTicketsResultsReport = (
  tickets: Ticket[],
  draws: any[],
  targetDate: string,
  selectedLottery: { id: string; name: string; scheduleHours?: string[] },
  bancaConfig?: any
) => {
  if (!tickets) return;

  const formattedDate = formatDateToDDMMYYYY(targetDate);
  const nowStr = new Date().toLocaleString('es-VE');

  const normTargetDate = normalizeDateToYYYYMMDD(targetDate);

  // Filter all active tickets for this lottery and date, EXCLUSIVELY Polla Millonaria
  const pollaTickets = (tickets || []).filter((t) => {
    if ((t.status as string) === 'cancelled') return false;

    // Must be exclusively Polla Millonaria
    const isPollaGame =
      t.gameType === 'polla' ||
      (t.lotteryName && t.lotteryName.toLowerCase().includes('polla')) ||
      (t.id && t.id.startsWith('POL-'));
    const isTripleta =
      t.betType === 'tripleta' ||
      (t.lotteryName && t.lotteryName.toLowerCase().includes('tripleta')) ||
      (t.id && t.id.startsWith('TRP-'));

    if (!isPollaGame || isTripleta || t.gameType === 'loteria') return false;

    const cleanSelectedName = cleanLotteryNameForPrint(selectedLottery?.name).toLowerCase();
    const cleanTicketLotteryName = cleanLotteryNameForPrint(t.lotteryName).toLowerCase();

    const matchesLottery =
      !selectedLottery?.id ||
      selectedLottery.id === 'all' ||
      t.lotteryId === selectedLottery.id ||
      (cleanSelectedName && cleanTicketLotteryName && (
        cleanTicketLotteryName.includes(cleanSelectedName) ||
        cleanSelectedName.includes(cleanTicketLotteryName)
      ));

    const normTicketDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
    const matchesDate = !normTargetDate || normTicketDate === normTargetDate;

    return matchesLottery && matchesDate;
  });

  const totalVolume = pollaTickets.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
  const retentionPercent = bancaConfig?.houseRetentionPercent ?? 15;
  const potPercent = bancaConfig?.dailyPotPercent ?? 5;
  const totalDiscount = retentionPercent + potPercent;
  const netPrizePool = totalVolume * ((100 - totalDiscount) / 100);

  // Completed draws for selected lottery and date
  const completedDraws = (draws || []).filter((d) => {
    const matchesLottery =
      !selectedLottery?.id ||
      d.lotteryId === selectedLottery.id ||
      d.lotteryName === selectedLottery.name ||
      (d.lotteryName && d.lotteryName.includes(selectedLottery.name));
    const matchesDate = d.date === targetDate;
    return matchesLottery && matchesDate && !!d.winningAnimal;
  });

  // Calculate leaderboard
  const pollaLeaderboard = pollaTickets.map((t) => {
    let hitsCount = 0;
    const hitAnimals: string[] = [];
    const usedDrawIds = new Set<string>();

    let ticketItems: { animal: any; drawTime?: string }[] = [];
    if (t.hoursBreakdown && t.hoursBreakdown.length > 0) {
      t.hoursBreakdown.forEach((hg) => {
        if (hg.items && hg.items.length > 0) {
          hg.items.forEach((item) => {
            ticketItems.push({
              animal: item.animal,
              drawTime: item.drawTime || hg.drawTime,
            });
          });
        }
      });
    } else if (t.items && t.items.length > 0) {
      ticketItems = t.items.map((item) => ({
        animal: item.animal,
        drawTime: item.drawTime || t.drawTime,
      }));
    }

    ticketItems.forEach((item) => {
      if (!item.animal) return;

      const isAnimalMatch = (wAnimal: any) => {
        if (!wAnimal) return false;
        if (item.animal.id && wAnimal.id && item.animal.id === wAnimal.id) return true;
        const num1 = String(item.animal.number ?? '').trim();
        const num2 = String(wAnimal.number ?? '').trim();
        if (num1 && num2 && num1 === num2) return true;
        if (num1 && num2 && num1 !== '00' && num2 !== '00' && num1 !== '0' && num2 !== '0') {
          const p1 = parseInt(num1, 10);
          const p2 = parseInt(num2, 10);
          if (!isNaN(p1) && !isNaN(p2) && p1 === p2) return true;
        }
        if (item.animal.name && wAnimal.name && item.animal.name.toLowerCase().trim() === wAnimal.name.toLowerCase().trim()) return true;
        return false;
      };

      // 1. Try exact draw time match
      let matchedDraw = completedDraws.find((d) => {
        if (!d.winningAnimal) return false;
        const drawKey = d.id || `${d.time}_${d.date || ''}`;
        if (usedDrawIds.has(drawKey)) return false;

        const dTime = (d.time || '').trim().toLowerCase();
        const iTime = (item.drawTime || '').trim().toLowerCase();
        const timeMatches = dTime && iTime && !iTime.startsWith('todos') && (dTime === iTime || dTime.includes(iTime));
        return timeMatches && isAnimalMatch(d.winningAnimal);
      });

      // 2. Fallback: match ANY unused completed draw of the day where winning animal matches
      if (!matchedDraw) {
        matchedDraw = completedDraws.find((d) => {
          if (!d.winningAnimal) return false;
          const drawKey = d.id || `${d.time}_${d.date || ''}`;
          if (usedDrawIds.has(drawKey)) return false;
          return isAnimalMatch(d.winningAnimal);
        });
      }

      if (matchedDraw && matchedDraw.winningAnimal) {
        const drawKey = matchedDraw.id || `${matchedDraw.time}_${matchedDraw.date || ''}`;
        usedDrawIds.add(drawKey);
        hitsCount += 1;
        const label = `#${matchedDraw.winningAnimal.number} ${matchedDraw.winningAnimal.emoji || ''} (${matchedDraw.time})`;
        if (!hitAnimals.includes(label)) {
          hitAnimals.push(label);
        }
      }
    });

    return {
      ticket: t,
      hitsCount,
      hitAnimals,
    };
  });

  // Sort descending by hitsCount, then ticket totalAmount
  pollaLeaderboard.sort((a, b) => b.hitsCount - a.hitsCount || b.ticket.totalAmount - a.ticket.totalAmount);

  // Official Flowchart Prize Distribution
  const distResult = calculateFlowchartPrizeDistribution(pollaLeaderboard, netPrizePool);
  const { gan1Winners, gan2Winners, gan3Winners } = distResult;

  // Draws summary HTML
  let drawsSummaryHtml = '';
  if (completedDraws.length > 0) {
    drawsSummaryHtml = completedDraws
      .map(
        (d) => `
        <div style="display:inline-block; border:1px solid #10b981; background:#ecfdf5; padding:4px 8px; border-radius:6px; margin:3px; font-size:10px; font-weight:bold;">
          ⏰ ${d.time}: <span style="color:#047857; font-size:11px; font-weight:900;">#${d.winningAnimal?.number} ${d.winningAnimal?.emoji || ''} ${d.winningAnimal?.name || ''}</span>
        </div>
      `
      )
      .join('');
  } else {
    drawsSummaryHtml = `<span style="font-style:italic; color:#64748b; font-size:10px;">Esperando ejecución de sorteos para esta fecha...</span>`;
  }

  // Table rows HTML
  let tableRowsHtml = '';
  if (pollaLeaderboard.length > 0) {
    tableRowsHtml = pollaLeaderboard
      .map((item, idx) => {
        const assignedPrize = distResult.getPrizeForTicket(item.ticket.id);

        const isGan1 = gan1Winners.tickets.some((w) => w.ticket.id === item.ticket.id);
        const isGan2 = gan2Winners.tickets.some((w) => w.ticket.id === item.ticket.id);
        const isGan3 = gan3Winners.tickets.some((w) => w.ticket.id === item.ticket.id);

        let placeBadge = `<span style="font-weight:bold; color:#64748b;">Lugar #${idx + 1}</span>`;
        if (isGan1) {
          placeBadge = gan1Winners.tickets.length === 1
            ? `<span style="background:#fef3c7; color:#92400e; border:1px solid #f59e0b; padding:3px 8px; border-radius:12px; font-weight:900;">🥇Ganador</span>`
            : `<span style="background:#fef3c7; color:#92400e; border:1px solid #f59e0b; padding:3px 8px; border-radius:12px; font-weight:900;">🥇Empate</span>`;
        } else if (isGan2) {
          placeBadge = gan2Winners.tickets.length === 1
            ? `<span style="background:#e0f2fe; color:#0369a1; border:1px solid #0284c7; padding:3px 8px; border-radius:12px; font-weight:900;">🥈Ganador</span>`
            : `<span style="background:#e0f2fe; color:#0369a1; border:1px solid #0284c7; padding:3px 8px; border-radius:12px; font-weight:900;">🥈Empate</span>`;
        } else if (isGan3) {
          placeBadge = gan3Winners.tickets.length === 1
            ? `<span style="background:#f3e8ff; color:#6b21a8; border:1px solid #a855f7; padding:3px 8px; border-radius:12px; font-weight:900;">🥉Ganador</span>`
            : `<span style="background:#f3e8ff; color:#6b21a8; border:1px solid #a855f7; padding:3px 8px; border-radius:12px; font-weight:900;">🥉Empate</span>`;
        }

        const hitsStr = item.hitAnimals.length > 0
          ? item.hitAnimals.join(', ')
          : 'Sin aciertos';

        const rowBg = isGan1
          ? 'background:#fefce8;'
          : isGan2
          ? 'background:#f0f9ff;'
          : isGan3
          ? 'background:#faf5ff;'
          : idx % 2 === 0
          ? 'background:#f8fafc;'
          : 'background:#ffffff;';

        return `
          <tr style="border-bottom: 1px solid #e2e8f0; ${rowBg}">
            <td style="padding:8px 6px; text-align:center; font-size:10px;">${placeBadge}</td>
            <td style="padding:8px 6px; font-weight:bold; font-family:monospace; text-align:center; font-size:10px; color:#0f172a;">${item.ticket.id}</td>
            <td style="padding:8px 6px; font-weight:bold; text-align:left; font-size:11px; color:#1e293b;">${item.ticket.userName || 'Cliente'}</td>
            <td style="padding:8px 6px; text-align:center; font-weight:900; font-size:12px; color:#047857;">${item.hitsCount} Aciertos</td>
            <td style="padding:8px 6px; text-align:left; font-size:9px; color:#334155; line-height:1.3;">${hitsStr}</td>
            <td style="padding:8px 6px; text-align:right; font-weight:bold; font-family:monospace; font-size:11px;">Bs. ${(item.ticket.totalAmount || 0).toFixed(2)}</td>
            <td style="padding:8px 6px; text-align:right; font-weight:900; font-family:monospace; font-size:11px; color:${assignedPrize > 0 ? '#b45309' : '#94a3b8'};">
              Bs. ${assignedPrize.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
          </tr>
        `;
      })
      .join('');
  } else {
    tableRowsHtml = `
      <tr>
        <td colspan="7" style="padding:20px; text-align:center; color:#64748b; font-style:italic; font-size:11px;">
          No hay boletos emitidos participando en la Polla Millonaria para la fecha ${formattedDate}.
        </td>
      </tr>
    `;
  }

  const reportHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>CLASIFICACIÓN Y RESULTADOS POLLA MILLONARIA - ${formattedDate}</title>
  <style>
    @page { margin: 8mm; size: A4 portrait; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11px;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 12px;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
    }
    .logo-img {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #f59e0b;
    }
    .title {
      font-size: 16px;
      font-weight: 900;
      color: #0f172a;
      margin: 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .subtitle {
      font-size: 11px;
      font-weight: 800;
      color: #b45309;
      margin-top: 2px;
      text-transform: uppercase;
    }
    .cards-grid {
      display: flex;
      gap: 10px;
      margin-bottom: 14px;
    }
    .card-box {
      flex: 1;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
    }
    .card-box-primary {
      background: #fefce8;
      border: 1px solid #fde047;
    }
    .card-title {
      font-size: 9px;
      font-weight: 800;
      color: #b45309;
      text-transform: uppercase;
    }
    .card-val {
      font-size: 15px;
      font-weight: 900;
      color: #0f172a;
      margin: 2px 0;
    }
    .card-sub {
      font-size: 9px;
      color: #64748b;
      margin-top: 1px;
    }
    .section-header {
      font-size: 11px;
      font-weight: 900;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 2px solid #f59e0b;
      padding-bottom: 4px;
      margin-bottom: 8px;
      margin-top: 12px;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    table.data-table th {
      background: #0f172a;
      color: #ffffff;
      padding: 7px 6px;
      font-weight: bold;
      text-transform: uppercase;
      font-size: 9px;
      letter-spacing: 0.5px;
    }
    .footer-note {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
      font-size: 9px;
      color: #64748b;
    }
    .btn-print {
      background: #f59e0b;
      color: #0f172a;
      border: none;
      padding: 10px 22px;
      font-weight: 900;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
      margin-top: 15px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    @media print {
      .no-print { display: none !important; }
      body { padding: 0; }
    }
  </style>
</head>
<body>

  <table class="header-table">
    <tr>
      <td style="width: 70px; text-align: center; vertical-align: middle;">
        <img src="${agencyLogo}" alt="Logo" class="logo-img" />
      </td>
      <td style="vertical-align: middle; padding-left: 10px;">
        <h1 class="title">POLLA FLOR DE MARGARITA</h1>
        <div class="subtitle">📊 CLASIFICACIÓN Y RESULTADOS OFICIALES (DIAGRAMA DE REPARTICIÓN FLUIDA)</div>
        <div style="font-size: 10px; color: #475569; margin-top: 3px;">
          Lotería Operadora: <strong>${cleanLotteryNameForPrint(selectedLottery.name)}</strong> | Fecha de Jornada: <strong>${formattedDate}</strong>
        </div>
      </td>
      <td style="text-align: right; vertical-align: middle; font-size: 9px; color: #64748b;">
        Impresión: ${nowStr}<br />
        Sistema de Auditoría Oficial
      </td>
    </tr>
  </table>

  <!-- Cards Grid Summary -->
  <div class="cards-grid">
    <div class="card-box card-box-primary">
      <div class="card-title">Monto a Repartir (MR)</div>
      <div class="card-val" style="color:#b45309;">Bs. ${netPrizePool.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      <div class="card-sub">Descuento aplicado -${totalDiscount}%</div>
    </div>
    <div class="card-box">
      <div class="card-title">🥇 GANADOR 1er Lugar</div>
      <div class="card-val" style="color:#b45309;">${gan1Winners.percentageOfMR.toFixed(0)}% MR</div>
      <div class="card-sub">
        ${gan1Winners.tickets.length > 0 ? `${gan1Winners.tickets.length} boleto(s) • Bs. ${gan1Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })} c/u` : 'Sin ganadores'}
      </div>
    </div>
    <div class="card-box">
      <div class="card-title">🥈 GANADOR 2do Lugar</div>
      <div class="card-val" style="color:#0284c7;">${gan2Winners.percentageOfMR.toFixed(0)}% MR</div>
      <div class="card-sub">
        ${gan2Winners.tickets.length > 0 ? `${gan2Winners.tickets.length} boleto(s) • Bs. ${gan2Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })} c/u` : 'Sin ganadores'}
      </div>
    </div>
    <div class="card-box">
      <div class="card-title">🥉 GANADOR 3er Lugar</div>
      <div class="card-val" style="color:#7e22ce;">${gan3Winners.percentageOfMR.toFixed(0)}% MR</div>
      <div class="card-sub">
        ${gan3Winners.tickets.length > 0 ? `${gan3Winners.tickets.length} boleto(s) • Bs. ${gan3Winners.prizePerWinner.toLocaleString('es-VE', { minimumFractionDigits: 2 })} c/u` : 'Sin ganadores'}
      </div>
    </div>
  </div>

  <div class="section-header">🎰 Sorteos Ejecutados del Día (${completedDraws.length} Sorteos)</div>
  <div style="margin-bottom: 12px;">
    ${drawsSummaryHtml}
  </div>

  <div class="section-header">🏆 Clasificación y Resultados Polla (Ordenados de Mayor a Menor Aciertos)</div>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 13%;">Lugar</th>
        <th style="width: 12%;">Boleto / Serial</th>
        <th style="width: 22%;">Jugador</th>
        <th style="width: 13%;">Aciertos Logrados</th>
        <th style="width: 22%;">Animalitos Acertados</th>
        <th style="width: 9%; text-align: right;">Apostado</th>
        <th style="width: 9%; text-align: right;">Premio Asignado</th>
      </tr>
    </thead>
    <tbody>
      ${tableRowsHtml}
    </tbody>
  </table>

  <div class="footer-note">
    *** POLLA FLOR DE MARGARITA - DOCUMENTO OFICIAL DE CLASIFICACIÓN Y AUDITORÍA DE RESULTADOS ***<br />
    Verifique sus aciertos en el terminal oficial. Todos los derechos reservados.
  </div>

  <div class="no-print" style="text-align: center;">
    <button class="btn-print" onclick="window.focus(); window.print();">
      🖨️ Imprimir Clasificación & Resultados Polla
    </button>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        try {
          window.focus();
          window.print();
        } catch (e) {
          console.log(e);
        }
      }, 300);
    };
  </script>

</body>
</html>`;

  try {
    const printWin = window.open('', '_blank', 'width=900,height=750,scrollbars=yes,resizable=yes');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(reportHtml);
      printWin.document.close();
    } else {
      window.focus();
      window.print();
    }
  } catch (e) {
    console.error('Error al abrir reporte de impresión de boletos Polla:', e);
    window.focus();
    window.print();
  }
};
