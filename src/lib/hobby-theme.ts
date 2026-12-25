import type { Side } from "./types";

export type HobbyHueKey = "blue" | "green" | "rust" | "purple" | "magenta" | "yellow";

export interface HobbyVisualTheme {
  key: HobbyHueKey;
  gradId: string;
  glowFilter: string;
  borderOuter: string;
  borderInner: string;
  glyphUnlocked: string;
  glyphLocked: string;
  railActive: string;
  accentHex: string;
  drawerDiamond: string;
  drawerText: string;
  drawerHighlight: string;
  drawerSelected: string;
  drawerBar: string;
}

export const HOBBY_THEMES: Record<HobbyHueKey, HobbyVisualTheme> = {
  blue: {
    key: "blue",
    gradId: "witcher-fill-blue",
    glowFilter: "url(#witcher-glow-blue)",
    borderOuter: "#8eb2e0",
    borderInner: "#41638f",
    glyphUnlocked: "#e6f0fc",
    glyphLocked: "#3f4f66",
    railActive: "#5b86bf",
    accentHex: "#5582c8",
    drawerDiamond: "bg-[#5582c8]",
    drawerText: "text-[#82b0f2]",
    drawerHighlight: "border-[#4b73b0]/70 bg-[#102442]/60",
    drawerSelected: "border-[#7eaaf0]/95 bg-[#193a6b]/85",
    drawerBar: "bg-[#4d7cc4]",
  },
  green: {
    key: "green",
    gradId: "witcher-fill-green",
    glowFilter: "url(#witcher-glow-green)",
    borderOuter: "#8fc2a3",
    borderInner: "#3f6e52",
    glyphUnlocked: "#e6f4ec",
    glyphLocked: "#3d5246",
    railActive: "#5a916f",
    accentHex: "#4e9468",
    drawerDiamond: "bg-[#4e9468]",
    drawerText: "text-[#7cc99a]",
    drawerHighlight: "border-[#427d58]/70 bg-[#0e2d1b]/60",
    drawerSelected: "border-[#73bf90]/95 bg-[#16472b]/85",
    drawerBar: "bg-[#468c60]",
  },
  rust: {
    key: "rust",
    gradId: "witcher-fill-rust",
    glowFilter: "url(#witcher-glow-rust)",
    borderOuter: "#d49880",
    borderInner: "#7d4531",
    glyphUnlocked: "#faece6",
    glyphLocked: "#573d34",
    railActive: "#a85d43",
    accentHex: "#b8593d",
    drawerDiamond: "bg-[#b8593d]",
    drawerText: "text-[#e38c70]",
    drawerHighlight: "border-[#964932]/70 bg-[#36160d]/60",
    drawerSelected: "border-[#cf795d]/95 bg-[#522316]/85",
    drawerBar: "bg-[#b0553a]",
  },
  purple: {
    key: "purple",
    gradId: "witcher-fill-purple",
    glowFilter: "url(#witcher-glow-purple)",
    borderOuter: "#b79ad6",
    borderInner: "#634685",
    glyphUnlocked: "#f1e8fc",
    glyphLocked: "#4d3f5e",
    railActive: "#8864b0",
    accentHex: "#9268bf",
    drawerDiamond: "bg-[#9268bf]",
    drawerText: "text-[#c09ae8]",
    drawerHighlight: "border-[#734f9c]/70 bg-[#231238]/60",
    drawerSelected: "border-[#a781d4]/95 bg-[#381e59]/85",
    drawerBar: "bg-[#885eb5]",
  },
  magenta: {
    key: "magenta",
    gradId: "witcher-fill-magenta",
    glowFilter: "url(#witcher-glow-magenta)",
    borderOuter: "#d68fb4",
    borderInner: "#7d3d5f",
    glyphUnlocked: "#fce8f3",
    glyphLocked: "#593b4b",
    railActive: "#a85481",
    accentHex: "#bd4f89",
    drawerDiamond: "bg-[#bd4f89]",
    drawerText: "text-[#e889bb]",
    drawerHighlight: "border-[#943e6c]/70 bg-[#361025]/60",
    drawerSelected: "border-[#cf6ca1]/95 bg-[#541b3b]/85",
    drawerBar: "bg-[#b54a83]",
  },
  yellow: {
    key: "yellow",
    gradId: "witcher-fill-yellow",
    glowFilter: "url(#witcher-glow-yellow)",
    borderOuter: "#e0c46c",
    borderInner: "#826b2a",
    glyphUnlocked: "#faf4e1",
    glyphLocked: "#5c5030",
    railActive: "#b3953e",
    accentHex: "#cca83d",
    drawerDiamond: "bg-[#cca83d]",
    drawerText: "text-[#ebd07c]",
    drawerHighlight: "border-[#9e802c]/70 bg-[#33290e]/60",
    drawerSelected: "border-[#d6b554]/95 bg-[#4f4017]/85",
    drawerBar: "bg-[#c4a037]",
  },
};

export function getHobbyTheme(hobbyName: string, side: Side): HobbyVisualTheme {
  const key = hobbyName.trim().toLowerCase();
  if (key === "robotics" || key === "software") return HOBBY_THEMES.blue;
  if (key === "research" || key === "boot.dev" || key === "devops") {
    return HOBBY_THEMES.green;
  }
  if (key === "youtube") return HOBBY_THEMES.rust;
  if (key === "podcast") return HOBBY_THEMES.purple;
  if (key === "alexvschin" || key === "vlog") return HOBBY_THEMES.magenta;
  if (key === "gym" || key === "reading") return HOBBY_THEMES.yellow;

  if (side === "personal") return HOBBY_THEMES.yellow;
  return side === "productive" ? HOBBY_THEMES.green : HOBBY_THEMES.purple;
}
