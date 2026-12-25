import { describe, expect, it } from "vitest";
import { buildSkillTree, shortenTaskName } from "../progression";
import { computeSpiderLayout } from "../spider-layout";
import type { RawNotionRow } from "../types";
import { findMissingVlogSources } from "../vlog-automation";

function makeRow(overrides: Partial<RawNotionRow>): RawNotionRow {
  return {
    id: overrides.id ?? "row-1",
    name: overrides.name ?? "Untitled",
    type: "type" in overrides ? (overrides.type ?? null) : "Research",
    status: "status" in overrides ? (overrides.status ?? null) : "Posted",
    date: "date" in overrides ? (overrides.date ?? null) : "2026-11-10",
    createdTime: overrides.createdTime ?? "2026-11-10T10:00:00.000Z",
    lastEditedTime: overrides.lastEditedTime,
    sourceId: overrides.sourceId ?? null,
    vlogCreated: overrides.vlogCreated ?? false,
    category: overrides.category ?? null,
    winner: overrides.winner ?? null,
    alexScore: overrides.alexScore ?? null,
    chinScore: overrides.chinScore ?? null,
    games: overrides.games ?? [],
  };
}

describe("buildSkillTree progression, Personal Hobbies, and Boss Recaps", () => {
  it("handles 1-post, 2-session Gym, 10-post hobbies, and unmarked backlog squares", () => {
    const tree = buildSkillTree({
      productiveTypes: ["Robotics", "Software", "Research", "Boot.dev"],
      productiveRows: [
        makeRow({ id: "r1", name: "Nikkei 225", type: "Research", status: "Posted", date: "2026-11-10" }),
        makeRow({ id: "r2", name: "Is Crypto Dead?", type: "Research", status: "Posted", date: "2026-11-14" }),
        makeRow({ id: "r3", name: "Why hasn't AI taken your job?", type: "Research", status: "In progress", date: null }),
        makeRow({ id: "r4", name: "Secret unpublished idea", type: "Research", status: "Want to do", date: null }),
        makeRow({ id: "r5", name: "Good to do idea", type: "Research", status: "Good to do", date: null }),
        makeRow({ id: "r6", name: "Shortwave radio", type: "Research", status: null, date: null }),
      ],
      creativeTypes: ["YouTube", "Podcast", "AlexVsChin", "Vlog"],
      creativeRows: [
        makeRow({ id: "p1", name: "Alice?", type: "Podcast", status: null, date: null }),
        makeRow({ id: "p2", name: "Carrie", type: "Podcast", status: null, date: null }),
        makeRow({ id: "p3", name: "Zain", type: "Podcast", status: null, date: null }),
        makeRow({ id: "p4", name: "Chin", type: "Podcast", status: null, date: null }),
        makeRow({ id: "v1", name: "Vlog: Unmarked draft", type: "Vlog", status: null, date: null }),
        makeRow({ id: "v2", name: "Vlog: Editing draft", type: "Vlog", status: "Editing", date: null }),
      ],
      personalTypes: ["Gym", "Reading"],
      personalRows: [
        makeRow({ id: "g1", name: "Push day", type: "Gym", status: "Posted", date: "2026-12-20" }),
        makeRow({ id: "g2", name: "Pull day", type: "Gym", status: "Posted", date: "2026-12-22" }),
        makeRow({ id: "g3", name: "Leg day", type: "Gym", status: "Posted", date: "2026-12-23" }),
        makeRow({ id: "g4", name: "Planned upper body", type: "Gym", status: null, date: null }),
        makeRow({ id: "g5", name: "In progress gym", type: "Gym", status: "In progress", date: null }),
        makeRow({ id: "b1", name: "The Alchemist", type: "Reading", status: "In progress", date: null }),
        makeRow({ id: "b2", name: "The art of strategy", type: "Reading", status: null, date: null }),
      ],
      syncedAt: "2026-12-23T12:00:00.000Z",
    });

    const gym = tree.personalLegs.find((l) => l.name === "Gym")!;
    expect(gym.postsPerSquare).toBe(2);
    expect(gym.earnedSquares).toBe(1);
    expect(gym.partialCount).toBe(1);
    expect(gym.squares.map((s) => s.kind)).toEqual(["earned", "partial"]);
    expect(gym.backlogItems).toHaveLength(0);
    expect(gym.pipelineItems).toHaveLength(0);
    expect(gym.squares[1].progress).toBeCloseTo(0.5);
    expect(gym.profileLink).toBeNull();

    const vlog = tree.creativeLegs.find((l) => l.name === "Vlog")!;
    expect(vlog.postsPerSquare).toBe(3);
    expect(vlog.squares.map((s) => s.kind)).toEqual(["pipeline", "backlog"]);
    expect(vlog.backlogItems).toHaveLength(1);
    expect(vlog.pipelineItems).toHaveLength(1);

    const avc = tree.creativeLegs.find((l) => l.name === "AlexVsChin")!;
    expect(avc.postsPerSquare).toBe(3);

    const reading = tree.personalLegs.find((l) => l.name === "Reading")!;
    expect(reading.postsPerSquare).toBe(1);
    expect(reading.squares.map((s) => s.kind)).toEqual(["pipeline", "backlog"]);
    expect(reading.profileLink).toBeNull();

    const research = tree.productiveLegs.find((l) => l.name === "Research")!;
    expect(research.backlogItems.map((i) => i.name)).toEqual([
      "Secret unpublished idea",
      "Good to do idea",
      "Shortwave radio",
    ]);
    expect(research.squares.map((s) => s.kind)).toEqual([
      "earned",
      "earned",
      "pipeline",
      "backlog",
      "backlog",
      "backlog",
    ]);
  });

  it("builds Boss Recap milestones with the 5 shipped items for every 5th earned square", () => {
    const fiveResearch = Array.from({ length: 5 }, (_, i) =>
      makeRow({
        id: `res-${i}`,
        name: i === 4 ? "Skill tree - left side productive, right side creative" : `Article ${i + 1}`,
        type: "Research",
        status: "Posted",
        date: `2026-12-1${i}`,
      })
    );

    const tree = buildSkillTree({
      productiveTypes: ["Research"],
      productiveRows: fiveResearch,
      creativeTypes: [],
      creativeRows: [],
      personalTypes: [],
      personalRows: [],
      syncedAt: "2026-12-23T12:00:00.000Z",
    });

    expect(tree.totalBossSquares).toBe(1);
    expect(tree.bossMilestones).toHaveLength(1);
    expect(tree.bossMilestones[0].rank).toBe(5);
    expect(tree.bossMilestones[0].recapItems).toEqual([
      "Article 1",
      "Article 2",
      "Article 3",
      "Article 4",
      "Skill tree",
    ]);
    expect(shortenTaskName("Skill tree - left side productive, right side creative")).toBe(
      "Skill tree"
    );
  });

  it("positions Productive left, Creative right, and Personal branches descending downward", () => {
    const tree = buildSkillTree({
      productiveTypes: ["Robotics", "Software", "Research", "Boot.dev"],
      productiveRows: [makeRow({ id: "r1", type: "Research", status: "Posted" })],
      creativeTypes: ["YouTube", "Podcast", "AlexVsChin", "Vlog"],
      creativeRows: [makeRow({ id: "c1", type: "AlexVsChin", status: "Posted" })],
      personalTypes: ["Gym", "Reading"],
      personalRows: [
        makeRow({ id: "g1", type: "Gym", status: "Posted" }),
        makeRow({ id: "b1", type: "Reading", status: "In progress" }),
      ],
    });

    const layout = computeSpiderLayout(tree);
    expect(layout.legs).toHaveLength(10);
    expect(layout.personalHeader).not.toBeNull();

    for (const pLeg of layout.legs) {
      for (const sq of pLeg.squares) {
        if (pLeg.side === "productive") expect(sq.cx).toBeLessThan(0);
        if (pLeg.side === "creative") expect(sq.cx).toBeGreaterThan(0);
        if (pLeg.side === "personal") expect(sq.cy).toBeGreaterThan(200);
      }
    }
  });
});

