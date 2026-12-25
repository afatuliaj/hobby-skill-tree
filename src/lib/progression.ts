import {
  PIPELINE_STATUS_SET,
  PREFERRED_LEG_ORDER,
  getPostsPerSquare,
  getProfileLink,
  isPostedOnlyHobby,
} from "./hobby-config";
import type {
  AlexVsChinRecord,
  BossMilestone,
  HobbyLeg,
  LogEntry,
  PipelineStatus,
  PublicHobbyItem,
  RawNotionRow,
  Side,
  SkillTreeData,
  SquareNode,
} from "./types";

export const BOSS_SQUARE_INTERVAL = 5;
export const RECENT_WINDOW_DAYS = 14;
const MS_PER_DAY = 86_400_000;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function compareNotionOrder(a: RawNotionRow, b: RawNotionRow): number {
  const ordA = typeof a.order === "number" ? a.order : null;
  const ordB = typeof b.order === "number" ? b.order : null;
  if (ordA !== null && ordB !== null && ordA !== ordB) return ordA - ordB;
  if (ordA !== null && ordB === null) return -1;
  if (ordA === null && ordB !== null) return 1;
  return 0; // Preserve exact Notion API returned row order
}

function compareChronological(a: RawNotionRow, b: RawNotionRow): number {
  const dateA = a.date ?? a.createdTime;
  const dateB = b.date ?? b.createdTime;
  if (dateA !== dateB) return dateA.localeCompare(dateB);
  return a.name.localeCompare(b.name);
}

export function isBossSquareIndex(index: number): boolean {
  return (index + 1) % BOSS_SQUARE_INTERVAL === 0;
}

/**
 * Shortens verbose task titles cleanly for the compact 2-column log and Vlog titles.
 * Example: "Skill tree - left side productive, right side creative..." -> "Skill tree"
 */
export function shortenTaskName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Untitled";

  const dashSplit = trimmed.split(/\s+[-–—]\s+/);
  let candidate = dashSplit[0].trim();

  if (candidate.length > 24) {
    const parenIdx = candidate.indexOf(" (");
    if (parenIdx >= 6) {
      candidate = candidate.slice(0, parenIdx).trim();
    }
  }

  if (candidate.length > 48) {
    candidate = `${candidate.slice(0, 45).trimEnd()}...`;
  }

  return candidate || trimmed;
}

function isWithinRecentWindow(dateStr: string | null, referenceMs: number): boolean {
  if (!dateStr) return false;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return false;
  const diffDays = (referenceMs - parsed) / MS_PER_DAY;
  return diffDays >= -1 && diffDays <= RECENT_WINDOW_DAYS;
}

function toPublicItem(
  row: RawNotionRow,
  status: PublicHobbyItem["status"]
): PublicHobbyItem {
  const item: PublicHobbyItem = {
    id: row.id,
    name: row.name,
    status,
    date: row.date,
    category: row.category,
  };
  if (row.winner !== null) item.winner = row.winner;
  if (row.alexScore !== null) item.alexScore = row.alexScore;
  if (row.chinScore !== null) item.chinScore = row.chinScore;
  if (row.games.length > 0) item.games = row.games;
  return item;
}

