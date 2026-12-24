import { SkillTreeApp } from "@/components/SkillTreeApp";
import { getSkillTreeData } from "@/lib/notion";
import { buildSkillTree } from "@/lib/progression";
import type { SkillTreeData } from "@/lib/types";

export const dynamic = "force-dynamic";

const FALLBACK_EMPTY_TREE: SkillTreeData = buildSkillTree({
  productiveTypes: ["Robotics", "Software", "Research", "Boot.dev"],
  productiveRows: [],
  creativeTypes: ["YouTube", "Podcast", "AlexVsChin", "Vlog"],
  creativeRows: [],
  personalTypes: ["Gym", "Reading"],
  personalRows: [],
});

export default async function HomePage() {
  let initialData: SkillTreeData = FALLBACK_EMPTY_TREE;
  let initialError: string | null = null;

  try {
    initialData = await getSkillTreeData();
  } catch (err) {
    initialError =
      err instanceof Error
        ? err.message
        : "Unable to load live Notion data. Click sync to retry.";
  }

  return <SkillTreeApp initialData={initialData} initialError={initialError} />;
}
