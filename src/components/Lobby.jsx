import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMatchmaking } from "../hooks/useMatchmaking";
import PrivateLobby from "./PrivateLobby";
import MatrixRain from "./MatrixRain";
import GlitchText from "./GlitchText";
import { auth } from "../firebase";
import { ref, get } from "firebase/database";
import { db } from "../firebase";
import { STARTING_ELO } from "../utils/eloEngine";
import { useAudio } from "../contexts/AudioContext";

/**
 * Lobby Component — Matchmaking + Private Match UI
 */
const Lobby = () => {
  const navigate = useNavigate();
  const { playSFX } = useAudio();
  const { status, error, debugMsg, user, findMatch } = useMatchmaking(navigate);
  const [mode, setMode] = useState("public"); // public | private
  const [myElo, setMyElo] = useState(null);

  // Fetch player ELO for display
  useEffect(() => {
    const fetchElo = async () => {
      const currentUser = auth.currentUser;
      if (currentUser && !currentUser.isAnonymous) {
        try {
          const snap = await get(
            ref(
              db,
              `artifacts/xoxoxo/public/data/users/${currentUser.uid}/elo`,
            ),
          );
          setMyElo(snap.val() || STARTING_ELO);
        } catch {
          setMyElo(STARTING_ELO);
        }
      }
    };
    fetchElo();
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-green-500 font-mono relative overflow-hidden p-4">
      <MatrixRain color="rainbow" />

      {/* HEADER */}
      <div className="z-10 mb-8 md:mb-12 text-center">
        <div className="text-4xl md:text-6xl font-bold tracking-tighter text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
          <GlitchText text="lobby" hover={true} className="cursor-default" />
        </div>
        {/* ELO Badge */}
        {myElo !== null && (
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="elo-badge text-green-500 border-green-500">
              RATING — {myElo}
            </span>
          </div>
        )}
      </div>

      {/* PROFILE HEADER */}
      <div className="absolute top-4 right-4 md:top-6 md:right-6 z-20">
        {user ? (
          <div className="group flex flex-col items-center">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt="Profile"
                className="w-6 h-6 md:w-8 md:h-8 rounded-full border border-green-500"
              />
            ) : (
              <span className="text-sm md:text-xl font-bold px-2 py-1 bg-black/50 text-green-500">
                [USER]
              </span>
            )}
            <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-green-500 mt-1 hidden md:block">
              {user.displayName || "GUEST"}
            </span>
          </div>
        ) : (
          <div className="text-sm opacity-50">[OFFLINE]</div>
        )}
      </div>

      {/* MAIN CONTENT */}
      <div className="z-10 flex flex-col items-center gap-6 md:gap-8 w-full max-w-lg">
        {/* Mode selector (only when idle) */}
        {status === "idle" && mode === "public" && (
          <div className="flex flex-col gap-4 text-center w-full items-center">
            <button
              onClick={() => {
                playSFX("ui_click");
                findMatch();
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="group relative px-8 py-4 md:px-12 md:py-6 bg-transparent hover:bg-white/5 transition-all duration-300 w-full md:w-auto"
            >
              <span className="text-xl md:text-3xl font-bold tracking-widest text-white group-hover:text-green-400">
                <GlitchText text="FIND MATCH" hover={false} />
              </span>
            </button>

            <button
              onClick={() => {
                playSFX("ui_click");
                setMode("private");
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="group relative px-6 py-3 md:px-8 md:py-4 bg-transparent hover:bg-white/5 transition-all duration-300 w-full md:w-auto border border-white/10 hover:border-white/30 rounded"
            >
              <span className="text-sm md:text-lg font-bold tracking-widest text-white/60 group-hover:text-cyan-400">
                <GlitchText text="PRIVATE MATCH" hover={false} />
              </span>
            </button>

            {(user?.isAnonymous || !user) && (
              <div className="text-red-500/50 text-[10px] tracking-widest">
                (GUEST — STATS NOT SAVED)
              </div>
            )}
          </div>
        )}

        {/* Private lobby mode */}
        {status === "idle" && mode === "private" && (
          <div className="w-full">
            <button
              onClick={() => {
                playSFX("ui_click");
                setMode("public");
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="text-xs text-white/40 hover:text-white mb-4 tracking-widest"
            >
              ← BACK TO PUBLIC
            </button>
            <PrivateLobby navigate={navigate} />
          </div>
        )}

        {/* Finding match state */}
        {status === "finding" && (
          <div className="flex flex-col items-center">
            <div className="text-2xl md:text-4xl font-bold animate-pulse text-white mb-4">
              <GlitchText text="searching..." hover={false} />
            </div>
            <p className="text-xs text-green-500/50 mt-4 font-bold tracking-widest">
              {debugMsg}
            </p>
          </div>
        )}

        {error && (
          <div className="text-red-500 bg-red-900/10 p-4 rounded border border-red-500/30 text-sm md:text-base">
            Error: {error}
          </div>
        )}
      </div>

      {/* BACK BUTTON */}
      <div className="absolute bottom-8 z-10">
        <button
          onClick={() => {
            playSFX("ui_click");
            navigate("/");
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className="text-white/30 hover:text-white hover:scale-110 transition-all text-xs md:text-sm font-bold tracking-widest"
        >
          [ HOME ]
        </button>
      </div>
    </div>
  );
};

export default Lobby;
