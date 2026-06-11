import { useState, useEffect, useRef } from "react";
import { db, auth } from "../firebase";
import {
  ref,
  onValue,
  runTransaction,
  set,
  onDisconnect,
  serverTimestamp,
  get,
} from "firebase/database";
import {
  hydrateBoard,
  hydrateGridWinners,
  checkWin,
  checkGameEnd,
  createEmptyBoard,
  calculateNextGrid,
} from "../utils/gameLogic";
import { useAudio } from "../contexts/AudioContext";

/**
 * useGameSync — Core game state synchronization with Firebase
 *
 * Now also reads eloSnapshot and matchType from the game node.
 */
export function useGameSync(gameId) {
  const { playSFX } = useAudio();
  const [board, setBoard] = useState(createEmptyBoard());
  const [turn, setTurn] = useState("X");
  const [nextGrid, setNextGrid] = useState(null);
  const [gridWinners, setGridWinners] = useState(Array(9).fill(null));
  const [gameWinner, setGameWinner] = useState(null);
  const [turnDeadline, setTurnDeadline] = useState(null);
  const [players, setPlayers] = useState(null);
  const [playerCosmetics, setPlayerCosmetics] = useState(null);
  const [mySymbol, setMySymbol] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [selection, setSelection] = useState(null);
  const [eloSnapshot, setEloSnapshot] = useState(null);
  const [matchType, setMatchType] = useState("ranked");

  // Auth listener
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Derive mySymbol from players and currentUser
  useEffect(() => {
    if (players && currentUser) {
      if (players.X === currentUser.uid) setMySymbol("X");
      else if (players.O === currentUser.uid) setMySymbol("O");
    }
  }, [players, currentUser]);

  // Main game sync listener
  useEffect(() => {
    if (!gameId) return;
    const gameRef = ref(db, `artifacts/xoxoxo/public/data/games/${gameId}`);
    const unsubscribe = onValue(gameRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setBoard(hydrateBoard(data.board));
        setTurn(data.turn || "X");
        setNextGrid(data.nextGrid === undefined ? null : data.nextGrid);
        setGridWinners(hydrateGridWinners(data.gridWinners));
        setGameWinner(data.gameWinner || null);
        const lastMove =
          typeof data.last_move_at === "number"
            ? data.last_move_at
            : Date.now();
        setTurnDeadline(lastMove + 45000);

        if (data.players) {
          setPlayers(data.players);
          if (auth.currentUser) {
            if (data.players.X === auth.currentUser.uid) setMySymbol("X");
            else if (data.players.O === auth.currentUser.uid) setMySymbol("O");
          }
        }

        if (data.cosmetics) {
          setPlayerCosmetics(data.cosmetics);
        }

        // Read ELO snapshot and match type
        if (data.eloSnapshot) {
          setEloSnapshot(data.eloSnapshot);
        }
        if (data.matchType) {
          setMatchType(data.matchType);
        }
      }
    });
    return () => unsubscribe();
  }, [gameId]);

  // Play sound when a subgrid is won
  const prevGridWinnersCount = useRef(null);
  useEffect(() => {
    const currentCount = gridWinners.filter((w) => w !== null).length;
    if (
      prevGridWinnersCount.current !== null &&
      currentCount > prevGridWinnersCount.current
    ) {
      // Check if game is NOT over yet (if it is over, game_win plays instead)
      if (!gameWinner) {
        playSFX("subgrid_win");
      }
    }
    prevGridWinnersCount.current = currentCount;
  }, [gridWinners, playSFX, gameWinner]);

  // Clear selection on turn change
  useEffect(() => {
    setSelection(null);
  }, [turn, gameId]);

  // Handle cell click (selection + confirmation)
  const handleCellClick = (gridIndex, cellIndex) => {
    if (!gameId || !mySymbol) return;
    if (gameWinner) return;

    // Invalid moves
    if (
      turn !== mySymbol ||
      (nextGrid !== null && nextGrid !== -1 && nextGrid !== gridIndex) ||
      board[gridIndex][cellIndex] !== null ||
      gridWinners[gridIndex]
    ) {
      playSFX("move_invalid");
      return;
    }

    if (
      selection &&
      selection.gridIndex === gridIndex &&
      selection.cellIndex === cellIndex
    ) {
      playSFX("move_place");
      confirmMove(gridIndex, cellIndex);
      setSelection(null);
    } else {
      playSFX("ui_click");
      setSelection({ gridIndex, cellIndex });
    }
  };

  // Confirm and submit move to Firebase
  const confirmMove = (gridIndex, cellIndex) => {
    const gameRef = ref(db, `artifacts/xoxoxo/public/data/games/${gameId}`);
    runTransaction(gameRef, (currentGame) => {
      let state = currentGame;
      if (!state) {
        state = {
          board: createEmptyBoard(),
          turn: "X",
          nextGrid: -1,
          gridWinners: Array(9).fill(null),
          turn_id: 0,
        };
      }
      const currentBoard = hydrateBoard(state.board);
      const currentTurn = state.turn || "X";
      const currentGridWinners = hydrateGridWinners(state.gridWinners);

      if (currentTurn !== mySymbol) return;
      if (currentBoard[gridIndex][cellIndex] !== null) return;

      const newSubGrid = [...currentBoard[gridIndex]];
      newSubGrid[cellIndex] = mySymbol;
      const newBoard = [...currentBoard];
      newBoard[gridIndex] = newSubGrid;

      let newGridWinners = [...currentGridWinners];
      const subgridWinner = checkWin(newSubGrid);
      if (subgridWinner) {
        newGridWinners[gridIndex] = subgridWinner;
      } else if (newSubGrid.every((c) => c !== null)) {
        newGridWinners[gridIndex] = "D";
      }

      let newGameWinner = state.gameWinner || null;
      let winReason = state.winReason || null;
      const gameEnd = checkGameEnd(newGridWinners);
      if (gameEnd.winner) {
        newGameWinner = gameEnd.winner;
        winReason = gameEnd.reason;
      }

      const nextNextGrid = calculateNextGrid(
        cellIndex,
        newGridWinners,
        newBoard,
      );

      return {
        ...state,
        board: newBoard,
        turn: mySymbol === "X" ? "O" : "X",
        gridWinners: newGridWinners,
        gameWinner: newGameWinner,
        winReason: winReason,
        nextGrid: nextNextGrid,
        turn_id: (state.turn_id || 0) + 1,
        last_move_at: serverTimestamp(),
      };
    });
  };

  // Handle Disconnects (Forfeit if disconnected during game)
  useEffect(() => {
    if (!gameId || !mySymbol || gameWinner) return;

    const gameRef = ref(db, `artifacts/xoxoxo/public/data/games/${gameId}`);
    const opponent = mySymbol === "X" ? "O" : "X";

    const onDisconnectRef = onDisconnect(gameRef);
    onDisconnectRef.update({
      gameWinner: opponent,
      winReason: "opponent_disconnected",
    });

    return () => {
      onDisconnectRef.cancel();
    };
  }, [gameId, mySymbol, gameWinner]);

  return {
    board,
    turn,
    nextGrid: nextGrid === -1 ? null : nextGrid,
    gridWinners,
    gameWinner,
    turnDeadline,
    players,
    playerCosmetics,
    mySymbol,
    currentUser,
    selection,
    eloSnapshot,
    matchType,
    handleCellClick,
    confirmMove,
  };
}
