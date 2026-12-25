"use client";

import React, { useEffect } from "react";
import { ArrowUpRight, Sparkles, X } from "lucide-react";
import { getHobbyTheme } from "@/lib/hobby-theme";
import type { HobbyLeg, PublicHobbyItem } from "@/lib/types";

interface HobbyDrawerProps {
  leg: HobbyLeg | null;
  selectedSquareId: string | null;
  onClose: () => void;
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusBadgeClasses(status: PublicHobbyItem["status"]): string {
  switch (status) {
    case "Posted":
      return "bg-[#123d28]/70 text-[#86d9ab] border-[#3d8b62]/50";
    case "Ready":
      return "bg-[#123d28]/50 text-[#86d9ab] border-[#3d8b62]/40";
    case "Editing":
      return "bg-[#12335c]/70 text-[#8bc2f5] border-[#3d74b5]/50";
    case "In progress":
      return "bg-[#382b15]/80 text-[#e0b868] border-[#967638]/55";
    case "Unmarked":
      return "bg-white/[0.04] text-neutral-400 border-white/10";
  }
}

export function HobbyDrawer({
  leg,
  selectedSquareId,
  onClose,
}: HobbyDrawerProps) {
  useEffect(() => {
    if (!leg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [leg, onClose]);

  if (!leg) return null;

  const theme = getHobbyTheme(leg.name, leg.side);
  const accentHighlight = theme.drawerHighlight;
  const accentBar = theme.drawerBar;

  const selectedSquare = selectedSquareId
    ? leg.squares.find((s) => s.id === selectedSquareId) ?? null
    : null;
  const highlightedIds = new Set(
    (selectedSquare?.items ?? []).map((item) => item.id)
  );

  // Order within unified single column: Queued (top, faded) -> In progress (yellow) -> Done (posted, newest first)
  const queuedItems = leg.backlogItems;
  const pipelineItems = leg.pipelineItems;
  const numberedPosted = leg.postedItems
    .map((item, idx) => ({ item, orderNumber: idx + 1 }))
    .reverse();

  const totalItems =
    queuedItems.length + pipelineItems.length + numberedPosted.length;

  return (
    <>
      {/* Subtle scrim keeping tree context visible */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] transition-opacity duration-200"
        aria-hidden="true"
      />

      {/* Witcher-styled dark steel right-side inspection panel */}
      <aside
        role="dialog"
        aria-label={`${leg.name} details`}
        className="fixed right-0 top-0 z-40 flex h-full w-full max-w-[420px] flex-col border-l border-[#6b7f96]/35 bg-[#0c0f15] text-neutral-100 shadow-2xl"
        style={{
          boxShadow:
            "inset 3px 0 0 rgba(10, 12, 16, 0.95), -16px 0 48px rgba(0,0,0,0.65)",
        }}
      >
        {/* Top Header: Branch Title (branch colour) + Rank: # */}
        <div className="flex items-start justify-between gap-4 border-b border-[#5b6d82]/25 px-6 py-5">
          <div className="min-w-0 space-y-1.5">
            <h2
              className="truncate font-display text-2xl font-semibold uppercase tracking-[0.1em]"
              style={{ color: theme.borderOuter }}
            >
              {leg.name}
            </h2>

            <div className="flex items-center gap-3">
              <p className="font-mono text-sm font-medium text-neutral-300">
                Rank:{" "}
                <span
                  className="font-semibold"
                  style={{ color: theme.borderOuter }}
                >
                  {leg.earnedSquares}
                </span>
              </p>

              {leg.postsPerSquare > 1 && (
                <span className="font-mono text-xs text-neutral-400">
                  ({leg.partialCount}/{leg.postsPerSquare} to next)
                </span>
              )}
            </div>

            {leg.postsPerSquare > 1 && (
              <div
                className="grid gap-1 pt-1.5"
                style={{
                  gridTemplateColumns: `repeat(${leg.postsPerSquare}, minmax(0, 1fr))`,
                  maxWidth: "220px",
                }}
              >
                {Array.from({ length: leg.postsPerSquare }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-1 ${
                      i < leg.partialCount ? accentBar : "bg-[#242c38]"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-neutral-400 transition-colors duration-150 hover:border-[#65778c]/35 hover:bg-white/[0.05] hover:text-neutral-100"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Dedicated Profile Link Section (separated by grey lines above and below) */}
        {leg.profileLink && (
          <div className="border-b border-[#5b6d82]/25 px-6 py-3.5">
            <a
              href={leg.profileLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#677b91]/40 bg-[#131822] px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors duration-150 hover:border-[#9eb4cc]/65 hover:bg-[#19202e] hover:text-white"
            >
              <span>{leg.profileLink.label}</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-neutral-400"
                strokeWidth={1.75}
              />
            </a>
          </div>
        )}

        {/* Scrollable unified single-column list */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* AlexVsChin live head-to-head scoreboard */}
          {leg.record && leg.postedCount > 0 && (
            <div className="border border-[#5c6e82]/30 bg-[#12161f] p-3.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="border border-[#4b5b6e]/30 bg-[#0d1118] py-2">
                  <p className="font-mono text-base font-semibold text-[#7bd6a3]">
                    {leg.record.alexWins}
                  </p>
                  <p className="text-[11px] text-neutral-400">Alex</p>
                </div>
                <div className="border border-[#4b5b6e]/30 bg-[#0d1118] py-2">
                  <p className="font-mono text-base font-semibold text-neutral-200">
                    {leg.record.draws}
                  </p>
                  <p className="text-[11px] text-neutral-400">Draw</p>
                </div>
                <div className="border border-[#4b5b6e]/30 bg-[#0d1118] py-2">
                  <p className="font-mono text-base font-semibold text-[#80bcf5]">
                    {leg.record.chinWins}
                  </p>
                  <p className="text-[11px] text-neutral-400">Chin</p>
                </div>
              </div>
            </div>
          )}

          {totalItems === 0 ? (
            <div className="border border-[#4a5869]/35 bg-[#10141c] px-4 py-6 text-center">
              <Sparkles
                className="mx-auto h-5 w-5 text-neutral-500"
                strokeWidth={1.5}
              />
              <p className="mt-2 text-sm font-medium text-neutral-300">
                No entries yet
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {leg.postsPerSquare > 1
                  ? `Post ${leg.postsPerSquare} entries in Notion to unlock the first full rank.`
                  : "Mark an item as Posted in Notion to unlock the first rank."}
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {/* 1. Queued / backlog items (top, faded cool slate matching branch backlog squares) */}
              {queuedItems.map((item, idx) => {
                const isHighlighted = highlightedIds.has(item.id);
                const fadeOpacity = isHighlighted
                  ? 0.92
                  : ([0.62, 0.46, 0.34][idx] ?? 0.34);
                return (
                  <li
                    key={item.id}
                    style={{ opacity: fadeOpacity }}
                    className={`border px-3.5 py-2.5 transition-opacity duration-150 hover:opacity-90 ${
                      isHighlighted
                        ? "border-[#6b7687] bg-[#161a24] text-neutral-200"
                        : "border-[#343e4d] bg-[#0e1118] text-neutral-400"
                    }`}
                  >
                    <p className="text-sm font-medium leading-snug">
                      {item.name}
                    </p>
                  </li>
                );
              })}

              {/* 2. In progress / pipeline items (middle, matching antique yellow) */}
              {pipelineItems.map((item) => {
                const isHighlighted = highlightedIds.has(item.id);
                return (
                  <li
                    key={item.id}
                    className={`border px-3.5 py-3 transition-colors duration-150 ${
                      isHighlighted
                        ? "border-[#ebd088]/75 bg-[#2e2412]/80"
                        : "border-[#ad8a44]/55 bg-[#1d170d]/85"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium leading-snug text-[#efe2c2]">
                        {item.name}
                      </p>
                      <span
                        className={`shrink-0 border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] ${statusBadgeClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    {item.date && (
                      <p className="mt-1 font-mono text-[11px] text-[#b89d65]">
                        {formatDate(item.date)}
                      </p>
                    )}
                  </li>
                );
              })}

              {/* 3. Done / Posted items (bottom, newest first, no eyebrow) */}
              {numberedPosted.map(({ item, orderNumber }) => {
                const isHighlighted = highlightedIds.has(item.id);
                return (
                  <li
                    key={item.id}
                    className={`border px-3.5 py-3 transition-colors duration-150 ${
                      isHighlighted
                        ? accentHighlight
                        : "border-[#4b5b6e]/32 bg-[#12161f]"
                    }`}
                    style={
                      !isHighlighted
                        ? { borderLeftColor: theme.borderOuter, borderLeftWidth: "2px" }
                        : undefined
                    }
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono text-[11px] font-semibold"
                          style={{ color: theme.borderOuter }}
                        >
                          #{orderNumber}
                        </span>
                        <p className="text-sm font-medium leading-snug text-neutral-100">
                          {item.name}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-400">
                        {item.date && (
                          <span className="font-mono">
                            {formatDate(item.date)}
                          </span>
                        )}
                        {item.category && (
                          <span className="border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-neutral-300">
                            {item.category}
                          </span>
                        )}
                        {item.winner && (
                          <span className="border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-neutral-200">
                            {item.winner === "Draw"
                              ? "Draw"
                              : `${item.winner} won`}
                          </span>
                        )}
                        {typeof item.alexScore === "number" &&
                          typeof item.chinScore === "number" && (
                            <span className="font-mono text-[10px] text-neutral-400">
                              ({item.alexScore}-{item.chinScore})
                            </span>
                          )}
                      </div>

                      {item.games && item.games.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {item.games.map((game) => (
                            <span
                              key={game}
                              className="border border-[#5a6c82]/30 bg-[#0d1118] px-1.5 py-0.5 text-[10px] text-neutral-300"
                            >
                              {game}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
