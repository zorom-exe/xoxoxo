import { useState, useEffect, useCallback } from "react";
import { db, auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, onValue, runTransaction, update } from "firebase/database";
import {
  getSkinById,
  rollLootbox,
  isDuplicate,
  getDuplicateValue,
  LOOTBOX_COST,
  SKINS,
} from "../data/cosmetics";

/**
 * useProgression — Firebase-backed player progression hook
 *
 * Reads from /users/{uid} and provides:
 *   - elo, coins, inventory, equippedSkin
 *   - selectSkin(id) — equip a skin
 *   - openLootbox() — spend coins, roll skin, handle duplicates
 *   - Real-time listeners for coin/inventory updates
 */
export function useProgression() {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState(undefined); // undefined = not yet resolved

  // Derived state
  const coins = userData?.coins || 0;
  const elo = userData?.elo || 1000;
  const inventory = userData?.inventory || [1]; // Everyone starts with Classic (id:1)
  const equippedSkinId = userData?.equippedSkin || 1;
  const equippedSkin = getSkinById(equippedSkinId);
  const wins = userData?.wins || 0;
  const losses = userData?.losses || 0;
  const draws = userData?.draws || 0;
  const games = userData?.games || 0;

  // Wait for Firebase Auth to resolve before doing anything
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Listen to /users/{uid} in real-time once auth resolves
  useEffect(() => {
    // Still waiting for auth to resolve
    if (authUser === undefined) return;

    const user = authUser;
    if (!user || user.isAnonymous) {
       
      setLoading(false);
      return;
    }

    const userRef = ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`);
    const unsubscribe = onValue(
      userRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          // Ensure inventory is always an array
          const inv = data.inventory
            ? Array.isArray(data.inventory)
              ? data.inventory
              : Object.values(data.inventory)
            : [1];
          setUserData({ ...data, inventory: inv });
        } else {
          // First-time user — initialize
          const initialData = {
            uid: user.uid,
            displayName: user.displayName || "Anonymous",
            photoURL: user.photoURL || null,
            elo: 1000,
            coins: 0,
            wins: 0,
            losses: 0,
            draws: 0,
            games: 0,
            inventory: [1], // Classic skin
            equippedSkin: 1,
            createdAt: Date.now(),
          };
          // Write initial data
          update(
            ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`),
            initialData,
          );
          setUserData(initialData);
        }
        setLoading(false);
      },
      (error) => {
        console.error("Firebase read error in useProgression:", error);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [authUser]);

  // Select/equip a skin (must be in inventory)
  const selectSkin = useCallback(
    (skinId) => {
      const user = auth.currentUser;
      if (!user || user.isAnonymous) return;
      if (!inventory.includes(skinId)) return;

      update(ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`), {
        equippedSkin: skinId,
      });
    },
    [inventory],
  );

  // Open a lootbox — returns { skin, isDuplicate, coinsReturned } or null on failure
  const openLootbox = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || user.isAnonymous) return null;
    if (coins < LOOTBOX_COST) return null;

    // Roll the skin first (client-side RNG — acceptable for a casual game)
    const rolledSkin = rollLootbox();
    const userRef = ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`);

    return new Promise((resolve) => {
      runTransaction(userRef, (current) => {
        if (!current) return current;
        if ((current.coins || 0) < LOOTBOX_COST) return; // Abort — not enough coins

        const currentInv = current.inventory
          ? Array.isArray(current.inventory)
            ? current.inventory
            : Object.values(current.inventory)
          : [1];

        const dup = isDuplicate(rolledSkin.id, currentInv);
        const dupCoins = dup ? getDuplicateValue(rolledSkin) : 0;

        return {
          ...current,
          coins: (current.coins || 0) - LOOTBOX_COST + dupCoins,
          inventory: dup ? currentInv : [...currentInv, rolledSkin.id],
        };
      })
        .then((result) => {
          if (result.committed) {
            const currentInv = inventory;
            const dup = isDuplicate(rolledSkin.id, currentInv);
            resolve({
              skin: rolledSkin,
              isDuplicate: dup,
              coinsReturned: dup ? getDuplicateValue(rolledSkin) : 0,
            });
          } else {
            resolve(null);
          }
        })
        .catch(() => resolve(null));
    });
  }, [coins, inventory]);

  // One-time bonus for checking credits
  const claimCreditsBonus = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || user.isAnonymous) return false;

    const userRef = ref(db, `artifacts/xoxoxo/public/data/users/${user.uid}`);
    let success = false;

    await runTransaction(userRef, (current) => {
      if (!current) return current;
      if (current.hasClaimedCredits) return; // Abort if already claimed

      success = true;
      return {
        ...current,
        hasClaimedCredits: true,
        coins: (current.coins || 0) + 100,
      };
    });

    return success;
  }, []);

  // Get all skins with ownership status
  const skinsWithStatus = SKINS.map((skin) => ({
    ...skin,
    owned: inventory.includes(skin.id),
    equipped: equippedSkinId === skin.id,
  }));

  return {
    loading,
    userData,
    elo,
    coins,
    inventory,
    equippedSkinId,
    equippedSkin,
    wins,
    losses,
    draws,
    games,
    selectSkin,
    openLootbox,
    claimCreditsBonus,
    skinsWithStatus,
  };
}
