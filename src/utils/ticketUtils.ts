import { Ticket, Draw, Lottery } from '../types';

/**
 * Normaliza cadenas de fechas (YYYY-MM-DD o DD/MM/YYYY) al formato YYYY-MM-DD para comparaciones confiables.
 */
export const normalizeDateToYYYYMMDD = (dateStr: string | undefined | null): string => {
  if (!dateStr) return '';
  const clean = dateStr.includes(' ') ? dateStr.split(' ')[0] : dateStr.includes('T') ? dateStr.split('T')[0] : dateStr.trim();
  if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length === 3) {
      const [d, m, y] = parts;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }
  return clean;
};

/**
 * Normaliza el número del animalito preservando la diferencia exacta entre '0' (Ballena) y '00' (Delfín).
 */
export const normalizeAnimalNumber = (num: string | number | undefined | null): string => {
  if (num === undefined || num === null) return '';
  const s = String(num).trim();
  if (!s) return '';
  if (s === '0' || s === '00') return s;
  const parsed = parseInt(s, 10);
  if (!isNaN(parsed) && parsed >= 1 && parsed <= 9) {
    return String(parsed).padStart(2, '0');
  }
  return s;
};

/**
 * Normaliza una hora en formato 12h (ej: "9:00 AM" -> "09:00 AM") para comparaciones exactas.
 */
export const normalizeDrawTime = (timeStr?: string | null): string => {
  if (!timeStr) return '';
  const clean = timeStr.trim().toUpperCase().replace(/\s+/g, ' ');
  const m = clean.match(/^(\d{1,2}):(\d{2})\s*([AP])\.?M\.?$/);
  if (m) {
    return `${m[1].padStart(2, '0')}:${m[2]} ${m[3]}M`;
  }
  return clean;
};

const isClockTimeStr = (timeStr?: string | null): boolean => {
  if (!timeStr) return false;
  return /^\d{1,2}:\d{2}\s*[AP]\.?M\.?$/i.test(timeStr.trim());
};

const normalizeLotteryName = (name?: string): string =>
  (name || '')
    .replace(/\s*\([^)]*\)\s*/g, '')
    .trim()
    .toLowerCase();

const doesDrawMatchLottery = (
  lotteryId: string | undefined,
  lotteryName: string | undefined,
  d: Draw
): boolean => {
  if (lotteryId && d.lotteryId && lotteryId === d.lotteryId) return true;
  const tName = normalizeLotteryName(lotteryName);
  const dName = normalizeLotteryName(d.lotteryName);
  if (tName && dName && tName === dName) return true;
  return false;
};

const isDrawCompleted = (d: Draw): boolean => {
  const winNum = normalizeAnimalNumber(d.winningAnimal?.number);
  if (!winNum) return false;
  return d.status === 'drawn' || (d.status as string) === 'completed' || Boolean(d.winningAnimal);
};

const isPollaTicketType = (ticket: Ticket): boolean =>
  ticket.gameType === 'polla' ||
  Boolean(ticket.isPolla) ||
  Boolean(ticket.id && ticket.id.toUpperCase().startsWith('POL-')) ||
  Boolean(ticket.lotteryName && ticket.lotteryName.toLowerCase().includes('polla'));

/**
 * Extrae las horas específicas de sorteo que juega un boleto de Lotería & Apuestas.
 */
const extractTicketDrawHours = (ticket: Ticket): string[] => {
  const hours = new Set<string>();

  if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
    ticket.hoursBreakdown.forEach((group) => {
      if (isClockTimeStr(group.drawTime)) {
        hours.add(normalizeDrawTime(group.drawTime));
      }
    });
  }

  if (hours.size === 0 && ticket.items && ticket.items.length > 0) {
    ticket.items.forEach((item) => {
      if (isClockTimeStr(item.drawTime)) {
        hours.add(normalizeDrawTime(item.drawTime));
      }
    });
  }

  if (hours.size === 0 && ticket.drawTime) {
    if (isClockTimeStr(ticket.drawTime)) {
      hours.add(normalizeDrawTime(ticket.drawTime));
    } else {
      const matches = ticket.drawTime.match(/\d{1,2}:\d{2}\s*[AP]\.?M\.?/gi);
      if (matches) {
        matches.forEach((m) => hours.add(normalizeDrawTime(m)));
      }
    }
  }

  return Array.from(hours);
};

/**
 * Calcula el número total de aciertos de un boleto contra los sorteos ejecutados.
 */
