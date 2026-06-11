import React from "react";
import { SKIN_RARITIES } from "../data/cosmetics";

/**
 * SkinCard — A single skin in the gallery grid
 *
 * Shows X/O preview, rarity badge with color-coded border glow,
 * EQUIPPED indicator, and lock state for unowned skins.
 */
function SkinCard({ skin, owned, equipped, selected, onClick, userPhotoURL }) {
  const rarity = skin.rarity ? SKIN_RARITIES[skin.rarity] : null;
  const rarityColor = rarity?.color || "#4B5563";
  const isAvatar = skin.id === 7;
  const isDefault = skin.isDefault;

  return (
    <button
      onClick={onClick}
      className={`skin-card ${selected ? "skin-card-selected" : ""} ${!owned ? "skin-card-locked" : ""}`}
      style={{
        "--card-rarity-color": rarityColor,
        borderColor: selected
          ? rarityColor
          : owned
            ? `${rarityColor}66`
            : "#1F2937",
      }}
    >
      {/* Rarity badge */}
      {rarity && (
        <div className="skin-card-rarity" style={{ color: rarityColor }}>
          {rarity.name}
        </div>
      )}
      {isDefault && (
        <div className="skin-card-rarity" style={{ color: "#6B7280" }}>
          Starter
        </div>
      )}

      {/* Equipped indicator */}
      {equipped && <div className="skin-card-equipped">EQUIPPED</div>}

      {/* Preview */}
      <div className="skin-card-preview">
        {isAvatar ? (
          userPhotoURL ? (
            <img src={userPhotoURL} alt="Avatar" className="skin-card-avatar" />
          ) : (
            <div className="w-10 h-10 rounded-full border-2 border-yellow-500 bg-green-900 flex items-center justify-center text-[10px] font-bold text-green-500">
              [AGENT]
            </div>
          )
        ) : (
          <div className="skin-card-icons">
            <img src={skin.X} alt="X" className="skin-card-icon" />
            <img src={skin.O} alt="O" className="skin-card-icon" />
          </div>
        )}
      </div>

      {/* Name */}
      <div className="skin-card-name">{skin.name}</div>

      {/* Color preview dots */}
      {skin.colors && (
        <div className="skin-card-colors">
          <div
            className="skin-card-color-dot"
            style={{ background: skin.colors.xColor }}
          />
          <div
            className="skin-card-color-dot"
            style={{ background: skin.colors.oColor }}
          />
        </div>
      )}

      {/* Lock overlay */}
      {!owned && (
        <div className="skin-card-lock-overlay">
          <span className="skin-card-lock-text">[ LOCKED ]</span>
        </div>
      )}
    </button>
  );
}

export default SkinCard;
