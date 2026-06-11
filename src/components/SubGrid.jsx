import React from "react";

/**
 * SubGrid component - Renders a 3x3 grid within the Ultimate Tic-Tac-Toe board
 * Now supports dynamic cosmetic skins via cosmetics prop
 */
const SubGrid = ({
  gridIndex,
  cells,
  winner,
  isActive,
  onCellClick,
  selectedCellIndex,
  cosmetics, // { X: svgPath, O: svgPath, userPhotoURL: string|null }
}) => {
  // Default to basic X/O if no cosmetics provided
  const xIcon = cosmetics?.X;
  const oIcon = cosmetics?.O;
  const userPhoto = cosmetics?.userPhotoURL;

  // Styles for active/inactive states
  const containerClass = `
    grid grid-cols-3 gap-px p-0 bg-green-950 rounded-sm
    transition-all duration-300
    ${
      isActive && !winner
        ? "scale-[1.03] border-green-400 border-2 z-10 shadow-[0_0_15px_rgba(74,222,128,0.5)]"
        : "scale-100 border-green-800 border opacity-75"
    }
    relative overflow-hidden
  `;

  const renderIcon = (symbol, className) => {
    // Level 100: Use profile picture for both symbols
    if (!xIcon && !oIcon && userPhoto) {
      return (
        <img
          src={userPhoto}
          alt={symbol}
          className={`${className} rounded-full`}
        />
      );
    }

    if (symbol === "X" && xIcon) {
      return <img src={xIcon} alt="X" className={className} />;
    }
    if (symbol === "O" && oIcon) {
      return <img src={oIcon} alt="O" className={className} />;
    }
    return <span className={className}>{symbol}</span>; // Fallback
  };

  return (
    <div className={containerClass}>
      {/* Overlay for Winner/Draw */}
      {winner && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
          {winner === "D" ? (
            <span className="text-4xl text-blue-500 font-bold">D</span>
          ) : (
            renderIcon(
              winner,
              "w-2/3 h-2/3 object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]",
            )
          )}
        </div>
      )}

      {cells.map((cell, index) => {
        const isSelected = selectedCellIndex === index;

        return (
          <button
            key={index}
            className={`
            w-full aspect-square
            flex items-center justify-center
            bg-black
            transition-all duration-200
            ${!cell && isActive && !winner ? "hover:bg-green-900/50 cursor-pointer" : "cursor-default"}
            ${isSelected ? "bg-yellow-900/50 animate-pulse" : ""}
          `}
            onClick={() => isActive && !winner && onCellClick(gridIndex, index)}
            disabled={!!cell || !isActive || !!winner}
          >
            {cell ? renderIcon(cell, "w-3/4 h-3/4 object-contain") : null}
          </button>
        );
      })}
    </div>
  );
};

export default SubGrid;
