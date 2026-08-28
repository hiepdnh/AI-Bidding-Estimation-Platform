# Implementation Plan: AI Bidding & Estimation Platform

> Strategy: End-to-end mỏng trước, polish từng phần sau.
> Mỗi sprint ≈ một milestone có thể verify được.

---

## Sprint 0: Project Scaffold

**Goal:** Empty project chạy được với Docker + SQLite + Tailwind.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 0.1 | Init Next.js project | `pnpm create next-app` + TypeScript + App Router + Tailwind | Running `pnpm dev` | 0.5h |
| 0.2 | Install dependencies | drizzle-orm, better-sqlite3, pdf-parse, mammoth, xlsx, openai, shadcn/ui | pnpm-lock.yaml | 0.5h |
| 0.3 | Setup Drizzle | drizzle.config.ts, db connection, schema.ts | Working DB with 1 test table | 0.5h |
| 0.4 | Setup shadcn/ui | Init + first component (Button) | Importable UI components | 0.5h |
| 0.5 | Dockerize | Dockerfile + docker-compose.yml | `docker compose up` works | 0.5h |
| 0.6 | Setup env | .env.example, env validation | AI_PROVIDER config | 0.5h |

**Verification:** `docker compose up`, app loads at `http://localhost:3000`.

---

## Sprint 1: Role Selector + DB Schema

**Goal:** Role selector hoạt động + full DB schema created.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 1.1 | Full DB schema | All tables from data-model.md | Drizzle schema + generated migrations | 1h |
| 1.2 | Role selector page | `/` page with Admin/PM buttons | Clickable role selector | 0.5h |
| 1.3 | Role state | Cookie/localStorage role + redirect | Role persists in UI | 0.5h |
| 1.4 | Layout shells | Admin layout + PM layout + basic nav | Empty pages with layout | 0.5h |

**Verification:** DB tables exist. Choose role → navigate to correct layout.

---

## Sprint 2: Admin Parameter Management

**Goal:** Admin có thể CRUD baseline estimation parameters.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 2.1 | Parameter DB seed | Auto-create global baseline record + default complexity/distribution rows | Default parameters | 0.5h |
| 2.2 | ComplexityLevel CRUD | Table UI + add/edit/delete + server actions | Working complexity table | 1h |
| 2.3 | EffortDistribution CRUD | Table UI + validate sum = 100% | Working distribution table | 1h |
| 2.4 | OnsiteOffshore CRUD | Table UI + validate sum = 100% | Working onsite-offshore table | 0.5h |
| 2.5 | Parameter page | `/admin/parameters` with tabs | Complete admin page | 0.5h |

**Verification:** Add/edit/delete complexity levels, effort distribution, onsite-offshore. Sum validation works. Data persists after refresh.

---

## Sprint 3: Bid CRUD + Document Upload

**Goal:** PM tạo bid, upload file, extract text.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 3.1 | Bid creation form | Title + metadata fields + server action | New bid in DB | 1h |
| 3.2 | Bid list page | Table of all bids + status + create button | `/pm/bids` works | 0.5h |
| 3.3 | Document upload UI | Drag/drop multi-file + progress + file type validation | Upload working | 1h |
| 3.4 | Document storage | Save to data/uploads/{bidId}/ + DB record | Files on disk + DB | 0.5h |
| 3.5 | PDF text extraction | pdf-parse integration | Extracted text in DB | 0.5h |
| 3.6 | DOCX text extraction | mammoth integration | Extracted text in DB | 0.5h |
| 3.7 | Excel parsing | xlsx library → text/table summary | Extracted text in DB | 0.5h |
| 3.8 | New bid page | `/pm/bids/new` combining upload + metadata | Complete create flow | 1h |

**Verification:** Create bid → upload 3 file types → all extracted → DB has text.

---

## Sprint 4: AI Integration - Scope & Estimation

**Goal:** AI pipeline chạy, tạo Scope và Estimation_Detail draft.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 4.1 | AI adapter | Provider interface + OpenAI impl + env config | `createAIProvider()` works | 1h |
| 4.2 | File summary prompt | AI summarize per file | Summary text per file | 1h |
| 4.3 | Merge summary prompt | AI merge all file summaries | Merged understanding | 0.5h |
| 4.4 | Scope prompt | AI generate overview, functionScope, outOfScope, assumptions | ScopeAssumption in DB | 1h |
| 4.5 | EstimationDetail prompt | AI generate function/sub-function list with complexity | EstimationDetail + line items | 1.5h |
| 4.6 | Process documents action | Orchestrate: extract → summarize → merge → scope → detail | Full AI pipeline | 1h |
| 4.7 | Processing UI | Progress/done states per step | Visible pipeline progress | 1h |

