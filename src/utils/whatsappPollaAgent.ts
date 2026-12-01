import { Animalito, Ticket, User, BetItem, IncomingWhatsAppMessage, Lottery } from '../types';
import { OFFICIAL_ANIMALITOS } from '../data/animalitos';

export interface ParsePollaResult {
  isPollaBet: boolean;
  isValid: boolean;
  reason?: string;
  details?: string;
  numbers?: string[];
  animalitos?: Animalito[];
  amount?: number;
  senderPhone: string;
  senderName?: string;
  replyMessage: string;
}

/**
 * Retorna el valor numérico para la comparación de ordenamiento:
 * '00' -> -1 (primero en la secuencia)
 * '0' -> 0
 * '01' | '1' -> 1
 * ...
 * '36' -> 36
 */
export const getAnimalitoNumericValue = (numStr: string): number => {
  const clean = numStr.trim();
  if (clean === '00') return -1;
  const parsed = parseInt(clean, 10);
  return isNaN(parsed) ? -999 : parsed;
};

/**
 * Busca un animalito oficial por token de texto ('00', '0', '1', '01', etc.)
 */
export const findAnimalitoByToken = (token: string): Animalito | undefined => {
  const clean = token.trim();
  if (clean === '00') {
    return OFFICIAL_ANIMALITOS.find((a) => a.number === '00');
  }
  if (clean === '0') {
    return OFFICIAL_ANIMALITOS.find((a) => a.number === '0');
  }
  const parsed = parseInt(clean, 10);
  if (isNaN(parsed) || parsed < 0 || parsed > 36) {
    return undefined;
  }
  const padded = parsed.toString().padStart(2, '0');
  return OFFICIAL_ANIMALITOS.find(
    (a) => a.number === padded || a.number === parsed.toString() || parseInt(a.number, 10) === parsed
  );
};

export interface PollaAgentValidationConfig {
  minBet?: number;
  maxAnimalitos?: number;
  openingTime?: string; // ej: "07:00 PM" (Última hora de juego de Lotto Activo - Apertura)
  closingTime?: string; // ej: "09:00 AM" (Primera hora de juego de Lotto Activo - Cierre)
  lotteryName?: string;
  isClosed?: boolean;
  currentTime?: Date;
}

/**
 * Calculates the first morning draw time specifically synchronized with Lotto Activo
 */
export const getLottoActivoMorningDrawTime = (lotteries?: Lottery[]): string => {
  if (!lotteries || lotteries.length === 0) return '09:00 AM';
  
  // Find Lotto Activo / Loto Activo
  const lottoActivo = lotteries.find(
    (l) => l.id === 'lotto-activo' || 
           l.name.toLowerCase().includes('lotto activo') || 
           l.name.toLowerCase().includes('loto activo') ||
           l.code === 'LA'
  );

  if (lottoActivo && lottoActivo.scheduleHours && lottoActivo.scheduleHours.length > 0) {
    // Sort and find earliest draw time of Lotto Activo
    const sorted = [...lottoActivo.scheduleHours].sort((a, b) => {
      return parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b);
    });
    return sorted[0];
  }

  // Fallback to earliest across all lotteries if Lotto Activo is not explicitly named
  return getEarliestLotteryDrawTime(lotteries);
};

/**
 * Calculates the last evening draw time specifically synchronized with Lotto Activo (Apertura de apuestas)
 */
export const getLottoActivoLastDrawTime = (lotteries?: Lottery[]): string => {
  if (!lotteries || lotteries.length === 0) return '07:00 PM';

  const lottoActivo = lotteries.find(
    (l) => l.id === 'lotto-activo' || 
           l.name.toLowerCase().includes('lotto activo') || 
           l.name.toLowerCase().includes('loto activo') ||
           l.code === 'LA'
  );

  if (lottoActivo && lottoActivo.scheduleHours && lottoActivo.scheduleHours.length > 0) {
    const sorted = [...lottoActivo.scheduleHours].sort((a, b) => {
      return parseTimeStringToMinutes(a) - parseTimeStringToMinutes(b);
    });
    return sorted[sorted.length - 1]; // e.g. "07:00 PM"
  }

  return '07:00 PM';
};

