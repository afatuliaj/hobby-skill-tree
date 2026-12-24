"use client";

import React, { useEffect, useState } from "react";
import { Award, X } from "lucide-react";
import { getHobbyTheme } from "@/lib/hobby-theme";
import type { BossMilestone } from "@/lib/types";
import { FireworksBurst } from "./FireworksBurst";

interface BossRecapModalProps {
  milestone: BossMilestone | null;
  onClose: () => void;
}

/**
 * Celebratory Witcher dark-steel modal displayed when reaching a Boss Level (every 5th square),
 * listing the 5 shipped milestones (1. xxx ... 5. xxx) with 8-bit pixel fireworks in the background.
 */
export function BossRecapModal({ milestone, onClose }: BossRecapModalProps) {
  const [burstCount, setBurstCount] = useState(0);
  const [origin, setOrigin] = useState({ x: 720, y: 360 });

  useEffect(() => {
    if (!milestone) return;
    const cx = typeof window !== "undefined" ? window.innerWidth / 2 : 720;
    const cy = typeof window !== "undefined" ? window.innerHeight / 2 : 360;
    setOrigin({ x: cx, y: cy });
    setBurstCount((n) => n + 1);

    const interval = window.setInterval(() => {
      const jitterX = cx + (Math.random() - 0.5) * 260;
      const jitterY = cy + (Math.random() - 0.5) * 160;
      setOrigin({ x: jitterX, y: jitterY });
      setBurstCount((n) => n + 1);
    }, 1600);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [milestone, onClose]);

  if (!milestone) return null;

  const theme = getHobbyTheme(milestone.hobbyName, milestone.side);

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Celebratory 8-bit pixel fireworks bursting behind the modal */}
      <div className="pointer-events-none fixed inset-0 z-[45]">
        <FireworksBurst
          burstId={burstCount}
          originX={origin.x}
          originY={origin.y}
        />
      </div>

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          role="dialog"
          aria-label={`Boss level reached on ${milestone.hobbyName}`}
          className="pointer-events-auto relative w-full max-w-[440px] border border-[#e0bc64]/70 bg-[#0a0c12]/95 text-neutral-100 shadow-2xl"
          style={{
            boxShadow:
              "inset 0 0 0 1px rgba(143, 114, 48, 0.45), 0 0 60px rgba(224, 188, 100, 0.2), 0 24px 64px rgba(0,0,0,0.85)",
          }}
        >
          {/* Gilded corner bracket accents */}
          <div className="pointer-events-none absolute -left-1.5 -top-1.5 h-3.5 w-3.5 border-l-2 border-t-2 border-[#f0d386]" />
          <div className="pointer-events-none absolute -right-1.5 -top-1.5 h-3.5 w-3.5 border-r-2 border-t-2 border-[#f0d386]" />
          <div className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 border-b-2 border-l-2 border-[#f0d386]" />
          <div className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 border-b-2 border-r-2 border-[#f0d386]" />

          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[#e0bc64]/25 px-6 py-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#f0d386]">
                <Award className="h-4 w-4" strokeWidth={1.75} />
                <span>Boss Level Reached</span>
              </div>
              <h2
                className="font-display text-2xl font-semibold uppercase tracking-[0.1em]"
                style={{ color: theme.borderOuter }}
              >
                {milestone.hobbyName} · Rank {milestone.rank}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close boss recap"
              className="flex h-8 w-8 items-center justify-center border border-transparent text-neutral-400 transition-colors hover:border-[#e0bc64]/40 hover:text-neutral-100"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Numbered recap list: 1. xxx 2. xxx ... */}
          <div className="px-6 py-5">
            <ol className="space-y-2.5">
              {milestone.recapItems.map((title, idx) => (
                <li
                  key={`${milestone.id}-${idx}`}
                  className="flex items-baseline gap-3 border border-white/[0.07] bg-[#11151f] px-3.5 py-2.5 text-sm"
                >
                  <span className="font-mono text-xs font-semibold text-[#e0bc64]">
                    {idx + 1}.
                  </span>
                  <span className="text-neutral-100">{title}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex justify-end border-t border-white/[0.07] px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#e0bc64]/65 bg-[#e0bc64]/12 px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#f5df9c] transition-colors hover:bg-[#e0bc64]/22"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