describe("findMissingVlogSources automation rules", () => {
  it("spawns Vlog entries for Productive, YouTube, Podcast, and Reading, excludes Vlog/AlexVsChin/Gym, and prevents duplicates", () => {
    const nowMs = Date.parse("2026-12-24T12:00:00.000Z");
    const existingCreative: RawNotionRow[] = [
      makeRow({
        id: "vlog-1",
        name: "Vlog: Already synced",
        type: "Vlog",
        status: null,
        sourceId: "src-done",
      }),
      makeRow({
        id: "vlog-posted",
        name: "My posted vlog",
        type: "Vlog",
        status: "Posted",
        date: "2026-12-24",
      }),
      makeRow({
        id: "avc-new",
        name: "Wordle match",
        type: "AlexVsChin",
        status: "Posted",
        date: "2026-12-24",
      }),
      makeRow({
        id: "yt-new",
        name: "AI 101 - intro breakdown",
        type: "YouTube",
        status: "Posted",
        date: "2026-12-24",
      }),
    ];

    const allRows: RawNotionRow[] = [
      ...existingCreative,
      makeRow({ id: "src-done", name: "Already synced", type: "Software", status: "Posted", date: "2026-12-24" }),
      makeRow({ id: "old-post", name: "Old November post", type: "Research", status: "Posted", date: "2026-11-14" }),
      makeRow({ id: "book-new", name: "The Alchemist", type: "Reading", status: "Posted", date: "2026-12-24" }),
      makeRow({
        id: "deleted-vlog-src",
        name: "Docker",
        type: "Boot.dev",
        status: "Posted",
        date: "2026-12-24",
        vlogCreated: true,
      }),
      makeRow({ id: "gym-new", name: "Upper body", type: "Gym", status: "Posted", date: "2026-12-24" }),
      makeRow({ id: "wip-rob", name: "Thermostat", type: "Robotics", status: "In progress", date: "2026-12-24" }),
    ];

    const pending = findMissingVlogSources({
      allRows,
      creativeRows: existingCreative,
      nowMs,
      startDate: "2026-12-23",
    });

    expect(pending.map((p) => p.vlogTitle)).toEqual([
      "Vlog: AI 101",
      "Vlog: The Alchemist",
    ]);
    expect(pending.map((p) => p.sourceId)).toEqual(["yt-new", "book-new"]);
  });
});
