import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { ref, onValue } from "firebase/database";
import { auth } from "../firebase";

/**
 * Leaderboard — ELO-based ranking with top 25, rank tiers, and self-highlight
 */
function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState(null);
  const [myEntry, setMyEntry] = useState(null);

  useEffect(() => {
    const leaderboardRef = ref(db, "artifacts/xoxoxo/public/data/leaderboard");

    const unsubscribe = onValue(leaderboardRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const sorted = Object.values(data).sort(
          (a, b) => (b.elo || 1000) - (a.elo || 1000),
        );

        // Find current user's rank
        const currentUser = auth.currentUser;
        if (currentUser && !currentUser.isAnonymous) {
          const idx = sorted.findIndex((p) => p.uid === currentUser.uid);
          if (idx !== -1) {
            setMyRank(idx + 1);
            setMyEntry(sorted[idx]);
          }
        }

        setPlayers(sorted.slice(0, 25)); // Top 25
      } else {
        setPlayers([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="leaderboard-container">
        <h3 className="leaderboard-title">[ HALL OF FAME ]</h3>
        <div className="leaderboard-loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="leaderboard-container">
      <h3 className="leaderboard-title">[ HALL OF FAME ]</h3>

      {/* Column Headers */}
      <div className="leaderboard-header-row">
        <span className="leaderboard-col-rank">#</span>
        <span className="leaderboard-col-player">OPERATOR</span>
        <span className="leaderboard-col-elo">ELO</span>
        <span className="leaderboard-col-stats">W/L/D</span>
        <span className="leaderboard-col-wr">WR%</span>
      </div>

      {players.length === 0 ? (
        <div className="leaderboard-empty">No players yet. Be the first!</div>
      ) : (
        <div className="leaderboard-list">
          {players.map((player, index) => {
            const winRate =
              player.games > 0
                ? Math.round((player.wins / player.games) * 100)
                : 0;
            const isMe =
              auth.currentUser && player.uid === auth.currentUser.uid;
            const isPodium = index < 3;

            return (
              <div
                key={player.uid}
                className={`leaderboard-row ${
                  index === 0
                    ? "leaderboard-row-gold"
                    : index === 1
                      ? "leaderboard-row-silver"
                      : index === 2
                        ? "leaderboard-row-bronze"
                        : ""
                } ${isMe ? "leaderboard-row-me" : ""}`}
              >
                {/* Rank */}
                <div
                  className={`leaderboard-col-rank ${
                    index === 0
                      ? "text-yellow-400"
                      : index === 1
                        ? "text-gray-300"
                        : index === 2
                          ? "text-orange-400"
                          : "text-green-700"
                  }`}
                >
                  {isPodium ? ["[1]", "[2]", "[3]"][index] : `#${index + 1}`}
                </div>

                {/* Avatar + Name */}
                <div className="leaderboard-col-player">
                  {player.photoURL ? (
                    <img
                      src={player.photoURL}
                      alt=""
                      className="leaderboard-avatar"
                    />
                  ) : (
                    <div className="leaderboard-avatar-placeholder">
                      {player.displayName?.charAt(0) || "?"}
                    </div>
                  )}
                  <div className="leaderboard-player-info">
                    <span className="leaderboard-player-name">
                      {player.displayName || "Anonymous"}
                    </span>
                  </div>
                </div>

                {/* ELO */}
                <div className="leaderboard-col-elo text-green-500">
                  {player.elo || 1000}
                </div>

                {/* W/L/D */}
                <div className="leaderboard-col-stats">
                  <span className="text-green-400">{player.wins || 0}</span>
                  <span className="opacity-30">/</span>
                  <span className="text-red-400">{player.losses || 0}</span>
                  <span className="opacity-30">/</span>
                  <span className="text-cyan-400">{player.draws || 0}</span>
                </div>

                {/* Win Rate */}
                <div className="leaderboard-col-wr">{winRate}%</div>
              </div>
            );
          })}
        </div>
      )}

      {/* My rank (if not in top 25) */}
      {myRank && myRank > 25 && myEntry && (
        <div className="leaderboard-my-rank">
          <div className="leaderboard-my-rank-divider">· · ·</div>
          <div className="leaderboard-row leaderboard-row-me">
            <div className="leaderboard-col-rank text-green-500">#{myRank}</div>
            <div className="leaderboard-col-player">
              {myEntry.photoURL ? (
                <img
                  src={myEntry.photoURL}
                  alt=""
                  className="leaderboard-avatar"
                />
              ) : (
                <div className="leaderboard-avatar-placeholder">
                  {myEntry.displayName?.charAt(0) || "?"}
                </div>
              )}
              <div className="leaderboard-player-info">
                <span className="leaderboard-player-name">
                  {myEntry.displayName || "Anonymous"}
                </span>
              </div>
            </div>
            <div className="leaderboard-col-elo text-green-500">
              {myEntry.elo || 1000}
            </div>
            <div className="leaderboard-col-stats">
              <span className="text-green-400">{myEntry.wins || 0}</span>
              <span className="opacity-30">/</span>
              <span className="text-red-400">{myEntry.losses || 0}</span>
              <span className="opacity-30">/</span>
              <span className="text-cyan-400">{myEntry.draws || 0}</span>
            </div>
            <div className="leaderboard-col-wr">
              {myEntry.games > 0
                ? Math.round((myEntry.wins / myEntry.games) * 100)
                : 0}
              %
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Leaderboard;
