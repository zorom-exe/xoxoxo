import { useEffect, useRef } from "react";
import { db, auth } from "../firebase";
import { ref, runTransaction } from "firebase/database";
import { COINS_PER_INTERVAL, COIN_INTERVAL_SECONDS } from "../data/cosmetics";

/**
 * usePlaytimeCredits — Awards passive coins to the player during an active game
 */
export function usePlaytimeCredits({ gameWinner }) {
  const user = auth.currentUser;
  const intervalRef = useRef(null);

  useEffect(() => {
    // Stop rewarding if the game is over or user is guest
    if (gameWinner || !user || user.isAnonymous) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      const userRef = ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`);
      runTransaction(userRef, (current) => {
        if (!current) return current;
        return {
          ...current,
          coins: (current.coins || 0) + COINS_PER_INTERVAL,
        };
      }).catch(console.error);
    }, COIN_INTERVAL_SECONDS * 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [gameWinner, user]);
}