function buildSideLegs(
  side: Side,
  schemaTypes: string[],
  rawRows: RawNotionRow[],
  referenceMs: number,
  youtubeChannelUrl?: string | null
): { legs: HobbyLeg[]; logs: LogEntry[]; milestones: BossMilestone[] } {
  const typeSet = new Set<string>();
  for (const t of schemaTypes) {
    const trimmed = t.trim();
    if (trimmed) typeSet.add(trimmed);
  }

  const groupedPosted = new Map<string, RawNotionRow[]>();
  const groupedPipeline = new Map<string, RawNotionRow[]>();
  const groupedBacklog = new Map<string, RawNotionRow[]>();

  for (const row of rawRows) {
    const typeName = row.type?.trim();
    const status = row.status?.trim() ?? "";
    if (!typeName) continue;

    if (status === "Posted") {
      typeSet.add(typeName);
      const list = groupedPosted.get(typeName) ?? [];
      list.push(row);
      groupedPosted.set(typeName, list);
    } else if (PIPELINE_STATUS_SET.has(status)) {
      typeSet.add(typeName);
      const list = groupedPipeline.get(typeName) ?? [];
      list.push(row);
      groupedPipeline.set(typeName, list);
    } else {
      typeSet.add(typeName);
      const list = groupedBacklog.get(typeName) ?? [];
      list.push(row);
      groupedBacklog.set(typeName, list);
    }
  }

  const preferred = PREFERRED_LEG_ORDER[side];
  const sortedTypes = Array.from(typeSet).sort((a, b) => {
    const idxA = preferred.indexOf(a);
    const idxB = preferred.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });

  const logs: LogEntry[] = [];
  const milestones: BossMilestone[] = [];

  const legs = sortedTypes.map((hobbyName) => {
    const legId = `${side}-${slugify(hobbyName)}`;
    const postsPerSquare = getPostsPerSquare(hobbyName);

    const postedRaw = (groupedPosted.get(hobbyName) ?? [])
      .slice()
      .sort(compareChronological);
    const pipelineRaw = (groupedPipeline.get(hobbyName) ?? [])
      .slice()
      .sort(compareNotionOrder);
    const backlogRaw = (groupedBacklog.get(hobbyName) ?? [])
      .slice()
      .sort(compareNotionOrder);

    const postedOnly = isPostedOnlyHobby(hobbyName);

    const postedItems = postedRaw.map((r) => toPublicItem(r, "Posted"));
    const pipelineItems = postedOnly
      ? []
      : pipelineRaw.map((r) => toPublicItem(r, r.status as PipelineStatus));
    const backlogItems = postedOnly
      ? []
      : backlogRaw.map((r) => toPublicItem(r, "Unmarked"));

    for (const r of postedRaw) {
      const effectiveDate =
        r.date ?? (r.lastEditedTime ? r.lastEditedTime.slice(0, 10) : null);
      logs.push({
        id: r.id,
        date: effectiveDate,
        sortKey: r.date ?? r.lastEditedTime ?? r.createdTime ?? "",
        name: r.name,
        shortName: shortenTaskName(r.name),
        hobbyName,
        side,
      });
    }

    const isRecent = postedRaw.some((r) =>
      isWithinRecentWindow(r.date ?? r.lastEditedTime ?? null, referenceMs)
    );

    const squares: SquareNode[] = [];
    let squareIndex = 0;

    // 1. Earned full squares
    const earnedSquares = Math.floor(postedItems.length / postsPerSquare);
    const bossSquares = Math.floor(earnedSquares / BOSS_SQUARE_INTERVAL);

    for (let i = 0; i < earnedSquares; i++) {
      const batch = postedItems.slice(i * postsPerSquare, (i + 1) * postsPerSquare);
      const isBoss = isBossSquareIndex(squareIndex);
      const sqId = `${legId}-sq-${squareIndex}`;
      squares.push({
        id: sqId,
        legId,
        index: squareIndex,
        kind: "earned",
        isBoss,
        progress: 1,
        filledCount: postsPerSquare,
        targetCount: postsPerSquare,
        items: batch,
      });

      // Record Boss Recap milestone listing the 5 earned squares in this Boss tier
      if (isBoss) {
        const tierStartSq = i - (BOSS_SQUARE_INTERVAL - 1);
        const recapItems: string[] = [];
        for (let s = tierStartSq; s <= i; s++) {
          const sqBatch = postedItems.slice(s * postsPerSquare, (s + 1) * postsPerSquare);
          if (sqBatch.length === 1) {
            recapItems.push(shortenTaskName(sqBatch[0].name));
          } else if (sqBatch.length > 1) {
            const first = shortenTaskName(sqBatch[0].name);
            const last = shortenTaskName(sqBatch[sqBatch.length - 1].name);
            recapItems.push(`${sqBatch.length} sessions (${first} to ${last})`);
          }
        }
        const latestRaw = postedRaw[(i + 1) * postsPerSquare - 1];
        const completedDate =
          latestRaw?.date ??
          (latestRaw?.lastEditedTime ? latestRaw.lastEditedTime.slice(0, 10) : null);

        milestones.push({
          id: sqId,
          legId,
          hobbyName,
          side,
          rank: i + 1,
          completedDate,
          recapItems,
        });
      }

      squareIndex += 1;
    }

    // 2. Partial square for multi-post hobbies (AlexVsChin, Vlog, Gym)
    const partialCount = postedItems.length % postsPerSquare;
    if (postsPerSquare > 1 && partialCount > 0) {
      const remainderItems = postedItems.slice(earnedSquares * postsPerSquare);
      squares.push({
        id: `${legId}-sq-${squareIndex}`,
        legId,
        index: squareIndex,
        kind: "partial",
        isBoss: isBossSquareIndex(squareIndex),
        progress: partialCount / postsPerSquare,
        filledCount: partialCount,
        targetCount: postsPerSquare,
        items: remainderItems,
      });
      squareIndex += 1;
    }

    // 3. Pipeline squares (In progress / Editing / Ready)
    for (const pItem of pipelineItems) {
      squares.push({
        id: `${legId}-sq-${squareIndex}`,
        legId,
        index: squareIndex,
        kind: "pipeline",
        isBoss: isBossSquareIndex(squareIndex),
        progress: 0,
        filledCount: 0,
        targetCount: postsPerSquare,
        pipelineStatus: pItem.status as PipelineStatus,
        items: [pItem],
      });
      squareIndex += 1;
    }

    // 4. Unmarked Notion rows rendered as faded hoverable squares (n items = n squares)
    for (const bItem of backlogItems) {
      squares.push({
        id: `${legId}-sq-${squareIndex}`,
        legId,
        index: squareIndex,
        kind: "backlog",
        isBoss: isBossSquareIndex(squareIndex),
        progress: 0,
        filledCount: 0,
        targetCount: postsPerSquare,
        items: [bItem],
      });
      squareIndex += 1;
    }

    let record: AlexVsChinRecord | undefined;
    if (hobbyName.toLowerCase() === "alexvschin") {
      record = { alexWins: 0, chinWins: 0, draws: 0 };
      for (const item of postedItems) {
        if (item.winner === "Alex") record.alexWins += 1;
        else if (item.winner === "Chin") record.chinWins += 1;
        else if (item.winner === "Draw") record.draws += 1;
      }
    }

    return {
      id: legId,
      name: hobbyName,
      side,
      postsPerSquare,
      postedCount: postedItems.length,
      earnedSquares,
      bossSquares,
      partialCount,
      pipelineCount: pipelineItems.length,
      isRecent,
      profileLink: getProfileLink(hobbyName, youtubeChannelUrl),
      postedItems,
      pipelineItems,
      backlogItems,
      squares,
      record,
    };
  });

  return { legs, logs, milestones };
}