export const calculateTicketHits = (ticket: Ticket, draws: Draw[]): number => {
  const tDate = normalizeDateToYYYYMMDD(ticket.drawDate || ticket.createdAt);

  // Filtrar únicamente sorteos completados que tengan un animalito ganador válido
  const completedDraws = (draws || []).filter((d) => {
    if (!isDrawCompleted(d)) return false;
    const dDate = normalizeDateToYYYYMMDD(d.date);
    if (tDate && dDate && tDate !== dDate) return false;
    return true;
  });

  if (completedDraws.length === 0) return 0;

  let hits = 0;
  const usedDrawIds = new Set<string>();

  // Caso 1: Boleto Tripleta Multi-Lotería con tripletaLotteries definidas
  if (ticket.tripletaLotteries && ticket.tripletaLotteries.length > 0) {
    ticket.tripletaLotteries.forEach((tripLot) => {
      const targetNums = new Set(
        (tripLot.animals || [])
          .map((a) => normalizeAnimalNumber(a?.number))
          .filter(Boolean)
      );
      if (targetNums.size === 0) return;

      completedDraws.forEach((d) => {
        if (usedDrawIds.has(d.id)) return;
        if (!doesDrawMatchLottery(tripLot.lotteryId, tripLot.lotteryName, d)) return;
        const winNum = normalizeAnimalNumber(d.winningAnimal?.number);
        if (winNum && targetNums.has(winNum)) {
          hits++;
          usedDrawIds.add(d.id);
        }
      });
    });
    return hits;
  }

  // Caso 2: Boleto estándar (Lotería & Apuestas o Polla Millonaria Individual)
  const isPolla = isPollaTicketType(ticket);
  const playedItems: { animalNumber: string; drawTime?: string }[] = [];

  if (ticket.hoursBreakdown && ticket.hoursBreakdown.length > 0) {
    ticket.hoursBreakdown.forEach((group) => {
      (group.items || []).forEach((item) => {
        const num = normalizeAnimalNumber(item?.animal?.number);
        if (num) {
          playedItems.push({ animalNumber: num, drawTime: group.drawTime });
        }
      });
    });
  } else if (ticket.items && ticket.items.length > 0) {
    ticket.items.forEach((item) => {
      const num = normalizeAnimalNumber(item?.animal?.number);
      if (num) {
        playedItems.push({ animalNumber: num, drawTime: item.drawTime || ticket.drawTime });
      }
    });
  }

  playedItems.forEach((item) => {
    const matchingDraw = completedDraws.find((d) => {
      if (usedDrawIds.has(d.id)) return false;

      // Coincidencia exacta de lotería
      if (!doesDrawMatchLottery(ticket.lotteryId, ticket.lotteryName, d)) {
        return false;
      }

      // Coincidencia exacta de número de animalito ('0' !== '00')
      const winningNum = normalizeAnimalNumber(d.winningAnimal?.number);
      if (!winningNum || winningNum !== item.animalNumber) return false;

      // Coincidencia exacta de hora de sorteo cuando aplica
      const itemTimeClean = (item.drawTime || '').trim();
      const isSpecificHour = isClockTimeStr(itemTimeClean);
      const isMultiOrAll =
        !itemTimeClean ||
        itemTimeClean.toLowerCase().includes('todos') ||
        itemTimeClean.toLowerCase().includes('múltiple') ||
        itemTimeClean.toLowerCase().includes('polla');

      if (!isPolla) {
        // En Lotería & Apuestas la hora del sorteo debe coincidir exactamente si está especificada
        if (isSpecificHour) {
          if (normalizeDrawTime(d.time) !== normalizeDrawTime(itemTimeClean)) {
            return false;
          }
        } else if (!isMultiOrAll) {
          const allowedHours = extractTicketDrawHours(ticket);
          if (allowedHours.length > 0 && !allowedHours.includes(normalizeDrawTime(d.time))) {
            return false;
          }
        }
      } else if (isSpecificHour && !isMultiOrAll) {
        // En Polla Millonaria con hora específica en hoursBreakdown, validar esa hora
        if (normalizeDrawTime(d.time) !== normalizeDrawTime(itemTimeClean)) {
          return false;
        }
      }

      return true;
    });

    if (matchingDraw) {
      hits++;
      usedDrawIds.add(matchingDraw.id);
    }
  });

  return hits;
};

/**
 * Verifica si un boleto de Lotería Tripleta acertó en todas sus loterías configuradas.
 */
