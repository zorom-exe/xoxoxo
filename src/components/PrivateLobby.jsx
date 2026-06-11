import React, { useState } from "react";
import { usePrivateLobby } from "../hooks/usePrivateLobby";
import GlitchText from "./GlitchText";
import { useAudio } from "../contexts/AudioContext";

/**
 * PrivateLobby — UI for creating or joining a private 1v1 lobby
 *
 * Two tabs: CREATE (generate code + wait) and JOIN (enter code).
 * Displays lobby code prominently with copy button and shareable link.
 */
function PrivateLobby({ navigate }) {
  const { playSFX } = useAudio();
  const { lobbyCode, status, error, createLobby, joinLobby, cancelLobby } =
    usePrivateLobby(navigate);
  const [tab, setTab] = useState("create"); // create | join
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);

  const shareUrl = lobbyCode
    ? `${window.location.origin}/join/${lobbyCode}`
    : "";

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // ── Hosting / Joining states ─────────────────────────────────
  if (status === "hosting") {
    return (
      <div className="private-lobby-waiting">
        <div className="private-lobby-label">LOBBY CODE</div>
        <div className="private-lobby-code">
          <GlitchText text={lobbyCode} hover={false} />
        </div>

        <div className="private-lobby-share">
          <button
            onClick={() => {
              playSFX("ui_click");
              handleCopy(lobbyCode);
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="private-lobby-copy-btn"
          >
            {copied ? "✓ COPIED" : "COPY CODE"}
          </button>
          <button
            onClick={() => {
              playSFX("ui_click");
              handleCopy(shareUrl);
            }}
            onMouseEnter={() => playSFX("ui_hover")}
            className="private-lobby-link-btn"
          >
            COPY LINK
          </button>
        </div>

        <div className="private-lobby-share-url">{shareUrl}</div>

        <div className="private-lobby-status">
          <div className="animate-pulse text-white text-lg font-bold tracking-widest">
            WAITING FOR OPPONENT...
          </div>
        </div>

        <button
          onClick={() => {
            playSFX("ui_click");
            cancelLobby();
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className="private-lobby-cancel"
        >
          [ CANCEL ]
        </button>
      </div>
    );
  }

  if (status === "joining") {
    return (
      <div className="private-lobby-waiting">
        <div className="animate-pulse text-white text-lg font-bold tracking-widest">
          JOINING LOBBY...
        </div>
      </div>
    );
  }

  // ── Idle state — tab selection ───────────────────────────────
  return (
    <div className="private-lobby">
      {/* Tabs */}
      <div className="private-lobby-tabs">
        <button
          onClick={() => {
            playSFX("ui_click");
            setTab("create");
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className={`private-lobby-tab ${tab === "create" ? "private-lobby-tab-active" : ""}`}
        >
          CREATE
        </button>
        <button
          onClick={() => {
            playSFX("ui_click");
            setTab("join");
          }}
          onMouseEnter={() => playSFX("ui_hover")}
          className={`private-lobby-tab ${tab === "join" ? "private-lobby-tab-active" : ""}`}
        >
          JOIN
        </button>
      </div>

      {/* Tab Content */}
      <div className="private-lobby-content">
        {tab === "create" ? (
          <div className="private-lobby-create">
            <p className="private-lobby-desc">
              Create a private lobby and share the code with a friend.
            </p>
            <button
              onClick={() => {
                playSFX("ui_click");
                createLobby();
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              className="private-lobby-action-btn"
            >
              <GlitchText text="CREATE LOBBY" hover={false} />
            </button>
          </div>
        ) : (
          <div className="private-lobby-join">
            <p className="private-lobby-desc">
              Enter a 6-character lobby code to join a friend's game.
            </p>
            <input
              type="text"
              value={joinCode}
              onChange={(e) =>
                setJoinCode(e.target.value.toUpperCase().slice(0, 6))
              }
              placeholder="ENTER CODE"
              className="private-lobby-input"
              maxLength={6}
            />
            <button
              onClick={() => {
                playSFX("ui_click");
                joinLobby(joinCode);
              }}
              onMouseEnter={() => playSFX("ui_hover")}
              disabled={joinCode.length !== 6}
              className="private-lobby-action-btn"
            >
              <GlitchText text="JOIN LOBBY" hover={false} />
            </button>
          </div>
        )}
      </div>

      {error && <div className="private-lobby-error">{error}</div>}
    </div>
  );
}

export default PrivateLobby;
