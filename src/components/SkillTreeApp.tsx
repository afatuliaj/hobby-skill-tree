"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Award, X } from "lucide-react";
import { BossLogDrawer } from "./BossLogDrawer";
import { BossRecapModal } from "./BossRecapModal";
import { HobbyDrawer } from "./HobbyDrawer";
import { InventoryDrawer } from "./InventoryDrawer";
import { ShippedLogDrawer } from "./ShippedLogDrawer";
import { SpiderCanvas } from "./SpiderCanvas";
import {
  DEFAULT_EQUIPPED,
  loadEquippedCosmetics,
  saveEquippedCosmetics,
  type CosmeticSlot,
  type EquippedCosmetics,
} from "@/lib/inventory";
import type { BossMilestone, HobbyLeg, SkillTreeData } from "@/lib/types";

interface SkillTreeAppProps {
  initialData: SkillTreeData;
  initialError?: string | null;
}

const SEEN_BOSS_STORAGE_KEY = "hst_seen_boss_ids_v1";

export function SkillTreeApp({
  initialData,
  initialError = null,
}: SkillTreeAppProps) {
  const [data, setData] = useState<SkillTreeData>(initialData);
  const [selectedLegId, setSelectedLegId] = useState<string | null>(null);
  const [selectedSquareId, setSelectedSquareId] = useState<string | null>(null);
  const [activeBossRecap, setActiveBossRecap] = useState<BossMilestone | null>(
    null
  );
  const [newBossNotice, setNewBossNotice] = useState<BossMilestone | null>(null);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [isBossLogOpen, setIsBossLogOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(DEFAULT_EQUIPPED);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(initialError);

  useEffect(() => {
    setEquipped(loadEquippedCosmetics(data.totalBossSquares));
  }, [data.totalBossSquares]);

  const allLegs = useMemo(
    () => [...data.productiveLegs, ...data.creativeLegs, ...data.personalLegs],
    [data]
  );

  const selectedLeg = useMemo(() => {
    if (!selectedLegId) return null;
    return allLegs.find((leg) => leg.id === selectedLegId) ?? null;
  }, [allLegs, selectedLegId]);

  // Notify when a brand-new Boss milestone is reached (auto-adds chip PNGs to Boss Log)
  useEffect(() => {
    if (data.bossMilestones.length === 0) return;
    try {
      const raw = window.localStorage.getItem(SEEN_BOSS_STORAGE_KEY);
      const seen = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
      const newlyUnlocked = data.bossMilestones.find((m) => !seen.has(m.id));
      if (newlyUnlocked) {
        setActiveBossRecap(newlyUnlocked);
        setNewBossNotice(newlyUnlocked);
        for (const m of data.bossMilestones) seen.add(m.id);
        window.localStorage.setItem(
          SEEN_BOSS_STORAGE_KEY,
          JSON.stringify(Array.from(seen))
        );
      }
    } catch {
      // Ignore storage errors in private/restricted iframes
    }
  }, [data.bossMilestones]);

  const handleSelectSquare = useCallback(
    (leg: HobbyLeg, squareId: string | null) => {
      setIsLogOpen(false);
      setIsBossLogOpen(false);
      setIsInventoryOpen(false);

      if (squareId) {
        const milestone = data.bossMilestones.find((m) => m.id === squareId);
        if (milestone) {
          setSelectedLegId(null);
          setSelectedSquareId(null);
          setActiveBossRecap(milestone);
          return;
        }
      }

      setSelectedLegId(leg.id);
      setSelectedSquareId(squareId);
    },
    [data.bossMilestones]
  );

  const handleCloseDrawer = useCallback(() => {
    setSelectedLegId(null);
    setSelectedSquareId(null);
  }, []);

  const handleOpenLog = useCallback(() => {
    setSelectedLegId(null);
    setSelectedSquareId(null);
    setActiveBossRecap(null);
    setIsBossLogOpen(false);
    setIsInventoryOpen(false);
    setIsLogOpen((prev) => !prev);
  }, []);

  const handleOpenBossLog = useCallback(() => {
    setSelectedLegId(null);
    setSelectedSquareId(null);
    setActiveBossRecap(null);
    setIsLogOpen(false);
    setIsInventoryOpen(false);
    setNewBossNotice(null);
    setIsBossLogOpen((prev) => !prev);
  }, []);

  const handleOpenInventory = useCallback(() => {
    setSelectedLegId(null);
    setSelectedSquareId(null);
    setActiveBossRecap(null);
    setIsLogOpen(false);
    setIsBossLogOpen(false);
    setIsInventoryOpen((prev) => !prev);
  }, []);

  const handleEquip = useCallback((slot: CosmeticSlot, itemId: string) => {
    setEquipped((prev) => {
      const next = { ...prev, [slot]: itemId };
      saveEquippedCosmetics(next);
      return next;
    });
  }, []);

  const handleResetAll = useCallback(() => {
    const reset = { ...DEFAULT_EQUIPPED };
    setEquipped(reset);
    saveEquippedCosmetics(reset);
  }, []);

  const handleSync = useCallback(async () => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const res = await fetch("/api/tree?refresh=1", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Sync failed (${res.status})`);
      }
      const fresh = (await res.json()) as SkillTreeData;
      setData(fresh);
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : "Could not refresh from Notion."
      );
    } finally {
      setIsSyncing(false);
    }
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#040507]">
      <SpiderCanvas
        data={data}
        selectedLegId={selectedLegId}
        selectedSquareId={selectedSquareId}
        isLogOpen={isLogOpen}
        isBossLogOpen={isBossLogOpen}
        isInventoryOpen={isInventoryOpen}
        equipped={equipped}
        isSyncing={isSyncing}
        syncError={syncError}
        onSelectSquare={handleSelectSquare}
        onToggleLog={handleOpenLog}
        onToggleBossLog={handleOpenBossLog}
        onToggleInventory={handleOpenInventory}
        onSync={handleSync}
      />

      {/* Toast notification when a new Boss chip PNG is unlocked */}
      {newBossNotice && (
        <div
          role="status"
          className="fixed right-6 top-6 z-30 flex items-center gap-3 border border-[#e0bc64]/65 bg-[#0a0c12]/95 px-4 py-3 text-xs text-neutral-100 shadow-2xl backdrop-blur-md"
        >
          <Award className="h-4 w-4 shrink-0 text-[#f0d386]" strokeWidth={1.75} />
          <div className="space-y-0.5">
            <div className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#f0d386]">
              New PNG Added
            </div>
            <div className="text-neutral-300">
              {newBossNotice.hobbyName} poker chip PNGs ready in Boss Log.
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenBossLog}
            className="border border-[#e0bc64]/50 bg-[#e0bc64]/15 px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-[#f5df9c] hover:bg-[#e0bc64]/25"
          >
            View
          </button>
          <button
            type="button"
            onClick={() => setNewBossNotice(null)}
            aria-label="Dismiss notification"
            className="text-neutral-400 hover:text-neutral-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <HobbyDrawer
        leg={selectedLeg}
        selectedSquareId={selectedSquareId}
        onSelectSquareId={setSelectedSquareId}
        onClose={handleCloseDrawer}
      />
      <ShippedLogDrawer
        isOpen={isLogOpen}
        entries={data.logEntries}
        onClose={() => setIsLogOpen(false)}
      />
      <BossLogDrawer
        isOpen={isBossLogOpen}
        milestones={data.bossMilestones}
        onClose={() => setIsBossLogOpen(false)}
      />
      <InventoryDrawer
        isOpen={isInventoryOpen}
        totalSeals={data.totalBossSquares}
        equipped={equipped}
        onEquip={handleEquip}
        onResetAll={handleResetAll}
        onClose={() => setIsInventoryOpen(false)}
      />
      <BossRecapModal
        milestone={activeBossRecap}
        onClose={() => setActiveBossRecap(null)}
      />
    </main>
  );
}
