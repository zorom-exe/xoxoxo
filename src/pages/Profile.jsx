import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth, signOut } from "../firebase";
import { updateProfile } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { useProgression } from "../hooks/useProgression";
import MatrixRain from "../components/MatrixRain";
import GlitchText from "../components/GlitchText";
import { useAudio } from "../contexts/AudioContext";

function Profile() {
  const navigate = useNavigate();
  const { playSFX } = useAudio();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [imageError, setImageError] = useState(false);

  const [showCredits, setShowCredits] = useState(false);
  const [bonusClaimedStatus, setBonusClaimedStatus] = useState(null); // null, 'success', 'already_claimed'

  const {
    elo,
    coins,
    wins,
    losses,
    draws,
    games,
    equippedSkin,
    claimCreditsBonus,
  } = useProgression();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (!u || u.isAnonymous) {
        navigate("/");
        return;
      }
      setUser(u);
      setNewName(u.displayName || "");
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleUpdateName = async () => {
    if (!user || !newName.trim()) return;
    try {
      await updateProfile(user, { displayName: newName });
      setIsEditing(false);
      setUser({ ...user, displayName: newName });
    } catch (error) {
      console.error("Error updating profile", error);
    }
  };

  const handleLogout = async () => {
    playSFX("ui_click");
    await signOut(auth);
    navigate("/");
  };

  const handleOpenCredits = async () => {
    playSFX("ui_click");
    setShowCredits(true);
    const success = await claimCreditsBonus();
    if (success) {
      setBonusClaimedStatus("success");
      playSFX("game_win"); // Or another positive sound
    } else {
      setBonusClaimedStatus("already_claimed");
    }
  };

  const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;

  return (
    <div className="flex flex-col items-center min-h-screen bg-black text-green-500 font-mono p-4 relative">
      {!showCredits && <MatrixRain color="#ce009c" />}

      <div className="z-10 w-full max-w-4xl relative">
        <div className="flex justify-between items-center mb-8">
          <button
            onClick={() => {
              playSFX("ui_click");
              navigate("/");
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="text-xl hover:text-white transition-colors"
          >
            ← BACK
          </button>
          <h1 className="text-xl md:text-3xl font-bold tracking-tighter glow-text">
            <GlitchText text="OPERATOR PROFILE" hover={true} />
          </h1>
          <div className="w-16"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* PROFILE CARD */}
          <div className="bg-black/80 p-6 rounded-xl border border-green-500/50 backdrop-blur-sm shadow-[0_0_30px_rgba(34,197,94,0.15)] glow-border">
            <div className="flex items-center gap-4 mb-6">
              {user?.photoURL && !imageError ? (
                <img
                  src={user.photoURL}
                  alt="Avatar"
                  className="w-16 h-16 rounded-full border-2 border-green-500 object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-green-900 flex items-center justify-center text-xs font-bold border-2 border-green-500">
                  [AGENT]
                </div>
              )}

              <div className="flex-1">
                {isEditing ? (
                  <div className="flex gap-2">
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="bg-black border border-green-500 px-2 py-1 text-sm w-full"
                    />
                    <button
                      onClick={handleUpdateName}
                      className="text-green-400 text-xs hover:text-white"
                    >
                      SAVE
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg md:text-2xl font-bold truncate max-w-[150px] md:max-w-none">
                      {user?.displayName || "Anonymous"}
                    </h2>
                    {!user?.isAnonymous && (
                      <button
                        onClick={() => {
                          playSFX("ui_click");
                          setIsEditing(true);
                        }}
                        onMouseEnter={() => playSFX("ui_hover")}
                        className="text-green-500 hover:text-white text-xs tracking-widest"
                      >
                        [EDIT]
                      </button>
                    )}
                  </div>
                )}
                <div className="text-xs opacity-50">
                  {user?.email || "Guest Agent"}
                </div>
              </div>
            </div>

            {/* ELO Badge */}
            <div className="mb-6 p-4 rounded-lg border text-center border-green-500/30 bg-green-900/10">
              <div className="text-xs uppercase opacity-60 mb-1 tracking-widest text-green-500">
                RATING
              </div>
              <div className="text-3xl md:text-4xl font-bold text-green-500">
                {elo}
              </div>
            </div>

            {/* STATS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center mb-4">
              <div className="bg-green-900/20 p-2 rounded">
                <div className="text-xs opacity-50">GAMES</div>
                <div className="text-xl font-bold">{games}</div>
              </div>
              <div className="bg-green-900/20 p-2 rounded">
                <div className="text-xs opacity-50">WINS</div>
                <div className="text-xl font-bold text-green-400">{wins}</div>
              </div>
              <div className="bg-green-900/20 p-2 rounded">
                <div className="text-xs opacity-50">LOSS</div>
                <div className="text-xl font-bold text-red-500">{losses}</div>
              </div>
              <div className="bg-green-900/20 p-2 rounded">
                <div className="text-xs opacity-50">DRAW</div>
                <div className="text-xl font-bold text-yellow-500">{draws}</div>
              </div>
            </div>

            {/* Win Rate */}
            <div className="text-center mb-6 p-2 bg-green-900/10 rounded">
              <span className="text-xs opacity-50 mr-2">WIN RATE</span>
              <span className="text-lg font-bold text-green-400">
                {winRate}%
              </span>
            </div>

            {/* Coins */}
            <div className="flex items-center justify-center gap-2 mb-6 p-3 bg-yellow-900/10 rounded border border-yellow-500/20">
              <span className="text-xl font-bold text-yellow-500">[C]</span>
              <span className="text-2xl font-bold text-yellow-400">
                {coins}
              </span>
              <span className="text-xs opacity-50 uppercase tracking-widest">
                credits
              </span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleOpenCredits}
                onMouseEnter={() => playSFX("ui_hover")}
                className="w-1/2 py-2 bg-yellow-900/10 hover:bg-yellow-900/30 text-yellow-500 text-sm font-bold tracking-widest transition-all border border-yellow-500/20 hover:border-yellow-500/50"
              >
                [ CREDITS ]
              </button>
              <button
                onClick={handleLogout}
                onMouseEnter={() => playSFX("ui_hover")}
                className="w-1/2 py-2 bg-red-900/10 hover:bg-red-900/30 text-red-500 text-sm font-bold tracking-widest transition-all border border-transparent hover:border-red-500/30"
              >
                LOGOUT
              </button>
            </div>
          </div>

          {/* EQUIPPED SKIN PREVIEW */}
          <div className="bg-black/80 p-6 rounded-xl border border-green-500/50 backdrop-blur-sm">
            <h3 className="text-xl font-bold mb-4 border-b border-green-900 pb-2">
              Active Loadout
            </h3>

            {equippedSkin && (
              <div className="flex flex-col items-center gap-4">
                <div className="flex gap-6 items-center justify-center h-32">
                  {equippedSkin.id === 7 ? (
                    user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt="Avatar"
                        className="w-20 h-20 rounded-full border-2 border-yellow-500"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-green-900 flex items-center justify-center text-xs font-bold border border-green-500">
                        [AGENT]
                      </div>
                    )
                  ) : (
                    <>
                      <img
                        src={equippedSkin.X}
                        alt="X"
                        className="w-16 h-16 md:w-20 md:h-20"
                      />
                      <span className="text-xs opacity-30">VS</span>
                      <img
                        src={equippedSkin.O}
                        alt="O"
                        className="w-16 h-16 md:w-20 md:h-20"
                      />
                    </>
                  )}
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold">{equippedSkin.name}</div>
                  {equippedSkin.rarity && (
                    <div
                      className="text-sm"
                      style={{
                        color: SKIN_RARITIES_DISPLAY[equippedSkin.rarity],
                      }}
                    >
                      {equippedSkin.rarity}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => navigate("/configure")}
                  className="px-6 py-2 border border-green-500/30 hover:border-green-500 text-sm tracking-widest transition-all hover:bg-green-900/20"
                >
                  CHANGE LOADOUT
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CREDITS OVERLAY */}
      {showCredits && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="relative z-10 flex flex-col items-center max-w-2xl w-full">
            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-yellow-500 tracking-tighter glow-text">
              <GlitchText text="CREATED BY" hover={true} />
            </h2>

            <div className="border border-green-500/30 p-2 md:p-4 bg-black/50 shadow-[0_0_30px_rgba(34,197,94,0.1)] mb-6">
              <img
                src="/ascii-art.jpg"
                alt="Creator ASCII Art"
                className="w-full max-w-[300px] md:max-w-[400px] h-auto grayscale opacity-80 contrast-125 mix-blend-screen"
              />
            </div>

            <div className="text-2xl md:text-4xl font-bold text-white tracking-widest mb-8">
              <GlitchText
                text="Zorom (aka Aman)"
                hover={true}
                className="text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.8)]"
              />
            </div>

            {bonusClaimedStatus === "success" && (
              <div className="mb-8 p-3 px-6 border border-yellow-500 bg-yellow-500/10 text-yellow-400 font-bold tracking-widest text-lg animate-pulse shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                +100 [C] CREDITS CLAIMED!
              </div>
            )}
            {bonusClaimedStatus === "already_claimed" && (
              <div className="mb-8 text-xs opacity-50 tracking-widest text-green-500">
                CREDITS BONUS ALREADY CLAIMED
              </div>
            )}

            <button
              onClick={() => {
                playSFX("ui_click");
                setShowCredits(false);
                setBonusClaimedStatus(null);
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="px-8 py-3 border border-green-500/50 hover:bg-green-500/10 hover:border-green-500 text-green-500 font-bold tracking-widest transition-all"
            >
              [ CLOSE ]
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const SKIN_RARITIES_DISPLAY = {
  COMMON: "#9CA3AF",
  RARE: "#3B82F6",
  EPIC: "#8B5CF6",
  LEGENDARY: "#F59E0B",
  MYTHIC: "#EF4444",
};

export default Profile;
