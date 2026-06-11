import { useEffect, useRef } from "react";
import { db, auth } from "../firebase";
import { ref, runTransaction, update } from "firebase/database";
import { calculateEloChange, STARTING_ELO } from "../utils/eloEngine";
import {
  COINS_PER_WIN,
  COINS_PER_DRAW,
  COINS_PER_LOSS,
} from "../data/cosmetics";

/**
 * useLocalStats — Handles game-end stat updates
 *
 * On game completion:
 *   1. Updates localStorage stats (backward compat)
 *   2. Calculates ELO changes for both players
 *   3. Awards coins based on match result
 *   4. Updates Firebase /users/{uid} and /leaderboard/{uid}
 *
 * @param {object} params
 * @param {string|null} params.gameWinner - 'X', 'O', or 'DRAW'
 * @param {string|null} params.mySymbol - 'X' or 'O'
 * @param {object|null} params.eloSnapshot - { X: { elo, games }, O: { elo, games } }
 * @param {object|null} params.players - { X: uid, O: uid }
 * @returns {{ eloDelta: number|null }} The ELO change for the current player
 */
export function useLocalStats({
  gameId,
  gameWinner,
  mySymbol,
  eloSnapshot,
  players,
}) {
  const hasRecorded = useRef(false);
  const eloDeltaRef = useRef(null);

  useEffect(() => {
    if (!gameId || !gameWinner || !mySymbol || hasRecorded.current) return;

    // Prevent double processing on page reload by tracking gameId in localStorage
    const processedGames = JSON.parse(
      localStorage.getItem("xoxoxo_processed_games") || "{}",
    );
    if (processedGames[gameId]) return;

    hasRecorded.current = true;
    processedGames[gameId] = true;
    localStorage.setItem(
      "xoxoxo_processed_games",
      JSON.stringify(processedGames),
    );

    const user = auth.currentUser;

    // Update localStorage (always, even for guests)
    const current = parseInt(
      localStorage.getItem("xoxoxo_games_played") || "0",
    );
    localStorage.setItem("xoxoxo_games_played", (current + 1).toString());

    const result =
      gameWinner === mySymbol
        ? "wins"
        : gameWinner === "DRAW"
          ? "draws"
          : "losses";
    const statCurrent = parseInt(
      localStorage.getItem(`xoxoxo_${result}`) || "0",
    );
    localStorage.setItem(`xoxoxo_${result}`, (statCurrent + 1).toString());

    // Firebase updates (only for authenticated non-anonymous users)
    if (!user || user.isAnonymous) return;

    // Determine coin reward
    const coinReward =
      result === "wins"
        ? COINS_PER_WIN
        : result === "draws"
          ? COINS_PER_DRAW
          : COINS_PER_LOSS;

    // Calculate ELO changes
    let myNewElo = STARTING_ELO;
    let myEloDelta = 0;

    if (eloSnapshot) {
      const myElo = eloSnapshot[mySymbol]?.elo || STARTING_ELO;
      const oppSymbol = mySymbol === "X" ? "O" : "X";
      const oppElo = eloSnapshot[oppSymbol]?.elo || STARTING_ELO;
      const myGames = eloSnapshot[mySymbol]?.games || 0;
      const oppGames = eloSnapshot[oppSymbol]?.games || 0;

      // Map result to eloEngine format
      const eloResult =
        gameWinner === "DRAW"
          ? "draw"
          : gameWinner === mySymbol
            ? "player1"
            : "player2";

      const eloChange = calculateEloChange(
        myElo,
        oppElo,
        eloResult,
        myGames,
        oppGames,
      );
      myNewElo = eloChange.player1NewElo;
      myEloDelta = eloChange.player1Delta;
      eloDeltaRef.current = myEloDelta;
    }

    // Atomic update to /users/{uid}
    const userRef = ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`);
    runTransaction(userRef, (current) => {
      const stats = current || {
        uid: user.uid,
        displayName: user.displayName || "Anonymous",
        photoURL: user.photoURL || null,
        elo: STARTING_ELO,
        coins: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        games: 0,
        inventory: [1],
        equippedSkin: 1,
        createdAt: Date.now(),
      };

      return {
        ...stats,
        uid: user.uid,
        displayName: user.displayName || stats.displayName || "Anonymous",
        photoURL: user.photoURL || stats.photoURL || null,
        elo: eloSnapshot ? myNewElo : stats.elo || STARTING_ELO,
        coins: (stats.coins || 0) + coinReward,
        wins: (stats.wins || 0) + (result === "wins" ? 1 : 0),
        losses: (stats.losses || 0) + (result === "losses" ? 1 : 0),
        draws: (stats.draws || 0) + (result === "draws" ? 1 : 0),
        games: (stats.games || 0) + 1,
        lastMatchTimestamp: Date.now(),
      };
    });

    // Also update denormalized leaderboard entry
    const leaderboardRef = ref(
      db,
      `artifacts/xoxoxo/public/data/leaderboard/${user.uid}`,
    );
    runTransaction(leaderboardRef, (current) => {
      const stats = current || {
        wins: 0,
        losses: 0,
        draws: 0,
        games: 0,
        elo: STARTING_ELO,
      };
      return {
        uid: user.uid,
        displayName: user.displayName || "Anonymous",
        photoURL: user.photoURL || null,
        elo: eloSnapshot ? myNewElo : stats.elo || STARTING_ELO,
        wins: (stats.wins || 0) + (result === "wins" ? 1 : 0),
        losses: (stats.losses || 0) + (result === "losses" ? 1 : 0),
        draws: (stats.draws || 0) + (result === "draws" ? 1 : 0),
        games: (stats.games || 0) + 1,
      };
    });
  }, [gameWinner, mySymbol, eloSnapshot, players]);

  // Reset ref when component mounts fresh
  useEffect(() => {
    hasRecorded.current = false;
    eloDeltaRef.current = null;
  }, []);

  return { eloDelta: eloDeltaRef.current };
}
