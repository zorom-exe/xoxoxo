import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { auth, signInAnonymously } from "../firebase";
import { usePrivateLobby } from "../hooks/usePrivateLobby";
import MatrixRain from "../components/MatrixRain";
import GlitchText from "../components/GlitchText";

/**
 * JoinRedirect — Handles shareable lobby links (/join/:code)
 *
 * Auto-authenticates if needed, then joins the private lobby.
 */
const JoinRedirect = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { status, error, joinLobby } = usePrivateLobby(navigate);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (joining) return;

    const attemptJoin = async () => {
      setJoining(true);

      // Ensure user is authenticated
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await signInAnonymously(auth);
          user = cred.user;
        } catch (e) {
          console.error("Auth failed", e);
          return;
        }
      }

      // Join the lobby
      if (code) {
        await joinLobby(code);
      }
    };

    // Small delay for auth to initialize
    const timer = setTimeout(attemptJoin, 500);
    return () => clearTimeout(timer);
  }, [code]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-green-500 font-mono relative overflow-hidden">
      <MatrixRain color="rainbow" />

      <div className="z-10 text-center">
        <div className="text-2xl md:text-4xl font-bold text-white mb-4 animate-pulse">
          <GlitchText text={`JOINING ${code || "..."}`} hover={false} />
        </div>

        {error ? (
          <div className="mt-4">
            <div className="text-red-500 bg-red-900/10 p-4 rounded border border-red-500/30 text-sm mb-4">
              {error}
            </div>
            <button
              onClick={() => navigate("/")}
              className="text-white/50 hover:text-white text-sm tracking-widest"
            >
              [ RETURN HOME ]
            </button>
          </div>
        ) : (
          <p className="text-xs text-green-500/50 tracking-widest">
            {status === "joining" ? "CONNECTING..." : "INITIALIZING..."}
          </p>
        )}
      </div>
    </div>
  );
};

export default JoinRedirect;
