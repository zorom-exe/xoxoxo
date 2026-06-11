import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  auth,
  signInWithPopup,
  googleProvider,
  signInAnonymously,
} from "../firebase";
import { db } from "../firebase";
import { ref, get } from "firebase/database";
import MatrixRain from "../components/MatrixRain";
import GlitchText from "../components/GlitchText";
import { STARTING_ELO } from "../utils/eloEngine";
import { useAudio } from "../contexts/AudioContext";

function Home() {
  const navigate = useNavigate();
  const { playSFX } = useAudio();
  const [user, setUser] = useState(null);
  const [myElo, setMyElo] = useState(null);
  const [myCoins, setMyCoins] = useState(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (u) => {
      setUser(u);
      if (u && !u.isAnonymous) {
        try {
          const snap = await get(
            ref(db, `artifacts/xoxoxo/public/data/users/${u.uid}`),
          );
          const data = snap.val();
          setMyElo(data?.elo || STARTING_ELO);
          setMyCoins(data?.coins || 0);
        } catch {
          setMyElo(STARTING_ELO);
          setMyCoins(0);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGuestPlay = async () => {
    try {
      await signInAnonymously(auth);
      navigate("/lobby");
    } catch (error) {
      console.error("Guest login failed", error);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Google login failed", error);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-green-500 font-mono p-4 relative overflow-hidden">
      {/* MATRIX RAIN BACKGROUND */}
      <MatrixRain color="rainbow" />

      {/* TOP RIGHT NAVIGATION ICONS */}
      <div className="absolute top-4 right-2 md:top-6 md:right-6 flex gap-1 md:gap-6 z-20">
        <button
          onClick={() => {
            playSFX("ui_click");
            navigate("/leaderboard");
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className="group flex flex-col items-center hover:scale-110 transition-transform"
          title="Leaderboard"
        >
          <span className="text-xs md:text-xl font-bold px-1 md:px-2 py-1 bg-black/50 text-yellow-500">
            [RANK]
          </span>
          <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-yellow-500 mt-1 hidden md:block">
            LEADERBOARD
          </span>
        </button>

        <button
          onClick={() => {
            playSFX("ui_click");
            navigate("/configure");
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className="group flex flex-col items-center hover:scale-110 transition-transform"
          title="Configure Loadout"
        >
          <span className="text-xs md:text-xl font-bold px-1 md:px-2 py-1 bg-black/50 text-green-500">
            [SKIN]
          </span>
          <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-green-500 mt-1 hidden md:block">
            ARMORY
          </span>
        </button>

        {user && !user.isAnonymous ? (
          <button
            onClick={() => {
              playSFX("ui_click");
              navigate("/profile");
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="group flex flex-col items-center hover:scale-110 transition-transform"
            title="Profile"
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt="Profile"
                className="w-6 h-6 md:w-8 md:h-8 rounded-full border border-green-500 mt-1 md:mt-0"
              />
            ) : (
              <span className="text-xs md:text-xl font-bold px-1 md:px-2 py-1 bg-black/50 text-green-500">
                [USER]
              </span>
            )}
            <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-green-500 mt-1 hidden md:block">
              PROFILE
            </span>
          </button>
        ) : (
          <button
            onClick={() => {
              playSFX("ui_click");
              handleGoogleLogin();
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="group flex flex-col items-center hover:scale-110 transition-transform"
            title="Login"
          >
            <span className="text-xs md:text-xl font-bold px-1 md:px-2 py-1 bg-black/50 text-green-500 hover:text-white">
              [LOGIN]
            </span>
            <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-green-500 mt-1 hidden md:block">
              ACCESS
            </span>
          </button>
        )}
      </div>

      {/* ELO Badge + Coins (top left, for logged-in users) */}
      {user && !user.isAnonymous && (
        <div className="absolute top-4 left-2 md:top-6 md:left-6 z-20 flex gap-1 md:gap-6">
          <button
            onClick={() => {
              playSFX("ui_click");
              navigate("/leaderboard");
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="group flex flex-col items-center hover:scale-110 transition-transform"
            title="Leaderboard"
          >
            <span className="text-xs md:text-xl font-bold px-1 md:px-2 py-1 bg-black/50 text-green-500 transition-colors">
              [{myElo}]
            </span>
            <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-green-500 mt-1 hidden md:block">
              RATING
            </span>
          </button>
          {myCoins !== null && (
            <button
              onClick={() => {
                playSFX("ui_click");
                navigate("/configure");
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="group flex flex-col items-center hover:scale-110 transition-transform"
              title="Armory"
            >
              <span className="text-xs md:text-xl font-bold px-1 md:px-2 py-1 bg-black/50 text-yellow-500 transition-colors">
                [{myCoins} C]
              </span>
              <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity text-yellow-500 mt-1 hidden md:block">
                CREDITS
              </span>
            </button>
          )}
        </div>
      )}

      {/* CENTER TITLE */}
      <h1 className="text-5xl md:text-8xl font-bold mb-8 md:mb-16 tracking-tighter z-10 relative select-none text-center">
        <GlitchText
          text="xoxoxo"
          hover={true}
          className="text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] cursor-default"
        />
      </h1>

      {/* MAIN ACTION */}
      <div className="z-10 relative flex flex-col items-center gap-4 md:gap-6 w-full px-4">
        {user ? (
          <>
            <button
              onClick={() => {
                playSFX("ui_click");
                navigate("/lobby");
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="group relative px-8 py-4 md:px-12 md:py-6 bg-transparent hover:bg-white/5 transition-all duration-300 w-full md:w-auto text-center"
            >
              <span className="text-xl md:text-3xl font-bold tracking-widest text-white group-hover:text-green-400">
                <GlitchText text="START MATCH" hover={false} />
              </span>
            </button>

            {!user.isAnonymous && (
              <button
                onClick={() => {
                  playSFX("ui_click");
                  auth.signOut();
                }}
                onMouseEnter={() => playSFX("ui_hover")}
                className="text-[10px] text-red-500/50 hover:text-red-500 tracking-widest uppercase mt-2 md:mt-4"
              >
                [ LOGOUT ]
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4 items-center w-full md:w-auto">
            <button
              onClick={() => {
                playSFX("ui_click");
                handleGuestPlay();
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="group relative px-6 py-3 md:px-8 md:py-4 bg-transparent hover:bg-white/5 transition-all w-full md:w-auto text-center"
            >
              <span className="text-lg md:text-xl font-bold tracking-widest text-white group-hover:text-green-400">
                <GlitchText text="GUEST ACCESS" hover={false} />
              </span>
            </button>

            <div className="text-red-500/50 text-[10px] tracking-widest">
              (PROGRESS NOT SAVED)
            </div>

            <button
              onClick={() => {
                playSFX("ui_click");
                handleGoogleLogin();
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="text-xs text-white/50 hover:text-white tracking-widest mt-2"
            >
              <GlitchText text="// AUTHENTICATE WITH GOOGLE" hover={false} />
            </button>
          </div>
        )}
      </div>

      {/* STATUS FOOTER */}
      <div className="absolute bottom-4 text-[8px] md:text-[10px] text-white/30 tracking-widest z-10 text-center w-full">
        SYSTEM STATUS:{" "}
        {user ? "ONLINE // OPERATOR CONNECTED" : "OFFLINE // GUEST MODE"}
      </div>
    </div>
  );
}

export default Home;
