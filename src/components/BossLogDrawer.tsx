"use client";

import React, { useEffect, useState } from "react";
import { Award, Download, X } from "lucide-react";
import {
  downloadBossChipBackPng,
  downloadBossChipFrontPng,
} from "@/lib/boss-chip";
import { getHobbyTheme } from "@/lib/hobby-theme";
import type { BossMilestone } from "@/lib/types";

interface BossLogDrawerProps {
  isOpen: boolean;
  milestones: BossMilestone[];
  onClose: () => void;
}

function formatBossDate(iso: string | null): string {
  if (!iso) return "-";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

export function BossLogDrawer({
  isOpen,
  milestones,
  onClose,
}: BossLogDrawerProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sorted = [...milestones].sort((a, b) => {
    const da = a.completedDate ?? "";
    const db = b.completedDate ?? "";
    if (da !== db) return db.localeCompare(da);
    return b.rank - a.rank;
  });

  const runDownload = async (key: string, fn: () => Promise<void>) => {
    setBusyKey(key);
    try {
      await fn();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Boss log"
        className="fixed left-0 top-0 z-40 flex h-full w-full max-w-[500px] flex-col border-r border-[#e0bc64]/35 bg-[#0a0d13] text-neutral-100 shadow-2xl"
        style={{
          boxShadow:
            "inset -3px 0 0 rgba(5, 7, 10, 0.95), 16px 0 48px rgba(0,0,0,0.7)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#e0bc64]/25 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Award className="h-4 w-4 text-[#e0bc64]" strokeWidth={1.6} />
            <h2 className="font-display text-xl font-semibold uppercase tracking-[0.14em] text-neutral-100">
              Boss Log
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close boss log"
            className="flex h-8 w-8 items-center justify-center border border-transparent text-neutral-400 transition-colors duration-150 hover:border-[#e0bc64]/35 hover:bg-white/[0.05] hover:text-neutral-100"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* 3-column table: Date | Boss Beaten | Chip PNGs */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {sorted.length === 0 ? (
            <div className="border border-[#4a5869]/35 bg-[#10141c] px-4 py-6 text-center text-sm text-neutral-400">
              No bosses beaten yet. Reach square 5 on any branch to unlock your first poker chip PNGs.
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#5b6d82]/30 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  <th className="w-[88px] py-2.5 pr-3 font-semibold">Date</th>
                  <th className="py-2.5 pr-3 font-semibold">Boss Beaten</th>
                  <th className="py-2.5 text-right font-semibold">Chip PNG</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {sorted.map((m) => {
                  const theme = getHobbyTheme(m.hobbyName, m.side);
                  return (
                    <tr
                      key={m.id}
                      className="transition-colors duration-150 hover:bg-white/[0.025]"
                    >
                      <td className="whitespace-nowrap py-3 pr-3 font-mono text-xs text-neutral-400">
                        {formatBossDate(m.completedDate)}
                      </td>
                      <td
                        className="whitespace-nowrap py-3 pr-3 font-display text-xs font-semibold uppercase tracking-[0.12em]"
                        style={{ color: theme.borderOuter }}
                      >
                        {m.hobbyName}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              runDownload(`${m.id}-front`, () =>
                                downloadBossChipFrontPng(m)
                              )
                            }
                            disabled={busyKey === `${m.id}-front`}
                            title="Download poker chip front PNG (icon)"
                            className="inline-flex items-center gap-1 border border-[#e0bc64]/45 bg-[#e0bc64]/10 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f0d386] transition-colors hover:border-[#f0d386]/75 hover:bg-[#e0bc64]/20 disabled:opacity-50"
                          >
                            <Download className="h-2.5 w-2.5" strokeWidth={1.8} />
                            <span>Front</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runDownload(`${m.id}-back`, () =>
                                downloadBossChipBackPng(m)
                              )
                            }
                            disabled={busyKey === `${m.id}-back`}
                            title="Download poker chip back PNG (branch & date)"
                            className="inline-flex items-center gap-1 border border-[#e0bc64]/45 bg-[#e0bc64]/10 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f0d386] transition-colors hover:border-[#f0d386]/75 hover:bg-[#e0bc64]/20 disabled:opacity-50"
                          >
                            <Download className="h-2.5 w-2.5" strokeWidth={1.8} />
                            <span>Back</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </aside>
    </>
  );
}
