import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Inicializa el cliente de Gemini AI de forma segura
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not defined.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Verificación del estado de salud de la API
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Endpoint de la API: Servir el PDF con la ficha técnica
app.get('/api/tech-stack-pdf', (req, res) => {
  const pdfPath = path.join(process.cwd(), 'public', 'tecnologia_desarrollo_app.pdf');
  if (fs.existsSync(pdfPath)) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="tecnologia_desarrollo_app_club_suerte.pdf"');
    res.sendFile(pdfPath);
  } else {
    res.status(404).json({ error: 'PDF file not found. Re-run generate-pdf script.' });
  }
});

// Endpoint de la API: Generador de anuncios de WhatsApp con IA usando Gemini
app.post('/api/gemini/generate-whatsapp-post', async (req, res) => {
  try {
    const { lotteryName, time, winningAnimalNumber, winningAnimalName, winningAnimalEmoji, multiplier, date } = req.body;

    const prompt = `Eres un agente automatizado experto en comunicación para la agencia de Lotería de Animalitos "Club de la Suerte Frank Ramos".
Escribe un mensaje de WhatsApp impactante, formal pero emocionante, para enviar al grupo oficial de jugadores de la agencia "Club de la Suerte Frank Ramos".

Datos del sorteo:
- Agencia: Club de la Suerte Frank Ramos
- Lotería: ${lotteryName || 'Lotto Activo'}
- Hora del Sorteo: ${time || '10:00 AM'}
- Fecha: ${date || new Date().toISOString().split('T')[0]}
- Animalito Ganador: Número ${winningAnimalNumber || '10'} - ${winningAnimalName || 'TIGRE'} ${winningAnimalEmoji || '🐯'}
- Multiplicador pagado: ${multiplier || 30}x

Instrucciones de formato para WhatsApp:
- Incluye el encabezado de la agencia "CLUB DE LA SUERTE FRANK RAMOS".
- Usa formato WhatsApp (*negrita*, _cursiva_, ~tachado~).
- Incluye emojis vistosos referentes al animalito y a premios.
- Incluye un llamado a la acción para verificar el boleto en la taquilla o en el sistema.
- Mantén el mensaje claro, profesional, directo y fácil de leer en pantallas móviles. No superes las 10 líneas.`;

    let messageText = '';

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        messageText = response.text || '';
      } catch (geminiError: any) {
        console.warn('Gemini call fallback:', geminiError.message);
      }
    }

    if (!messageText) {
      // Mensaje alternativo de alta calidad si la clave de Gemini no está disponible
      messageText = `🎉 *CLUB DE LA SUERTE FRANK RAMOS* 🎉\n🏆 *RESULTADO OFICIAL DE ANIMALITOS* 🏆\n\n🎰 *Lotería:* ${lotteryName}\n⏰ *Sorteo:* ${time}\n\n🎯 *GANADOR:* #${winningAnimalNumber} ${winningAnimalName ? winningAnimalName.toUpperCase() : ''} ${winningAnimalEmoji}\n💰 *Multiplicador:* ${multiplier}x de tu jugada\n\n👉 ¡Cobro inmediato y automático en tu saldo de la taquilla!`;
    }

    res.json({ success: true, message: messageText });
  } catch (error: any) {
    console.error('Error generating WhatsApp message:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Endpoint de la API: Simular envío por Webhook al grupo de WhatsApp
app.post('/api/whatsapp/send', async (req, res) => {
  try {
    const { groupName, messageText, drawId, winningAnimal } = req.body;

    // Simular el formato de carga útil de WhatsApp Cloud API
    const metaCloudApiPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'group',
      to: groupName || '120363029102938491@g.us',
      type: 'text',
      text: {
        preview_url: true,
        body: messageText,
      },
      metadata: {
        drawId,
        timestamp: Math.floor(Date.now() / 1000),
        agent: 'Lotería-Bot-Agent-v2',
      },
    };

    res.json({
      success: true,
      deliveredAt: new Date().toISOString(),
      recipientGroup: groupName || '📢 Resultados Oficiales Animalitos VIP',
      metaWebhookResponse: {
        messaging_product: 'whatsapp',
        contacts: [{ input: groupName, wa_id: 'group_id_99218' }],
        messages: [{ id: `wamid.HBgLMTU1NTVOT1RJRklDQVRJ${Date.now()}` }],
        status: 'delivered',
      },
      payloadSent: metaCloudApiPayload,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Endpoint de la API: Inspeccionar y procesar mensaje entrante de apuesta por WhatsApp
app.post('/api/whatsapp/incoming-bet', (req, res) => {
  try {
    const { 
      senderPhone, 
      senderName, 
      rawText, 
      minBet = 15,
      maxAnimalitos = 10,
      openingTime = '07:00 PM',
      closingTime = '09:00 AM',
      isClosed = false
    } = req.body;

    if (!rawText || !senderPhone) {
      return res.status(400).json({
        success: false,
        error: 'senderPhone and rawText are required parameters.',
      });
    }

    const normalizedText = String(rawText).trim();
    const isPollaBet = /(?:^|\s|\n)apuesta\s*polla/i.test(normalizedText);

    if (!isPollaBet) {
      return res.json({
        success: true,
        isPollaBet: false,
        isValid: false,
        reason: 'El mensaje no contiene el encabezado obligatorio "apuesta polla".',
        replyMessage: `🤖 *Agente WhatsApp - Polla Inv. F.R. El Pocito*\n\nHola ${senderName || senderPhone}, para apostar a la Polla Millonaria escribe:\n*apuesta polla, [números en orden ascendente], [monto]*\nEjemplo: \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
      });
    }

    const parseTimeToMins = (timeStr: string) => {
      const match = String(timeStr).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (!match) return 0;
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const period = match[3]?.toUpperCase();
      if (period === 'PM' && hours < 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    // Verificar ventana de horario de apertura y cierre (sincronizado con Lotto Activo)
    let isScheduleClosed = isClosed === true;
    let scheduleReason = '';

    if (!isScheduleClosed && openingTime && closingTime) {
      const openMinutes = parseTimeToMins(openingTime);
      const closeMinutes = parseTimeToMins(closingTime);
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      let isWindowOpen = false;
      if (openMinutes > closeMinutes) {
        // Ventana nocturna: abierta desde las 07:00 PM hasta las 09:00 AM
        isWindowOpen = currentMinutes >= openMinutes || currentMinutes < closeMinutes;
      } else {
        isWindowOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;
      }

      if (!isWindowOpen) {
        isScheduleClosed = true;
        scheduleReason = `Las apuestas para la Polla Millonaria están CERRADAS durante la jornada de sorteos de Lotto Activo (${closingTime} a ${openingTime}). La apertura oficial para recibir jugadas de la próxima jornada inicia a las ${openingTime} (al culminar el último sorteo de Lotto Activo).`;
      }
    }

    if (isScheduleClosed) {
      const reason = scheduleReason || `Las apuestas para la Polla Millonaria están temporalmente cerradas. Recuerda que la apertura es a partir de las ${openingTime} (último sorteo de Lotto Activo) y el cierre es a las ${closingTime} (primer sorteo matutino de Lotto Activo).`;
      return res.json({
        success: true,
        isPollaBet: true,
        isValid: false,
        reason,
        replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n📋 *Reglas de validación y horarios oficiales:*\n1️⃣ Encabezado: *apuesta polla*\n2️⃣ Apertura: *A partir de las ${openingTime}* (sincronizado con último sorteo de Lotto Activo)\n3️⃣ Cierre: *Antes de las ${closingTime}* (previo al 1er sorteo de Lotto Activo)\n4️⃣ Límite de animalitos: *Máximo ${maxAnimalitos} animalitos*\n5️⃣ Orden: *Estrictamente ascendente*\n6️⃣ Monto: *Mínimo Bs. ${minBet}.00*`,
      });
    }

    // Extraer números y monto
    const content = normalizedText.replace(/^.*?apuesta\s*polla\s*[:,-]?\s*/i, '').trim();
    const montoMatch = content.match(/(?:monto|por|bs\.?|bolivares|saldo|valor)?\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:bs\.?|bolivares)?$/i);
    let amount = montoMatch ? parseFloat(montoMatch[1].replace(',', '.')) : undefined;
    let numbersContent = montoMatch ? content.substring(0, montoMatch.index).trim() : content;
    numbersContent = numbersContent.replace(/[,;:\-]+$/, '').trim();

    const rawTokens = numbersContent
      .split(/[\s,;:|\/\-]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && !['monto', 'por', 'bs', 'bs.', 'bolivares'].includes(t.toLowerCase()));

    if ((amount === undefined || isNaN(amount)) && rawTokens.length >= 2) {
      const lastToken = rawTokens[rawTokens.length - 1];
      const lastNum = parseFloat(lastToken);
      if (!isNaN(lastNum)) {
        amount = lastNum;
        rawTokens.pop();
      }
    }

    // Validar fichas o tokens de números
    const parsedNumbers: { token: string; numVal: number }[] = [];
    for (const tok of rawTokens) {
      if (tok === '00') {
        parsedNumbers.push({ token: '00', numVal: -1 });
      } else if (tok === '0') {
        parsedNumbers.push({ token: '0', numVal: 0 });
      } else {
        const val = parseInt(tok, 10);
        if (isNaN(val) || val < 0 || val > 36) {
          const reason = `El número "${tok}" no es un animalito válido (00, 0 al 36).`;
          return res.json({
            success: true,
            isPollaBet: true,
            isValid: false,
            reason,
            replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n👉 *Ejemplo correcto:* \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
          });
        }
        parsedNumbers.push({ token: val.toString().padStart(2, '0'), numVal: val });
      }
    }

    if (parsedNumbers.length === 0) {
      const reason = 'No se detectaron números para la apuesta.';
      return res.json({
        success: true,
        isPollaBet: true,
        isValid: false,
        reason,
        replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n👉 *Ejemplo:* \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
      });
    }

    // Verificar límite máximo de animalitos
    if (parsedNumbers.length > maxAnimalitos) {
      const reason = `Has ingresado ${parsedNumbers.length} animalitos. El límite máximo permitido por apuesta es de ${maxAnimalitos} animalitos.`;
      return res.json({
        success: true,
        isPollaBet: true,
        isValid: false,
        reason,
        replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n👉 *Ejemplo:* \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
      });
    }

    // Verificar orden estrictamente ascendente
    for (let i = 0; i < parsedNumbers.length - 1; i++) {
      if (parsedNumbers[i].numVal === parsedNumbers[i + 1].numVal) {
        const reason = `Los números no pueden repetirse. Se detectó el número #${parsedNumbers[i].token} duplicado.`;
        return res.json({
          success: true,
          isPollaBet: true,
          isValid: false,
          reason,
          replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n👉 *Ejemplo correcto:* \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
        });
      }
      if (parsedNumbers[i].numVal > parsedNumbers[i + 1].numVal) {
        const reason = `Los números deben estar strictly en orden ascendente (menor a mayor). Se detectó #${parsedNumbers[i].token} antes de #${parsedNumbers[i + 1].token}.`;
        return res.json({
          success: true,
          isPollaBet: true,
          isValid: false,
          reason,
          replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n👉 *Ejemplo correcto:* \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
        });
      }
    }

    // Validar monto
    if (!amount || isNaN(amount) || amount < minBet) {
      const reason = `Monto de apuesta inválido o inferior al mínimo permitido (Mínimo Bs. ${minBet}.00).`;
      return res.json({
        success: true,
        isPollaBet: true,
        isValid: false,
        reason,
        replyMessage: `❌ *POLLA INV. F.R. EL POCITO* ❌\n⚠️ *APUESTA NO PROCESADA*\n\nHola *${senderName || senderPhone}*, la apuesta no se pudo realizar porque no cumple con los requisitos de la Polla Millonaria.\n\n🛑 *Motivo del error:*\n${reason}\n\n👉 *Ejemplo correcto:* \`apuesta polla, 04, 10, 15, 23, 30, monto 50\``,
      });
    }

    const ticketId = `TCK-WA-${Math.floor(1000 + Math.random() * 9000)}`;
    const securityCode = `SEC-WA-${ticketId.replace('TCK-WA-', '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    res.json({
      success: true,
      isPollaBet: true,
      isValid: true,
      ticketId,
      securityCode,
      senderPhone,
      senderName: senderName || `Jugador WhatsApp (${senderPhone})`,
      numbers: parsedNumbers.map((p) => p.token),
      amount,
      potentialWin: amount * 30,
      replyMessage: `🎉 *POLLA INV. F.R. EL POCITO* 🎉\n✅ *¡APUESTA REGISTRADA CON ÉXITO!* 🎟️\n\nHola *${senderName || senderPhone}*, tu apuesta de Polla Millonaria ha sido procesada automáticamente.\n\n🏷️ *Ticket ID:* #${ticketId}\n🔐 *Código:* ${securityCode}\n🐾 *Números (${parsedNumbers.length}):* ${parsedNumbers.map((p) => '#' + p.token).join(', ')}\n💰 *Monto:* Bs. ${amount.toFixed(2)}\n\n🍀 ¡Mucho éxito en el sorteo!`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