export function buildSkillTree(params: {
  productiveTypes: string[];
  productiveRows: RawNotionRow[];
  creativeTypes: string[];
  creativeRows: RawNotionRow[];
  personalTypes?: string[];
  personalRows?: RawNotionRow[];
  syncedAt?: string;
  youtubeChannelUrl?: string | null;
}): SkillTreeData {
  const syncedAt = params.syncedAt ?? new Date().toISOString();
  const parsedRef = Date.parse(syncedAt);
  const referenceMs = Number.isNaN(parsedRef) ? Date.now() : parsedRef;

  const prod = buildSideLegs(
    "productive",
    params.productiveTypes,
    params.productiveRows,
    referenceMs,
    params.youtubeChannelUrl
  );
  const creative = buildSideLegs(
    "creative",
    params.creativeTypes,
    params.creativeRows,
    referenceMs,
    params.youtubeChannelUrl
  );
  const personal = buildSideLegs(
    "personal",
    params.personalTypes ?? [],
    params.personalRows ?? [],
    referenceMs,
    params.youtubeChannelUrl
  );

  const allLegs = [...prod.legs, ...creative.legs, ...personal.legs];
  const totalEarnedSquares = allLegs.reduce((sum, leg) => sum + leg.earnedSquares, 0);
  const totalBossSquares = allLegs.reduce((sum, leg) => sum + leg.bossSquares, 0);
  const totalPostedItems = allLegs.reduce((sum, leg) => sum + leg.postedCount, 0);

  const bossMilestones = [
    ...prod.milestones,
    ...creative.milestones,
    ...personal.milestones,
  ];

  const logEntries = [...prod.logs, ...creative.logs, ...personal.logs].sort(
    (a, b) => {
      if (a.date && !b.date) return -1;
      if (!a.date && b.date) return 1;
      return b.sortKey.localeCompare(a.sortKey);
    }
  );

  return {
    syncedAt,
    productiveLegs: prod.legs,
    creativeLegs: creative.legs,
    personalLegs: personal.legs,
    totalEarnedSquares,
    totalBossSquares,
    totalPostedItems,
    bossMilestones,
    logEntries,
  };
}
