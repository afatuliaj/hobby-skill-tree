import { NextResponse } from "next/server";
import { getSkillTreeData } from "@/lib/notion";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get("refresh") === "1";
    const data = await getSkillTreeData({ forceRefresh });

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": forceRefresh
          ? "no-store"
          : "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to sync Notion hobby databases.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
