# Data Model: AI Bidding & Estimation Platform

> Drizzle ORM schema for SQLite. All tables, columns, types, and relationships.

## 1. Entity Relationship Diagram

```text
┌──────────────────┐       ┌─────────────────────┐
│      Bid         │──1:N──│   UploadedDocument   │
│  (core entity)   │       └─────────────────────┘
└────────┬─────────┘
         │ 1:1
         ├──────────────────┐
         ▼                  ▼                  ▼
┌────────────────┐  ┌──────────────┐  ┌──────────────────┐
│ ScopeAssumption│  │EstimationDetail│  │EstimationParameter│
│                │  │               │  │(bid-scoped params)│
└────────────────┘  └──────┬───────┘  └──────────────────┘
                            │ 1:1
                            ▼
                   ┌────────────────┐
                   │EstimationSummary│
                   └────────────────┘

┌──────────────────┐       ┌─────────────────────┐
│      Bid         │──1:N──│    BidVersion        │
└──────────────────┘       └─────────────────────┘

┌──────────────────┐       ┌─────────────────────┐
│ EstimationLineItem│──M:1──│  EstimationDetail    │
└──────────────────┘       └─────────────────────┘

Global baseline (bidId = NULL):
┌──────────────────────┐
│  GlobalParameter     │── complexity_levels, effort_distribution, etc.
└──────────────────────┘
```

## 2. Drizzle Schema

### 2.1 Bid

