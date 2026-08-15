# Forge Desk — Nuxt 2 legacy console

[![CI](https://github.com/mcknx/forge-desk-nuxt2/actions/workflows/ci.yml/badge.svg)](https://github.com/mcknx/forge-desk-nuxt2/actions/workflows/ci.yml)

The same product as [forge-desk-nuxt3](https://github.com/mcknx/forge-desk-nuxt3), built the way it
would have been in 2019: **Options API, `asyncData`, Vuex, Vue filters, `head()`**.

## Why this exists

Most job adverts that say "Nuxt" mean **Nuxt 2**. The work is maintaining a
codebase written before the Composition API, not greenfielding a Nuxt 3 app. So
Forge Desk ships twice — once as a modern build, once as the legacy surface —
over one fixture, so the pair demonstrates the thing an employer actually needs:
*can this person read, change and migrate the old idioms?*

Both apps read `data/seed.json` — 12 clients, 48 tasks, 110 time entries,
6 invoices, 40 activity rows. The same search, filter and sort return the same
rows in both. If they ever disagree, one of them has a bug.

## What is here

| Path | What it demonstrates |
|------|----------------------|
| `pages/index.vue` | `asyncData` returning dashboard counts, overdue totals, a 14-day bar chart and the activity feed |
| `pages/clients/index.vue` | `fetch()` filling Vuex; search, status filter, sort and paging entirely from getters |
| `pages/clients/_id/index.vue` | nested dynamic route — client header, its tasks, its time, its invoices |
| `pages/tasks/index.vue` | namespaced Vuex module, status/priority/overdue filters, sortable column headers |
| `pages/tasks/_id.vue` | flat dynamic route — task detail, logged-vs-estimate variance, `error()` on a bad id |
| `pages/about.vue` | plain-English account of what the Nuxt 3 build does differently |
| `layouts/default.vue` | `<nuxt />`, header nav, footer |
| `layouts/error.vue` | the Nuxt 2 error layout, handling 404 and 500 |
| `store/index.js` | Vuex root — state, getters, mutations, actions, `nuxtServerInit` |
| `store/tasks.js` | a namespaced module, auto-registered by filename |
| `middleware/track.js` | route middleware, named by the `middleware: 'track'` page property |
| `plugins/filters.js` | `Vue.filter` for money, hours and dates — removed in Vue 3, so it is the best migration material in the repo |
| `lib/data.js` | the data layer, mirroring what the Nitro routes do in Nuxt 3 |
| `lib/rules.js` | the pure rules both apps share, plain CommonJS so the check script can require the same file the bundle uses |
| `assets/main.css` | hand-written, deliberately dated — square corners, hairline borders, one accent blue |

No UI framework, no Pinia, no `<script setup>`, no auto-imports. Adding them
would defeat the point.

## Rules that are easy to get wrong

- Money is stored in **minor units** everywhere and divided by 100 exactly once, in the display filter.
- A **done task is never overdue**, however late it closed.
- A task with **no due date sorts last** in both directions — a null due date means "someday", not 1970.
- Paging **clamps** to the last real page, so a stale `?page=9` after a filter shows rows, not an empty table.

All four live in `lib/rules.js` and are asserted by `npm run check`.

## Run

```bash
cd local-sites/forge-desk-nuxt2
npm install
npm run dev          # http://localhost:3000
```

## Check and build

```bash
npm run check        # fixture integrity + the shared rules
npm run generate     # static build → dist/
```

`nuxt.config.js` keeps `target: 'static'`, so `generate` writes a self-contained
`dist/` that any static host will serve — there is no Node process in
production. The detail routes come from `generate.routes` rather than the
crawler, because the crawler only sees links that made it onto page one of each
paginated table.

Verified on Node 20.17.0 with no extra flags — this build does not need
`NODE_OPTIONS=--openssl-legacy-provider`.

## Migration

[MIGRATION.md](https://github.com/mcknx/forge-desk-nuxt3/blob/main/MIGRATION.md) maps this app to the Nuxt 3 one file by file:
`asyncData` → `useAsyncData`, Vuex → Pinia, `Vue.filter` → `utils/format.ts`,
`head()` → `useSeoMeta()`, `_id.vue` → `[id].vue`, `<nuxt />` → `<NuxtPage />`.
`/about` in this app is the short version of the same story.

## Honest framing

Portfolio work, not client work — a legacy surface built on purpose so a
migration can be shown rather than described.