/**
 * Calculates the earliest morning draw time across available lotteries
 */
export const getEarliestLotteryDrawTime = (lotteries?: Lottery[]): string => {
  if (!lotteries || lotteries.length === 0) return '09:00 AM';
  let earliestMinutes = Infinity;
  let earliestStr = '09:00 AM';

  for (const lot of lotteries) {
    if (lot.scheduleHours && lot.scheduleHours.length > 0) {
      for (const hour of lot.scheduleHours) {
        const mins = parseTimeStringToMinutes(hour);
        if (mins > 0 && mins < earliestMinutes) {
          earliestMinutes = mins;
          earliestStr = hour;
        }
      }
    }
  }

  return earliestMinutes === Infinity ? '09:00 AM' : earliestStr;
};

/**
 * Converts a time string (e.g., "09:00 AM", "10:00 AM", "07:00 PM", "19:00") to total minutes from 00:00
 */
export const parseTimeStringToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const match12 = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3].toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  const match24 = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    return hours * 60 + minutes;
  }
  return 0;
};

/**
 * Validates whether the current time is within the active Polla betting window.
 * The betting window opens at the last draw of Lotto Activo (e.g. 07:00 PM)
 * and closes at the first morning draw of Lotto Activo (e.g. 09:00 AM).
 */
export const checkPollaBettingWindow = (
  openingTimeStr: string = '07:00 PM',
  closingTimeStr: string = '09:00 AM',
  now: Date = new Date()
): { isClosed: boolean; reason?: string } => {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = parseTimeStringToMinutes(openingTimeStr);
  const closeMinutes = parseTimeStringToMinutes(closingTimeStr);

  if (openMinutes === closeMinutes) {
    return { isClosed: false };
  }

  let isWindowOpen = false;
  if (openMinutes > closeMinutes) {
    // Overnight window (e.g. opens at 07:00 PM (1140), closes at 09:00 AM (540))
    // Open from 19:00 to 23:59 and from 00:00 to 09:00
    isWindowOpen = currentMinutes >= openMinutes || currentMinutes < closeMinutes;
  } else {
    // Same day window (e.g. opens at 06:00 AM, closes at 09:00 AM)
    isWindowOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  }

  if (!isWindowOpen) {
    return {
      isClosed: true,
      reason: `Las apuestas para la Polla Millonaria están CERRADAS durante la jornada de sorteos de Lotto Activo (${closingTimeStr} a ${openingTimeStr}). La apertura oficial para recibir jugadas de la próxima jornada inicia a las ${openingTimeStr} (sincronizada con la última hora de juego de Lotto Activo).`,
    };
  }

  return { isClosed: false };
};

/**
 * Checks if the current time has passed the configured cutoff/closing time
 */
export const isClosingTimePassed = (closingTimeStr: string, now: Date = new Date()): boolean => {
  if (!closingTimeStr) return false;
  const closingMinutes = parseTimeStringToMinutes(closingTimeStr);
  if (closingMinutes <= 0) return false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes >= closingMinutes;
};

/**
 * Parses and inspects an incoming WhatsApp message for a Polla Millonaria bet.
 */
