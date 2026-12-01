import { Ticket } from '../types';

export interface LeaderboardItem {
  ticket: Ticket;
  hitsCount: number;
  hitAnimals?: string[];
  [key: string]: any;
}

export interface TierWinnerInfo {
  tickets: LeaderboardItem[];
  prizePerWinner: number;
  totalTierPool: number;
  percentageOfMR: number;
}

export interface PrizeDistributionResult {
  totalPrizePool: number; // MR
  gan1Winners: TierWinnerInfo; // Primer Premio (GAN1)
  gan2Winners: TierWinnerInfo; // Segundo Premio (GAN2)
  gan3Winners: TierWinnerInfo; // Tercer Premio (GAN3)
  getPrizeForTicket: (ticketId: string) => number;
}

/**
  * Calcula la distribución de premios estrictamente según el Diagrama de Flujo oficial
  * (Diagrama_Ganador_de_loteria_325d713c.jpg) para Polla Millonaria y Tripleta Millonaria:
  *
  * MR = MONTO A REPARTIR (Pote Neto de Premios)
  * MP = MONTO TOTAL A PAGAR (Premio por ganador en ese nivel)
  * GAN1 = Cantidad de Ganadores de 1er Lugar (mayor puntaje)
  * GAN2 = Cantidad de Ganadores de 2do Lugar (2do mayor puntaje)
  * GAN3 = Cantidad de Ganadores de 3er Lugar (3er mayor puntaje)
  */
export function calculateFlowchartPrizeDistribution(
  leaderboard: LeaderboardItem[],
  totalPrizePool: number
): PrizeDistributionResult {
  const MR = Math.max(0, totalPrizePool);

  const emptyTier = (): TierWinnerInfo => ({
    tickets: [],
    prizePerWinner: 0,
    totalTierPool: 0,
    percentageOfMR: 0,
  });

  if (!leaderboard || leaderboard.length === 0 || MR <= 0) {
    return {
      totalPrizePool: MR,
      gan1Winners: emptyTier(),
      gan2Winners: emptyTier(),
      gan3Winners: emptyTier(),
      getPrizeForTicket: () => 0,
    };
  }

  // Filtrar participantes con al menos 1 acierto
  const validHits = leaderboard.filter((item) => item.hitsCount > 0);

  // Group by hitsCount descending
  const hitsMap = new Map<number, LeaderboardItem[]>();
  validHits.forEach((item) => {
    const existing = hitsMap.get(item.hitsCount) || [];
    existing.push(item);
    hitsMap.set(item.hitsCount, existing);
  });

  const sortedScores = Array.from(hitsMap.keys()).sort((a, b) => b - a);

  const group1 = sortedScores[0] ? hitsMap.get(sortedScores[0]) || [] : [];
  const group2 = sortedScores[1] ? hitsMap.get(sortedScores[1]) || [] : [];
  const group3 = sortedScores[2] ? hitsMap.get(sortedScores[2]) || [] : [];

  const gan1 = group1.length;
  const gan2 = group2.length;
  const gan3 = group3.length;

  let remainingMR = MR;

  let tier1Pct = 0;
  let tier2Pct = 0;
  let tier3Pct = 0;

  let mp1 = 0;
  let mp2 = 0;
  let mp3 = 0;

  // ==========================================
  // LEVEL 1: GAN1 (Primer Premio / 1st Place)
  // ==========================================
  if (gan1 >= 3) {
    // Flowchart: GAN1 < 2? NO -> GAN1 == 2? NO => MP = MR / n GAN1
    tier1Pct = 100;
    mp1 = MR / gan1;
    remainingMR = 0;
  } else if (gan1 === 2) {
    // Flowchart: GAN1 < 2? NO -> GAN1 == 2? SI => MP = (MR * 75%) / 2
    tier1Pct = 75;
    mp1 = (MR * 0.75) / 2;
    remainingMR = MR * 0.25;
  } else if (gan1 === 1) {
    // Flowchart: GAN1 < 2? SI => MP = MR * 50%
    tier1Pct = 50;
    mp1 = MR * 0.50;
    remainingMR = MR * 0.50;
  }

  // ==========================================
  // LEVEL 2: GAN2 (Segundo Premio / 2nd Place)
  // ==========================================
  if (remainingMR > 0 && gan2 > 0) {
    if (gan2 >= 3) {
      // Flowchart: GAN2 < 2? NO -> GAN2 == 2? NO => MP = MR_restante / n GAN2
      tier2Pct = (remainingMR / MR) * 100;
      mp2 = remainingMR / gan2;
      remainingMR = 0;
    } else if (gan2 === 2) {
      // Flowchart: GAN2 < 2? NO -> GAN2 == 2? SI => MP = (MR * 50%) / 2
      const allocated = Math.min(remainingMR, MR * 0.50);
      tier2Pct = (allocated / MR) * 100;
      mp2 = allocated / 2;
      remainingMR -= allocated;
    } else if (gan2 === 1) {
      // Flowchart: GAN2 < 2? SI => MP = MR * 25%
      const allocated = Math.min(remainingMR, MR * 0.25);
      tier2Pct = (allocated / MR) * 100;
      mp2 = allocated;
      remainingMR -= allocated;
    }
  }

  // ==========================================
  // LEVEL 3: GAN3 (Tercer Premio / 3rd Place)
  // ==========================================
  if (remainingMR > 0 && gan3 > 0) {
    if (gan3 >= 3) {
      // Flowchart: GAN3 < 2? NO -> GAN3 == 2? NO => MP = MR_restante / n GAN3
      tier3Pct = (remainingMR / MR) * 100;
      mp3 = remainingMR / gan3;
      remainingMR = 0;
    } else if (gan3 === 2) {
      // Flowchart: GAN3 < 2? NO -> GAN3 == 2? SI => MP = (MR * 25%) / 2
      const allocated = Math.min(remainingMR, MR * 0.25);
      tier3Pct = (allocated / MR) * 100;
      mp3 = allocated / 2;
      remainingMR -= allocated;
    } else if (gan3 === 1) {
      // Flowchart: GAN3 < 2? SI => MP = MR * 25%
      const allocated = Math.min(remainingMR, MR * 0.25);
      tier3Pct = (allocated / MR) * 100;
      mp3 = allocated;
      remainingMR -= allocated;
    }
  }

  const gan1Winners: TierWinnerInfo = {
    tickets: group1,
    prizePerWinner: mp1,
    totalTierPool: mp1 * gan1,
    percentageOfMR: tier1Pct,
  };

  const gan2Winners: TierWinnerInfo = {
    tickets: group2,
    prizePerWinner: mp2,
    totalTierPool: mp2 * gan2,
    percentageOfMR: tier2Pct,
  };

  const gan3Winners: TierWinnerInfo = {
    tickets: group3,
    prizePerWinner: mp3,
    totalTierPool: mp3 * gan3,
    percentageOfMR: tier3Pct,
  };

  const getPrizeForTicket = (ticketId: string): number => {
    if (group1.some((t) => t.ticket.id === ticketId)) return mp1;
    if (group2.some((t) => t.ticket.id === ticketId)) return mp2;
    if (group3.some((t) => t.ticket.id === ticketId)) return mp3;
    return 0;
  };

  return {
    totalPrizePool: MR,
    gan1Winners,
    gan2Winners,
    gan3Winners,
    getPrizeForTicket,
  };
}
