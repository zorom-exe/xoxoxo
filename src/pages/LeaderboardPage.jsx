import React from "react";
import { useNavigate } from "react-router-dom";
import Leaderboard from "../components/Leaderboard";
import MatrixRain from "../components/MatrixRain";
import GlitchText from "../components/GlitchText";
import { useAudio } from "../contexts/AudioContext";

const LeaderboardPage = () => {
  const navigate = useNavigate();
  const { playSFX } = useAudio();

  return (
    <div className="flex flex-col items-center min-h-screen bg-black text-green-500 font-mono p-2 md:p-4 relative">
      <MatrixRain color="#FFD700" />

      <div className="z-10 w-full max-w-5xl">
        <div className="flex justify-between items-center mb-4 md:mb-8">
          <button
            onClick={() => {
              playSFX("ui_click");
              navigate("/");
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="text-sm md:text-xl hover:text-white transition-colors"
          >
            ← BACK
          </button>
          <h1 className="text-lg md:text-3xl font-bold tracking-tighter text-yellow-500 glow-text">
            <GlitchText text="HALL OF FAME" hover={true} />
          </h1>
          <div className="w-10 md:w-16"></div>
        </div>

        <div className="bg-black/80 rounded-xl border border-yellow-500/30 backdrop-blur-sm p-4 md:p-6">
          <Leaderboard />
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
