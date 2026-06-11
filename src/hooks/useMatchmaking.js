import { useState, useEffect } from "react";
import { db, auth, signInWithPopup, googleProvider } from "../firebase";
import { signInAnonymously } from "firebase/auth";
import {
  ref,
  set,
  update,
  onValue,
  remove,
  onDisconnect,
  serverTimestamp,
  get,
} from "firebase/database";
import { STARTING_ELO } from "../utils/eloEngine";
import { useAudio } from "../contexts/AudioContext";

/**
 * useMatchmaking — Lobby matchmaking with ELO snapshot
 *
 * On match creation, snapshots both players' ELO and games count
 * into the game node so ELO can be calculated at game end.
 */
export function useMatchmaking(navigate) {
  const { playSFX } = useAudio();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);
  const [debugMsg, setDebugMsg] = useState("");
  const [user, setUser] = useState(null);
  const [unsubscribeMyEntry, setUnsubscribeMyEntry] = useState(null);
  const [unsubscribeLobby, setUnsubscribeLobby] = useState(null);

  useEffect(() => {
    setUser(auth.currentUser);
  }, []);

  // Cleanup listeners (separated to prevent one from killing the other on state update)
  useEffect(() => {
    return () => {
      if (unsubscribeMyEntry) unsubscribeMyEntry();
    };
  }, [unsubscribeMyEntry]);

  useEffect(() => {
    return () => {
      if (unsubscribeLobby) unsubscribeLobby();
    };
  }, [unsubscribeLobby]);

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setUser(auth.currentUser);
    } catch (e) {
      setError(e.message);
    }
  };

  /**
   * Fetch a player's ELO and games count from /users/{uid}
   */
  const fetchPlayerElo = async (uid) => {
    try {
      const snapshot = await get(
        ref(db, `artifacts/xoxoxo/public/data/users/${uid}`),
      );
      const data = snapshot.val();
      return {
        elo: data?.elo || STARTING_ELO,
        games: data?.games || 0,
      };
    } catch {
      return { elo: STARTING_ELO, games: 0 };
    }
  };

  const findMatch = async () => {
    let currentUser = auth.currentUser;

    // Auth check (auto-login guest if needed)
    if (!currentUser) {
      try {
        setDebugMsg("Authenticating...");
        const cred = await signInAnonymously(auth);
        currentUser = cred.user;
        setUser(currentUser);
      } catch (e) {
        setError("Auth failed: " + e.message);
        return;
      }
    }

    setStatus("finding");
    setError(null);
    setDebugMsg("Initializing...");

    if (unsubscribeMyEntry) {
      unsubscribeMyEntry();
      setUnsubscribeMyEntry(null);
    }
    if (unsubscribeLobby) {
      unsubscribeLobby();
      setUnsubscribeLobby(null);
    }

    try {
      // Get my equipped skin from Firebase (or default to 1)
      let myCosmeticId = 1;
      try {
        const userSnap = await get(
          ref(
            db,
            `artifacts/xoxoxo/public/data/users/${currentUser.uid}/equippedSkin`,
          ),
        );
        myCosmeticId = userSnap.val() || 1;
      } catch {
        /* default */
      }

      const myRef = ref(
        db,
        `artifacts/xoxoxo/public/data/lobby/${currentUser.uid}`,
      );

      await onDisconnect(myRef).remove();
      await set(myRef, {
        joined_at: Date.now(),
        status: "waiting",
        cosmeticId: myCosmeticId,
        photoURL: currentUser.photoURL || null,
      });
      setDebugMsg("Joined Lobby. Waiting...");

      // Listen for match assignment on my entry
      const myUnsub = onValue(myRef, (snapshot) => {
        const data = snapshot.val();
        if (data?.gameId) {
          playSFX("match_found");
          setDebugMsg("Match Found! Joining...");
          myUnsub();
          remove(myRef);
          onDisconnect(myRef).cancel();
          navigate(`/game/${data.gameId}`);
        }
      });
      setUnsubscribeMyEntry(() => myUnsub);

      // Search for opponents
      const lobbyRef = ref(db, "artifacts/xoxoxo/public/data/lobby");
      const lobbyUnsub = onValue(
        lobbyRef,
        async (snapshot) => {
          const data = snapshot.val();
          if (!data) return;
          const players = Object.keys(data);
          const opponentUid = players.find(
            (uid) => uid !== currentUser.uid && data[uid].status === "waiting",
          );

          if (opponentUid && currentUser.uid < opponentUid) {
            setDebugMsg(`Found opponent. Creating Game...`);
            // Randomize who gets X and O
            const playersList = [currentUser.uid, opponentUid];
            const isP1X = Math.random() < 0.5;
            const pX = isP1X ? playersList[0] : playersList[1];
            const pO = isP1X ? playersList[1] : playersList[0];

            const gameId = `${playersList.sort().join("_")}_${Date.now()}`;
            lobbyUnsub();
            setUnsubscribeLobby(null);

            const pXCosmetic = data[pX]?.cosmeticId || 1;
            const pOCosmetic = data[pO]?.cosmeticId || 1;

            // Fetch ELO snapshots for both players
            const [pXElo, pOElo] = await Promise.all([
              fetchPlayerElo(pX),
              fetchPlayerElo(pO),
            ]);

            const updates = {};
            updates[`artifacts/xoxoxo/public/data/lobby/${pX}`] = {
              gameId,
              symbol: "X",
            };
            updates[`artifacts/xoxoxo/public/data/lobby/${pO}`] = {
              gameId,
              symbol: "O",
            };
            updates[`artifacts/xoxoxo/public/data/games/${gameId}`] = {
              turn: "X",
              last_move_at: serverTimestamp(),
              nextGrid: -1,
              gameWinner: null,
              players: { X: pX, O: pO },
              cosmetics: {
                X: { id: pXCosmetic, photoURL: data[pX]?.photoURL || null },
                O: { id: pOCosmetic, photoURL: data[pO]?.photoURL || null },
              },
              eloSnapshot: {
                X: pXElo,
                O: pOElo,
              },
              matchType: "ranked",
            };
            update(ref(db), updates).catch((err) => {
              setError("Matchmaking write failed");
            });
          } else if (opponentUid) {
            setDebugMsg(`Found opponent. Waiting for them to host...`);
          } else {
            setDebugMsg(`Joined Lobby. Waiting...`);
          }
        },
        (error) => {
          setError(error.message);
        },
      );
      setUnsubscribeLobby(() => lobbyUnsub);
    } catch (err) {
      console.error(err);
      setError("Error: " + err.message);
      setStatus("idle");
    }
  };

  return { status, error, debugMsg, user, findMatch, handleGoogleLogin };
}
