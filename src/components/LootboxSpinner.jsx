import React, { useState, useEffect, useRef } from "react";
import {
  SKIN_RARITIES,
  generateSpinnerStrip,
  getSkinById,
} from "../data/cosmetics";
import { useAudio } from "../contexts/AudioContext";

/**
 * LootboxSpinner — CS:GO-style case opening animation
 *
 * Shows a horizontal strip of skin cards that spins with deceleration,
 * landing on the pre-rolled winning skin. Rarity-colored borders,
 * pulse effects as the needle passes each item, and a reveal overlay.
 */
function LootboxSpinner({
  winningSkin,
  onComplete,
  onClose,
  isDuplicate,
  coinsReturned,
  userPhotoURL,
}) {
  const { playSFX } = useAudio();
  const [phase, setPhase] = useState("ready"); // ready | spinning | reveal
  const [offset, setOffset] = useState(0);
  const stripRef = useRef(null);
  const animRef = useRef(null);
  const [stripData, setStripData] = useState(null);
  const lastTickRef = useRef(0);

  // Generate the strip on mount
  useEffect(() => {
    if (winningSkin) {
      const data = generateSpinnerStrip(winningSkin);
      setStripData(data);
    }
  }, [winningSkin]);

  // Start the spin
  const startSpin = () => {
    if (!stripData) return;
    setPhase("spinning");

    const cardWidth = 120; // px per card
    const gap = 8;
    const totalWidth = cardWidth + gap;
    // Target: center the winning card under the needle
    const wrapperWidth = stripRef.current
      ? stripRef.current.parentElement.clientWidth
      : window.innerWidth;
    const targetOffset =
      stripData.winIndex * totalWidth + cardWidth / 2 - wrapperWidth / 2;
    // Add some randomness within the card width for visual variety
    const randomOffset = (Math.random() - 0.5) * (cardWidth * 0.4);
    const finalOffset = targetOffset + randomOffset;

    const duration = 4000; // 4 seconds
    const startTime = Date.now();
    const startOffset = 0;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Cubic ease-out for natural deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentOffset = startOffset + (finalOffset - startOffset) * eased;
      setOffset(currentOffset);

      // Play tick sound when passing a card (128px is card + gap width)
      const currentTick = Math.floor(currentOffset / 128);
      if (currentTick > lastTickRef.current) {
        playSFX("case_spin");
        lastTickRef.current = currentTick;
      }

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        // Reveal phase
        setTimeout(() => {
          setPhase("reveal");
          if (isDuplicate) {
            playSFX("case_duplicate");
          } else {
            playSFX("case_reveal");
          }
        }, 400);
      }
    };

    animRef.current = requestAnimationFrame(animate);
  };

  // Auto-start spin after a short delay
  useEffect(() => {
    if (stripData && phase === "ready") {
      const timer = setTimeout(startSpin, 600);
      return () => clearTimeout(timer);
    }
  }, [stripData]);

  // Cleanup animation on unmount
  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  if (!stripData || !winningSkin) return null;

  const rarity = winningSkin.rarity ? SKIN_RARITIES[winningSkin.rarity] : null;
  const rarityColor = rarity?.color || "#9CA3AF";
  const isAvatar = winningSkin.id === 7;

  return (
    <div className="lootbox-overlay">
      <div className="lootbox-container">
        {/* Title */}
        <div className="lootbox-title">
          {phase === "reveal" ? "" : "[ OPENING CASE ]"}
        </div>

        {/* Spinner Area */}
        {phase !== "reveal" && (
          <div className="lootbox-spinner-wrapper">
            {/* Center needle */}
            <div className="lootbox-needle" />

            {/* Scrolling strip */}
            <div
              className="lootbox-strip"
              ref={stripRef}
              style={{ transform: `translateX(-${offset}px)` }}
            >
              {stripData.strip.map((skin, i) => {
                const skinRarity = skin.rarity
                  ? SKIN_RARITIES[skin.rarity]
                  : null;
                const borderColor = skinRarity?.color || "#4B5563";
                const isWinItem = i === stripData.winIndex;

                return (
                  <div
                    key={i}
                    className="lootbox-card"
                    style={{
                      borderColor: borderColor,
                      boxShadow: `0 0 8px ${borderColor}44`,
                    }}
                  >
                    <div className="lootbox-card-preview">
                      {skin.id === 7 ? (
                        <div className="flex items-center justify-center w-full h-full text-xs font-bold text-green-500">
                          [AGENT]
                        </div>
                      ) : (
                        <>
                          <img
                            src={skin.X}
                            alt=""
                            className="lootbox-card-img"
                          />
                          <img
                            src={skin.O}
                            alt=""
                            className="lootbox-card-img"
                          />
                        </>
                      )}
                    </div>
                    <div
                      className="lootbox-card-name"
                      style={{ color: borderColor }}
                    >
                      {skin.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Reveal Phase */}
        {phase === "reveal" && (
          <div
            className="lootbox-reveal"
            style={{ "--rarity-color": rarityColor }}
          >
            <div
              className="lootbox-reveal-glow"
              style={{
                background: `radial-gradient(circle, ${rarityColor}33 0%, transparent 70%)`,
              }}
            />

            <div
              className="lootbox-reveal-card"
              style={{ borderColor: rarityColor }}
            >
              <div
                className="lootbox-reveal-rarity"
                style={{ color: rarityColor }}
              >
                {rarity?.name || "Default"}
              </div>

              <div className="lootbox-reveal-preview">
                {isAvatar ? (
                  userPhotoURL ? (
                    <img
                      src={userPhotoURL}
                      alt="Avatar"
                      className="lootbox-reveal-avatar"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full border-2 border-yellow-500 bg-green-900 flex items-center justify-center text-xs font-bold">
                      [AGENT]
                    </div>
                  )
                ) : (
                  <div className="lootbox-reveal-skins">
                    <img
                      src={winningSkin.X}
                      alt="X"
                      className="lootbox-reveal-img"
                    />
                    <img
                      src={winningSkin.O}
                      alt="O"
                      className="lootbox-reveal-img"
                    />
                  </div>
                )}
              </div>

              <div className="lootbox-reveal-name">{winningSkin.name}</div>

              {isDuplicate && (
                <div className="lootbox-duplicate">
                  <span className="lootbox-duplicate-label">DUPLICATE</span>
                  <span className="lootbox-duplicate-coins">
                    +{coinsReturned} COINS
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                playSFX("ui_click");
                onClose();
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="lootbox-close-btn"
            >
              [ CONTINUE ]
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default LootboxSpinner;
