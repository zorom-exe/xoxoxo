import { useState, useEffect } from "react";
import { db } from "../firebase";
import { ref, update } from "firebase/database";

/**
 * Custom hook for managing the game timer
 * Handles countdown, auto-submit on timeout, and forfeit logic
 */
export function useGameTimer({
  gameId,
  turnDeadline,
  turn,
  mySymbol,
  gameWinner,
  selection,
  onTimeout,
}) {
  const [timeLeft, setTimeLeft] = useState(45);

  useEffect(() => {
    if (!turnDeadline || gameWinner) {
      if (gameWinner) setTimeLeft(0);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const delta = Math.ceil((turnDeadline - now) / 1000);
      setTimeLeft(delta >= 0 ? delta : 0);

      if (delta <= 0 && !gameWinner) {
        clearInterval(interval);
        onTimeout();
      }
    }, 250);

    return () => clearInterval(interval);
  }, [turnDeadline, turn, mySymbol, gameWinner, selection, onTimeout]);

  return timeLeft;
}

/**
 * Handle timeout: auto-confirm selection or forfeit
 */
export function handleTimeoutAction({
  gameId,
  mySymbol,
  selection,
  confirmMove,
  turn,
}) {
  const gameRef = ref(db, `artifacts/xoxoxo/public/data/games/${gameId}`);

  if (selection && turn === mySymbol) {
    // Auto-confirm the highlighted move
    confirmMove(selection.gridIndex, selection.cellIndex);
    return;
  }

  // No selection = forfeit. The winner is the player whose turn it IS NOT.
  const winner = turn === "X" ? "O" : "X";
  update(gameRef, {
    gameWinner: winner,
    winReason: "TIMEOUT",
  }).catch(console.error);
}
