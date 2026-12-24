"use client";

import React, { useEffect, useState } from "react";
import { Backpack, Check, Lock, RotateCcw, X } from "lucide-react";
import {
  COSMETIC_SLOT_LABELS,
  INVENTORY_CATALOG,
  type CosmeticSlot,
  type EquippedCosmetics,
} from "@/lib/inventory";

interface InventoryDrawerProps {
  isOpen: boolean;
  totalSeals: number;
  equipped: EquippedCosmetics;
  onEquip: (slot: CosmeticSlot, itemId: string) => void;
  onResetAll: () => void;
  onClose: () => void;
}

const SLOTS_ORDER: CosmeticSlot[] = [
  "aura",
  "backdrop",
  "rail",
  "clickEffect",
  "medallion",
];

const SHORT_SLOT_TAG: Record<CosmeticSlot, string> = {
  aura: "AURA",
  backdrop: "GRID",
  rail: "RAIL",
  clickEffect: "CLICK",
  medallion: "HUB",
};

export function InventoryDrawer({
  isOpen,
  totalSeals,
  equipped,
  onEquip,
  onResetAll,
  onClose,
}: InventoryDrawerProps) {
  const [sortMode, setSortMode] = useState<"seal" | "category">("seal");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unlockedCount = INVENTORY_CATALOG.filter(
    (item) => totalSeals >= item.requiredSeals
  ).length;
  const hasAnyEquipped = Object.values(equipped).some((val) => val !== "default");

  const sortedBySeal = [...INVENTORY_CATALOG].sort(
    (a, b) => a.requiredSeals - b.requiredSeals
  );

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Inventory"
        className="fixed left-0 top-0 z-40 flex h-full w-full max-w-[460px] flex-col border-r border-[#6b7f96]/35 bg-[#0a0d13] text-neutral-100 shadow-2xl"
        style={{
          boxShadow:
            "inset -3px 0 0 rgba(5, 7, 10, 0.95), 16px 0 48px rgba(0,0,0,0.7)",
        }}
      >
        {/* Header */}
        <div className="border-b border-[#5b6d82]/25 px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Backpack className="h-4 w-4 text-[#e0bc64]" strokeWidth={1.6} />
              <h2 className="font-display text-xl font-semibold uppercase tracking-[0.14em] text-neutral-100">
                Inventory
              </h2>
              <span className="font-mono text-[11px] text-neutral-400">
                {unlockedCount}/{INVENTORY_CATALOG.length}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close inventory"
              className="flex h-8 w-8 items-center justify-center border border-transparent text-neutral-400 transition-colors duration-150 hover:border-[#65778c]/35 hover:bg-white/[0.05] hover:text-neutral-100"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Sort toggle + optional Reset */}
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <div className="inline-flex border border-[#5b6d82]/30 bg-[#0d1119] p-0.5">
              <button
                type="button"
                onClick={() => setSortMode("seal")}
                className={`px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  sortMode === "seal"
                    ? "bg-white/[0.09] text-neutral-100"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                By Seal
              </button>
              <button
                type="button"
                onClick={() => setSortMode("category")}
                className={`px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  sortMode === "category"
                    ? "bg-white/[0.09] text-neutral-100"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                By Category
              </button>
            </div>

            {hasAnyEquipped && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1 border border-white/10 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:border-white/25 hover:text-neutral-100"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {sortMode === "seal" ? (
            <div className="space-y-1.5">
              {sortedBySeal.map((item) => {
                const unlocked = totalSeals >= item.requiredSeals;
                const isEquipped = equipped[item.slot] === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() =>
                      onEquip(item.slot, isEquipped ? "default" : item.id)
                    }
                    className={`flex w-full items-center justify-between gap-3 border px-3.5 py-2.5 text-left transition-colors ${
                      !unlocked
                        ? "cursor-not-allowed border-white/[0.04] bg-[#0c0f16] opacity-55"
                        : isEquipped
                          ? "border-[#e0bc64]/70 bg-[#e0bc64]/12 text-neutral-100"
                          : "border-white/[0.08] bg-[#10141c] text-neutral-200 hover:border-white/25"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0"
                          style={{ backgroundColor: item.swatch }}
                        />
                        <span className="truncate text-xs font-medium">
                          {item.name}
                        </span>
                        <span className="shrink-0 border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-display text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                          {SHORT_SLOT_TAG[item.slot]}
                        </span>
                      </div>
                      <p className="mt-0.5 pl-4.5 text-[11px] leading-snug text-neutral-400">
                        {item.description}
                      </p>
                    </div>

                    {unlocked ? (
                      isEquipped ? (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[#f0d386]"
                          strokeWidth={2}
                        />
                      ) : (
                        <span className="shrink-0 font-display text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                          Equip
                        </span>
                      )
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-neutral-500">
                        <Lock className="h-3 w-3" strokeWidth={1.75} />
                        <span>Seal {item.requiredSeals}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              {SLOTS_ORDER.map((slot) => {
                const items = INVENTORY_CATALOG.filter((i) => i.slot === slot);
                const isDefaultEquipped = equipped[slot] === "default";

                return (
                  <section key={slot} className="space-y-2">
                    <h3 className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">
                      {COSMETIC_SLOT_LABELS[slot]}
                    </h3>

                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => onEquip(slot, "default")}
                        className={`flex w-full items-center justify-between border px-3.5 py-2 text-left transition-colors ${
                          isDefaultEquipped
                            ? "border-[#e0bc64]/60 bg-[#e0bc64]/10 text-neutral-100"
                            : "border-white/[0.07] bg-[#10141c] text-neutral-300 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-2.5 w-2.5 border border-neutral-500 bg-neutral-700" />
                          <span className="text-xs font-medium">Default Steel</span>
                        </div>
                        {isDefaultEquipped && (
                          <Check className="h-3.5 w-3.5 text-[#f0d386]" strokeWidth={2} />
                        )}
                      </button>

                      {items.map((item) => {
                        const unlocked = totalSeals >= item.requiredSeals;
                        const isEquipped = equipped[slot] === item.id;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              onEquip(slot, isEquipped ? "default" : item.id)
                            }
                            className={`flex w-full items-center justify-between gap-3 border px-3.5 py-2.5 text-left transition-colors ${
                              !unlocked
                                ? "cursor-not-allowed border-white/[0.04] bg-[#0c0f16] opacity-55"
                                : isEquipped
                                  ? "border-[#e0bc64]/70 bg-[#e0bc64]/12 text-neutral-100"
                                  : "border-white/[0.08] bg-[#10141c] text-neutral-200 hover:border-white/25"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="h-2.5 w-2.5 shrink-0"
                                  style={{ backgroundColor: item.swatch }}
                                />
                                <span className="truncate text-xs font-medium">
                                  {item.name}
                                </span>
                              </div>
                              <p className="mt-0.5 pl-5 text-[11px] leading-snug text-neutral-400">
                                {item.description}
                              </p>
                            </div>

                            {unlocked ? (
                              isEquipped ? (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[#f0d386]"
                                  strokeWidth={2}
                                />
                              ) : (
                                <span className="shrink-0 font-display text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                                  Equip
                                </span>
                              )
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-neutral-500">
                                <Lock className="h-3 w-3" strokeWidth={1.75} />
                                <span>Seal {item.requiredSeals}</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
