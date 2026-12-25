import {
  DEFAULT_CREATIVE_DB_ID,
  DEFAULT_PERSONAL_DB_ID,
  DEFAULT_PRODUCTIVE_DB_ID,
} from "./hobby-config";
import { buildSkillTree } from "./progression";
import type { RawNotionRow, SkillTreeData } from "./types";
import { findMissingVlogSources, type PendingVlogItem } from "./vlog-automation";

const NOTION_API_BASE = "https://api.notion.com/v1";
const NOTION_VERSION = "2022-06-28";
const CACHE_TTL_MS = 60_000;
const MANUAL_SYNC_COOLDOWN_MS = 10_000;

interface NotionCache {
  data: SkillTreeData;
  fetchedAt: number;
}

let memoryCache: NotionCache | null = null;

interface NotionRichText {
  plain_text?: string;
}

interface NotionSelectOption {
  name?: string;
}

interface NotionPropertyValue {
  type?: string;
  title?: NotionRichText[];
  rich_text?: NotionRichText[];
  select?: { name?: string } | null;
  status?: { name?: string } | null;
  multi_select?: NotionSelectOption[];
  date?: { start?: string } | null;
  number?: number | null;
  checkbox?: boolean;
}

interface NotionPage {
  id: string;
  created_time?: string;
  last_edited_time?: string;
  properties?: Record<string, NotionPropertyValue>;
}

interface NotionDatabaseResponse {
  properties?: Record<
    string,
    {
      type?: string;
      select?: { options?: NotionSelectOption[] };
    }
  >;
}

interface NotionQueryResponse {
  results: NotionPage[];
  has_more: boolean;
  next_cursor: string | null;
}

function getNotionToken(): string {
  const token = process.env.NOTION_PERSONAL_API_KEY?.trim();
  if (!token) {
    throw new Error(
      "Missing NOTION_PERSONAL_API_KEY environment variable on the server."
    );
  }
  return token;
}

async function notionFetch<T>(
  path: string,
  init: { method?: "GET" | "POST" | "PATCH"; body?: Record<string, unknown> } = {}
): Promise<T> {
  const token = getNotionToken();
  const res = await fetch(`${NOTION_API_BASE}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Notion API request failed (${res.status}).`);
  }

  return (await res.json()) as T;
}

function extractTitle(prop?: NotionPropertyValue): string {
  if (!prop || prop.type !== "title" || !Array.isArray(prop.title)) {
    return "Untitled";
  }
  const text = prop.title.map((t) => t.plain_text ?? "").join("").trim();
  return text || "Untitled";
}

function extractRichText(prop?: NotionPropertyValue): string | null {
  if (!prop || prop.type !== "rich_text" || !Array.isArray(prop.rich_text)) {
    return null;
  }
  const text = prop.rich_text.map((t) => t.plain_text ?? "").join("").trim();
  return text || null;
}

function extractSelect(prop?: NotionPropertyValue): string | null {
  if (!prop) return null;
  if (prop.type === "select") return prop.select?.name?.trim() ?? null;
  if (prop.type === "status") return prop.status?.name?.trim() ?? null;
  return null;
}

function extractMultiSelect(prop?: NotionPropertyValue): string[] {
  if (!prop || prop.type !== "multi_select" || !Array.isArray(prop.multi_select)) {
    return [];
  }
  return prop.multi_select
    .map((o) => o.name?.trim() ?? "")
    .filter((name) => name.length > 0);
}

function extractWinner(
  prop?: NotionPropertyValue
): "Alex" | "Chin" | "Draw" | null {
  const val = extractSelect(prop);
  if (val === "Alex" || val === "Chin" || val === "Draw") return val;
  return null;
}

function parseNotionPage(page: NotionPage): RawNotionRow {
  const props = page.properties ?? {};
  return {
    id: page.id,
    name: extractTitle(props["Name"]),
    type: extractSelect(props["Type"]),
    status: extractSelect(props["Status"]),
    date: props["Date"]?.date?.start ?? null,
    createdTime: page.created_time ?? "",
    lastEditedTime: page.last_edited_time ?? page.created_time ?? "",
    sourceId: extractRichText(props["Source ID"]),
    vlogCreated: Boolean(props["Vlog Created"]?.checkbox),
    order:
      typeof props["Order"]?.number === "number"
        ? props["Order"].number
        : typeof props["Priority"]?.number === "number"
          ? props["Priority"].number
          : null,
    category: extractSelect(props["Category"]),
    winner: extractWinner(props["Winner"]),
    alexScore:
      typeof props["Alex score"]?.number === "number"
        ? props["Alex score"].number
        : null,
    chinScore:
      typeof props["Chin score"]?.number === "number"
        ? props["Chin score"].number
        : null,
    games: extractMultiSelect(props["Games"]),
  };
}

async function fetchDatabaseTypesAndRows(
  databaseId: string
): Promise<{ types: string[]; rows: RawNotionRow[] }> {
  const [schema, rows] = await Promise.all([
    notionFetch<NotionDatabaseResponse>(`/databases/${databaseId}`, {
      method: "GET",
    }),
    (async () => {
      const collected: RawNotionRow[] = [];
      let cursor: string | null = null;

      for (let pageIndex = 0; pageIndex < 20; pageIndex++) {
        const body: Record<string, unknown> = { page_size: 100 };
        if (cursor) body.start_cursor = cursor;

        const resp = await notionFetch<NotionQueryResponse>(
          `/databases/${databaseId}/query`,
          { method: "POST", body }
        );

        for (const page of resp.results) {
          collected.push(parseNotionPage(page));
        }

        if (!resp.has_more || !resp.next_cursor) break;
        cursor = resp.next_cursor;
      }

      return collected;
    })(),
  ]);

  const typeProp = schema.properties?.["Type"];
  const types =
    typeProp?.select?.options
      ?.map((o) => o.name?.trim() ?? "")
      .filter((n) => n.length > 0) ?? [];

  return { types, rows };
}

