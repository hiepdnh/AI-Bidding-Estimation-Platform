# Repository Guidelines

## Project Overview

**AI Bidding & Estimation Platform** (`ai-bidding-estimation-platform`) — an internal Next.js tool that replaces a manual `Template_Estimation.xlsx` workflow: a PM uploads requirement documents (PDF/DOCX/Excel), an AI adapter drafts scope/estimation content, an auto-calculator applies WBS points × adjustment rate × effort-distribution rules, the PM edits the result in an inline grid, then approves a versioned snapshot and generates a Markdown deliverable (multi-language VI/EN/JA output).

The repo has **two coexisting layers**:
1. **The application** (root `app/`, `components/`, `lib/`, `actions/`) — **MVP implemented** (Sprint 1–9 of `implementation-plan.md`): full role selection, Admin baseline-parameter CRUD, PM bid creation, document upload + AI drafting pipeline, editable estimation grid with live recalculation, and approval/versioning/Markdown output. Quotation, Master Schedule, and Organization Chart tables exist in the schema (data-model-ready) but have no AI-draft or UI yet — that's Phase 2 backlog (`implementation-plan.md` Sprint 10+), intentionally out of scope.
2. **The "Agentic Development Lifecycle" SDLC skills framework** (`.opencode/skills/`, `templates/`, `docs/`) — a Vietnamese-language, role-based agent workflow (PM/BA/Dev/Tech Lead/QA/Bridge Engineer/SM) that governs *how* work on layer 1 is planned, risk-classified, implemented, reviewed, and documented. It is dev-tooling only: `.dockerignore` excludes `.opencode/` from the production image, but `.gitignore` keeps it version-controlled.

Read `docs/tasks/ai-bidding-estimation-platform/{requirements,architecture,data-model,implementation-plan,prompt-design}.md` before changing domain logic — they are the design source of truth. `docs/tasks/ai-bidding-estimation-platform/verification.md` records what has actually been exercised (browser E2E + Docker) versus code-review-only.

## Architecture & Data Flow

Implemented pipeline (per `docs/tasks/ai-bidding-estimation-platform/architecture.md`):

```
Upload docs (PDF/DOCX/XLSX)               [actions/document.ts#uploadDocument]
  → extract text (lib/documents/parser.ts) + per-file AI summarize
  → "Process with AI"                     [actions/document.ts#processDocuments]
  → merge summaries → AI Scope draft → AI Estimation Detail draft
  → EstimateCalculator: WBS × AdjustmentRate × EffortDistribution% (lib/estimation/calculator.ts)
  → PM editable detail grid                [actions/estimation.ts] (inline edit → recalc on change)
  → Approve                                [actions/approval.ts#approveBid] → BidVersion snapshot (immutable)
  → MarkdownGen (lib/markdown/generator.ts) → downloadable .md (VI/EN/JA headings)
```

- Module boundaries: UI (Server/Client Components) → Server Actions (`actions/*.ts`) → Core services (`lib/documents`, `lib/ai`, `lib/estimation`, `lib/markdown`) → Data layer (Drizzle over SQLite, `lib/db`, read helpers in `lib/queries`).
- `AIProvider` is a pluggable adapter (`lib/ai/adapter.ts`): `createAIProvider()` switches on `AI_PROVIDER` env — `mock` (default, offline, zero cost, deterministic fixtures in `lib/ai/mock-provider.ts`) or `openai` (`lib/ai/openai-provider.ts`, needs `AI_API_KEY`). AI draft prompts always run with a fixed `'vi'` language; the PM-facing output-language selector only affects Markdown section headings (`lib/markdown/generator.ts`), not the drafted content itself — see `docs/api/approval.md`.
- Routes: `/` (role selector), `/admin/parameters` (Admin: complexity levels, effort distribution %, onsite/offshore split), `/pm/bids`, `/pm/bids/new`, `/pm/bids/[id]` (tabs: Documents/Scope/Detail/Summary/Output).
- Role handling is a cookie selector (`lib/role.ts`, `actions/role.ts`) — **no real auth**; nothing server-side blocks a PM from opening `/admin/**` by URL. NextAuth is Phase-2/P3.
- `bids.status` is `'draft' | 'approved'`; once approved every mutation UI is disabled (BR-008) and `approveBid` cannot be called again on the same bid (MVP does not support re-approval / multiple versions — see `docs/api/approval.md`).
- Baseline parameters (`estimation_parameters` where `bidId IS NULL`) are read **fresh on every calculation** — both the first AI draft and every later PM edit — via `getOrCreateGlobalParameters()` (`lib/queries/parameters.ts`), which also auto-seeds VTI defaults on first call. `estimation_details.parametersSnapshotJson` is a write-once audit copy, never read back for calculations.

