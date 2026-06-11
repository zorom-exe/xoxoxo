import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useProgression } from "../hooks/useProgression";
import SkinCard from "../components/SkinCard";
import SkinPreview from "../components/SkinPreview";
import LootboxSpinner from "../components/LootboxSpinner";
import MatrixRain from "../components/MatrixRain";
import GlitchText from "../components/GlitchText";
import { SKIN_RARITIES, LOOTBOX_COST } from "../data/cosmetics";
import { useAudio } from "../contexts/AudioContext";

/**
 * Configure — Skin gallery + lootbox page
 *
 * Two-panel layout:
 *   Left: Card-based gallery with rarity filter tabs
 *   Right: Live preview panel
 *
 * Top bar shows coin balance + "OPEN LOOTBOX" button
 */
const Configure = () => {
  const navigate = useNavigate();
  const {
    loading,
    coins,
    skinsWithStatus,
    equippedSkinId,
    selectSkin,
    openLootbox,
  } = useProgression();
  const { playSFX } = useAudio();

  const [selectedSkin, setSelectedSkin] = useState(null);
  const [rarityFilter, setRarityFilter] = useState("ALL");
  const [spinnerData, setSpinnerData] = useState(null); // { skin, isDuplicate, coinsReturned }
  const [isOpening, setIsOpening] = useState(false);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const isGuest = !authReady || !user || user.isAnonymous;

  // Filter skins by rarity
  const filteredSkins =
    rarityFilter === "ALL"
      ? skinsWithStatus
      : skinsWithStatus.filter(
          (s) =>
            s.rarity === rarityFilter ||
            (rarityFilter === "STARTER" && s.isDefault),
        );

  // Handle lootbox open
  const handleOpenLootbox = async () => {
    if (isOpening || coins < LOOTBOX_COST) {
      playSFX("ui_error");
      return;
    }
    playSFX("ui_click");
    setIsOpening(true);

    const result = await openLootbox();
    if (result) {
      setSpinnerData(result);
    } else {
      setIsOpening(false);
    }
  };

  const handleSpinnerClose = () => {
    setSpinnerData(null);
    setIsOpening(false);
  };

  // Find the full skin data for preview
  const previewSkin = selectedSkin
    ? skinsWithStatus.find((s) => s.id === selectedSkin)
    : skinsWithStatus.find((s) => s.id === equippedSkinId);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black text-green-500 font-mono">
        <MatrixRain color="#00FF41" />
        <div className="z-10 animate-pulse text-xl">LOADING...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-screen bg-black text-green-500 font-mono p-2 md:p-4 relative">
      <MatrixRain color="#00FF41" />

      <div className="z-10 w-full max-w-6xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-4 md:mb-6">
          <button
            onClick={() => {
              playSFX("ui_click");
              navigate("/");
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="text-sm md:text-xl hover:text-white transition-colors"
          >
            ← BACK
          </button>
          <h1 className="text-lg md:text-3xl font-bold tracking-tighter">
            <GlitchText text="ARMORY" hover={true} />
          </h1>
          <div className="w-10 md:w-16"></div>
        </div>

        {/* Guest gate */}
        {isGuest ? (
          <div className="bg-black/80 p-12 rounded-xl border border-red-500/30 backdrop-blur-sm text-center">
            <div className="text-4xl mb-4">🔒</div>
            <h2 className="text-xl font-bold text-red-500 mb-2">
              ACCESS DENIED
            </h2>
            <p className="text-sm opacity-60">
              Sign in with Google to access cosmetics and the lootbox system.
            </p>
          </div>
        ) : (
          <>
            {/* Coin Balance + Lootbox Button */}
            <div className="configure-top-bar">
              <div className="configure-coins">
                <span className="configure-coins-icon font-bold text-yellow-500">
                  [C]
                </span>
                <span className="configure-coins-value">{coins}</span>
                <span className="configure-coins-label">CREDITS</span>
              </div>

              <button
                onClick={handleOpenLootbox}
                onMouseEnter={() => playSFX("ui_hover")}
                disabled={isOpening}
                className="configure-lootbox-btn configure-lootbox-btn-active"
              >
                <span className="configure-lootbox-icon font-bold text-green-500">
                  [BOX]
                </span>
                <span>OPEN CASE</span>
                <span className="configure-lootbox-cost">
                  {LOOTBOX_COST} [C]
                </span>
              </button>
            </div>

            {/* Rarity Filter Tabs */}
            <div className="configure-filter-tabs">
              <button
                onClick={() => {
                  playSFX("ui_click");
                  setRarityFilter("ALL");
                }}
                onMouseEnter={() => playSFX("ui_hover")}
                className={`configure-filter-tab ${rarityFilter === "ALL" ? "configure-filter-tab-active" : ""}`}
              >
                ALL
              </button>
              {Object.entries(SKIN_RARITIES).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => {
                    playSFX("ui_click");
                    setRarityFilter(key);
                  }}
                  onMouseEnter={() => playSFX("ui_hover")}
                  className={`configure-filter-tab ${rarityFilter === key ? "configure-filter-tab-active" : ""}`}
                  style={
                    rarityFilter === key
                      ? { color: val.color, borderColor: val.color }
                      : {}
                  }
                >
                  {val.name}
                </button>
              ))}
            </div>

            {/* Two-panel layout */}
            <div className="configure-panels">
              {/* Left: Gallery Grid */}
              <div className="configure-gallery">
                {filteredSkins.map((skin) => (
                  <SkinCard
                    key={skin.id}
                    skin={skin}
                    owned={skin.owned}
                    equipped={skin.equipped}
                    selected={
                      selectedSkin === skin.id ||
                      (!selectedSkin && equippedSkinId === skin.id)
                    }
                    onClick={() => {
                      playSFX("ui_click");
                      setSelectedSkin(skin.id);
                    }}
                    onMouseEnter={() => playSFX("ui_hover")}
                    userPhotoURL={user?.photoURL}
                  />
                ))}
              </div>

              {/* Right: Preview Panel */}
              <div className="configure-preview">
                <SkinPreview
                  skin={previewSkin}
                  owned={previewSkin?.owned}
                  equipped={previewSkin?.equipped}
                  onEquip={(id) => {
                    playSFX("ui_click");
                    selectSkin(id);
                  }}
                  userPhotoURL={user?.photoURL}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Lootbox Spinner Overlay */}
      {spinnerData && (
        <LootboxSpinner
          winningSkin={spinnerData.skin}
          isDuplicate={spinnerData.isDuplicate}
          coinsReturned={spinnerData.coinsReturned}
          onClose={handleSpinnerClose}
          userPhotoURL={user?.photoURL}
        />
      )}
    </div>
  );
};

export default Configure;
