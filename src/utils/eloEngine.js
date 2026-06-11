/**
 * ELO Rating Engine
 * Pure calculation functions — no Firebase dependencies.
 *
 * Uses standard ELO formulas:
 *   Expected Score = 1 / (1 + 10^((opponentElo - playerElo) / 400))
 *   New Elo = Old Elo + K * (actualScore - expectedScore)
 *
 * K-Factor:
 *   32 for players with < 30 games (volatile, finding their true rating)
 *   16 for players with >= 30 games (stable, established rating)
 */

export const STARTING_ELO = 1000;
export const K_NEW = 32;
export const K_ESTABLISHED = 16;
export const GAMES_THRESHOLD = 30;

/**
 * Get the K-factor based on number of games played
 */
export function getKFactor(gamesPlayed) {
  return gamesPlayed < GAMES_THRESHOLD ? K_NEW : K_ESTABLISHED;
}

/**
 * Calculate the expected score (probability of winning) for a player
 * @returns {number} 0-1 probability
 */
export function calculateExpectedScore(playerElo, opponentElo) {
  return 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
}

/**
 * Calculate new ELO after a match
 * @param {number} playerElo - Current ELO
 * @param {number} opponentElo - Opponent's ELO
 * @param {number} score - 1 for win, 0.5 for draw, 0 for loss
 * @param {number} kFactor - K-factor to use
 * @returns {number} New ELO (rounded to nearest integer)
 */
export function calculateNewElo(playerElo, opponentElo, score, kFactor) {
  const expected = calculateExpectedScore(playerElo, opponentElo);
  return Math.round(playerElo + kFactor * (score - expected));
}

/**
 * Calculate ELO changes for both players after a match result
 * @param {number} player1Elo - Player 1's current ELO
 * @param {number} player2Elo - Player 2's current ELO
 * @param {'player1'|'player2'|'draw'} result - Who won
 * @param {number} player1Games - Player 1's total games played
 * @param {number} player2Games - Player 2's total games played
 * @returns {{ player1NewElo, player2NewElo, player1Delta, player2Delta }}
 */
export function calculateEloChange(
  player1Elo,
  player2Elo,
  result,
  player1Games,
  player2Games,
) {
  const k1 = getKFactor(player1Games);
  const k2 = getKFactor(player2Games);

  let score1, score2;
  if (result === "player1") {
    score1 = 1;
    score2 = 0;
  } else if (result === "player2") {
    score1 = 0;
    score2 = 1;
  } else {
    score1 = 0.5;
    score2 = 0.5;
  }

  const player1NewElo = calculateNewElo(player1Elo, player2Elo, score1, k1);
  const player2NewElo = calculateNewElo(player2Elo, player1Elo, score2, k2);

  return {
    player1NewElo,
    player2NewElo,
    player1Delta: player1NewElo - player1Elo,
    player2Delta: player2NewElo - player2Elo,
  };
}

/**
 * Get the rank tier name and color for a given ELO
 */
export function getEloTier(elo) {
  if (elo >= 1700)
    return { name: "Diamond", color: "#B9F2FF", bgColor: "#0E3A5C" };
  if (elo >= 1500)
    return { name: "Platinum", color: "#00E5FF", bgColor: "#003D4D" };
  if (elo >= 1300)
    return { name: "Gold", color: "#FFD700", bgColor: "#3D3200" };
  if (elo >= 1100)
    return { name: "Silver", color: "#C0C0C0", bgColor: "#2A2A2A" };
  return { name: "Bronze", color: "#CD7F32", bgColor: "#2A1A08" };
}