## Key Directories

| Path | Purpose |
|---|---|
| `app/` | Next.js App Router routes: `/` (role selector), `admin/parameters/`, `pm/bids/`, `pm/bids/new/`, `pm/bids/[id]/`. Pages that read the DB export `dynamic = 'force-dynamic'` — required so Next doesn't try to statically prerender them at Docker build time, before migrations have run. |
| `actions/` | Server Actions (`'use server'`), one file per domain: `role.ts`, `bid.ts`, `document.ts` (upload + AI pipeline), `parameter.ts` (Admin CRUD), `estimation.ts` (scope/grid edits + recalculation), `approval.ts`. Called directly from Client Components with plain arguments, not just `<form action>`. |
| `components/ui/` | Hand-rolled shadcn-style primitives (`cva`/`Slot`/`cn()` pattern): `button`, `input`, `textarea`, `label`, `card`, `table`, `badge`, `select` (native `<select>`), `tabs` (custom React-state implementation, **not** Radix). Follow this pattern for any new primitive rather than pulling in a new UI dependency. |
| `components/admin/`, `components/pm/` | Feature components consuming the actions above (e.g. `documents-tab.tsx`, `estimation-detail-grid.tsx`, `complexity-table.tsx`). |
| `lib/db/` | `schema.ts` (21-table Drizzle schema + relations), `index.ts` (singleton `db` instance, schema-aware `.query` API), `migrate.ts` (`pnpm db:migrate`), `seed.ts` (`pnpm seed`). |
| `lib/queries/` | Read helpers shared across pages/actions: `parameters.ts` (`getOrCreateGlobalParameters`), `bid.ts` (`listBids`, `getBidWithRelations` + the `BidWithRelations` type). |
| `lib/ai/` | `types.ts` (`AIProvider` interface), `adapter.ts` (`createAIProvider`, `aiComplete` retry wrapper, `parseAIJson`), `mock-provider.ts`, `openai-provider.ts`, `prompts/*.ts` (one file per pipeline stage, mirrors `prompt-design.md`). |
| `lib/documents/` | `parser.ts` (`detectFileType`, `extractText` via `pdf-parse`/`mammoth`/`xlsx`), `storage.ts` (save/read/delete under `data/uploads/{bidId}/`). |
| `lib/estimation/` | `constants.ts` (default complexity/effort/onsite-offshore per `requirements.md` Phụ lục B), `calculator.ts` (`calculateLineItemEffort`, `buildSummary`, `sumTotalMd` — pure functions), `validation.ts` (`sumsTo100`). |
| `lib/markdown/generator.ts` | Pure template renderer (`generateMarkdown`) — not an AI call. `BidSnapshot` type defined here is the contract `approveBid` must build. |
| `drizzle/` | Generated SQL migrations + `meta/` snapshots from `drizzle-kit generate`. Full 21-table schema is migrated (`0000_giant_exodus.sql`). |
| `seed/sample-rfp.md` | Sample RFP used by `pnpm seed` to create a demo bid with a pre-summarized document, so a fresh install has something to click through immediately. |
| `docs/tasks/ai-bidding-estimation-platform/` | **Planning source of truth**: `requirements.md` (VN PRD, AIBID-001), `architecture.md`, `data-model.md`, `implementation-plan.md` (Sprint 0–9 + P2/P3 backlog), `prompt-design.md`, `verification.md` (what was actually tested and how). |
| `docs/tasks/[TASK-ID]/` | Ephemeral per-task docs produced by the SDLC skills: `analysis.md`, `test-plan.md`, `verification.md`, `audit.md`. |
| `docs/screens/` | One file per route documenting layout, business rules, actions, and states (`role-selector.md`, `admin-parameters.md`, `pm-bids-list.md`, `pm-bid-new.md`, `pm-bid-workspace.md`). |
| `docs/api/` | One file per `actions/*.ts` module documenting each Server Action's params/behavior/errors (adapted from the REST-oriented `templates/baseline-api.md` — this app has no `/api/*` routes, only Server Actions). |
| `.opencode/skills/<role>-<command>/SKILL.md` | SDLC agent skill definitions (32 folders), one skill per file. Mapped 1:1 to `opencode.json` `command` entries as `role:command` (e.g. skill folder `dev-analyze` ↔ command `dev:analyze`). |
| `templates/` | Shared artifact skeletons referenced by skills — don't duplicate their formats inline in a skill. |
| `interview/ai-bidding-estimation-platform.md` | Original requirements-gathering transcript that seeded `requirements.md`. Historical provenance only. |

