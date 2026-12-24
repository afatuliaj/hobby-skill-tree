"use client";

import React, { useEffect } from "react";
import { ScrollText, X } from "lucide-react";
import { getHobbyTheme } from "@/lib/hobby-theme";
import type { LogEntry } from "@/lib/types";

interface ShippedLogDrawerProps {
  isOpen: boolean;
  entries: LogEntry[];
  onClose: () => void;
}

function formatLogDate(iso: string | null): string {
  if (!iso) return "-";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

export function ShippedLogDrawer({
  isOpen,
  entries,
  onClose,
}: ShippedLogDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Shipped log"
        className="fixed left-0 top-0 z-40 flex h-full w-full max-w-[500px] flex-col border-r border-[#6b7f96]/35 bg-[#0a0d13] text-neutral-100 shadow-2xl"
        style={{
          boxShadow:
            "inset -3px 0 0 rgba(5, 7, 10, 0.95), 16px 0 48px rgba(0,0,0,0.7)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#5b6d82]/25 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ScrollText className="h-4 w-4 text-[#d9b45b]" strokeWidth={1.6} />
            <h2 className="font-display text-xl font-semibold uppercase tracking-[0.14em] text-neutral-100">
              Shipped Log
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close log"
            className="flex h-8 w-8 items-center justify-center border border-transparent text-neutral-400 transition-colors duration-150 hover:border-[#65778c]/35 hover:bg-white/[0.05] hover:text-neutral-100"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* 3-column table: Date | Branch | Item */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {entries.length === 0 ? (
            <div className="border border-[#4a5869]/35 bg-[#10141c] px-4 py-6 text-center text-sm text-neutral-400">
              No posted entries yet.
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#5b6d82]/30 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  <th className="w-[92px] py-2.5 pr-3 font-semibold">Date</th>
                  <th className="w-[116px] py-2.5 pr-3 font-semibold">Branch</th>
                  <th className="py-2.5 font-semibold">Item</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {entries.map((entry) => {
                  const theme = getHobbyTheme(entry.hobbyName, entry.side);
                  return (
                    <tr
                      key={entry.id}
                      className="transition-colors duration-150 hover:bg-white/[0.025]"
                    >
                      <td className="whitespace-nowrap py-3 pr-3 font-mono text-xs text-neutral-400">
                        {formatLogDate(entry.date)}
                      </td>
                      <td
                        className="whitespace-nowrap py-3 pr-3 font-display text-xs font-semibold uppercase tracking-[0.12em]"
                        style={{ color: theme.borderOuter }}
                      >
                        {entry.hobbyName}
                      </td>
                      <td className="py-3 text-sm text-neutral-200">
                        <span className="block truncate" title={entry.name}>
                          {entry.shortName}
                        </span>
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