const didTripletaWinAllLotteries = (ticket: Ticket, draws: Draw[]): boolean => {
  if (!ticket.tripletaLotteries || ticket.tripletaLotteries.length === 0) return false;
  const tDate = normalizeDateToYYYYMMDD(ticket.drawDate || ticket.createdAt);
  const completedDraws = (draws || []).filter((d) => {
    if (!isDrawCompleted(d)) return false;
    const dDate = normalizeDateToYYYYMMDD(d.date);
    return !tDate || !dDate || tDate === dDate;
  });

  return ticket.tripletaLotteries.every((tripLot) => {
    const targetNums = new Set(
      (tripLot.animals || [])
        .map((a) => normalizeAnimalNumber(a?.number))
        .filter(Boolean)
    );
    return completedDraws.some(
      (d) =>
        doesDrawMatchLottery(tripLot.lotteryId, tripLot.lotteryName, d) &&
        targetNums.has(normalizeAnimalNumber(d.winningAnimal?.number))
    );
  });
};

/**
 * Evalúa el estado real del boleto contra los sorteos ejecutados:
 * - Solo marca GANADOR ('won') si el boleto tiene aciertos reales (> 0).
 * - Nunca mantiene un estado 'won' si tiene 0 aciertos.
 * - Marca PERDEDOR ('lost') cuando tiene 0 aciertos y sus sorteos (o la fecha del sorteo) ya finalizaron.
 * - Marca PENDIENTE ('pending') cuando tiene 0 aciertos y sus sorteos aún no han finalizado.
 */
export const evaluateTicketStatus = (
  ticket: Ticket,
  draws: Draw[],
  todayISO: string = new Date().toISOString().split('T')[0]
): 'pending' | 'won' | 'lost' | 'paid' => {
  if (ticket.status === 'paid') return 'paid';

  const isPolla = isPollaTicketType(ticket);
  const hits = calculateTicketHits(ticket, draws);

  // Para Tripleta tradicional de lotería (no Polla), se requiere acertar en todas las loterías
  if (
    !isPolla &&
    ticket.betType === 'tripleta' &&
    ticket.tripletaLotteries &&
    ticket.tripletaLotteries.length > 0
  ) {
    if (didTripletaWinAllLotteries(ticket, draws)) {
      return 'won';
    }
  } else if (hits > 0) {
    return 'won';
  }

  // A partir de aquí el boleto tiene 0 aciertos: NUNCA puede quedar marcado como 'won'
  const tDate = normalizeDateToYYYYMMDD(ticket.drawDate || ticket.createdAt);
  const todayDate = normalizeDateToYYYYMMDD(todayISO);

  // 1. Si la fecha del sorteo estrictamente ya pasó (fecha < hoy) -> PERDEDOR ('lost')
  const isPastDate = !!(tDate && todayDate && tDate < todayDate);
  if (isPastDate) {
    return 'lost';
  }

  // 2. Para boletos de Lotería & Apuestas con horarios específicos:
  //    si TODOS los horarios jugados en el boleto ya fueron sorteados y tiene 0 aciertos -> PERDEDOR ('lost')
  if (!isPolla) {
    const ticketHours = extractTicketDrawHours(ticket);
    if (ticketHours.length > 0) {
      const allPlayedHoursDrawn = ticketHours.every((hour) =>
        (draws || []).some((d) => {
          if (!isDrawCompleted(d)) return false;
          const dDate = normalizeDateToYYYYMMDD(d.date);
          if (tDate && dDate && tDate !== dDate) return false;
          if (!doesDrawMatchLottery(ticket.lotteryId, ticket.lotteryName, d)) return false;
          return normalizeDrawTime(d.time) === hour;
        })
      );
      if (allPlayedHoursDrawn) {
        return 'lost';
      }
      return 'pending';
    }
  }

  // 3. Para Polla Millonaria o boletos sin hora específica:
  //    verificar si todos los sorteos programados para la fecha y lotería(s) del boleto ya concluyeron
  const relevantDraws = (draws || []).filter((d) => {
    const dDate = normalizeDateToYYYYMMDD(d.date);
    const dateMatches = !tDate || !dDate || tDate === dDate;
    if (!dateMatches) return false;

    if (ticket.tripletaLotteries && ticket.tripletaLotteries.length > 0) {
      return ticket.tripletaLotteries.some((tl) =>
        doesDrawMatchLottery(tl.lotteryId, tl.lotteryName, d)
      );
    }
    return doesDrawMatchLottery(ticket.lotteryId, ticket.lotteryName, d);
  });

  const allDrawsFinished =
    relevantDraws.length > 0 && relevantDraws.every((d) => isDrawCompleted(d));

  if (allDrawsFinished) {
    return 'lost';
  }

  // Si aún quedan sorteos por ejecutarse y no tiene aciertos -> PENDIENTE (nunca 'won')
  return 'pending';
};

