/**
 * Game Logic Utilities
 * Extracted from Game.jsx for reusability and maintainability
 */

// Win patterns for tic-tac-toe (rows, columns, diagonals)
export const WIN_PATTERNS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8], // Rows
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8], // Columns
  [0, 4, 8],
  [2, 4, 6], // Diagonals
];

/**
 * Check if a player has won in the given cells array
 * @param {Array} cells - Array of 9 cells (null, 'X', or 'O')
 * @returns {string|null} - Winner symbol or null
 */
export const checkWin = (cells) => {
  if (!cells) return null;
  for (let pattern of WIN_PATTERNS) {
    const [a, b, c] = pattern;
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return cells[a];
    }
  }
  return null;
};

/**
 * Create an empty 9x9 Ultimate Tic-Tac-Toe board
 * @returns {Array} - 9 subgrids, each with 9 cells
 */
export const createEmptyBoard = () =>
  Array.from({ length: 9 }, () => Array(9).fill(null));

/**
 * Hydrate board data from Firebase (handles missing/null values)
 * @param {Array} remoteBoard - Board data from Firebase
 * @returns {Array} - Properly formatted board array
 */
export const hydrateBoard = (remoteBoard) => {
  if (!remoteBoard) return createEmptyBoard();
  return Array.from({ length: 9 }, (_, i) => {
    const row = remoteBoard[i];
    if (!row) return Array(9).fill(null);
    return Array.from({ length: 9 }, (_, j) => row[j] || null);
  });
};

/**
 * Hydrate gridWinners array from Firebase
 * @param {Array} remoteGridWinners - Grid winners from Firebase
 * @returns {Array} - Array of 9 (null, 'X', 'O', or 'D')
 */
export const hydrateGridWinners = (remoteGridWinners) => {
  if (!remoteGridWinners) return Array(9).fill(null);
  return Array.from({ length: 9 }, (_, i) => remoteGridWinners[i] || null);
};

/**
 * Calculate the next required grid based on the cell played
 * @param {number} cellIndex - The cell index that was played
 * @param {Array} gridWinners - Current grid winners state
 * @param {Array} board - Current board state
 * @returns {number} - Next grid index, or -1 for free play
 */
export const calculateNextGrid = (cellIndex, gridWinners, board) => {
  const targetGridStatus = gridWinners[cellIndex];
  const targetGridFull =
    board[cellIndex] && board[cellIndex].every((c) => c !== null);
  if (targetGridStatus || targetGridFull) {
    return -1; // Free play
  }
  return cellIndex;
};

/**
 * Check for game end conditions
 * @param {Array} gridWinners - Array of 9 grid results (null, 'X', 'O', 'D')
 * @returns {{ winner: string|null, reason: string|null }}
 *
 * Win conditions (in priority order):
 * 1. CONQUEST: Three subgrids in a row
 * 2. MAJORITY: All 9 subgrids resolved, player with most wins
 * 3. DRAW: All 9 subgrids resolved, equal wins
 */
export const checkGameEnd = (gridWinners) => {
  // 1. Check for 3-in-a-row conquest
  const conquestWinner = checkWin(gridWinners);
  if (conquestWinner) {
    return { winner: conquestWinner, reason: "CONQUEST" };
  }

  // 2. Check if all subgrids are resolved
  const allResolved = gridWinners.every((g) => g !== null);
  if (!allResolved) {
    return { winner: null, reason: null };
  }

  // 3. Count wins for each player (excluding draws)
  const xWins = gridWinners.filter((g) => g === "X").length;
  const oWins = gridWinners.filter((g) => g === "O").length;

  if (xWins > oWins) {
    return { winner: "X", reason: "MAJORITY" };
  } else if (oWins > xWins) {
    return { winner: "O", reason: "MAJORITY" };
  } else {
    return { winner: "DRAW", reason: "TIE" };
  }
};
