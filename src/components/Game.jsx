import React, { useCallback, useMemo, useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Board from "./Board";
import MatrixRain from "./MatrixRain";
import GlitchText from "./GlitchText";
import { useGameSync } from "../hooks/useGameSync";
import { useGameTimer, handleTimeoutAction } from "../hooks/useGameTimer";
import { useLocalStats } from "../hooks/useLocalStats";
import { usePlaytimeCredits } from "../hooks/usePlaytimeCredits";
import { getSkinById } from "../data/cosmetics";
import { getEloTier, STARTING_ELO } from "../utils/eloEngine";
import { calculateEloChange } from "../utils/eloEngine";
import {
  COINS_PER_WIN,
  COINS_PER_DRAW,
  COINS_PER_LOSS,
} from "../data/cosmetics";
import { useAudio } from "../contexts/AudioContext";

/**
 * Game Component - Main game view
 *
 * Now displays ELO delta and coin rewards on the game-over overlay.
 */
function Game() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { setGameMode, playSFX } = useAudio();

  // Core game state from Firebase
  const {
    board,
    turn,
    nextGrid,
    gridWinners,
    gameWinner,
    turnDeadline,
    players,
    playerCosmetics,
    mySymbol,
    selection,
    eloSnapshot,
    matchType,
    handleCellClick,
    confirmMove,
  } = useGameSync(gameId);

  // Local stats tracking (ELO + coins)
  const { eloDelta } = useLocalStats({
    gameId,
    gameWinner,
    mySymbol,
    eloSnapshot,
    players,
  });

  // Playtime credits
  usePlaytimeCredits({ gameWinner });

  // Compute ELO delta for display (since the ref might not update in render)
  const [displayEloDelta, setDisplayEloDelta] = useState(null);
  const [displayCoins, setDisplayCoins] = useState(null);

  // Toggle Game Mode Audio (speed up + pitch shift)
  useEffect(() => {
    setGameMode(true);
    return () => setGameMode(false);
  }, [setGameMode]);

  useEffect(() => {
    if (gameWinner && mySymbol && eloSnapshot) {
      const myElo = eloSnapshot[mySymbol]?.elo || STARTING_ELO;
      const oppSymbol = mySymbol === "X" ? "O" : "X";
      const oppElo = eloSnapshot[oppSymbol]?.elo || STARTING_ELO;
      const myGames = eloSnapshot[mySymbol]?.games || 0;
      const oppGames = eloSnapshot[oppSymbol]?.games || 0;

      const eloResult =
        gameWinner === "DRAW"
          ? "draw"
          : gameWinner === mySymbol
            ? "player1"
            : "player2";
      const change = calculateEloChange(
        myElo,
        oppElo,
        eloResult,
        myGames,
        oppGames,
      );
      setDisplayEloDelta(change.player1Delta);

      const result =
        gameWinner === mySymbol
          ? "wins"
          : gameWinner === "DRAW"
            ? "draws"
            : "losses";
      const coins =
        result === "wins"
          ? COINS_PER_WIN
          : result === "draws"
            ? COINS_PER_DRAW
            : COINS_PER_LOSS;
      setDisplayCoins(coins);

      // Play game over SFX
      if (result === "wins") {
        playSFX("game_win");
      } else if (result === "losses") {
        playSFX("game_loss");
      }
    }
  }, [gameWinner, mySymbol, eloSnapshot]);

  // Build cosmetics object from Firebase player cosmetics
  const cosmetics = useMemo(() => {
    if (!playerCosmetics) return null;

    const xCosmetic = getSkinById(playerCosmetics.X?.id || 1);
    const oCosmetic = getSkinById(playerCosmetics.O?.id || 1);

    return {
      X: xCosmetic?.id === 7 ? playerCosmetics.X?.photoURL : xCosmetic?.X,
      O: oCosmetic?.id === 7 ? playerCosmetics.O?.photoURL : oCosmetic?.O,
    };
  }, [playerCosmetics]);

  // Rain colors based on MY cosmetic and symbol
  const rainColors = useMemo(() => {
    if (!mySymbol || !playerCosmetics)
      return { color: "#00FF00", rainColor: "#00FF0044", bgColor: "#000000" };
    const myCosmetic = getSkinById(playerCosmetics[mySymbol]?.id || 1);
    const c = myCosmetic?.colors;
    if (!c)
      return { color: "#00FF00", rainColor: "#00FF0044", bgColor: "#000000" };
    return mySymbol === "X"
      ? { color: c.xColor, rainColor: c.xRain, bgColor: c.xBg }
      : { color: c.oColor, rainColor: c.oRain, bgColor: c.oBg };
  }, [mySymbol, playerCosmetics]);

  // Timeout handler
  const handleTimeout = useCallback(() => {
    handleTimeoutAction({ gameId, mySymbol, selection, confirmMove, turn });
  }, [gameId, mySymbol, selection, confirmMove, turn]);

  // Timer countdown
  const timeLeft = useGameTimer({
    gameId,
    turnDeadline,
    turn,
    mySymbol,
    gameWinner,
    selection,
    onTimeout: handleTimeout,
  });

  return (
    <div className="game-shell">
      {/* MATRIX RAIN BACKGROUND */}
      <MatrixRain
        color={rainColors.color}
        rainColor={rainColors.rainColor}
        bgColor={rainColors.bgColor}
      />

      {/* HEADER — compact top bar */}
      <div className="game-header">
        <button
          onClick={() => {
            playSFX("ui_click");
            navigate("/");
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className="text-white/30 hover:text-white hover:scale-110 transition-all text-[10px] md:text-xs font-bold tracking-widest"
        >
          [ HOME ]
        </button>
        <div className="text-base md:text-xl font-bold tracking-tighter glow-text">
          <GlitchText text={`XOXOXO #...${gameId?.slice(-4)}`} hover={true} />
        </div>
        <div className="w-12 md:w-16"></div>
      </div>

      {/* HUD — players + timer in one row */}
      <div className="game-hud">
        {/* PLAYER 1 (X) */}
        <div
          className={`flex items-center gap-1.5 md:gap-2 transition-all duration-300 ${turn === "X" ? "scale-110 opacity-100" : "opacity-40 scale-95"}`}
        >
          <div className="w-8 h-8 md:w-14 md:h-14 flex items-center justify-center shrink-0">
            {cosmetics?.X ? (
              <img
                src={cosmetics.X}
                alt="X"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-red-500 font-bold text-xl md:text-4xl">
                X
              </div>
            )}
          </div>
          <div className="text-[9px] md:text-[10px] tracking-widest text-red-500 font-bold">
            {mySymbol === "X" ? "YOU" : "OPP"}
          </div>
        </div>

        {/* CENTER: Turn + Timer */}
        <div className="flex flex-col items-center justify-center gap-0.5">
          {!gameWinner && (
            <>
              <div className="text-[9px] md:text-[10px] font-bold tracking-widest">
                <span
                  className={turn === "X" ? "text-red-500" : "text-yellow-400"}
                >
                  {turn === mySymbol ? "YOUR TURN" : "OPPONENT"}
                </span>
              </div>
              <div
                className={`text-xl md:text-3xl font-bold font-mono leading-none ${timeLeft < 10 ? "text-red-600 animate-pulse" : "text-green-500"}`}
              >
                {timeLeft}s
              </div>
            </>
          )}
        </div>

        {/* PLAYER 2 (O) */}
        <div
          className={`flex items-center flex-row-reverse gap-1.5 md:gap-2 transition-all duration-300 ${turn === "O" ? "scale-110 opacity-100" : "opacity-40 scale-95"}`}
        >
          <div className="w-8 h-8 md:w-14 md:h-14 flex items-center justify-center shrink-0">
            {cosmetics?.O ? (
              <img
                src={cosmetics.O}
                alt="O"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-yellow-400 font-bold text-xl md:text-4xl">
                O
              </div>
            )}
          </div>
          <div className="text-[9px] md:text-[10px] tracking-widest text-yellow-400 font-bold">
            {mySymbol === "O" ? "YOU" : "OPP"}
          </div>
        </div>
      </div>

      {/* BOARD — fills all remaining space */}
      <div className="game-board-area">
        <div className="game-board-sizer">
          <Board
            board={board}
            onCellClick={handleCellClick}
            nextGrid={nextGrid}
            gridWinners={gridWinners}
            selection={selection}
            cosmetics={cosmetics}
          />
        </div>
      </div>

      {/* FOOTER — instructions */}
      {!gameWinner && (
        <div className="game-footer">
          {selection ? "PRESS AGAIN TO CONFIRM" : "SELECT A SQUARE"}
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {gameWinner && (
        <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center animate-fade-in backdrop-blur-sm">
          <div className="relative mb-6">
            <div className="text-7xl md:text-9xl font-bold animate-pulse drop-shadow-[0_0_30px_rgba(255,255,255,0.5)]">
              {gameWinner === "DRAW" ? (
                <span className="text-cyan-400 glow-text-cyan tracking-widest">
                  DRAW
                </span>
              ) : (
                <div className="w-40 h-40 md:w-64 md:h-64">
                  {cosmetics?.[gameWinner] ? (
                    <img
                      src={cosmetics[gameWinner]}
                      alt={gameWinner}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span
                      className={
                        gameWinner === "X" ? "text-red-500" : "text-yellow-400"
                      }
                    >
                      {gameWinner}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/5 rounded-full blur-3xl -z-10"></div>
          </div>

          <h2 className="text-3xl md:text-4xl text-white font-bold tracking-tighter mb-4">
            <GlitchText
              text={
                gameWinner === "DRAW"
                  ? "MATCH DRAWN"
                  : gameWinner === mySymbol
                    ? "YOU WIN"
                    : "OPPONENT WINS"
              }
              hover={false}
            />
          </h2>

          {/* ELO Delta + Coins */}
          <div className="game-over-stats">
            {displayEloDelta !== null && (
              <div
                className={`game-over-elo ${displayEloDelta >= 0 ? "game-over-elo-up" : "game-over-elo-down"}`}
              >
                {displayEloDelta >= 0
                  ? `▲ +${displayEloDelta}`
                  : `▼ ${displayEloDelta}`}{" "}
                ELO
              </div>
            )}
            {displayCoins !== null && (
              <div className="game-over-coins">+{displayCoins} [C]</div>
            )}
          </div>

          <div className="flex gap-4 mt-6">
            <button
              onClick={() => {
                playSFX("ui_click");
                navigate("/");
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="group relative px-8 py-4 bg-transparent hover:bg-white/10 transition-all border border-white/20 hover:border-white"
            >
              <span className="text-lg md:text-xl font-bold tracking-widest text-white">
                <GlitchText text="RETURN TO BASE" hover={false} />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Game;