**Verification:** Upload sample RFP → AI processes → Scope + Estimation_Detail populated.

---

## Sprint 5: Estimate Calculator

**Goal:** Auto-calculation hoạt động chính xác.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 5.1 | Calculator lib | `calculateLineItemEffort()` + `buildSummary()` | Pure functions, tested | 1h |
| 5.2 | Apply calculator to AI draft | After AI generates line items, run calculator | Populated WBS/effort columns | 0.5h |
| 5.3 | Recalculate on edit | Server action recalculates on field change | Real-time updates | 0.5h |
| 5.4 | Summary generation | Auto-generate EstimationSummary + items | Summary table populated | 0.5h |
| 5.5 | Parameter snapshot | Snapshot current parameters into EstimationDetail on AI draft | Traceable to params used | 0.5h |

**Verification:** Change complexity → WBS Point auto-updates → effort columns recalculate → summary updates.

---

## Sprint 6: Estimate Editor

**Goal:** PM có thể xem và chỉnh grid estimation detail.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 6.1 | Detail grid UI | Editable table component | Grid renders line items | 2h |
| 6.2 | Inline edit | Click to edit cell, auto-save | Edit works | 1.5h |
| 6.3 | Complexity dropdown | Select complexity → auto-recalculate | Complexity editing | 0.5h |
| 6.4 | Add/delete rows | Insert new line item + delete with confirm | Full CRUD | 1h |
| 6.5 | Totals bar | Footer row with total MD/effort | Visible totals | 0.5h |
| 6.6 | Confidence display | Color/symbol for low-confidence items | Review flags visible | 0.5h |

**Verification:** Edit any cell → save → recalculate → totals update. Add row → delete row → all works.

---

## Sprint 7: Scope Editor + Summary View

**Goal:** PM có thể edit scope và xem summary.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 7.1 | Scope editor UI | Text areas for overview, functionScope, outOfScope, assumptions | Edit scope | 1h |
| 7.2 | Scope of work table | Index + item + description table | Scope work items | 0.5h |
| 7.3 | Summary view | Read-only EstimationSummary table | Summary tab | 0.5h |
| 7.4 | Bid workspace tabs | Tab navigation between views | Complete workspace layout | 1h |

**Verification:** Switch tabs → edit scope → save → view summary.

---

## Sprint 8: Approval + Versioning + Markdown

**Goal:** Approve flow hoạt động, version snapshot, Markdown output.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 8.1 | Approve action | Snapshot all bid data + create BidVersion | Approved version in DB | 1h |
| 8.2 | Version list UI | Table of versions with date/number | Version history | 0.5h |
| 8.3 | Version view | Read-only view of previous version | View old versions | 0.5h |
| 8.4 | Markdown generator | Template engine → full bid package markdown | Markdown string | 2h |
| 8.5 | Language selector | PM chooses output language | Language in version | 0.5h |
| 8.6 | Markdown preview | Rendered markdown or raw text | Preview/download | 1h |
| 8.7 | Output tab | Combine approve + language + preview | Complete output flow | 0.5h |

**Verification:** Approve → version created → markdown generated → preview/download works.

---

## Sprint 9: Sample Data + Polish

**Goal:** Có sample RFP + parameters → demo chạy được end-to-end.

### Tasks

| # | Task | Description | Deliverable | Est. |
|---|---|---|---|---|
| 9.1 | Sample RFP | Create realistic sample RFP in English/Vietnamese | sample-rfp.md | 0.5h |
| 9.2 | Sample parameters | Seed script with default VTI parameters | seed.ts | 0.5h |
| 9.3 | Seed command | `pnpm seed` initializes DB | Working seed | 0.5h |
| 9.4 | Demo script | Step-by-step demo instructions | README demo section | 0.5h |
| 9.5 | Bug fixes | Fix issues found during demo dry-run | Stable demo | 2h |
| 9.6 | Docker verify | Full test in Docker | Working container | 0.5h |

**Verification:** Fresh `docker compose up` → seed → Admin config → PM create bid → upload → AI estimate → edit → approve → markdown.

---

## Sprint 10+: Phase 2 (After MVP Demo)

