import React from "react";

interface HobbyGlyphProps {
  hobbyName: string;
  x: number;
  y: number;
  size: number;
  color: string;
  opacity?: number;
}

/**
 * Crisp geometric RPG skill-tree runes inspired by The Witcher 3's Sign/Alchemy glyphs.
 * Rendered in a 32x32 coordinate space scaled cleanly into any square node.
 */
export function HobbyGlyph({
  hobbyName,
  x,
  y,
  size,
  color,
  opacity = 1,
}: HobbyGlyphProps) {
  const key = hobbyName.trim().toLowerCase();
  const scale = size / 32;

  return (
    <g
      transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${scale.toFixed(4)})`}
      opacity={opacity}
      fill="none"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      {key === "research" && (
        <>
          {/* Arcane Eye of Insight with three rising sparks */}
          <path d="M 4 18 Q 16 9 28 18 Q 16 27 4 18 Z" />
          <polygon points="16,13 20.5,18 16,23 11.5,18" fill={color} fillOpacity="0.18" />
          <polygon points="16,15.5 18,18 16,20.5 14,18" fill={color} stroke="none" />
          <path d="M 16 5 L 16 9" />
          <path d="M 10 7.5 L 11.8 10.5" />
          <path d="M 22 7.5 L 20.2 10.5" />
        </>
      )}

      {key === "software" && (
        <>
          {/* Forged Code Brackets + Core Diamond */}
          <polyline points="11,9 4.5,16 11,23" />
          <polyline points="21,9 27.5,16 21,23" />
          <polygon points="16,10 21,16 16,22 11,16" fill={color} fillOpacity="0.16" />
          <line x1="16" y1="6" x2="16" y2="10" />
          <line x1="16" y1="22" x2="16" y2="26" />
        </>
      )}

      {key === "robotics" && (
        <>
          {/* Geometric Automaton Hex Core + Four Cardinal Pins */}
          <polygon points="16,6 24.5,11 24.5,21 16,26 7.5,21 7.5,11" fill={color} fillOpacity="0.14" />
          <polygon points="16,11 20.5,16 16,21 11.5,16" />
          <line x1="16" y1="3" x2="16" y2="6" />
          <line x1="16" y1="26" x2="16" y2="29" />
          <line x1="3.5" y1="16" x2="7.5" y2="16" />
          <line x1="24.5" y1="16" x2="28.5" y2="16" />
        </>
      )}

      {(key === "boot.dev" || key === "devops") && (
        <>
          {/* Anvil Shield + Terminal Chevron */}
          <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" />
          <polyline points="11,13 15,16.5 11,20" />
          <line x1="16.5" y1="20" x2="21.5" y2="20" />
        </>
      )}

      {key === "alexvschin" && (
        <>
          {/* Crossed Duel Blades + Central Crown Diamond */}
          <line x1="7" y1="7" x2="25" y2="25" />
          <line x1="25" y1="7" x2="7" y2="25" />
          <polyline points="7,12 7,7 12,7" />
          <polyline points="20,7 25,7 25,12" />
          <polygon points="16,11.5 20.5,16 16,20.5 11.5,16" fill={color} fillOpacity="0.22" />
          <line x1="10" y1="22" x2="13" y2="25" />
          <line x1="22" y1="22" x2="19" y2="25" />
        </>
      )}

      {key === "youtube" && (
        <>
          {/* Faceted Arcane Prism + Radiating Rays */}
          <polygon points="16,4 28,16 16,28 4,16" fill={color} fillOpacity="0.12" />
          <polygon points="13.5,11.5 21.5,16 13.5,20.5" fill={color} fillOpacity="0.3" />
          <line x1="16" y1="1.5" x2="16" y2="4" />
          <line x1="16" y1="28" x2="16" y2="30.5" />
        </>
      )}

      {key === "podcast" && (
        <>
          {/* Arcane Resonance Pillars + Sound Arcs */}
          <line x1="16" y1="6" x2="16" y2="26" />
          <line x1="11" y1="10" x2="11" y2="22" />
          <line x1="21" y1="10" x2="21" y2="22" />
          <line x1="6.5" y1="13.5" x2="6.5" y2="18.5" />
          <line x1="25.5" y1="13.5" x2="25.5" y2="18.5" />
          <polygon points="16,4 18,6 16,8 14,6" fill={color} stroke="none" />
          <polygon points="16,24 18,26 16,28 14,26" fill={color} stroke="none" />
        </>
      )}

      {key === "vlog" && (
        <>
          {/* Faceted Shutter Lens + Four Corner Sight Ticks */}
          <polygon points="16,6 26,16 16,26 6,16" fill={color} fillOpacity="0.12" />
          <circle cx="16" cy="16" r="4.2" />
          <circle cx="16" cy="16" r="1.4" fill={color} stroke="none" />
          <polyline points="5,9 5,5 9,5" />
          <polyline points="23,5 27,5 27,9" />
          <polyline points="5,23 5,27 9,27" />
          <polyline points="23,27 27,27 27,23" />
        </>
      )}

      {key === "gym" && (
        <>
          {/* Forged Angular Barbell + Central Strength Diamond */}
          <line x1="6" y1="16" x2="26" y2="16" />
          <rect x="4" y="11" width="3.2" height="10" fill={color} fillOpacity="0.22" />
          <rect x="8.5" y="9" width="3" height="14" fill={color} fillOpacity="0.16" />
          <rect x="20.5" y="9" width="3" height="14" fill={color} fillOpacity="0.16" />
          <rect x="24.8" y="11" width="3.2" height="10" fill={color} fillOpacity="0.22" />
          <polygon points="16,12 19.5,16 16,20 12.5,16" fill={color} fillOpacity="0.28" />
        </>
      )}

      {key === "reading" && (
        <>
          {/* Faceted Open Tome + Rising Insight Crest */}
          <path d="M 16 10 L 6 8 L 6 23 L 16 25 L 26 23 L 26 8 L 16 10 Z" fill={color} fillOpacity="0.14" />
          <line x1="16" y1="10" x2="16" y2="25" />
          <line x1="9" y1="13" x2="13.5" y2="14" />
          <line x1="9" y1="17.5" x2="13.5" y2="18.5" />
          <line x1="23" y1="13" x2="18.5" y2="14" />
          <line x1="23" y1="17.5" x2="18.5" y2="18.5" />
          <polygon points="16,4.5 18.2,7 16,9.5 13.8,7" fill={color} stroke="none" />
        </>
      )}

      {![
        "research",
        "software",
        "robotics",
        "boot.dev",
        "devops",
        "alexvschin",
        "youtube",
        "podcast",
        "vlog",
        "gym",
        "reading",
      ].includes(key) && (
        <>
          {/* Generic Four-Point Arcane Star for auto-spawned Notion Types */}
          <polygon
            points="16,4 19.5,12.5 28,16 19.5,19.5 16,28 12.5,19.5 4,16 12.5,12.5"
            fill={color}
            fillOpacity="0.18"
          />
          <polygon points="16,13 19,16 16,19 13,16" fill={color} stroke="none" />
        </>
      )}
    </g>
  );
}
