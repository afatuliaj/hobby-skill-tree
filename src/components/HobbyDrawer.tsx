"use client";

import React, { useEffect } from "react";
import { ArrowUpRight, CheckCircle2, Clock, Sparkles, X } from "lucide-react";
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

  const isProductive = leg.side === "productive";
  const theme = getHobbyTheme(leg.name, leg.side);
  const accentDiamond = theme.drawerDiamond;
  const accentText = theme.drawerText;
  const accentHighlight = theme.drawerHighlight;
  const accentBar = theme.drawerBar;

  const selectedSquare = selectedSquareId
    ? leg.squares.find((s) => s.id === selectedSquareId) ?? null
    : null;
  const highlightedIds = new Set(
    (selectedSquare?.items ?? []).map((item) => item.id)
  );

  const numberedPosted = leg.postedItems
    .map((item, idx) => ({ item, orderNumber: idx + 1 }))
    .reverse();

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
          boxShadow: "inset 3px 0 0 rgba(10, 12, 16, 0.95), -16px 0 48px rgba(0,0,0,0.65)",
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#5b6d82]/25 px-6 py-5">
          <div className="min-w-0 space-y-2.5">
            <div className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              <span className={`inline-block h-2 w-2 rotate-45 ${accentDiamond}`} />
              <span>
                {leg.side === "productive"
                  ? "Productive"
                  : leg.side === "creative"
                    ? "Creative"
                    : "Personal"}
              </span>
            </div>

            <h2 className="truncate font-display text-2xl font-semibold uppercase tracking-[0.08em] text-neutral-100">
              {leg.name}
            </h2>

            {leg.profileLink && (
              <a
                href={leg.profileLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-[#677b91]/40 bg-[#131822] px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors duration-150 hover:border-[#9eb4cc]/65 hover:bg-[#19202e] hover:text-white"
              >
                <span>{leg.profileLink.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400" strokeWidth={1.75} />
              </a>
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

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Rank / Progression card */}
          <div className="border border-[#5c6e82]/30 bg-[#12161f] p-4">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                  Skill Rank
                </p>
                <p className="mt-1 font-mono text-lg font-semibold text-neutral-100">
                  Rank {leg.earnedSquares}
                </p>
              </div>
              <div className="text-right font-mono text-xs text-neutral-400">
                <span className={accentText}>{leg.postedCount}</span> posted
                {leg.pipelineCount > 0 && (
                  <span> · {leg.pipelineCount} active</span>
                )}
              </div>
            </div>

            {leg.postsPerSquare > 1 && (
              <div className="mt-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-neutral-400">
                  <span>Next rank threshold</span>
                  <span className="font-mono text-neutral-200">
                    {leg.partialCount} / {leg.postsPerSquare}
                  </span>
                </div>
                <div className="grid grid-cols-10 gap-1">
                  {Array.from({ length: leg.postsPerSquare }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 ${
                        i < leg.partialCount ? accentBar : "bg-[#242c38]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AlexVsChin live head-to-head scoreboard */}
          {leg.record && leg.postedCount > 0 && (
            <div className="border border-[#5c6e82]/30 bg-[#12161f] p-4">
              <p className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                Posted Record
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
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

          {/* Posted entries */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Posted</span>
              </h3>
              <span className="font-mono text-xs text-neutral-500">
                {leg.postedCount}
              </span>
            </div>

            {numberedPosted.length === 0 ? (
              <div className="border border-[#4a5869]/35 bg-[#10141c] px-4 py-5 text-center">
                <Sparkles
                  className="mx-auto h-5 w-5 text-neutral-500"
                  strokeWidth={1.5}
                />
                <p className="mt-2 text-sm font-medium text-neutral-300">
                  No posted entries yet
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {leg.postsPerSquare > 1
                    ? `Post ${leg.postsPerSquare} entries in Notion to unlock the first full rank.`
                    : "Mark an item as Posted in Notion to unlock the first rank."}
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {numberedPosted.map(({ item, orderNumber }) => {
                  const isHighlighted = highlightedIds.has(item.id);
                  return (
                    <li
                      key={item.id}
                      className={`border px-3.5 py-3 transition-colors duration-150 ${
                        isHighlighted
                          ? accentHighlight
                          : "border-[#4b5b6e]/28 bg-[#12161f]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-neutral-500">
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
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* In Pipeline entries */}
          {leg.pipelineItems.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>In Pipeline</span>
                </h3>
                <span className="font-mono text-xs text-neutral-500">
                  {leg.pipelineItems.length}
                </span>
              </div>

              <ul className="space-y-2">
                {leg.pipelineItems.map((item) => {
                  const isHighlighted = highlightedIds.has(item.id);
                  return (
                    <li
                      key={item.id}
                      className={`border px-3.5 py-3 ${
                        isHighlighted
                          ? "border-[#b59044]/70 bg-[#2b2213]/60"
                          : "border-[#7d6434]/35 bg-[#14120e]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium leading-snug text-neutral-200">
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
                        <p className="mt-1 font-mono text-[11px] text-neutral-500">
                          {formatDate(item.date)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Unmarked / Queued entries (greyed out) */}
          {leg.backlogItems.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  Queued
                </h3>
                <span className="font-mono text-xs text-neutral-600">
                  {leg.backlogItems.length}
                </span>
              </div>

              <ul className="space-y-2">
                {leg.backlogItems.map((item) => {
                  const isHighlighted = highlightedIds.has(item.id);
                  return (
                    <li
                      key={item.id}
                      className={`border px-3.5 py-2.5 ${
                        isHighlighted
                          ? "border-neutral-500/60 bg-neutral-800/40 text-neutral-300"
                          : "border-neutral-700/35 bg-[#101217] text-neutral-400"
                      }`}
                    >
                      <p className="text-sm font-medium leading-snug">
                        {item.name}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </aside>
    </>
  );
}
