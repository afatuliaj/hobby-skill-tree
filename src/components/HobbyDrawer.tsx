"use client";

import React, { useEffect } from "react";
import { ArrowUpRight, Sparkles, X } from "lucide-react";
import { getHobbyTheme } from "@/lib/hobby-theme";
import type { HobbyLeg, PublicHobbyItem } from "@/lib/types";

interface HobbyDrawerProps {
  leg: HobbyLeg | null;
  selectedSquareId: string | null;
  onSelectSquareId: (squareId: string) => void;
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
  onSelectSquareId,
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
  const accentBar = theme.drawerBar;

  const selectedSquare = selectedSquareId
    ? leg.squares.find((s) => s.id === selectedSquareId) ?? null
    : null;
  const highlightedIds = new Set(
    (selectedSquare?.items ?? []).map((item) => item.id)
  );

  // Map every item ID to its corresponding square on the branch so clicking any card selects it live on the tree
  const itemToSquareId = new Map<string, string>();
  for (const sq of leg.squares) {
    for (const item of sq.items) {
      itemToSquareId.set(item.id, sq.id);
    }
  }

  const handleCardClick = (itemId: string) => {
    const sqId = itemToSquareId.get(itemId);
    if (sqId) onSelectSquareId(sqId);
  };

  // Match branch progression bottom-to-top:
  // Furthest queued (dimmest) at top -> nearest queued (brightest fade) right above In progress -> In progress -> Done (#N .. #1)
  const queuedDisplay = leg.backlogItems
    .map((item, queueIndex) => ({ item, queueIndex }))
    .reverse();
  const pipelineDisplay = leg.pipelineItems.slice().reverse();
  const numberedPosted = leg.postedItems
    .map((item, idx) => ({ item, orderNumber: idx + 1 }))
    .reverse();

  const totalItems =
    queuedDisplay.length + pipelineDisplay.length + numberedPosted.length;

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
              {/* 1. Queued / backlog items (furthest/dimmest at top -> nearest/brightest fade directly above In progress) */}
              {queuedDisplay.map(({ item, queueIndex }) => {
                const isHighlighted = highlightedIds.has(item.id);
                const fadeOpacity = isHighlighted
                  ? 0.94
                  : ([0.64, 0.44, 0.28][queueIndex] ?? 0.28);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleCardClick(item.id)}
                      style={{ opacity: fadeOpacity }}
                      className={`w-full cursor-pointer border px-3.5 py-2.5 text-left transition-all duration-150 hover:opacity-95 ${
                        isHighlighted
                          ? "border-[#7d8a9c] bg-[#191e29] text-neutral-100"
                          : "border-[#343e4d] bg-[#0e1118] text-neutral-300"
                      }`}
                    >
                      <p className="text-sm font-medium leading-snug">
                        {item.name}
                      </p>
                    </button>
                  </li>
                );
              })}

              {/* 2. In progress / pipeline items (middle, antique yellow) */}
              {pipelineDisplay.map((item) => {
                const isHighlighted = highlightedIds.has(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleCardClick(item.id)}
                      className={`w-full cursor-pointer border px-3.5 py-3 text-left transition-colors duration-150 ${
                        isHighlighted
                          ? "border-[#f2d98d]/90 bg-[#362a14]/90"
                          : "border-[#ad8a44]/60 bg-[#1d170d]/85 hover:border-[#cfa859]/75"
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
                    </button>
                  </li>
                );
              })}

              {/* 3. Done / Posted items (all full branch colour; clicked item 15% brighter, no left bar) */}
              {numberedPosted.map(({ item, orderNumber }) => {
                const isHighlighted = highlightedIds.has(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleCardClick(item.id)}
                      className={`w-full cursor-pointer border px-3.5 py-3 text-left transition-colors duration-150 ${
                        isHighlighted
                          ? theme.drawerSelected
                          : `${theme.drawerHighlight} hover:brightness-110`
                      }`}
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

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-300/80">
                          {item.date && (
                            <span className="font-mono">
                              {formatDate(item.date)}
                            </span>
                          )}
                          {item.category && (
                            <span className="border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-neutral-200">
                              {item.category}
                            </span>
                          )}
                          {item.winner && (
                            <span className="border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-neutral-100">
                              {item.winner === "Draw"
                                ? "Draw"
                                : `${item.winner} won`}
                            </span>
                          )}
                          {typeof item.alexScore === "number" &&
                            typeof item.chinScore === "number" && (
                              <span className="font-mono text-[10px] text-neutral-300">
                                ({item.alexScore}-{item.chinScore})
                              </span>
                            )}
                        </div>

                        {item.games && item.games.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {item.games.map((game) => (
                              <span
                                key={game}
                                className="border border-white/15 bg-black/25 px-1.5 py-0.5 text-[10px] text-neutral-200"
                              >
                                {game}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </button>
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
