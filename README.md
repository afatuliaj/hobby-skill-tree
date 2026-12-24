# Hobby Skill Tree

A live, Notion-connected 3-way RPG skill tree tracking **Productive** (upper-left), **Creative** (upper-right), and **Personal** (bottom) hobbies. Built with Next.js App Router, TypeScript, Tailwind CSS, and SVG/Canvas on Vercel's free Hobby tier.

**Live site:** https://hobby-skill-tree.vercel.app

![Hobby Skill Tree](./docs/preview.jpg)

## Features

- **3-way Witcher-inspired dark-steel spider tree:** Parallel 45-degree PCB-style bus rails radiate out from a central octagonal 8-bit pixel medallion into three distinct wings (`PRODUCTIVE`, `CREATIVE`, and `PERSONAL`), complete with a faint architectural grid, quadrant-tinted drifting particles, and Notion iframe embed support.
- **Live Notion sync (3 databases):** Reads `Productive Hobbies`, `Creative Hobbies`, and `Personal Hobbies` server-side via `/api/tree` (60-second cache plus manual Sync). Adding a new `Type` option in Notion automatically spawns a new branch.
- **Progression mechanics:**
  - `Posted` entries extend a branch with lit coloured squares (`1` post per square by default; `10` posts per square for `AlexVsChin` and `Vlog`; `2` sessions per square for `Gym`, with proportional partial-fill progress).
  - `In progress`, `Editing`, and `Ready` entries render as 50%-faded antique gold squares.
  - Non-posted backlog entries render as progressively fading hoverable squares (`n` items = `n` squares; `Vlog` and `Gym` remain strictly Posted-only).
  - Branches updated within the last 14 days display a subtle neon rail shimmer and square glints.
- **Boss Squares, Mastery Seals & 2-Sided Poker Chip PNGs:**
  - Every 5th earned square on a branch upgrades into a gilded Boss square, adds a Roman numeral Mastery Seal beside the branch heading, upgrades the central medallion ring, and logs the milestone in the **Boss Log** drawer.
  - Clicking **Front** or **Back** in Boss Log renders print-ready 1024x1024 (300 DPI) circular poker chip / metal coin PNGs client-side in `Barlow Condensed` (zero server compute or storage cost).
- **Shipped Log & 20-Item Mastery Seal Inventory:**
  - **Shipped Log:** 3-column chronological log (`DATE | BRANCH | ITEM`) with shortened task names and branch-matched colours.
  - **Inventory:** 20 cosmetic unlocks earned one per Mastery Seal (`Seal 1` to `Seal 20`), sortable `By Seal` or `By Category`, covering Ambient Auras, Backdrop Grids, Branch Rails, Avatar Click Effects, and Medallion Styles (persisted in `localStorage`).
- **Automated Posted -> Vlog sync:** A private Vercel Schedule (`vercel.json` -> `/api/schedules/vlog-sync`) checks newly `Posted` items every 6 hours (plus on Sync), spawns a matching `Vlog` row in Notion Creative Hobbies, and ticks `Vlog Created` on the source item for permanent deduplication.

## Local Development (PowerShell)

1. Copy `.env.example` to `.env.local` and set `NOTION_PERSONAL_API_KEY` (plus your Notion database IDs if self-hosting).
2. Install dependencies and run the dev server:
   ```powershell
   npm.cmd install
   npm.cmd run dev
   ```
3. Open `http://localhost:3000`.

## Testing & Build

```powershell
npm.cmd test
npm.cmd run build
```

## Deploying to Vercel

1. Import this repository into Vercel.
2. Add the following environment variables in Vercel Project Settings:
   - `NOTION_PERSONAL_API_KEY` (Notion internal integration secret)
   - `NOTION_PRODUCTIVE_DB_ID`
   - `NOTION_CREATIVE_DB_ID`
   - `NOTION_PERSONAL_DB_ID`
   - `YOUTUBE_CHANNEL_URL` (optional)
3. Deploy.
