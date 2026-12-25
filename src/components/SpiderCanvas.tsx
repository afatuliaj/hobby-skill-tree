"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Award, Backpack, Maximize2, Minus, Plus, RefreshCw, ScrollText } from "lucide-react";
import type { EquippedCosmetics } from "@/lib/inventory";
import { getHobbyTheme } from "@/lib/hobby-theme";
import {
  computeSpiderLayout,
  type PositionedSquare,
} from "@/lib/spider-layout";
import type { HobbyLeg, SkillTreeData } from "@/lib/types";
import { BackgroundParticles } from "./BackgroundParticles";
import { FireworksBurst } from "./FireworksBurst";
import { HobbyGlyph } from "./HobbyGlyph";

interface SpiderCanvasProps {
  data: SkillTreeData;
  selectedLegId: string | null;
  selectedSquareId: string | null;
  isLogOpen: boolean;
  isBossLogOpen: boolean;
  isInventoryOpen: boolean;
  equipped: EquippedCosmetics;
  isSyncing: boolean;
  syncError: string | null;
  onSelectSquare: (leg: HobbyLeg, squareId: string | null) => void;
  onToggleLog: () => void;
  onToggleBossLog: () => void;
  onToggleInventory: () => void;
  onSync: () => void;
}

interface ViewportTransform {
  x: number;
  y: number;
  scale: number;
}

interface TooltipState {
  square: PositionedSquare;
  clientX: number;
  clientY: number;
}

const MAX_SCALE = 3.0;
const MIN_ZOOM_OUT_RATIO = 0.84;

function octagonPoints(radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = ((i * 45 + 22.5) * Math.PI) / 180;
    pts.push(
      `${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`
    );
  }
  return pts.join(" ");
}

