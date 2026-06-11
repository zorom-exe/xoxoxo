import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Lobby from "./components/Lobby";
import Game from "./components/Game";
import Profile from "./pages/Profile";
import Configure from "./pages/Configure";
import LeaderboardPage from "./pages/LeaderboardPage";
import JoinRedirect from "./pages/JoinRedirect";
import { AudioProvider, useAudio } from "./contexts/AudioContext";

// Global Audio Controls
function AudioControls() {
  const { isMuted, toggleMute, isAudioUnlocked } = useAudio();
  if (!isAudioUnlocked) return null;
  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50">
      <button
        onClick={toggleMute}
        className="group flex flex-col items-center hover:scale-110 transition-transform"
        title="Toggle Audio"
      >
        <span
          className={`text-sm md:text-xl font-bold px-2 py-1 bg-black/50 ${isMuted ? "text-red-500 border border-red-500/30" : "text-green-500 border border-green-500/30"}`}
        >
          [{isMuted ? "MUTE" : "ON"}]
        </span>
        <span
          className={`text-[10px] opacity-0 group-hover:opacity-100 transition-opacity mt-1 hidden md:block ${isMuted ? "text-red-500" : "text-green-500"}`}
        >
          AUDIO
        </span>
      </button>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AudioProvider>
        <AudioControls />
        <div className="min-h-screen bg-black text-green-500 font-mono relative flex flex-col">
          {/* Global Scanline Overlay */}
          <div className="pointer-events-none fixed inset-0 z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-20"></div>

          <div className="flex-grow flex flex-col relative z-10">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/lobby" element={<Lobby />} />
              <Route path="/game/:gameId" element={<Game />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/configure" element={<Configure />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/join/:code" element={<JoinRedirect />} />
            </Routes>
          </div>
        </div>
      </AudioProvider>
    </Router>
  );
}

export default App;