export const parseIncomingPollaMessage = (
  rawText: string,
  senderPhone: string,
  senderName?: string,
  minBetOrConfig: number | PollaAgentValidationConfig = 600,
  maxAnimalitosParam?: number,
  closingTimeParam?: string,
  isClosedParam?: boolean
): ParsePollaResult => {
  // Resolve configuration parameters
  const config: PollaAgentValidationConfig = typeof minBetOrConfig === 'object'
    ? minBetOrConfig
    : {
        minBet: minBetOrConfig,
        maxAnimalitos: maxAnimalitosParam ?? 10,
        openingTime: '07:00 PM',
        closingTime: closingTimeParam ?? '09:00 AM',
        isClosed: isClosedParam ?? false,
      };

  const minBet = config.minBet ?? 600;
  const maxAnimalitos = config.maxAnimalitos ?? 10;
  const openingTime = config.openingTime || '07:00 PM';
  const closingTime = config.closingTime || '09:00 AM';
  const isManuallyClosed = config.isClosed ?? false;
  const now = config.currentTime || new Date();

  // Check window status (synchronized with Lotto Activo last draw for opening and first draw for closing)
  const windowCheck = checkPollaBettingWindow(openingTime, closingTime, now);
  const isScheduleClosed = isManuallyClosed || windowCheck.isClosed;

  const normalizedText = rawText.trim();
  const lowerText = normalizedText.toLowerCase();

  // 1. Check if the message is intended for Polla Millonaria bet
  // Must match header: "apuesta polla"
  const isPollaBet = /(?:^|\s|\n)apuesta\s*polla/i.test(lowerText);

  if (!isPollaBet) {
    return {
      isPollaBet: false,
      isValid: false,
      reason: 'El mensaje no contiene el encabezado obligatorio "apuesta polla".',
      senderPhone,
      senderName,
      replyMessage: `🤖 *Agente WhatsApp - Polla Inv. F.R. El Pocito*\n\nHola ${senderName || senderPhone}, si deseas realizar una apuesta de Polla Millonaria, tu mensaje debe iniciar con:\n\n👉 *apuesta polla, [números en orden ascendente], [monto]*\n\nEjemplo: \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
    };
  }

  // 2. CHECK BETTING SCHEDULE OPENING / CLOSING TIME (SYNCHRONIZED WITH LOTTO ACTIVO)
  if (isScheduleClosed) {
    const errorReason = isManuallyClosed 
      ? `Las apuestas para la Polla Millonaria de hoy han sido cerradas temporalmente por la administración.`
      : (windowCheck.reason || `Las apuestas para la Polla Millonaria deben registrarse antes del primer sorteo matutino de Lotto Activo (${closingTime}). La apertura para la próxima jornada inicia a las ${openingTime} (al culminar el último sorteo de Lotto Activo).`);
    
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  // 3. Remove the "apuesta polla" prefix and extract content
  const contentAfterHeader = lowerText
    .replace(/^.*?apuesta\s*polla\s*[:,-]?\s*/i, '')
    .trim();

  if (!contentAfterHeader) {
    const errorReason = 'El mensaje no contiene los números a apostar ni el monto.';
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  // 4. Extract the bet amount (monto)
  // Check for patterns like: "monto 50", "por 100", "bs. 50", "50 bs", "monto: 50", or trailing number
  let parsedAmount: number | undefined;
  let remainingContent = contentAfterHeader;

  const montoExplicitMatch = remainingContent.match(/(?:monto|por|bs\.?|bolivares|saldo|valor)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:bs\.?|bolivares)?$/i);
  
  if (montoExplicitMatch && montoExplicitMatch[1]) {
    parsedAmount = parseFloat(montoExplicitMatch[1].replace(',', '.'));
    // Remove the amount portion from the string to leave just the numbers
    remainingContent = remainingContent.substring(0, montoExplicitMatch.index).trim();
  }

  // Clean trailing punctuation
  remainingContent = remainingContent.replace(/[,;:\-]+$/, '').trim();

  // 5. Extract number tokens
  // Numbers separated by commas, spaces, dashes, slashes, or dots
  const rawTokens = remainingContent
    .split(/[\s,;:|\/\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !['monto', 'por', 'bs', 'bs.', 'bolivares'].includes(t.toLowerCase()));

  // Fallback: If amount wasn't explicitly extracted and we have multiple tokens, the last token might be the amount
  if ((parsedAmount === undefined || isNaN(parsedAmount)) && rawTokens.length >= 2) {
    const lastToken = rawTokens[rawTokens.length - 1];
    const lastNum = parseFloat(lastToken);
    // If the last token is >= minBet and greater than 36, or specifically placed at end
    if (!isNaN(lastNum)) {
      parsedAmount = lastNum;
      rawTokens.pop();
    }
  }

  // Check if we have numbers
  if (rawTokens.length === 0) {
    const errorReason = 'No se detectaron números de animalitos válidos en el mensaje.';
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  // 6. Validate that all tokens are valid animalitos
  const validAnimalitos: Animalito[] = [];
  const normalizedNumbers: string[] = [];

  for (const token of rawTokens) {
    const animalito = findAnimalitoByToken(token);
    if (!animalito) {
      const errorReason = `El número "${token}" no es válido. Los números de animalitos permitidos son del 00, 0 al 36.`;
      return {
        isPollaBet: true,
        isValid: false,
        reason: errorReason,
        senderPhone,
        senderName,
        replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
      };
    }
    validAnimalitos.push(animalito);
    normalizedNumbers.push(animalito.number);
  }

  // Check minimum numbers count
  if (validAnimalitos.length < 1) {
    const errorReason = 'Debes incluir al menos un número de animalito para la apuesta.';
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  // 7. CHECK MAXIMUM ANIMALITOS PERMITTED
  if (validAnimalitos.length > maxAnimalitos) {
    const errorReason = `Has ingresado ${validAnimalitos.length} animalitos. El límite máximo permitido por apuesta es de ${maxAnimalitos} animalitos.`;
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      numbers: normalizedNumbers,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  // 8. VALIDATE STRICT ASCENDING ORDER (ORDEN ASCENDENTE) & NO DUPLICATES
  for (let i = 0; i < validAnimalitos.length - 1; i++) {
    const currentNumVal = getAnimalitoNumericValue(validAnimalitos[i].number);
    const nextNumVal = getAnimalitoNumericValue(validAnimalitos[i + 1].number);

    if (currentNumVal === nextNumVal) {
      const errorReason = `Los números no pueden estar repetidos. Se detectó el número #${validAnimalitos[i].number} (${validAnimalitos[i].name}) duplicado.`;
      return {
        isPollaBet: true,
        isValid: false,
        reason: errorReason,
        numbers: normalizedNumbers,
        senderPhone,
        senderName,
        replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
      };
    }

    if (currentNumVal > nextNumVal) {
      const errorReason = `Los números deben estar estrictamente en orden ascendente (menor a mayor). Se detectó #${validAnimalitos[i].number} (${validAnimalitos[i].name}) antes de #${validAnimalitos[i + 1].number} (${validAnimalitos[i + 1].name}).`;
      return {
        isPollaBet: true,
        isValid: false,
        reason: errorReason,
        numbers: normalizedNumbers,
        senderPhone,
        senderName,
        replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
      };
    }
  }

  // 9. Validate Amount
  if (parsedAmount === undefined || isNaN(parsedAmount) || parsedAmount <= 0) {
    const errorReason = `No se indicó el monto de la apuesta o es inválido. Debe ser un monto numérico válido al final del mensaje (Mínimo Bs. ${minBet}.00).`;
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      numbers: normalizedNumbers,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  if (parsedAmount < minBet) {
    const errorReason = `El monto indicado (Bs. ${parsedAmount.toFixed(2)}) es inferior al monto mínimo permitido (Bs. ${minBet}.00).`;
    return {
      isPollaBet: true,
      isValid: false,
      reason: errorReason,
      numbers: normalizedNumbers,
      amount: parsedAmount,
      senderPhone,
      senderName,
      replyMessage: buildRejectionMessage(senderName || senderPhone, errorReason, { minBet, maxAnimalitos, openingTime, closingTime }),
    };
  }

  // 10. ALL CHECKS PASSED -> VALID BET!
  return {
    isPollaBet: true,
    isValid: true,
    numbers: normalizedNumbers,
    animalitos: validAnimalitos,
    amount: parsedAmount,
    senderPhone,
    senderName,
    replyMessage: '', // will be created upon ticket generation
  };
};

/**
 * Builds the official rejection message in WhatsApp Markdown format
 */
export const buildRejectionMessage = (
  senderDisplay: string, 
  reason: string,
  options?: { minBet?: number; maxAnimalitos?: number; openingTime?: string; closingTime?: string }
): string => {
  const minBet = options?.minBet ?? 600;
  const maxAnimalitos = options?.maxAnimalitos ?? 10;
  const openingTime = options?.openingTime || '07:00 PM';
  const closingTime = options?.closingTime || '09:00 AM';

  return `❌ *POLLA INV. F.R. EL POCITO* ❌
⚠️ *APUESTA NO PROCESADA*

Hola *${senderDisplay}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.

🛑 *Motivo del error:*
${reason}

📋 *Reglas de validación y horarios oficiales:*
1️⃣ Encabezado obligatorio: *apuesta polla*
2️⃣ Apertura de apuestas: *A partir de las ${openingTime}* (sincronizado con el último juego de Lotto Activo)
3️⃣ Cierre de apuestas: *Antes de las ${closingTime}* (previo al 1er juego de la mañana de Lotto Activo)
4️⃣ Límite de animalitos: *Máximo ${maxAnimalitos} animalitos por jugada*
5️⃣ Orden de números: *Estrictamente ascendente* (ej: 02, 08, 14, 22, 31)
6️⃣ Monto de la jugada: *Mínimo Bs. ${minBet}.00*

👉 *Ejemplo correcto:*
\`apuesta polla, 04, 10, 15, 23, 30, monto 50\``;
};

/**
 * Builds the official confirmation receipt message in WhatsApp Markdown format
 */
export const buildConfirmationReceiptMessage = (
  ticket: Ticket,
  senderDisplay: string,
  senderPhone: string
): string => {
  const animalitosList = ticket.items
    .map((item) => `• #${item.animal.number} ${item.animal.name.toUpperCase()} ${item.animal.emoji}`)
    .join('\n');

  return `🌺 *POLLA FLOR DE MARGARITA - COMPROBANTE OFICIAL* 🌺
━━━━━━━━━━━━━━━━━━━━━━
👤 *Participante:* ${ticket.userName}
🎟️ *Boleto ID:* #${ticket.id}
🔐 *Código de Seguridad:* ${ticket.securityCode}
📱 *Teléfono:* ${senderPhone}
🎰 *Lotería:* ${ticket.lotteryName}
🕒 *Sorteo:* ${ticket.drawTime}
📅 *Fecha Sorteo:* ${ticket.drawDate}

🐾 *Animalitos Registrados (${ticket.items.length}):*
${animalitosList}

💵 *TOTAL BOLETO:* Bs. ${ticket.totalAmount.toFixed(2)}
━━━━━━━━━━━━━━━━━━━━━━
*** Verifique su Ticket ***
*** Caduca a los 3 días ***
*** Gracias por su Compra ***`;
};

/**
 * Creates a complete Ticket object for an approved incoming Polla message.
 */
export const createPollaTicketFromWhatsApp = (
  player: User,
  animalitos: Animalito[],
  amount: number,
  lotteryName: string = 'Lotto Activo (Polla WhatsApp)',
  lotteryId: string = 'lotto-activo'
): Ticket => {
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const ticketId = `TCK-WA-${Math.floor(1000 + Math.random() * 9000)}`;
  const securityCode = `SEC-WA-${ticketId.replace('TCK-WA-', '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  const multiplier = animalitos.length === 3 ? 1000 : 30;

  const items: BetItem[] = animalitos.map((animal) => ({
    animal,
    amount,
    multiplier,
    drawTime: '10:00 AM',
  }));

  const singleTicket: Ticket = {
    id: ticketId,
    userId: player.id,
    userName: player.name,
    gameType: 'polla',
    lotteryId,
    lotteryName,
    drawId: `draw_${lotteryId}_1000AM`,
    drawTime: '10:00 AM (Polla Millonaria)',
    drawDate: new Date().toISOString().split('T')[0],
    betType: animalitos.length === 3 ? 'tripleta' : 'single',
    items,
    hoursBreakdown: [
      {
        drawTime: '10:00 AM',
        drawId: `draw_${lotteryId}_1000AM`,
        items,
      },
    ],
    totalAmount: amount,
    potentialWin: amount * multiplier,
    createdAt: timestamp,
    status: 'pending',
    securityCode,
    qrData: `https://loteria.app/verify/${ticketId}?code=${securityCode}`,
  };

  return singleTicket;
};