/**
 * Aplica la evaluación de estado real a una lista de boletos y limpia premios falsos si el boleto no es ganador.
 */
export const resolveTicketsWithDraws = (tickets: Ticket[], draws: Draw[]): Ticket[] => {
  const todayISO = new Date().toISOString().split('T')[0];
  return tickets.map((t) => {
    const evalStatus = evaluateTicketStatus(t, draws, todayISO);
    const shouldClearPayout =
      evalStatus !== 'won' && evalStatus !== 'paid' && (t.actualPayout || 0) > 0;
    if (evalStatus !== t.status || shouldClearPayout) {
      return {
        ...t,
        status: evalStatus,
        actualPayout: evalStatus === 'won' || evalStatus === 'paid' ? t.actualPayout : 0,
      };
    }
    return t;
  });
};

const parseDrawTimeToMinutes = (timeStr?: string | null): number => {
  if (!timeStr) return 0;
  const clean = timeStr.trim().toUpperCase();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*([AP])\.?M\.?$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3];
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return parseInt(match24[1], 10) * 60 + parseInt(match24[2], 10);
  }
  return 0;
};

/**
 * Determina si un boleto corresponde exclusivamente al juego de "Tripleta Millonaria".
 */
export const isTripletaMillonariaTicket = (ticket: Ticket | null | undefined): boolean => {
  if (!ticket) return false;
  if ((ticket.status as string) === 'cancelled') return false;
  const idUpper = (ticket.id || '').toUpperCase();
  const nameLower = (ticket.lotteryName || '').toLowerCase();
  return (
    ticket.betType === 'tripleta' ||
    (Array.isArray(ticket.tripletaLotteries) && ticket.tripletaLotteries.length > 0) ||
    idUpper.startsWith('TRP-') ||
    idUpper.includes('-TRP-') ||
    nameLower.includes('tripleta')
  );
};

export interface TripletaDailyPotEvaluation {
  ticket: Ticket;
  qualifiesForPot: boolean;
  bestConsecutiveHits: number;
  requiredConsecutiveHits: number;
  qualifyingLotteryId: string;
  qualifyingLotteryName: string;
  matchedDraws: {
    time: string;
    animalNumber: string;
    animalEmoji: string;
    animalName: string;
  }[];
}

/**
 * Evalúa la adjudicación del "Pote Acumulado Diario":
 * - Aplica ÚNICAMENTE a boletos del juego "Tripleta Millonaria".
 * - Requiere acertar "N" (requiredConsecutiveHits) sorteos CONSECUTIVOS
 *   a partir de los PRIMEROS sorteos del día (sorteo #1, #2, ..., #N sin fallar ninguno).
 * - Los aciertos consecutivos deben ocurrir ÚNICAMENTE dentro de la MISMA lotería
 *   (no se suman ni mezclan aciertos de distintas loterías).
 */
