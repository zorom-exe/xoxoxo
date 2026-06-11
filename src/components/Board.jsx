import React from "react";
import SubGrid from "./SubGrid";

const Board = ({
  board,
  onCellClick,
  nextGrid,
  gridWinners,
  selection,
  cosmetics,
}) => {
  return (
    <div className="grid grid-cols-3 gap-1.5 md:gap-2 p-1.5 md:p-2 bg-green-900/80 border-2 border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.2)] w-full h-full rounded-sm">
      {board.map((subGrid, gridIndex) => (
        <SubGrid
          key={gridIndex}
          gridIndex={gridIndex}
          cells={subGrid}
          onCellClick={onCellClick}
          isActive={
            !gridWinners[gridIndex] &&
            (nextGrid === null || nextGrid === gridIndex)
          }
          winner={gridWinners[gridIndex]}
          selectedCellIndex={
            selection?.gridIndex === gridIndex ? selection.cellIndex : null
          }
          cosmetics={cosmetics}
        />
      ))}
    </div>
  );
};

export default Board;
