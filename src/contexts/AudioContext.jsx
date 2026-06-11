import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const AudioContext = createContext(null);

export function AudioProvider({ children }) {
  const bgmRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);
  const [isGameMode, setIsGameMode] = useState(false);

  // Audio Elements Cache for SFX
  const sfxCache = useRef({});

  useEffect(() => {
    // Initialize BGM
    bgmRef.current = new Audio("/audio/bgm.mp3");
    bgmRef.current.loop = true;
    bgmRef.current.volume = 0.4;

    // This makes sure pitch is NOT preserved when we speed it up, giving it that intense feel!
    if ("preservesPitch" in bgmRef.current) {
      bgmRef.current.preservesPitch = false;
    }

    // Initialize SFX
    const sfxList = [
      "case_duplicate.wav",
      "case_reveal.wav",
      "case_spin.wav",
      "game_loss.wav",
      "game_win.wav",
      "match_found.wav",
      "move_invalid.wav",
      "move_place.wav",
      "subgrid_win.wav",
      "ui_click.wav",
      "ui_error.wav",
      "ui_hover.wav",
    ];

    sfxList.forEach((file) => {
      const name = file.split(".")[0];
      const audio = new Audio(`/audio/${file}`);
      audio.volume = 0.6; // slightly louder than BGM
      sfxCache.current[name] = audio;
    });

    return () => {
      if (bgmRef.current) {
        bgmRef.current.pause();
        bgmRef.current = null;
      }
    };
  }, []);

  // Handle Mute state changes
  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.muted = isMuted;
    }
    Object.values(sfxCache.current).forEach((audio) => {
      audio.muted = isMuted;
    });
  }, [isMuted]);

  // Handle BGM Mode (Lobby vs Game)
  useEffect(() => {
    if (!bgmRef.current) return;

    if (isGameMode) {
      bgmRef.current.playbackRate = 1.25;
    } else {
      bgmRef.current.playbackRate = 1.0;
    }
  }, [isGameMode]);

  // Play SFX Helper
  const playSFX = (name) => {
    if (isMuted || !isAudioUnlocked) return;
    const audio = sfxCache.current[name];
    if (audio) {
      // Reset to start if it's already playing (allows rapid fire clicking)
      audio.currentTime = 0;

      // Randomize pitch for clicks
      if (name === "ui_click") {
        if ("preservesPitch" in audio) {
          audio.preservesPitch = false;
        }
        audio.playbackRate = 0.9 + Math.random() * 0.2; // Random between 0.9 and 1.1
      } else {
        audio.playbackRate = 1.0;
      }

      audio.play().catch((e) => console.log("SFX play prevented:", e));
    }
  };

  // Unlock Audio on First Interaction
  const unlockAudio = () => {
    if (isAudioUnlocked) return;
    setIsAudioUnlocked(true);
    if (bgmRef.current && !isMuted) {
      bgmRef.current.play().catch((e) => console.log("BGM play prevented:", e));
    }
  };

  // Global listener to unlock audio on first interaction
  useEffect(() => {
    const handleInteraction = () => {
      unlockAudio();
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };

    if (!isAudioUnlocked) {
      document.addEventListener("click", handleInteraction);
      document.addEventListener("keydown", handleInteraction);
    }

    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };
  }, [isAudioUnlocked, isMuted]);

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  return (
    <AudioContext.Provider
      value={{
        isMuted,
        toggleMute,
        isAudioUnlocked,
        unlockAudio,
        setGameMode: setIsGameMode,
        playSFX,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  return useContext(AudioContext);
}
