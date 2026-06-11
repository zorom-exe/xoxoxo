import React, { useState, useEffect } from "react";

/**
 * GlitchText - Renders text that randomly flickers characters on hover
 *
 * Props:
 * - text: original string
 * - className: additional classes
 * - color: base color (default green)
 * - hover: boolean, if true, only glitches on mouseover
 */
const GlitchText = ({ text, className = "", hover = true }) => {
  const [displayText, setDisplayText] = useState(text);
  const elementRef = React.useRef(null);
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz1234567890@#$%&";

  useEffect(() => {
    let interval;

    const glitch = () => {
      let iterations = 0;
      clearInterval(interval);

      interval = setInterval(() => {
        setDisplayText((prev) =>
          text
            .split("")
            .map((char, index) => {
              if (index < iterations) return text[index];
              return chars[Math.floor(Math.random() * chars.length)];
            })
            .join(""),
        );

        if (iterations >= text.length) clearInterval(interval);
        iterations += 1 / 3;
      }, 30);
    };

    const element = elementRef.current;
    if (hover && element) {
      element.addEventListener("mouseenter", glitch);
    } else if (!hover) {
      const randomInterval = setInterval(() => {
        if (Math.random() > 0.8) glitch();
      }, 2000);
      return () => clearInterval(randomInterval);
    }

    return () => {
      clearInterval(interval);
      if (hover && element) element.removeEventListener("mouseenter", glitch);
    };
  }, [text, hover]);

  return (
    <span
      ref={elementRef}
      className={`font-mono transition-colors duration-100 ${className}`}
    >
      {displayText}
    </span>
  );
};

export default GlitchText;