```ts
// src/lib/db/schema.ts

import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const bids = sqliteTable("bids", {
  id: text("id").primaryKey(),                   // nanoid
  title: text("title").notNull(),
  status: text("status", { enum: ["draft", "approved"] })
    .notNull()
    .default("draft"),
  documentCode: text("document_code").default(""),
  version: text("version").default("1.0"),
  effectiveDate: text("effective_date").default(""),
  pic: text("pic").default(""),
  reviewer: text("reviewer").default(""),
  updateDate: text("update_date").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.2 UploadedDocument

```ts
export const uploadedDocuments = sqliteTable("uploaded_documents", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull()
    .references(() => bids.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileType: text("file_type", {
    enum: ["pdf", "docx", "xlsx", "xls"]
  }).notNull(),
  filePath: text("file_path").notNull(),
  status: text("status", {
    enum: ["uploaded", "extracting", "summarizing", "completed", "failed"]
  }).notNull().default("uploaded"),
  extractedText: text("extracted_text"),
  summary: text("summary"),
  errorMessage: text("error_message"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.3 ScopeAssumption

```ts
export const scopeAssumptions = sqliteTable("scope_assumptions", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull().unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  overview: text("overview").default(""),
  functionScope: text("function_scope").default(""),
  outOfScope: text("out_of_scope").default(""),
  preconditionsAndAssumptions: text("preconditions_and_assumptions").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const scopeOfWorkItems = sqliteTable("scope_of_work_items", {
  id: text("id").primaryKey(),
  scopeAssumptionId: text("scope_assumption_id").notNull()
    .references(() => scopeAssumptions.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  item: text("item").notNull(),
  description: text("description").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.4 EstimationParameter (global baseline + per-bid)

```ts
export const estimationParameters = sqliteTable("estimation_parameters", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").unique(),  // NULL = global baseline
  adjustmentRate: real("adjustment_rate").notNull().default(1.0),
  codingProductivity: real("coding_productivity").notNull().default(2.0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.5 ComplexityLevel

```ts
export const complexityLevels = sqliteTable("complexity_levels", {
  id: text("id").primaryKey(),
  parameterId: text("parameter_id").notNull()
    .references(() => estimationParameters.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  name: text("name").notNull(),         // "Very Simple", "Simple", etc.
  wbsPoint: real("wbs_point").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.6 EffortDistributionItem

```ts
export const effortDistributionItems = sqliteTable("effort_distribution_items", {
  id: text("id").primaryKey(),
  parameterId: text("parameter_id").notNull()
    .references(() => estimationParameters.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  process: text("process").notNull(),    // "Requirement", "Design", ...
  percentage: real("percentage").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.7 OnsiteOffshoreItem

```ts
export const onsiteOffshoreItems = sqliteTable("onsite_offshore_items", {
  id: text("id").primaryKey(),
  parameterId: text("parameter_id").notNull()
    .references(() => estimationParameters.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  site: text("site").notNull(),          // "BrSE/SE", "Offshore"
  value: real("value").notNull(),
  remarks: text("remarks").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.8 EstimationDetail (1:1 with Bid)

```ts
export const estimationDetails = sqliteTable("estimation_details", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull().unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  parametersSnapshotJson: text("parameters_snapshot_json"),
  totalMd: real("total_md").default(0),
  offshoreMd: real("offshore_md").default(0),
  brseSeMd: real("brse_se_md").default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.9 EstimationLineItem

```ts
export const estimationLineItems = sqliteTable("estimation_line_items", {
  id: text("id").primaryKey(),
  estimationDetailId: text("estimation_detail_id").notNull()
    .references(() => estimationDetails.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  functionName: text("function_name").notNull(),
  subFunction: text("sub_function").default(""),
  rc: text("rc").default(""),
  note1: text("note1").default(""),
  complexityLevel: text("complexity_level").notNull(),  // "Very Simple" | ...
  wbsPoint: real("wbs_point").notNull(),
  adjustedWbsPoint: real("adjusted_wbs_point").notNull(),
  specificAdjustedRate: real("specific_adjusted_rate").notNull().default(1.0),
  note2: text("note2").default(""),
  totalEffortMd: real("total_effort_md").notNull(),
  effortRequirement: real("effort_requirement").notNull(),
  effortDesign: real("effort_design").notNull(),
  effortCoding: real("effort_coding").notNull(),
  effortTesting: real("effort_testing").notNull(),
  effortDeployment: real("effort_deployment").notNull(),
  effortUatSupport: real("effort_uat_support").notNull(),
  effortManagement: real("effort_management").notNull(),
  confidenceScore: integer("confidence_score").default(50),
  reviewFlag: integer("review_flag", { mode: "boolean" }).default(false),
  reviewReason: text("review_reason").default(""),
  riskLevel: text("risk_level", { enum: ["low", "medium", "high"] })
    .default("medium"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.10 EstimationSummary (1:1 with Bid, auto-generated)

```ts
export const estimationSummaries = sqliteTable("estimation_summaries", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull().unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  subtotalOffshore: real("subtotal_offshore").default(0),
  subtotalBrseSE: real("subtotal_brse_se").default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const estimationSummaryItems = sqliteTable("estimation_summary_items", {
  id: text("id").primaryKey(),
  summaryId: text("summary_id").notNull()
    .references(() => estimationSummaries.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  work: text("work").notNull(),
  effortOffshoreMM: real("effort_offshore_mm").notNull(),
  effortBrseSEMM: real("effort_brse_se_mm").notNull(),
  note: text("note").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.11 Quotation (1:1 with Bid)

```ts
export const quotations = sqliteTable("quotations", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull().unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  customerCompanyName: text("customer_company_name").default(""),
  customerAddress: text("customer_address").default(""),
  customerEmail: text("customer_email").default(""),
  notes: text("notes").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const quotationStageItems = sqliteTable("quotation_stage_items", {
  id: text("id").primaryKey(),
  quotationId: text("quotation_id").notNull()
    .references(() => quotations.id, { onDelete: "cascade" }),
  stage: text("stage").notNull(),
  effortMM: real("effort_mm").notNull(),
  unitPrice: real("unit_price").notNull(),
  currency: text("currency").notNull(),
  amount: real("amount").notNull(),
  note: text("note").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const headcountRateItems = sqliteTable("headcount_rate_items", {
  id: text("id").primaryKey(),
  quotationId: text("quotation_id").notNull()
    .references(() => quotations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  level: text("level").notNull(),
  yearsOfExperience: text("years_of_experience").default(""),
  amount: real("amount").notNull(),
  currency: text("currency").notNull(),
  note: text("note").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.12 MasterSchedule (1:1 with Bid)

```ts
export const masterSchedules = sqliteTable("master_schedules", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull().unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const schedulePhases = sqliteTable("schedule_phases", {
  id: text("id").primaryKey(),
  scheduleId: text("schedule_id").notNull()
    .references(() => masterSchedules.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  phase: text("phase").notNull(),
  monthPlanJson: text("month_plan_json").default("[]"), // { month, planned }[]
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const deliveryMilestones = sqliteTable("delivery_milestones", {
  id: text("id").primaryKey(),
  scheduleId: text("schedule_id").notNull()
    .references(() => masterSchedules.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  milestone: text("milestone").notNull(),
  deliverables: text("deliverables").default(""),
  planReleaseDate: text("plan_release_date").default(""),
  acceptanceCriteria: text("acceptance_criteria").default(""),
  note: text("note").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.13 OrganizationChart (1:1 with Bid)

```ts
export const organizationCharts = sqliteTable("organization_charts", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull().unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const organizationEntries = sqliteTable("organization_entries", {
  id: text("id").primaryKey(),
  chartId: text("chart_id").notNull()
    .references(() => organizationCharts.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  company: text("company").notNull(),
  role: text("role").notNull(),
  responsibility: text("responsibility").default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### 2.14 BidVersion

```ts
export const bidVersions = sqliteTable("bid_versions", {
  id: text("id").primaryKey(),
  bidId: text("bid_id").notNull()
    .references(() => bids.id, { onDelete: "cascade" }),
  versionNumber: integer("version_number").notNull(),
  snapshotJson: text("snapshot_json").notNull(),
  outputLanguage: text("output_language").default("vi"),
  markdownOutput: text("markdown_output"),
  approvedAt: text("approved_at").notNull(),
});
```

## 3. Drizzle Relations

```ts
import { relations } from "drizzle-orm";

export const bidsRelations = relations(bids, ({ one, many }) => ({
  documents: many(uploadedDocuments),
  scopeAssumption: one(scopeAssumptions),
  estimationParameter: one(estimationParameters),
  estimationDetail: one(estimationDetails),
  estimationSummary: one(estimationSummaries),
  quotation: one(quotations),
  masterSchedule: one(masterSchedules),
  organizationChart: one(organizationCharts),
  versions: many(bidVersions),
}));
// ... (bidirectional relations for all parent→child tables)
```

## 4. Calculation Rules Summary

### From Line Item to totalEffortMd

```ts
function calculateLineItemEffort(
  item: EstimationLineItemInput,
  params: EstimationParameter
): EffortColumns {
  const complexityLevel = params.complexityLevels
    .find(cl => cl.name === item.complexityLevel);
  const wbsPoint = complexityLevel?.wbsPoint ?? 1;

  const totalAR = params.adjustmentRate * item.specificAdjustedRate;
  const adjustedWbsPoint = wbsPoint * totalAR;

  const distribution = params.effortDistribution;

  const totalMd = adjustedWbsPoint * params.codingProductivity;

  return {
    wbsPoint,
    adjustedWbsPoint: Math.round(adjustedWbsPoint * 100) / 100,
    effortRequirement: roundDown(totalMd * distribution.requirement, 2),
    effortDesign:       roundDown(totalMd * distribution.design, 2),
    effortCoding:       roundDown(totalMd * distribution.coding, 2),
    effortTesting:      roundDown(totalMd * distribution.testing, 2),
    effortDeployment:   roundDown(totalMd * distribution.deployment, 2),
    effortUatSupport:   roundDown(totalMd * distribution.uatSupport, 2),
    effortManagement:   roundDown(totalMd * distribution.management, 2),
    totalEffortMd:      roundDown(totalMd, 2),
  };
}
```

### From Detail to Summary (by process)

```ts
function buildSummary(
  items: EstimationLineItem[],
  onsiteOffshore: OnsiteOffshoreItem[]
): EstimationSummaryItem[] {
  const processes = [
    "Requirement", "Design", "Coding", "Testing",
    "Deployment", "UAT Support & Golive Support",
    "Management & Communication"
  ];

  const offshoreRatio = onsiteOffshore.find(o => o.site === "Offshore")?.value ?? 0.85;
  const brseRatio = onsiteOffshore.find(o => o.site === "BrSE/SE")?.value ?? 0.15;

  return processes.map((process, i) => {
    const totalMd = items.reduce((sum, item) => {
      const col = EFFORT_COLUMNS[i]; // maps process index to column
      return sum + item[col];
    }, 0);

    return {
      work: process,
      effortOffshoreMM: roundDown(totalMd * offshoreRatio, 2),
      effortBrseSEMM: roundDown(totalMd * brseRatio, 2),
    };
  });
}
```

## 5. File Storage Layout

```text
data/
├── sqlite.db
└── uploads/
    └── {bidId}/
        ├── 1712345678-rfp.pdf
        ├── 1712345679-attachment.docx
        └── 1712345680-rate-card.xlsx
```
