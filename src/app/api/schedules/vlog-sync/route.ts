import { handleSchedule } from "@vercel/schedules";
import { runScheduledVlogSync } from "@/lib/notion";

export const dynamic = "force-dynamic";

export const POST = handleSchedule(async (metadata) => {
  const result = await runScheduledVlogSync();
  console.log(
    `[schedule:${metadata.name}] run=${metadata.executionId} createdVlogs=${result.createdCount}`
  );
});
