import {
  VLOG_AUTOMATION_START_DATE,
  VLOG_EXCLUDED_TYPES,
  VLOG_LOOKBACK_DAYS,
} from "./hobby-config";
import { shortenTaskName } from "./progression";
import type { RawNotionRow } from "./types";

const MS_PER_DAY = 86_400_000;
const MAX_VLOGS_PER_RUN = 10;

export interface PendingVlogItem {
  sourceId: string;
  sourceName: string;
  sourceType: string;
  vlogTitle: string;
}

function normalizeTitle(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Identifies newly Posted items across Productive, Creative, and Personal DBs
 * that should auto-spawn a fresh Vlog row in Creative Hobbies:
 * - Excludes Vlog (prevents infinite loops), AlexVsChin, and Gym
 * - Requires effective date >= VLOG_AUTOMATION_START_DATE and within last 30 days
 * - Deduplicates permanently via Notion's Source ID property + title matching
 */
export function findMissingVlogSources(params: {
  allRows: RawNotionRow[];
  creativeRows: RawNotionRow[];
  nowMs?: number;
  startDate?: string;
}): PendingVlogItem[] {
  const nowMs = params.nowMs ?? Date.now();
  const startCutoffMs = Date.parse(
    `${params.startDate ?? VLOG_AUTOMATION_START_DATE}T00:00:00.000Z`
  );

  // Build permanent dedup index from existing Vlog rows in Creative Hobbies
  const existingSourceIds = new Set<string>();
  const existingTitles = new Set<string>();

  for (const row of params.creativeRows) {
    if (row.type?.trim().toLowerCase() !== "vlog") continue;
    if (row.sourceId?.trim()) {
      existingSourceIds.add(row.sourceId.trim());
    }
    if (row.name?.trim()) {
      existingTitles.add(normalizeTitle(row.name));
    }
  }

  const pending: PendingVlogItem[] = [];
  const seenInBatch = new Set<string>();

  for (const row of params.allRows) {
    if (row.status?.trim() !== "Posted") continue;
    // Permanent source-side lock: once ticked, deleting the Vlog row will never recreate it
    if (row.vlogCreated) continue;

    const typeName = row.type?.trim();
    if (!typeName) continue;
    if (VLOG_EXCLUDED_TYPES.has(typeName.toLowerCase())) continue;

    // Effective timestamp: manual Date if present, else lastEditedTime
    const rawDate = row.date ?? row.lastEditedTime ?? null;
    if (!rawDate) continue;
    const itemMs = Date.parse(rawDate);
    if (Number.isNaN(itemMs)) continue;

    // Enforce launch cutoff (no historical backfill) + 30-day rolling lookback
    if (!Number.isNaN(startCutoffMs) && itemMs < startCutoffMs) continue;
    const ageDays = (nowMs - itemMs) / MS_PER_DAY;
    if (ageDays > VLOG_LOOKBACK_DAYS) continue;

    // Permanent zero-duplicate checks
    if (existingSourceIds.has(row.id) || seenInBatch.has(row.id)) continue;

    const shortTitle = shortenTaskName(row.name);
    const vlogTitle = `Vlog: ${shortTitle}`;

    if (
      existingTitles.has(normalizeTitle(vlogTitle)) ||
      existingTitles.has(normalizeTitle(shortTitle))
    ) {
      continue;
    }

    seenInBatch.add(row.id);
    pending.push({
      sourceId: row.id,
      sourceName: row.name,
      sourceType: typeName,
      vlogTitle,
    });

    if (pending.length >= MAX_VLOGS_PER_RUN) break;
  }

  return pending;
}
