# Architecture: AI Bidding & Estimation Platform

> PRD baseline: `docs/tasks/ai-bidding-estimation-platform/requirements.md`

## 1. Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js 14+ (App Router) | Full-stack; server actions + API routes + React |
| Language | TypeScript | Type safety |
| Database | SQLite (better-sqlite3) | Zero setup, fast, single file |
| ORM | Drizzle ORM | Lightweight, SQL-first, type-safe |
| File storage | Local filesystem (`data/uploads/`) | Simple for prototype |
| Document parsing | pdf-parse, mammoth, xlsx | Extract text from PDF/DOCX/Excel |
| AI | OpenAI / Claude via adapter | Provider-swappable via env var |
| UI | Tailwind CSS + shadcn/ui | Fast component library |
| Container | Docker + docker-compose | Reproducible env |
| Package manager | pnpm | Fast, strict |

## 2. Project Structure

```text
.
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── next.config.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── drizzle.config.ts
├── data/                          # gitignored runtime data
│   ├── sqlite.db
│   └── uploads/
├── seed/                          # sample data
│   ├── sample-rfp.md
│   ├── sample-parameters.json
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # role selector landing
│   │   ├── admin/
│   │   │   └── parameters/
│   │   │       └── page.tsx
│   │   └── pm/
│   │       ├── bids/
│   │       │   ├── page.tsx
│   │       │   ├── new/
│   │       │   │   └── page.tsx
│   │       │   └── [id]/
│   │       │       └── page.tsx
│   │       └── layout.tsx
│   ├── components/
│   │   ├── ui/                   # shadcn/ui
│   │   ├── role-selector.tsx
│   │   ├── admin/
│   │   │   ├── complexity-table.tsx
│   │   │   ├── effort-distribution-table.tsx
│   │   │   └── onsite-offshore-table.tsx
│   │   └── pm/
│   │       ├── bid-metadata-form.tsx
│   │       ├── document-upload.tsx
│   │       ├── scope-editor.tsx
│   │       ├── estimation-detail-grid.tsx
│   │       ├── estimation-summary-table.tsx
│   │       └── markdown-preview.tsx
│   ├── lib/
│   │   ├── db/
│   │   │   ├── index.ts
│   │   │   ├── schema.ts
│   │   │   └── seed.ts
│   │   ├── ai/
│   │   │   ├── adapter.ts        # AI provider interface
│   │   │   ├── openai.ts
│   │   │   ├── prompts/
│   │   │   │   ├── scope.ts
│   │   │   │   ├── estimation-detail.ts
│   │   │   │   └── markdown-package.ts
│   │   │   └── index.ts
│   │   ├── documents/
│   │   │   ├── parser.ts         # PDF/DOCX/Excel extraction
│   │   │   └── storage.ts        # file save/load
│   │   ├── estimation/
│   │   │   ├── calculator.ts     # WBS → effort distribution
│   │   │   └── summary.ts        # aggregation to Estimation & Quotation
│   │   ├── markdown/
│   │   │   └── generator.ts      # Markdown template renderer
│   │   └── constants.ts
│   └── actions/                   # server actions
│       ├── bid.ts
│       ├── document.ts
│       ├── parameter.ts
│       ├── estimation.ts
│       └── approval.ts
└── docs/
    └── tasks/
        └── ai-bidding-estimation-platform/
            ├── requirements.md
            ├── architecture.md
            ├── data-model.md
            ├── implementation-plan.md
            └── prompt-design.md
```

## 3. Module Boundaries

```text
┌─────────────────────────────────────────────────────────┐
│                      UI Layer (React)                    │
│  RoleSelector  │  AdminParams  │  PMBidWorkspace       │
│                │  Complexity   │  Upload │ Scope │ Grid │
│                │  Distribution │  Summary│Output│Version│
├─────────────────────────────────────────────────────────┤
│                  Server Actions / API                    │
│  bid.ts  │  document.ts  │  parameter.ts  │  estimation.ts  │  approval.ts │
├─────────────────────────────────────────────────────────┤
│                    Core Services                        │
│  DocumentParser  │  AIClient  │  EstimateCalculator  │  MarkdownGen │
│  (pdf,docx,xlsx) │  (adapter) │  (WBS → effort)      │  (template)  │
├─────────────────────────────────────────────────────────┤
│                    Data Layer                           │
│            Drizzle ORM  │  SQLite  │  File Storage      │
└─────────────────────────────────────────────────────────┘
```

## 4. AI Processing Pipeline

```text
┌──────────┐    ┌──────────────┐    ┌───────────────┐
│ Upload   │───▶│ Extract text │───▶│ Summarize     │
│ PDF/DOCX │    │ per file     │    │ each file     │
│ Excel    │    │ (parser.ts)  │    │ (AI call 1..N)│
└──────────┘    └──────────────┘    └──────┬────────┘
                                           │
                                           ▼
                                    ┌──────────────┐
                                    │ Merge         │
                                    │ summaries     │
                                    │ (AI call N+1) │
                                    └──────┬───────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    ▼                      ▼                      ▼
             ┌────────────┐       ┌──────────────┐       ┌──────────────┐
             │ AI: Scope  │       │ AI: Est.     │       │ AI: Schedule │
             │ & Assump.  │       │ Detail       │       │ & Org Chart  │
             │ (call N+2) │       │ (call N+3)   │       │ (call N+4)   │
             └─────┬──────┘       └──────┬───────┘       └──────┬───────┘
                   │                     │                      │
                   ▼                     ▼                      ▼
            ┌────────────┐       ┌──────────────┐       ┌──────────────┐
            │ Save to    │       │ Auto-calc:   │       │ Save to DB   │
            │ DB         │       │ WBS×AR×Dist  │       │              │
            │            │       │ Save to DB   │       │              │
            └────────────┘       └──────┬───────┘       └──────────────┘
                                        │
                                        ▼
                                 ┌──────────────┐
                                 │ PM Edit Grid │
                                 │ Recalculate  │
                                 └──────┬───────┘
                                        │
                                        ▼
                                 ┌──────────────┐
                                 │ Approve      │
                                 │ Snapshot DB  │
                                 └──────┬───────┘
                                        │
                                        ▼
                                 ┌──────────────┐
                                 │ Markdown Gen │
                                 │ Full Package │
                                 └──────────────┘
```

