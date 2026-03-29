# Derail

DaVinci Resolve–styled TTRPG campaign planner: **Draft**, **Write**, **Roam**, **Wrangle**, **The Deck**, **Launch**, plus **Yes, And** (SiliconFlow) sidebar. Campaign data is **local-first** (IndexedDB + JSON export). Optional **Supabase** auth stores account session; run `supabase/migrations/001_init.sql` for `user_preferences`.

## Setup

```bash
npm install
cp .env.local.example .env.local
# Fill Supabase URL/key; add SILICONFLOW_API_KEY for AI sidebar.
npm run dev
```

- **Export:** `⌘S` / `Ctrl+S` in a campaign, or the Export button (shows estimated JSON size).
- **Auto-save:** IndexedDB every ~30s; header shows stale warning after ~10 minutes.
- **Max campaigns:** 6 (dashboard).

## Stack

Next.js (App Router), Tailwind + shadcn, Zustand, Tiptap, react-konva, Blockly, react-grid-layout, idb-keyval, Supabase SSR client.
