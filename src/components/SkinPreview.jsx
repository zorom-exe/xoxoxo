import React from "react";
import { SKIN_RARITIES } from "../data/cosmetics";

/**
 * SkinPreview — Live preview panel for the selected skin
 *
 * Shows a mini 3×3 board with the skin applied, skin name, rarity,
 * themed colors, and an EQUIP/LOCKED button.
 */
function SkinPreview({ skin, owned, equipped, onEquip, userPhotoURL }) {
  if (!skin) {
    return (
      <div className="skin-preview-empty">
        <div className="skin-preview-empty-text">Select a skin to preview</div>
      </div>
    );
  }

  const rarity = skin.rarity ? SKIN_RARITIES[skin.rarity] : null;
  const rarityColor = rarity?.color || "#6B7280";
  const isAvatar = skin.id === 7;

  // Generate a sample mini board layout
  const sampleBoard = [
    ["X", null, "O"],
    [null, "X", null],
    ["O", null, "X"],
  ];

  return (
    <div
      className="skin-preview"
      style={{ "--preview-rarity-color": rarityColor }}
    >
      {/* Rarity header */}
      <div className="skin-preview-header">
        <span className="skin-preview-rarity" style={{ color: rarityColor }}>
          {rarity?.name || "Starter"}
        </span>
        <h3 className="skin-preview-name">{skin.name}</h3>
      </div>

      {/* Mini board preview */}
      <div className="skin-preview-board">
        {sampleBoard.flat().map((cell, i) => (
          <div key={i} className="skin-preview-cell">
            {cell &&
              (isAvatar ? (
                userPhotoURL ? (
                  <img
                    src={userPhotoURL}
                    alt=""
                    className="skin-preview-cell-avatar"
                  />
                ) : (
                  <span className="skin-preview-cell-fallback">{cell}</span>
                )
              ) : (
                <img
                  src={cell === "X" ? skin.X : skin.O}
                  alt={cell}
                  className="skin-preview-cell-img"
                />
              ))}
          </div>
        ))}
      </div>

      {/* Color scheme */}
      {skin.colors && (
        <div className="skin-preview-colors">
          <div className="skin-preview-color-swatch">
            <div
              className="skin-preview-color-block"
              style={{ background: skin.colors.xColor }}
            />
            <span>{skin.xLabel}</span>
          </div>
          <span className="skin-preview-vs">vs</span>
          <div className="skin-preview-color-swatch">
            <div
              className="skin-preview-color-block"
              style={{ background: skin.colors.oColor }}
            />
            <span>{skin.oLabel}</span>
          </div>
        </div>
      )}

      {/* Action button */}
      <div className="skin-preview-action">
        {equipped ? (
          <div className="skin-preview-equipped">✓ EQUIPPED</div>
        ) : owned ? (
          <button
            onClick={() => onEquip(skin.id)}
            className="skin-preview-equip-btn"
            style={{ borderColor: rarityColor }}
          >
            EQUIP
          </button>
        ) : (
          <div className="skin-preview-locked">🔒 OBTAIN FROM LOOTBOX</div>
        )}
      </div>
    </div>
  );
}

export default SkinPreview;