## 5. Data Flow

### 5.1 Upload → AI Draft

```text
User uploads files
  → Server saves files to data/uploads/
  → Insert UploadedDocument rows (status: uploaded)
  → For each file:
      → Parse text (pdf-parse / mammoth / xlsx)
      → Save extractedText to DB (status: extracted)
      → Call AI summarize → save summary (status: completed)
  → Call AI merge summaries → save merged understanding
  → Call AI draft Scope → save ScopeAssumption
  → Call AI draft EstimationDetail → save line items
  → Run estimate calculator (WBS × AR × effort distribution)
  → Update line items with calculated values
  → Return to UI → navigate to Bid Workspace
```

### 5.2 PM Edit → Recalculate

```text
PM edits any field in grid
  → Server action: update line item
  → If complexityLevel changed → recalculate wbsPoint, adjustedWbsPoint
  → If specificAdjustedRate changed → recalculate adjustedWbsPoint
  → Recalculate effortByProcess (adjustedWbsPoint × effort distribution %)
  → Recalculate totalEffortMd
  → Return updated line item + updated summary
```

### 5.3 Approve → Output

```text
PM clicks Approve
  → Server action: freeze estimate
  → Create BidVersion with full JSON snapshot of all related records
  → Generate Markdown from snapshot
  → Save Markdown to BidVersion
  → Return Markdown for preview/download
```

## 6. Component Tree

```text
AppLayout
├── RoleSelector (root page)
├── AdminLayout
│   └── AdminParametersPage
│       ├── ComplexityTable (add/edit/delete rows)
│       ├── EffortDistributionTable
│       └── OnsiteOffshoreTable
└── PMLayout
    ├── BidListPage
    │   └── BidTable (list + create button)
    ├── NewBidPage
    │   ├── BidMetadataForm
    │   ├── DocumentUpload (multi-file drag/drop)
    │   └── ProcessingStatus (progress per file)
    └── BidWorkspacePage ([id])
        ├── TabNav (Documents | Scope | Detail | Summary | Schedule | Org | Output)
        ├── DocumentsTab
        │   └── DocumentList (file name, status, retry button)
        ├── ScopeTab
        │   └── ScopeEditor (text areas + scope-of-work table)
        ├── DetailTab
        │   └── EstimationDetailGrid (editable grid)
        ├── SummaryTab
        │   └── EstimationSummaryTable (read-only)
        ├── ScheduleTab (P2)
        │   └── ScheduleEditor
        ├── OrgTab (P2)
        │   └── OrgChartEditor
        └── OutputTab
            ├── LanguageSelector
            ├── ApproveButton
            ├── VersionList
            └── MarkdownPreview
```

## 7. Route Map

| Route | Page | Description |
|---|---|---|
| `/` | RoleSelector | Choose Admin or PM |
| `/admin/parameters` | AdminParametersPage | Manage complexity, distribution, onsite-offshore |
| `/pm/bids` | BidListPage | List all bids |
| `/pm/bids/new` | NewBidPage | Create bid + upload + processing |
| `/pm/bids/[id]` | BidWorkspacePage | Full bid workspace with tabs |

## 8. Key Server Actions

| Action | Module | Description |
|---|---|---|
| `createBid` | actions/bid.ts | Create new bid with metadata |
| `getBid` | actions/bid.ts | Load full bid with all relations |
| `uploadDocument` | actions/document.ts | Save file + extract text |
| `processDocuments` | actions/document.ts | Trigger AI pipeline |
| `updateScope` | actions/estimation.ts | Save scope edits |
| `updateEstimationItem` | actions/estimation.ts | Edit one line item + recalc |
| `addEstimationItem` | actions/estimation.ts | Add new line item |
| `deleteEstimationItem` | actions/estimation.ts | Delete line item + recalc |
| `approveBid` | actions/approval.ts | Snapshot + markdown generation |
| `saveParameter` | actions/parameter.ts | CRUD baseline parameters |
| `getParameters` | actions/parameter.ts | Load parameters |

## 9. AI Adapter Interface

```ts
interface AIProvider {
  /** Send a prompt and get structured JSON or text */
  complete(params: {
    systemPrompt: string;
    userPrompt: string;
    responseFormat?: "text" | "json";
    temperature?: number;
  }): Promise<string>;
}

function createAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER ?? "openai";
  switch (provider) {
    case "openai": return new OpenAIAdapter();
    case "claude": return new ClaudeAdapter();
    default: throw new Error(`Unknown AI provider: ${provider}`);
  }
}
```

## 10. Deployment

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
```

```yaml
# docker-compose.yml
services:
  app:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data
    environment:
      - AI_PROVIDER=${AI_PROVIDER:-openai}
      - AI_API_KEY=${AI_API_KEY}
      - AI_MODEL=${AI_MODEL:-gpt-4o}
```
