import type { HobbyProfileLink, PipelineStatus, Side } from "./types";

export const DEFAULT_PRODUCTIVE_DB_ID = "43e4fb5e-462b-80b1-a3df-f4a4fa6b38be";
export const DEFAULT_CREATIVE_DB_ID = "4134fb5e-462b-80db-a461-e1f1bb46763e";
export const DEFAULT_PERSONAL_DB_ID = "43f4fb5e-462b-8062-aafb-d190fee5780a";

export const PIPELINE_STATUSES: readonly PipelineStatus[] = [
  "In progress",
  "Editing",
  "Ready",
] as const;

export const PIPELINE_STATUS_SET = new Set<string>(PIPELINE_STATUSES);

/** Number of Posted entries needed to complete one full square. Default is 1. */
export const POSTS_PER_SQUARE: Record<string, number> = {
  AlexVsChin: 10,
  Vlog: 10,
  Gym: 2,
};

/** Preferred display order on each wing; any new Notion Types append alphabetically. */
export const PREFERRED_LEG_ORDER: Record<Side, string[]> = {
  productive: ["Robotics", "Software", "Research", "Boot.dev"],
  creative: ["YouTube", "Podcast", "AlexVsChin", "Vlog"],
  personal: ["Gym", "Reading"],
};

/** Hobbies excluded from auto-creating a Vlog item when marked Posted. */
export const VLOG_EXCLUDED_TYPES = new Set(["vlog", "alexvschin", "gym"]);

/** Hobbies that only show Posted/completed squares (no faded backlog or pipeline squares). */
export const POSTED_ONLY_HOBBIES = new Set(["vlog", "gym"]);

export function isPostedOnlyHobby(hobbyName: string): boolean {
  return POSTED_ONLY_HOBBIES.has(hobbyName.trim().toLowerCase());
}

/** Automation launch cutoff (YYYY-MM-DD): older historical posts will not backfill Vlogs. */
export const VLOG_AUTOMATION_START_DATE = "2026-12-23";

/** Rolling lookback window (days) for checking newly Posted entries to mirror into Vlog. */
export const VLOG_LOOKBACK_DAYS = 30;

export function getPostsPerSquare(hobbyName: string): number {
  const key = hobbyName.trim();
  const exact = POSTS_PER_SQUARE[key];
  if (exact) return exact;
  const lower = key.toLowerCase();
  for (const [name, threshold] of Object.entries(POSTS_PER_SQUARE)) {
    if (name.toLowerCase() === lower) return threshold;
  }
  return 1;
}

export function getProfileLink(
  hobbyName: string,
  youtubeChannelUrl?: string | null
): HobbyProfileLink | null {
  const lower = hobbyName.trim().toLowerCase();

  if (lower === "software" || lower === "robotics") {
    return {
      url: "https://github.com/afatuliaj",
      label: "github.com/afatuliaj",
      platform: "GitHub",
    };
  }
  if (lower === "research") {
    return {
      url: "https://afatuliaj.substack.com",
      label: "afatuliaj.substack.com",
      platform: "Substack",
    };
  }
  if (lower === "podcast") {
    return {
      url: "https://open.spotify.com/show/79TKQwEO1o55Y60XdHTTTL",
      label: "Listen on Spotify",
      platform: "Spotify",
    };
  }
  if (lower === "alexvschin") {
    return {
      url: "https://www.instagram.com/alexvschin/",
      label: "@alexvschin",
      platform: "Instagram",
    };
  }
  if (lower === "vlog") {
    return {
      url: "https://www.instagram.com/afatuliaj_vlogs/",
      label: "@afatuliaj_vlogs",
      platform: "Instagram",
    };
  }
  if (lower === "youtube") {
    const cleanUrl = (youtubeChannelUrl ?? "").trim();
    const resolvedUrl =
      cleanUrl.startsWith("https://") || cleanUrl.startsWith("http://")
        ? cleanUrl
        : "https://www.youtube.com/@afatuliaj";
    return {
      url: resolvedUrl,
      label: "youtube.com/@afatuliaj",
      platform: "YouTube",
    };
  }
  if (lower === "boot.dev" || lower === "devops" || lower === "gym" || lower === "reading") {
    return null;
  }

  return null;
}