async function createVlogPageInNotion(
  creativeDbId: string,
  item: PendingVlogItem
): Promise<RawNotionRow> {
  const page = await notionFetch<NotionPage>("/pages", {
    method: "POST",
    body: {
      parent: { database_id: creativeDbId },
      properties: {
        Name: {
          title: [{ text: { content: item.vlogTitle } }],
        },
        Type: {
          select: { name: "Vlog" },
        },
        "Source ID": {
          rich_text: [{ text: { content: item.sourceId } }],
        },
      },
    },
  });
  return parseNotionPage(page);
}

async function markVlogCreatedOnSourcePage(sourcePageId: string): Promise<void> {
  await notionFetch<NotionPage>(`/pages/${sourcePageId}`, {
    method: "PATCH",
    body: {
      properties: {
        "Vlog Created": {
          checkbox: true,
        },
      },
    },
  });
}

/**
 * Checks all 3 databases for newly Posted eligible items and creates a matching
 * unmarked Vlog row in Creative Hobbies, then ticks `Vlog Created` on the source row
 * so deleting the Vlog row will never recreate it.
 */
export async function syncVlogEntriesFromRows(params: {
  creativeDbId: string;
  productiveRows: RawNotionRow[];
  creativeRows: RawNotionRow[];
  personalRows: RawNotionRow[];
  nowMs?: number;
}): Promise<RawNotionRow[]> {
  const missing = findMissingVlogSources({
    allRows: [
      ...params.productiveRows,
      ...params.creativeRows,
      ...params.personalRows,
    ],
    creativeRows: params.creativeRows,
    nowMs: params.nowMs,
  });

  if (missing.length === 0) return [];

  const created: RawNotionRow[] = [];
  for (const item of missing) {
    try {
      const createdRow = await createVlogPageInNotion(params.creativeDbId, item);
      created.push(createdRow);
      try {
        await markVlogCreatedOnSourcePage(item.sourceId);
      } catch {
        // Source ID fallback still guards against duplicates even if checkbox write fails
      }
    } catch {
      // Never block tree rendering if a Notion write temporarily fails
    }
  }
  return created;
}

/** Standalone entry point for the private Vercel Schedule handler. */
export async function runScheduledVlogSync(): Promise<{ createdCount: number }> {
  const productiveDbId =
    process.env.NOTION_PRODUCTIVE_DB_ID?.trim() || DEFAULT_PRODUCTIVE_DB_ID;
  const creativeDbId =
    process.env.NOTION_CREATIVE_DB_ID?.trim() || DEFAULT_CREATIVE_DB_ID;
  const personalDbId =
    process.env.NOTION_PERSONAL_DB_ID?.trim() || DEFAULT_PERSONAL_DB_ID;

  const [productive, creative, personal] = await Promise.all([
    fetchDatabaseTypesAndRows(productiveDbId),
    fetchDatabaseTypesAndRows(creativeDbId),
    fetchDatabaseTypesAndRows(personalDbId),
  ]);

  const created = await syncVlogEntriesFromRows({
    creativeDbId,
    productiveRows: productive.rows,
    creativeRows: creative.rows,
    personalRows: personal.rows,
  });

  if (created.length > 0) {
    memoryCache = null;
  }

  return { createdCount: created.length };
}

export async function getSkillTreeData(options?: {
  forceRefresh?: boolean;
}): Promise<SkillTreeData> {
  const now = Date.now();
  const force = Boolean(options?.forceRefresh);

  if (memoryCache) {
    const age = now - memoryCache.fetchedAt;
    if (!force && age < CACHE_TTL_MS) {
      return memoryCache.data;
    }
    if (force && age < MANUAL_SYNC_COOLDOWN_MS) {
      return memoryCache.data;
    }
  }

  const productiveDbId =
    process.env.NOTION_PRODUCTIVE_DB_ID?.trim() || DEFAULT_PRODUCTIVE_DB_ID;
  const creativeDbId =
    process.env.NOTION_CREATIVE_DB_ID?.trim() || DEFAULT_CREATIVE_DB_ID;
  const personalDbId =
    process.env.NOTION_PERSONAL_DB_ID?.trim() || DEFAULT_PERSONAL_DB_ID;
  const youtubeChannelUrl = process.env.YOUTUBE_CHANNEL_URL?.trim() || null;

  const [productive, creative, personal] = await Promise.all([
    fetchDatabaseTypesAndRows(productiveDbId),
    fetchDatabaseTypesAndRows(creativeDbId),
    fetchDatabaseTypesAndRows(personalDbId),
  ]);

  // Auto-spawn Vlog items for newly Posted entries (>= launch date, within 30 days)
  const newlyCreatedVlogs = await syncVlogEntriesFromRows({
    creativeDbId,
    productiveRows: productive.rows,
    creativeRows: creative.rows,
    personalRows: personal.rows,
    nowMs: now,
  });

  const allCreativeRows =
    newlyCreatedVlogs.length > 0
      ? [...creative.rows, ...newlyCreatedVlogs]
      : creative.rows;

  const data = buildSkillTree({
    productiveTypes: productive.types,
    productiveRows: productive.rows,
    creativeTypes: creative.types,
    creativeRows: allCreativeRows,
    personalTypes: personal.types,
    personalRows: personal.rows,
    syncedAt: new Date(now).toISOString(),
    youtubeChannelUrl,
  });

  memoryCache = { data, fetchedAt: now };
  return data;
}