function starburstPoints(outerR: number, innerR: number, spikes = 12): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = ((i * 360) / (spikes * 2) - 90) * (Math.PI / 180);
    pts.push(`${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(" ");
}

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatSyncTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Synced";
  return `Synced ${parsed.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function toRoman(num: number): string {
  const map: [number, string][] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = Math.max(0, Math.floor(num));
  let out = "";
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

/** Standard Witcher double-bevelled metallic square with inner corner notches */
function WitcherSquareFrame({
  x,
  y,
  size,
  outerStroke,
  innerStroke,
  notchFill,
  selected,
  hovered,
}: {
  x: number;
  y: number;
  size: number;
  outerStroke: string;
  innerStroke: string;
  notchFill: string;
  selected: boolean;
  hovered: boolean;
}) {
  const inset = 3.5;
  const n = 3.2;

  return (
    <>
      {(selected || hovered) && (
        <>
          <rect
            x={x - 3.5}
            y={y - 3.5}
            width={size + 7}
            height={size + 7}
            fill="none"
            stroke={selected ? "#e2ebf5" : "rgba(216, 228, 242, 0.55)"}
            strokeWidth={selected ? 1.4 : 1}
          />
          {selected && (
            <rect
              x={x - 6}
              y={y - 6}
              width={size + 12}
              height={size + 12}
              fill="none"
              stroke="rgba(226, 235, 245, 0.35)"
              strokeWidth="0.9"
            />
          )}
        </>
      )}

      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        fill="none"
        stroke={outerStroke}
        strokeWidth="1.5"
      />
      <rect
        x={x + inset}
        y={y + inset}
        width={size - inset * 2}
        height={size - inset * 2}
        fill="none"
        stroke={innerStroke}
        strokeWidth="0.9"
      />
      <rect x={x + 1.2} y={y + 1.2} width={n} height={n} fill={notchFill} />
      <rect x={x + size - 1.2 - n} y={y + 1.2} width={n} height={n} fill={notchFill} />
      <rect x={x + 1.2} y={y + size - 1.2 - n} width={n} height={n} fill={notchFill} />
      <rect
        x={x + size - 1.2 - n}
        y={y + size - 1.2 - n}
        width={n}
        height={n}
        fill={notchFill}
      />
    </>
  );
}

/** Option 1 Boss Square (every 5th square): Gilded Signet with double-bevel + L corner brackets + top crest */
function BossSignetFrame({
  x,
  y,
  size,
  unlocked,
  selected,
  hovered,
  outerStroke,
  innerStroke,
  bracketStroke,
}: {
  x: number;
  y: number;
  size: number;
  unlocked: boolean;
  selected: boolean;
  hovered: boolean;
  outerStroke?: string;
  innerStroke?: string;
  bracketStroke?: string;
}) {
  const outerColor =
    outerStroke ??
    (unlocked ? (hovered || selected ? "#f5dc93" : "#e0bc64") : "#343e4d");
  const innerColor = innerStroke ?? (unlocked ? "#8f7230" : "#222934");
  const bracketColor = bracketStroke ?? (unlocked ? "#f0d386" : "#3b4657");
  const b = 5; // bracket overhang
  const arm = 11; // L-arm length
  const cx = x + size / 2;

  return (
    <>
      {(selected || hovered) && unlocked && (
        <rect
          x={x - 7.5}
          y={y - 7.5}
          width={size + 15}
          height={size + 15}
          fill="none"
          stroke={selected ? "#f5df9c" : "rgba(240, 211, 134, 0.55)"}
          strokeWidth={selected ? 1.4 : 1}
        />
      )}

      {/* Faint outer halo border */}
      <rect
        x={x - 2.5}
        y={y - 2.5}
        width={size + 5}
        height={size + 5}
        fill="none"
        stroke={outerColor}
        strokeWidth="0.9"
        opacity={unlocked ? 0.6 : 0.4}
      />

      {/* Primary double-bevel frame */}
      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        fill="none"
        stroke={outerColor}
        strokeWidth="1.8"
      />
      <rect
        x={x + 4}
        y={y + 4}
        width={size - 8}
        height={size - 8}
        fill="none"
        stroke={innerColor}
        strokeWidth="1"
      />

      {/* Extended L-shaped corner brackets */}
      <polyline
        points={`${x - b},${y - b + arm} ${x - b},${y - b} ${x - b + arm},${y - b}`}
        fill="none"
        stroke={bracketColor}
        strokeWidth="1.6"
      />
      <polyline
        points={`${x + size + b - arm},${y - b} ${x + size + b},${y - b} ${x + size + b},${y - b + arm}`}
        fill="none"
        stroke={bracketColor}
        strokeWidth="1.6"
      />
      <polyline
        points={`${x - b},${y + size + b - arm} ${x - b},${y + size + b} ${x - b + arm},${y + size + b}`}
        fill="none"
        stroke={bracketColor}
        strokeWidth="1.6"
      />
      <polyline
        points={`${x + size + b - arm},${y + size + b} ${x + size + b},${y + size + b} ${x + size + b},${y + size + b - arm}`}
        fill="none"
        stroke={bracketColor}
        strokeWidth="1.6"
      />

      {/* Top signet crest */}
      <polygon
        points={`${cx},${y - 9.5} ${cx + 4.5},${y - 4} ${cx},${y - 1.5} ${cx - 4.5},${y - 4}`}
        fill={bracketColor}
      />
    </>
  );
}

/**
 * 5-Level PFP Medallion Progression driven by total Boss Squares unlocked:
 * Lvl 0: clean steel octagon
 * Lvl 1: gold outline (no top triangle)
 * Lvl 2: thicker gold outline + 12-point starburst crest
 * Lvl 3: Lvl 2 + clockwise rotating Runic Halo ring
 * Lvl 4: Lvl 3 + secondary silver-platinum outer outline colour
 * Lvl 5+: Lvl 4 + counter-clockwise outer Runic Halo ring
 */
function MedallionProgression({
  hubRadius,
  bossLevel,
}: {
  hubRadius: number;
  bossLevel: number;
}) {
  const tier = Math.min(5, Math.max(0, bossLevel));
  const outerOct = useMemo(() => octagonPoints(hubRadius), [hubRadius]);
  const midOct = useMemo(() => octagonPoints(hubRadius - 5), [hubRadius]);
  const lvl4Oct = useMemo(() => octagonPoints(hubRadius + 5.5), [hubRadius]);
  const starburst = useMemo(
    () => starburstPoints(hubRadius + 18, hubRadius + 5, 12),
    [hubRadius]
  );

  const haloInnerR = hubRadius + 14;
  const haloOuterR = hubRadius + 24;

  return (
    <>
      {/* Level 5+: Second outer halo ring rotating counter-clockwise */}
      {tier >= 5 && (
        <g className="halo-spin-ccw" opacity="0.82">
          <circle
            cx="0"
            cy="0"
            r={haloOuterR}
            fill="none"
            stroke="#cfe2fa"
            strokeWidth="1.15"
            strokeDasharray="8 6"
          />
          <rect
            x={-2.5}
            y={-haloOuterR - 2.5}
            width="5"
            height="5"
            transform={`rotate(45 0 ${-haloOuterR})`}
            fill="#e4effd"
          />
          <rect
            x={-2.5}
            y={haloOuterR - 2.5}
            width="5"
            height="5"
            transform={`rotate(45 0 ${haloOuterR})`}
            fill="#e4effd"
          />
          <rect
            x={-haloOuterR - 2.5}
            y={-2.5}
            width="5"
            height="5"
            transform={`rotate(45 ${-haloOuterR} 0)`}
            fill="#f0d386"
          />
          <rect
            x={haloOuterR - 2.5}
            y={-2.5}
            width="5"
            height="5"
            transform={`rotate(45 ${haloOuterR} 0)`}
            fill="#f0d386"
          />
        </g>
      )}

      {/* Level 3+: Clockwise rotating Runic Halo ring (from Boss Option 5) */}
      {tier >= 3 && (
        <g className="halo-spin-cw" opacity="0.85">
          <circle
            cx="0"
            cy="0"
            r={haloInnerR}
            fill="none"
            stroke="#e0bc64"
            strokeWidth="1.2"
            strokeDasharray="6 5"
          />
          <rect
            x={-2.5}
            y={-haloInnerR - 2.5}
            width="5"
            height="5"
            transform={`rotate(45 0 ${-haloInnerR})`}
            fill="#f0d386"
          />
          <rect
            x={-2.5}
            y={haloInnerR - 2.5}
            width="5"
            height="5"
            transform={`rotate(45 0 ${haloInnerR})`}
            fill="#f0d386"
          />
          <rect
            x={-haloInnerR - 2.5}
            y={-2.5}
            width="5"
            height="5"
            transform={`rotate(45 ${-haloInnerR} 0)`}
            fill="#f0d386"
          />
          <rect
            x={haloInnerR - 2.5}
            y={-2.5}
            width="5"
            height="5"
            transform={`rotate(45 ${haloInnerR} 0)`}
            fill="#f0d386"
          />
        </g>
      )}

      {/* Level 2+: 12-point forged starburst crest */}
      {tier >= 2 && (
        <polygon
          points={starburst}
          fill="none"
          stroke="#d9b45b"
          strokeWidth="1.15"
          opacity="0.72"
        />
      )}

      {/* Level 4+: Secondary outer outline in luminous silver-platinum */}
      {tier >= 4 && (
        <polygon
          points={lvl4Oct}
          fill="none"
          stroke="#d6e6fa"
          strokeWidth="1.8"
          opacity="0.88"
        />
      )}

      {/* Level 0 subtle ambient bevel */}
      {tier === 0 && (
        <polygon
          points={octagonPoints(hubRadius + 10)}
          fill="none"
          stroke="url(#medallion-split-steel)"
          strokeWidth="1"
          opacity="0.4"
        />
      )}

      {/* Main octagonal chassis: Steel (Lvl 0) -> Gold (Lvl 1) -> Thicker Gold (Lvl 2+) */}
      <polygon
        points={outerOct}
        fill="#0a0c11"
        stroke={tier === 0 ? "url(#medallion-split-steel)" : "#e0bc64"}
        strokeWidth={tier >= 2 ? 3.2 : tier === 1 ? 2.2 : 2}
      />

      <polygon
        points={midOct}
        fill="none"
        stroke={tier >= 1 ? "rgba(224, 188, 100, 0.45)" : "rgba(166, 184, 204, 0.32)"}
        strokeWidth="1"
      />
    </>
  );
}

export function SpiderCanvas({
  data,
  selectedLegId,
  selectedSquareId,
  isLogOpen,
  isBossLogOpen,
  isInventoryOpen,
  equipped,
  isSyncing,
  syncError,
  onSelectSquare,
  onToggleLog,
  onToggleBossLog,
  onToggleInventory,
  onSync,
}: SpiderCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const layout = useMemo(() => computeSpiderLayout(data), [data]);

  const [transform, setTransform] = useState<ViewportTransform>({
    x: 0,
    y: 0,
    scale: 1,
  });
  const [hasMounted, setHasMounted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredSquareId, setHoveredSquareId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  // PFP celebration state (8-bit fireworks + transient count banner)
  const [burstId, setBurstId] = useState(0);
  const [showHubBanner, setShowHubBanner] = useState(false);
  const bannerTimerRef = useRef<number | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  // Active pointers for native 2-finger pinch-to-zoom on mobile without zooming the browser page
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
  } | null>(null);

  const computeFitTransform = useCallback((): ViewportTransform => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0, scale: 1 };
    const rect = el.getBoundingClientRect();
    const padX = Math.max(24, rect.width * 0.035);
    const padY = Math.max(28, rect.height * 0.045);
    const availW = Math.max(200, rect.width - padX * 2);
    const availH = Math.max(200, rect.height - padY * 2);

    const scaleX = availW / Math.max(1, layout.bounds.width);
    const scaleY = availH / Math.max(1, layout.bounds.height);
    const scale = Math.min(MAX_SCALE, Math.max(0.12, Math.min(scaleX, scaleY)));

    const centerX = (layout.bounds.minX + layout.bounds.maxX) / 2;
    const centerY = (layout.bounds.minY + layout.bounds.maxY) / 2;

    return {
      x: rect.width / 2 - centerX * scale,
      y: rect.height / 2 - centerY * scale,
      scale,
    };
  }, [layout.bounds]);

  const minScaleRef = useRef<number>(0.28);

  const handleFit = useCallback(() => {
    const fit = computeFitTransform();
    minScaleRef.current = fit.scale * MIN_ZOOM_OUT_RATIO;
    setTransform(fit);
  }, [computeFitTransform]);

  useEffect(() => {
    const fit = computeFitTransform();
    minScaleRef.current = fit.scale * MIN_ZOOM_OUT_RATIO;
    setTransform(fit);
    setHasMounted(true);

    const onResize = () => {
      const nextFit = computeFitTransform();
      minScaleRef.current = nextFit.scale * MIN_ZOOM_OUT_RATIO;
      setTransform(nextFit);
    };
    window.addEventListener("resize", onResize);

    const el = containerRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        const nextFit = computeFitTransform();
        minScaleRef.current = nextFit.scale * MIN_ZOOM_OUT_RATIO;
        setTransform(nextFit);
      });
      observer.observe(el);
    }

    return () => {
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [computeFitTransform]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const handleHubClick = useCallback(() => {
    setBurstId((n) => n + 1);
    setShowHubBanner(true);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setShowHubBanner(false);
    }, 3800);
  }, []);

  const zoomBy = useCallback(
    (factor: number, anchorX?: number, anchorY?: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = anchorX ?? rect.width / 2;
      const cy = anchorY ?? rect.height / 2;
      const dynamicMinScale = minScaleRef.current;

      setTransform((prev) => {
        const nextScale = Math.min(
          MAX_SCALE,
          Math.max(dynamicMinScale, prev.scale * factor)
        );
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: cx - (cx - prev.x) * ratio,
          y: cy - (cy - prev.y) * ratio,
        };
      });
    },
    []
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const isEmbedded = typeof window !== "undefined" && window.self !== window.top;
      if (isEmbedded && !e.ctrlKey && !e.metaKey) return;

      e.preventDefault();
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      zoomBy(factor, pointerX, pointerY);
    },
    [zoomBy]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (e.pointerType === "mouse" && target?.closest("[data-interactive='true']")) {
        return;
      }

      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointersRef.current.size === 2) {
        // Transition cleanly into 2-finger pinch-to-zoom
        dragRef.current = null;
        setIsDragging(false);
        setTooltip(null);
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchRef.current = {
          dist: Math.max(1, dist),
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
        };
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        return;
      }

      if (target?.closest("[data-interactive='true']")) return;

      setShowHubBanner(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      setTooltip(null);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: transform.x,
        originY: transform.y,
        moved: false,
      };
    },
    [transform.x, transform.y]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Handle 2-finger pinch-to-zoom + midpoint pan cleanly on mobile
      if (activePointersRef.current.size === 2 && pinchRef.current) {
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const pts = Array.from(activePointersRef.current.values());
        const nextDist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const nextMidX = (pts[0].x + pts[1].x) / 2;
        const nextMidY = (pts[0].y + pts[1].y) / 2;

        const scaleFactor = nextDist / pinchRef.current.dist;
        const panDx = nextMidX - pinchRef.current.midX;
        const panDy = nextMidY - pinchRef.current.midY;
        const anchorX = nextMidX - rect.left;
        const anchorY = nextMidY - rect.top;
        const dynamicMinScale = minScaleRef.current;

        setTransform((prev) => {
          const nextScale = Math.min(
            MAX_SCALE,
            Math.max(dynamicMinScale, prev.scale * scaleFactor)
          );
          const ratio = nextScale / prev.scale;
          return {
            scale: nextScale,
            x: anchorX - (anchorX - prev.x) * ratio + panDx,
            y: anchorY - (anchorY - prev.y) * ratio + panDy,
          };
        });

        pinchRef.current = { dist: nextDist, midX: nextMidX, midY: nextMidY };
        return;
      }

      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
      setTransform((prev) => ({
        ...prev,
        x: drag.originX + dx,
        y: drag.originY + dy,
      }));
    },
    []
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      activePointersRef.current.delete(e.pointerId);
      if (activePointersRef.current.size < 2) {
        pinchRef.current = null;
      }
      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        dragRef.current = null;
        setIsDragging(false);
      }
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    []
  );

  const hubInnerOct = useMemo(
    () => octagonPoints(layout.hubRadius - 9),
    [layout.hubRadius]
  );

  const hubScreenX = transform.x;
  const hubScreenY = transform.y;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative h-screen w-screen overflow-hidden select-none touch-none bg-[#040507] ${
        isDragging ? "cursor-grabbing" : "cursor-grab"
      }`}
      style={{
        backgroundImage: [
          "radial-gradient(ellipse 36% 36% at 22% 22%, rgba(56, 102, 184, 0.14) 0%, rgba(4, 5, 7, 0) 72%)",
          "radial-gradient(ellipse 38% 36% at 22% 62%, rgba(44, 118, 72, 0.14) 0%, rgba(4, 5, 7, 0) 72%)",
          "radial-gradient(ellipse 34% 30% at 78% 20%, rgba(164, 68, 42, 0.13) 0%, rgba(4, 5, 7, 0) 72%)",
          "radial-gradient(ellipse 32% 28% at 79% 44%, rgba(124, 72, 178, 0.12) 0%, rgba(4, 5, 7, 0) 72%)",
          "radial-gradient(ellipse 38% 36% at 78% 66%, rgba(168, 52, 112, 0.14) 0%, rgba(4, 5, 7, 0) 72%)",
          "radial-gradient(ellipse 36% 30% at 50% 88%, rgba(186, 152, 44, 0.13) 0%, rgba(4, 5, 7, 0) 72%)",
        ].join(", "),
      }}
    >
      {/* Backdrop grid style (Inventory cosmetic selectable) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={
          equipped.backdrop === "backdrop-radar"
            ? {
                backgroundImage:
                  "repeating-radial-gradient(circle at 50% 54%, rgba(120, 152, 188, 0.055) 0 1px, transparent 1px 86px)",
              }
            : equipped.backdrop === "backdrop-starfield"
              ? {
                  backgroundImage:
                    "radial-gradient(rgba(196, 218, 248, 0.14) 1px, transparent 1px), radial-gradient(rgba(224, 188, 100, 0.1) 1px, transparent 1px)",
                  backgroundSize: "74px 74px, 118px 118px",
                  backgroundPosition: "0 0, 34px 48px",
                }
              : equipped.backdrop === "backdrop-topo"
                ? {
                    backgroundImage:
                      "repeating-radial-gradient(ellipse 140% 70% at 50% 50%, rgba(148, 168, 192, 0.045) 0 1px, transparent 1px 58px)",
                  }
                : equipped.backdrop === "backdrop-blueprint"
                  ? {
                      backgroundImage: [
                        "linear-gradient(to right, rgba(120, 150, 184, 0.04) 1px, transparent 1px)",
                        "linear-gradient(to bottom, rgba(120, 150, 184, 0.04) 1px, transparent 1px)",
                      ].join(", "),
                      backgroundSize: "48px 48px",
                    }
                  : {
                      backgroundImage: [
                        "linear-gradient(to right, rgba(255, 255, 255, 0.024) 1px, transparent 1px)",
                        "linear-gradient(to bottom, rgba(255, 255, 255, 0.024) 1px, transparent 1px)",
                        "linear-gradient(to right, rgba(255, 255, 255, 0.038) 1px, transparent 1px)",
                        "linear-gradient(to bottom, rgba(255, 255, 255, 0.038) 1px, transparent 1px)",
                      ].join(", "),
                      backgroundSize: "36px 36px, 36px 36px, 144px 144px, 144px 144px",
                      maskImage:
                        "radial-gradient(ellipse 84% 84% at 50% 50%, black 42%, transparent 100%)",
                      WebkitMaskImage:
                        "radial-gradient(ellipse 84% 84% at 50% 50%, black 42%, transparent 100%)",
                    }
        }
      />

      {/* Optional equipped ambient aura tint overlay */}
      {equipped.aura !== "default" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              equipped.aura === "aura-gold-embers"
                ? "radial-gradient(circle at 50% 55%, rgba(224, 188, 100, 0.09), transparent 64%)"
                : equipped.aura === "aura-silver-wolf"
                  ? "radial-gradient(circle at 50% 50%, rgba(196, 218, 242, 0.09), transparent 64%)"
                  : equipped.aura === "aura-crimson"
                    ? "radial-gradient(circle at 50% 50%, rgba(212, 72, 92, 0.1), transparent 64%)"
                    : equipped.aura === "aura-emerald"
                      ? "radial-gradient(circle at 50% 50%, rgba(72, 196, 126, 0.09), transparent 64%)"
                      : equipped.aura === "aura-violet"
                        ? "radial-gradient(circle at 50% 50%, rgba(164, 112, 232, 0.1), transparent 64%)"
                        : "radial-gradient(circle at 50% 50%, transparent 48%, rgba(245, 158, 11, 0.11) 100%)",
          }}
        />
      )}

      {/* Subtle drifting atmospheric background particles */}
      <BackgroundParticles auraId={equipped.aura} />

      {/* 8-bit square pixel fireworks / equipped click effect overlay */}
      <FireworksBurst
        burstId={burstId}
        originX={hubScreenX}
        originY={hubScreenY}
        effectId={equipped.clickEffect}
      />

      {/* Subtle dark metallic inset frame behind SVG so all 3 wing headings keep identical brightness */}
      <div
        className="pointer-events-none fixed inset-3 z-[1] border border-[#5d7087]/18"
        style={{
          boxShadow:
            "inset 0 0 0 1px rgba(4, 5, 7, 0.92), inset 0 0 110px rgba(0, 0, 0, 0.55)",
        }}
      />

      <svg
        className="relative z-[2] h-full w-full"
        role="img"
        aria-label="Alex Fatuliaj Hobby Skill Tree"
      >
        <defs>
          <clipPath id="hub-avatar-oct-clip">
            <polygon points={hubInnerOct} />
          </clipPath>

          {/* Per-hue Witcher radial fills */}
          <radialGradient id="witcher-fill-blue" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#265da8" />
            <stop offset="55%" stopColor="#12315e" />
            <stop offset="100%" stopColor="#08162d" />
          </radialGradient>

          <radialGradient id="witcher-fill-green" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#257548" />
            <stop offset="55%" stopColor="#114026" />
            <stop offset="100%" stopColor="#071e12" />
          </radialGradient>

          <radialGradient id="witcher-fill-rust" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#9c462d" />
            <stop offset="55%" stopColor="#572416" />
            <stop offset="100%" stopColor="#291009" />
          </radialGradient>

          <radialGradient id="witcher-fill-purple" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#6c459c" />
            <stop offset="55%" stopColor="#3b2259" />
            <stop offset="100%" stopColor="#1b0e2b" />
          </radialGradient>

          <radialGradient id="witcher-fill-magenta" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#9c386e" />
            <stop offset="55%" stopColor="#571b3c" />
            <stop offset="100%" stopColor="#290b1c" />
          </radialGradient>

          <radialGradient id="witcher-fill-yellow" cx="50%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#a6862a" />
            <stop offset="55%" stopColor="#5c4914" />
            <stop offset="100%" stopColor="#292008" />
          </radialGradient>

          <radialGradient id="witcher-pipeline-fill" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stopColor="#3a2d17" />
            <stop offset="65%" stopColor="#1b160e" />
            <stop offset="100%" stopColor="#0e0c09" />
          </radialGradient>

          <radialGradient id="witcher-locked-fill" cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor="#11141c" />
            <stop offset="100%" stopColor="#080a0e" />
          </radialGradient>

          {/* Subtle per-hue hover/selection and recent-branch glows */}
          <filter id="witcher-glow-blue" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.28  0 0 0 0 0.54  0 0 0 0 0.90  0 0 0 0.58 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <filter id="witcher-glow-green" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.24  0 0 0 0 0.68  0 0 0 0 0.44  0 0 0 0.58 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <filter id="witcher-glow-rust" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.78  0 0 0 0 0.36  0 0 0 0 0.24  0 0 0 0.58 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <filter id="witcher-glow-purple" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.60  0 0 0 0 0.40  0 0 0 0 0.85  0 0 0 0.58 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <filter id="witcher-glow-magenta" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.78  0 0 0 0 0.30  0 0 0 0 0.56  0 0 0 0.58 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <filter id="witcher-glow-yellow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.70  0 0 0 0 0.24  0 0 0 0.58 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <filter id="witcher-glow-boss" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="5.5" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.90  0 0 0 0 0.72  0 0 0 0 0.34  0 0 0 0.52 0" result="tinted" />
            <feMerge><feMergeNode in="tinted" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>

          <linearGradient id="medallion-split-steel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6c99d6" stopOpacity="0.9" />
            <stop offset="35%" stopColor="#72b38c" stopOpacity="0.7" />
            <stop offset="68%" stopColor="#9f78cc" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#c9659a" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="productive-underline" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5582c8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#4e9468" stopOpacity="0.85" />
          </linearGradient>

          <linearGradient id="creative-underline" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b8593d" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#9268bf" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#bd4f89" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        <g
          transform={`translate(${transform.x.toFixed(2)}, ${transform.y.toFixed(2)}) scale(${transform.scale.toFixed(4)})`}
          style={{
            opacity: hasMounted ? 1 : 0,
            transition: isDragging ? "none" : "opacity 220ms ease-out",
          }}
        >
          {/* Side headings (identical #b8c4d1 silver-grey across all 3 wings) */}
          <g className="pointer-events-none">
            <text
              x={layout.productiveHeader.x}
              y={layout.productiveHeader.y}
              textAnchor="end"
              fill="#b8c4d1"
              fontSize="17"
              fontWeight="600"
              letterSpacing="0.22em"
              className="font-display"
            >
              PRODUCTIVE
            </text>

            <text
              x={layout.creativeHeader.x}
              y={layout.creativeHeader.y}
              textAnchor="start"
              fill="#b8c4d1"
              fontSize="17"
              fontWeight="600"
              letterSpacing="0.22em"
              className="font-display"
            >
              CREATIVE
            </text>

            {layout.personalHeader && (
              <text
                x={layout.personalHeader.x}
                y={layout.personalHeader.y}
                textAnchor="end"
                fill="#b8c4d1"
                fontSize="17"
                fontWeight="600"
                letterSpacing="0.22em"
                className="font-display"
              >
                PERSONAL
              </text>
            )}
          </g>

          {/* Horizontal Spider Legs */}
          {layout.legs.map((pLeg) => {
            const theme = getHobbyTheme(pLeg.leg.name, pLeg.side);
            const isSelectedLeg = selectedLegId === pLeg.leg.id;
            const hasActiveProgress =
              pLeg.leg.earnedSquares > 0 || pLeg.leg.partialCount > 0;
            const isRecent = pLeg.leg.isRecent;
            const femurRailColor =
              hasActiveProgress || isSelectedLeg ? theme.railActive : "#2d3542";

            const lastActive = [...pLeg.squares]
              .reverse()
              .find(
                (s) => s.square.kind === "earned" || s.square.kind === "partial"
              );

            return (
              <g key={pLeg.leg.id}>
                {/* Twin-rail engraved femur (respects equipped rail style) */}
                <path
                  d={pLeg.femurPath}
                  fill="none"
                  stroke={
                    hasActiveProgress && equipped.rail === "rail-filigree"
                      ? "#e0bc64"
                      : femurRailColor
                  }
                  strokeWidth={
                    hasActiveProgress && equipped.rail === "rail-plasma" ? "5.2" : "4.4"
                  }
                  strokeDasharray={
                    equipped.rail === "rail-schematic" ? "8 5" : undefined
                  }
                  filter={
                    hasActiveProgress && equipped.rail === "rail-plasma"
                      ? theme.glowFilter
                      : undefined
                  }
                  strokeLinejoin="miter"
                />
                <path
                  d={pLeg.femurPath}
                  fill="none"
                  stroke="#050608"
                  strokeWidth="2.1"
                  strokeLinejoin="miter"
                />

                {/* Subtle neon recency shimmer or equipped Energy Pulse Conduits */}
                {(isRecent || (hasActiveProgress && equipped.rail === "rail-pulse")) && (
                  <path
                    d={pLeg.femurPath}
                    fill="none"
                    stroke={theme.glyphUnlocked}
                    strokeWidth="2"
                    strokeDasharray="16 48"
                    strokeLinecap="round"
                    opacity="0.72"
                    filter={theme.glowFilter}
                    className="rail-sparkle-flow"
                  />
                )}

                {/* Twin-rail horizontal spine */}
                <path
                  d={pLeg.spinePath}
                  fill="none"
                  stroke="#242b36"
                  strokeWidth="4.2"
                />
                <path
                  d={pLeg.spinePath}
                  fill="none"
                  stroke="#050608"
                  strokeWidth="2"
                />

                {/* Lit twin-rail spine up to furthest earned/partial square */}
                {lastActive && (
                  <>
                    <line
                      x1={pLeg.knee.x}
                      y1={pLeg.knee.y}
                      x2={lastActive.cx}
                      y2={lastActive.cy}
                      stroke={theme.railActive}
                      strokeWidth="4.4"
                    />
                    <line
                      x1={pLeg.knee.x}
                      y1={pLeg.knee.y}
                      x2={lastActive.cx}
                      y2={lastActive.cy}
                      stroke="#050608"
                      strokeWidth="2.1"
                    />
                    {isRecent && (
                      <line
                        x1={pLeg.knee.x}
                        y1={pLeg.knee.y}
                        x2={lastActive.cx}
                        y2={lastActive.cy}
                        stroke={theme.glyphUnlocked}
                        strokeWidth="2.1"
                        strokeDasharray="16 48"
                        strokeLinecap="round"
                        opacity="0.78"
                        filter={theme.glowFilter}
                        className="rail-sparkle-flow"
                      />
                    )}
                  </>
                )}

                {/* Diamond steel rivets at hub socket and knee joint */}
                <rect
                  x={pLeg.hubAnchor.x - 2.6}
                  y={pLeg.hubAnchor.y - 2.6}
                  width="5.2"
                  height="5.2"
                  transform={`rotate(45 ${pLeg.hubAnchor.x} ${pLeg.hubAnchor.y})`}
                  fill="#0a0c10"
                  stroke={femurRailColor}
                  strokeWidth="1.15"
                />
                <rect
                  x={pLeg.knee.x - 4}
                  y={pLeg.knee.y - 4}
                  width="8"
                  height="8"
                  transform={`rotate(45 ${pLeg.knee.x} ${pLeg.knee.y})`}
                  fill="#0a0c10"
                  stroke={femurRailColor}
                  strokeWidth="1.35"
                />

                {/* Clickable Branch Title matched to branch colour + gilded Mastery Seal */}
                <g
                  data-interactive="true"
                  onClick={() => onSelectSquare(pLeg.leg, null)}
                  className="cursor-pointer group"
                >
                  <text
                    x={pLeg.labelPoint.x}
                    y={pLeg.labelPoint.y}
                    textAnchor={pLeg.labelAnchor}
                    fill={isSelectedLeg ? "#f4f7fb" : theme.borderOuter}
                    fontSize="14"
                    fontWeight="500"
                    letterSpacing="0.14em"
                    className="font-display transition-colors duration-150 group-hover:fill-white"
                  >
                    {pLeg.leg.name.toUpperCase()}
                    {pLeg.leg.bossSquares > 0 && (
                      <tspan fill="#e0bc64" fontWeight="600">
                        {"  "}{toRoman(pLeg.leg.bossSquares)}
                      </tspan>
                    )}
                  </text>
                </g>

                {/* Ornate Square Nodes (with Option 1 Gilded Signet on every 5th square) */}
                {pLeg.squares.map((pSq) => {
                  const { square } = pSq;
                  const isHovered = hoveredSquareId === square.id;
                  const isSelected = selectedSquareId === square.id;

                  // First 3 unmarked faded squares step down 0.56 -> 0.34 -> 0.16; 4th+ stay at 0.16
                  const backlogOpacity =
                    square.kind === "backlog"
                      ? isHovered || isSelected
                        ? Math.max(0.55, [0.56, 0.34, 0.16][pSq.ghostOrder] ?? 0.16)
                        : [0.56, 0.34, 0.16][pSq.ghostOrder] ?? 0.16
                      : 1;

                  const partialFillHeight =
                    square.kind === "partial"
                      ? Math.max(5, Math.round((pSq.size - 8) * square.progress))
                      : 0;
                  const partialFillY = pSq.y + pSq.size - 4 - partialFillHeight;

                  return (
                    <g
                      key={square.id}
                      data-interactive="true"
                      className="cursor-pointer"
                      opacity={backlogOpacity}
                      onMouseEnter={(e) => {
                        setHoveredSquareId(square.id);
                        setTooltip({
                          square: pSq,
                          clientX: e.clientX,
                          clientY: e.clientY,
                        });
                      }}
                      onMouseMove={(e) => {
                        setTooltip({
                          square: pSq,
                          clientX: e.clientX,
                          clientY: e.clientY,
                        });
                      }}
                      onMouseLeave={() => {
                        setHoveredSquareId((cur) =>
                          cur === square.id ? null : cur
                        );
                        setTooltip(null);
                      }}
                      onClick={() => onSelectSquare(pLeg.leg, square.id)}
                    >
                      {/* EARNED SQUARE (Standard or Option 1 Gilded Signet Boss Square) */}
                      {square.kind === "earned" && (
                        <g
                          filter={
                            square.isBoss
                              ? "url(#witcher-glow-boss)"
                              : isHovered || isSelected || isRecent
                                ? theme.glowFilter
                                : undefined
                          }
                        >
                          <rect
                            x={pSq.x}
                            y={pSq.y}
                            width={pSq.size}
                            height={pSq.size}
                            fill={`url(#${theme.gradId})`}
                          />
                          <HobbyGlyph
                            hobbyName={pLeg.leg.name}
                            x={pSq.x + 9}
                            y={pSq.y + 9}
                            size={pSq.size - 18}
                            color={square.isBoss ? "#f5f0df" : theme.glyphUnlocked}
                            opacity={isHovered || isSelected ? 1 : 0.94}
                          />
                          {square.isBoss ? (
                            <BossSignetFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              unlocked={true}
                              selected={isSelected}
                              hovered={isHovered}
                            />
                          ) : (
                            <WitcherSquareFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              outerStroke={
                                isHovered || isSelected
                                  ? "#e8f0f8"
                                  : theme.borderOuter
                              }
                              innerStroke={theme.borderInner}
                              notchFill={theme.borderOuter}
                              selected={isSelected}
                              hovered={isHovered}
                            />
                          )}
                          {/* Subtle neon pixel glints on branches posted within last 14 days */}
                          {isRecent && (
                            <>
                              <rect
                                x={pSq.x - 1.5}
                                y={pSq.y - 1.5}
                                width={pSq.size + 3}
                                height={pSq.size + 3}
                                fill="none"
                                stroke={theme.borderOuter}
                                strokeWidth="1"
                                className="sparkle-ring-pulse"
                              />
                              <polygon
                                points={`${pSq.x + 1},${pSq.y - 4.5} ${pSq.x + 2.5},${pSq.y - 1} ${pSq.x + 6},${pSq.y + 0.5} ${pSq.x + 2.5},${pSq.y + 2} ${pSq.x + 1},${pSq.y + 5.5} ${pSq.x - 0.5},${pSq.y + 2} ${pSq.x - 4},${pSq.y + 0.5} ${pSq.x - 0.5},${pSq.y - 1}`}
                                fill={square.isBoss ? "#f5df9c" : "#f0f7ff"}
                                className="sparkle-twinkle"
                              />
                              <polygon
                                points={`${pSq.x + pSq.size - 1},${pSq.y + pSq.size - 5.5} ${pSq.x + pSq.size + 0.5},${pSq.y + pSq.size - 2} ${pSq.x + pSq.size + 4},${pSq.y + pSq.size - 0.5} ${pSq.x + pSq.size + 0.5},${pSq.y + pSq.size + 1} ${pSq.x + pSq.size - 1},${pSq.y + pSq.size + 4.5} ${pSq.x + pSq.size - 2.5},${pSq.y + pSq.size + 1} ${pSq.x + pSq.size - 6},${pSq.y + pSq.size - 0.5} ${pSq.x + pSq.size - 2.5},${pSq.y + pSq.size - 2}`}
                                fill={theme.borderOuter}
                                className="sparkle-twinkle-delayed"
                              />
                            </>
                          )}
                        </g>
                      )}

                      {/* PARTIAL PROGRESS SQUARE (AlexVsChin / Vlog 10-post mechanic) */}
                      {square.kind === "partial" && (
                        <g
                          filter={
                            isHovered || isSelected || isRecent
                              ? theme.glowFilter
                              : undefined
                          }
                        >
                          <rect
                            x={pSq.x}
                            y={pSq.y}
                            width={pSq.size}
                            height={pSq.size}
                            fill="url(#witcher-locked-fill)"
                          />
                          <rect
                            x={pSq.x + 4}
                            y={partialFillY}
                            width={pSq.size - 8}
                            height={partialFillHeight}
                            fill={`url(#${theme.gradId})`}
                            opacity="0.92"
                          />
                          <line
                            x1={pSq.x + 4}
                            y1={partialFillY}
                            x2={pSq.x + pSq.size - 4}
                            y2={partialFillY}
                            stroke={theme.borderOuter}
                            strokeWidth="1"
                            opacity="0.75"
                          />
                          <HobbyGlyph
                            hobbyName={pLeg.leg.name}
                            x={pSq.x + 10}
                            y={pSq.y + 7}
                            size={pSq.size - 20}
                            color={theme.glyphUnlocked}
                            opacity={0.3}
                          />
                          <rect
                            x={pSq.x + 8}
                            y={pSq.cy - 8}
                            width={pSq.size - 16}
                            height={16}
                            fill="rgba(5, 7, 10, 0.86)"
                            stroke={theme.borderInner}
                            strokeWidth="0.9"
                          />
                          <text
                            x={pSq.cx}
                            y={pSq.cy + 3.5}
                            textAnchor="middle"
                            fill="#f0f5fa"
                            fontSize="10.5"
                            fontWeight="600"
                            className="font-mono"
                            style={{ fontVariantNumeric: "tabular-nums" }}
                          >
                            {square.filledCount}/{square.targetCount}
                          </text>
                          {square.isBoss ? (
                            <BossSignetFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              unlocked={true}
                              selected={isSelected}
                              hovered={isHovered}
                            />
                          ) : (
                            <WitcherSquareFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              outerStroke={
                                isHovered || isSelected
                                  ? "#e8f0f8"
                                  : theme.borderOuter
                              }
                              innerStroke={theme.borderInner}
                              notchFill={theme.borderOuter}
                              selected={isSelected}
                              hovered={isHovered}
                            />
                          )}
                          {isRecent && (
                            <rect
                              x={pSq.x + pSq.size - 1}
                              y={pSq.y - 1.5}
                              width="2.5"
                              height="2.5"
                              fill={theme.borderOuter}
                              className="sparkle-twinkle"
                            />
                          )}
                        </g>
                      )}

                      {/* PIPELINE SQUARE (In progress / Editing / Ready -> original gold, 50% more faded) */}
                      {square.kind === "pipeline" && (
                        <g opacity={isHovered || isSelected ? 0.88 : 0.5}>
                          <rect
                            x={pSq.x}
                            y={pSq.y}
                            width={pSq.size}
                            height={pSq.size}
                            fill="url(#witcher-pipeline-fill)"
                          />
                          <HobbyGlyph
                            hobbyName={pLeg.leg.name}
                            x={pSq.x + 9}
                            y={pSq.y + 9}
                            size={pSq.size - 18}
                            color="#d6ae5e"
                            opacity={isHovered || isSelected ? 0.95 : 0.74}
                          />
                          {square.isBoss ? (
                            <BossSignetFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              unlocked={false}
                              selected={isSelected}
                              hovered={isHovered}
                              outerStroke={
                                isHovered || isSelected ? "#e5c378" : "#9c7c3c"
                              }
                              innerStroke="#5c4823"
                              bracketStroke="#b89246"
                            />
                          ) : (
                            <WitcherSquareFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              outerStroke={
                                isHovered || isSelected ? "#e5c378" : "#9c7c3c"
                              }
                              innerStroke="#5c4823"
                              notchFill="#b89246"
                              selected={isSelected}
                              hovered={isHovered}
                            />
                          )}
                        </g>
                      )}

                      {/* UNMARKED BACKLOG SQUARE (n unmarked items = n faded squares: 0.56 -> 0.34 -> 0.16, 4th+ at 0.16) */}
                      {square.kind === "backlog" && (
                        <>
                          <rect
                            x={pSq.x}
                            y={pSq.y}
                            width={pSq.size}
                            height={pSq.size}
                            fill="url(#witcher-locked-fill)"
                          />
                          <HobbyGlyph
                            hobbyName={pLeg.leg.name}
                            x={pSq.x + 9}
                            y={pSq.y + 9}
                            size={pSq.size - 18}
                            color={
                              isHovered || isSelected
                                ? "#8c96a6"
                                : theme.glyphLocked
                            }
                            opacity={isHovered || isSelected ? 0.72 : 0.48}
                          />
                          {square.isBoss ? (
                            <BossSignetFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              unlocked={false}
                              selected={isSelected}
                              hovered={isHovered}
                              outerStroke={
                                isHovered || isSelected ? "#6b7687" : "#343e4d"
                              }
                              innerStroke={
                                isHovered || isSelected ? "#454e5c" : "#222934"
                              }
                              bracketStroke={
                                isHovered || isSelected ? "#758194" : "#3b4657"
                              }
                            />
                          ) : (
                            <WitcherSquareFrame
                              x={pSq.x}
                              y={pSq.y}
                              size={pSq.size}
                              outerStroke={
                                isHovered || isSelected ? "#6b7687" : "#343e4d"
                              }
                              innerStroke={
                                isHovered || isSelected ? "#454e5c" : "#222934"
                              }
                              notchFill={
                                isHovered || isSelected ? "#758194" : "#3b4657"
                              }
                              selected={isSelected}
                              hovered={isHovered}
                            />
                          )}
                        </>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Central Octagonal Medallion Hub with 5-level Boss Progression + Click Fireworks */}
          <g
            data-interactive="true"
            onClick={handleHubClick}
            className="cursor-pointer"
          >
            <MedallionProgression
              hubRadius={layout.hubRadius}
              bossLevel={
                equipped.medallion === "medallion-dual-halo"
                  ? Math.max(5, data.totalBossSquares)
                  : data.totalBossSquares
              }
            />
            {equipped.medallion === "medallion-prismatic" && (
              <polygon
                points={octagonPoints(layout.hubRadius + 5)}
                fill="none"
                stroke="url(#medallion-split-steel)"
                strokeWidth="2.4"
                opacity="0.92"
              />
            )}
            <image
              href="/alex-pixel-avatar.png?v=2"
              x={-(layout.hubRadius - 9)}
              y={-(layout.hubRadius - 9)}
              width={(layout.hubRadius - 9) * 2}
              height={(layout.hubRadius - 9) * 2}
              clipPath="url(#hub-avatar-oct-clip)"
              preserveAspectRatio="xMidYMid slice"
              style={{ imageRendering: "pixelated" }}
            />
            {equipped.medallion === "medallion-scanlines" && (
              <g clipPath="url(#hub-avatar-oct-clip)" opacity="0.28">
                {Array.from({ length: 24 }, (_, idx) => (
                  <line
                    key={idx}
                    x1={-layout.hubRadius}
                    y1={-layout.hubRadius + idx * 6}
                    x2={layout.hubRadius}
                    y2={-layout.hubRadius + idx * 6}
                    stroke="#7dd3fc"
                    strokeWidth="1"
                  />
                ))}
              </g>
            )}
            <polygon
              points={hubInnerOct}
              fill="none"
              stroke={
                data.totalBossSquares >= 1
                  ? "rgba(240, 211, 134, 0.45)"
                  : "rgba(216, 228, 240, 0.32)"
              }
              strokeWidth="1.2"
            />
          </g>
        </g>
      </svg>

      {/* Transient Celebration Plaque beneath PFP (appears on portrait click, auto-fades) */}
      {showHubBanner && (
        <div
          className="pointer-events-none fixed z-30 -translate-x-1/2 border border-[#d9b45b]/55 bg-[#090b10]/95 px-4 py-2 text-center shadow-2xl backdrop-blur-md"
          style={{
            left: hubScreenX,
            top: Math.min(
              typeof window !== "undefined" ? window.innerHeight - 86 : hubScreenY + 96,
              hubScreenY + layout.hubRadius * transform.scale + 20
            ),
            boxShadow:
              "inset 0 0 0 1px rgba(16, 20, 28, 0.92), 0 12px 32px rgba(0,0,0,0.75)",
          }}
        >
          <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-[#f0d386]">
            {data.totalEarnedSquares}{" "}
            {data.totalEarnedSquares === 1 ? "Square" : "Squares"} Unlocked
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
            {data.totalPostedItems} posted
            {data.totalBossSquares > 0
              ? ` · Boss Lvl ${data.totalBossSquares}`
              : ""}
          </p>
        </div>
      )}

      {/* Clean Hover Tooltip (greyed out for unmarked backlog squares) */}
      {tooltip &&
        (() => {
          const tipTheme = getHobbyTheme(
            tooltip.square.leg.name,
            tooltip.square.leg.side
          );
          const isBacklogTip = tooltip.square.square.kind === "backlog";
          return (
            <div
              className={`pointer-events-none fixed z-30 max-w-[270px] border px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-sm ${
                isBacklogTip
                  ? "border-neutral-600/35 bg-[#121418]/92 text-neutral-400"
                  : "border-[#6e8299]/40 bg-[#090b10]/95 text-neutral-100"
              }`}
              style={{
                boxShadow:
                  "inset 0 0 0 1px rgba(16, 20, 28, 0.9), 0 12px 32px rgba(0,0,0,0.75)",
                left: Math.min(
                  typeof window !== "undefined"
                    ? window.innerWidth - 286
                    : tooltip.clientX,
                  tooltip.clientX + 16
                ),
                top: Math.max(16, tooltip.clientY - 16),
              }}
            >
              {tooltip.square.square.kind === "earned" && (
                <div className="space-y-1">
                  <div
                    className="font-display text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: tipTheme.borderOuter }}
                  >
                    {tooltip.square.leg.name}
                  </div>
                  {tooltip.square.square.items.length === 1 ? (
                    <>
                      <p className="font-medium leading-snug text-neutral-100">
                        {tooltip.square.square.items[0].name}
                      </p>
                      {tooltip.square.square.items[0].date && (
                        <p className="font-mono text-[11px] text-neutral-400">
                          {formatShortDate(tooltip.square.square.items[0].date)}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="font-medium leading-snug text-neutral-100">
                      {tooltip.square.square.items.length} posted entries completed
                    </p>
                  )}
                </div>
              )}

              {tooltip.square.square.kind === "partial" && (
                <div className="space-y-1">
                  <div
                    className="font-display text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: tipTheme.borderOuter }}
                  >
                    {tooltip.square.leg.name}
                  </div>
                  <p className="font-mono text-xs font-semibold text-neutral-100">
                    {tooltip.square.square.filledCount} /{" "}
                    {tooltip.square.square.targetCount} posts
                  </p>
                  {tooltip.square.square.items.length > 0 && (
                    <p className="truncate text-[11px] text-neutral-400">
                      Latest:{" "}
                      {
                        tooltip.square.square.items[
                          tooltip.square.square.items.length - 1
                        ].name
                      }
                    </p>
                  )}
                </div>
              )}

              {tooltip.square.square.kind === "pipeline" && (
                <div className="space-y-1">
                  <div
                    className="font-display text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: tipTheme.borderOuter }}
                  >
                    {tooltip.square.leg.name}
                  </div>
                  <p className="font-medium leading-snug text-neutral-100">
                    {tooltip.square.square.items[0]?.name}
                  </p>
                </div>
              )}

              {tooltip.square.square.kind === "backlog" && (
                <div className="space-y-1">
                  <div className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                    {tooltip.square.leg.name}
                  </div>
                  <p className="font-medium leading-snug text-neutral-400">
                    {tooltip.square.square.items[0]?.name}
                  </p>
                </div>
              )}
            </div>
          );
        })()}

      {/* Top-Left Utility Buttons: Shipped Log, Boss Log, Inventory */}
      <div className="fixed left-6 top-6 z-20 flex items-center gap-2">
        <button
          type="button"
          data-interactive="true"
          onClick={onToggleLog}
          title="Shipped Log"
          aria-label="Open shipped log"
          aria-expanded={isLogOpen}
          className={`flex h-10 w-10 items-center justify-center border bg-[#090b10]/90 shadow-xl backdrop-blur-md transition-colors duration-150 ${
            isLogOpen
              ? "border-[#d9b45b]/65 text-[#f0d386]"
              : "border-[#65778c]/35 text-neutral-400 hover:border-[#9eb4cc]/55 hover:text-neutral-100"
          }`}
          style={{
            boxShadow: "inset 0 0 0 1px rgba(4, 5, 7, 0.92)",
          }}
        >
          <ScrollText className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <button
          type="button"
          data-interactive="true"
          onClick={onToggleBossLog}
          title="Boss Log"
          aria-label="Open boss log"
          aria-expanded={isBossLogOpen}
          className={`flex h-10 w-10 items-center justify-center border bg-[#090b10]/90 shadow-xl backdrop-blur-md transition-colors duration-150 ${
            isBossLogOpen
              ? "border-[#e0bc64]/75 text-[#f0d386]"
              : "border-[#65778c]/35 text-neutral-400 hover:border-[#e0bc64]/55 hover:text-[#f0d386]"
          }`}
          style={{
            boxShadow: "inset 0 0 0 1px rgba(4, 5, 7, 0.92)",
          }}
        >
          <Award className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <button
          type="button"
          data-interactive="true"
          onClick={onToggleInventory}
          title="Inventory"
          aria-label="Open inventory"
          aria-expanded={isInventoryOpen}
          className={`flex h-10 w-10 items-center justify-center border bg-[#090b10]/90 shadow-xl backdrop-blur-md transition-colors duration-150 ${
            isInventoryOpen
              ? "border-[#e0bc64]/75 text-[#f0d386]"
              : "border-[#65778c]/35 text-neutral-400 hover:border-[#9eb4cc]/55 hover:text-neutral-100"
          }`}
          style={{
            boxShadow: "inset 0 0 0 1px rgba(4, 5, 7, 0.92)",
          }}
        >
          <Backpack className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Subtle Sync Error Banner */}
      {syncError && (
        <div className="fixed bottom-16 right-6 z-20 border border-red-500/35 bg-[#191113]/95 px-3 py-2 text-xs text-red-300 shadow-lg backdrop-blur-sm">
          {syncError}
        </div>
      )}

      {/* Minimal Floating Bottom-Right Controls */}
      <div
        data-interactive="true"
        className="fixed bottom-6 right-6 z-20 flex items-center gap-0.5 border border-[#65778c]/35 bg-[#090b10]/90 p-1 shadow-xl backdrop-blur-md"
        style={{
          boxShadow: "inset 0 0 0 1px rgba(4, 5, 7, 0.92)",
        }}
      >
        <button
          type="button"
          onClick={() => zoomBy(0.85)}
          title="Zoom out"
          aria-label="Zoom out"
          className="flex h-8 w-8 items-center justify-center text-neutral-400 transition-colors duration-150 hover:bg-white/[0.06] hover:text-neutral-100"
        >
          <Minus className="h-4 w-4" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1.18)}
          title="Zoom in"
          aria-label="Zoom in"
          className="flex h-8 w-8 items-center justify-center text-neutral-400 transition-colors duration-150 hover:bg-white/[0.06] hover:text-neutral-100"
        >
          <Plus className="h-4 w-4" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={handleFit}
          title="Fit tree to screen"
          aria-label="Fit tree to screen"
          className="flex h-8 w-8 items-center justify-center text-neutral-400 transition-colors duration-150 hover:bg-white/[0.06] hover:text-neutral-100"
        >
          <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
        </button>
        <div className="mx-0.5 h-4 w-px bg-[#65778c]/25" />
        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          title={formatSyncTime(data.syncedAt)}
          aria-label="Sync with Notion"
          className="flex h-8 w-8 items-center justify-center text-neutral-400 transition-colors duration-150 hover:bg-white/[0.06] hover:text-neutral-100 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-neutral-200" : ""}`}
            strokeWidth={1.6}
          />
        </button>
      </div>
    </div>
  );
}