## Development Commands

```bash
pnpm install                 # install deps (pnpm@9.15.0 pinned via packageManager)
pnpm dev                     # next dev
pnpm build                   # next build
pnpm start                   # next start (production)
pnpm lint                    # next lint

pnpm db:generate             # drizzle-kit generate — create migration from lib/db/schema.ts
pnpm db:push                 # drizzle-kit push  — sync schema directly (dev convenience)
pnpm db:migrate              # tsx lib/db/migrate.ts — apply drizzle/ migrations
pnpm db:studio               # drizzle-kit studio — inspect the SQLite DB
pnpm seed                    # tsx lib/db/seed.ts — seed baseline params + 1 demo bid (no-op if bids already exist)
```

Docker (SQLite persisted to host `./data`, container listens on 3000):

```bash
docker compose up --build    # runs `pnpm db:migrate && pnpm seed && pnpm start` on container start
```

Env: copy `.env.example` → `.env.local`. Vars: `AI_PROVIDER` (`mock` default, offline/free; `openai` needs `AI_API_KEY`), `AI_MODEL` (`gpt-4o` default), `DATABASE_URL` (`./data/app.db` default; `/app/data/app.db` inside Docker).

## Code Conventions & Common Patterns

- **Path alias**: use `@/*` for root-relative imports (`@/lib/db`, `@/components/ui/button`, `@/lib/utils`) — configured in `tsconfig.json` (`baseUrl: "."`).
- **Server Actions**: files under `actions/*.ts` start with `'use server'`. Call them directly from Client Components with typed arguments (not only `<form action>`). Every mutation ends with `revalidatePath(...)`. Wrap calls in try/catch client-side to surface thrown `Error` messages — there's no toast/dialog system, errors render as inline red text.
- **UI components**: `class-variance-authority` (`cva`) for variant/size props, `@radix-ui/react-slot` for `asChild` polymorphism, `React.forwardRef`, class merging via `cn()` from `@/lib/utils`. Follow `components/ui/button.tsx` as the template. No Dialog/Modal library is installed — use `window.confirm(...)` for destructive-action confirmation.
- **Styling**: Tailwind v3, `darkMode: "class"`, full shadcn CSS-variable token set (`--background`…`--radius`, light + `.dark`) in `app/globals.css`, referenced from `tailwind.config.ts`. Tailwind only scans `app/**`, `components/**`, `lib/**`.
- **Data layer**: Drizzle `sqliteTable` (SQLite via `better-sqlite3`, WAL + foreign keys ON). TS identifiers camelCase, SQL columns snake_case. `id` (nanoid), `createdAt`/`updatedAt` (ISO string) are `$defaultFn`-generated in `schema.ts` — never set them manually on insert. Schema changes: edit `lib/db/schema.ts` → `pnpm db:generate` → `pnpm db:migrate`. `db` is a singleton reused across Next.js dev HMR reloads (`lib/db/index.ts`) — don't call `new Database(...)` elsewhere.
- **Rendering**: Server Components by default; pages that read the DB **must** export `dynamic = 'force-dynamic'` (see `app/admin/parameters/page.tsx`, `app/pm/bids/page.tsx`, `app/pm/bids/[id]/page.tsx`) — omitting this breaks the Docker build (Next tries to prerender against a DB that doesn't exist yet at build time).
- **AI integration**: route all AI calls through `createAIProvider()` + `aiComplete()` (has built-in retry) from `@/lib/ai/adapter`, never call the OpenAI SDK directly outside `lib/ai/openai-provider.ts`. Parse AI JSON responses with `parseAIJson()`, never bare `JSON.parse` (AI output may be wrapped in a markdown code fence).
- **Estimation math**: never hand-compute WBS/effort — always go through `calculateLineItemEffort()`/`buildSummary()`/`sumTotalMd()` from `@/lib/estimation/calculator`, fed with the **current** `getOrCreateGlobalParameters()` result.
- **File naming**: lowercase, Next.js reserved names in `app/` (`page.tsx`, `layout.tsx`), otherwise `kebab-case` files (`documents-tab.tsx`, `bid-status-badge.tsx`). Components PascalCase exported symbols, functions/vars camelCase.

## Important Files

- `package.json` — scripts/deps, `packageManager: pnpm@9.15.0` (pnpm required, not npm/yarn).
- `tsconfig.json` — strict mode, `@/*` alias, `moduleResolution: bundler`, `noEmit`, `lib` includes `es2024` (for `Promise.withResolvers`).
- `next.config.mjs` — `experimental.serverComponentsExternalPackages: ['pdf-parse']`, required because bundling `pdf-parse` (ESM-native, pulls in `pdfjs-dist`) into the Server Actions ("action-browser") webpack layer crashes at runtime.
- `drizzle.config.ts` — schema path `./lib/db/schema.ts`, migrations out `./drizzle`, `dialect: "sqlite"`.
- `.eslintrc.json` — `next/core-web-vitals`. `eslint` is pinned to `8.57.0` (not the installed-by-default v10) because `eslint-config-next@14.2.35`'s peer range only accepts ESLint 7/8/9.
- `Dockerfile` — 4-stage build (`node:20-bookworm-slim`, `corepack enable`, native toolchain for `better-sqlite3`). Runner stage copies `.next`, `public`, `package.json`, `tsconfig.json`, **and** `lib/`, `drizzle/`, `seed/` (source, not just build output) because `pnpm db:migrate`/`pnpm seed` run via `tsx` at container start and need those source files present.
- `docker-compose.yml` — single `app` service, `./data:/app/data` volume, passes through `AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL`.
- `docs/tasks/ai-bidding-estimation-platform/{architecture,data-model,implementation-plan,prompt-design,verification}.md` — the build plan and what's actually been verified.

## Runtime/Tooling Preferences

- **Package manager**: pnpm only (`pnpm@9.15.0` pinned). Do not generate a `package-lock.json`/`yarn.lock`. `pnpm` is not on PATH by default in every environment — `npx --yes pnpm@9.15.0 <cmd>` works everywhere `npx` does.
- **Runtime**: Node 20 in Docker (Dockerfile base image), Node ≥24 tested locally. `better-sqlite3` needs a native build toolchain (`python3`/`make`/`g++`, plus MSVC Build Tools on Windows) — if the installed prebuilt binary doesn't match the running Node's ABI, `pnpm rebuild better-sqlite3` fixes it.
- **TypeScript**: strict mode on; Next's own compiler builds (`noEmit: true`) — don't rely on `tsc` for emit, but `pnpm exec tsc --noEmit -p tsconfig.json` is the fast way to type-check the whole repo without a full Next build.
- **Agent tooling**: `opencode.json` registers `.opencode/skills` and ~31 `role:command` slash-commands; `config.json` maps named agent roles (orchestrator/oracle/council/librarian/explorer/designer/fixer/observer) to models for that tooling. Both are dev-only, unrelated to the app runtime.

## Testing & QA

- **No automated test runner is configured**: no `test` script in `package.json`, no Jest/Vitest/Playwright/Mocha/Cypress dependency, no `*.test.*`/`*.spec.*`/`__tests__/` files. If you add tests, you are establishing the convention — match existing code style (single quotes, 2-space indent) and prefer testing `lib/estimation/calculator.ts` and `lib/markdown/generator.ts` first since they're pure functions.
- **Manual verification is the current source of truth**: `docs/tasks/ai-bidding-estimation-platform/verification.md` records exactly which Acceptance Criteria were browser-tested end-to-end (upload → AI draft → edit → recalc → approve → markdown, plus `docker compose up --build`) versus code-review-only — check it before assuming a flow is fully proven.
- QA process docs (`qa-testplan`, `qa-regression`, `qa-bug` skills) exist in `.opencode/skills/` but haven't been run against this codebase yet.
- Before any non-trivial change: `pnpm exec tsc --noEmit -p tsconfig.json && pnpm build && pnpm lint`, then smoke-test the affected flow via `pnpm dev` in a browser (or `docker compose up --build` if the change touches Dockerfile/`next.config.mjs`/anything read at container start).
