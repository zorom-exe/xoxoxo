import { useState, useEffect, useCallback } from "react";
import { db, auth } from "../firebase";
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
 * usePrivateLobby — Private 1v1 lobby with invite codes
 *
 * Allows:
 *   - Creating a lobby → generates 6-char alphanumeric code
 *   - Joining a lobby by code → validates + creates the game
 *   - Auto-redirect when opponent joins
 *   - Cleanup on disconnect/cancel
 */

function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No I/1/O/0 to avoid confusion
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function usePrivateLobby(navigate) {
  const { playSFX } = useAudio();
  const [lobbyCode, setLobbyCode] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | hosting | joining | matched
  const [error, setError] = useState(null);

  // ── Create a private lobby ───────────────────────────────────
  const createLobby = useCallback(async () => {
    let user = auth.currentUser;
    if (!user) {
      try {
        const cred = await signInAnonymously(auth);
        user = cred.user;
      } catch (e) {
        setError("Auth failed: " + e.message);
        return;
      }
    }

    setError(null);
    setStatus("hosting");

    const code = generateCode();
    setLobbyCode(code);

    // Fetch user data for ELO
    let elo = STARTING_ELO;
    let games = 0;
    let cosmeticId = 1;
    try {
      const snap = await get(
        ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`),
      );
      const data = snap.val();
      if (data) {
        elo = data.elo || STARTING_ELO;
        games = data.games || 0;
        cosmeticId = data.equippedSkin || 1;
      }
    } catch {
      /* defaults */
    }

    const lobbyRef = ref(
      db,
      `artifacts/xoxoxo/public/data/private_lobbies/${code}`,
    );

    try {
      await set(lobbyRef, {
        code,
        hostUid: user.uid,
        hostCosmeticId: cosmeticId,
        hostPhotoURL: user.photoURL || null,
        hostDisplayName: user.displayName || "Anonymous",
        hostElo: elo,
        hostGames: games,
        guestUid: null,
        gameId: null,
        createdAt: Date.now(),
        status: "waiting",
      });

      // Auto-cleanup on disconnect
      await onDisconnect(lobbyRef).remove();

      // Listen for guest joining → create game
      const unsubscribe = onValue(lobbyRef, async (snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        if (data.gameId) {
          playSFX("match_found");
          unsubscribe();
          onDisconnect(lobbyRef).cancel();
          setStatus("matched");
          navigate(`/game/${data.gameId}`);
          return;
        }

        // If a guest joined, host creates the game
        if (
          data.guestUid &&
          data.status === "guest_joined" &&
          user.uid === data.hostUid
        ) {
          // Fetch guest ELO
          let guestElo = STARTING_ELO;
          let guestGames = 0;
          let guestCosmeticId = 1;
          let guestPhotoURL = null;
          try {
            const gSnap = await get(
              ref(db, `artifacts/xoxoxo/public/data/users/${data.guestUid}`),
            );
            const gData = gSnap.val();
            if (gData) {
              guestElo = gData.elo || STARTING_ELO;
              guestGames = gData.games || 0;
              guestCosmeticId = gData.equippedSkin || 1;
              guestPhotoURL = gData.photoURL || null;
            }
          } catch {
            /* defaults */
          }

          // Coin toss for X/O
          const isHostX = Math.random() < 0.5;
          const pX = isHostX ? data.hostUid : data.guestUid;
          const pO = isHostX ? data.guestUid : data.hostUid;

          const pXCosmetic = isHostX ? data.hostCosmeticId : guestCosmeticId;
          const pOCosmetic = isHostX ? guestCosmeticId : data.hostCosmeticId;
          const pXPhoto = isHostX ? data.hostPhotoURL : guestPhotoURL;
          const pOPhoto = isHostX ? guestPhotoURL : data.hostPhotoURL;
          const pXElo = isHostX
            ? { elo: data.hostElo, games: data.hostGames }
            : { elo: guestElo, games: guestGames };
          const pOElo = isHostX
            ? { elo: guestElo, games: guestGames }
            : { elo: data.hostElo, games: data.hostGames };

          const gameId = `private_${code}_${Date.now()}`;

          const updates = {};
          updates[`artifacts/xoxoxo/public/data/games/${gameId}`] = {
            turn: "X",
            last_move_at: serverTimestamp(),
            nextGrid: -1,
            gameWinner: null,
            players: { X: pX, O: pO },
            cosmetics: {
              X: { id: pXCosmetic, photoURL: pXPhoto },
              O: { id: pOCosmetic, photoURL: pOPhoto },
            },
            eloSnapshot: { X: pXElo, O: pOElo },
            matchType: "private_ranked",
            lobbyCode: code,
          };
          updates[
            `artifacts/xoxoxo/public/data/private_lobbies/${code}/gameId`
          ] = gameId;
          updates[
            `artifacts/xoxoxo/public/data/private_lobbies/${code}/status`
          ] = "in_game";

          await update(ref(db), updates);
        }
      });
    } catch (err) {
      setError("Failed to create lobby: " + err.message);
      setStatus("idle");
    }
  }, [navigate]);

  // ── Join an existing private lobby ────────────────────────────
  const joinLobby = useCallback(
    async (code) => {
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await signInAnonymously(auth);
          user = cred.user;
        } catch (e) {
          setError("Auth failed: " + e.message);
          return;
        }
      }

      setError(null);
      setStatus("joining");
      setLobbyCode(code.toUpperCase());

      const upperCode = code.toUpperCase();
      const lobbyRef = ref(
        db,
        `artifacts/xoxoxo/public/data/private_lobbies/${upperCode}`,
      );

      try {
        const snapshot = await get(lobbyRef);
        const data = snapshot.val();

        if (!data) {
          setError("Lobby not found. Check your code.");
          setStatus("idle");
          return;
        }

        if (data.status !== "waiting") {
          setError("This lobby is no longer available.");
          setStatus("idle");
          return;
        }

        if (data.hostUid === user.uid) {
          setError("You can't join your own lobby.");
          setStatus("idle");
          return;
        }

        // Write guest info and wait for host to create game
        await update(lobbyRef, {
          guestUid: user.uid,
          status: "guest_joined",
        });

        const unsubscribe = onValue(lobbyRef, (snap) => {
          const lobbyData = snap.val();
          if (lobbyData?.gameId) {
            playSFX("match_found");
            unsubscribe();
            setStatus("matched");
            navigate(`/game/${lobbyData.gameId}`);
          }
        });
      } catch (err) {
        setError("Failed to join lobby: " + err.message);
        setStatus("idle");
      }
    },
    [navigate],
  );

  // ── Cancel/cleanup ───────────────────────────────────────────
  const cancelLobby = useCallback(async () => {
    if (lobbyCode) {
      try {
        await remove(
          ref(db, `artifacts/xoxoxo/public/data/private_lobbies/${lobbyCode}`),
        );
      } catch {
        /* ignore */
      }
    }
    setLobbyCode(null);
    setStatus("idle");
    setError(null);
  }, [lobbyCode]);

  return {
    lobbyCode,
    status,
    error,
    createLobby,
    joinLobby,
    cancelLobby,
  };
}