export const evaluateTripletaDailyPotEligibility = (
  tickets: Ticket[],
  draws: Draw[],
  lotteries: Lottery[],
  targetDate: string,
  requiredConsecutiveHits: number
): TripletaDailyPotEvaluation[] => {
  const requiredN = Math.max(1, Number(requiredConsecutiveHits) || 1);
  const normTargetDate = normalizeDateToYYYYMMDD(targetDate);

  const completedDrawsForDate = (draws || []).filter((d) => {
    if (!isDrawCompleted(d)) return false;
    const dDate = normalizeDateToYYYYMMDD(d.date);
    return !normTargetDate || !dDate || dDate === normTargetDate;
  });

  const tripletaTickets = (tickets || []).filter((t) => {
    if (!isTripletaMillonariaTicket(t)) return false;
    const tDate = normalizeDateToYYYYMMDD(t.drawDate || t.createdAt);
    return !normTargetDate || tDate === normTargetDate;
  });

  return tripletaTickets.map((ticket) => {
    // Recopilar las loterías individuales jugadas en este boleto de Tripleta
    const lotteryEntries: {
      lotteryId: string;
      lotteryName: string;
      animalNumbers: Set<string>;
    }[] = [];

    if (ticket.tripletaLotteries && ticket.tripletaLotteries.length > 0) {
      ticket.tripletaLotteries.forEach((tl) => {
        const nums = new Set<string>(
          (tl.animals || []).map((a) => normalizeAnimalNumber(a?.number)).filter(Boolean)
        );
        if (nums.size === 0 && ticket.items?.length) {
          ticket.items.forEach((it) => {
            const n = normalizeAnimalNumber(it?.animal?.number);
            if (n) nums.add(n);
          });
        }
        lotteryEntries.push({
          lotteryId: tl.lotteryId,
          lotteryName: tl.lotteryName,
          animalNumbers: nums,
        });
      });
    } else {
      const ticketNums = new Set<string>(
        (ticket.items || []).map((it) => normalizeAnimalNumber(it?.animal?.number)).filter(Boolean)
      );
      const rawIds = (ticket.lotteryId || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (rawIds.length > 0) {
        rawIds.forEach((lid) => {
          const foundLot = (lotteries || []).find((l) => l.id === lid);
          lotteryEntries.push({
            lotteryId: lid,
            lotteryName: foundLot?.name || ticket.lotteryName || lid,
            animalNumbers: ticketNums,
          });
        });
      } else {
        lotteryEntries.push({
          lotteryId: ticket.lotteryId,
          lotteryName: ticket.lotteryName || 'Lotería',
          animalNumbers: ticketNums,
        });
      }
    }

    let bestConsecutiveHits = 0;
    let qualifyingLotteryId = lotteryEntries[0]?.lotteryId || '';
    let qualifyingLotteryName = lotteryEntries[0]?.lotteryName || '';
    let bestMatchedDraws: TripletaDailyPotEvaluation['matchedDraws'] = [];

    // Evaluar cada lotería de forma totalmente independiente (misma lotería)
    lotteryEntries.forEach((entry) => {
      if (entry.animalNumbers.size === 0) return;

      const matchedLotteryDef = (lotteries || []).find(
        (l) =>
          l.id === entry.lotteryId ||
          normalizeLotteryName(l.name) === normalizeLotteryName(entry.lotteryName)
      );

      // Horarios ordenados cronológicamente empezando desde el 1er sorteo del día de ESTA lotería
      let orderedHours: string[] = [];
      if (matchedLotteryDef && matchedLotteryDef.scheduleHours && matchedLotteryDef.scheduleHours.length > 0) {
        orderedHours = [...matchedLotteryDef.scheduleHours].sort(
          (a, b) => parseDrawTimeToMinutes(a) - parseDrawTimeToMinutes(b)
        );
      } else {
        const lotteryDraws = (draws || []).filter((d) => {
          const dDate = normalizeDateToYYYYMMDD(d.date);
          return (!normTargetDate || !dDate || dDate === normTargetDate) &&
            doesDrawMatchLottery(entry.lotteryId, entry.lotteryName, d);
        });
        orderedHours = Array.from(new Set(lotteryDraws.map((d) => d.time)))
          .filter(Boolean)
          .sort((a, b) => parseDrawTimeToMinutes(a) - parseDrawTimeToMinutes(b));
      }

      if (orderedHours.length === 0) return;

      let consecutiveFromStart = 0;
      const matchedList: TripletaDailyPotEvaluation['matchedDraws'] = [];

      // Recorrer estrictamente desde el primer sorteo del día en orden consecutivo
      for (let idx = 0; idx < orderedHours.length; idx++) {
        const hourStr = orderedHours[idx];
        const normHour = normalizeDrawTime(hourStr);

        const drawForHour = completedDrawsForDate.find(
          (d) =>
            doesDrawMatchLottery(entry.lotteryId, entry.lotteryName, d) &&
            normalizeDrawTime(d.time) === normHour
        );

        // Si el sorteo no ha sido realizado/registrado o no tiene ganador, se detiene la racha desde el inicio
        if (!drawForHour || !drawForHour.winningAnimal) {
          break;
        }

        const winNum = normalizeAnimalNumber(drawForHour.winningAnimal.number);
        if (winNum && entry.animalNumbers.has(winNum)) {
          consecutiveFromStart += 1;
          matchedList.push({
            time: hourStr,
            animalNumber: drawForHour.winningAnimal.number,
            animalEmoji: drawForHour.winningAnimal.emoji || '',
            animalName: drawForHour.winningAnimal.name || '',
          });
        } else {
          // Al fallar cualquier sorteo consecutivo desde el inicio del día, la racha se corta
          break;
        }
      }

      if (consecutiveFromStart > bestConsecutiveHits) {
        bestConsecutiveHits = consecutiveFromStart;
        qualifyingLotteryId = entry.lotteryId;
        qualifyingLotteryName = matchedLotteryDef?.name || entry.lotteryName;
        bestMatchedDraws = matchedList;
      }
    });

    return {
      ticket,
      qualifiesForPot: bestConsecutiveHits >= requiredN,
      bestConsecutiveHits,
      requiredConsecutiveHits: requiredN,
      qualifyingLotteryId,
      qualifyingLotteryName,
      matchedDraws: bestMatchedDraws,
    };
  });
};