| # | Task | Priority |
|---|---|---|
| 10.1 | Quotation integration | P2 |
| 10.2 | Master Schedule editor | P2 |
| 10.3 | Organization Chart editor | P2 |
| 10.4 | Admin import Excel parameters | P2 |
| 10.5 | Excel export (match template) | P2 |
| 10.6 | Better grid UX (drag reorder, copy/paste rows) | P2 |
| 10.7 | AI re-draft individual scope/function | P2 |
| 10.8 | Auth (NextAuth) | P3 |
| 10.9 | Multi-bid comparison | P3 |
| 10.10 | Provider comparison UI | P3 |

---

## Sprint Summary

| Sprint | Goal | Total Est. | Depends On |
|---|---|---|---|
| 0 | Project scaffold | 3h | - |
| 1 | Role selector + DB schema | 2.5h | 0 |
| 2 | Admin parameter management | 3.5h | 1 |
| 3 | Bid CRUD + document upload | 5.5h | 1, 2 |
| 4 | AI integration | 7h | 3 |
| 5 | Estimate calculator | 3h | 4 |
| 6 | Estimate editor | 6h | 5 |
| 7 | Scope editor + summary view | 3h | 4, 5 |
| 8 | Approval + versioning + markdown | 6h | 6, 7 |
| 9 | Sample data + polish | 4.5h | 8 |
| **Total** | | **~44h** | |

---

## Task Execution Order (Dependency Graph)

```text
0.1 → 0.2 → 0.3 → 0.4 → 0.5 → 0.6
                            ↓
1.1 → 1.2 → 1.3 → 1.4
  ↓
2.1 → 2.2 → 2.3 → 2.4 → 2.5
  ↓                     ↓
3.1 → 3.2        4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 4.6 → 4.7
  ↓    ↓                        ↓                    ↓
3.3 → 3.4 → 3.5 → 3.6 → 3.7 → 3.8             5.1 → 5.2 → 5.3 → 5.4 → 5.5
                                                       ↓
                                                 6.1 → 6.2 → 6.3 → 6.4 → 6.5 → 6.6
                                                       ↓
                                                 7.1 → 7.2 → 7.3 → 7.4
                                                       ↓
                                                 8.1 → 8.2 → 8.3
                                                 8.4 → 8.5 → 8.6 → 8.7
                                                       ↓
                                                 9.1 → 9.2 → 9.3 → 9.4 → 9.5 → 9.6
```

---

## Verification Checklist Per Sprint

### Sprint 0
- [ ] `docker compose up` boots successfully
- [ ] App accessible at localhost:3000

### Sprint 1
- [ ] All 14+ tables exist in SQLite
- [ ] Role selector shows 2 options
- [ ] Clicking role navigates to correct layout

### Sprint 2
- [ ] Complexity levels editable (default: Very Simple=1, Simple=2, Normal=3, Complex=5, Very Complex=8)
- [ ] Effort distribution editable (default: Req=10%, Design=20%, Coding=30%, Test=20%, Deploy=5%, UAT=5%, Mgmt=10%)
- [ ] Onsite-offshore editable (default: BrSE=15%, Offshore=85%)
- [ ] Sum validation prevents totals not equal to 1.0

### Sprint 3
- [ ] Create bid with title + metadata
- [ ] Upload PDF → text extracted
- [ ] Upload DOCX → text extracted
- [ ] Upload XLSX → text parsed
- [ ] File errors show message, others continue

### Sprint 4
- [ ] AI summarizes each file
- [ ] AI merges summaries
- [ ] AI creates overview text
- [ ] AI creates function/sub-function list with complexity
- [ ] Progress indicator visible during processing

### Sprint 5
- [ ] WBS Point correct for each complexity level
- [ ] Adjusted WBS = WBS * AR * SpecificAR
- [ ] Effort columns correct per distribution %
- [ ] Total MD correct
- [ ] Summary table matches detail aggregation

### Sprint 6
- [ ] Grid shows all line items
- [ ] Edit complexity → all derived columns recalculate
- [ ] Add new row → totals update
- [ ] Delete row → totals update
- [ ] Confidence flags visible

### Sprint 7
- [ ] Scope text editable and saved
- [ ] Scope of work table editable
- [ ] Summary tab shows correct aggregated values
- [ ] Tab navigation works

### Sprint 8
- [ ] Approve creates version
- [ ] Version list shows all versions
- [ ] Markdown generated with all sections
- [ ] Language selector works
- [ ] Markdown downloadable as .md

### Sprint 9
- [ ] Fresh Docker → seed → full demo works
- [ ] README has clear run instructions
- [ ] No crash on edge cases
