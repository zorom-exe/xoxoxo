import React, { useRef, useEffect } from "react";

/**
 * MatrixRain - Canvas-based digital rain background
 * Colors adapt to player symbol and cosmetic theme
 *
 * Props:
 *  - color: primary rain character color (hex)
 *  - rainColor: faded trail color (hex with alpha)
 *  - bgColor: background tint color (hex)
 */
const MatrixRain = ({
  color = "#00FF00",
  rainColor = "#00FF0044",
  bgColor = "#000000",
}) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationId;
    let lastTime = 0;
    const fps = 20; // Lower FPS for slower, more distinct movement
    const interval = 1000 / fps;

    // Characters: ASCII only (alphanumeric + symbols)
    const chars =
      "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz$+-*/=%#";

    // Dynamic font size based on screen width/height
    let fontSize = Math.max(window.innerWidth, window.innerHeight) / 40;

    // Resize canvas to fill screen
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      fontSize = Math.max(window.innerWidth, window.innerHeight) / 40;
    };
    resize();
    window.addEventListener("resize", resize);

    // Create columns
    let columns = Math.ceil(canvas.width / fontSize);
    let drops = new Array(columns).fill(1).map(() => Math.random() * -50);

    const draw = (currentTime) => {
      animationId = requestAnimationFrame(draw);

      // Throttle frame rate
      const deltaTime = currentTime - lastTime;
      if (deltaTime < interval) return;
      lastTime = currentTime - (deltaTime % interval);

      // Semi-transparent black overlay for trail effect
      // Use provided bgColor if not rainbow, otherwise dark fade
      // Lower opacity (10 = ~6%) creates longer trails/more "filling" look
      ctx.fillStyle = (color === "rainbow" ? "#000000" : bgColor) + "10";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        // Random character
        const char = chars[Math.floor(Math.random() * chars.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Determine color
        let filledColor, trailColor;

        if (color === "rainbow") {
          // Cyclic rainbow based on time and column
          const hue = (currentTime * 0.1 + i * 5) % 360;
          filledColor = `hsl(${hue}, 100%, 60%)`;
          trailColor = `hsla(${hue}, 100%, 60%, 0.3)`;
        } else {
          filledColor = color;
          trailColor = rainColor;
        }

        // Head character (bright)
        if (Math.random() > 0.5) {
          ctx.fillStyle = filledColor;
          ctx.globalAlpha = 0.9;
        } else {
          // Trail characters (faded)
          ctx.fillStyle = trailColor;
          ctx.globalAlpha = 0.5;
        }

        ctx.fillText(char, x, y);
        ctx.globalAlpha = 1;

        // Reset drop when off screen, with random delay
        // Increased probability (0.95) for denser rain
        if (y > canvas.height && Math.random() > 0.95) {
          drops[i] = 0;
        }
        drops[i]++;
      }

      // Recalculate columns on width change if needed
      const newCols = Math.ceil(canvas.width / fontSize);
      if (newCols !== columns) {
        columns = newCols;
        // Preserve existing drops if possible, add new ones
        const newDrops = new Array(columns).fill(1);
        for (let i = 0; i < newDrops.length; i++) {
          newDrops[i] = drops[i] || Math.random() * -50;
        }
        drops = newDrops;
      }
    };

    animationId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, [color, rainColor, bgColor]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none"
      style={{ opacity: 0.35 }}
    />
  );
};

export default MatrixRain;
