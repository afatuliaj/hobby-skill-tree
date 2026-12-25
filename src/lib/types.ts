export type Side = "productive" | "creative" | "personal";

export type VisibleStatus =
  | "Posted"
  | "In progress"
  | "Editing"
  | "Ready"
  | "Unmarked";

export type PipelineStatus = "In progress" | "Editing" | "Ready";

export type SquareKind = "earned" | "partial" | "pipeline" | "backlog";

export interface HobbyProfileLink {
  url: string;
  label: string;
  platform: string;
}

export interface RawNotionRow {
  id: string;
  name: string;
  type: string | null;
  status: string | null;
  date: string | null;
  createdTime: string;
  lastEditedTime?: string;
  sourceId?: string | null;
  vlogCreated?: boolean;
  /** Optional numeric Order / Priority column in Notion for explicit custom ordering */
  order?: number | null;
  category: string | null;
  winner: "Alex" | "Chin" | "Draw" | null;
  alexScore: number | null;
  chinScore: number | null;
  games: string[];
}

export interface PublicHobbyItem {
  id: string;
  name: string;
  status: VisibleStatus;
  date: string | null;
  category: string | null;
  winner?: "Alex" | "Chin" | "Draw" | null;
  alexScore?: number | null;
  chinScore?: number | null;
  games?: string[];
}

export interface SquareNode {
  id: string;
  legId: string;
  index: number;
  kind: SquareKind;
  /** True on every 5th square along a branch (Rank 5, 10, 15, ...) */
  isBoss: boolean;
  /** 1 for earned, 0..1 for partial, 0 for pipeline/backlog */
  progress: number;
  filledCount: number;
  targetCount: number;
  pipelineStatus?: PipelineStatus;
  items: PublicHobbyItem[];
}

export interface BossMilestone {
  id: string;
  legId: string;
  hobbyName: string;
  side: Side;
  rank: number; // 5, 10, 15, ...
  completedDate: string | null; // ISO date of the 5th square completion
  recapItems: string[]; // Numbered 1..5 shortened titles that unlocked this Boss Rank
}

export interface AlexVsChinRecord {
  alexWins: number;
  chinWins: number;
  draws: number;
}

export interface HobbyLeg {
  id: string;
  name: string;
  side: Side;
  postsPerSquare: number;
  postedCount: number;
  earnedSquares: number;
  bossSquares: number;
  partialCount: number;
  pipelineCount: number;
  /** True when at least one Posted item on this branch was dated within the last 14 days */
  isRecent: boolean;
  profileLink: HobbyProfileLink | null;
  postedItems: PublicHobbyItem[];
  pipelineItems: PublicHobbyItem[];
  backlogItems: PublicHobbyItem[];
  squares: SquareNode[];
  record?: AlexVsChinRecord;
}

export interface LogEntry {
  id: string;
  date: string | null;
  sortKey: string;
  name: string;
  shortName: string;
  hobbyName: string;
  side: Side;
}

export interface SkillTreeData {
  syncedAt: string;
  productiveLegs: HobbyLeg[];
  creativeLegs: HobbyLeg[];
  personalLegs: HobbyLeg[];
  totalEarnedSquares: number;
  totalBossSquares: number;
  totalPostedItems: number;
  bossMilestones: BossMilestone[];
  logEntries: LogEntry[];
}
