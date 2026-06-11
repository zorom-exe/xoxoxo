import React from "react";
import { COSMETIC_TIERS } from "../data/cosmetics";

/**
 * CosmeticsGallery - Grid of all cosmetics with unlock status
 */
function CosmeticsGallery({
  subgridWins,
  selectedCosmeticId,
  onSelect,
  userPhotoURL,
}) {
  return (
    <div className="border border-green-800 p-6 rounded-xl bg-black">
      <h3 className="text-xl font-bold mb-4 border-b border-green-900 pb-2">
        Cosmetics
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {COSMETIC_TIERS.map((tier) => {
          const isUnlocked = subgridWins >= tier.requiredWins;
          const isSelected = selectedCosmeticId === tier.id;
          const isAvatar = tier.id === 7;

          return (
            <button
              key={tier.id}
              onClick={() => isUnlocked && onSelect(tier.id)}
              disabled={!isUnlocked}
              className={`
                                relative p-3 rounded-lg border-2 transition-all
                                ${isSelected ? "border-yellow-400 bg-yellow-500/10" : "border-green-800"}
                                ${isUnlocked ? "hover:border-green-400 cursor-pointer" : "opacity-40 cursor-not-allowed"}
                            `}
            >
              {/* Preview */}
              <div className="flex gap-1 justify-center items-center h-12">
                {isAvatar ? (
                  userPhotoURL ? (
                    <img
                      src={userPhotoURL}
                      alt="Avatar"
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-green-900 flex items-center justify-center text-xs font-bold">
                      [?]
                    </div>
                  )
                ) : (
                  <>
                    <img src={tier.X} alt="X" className="w-6 h-6" />
                    <img src={tier.O} alt="O" className="w-6 h-6" />
                  </>
                )}
              </div>

              {/* Label */}
              <div className="text-center mt-2">
                <div className="text-xs font-bold">{tier.name}</div>
                {!isUnlocked && (
                  <div className="text-[10px] text-yellow-500">
                    {tier.requiredWins} wins
                  </div>
                )}
              </div>

              {/* Selected indicator */}
              {isSelected && (
                <div className="absolute top-1 right-1 px-1 bg-yellow-400 rounded text-black text-[10px] font-bold">
                  EQUIPPED
                </div>
              )}

              {/* Lock overlay */}
              {!isUnlocked && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 rounded-lg">
                  <span className="text-xs font-bold text-red-500 tracking-widest">
                    [LOCKED]
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-xs opacity-50 text-center mt-4">
        Win subgrids to unlock new styles!
      </p>
    </div>
  );
}

export default CosmeticsGallery;
