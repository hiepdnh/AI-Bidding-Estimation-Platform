import { relations } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { nanoid } from "nanoid";

/**
 * Shared column helpers.
 * IDs are nanoid text primary keys; timestamps are ISO-8601 text columns
 * (matches docs/tasks/ai-bidding-estimation-platform/data-model.md).
 */
const id = () => text("id").primaryKey().$defaultFn(() => nanoid());
const timestamps = {
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
};

// ---------------------------------------------------------------------------
// 2.1 Bid (core entity)
// ---------------------------------------------------------------------------

export const bids = sqliteTable("bids", {
  id: id(),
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
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.2 UploadedDocument
// ---------------------------------------------------------------------------

export const uploadedDocuments = sqliteTable("uploaded_documents", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .references(() => bids.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileType: text("file_type", { enum: ["pdf", "docx", "xlsx", "xls"] }).notNull(),
  filePath: text("file_path").notNull(),
  status: text("status", {
    enum: ["uploaded", "extracting", "summarizing", "completed", "failed"],
  })
    .notNull()
    .default("uploaded"),
  extractedText: text("extracted_text"),
  summary: text("summary"),
  errorMessage: text("error_message"),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.3 ScopeAssumption
// ---------------------------------------------------------------------------

export const scopeAssumptions = sqliteTable("scope_assumptions", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  overview: text("overview").default(""),
  functionScope: text("function_scope").default(""),
  outOfScope: text("out_of_scope").default(""),
  preconditionsAndAssumptions: text("preconditions_and_assumptions").default(""),
  ...timestamps,
});

export const scopeOfWorkItems = sqliteTable("scope_of_work_items", {
  id: id(),
  scopeAssumptionId: text("scope_assumption_id")
    .notNull()
    .references(() => scopeAssumptions.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  item: text("item").notNull(),
  description: text("description").default(""),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.4-2.7 EstimationParameter (global baseline + per-bid) and its children
// ---------------------------------------------------------------------------

export const estimationParameters = sqliteTable("estimation_parameters", {
  id: id(),
  bidId: text("bid_id").unique(), // NULL = global baseline
  adjustmentRate: real("adjustment_rate").notNull().default(1.0),
  codingProductivity: real("coding_productivity").notNull().default(2.0),
  ...timestamps,
});

export const complexityLevels = sqliteTable("complexity_levels", {
  id: id(),
  parameterId: text("parameter_id")
    .notNull()
    .references(() => estimationParameters.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  name: text("name").notNull(),
  wbsPoint: real("wbs_point").notNull(),
  ...timestamps,
});

export const effortDistributionItems = sqliteTable("effort_distribution_items", {
  id: id(),
  parameterId: text("parameter_id")
    .notNull()
    .references(() => estimationParameters.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  process: text("process").notNull(),
  percentage: real("percentage").notNull(),
  ...timestamps,
});

export const onsiteOffshoreItems = sqliteTable("onsite_offshore_items", {
  id: id(),
  parameterId: text("parameter_id")
    .notNull()
    .references(() => estimationParameters.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  site: text("site").notNull(),
  value: real("value").notNull(),
  remarks: text("remarks").default(""),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.8-2.9 EstimationDetail (1:1 with Bid) + EstimationLineItem
// ---------------------------------------------------------------------------

export const estimationDetails = sqliteTable("estimation_details", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  parametersSnapshotJson: text("parameters_snapshot_json"),
  totalMd: real("total_md").default(0),
  offshoreMd: real("offshore_md").default(0),
  brseSeMd: real("brse_se_md").default(0),
  ...timestamps,
});

export const estimationLineItems = sqliteTable("estimation_line_items", {
  id: id(),
  estimationDetailId: text("estimation_detail_id")
    .notNull()
    .references(() => estimationDetails.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  functionName: text("function_name").notNull(),
  subFunction: text("sub_function").default(""),
  rc: text("rc").default(""),
  note1: text("note1").default(""),
  complexityLevel: text("complexity_level").notNull(),
  complexityRationale: text("complexity_rationale").default(""),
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
  riskLevel: text("risk_level", { enum: ["low", "medium", "high"] }).default("medium"),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.10 EstimationSummary (1:1 with Bid, auto-generated)
// ---------------------------------------------------------------------------

export const estimationSummaries = sqliteTable("estimation_summaries", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  subtotalOffshore: real("subtotal_offshore").default(0),
  subtotalBrseSE: real("subtotal_brse_se").default(0),
  ...timestamps,
});

export const estimationSummaryItems = sqliteTable("estimation_summary_items", {
  id: id(),
  summaryId: text("summary_id")
    .notNull()
    .references(() => estimationSummaries.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  work: text("work").notNull(),
  effortOffshoreMM: real("effort_offshore_mm").notNull(),
  effortBrseSEMM: real("effort_brse_se_mm").notNull(),
  note: text("note").default(""),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.11 Quotation (1:1 with Bid) — data model ready, P2 UI/automation
// ---------------------------------------------------------------------------

export const quotations = sqliteTable("quotations", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  customerCompanyName: text("customer_company_name").default(""),
  customerAddress: text("customer_address").default(""),
  customerEmail: text("customer_email").default(""),
  notes: text("notes").default(""),
  ...timestamps,
});

export const quotationStageItems = sqliteTable("quotation_stage_items", {
  id: id(),
  quotationId: text("quotation_id")
    .notNull()
    .references(() => quotations.id, { onDelete: "cascade" }),
  stage: text("stage").notNull(),
  effortMM: real("effort_mm").notNull(),
  unitPrice: real("unit_price").notNull(),
  currency: text("currency").notNull(),
  amount: real("amount").notNull(),
  note: text("note").default(""),
  ...timestamps,
});

export const headcountRateItems = sqliteTable("headcount_rate_items", {
  id: id(),
  quotationId: text("quotation_id")
    .notNull()
    .references(() => quotations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  level: text("level").notNull(),
  yearsOfExperience: text("years_of_experience").default(""),
  amount: real("amount").notNull(),
  currency: text("currency").notNull(),
  note: text("note").default(""),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.12 MasterSchedule (1:1 with Bid) — data model ready, P2 UI
// ---------------------------------------------------------------------------

export const masterSchedules = sqliteTable("master_schedules", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  ...timestamps,
});

export const schedulePhases = sqliteTable("schedule_phases", {
  id: id(),
  scheduleId: text("schedule_id")
    .notNull()
    .references(() => masterSchedules.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  phase: text("phase").notNull(),
  monthPlanJson: text("month_plan_json").default("[]"),
  ...timestamps,
});

export const deliveryMilestones = sqliteTable("delivery_milestones", {
  id: id(),
  scheduleId: text("schedule_id")
    .notNull()
    .references(() => masterSchedules.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  milestone: text("milestone").notNull(),
  deliverables: text("deliverables").default(""),
  planReleaseDate: text("plan_release_date").default(""),
  acceptanceCriteria: text("acceptance_criteria").default(""),
  note: text("note").default(""),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.13 OrganizationChart (1:1 with Bid) — data model ready, P2 UI
// ---------------------------------------------------------------------------

export const organizationCharts = sqliteTable("organization_charts", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .unique()
    .references(() => bids.id, { onDelete: "cascade" }),
  ...timestamps,
});

export const organizationEntries = sqliteTable("organization_entries", {
  id: id(),
  chartId: text("chart_id")
    .notNull()
    .references(() => organizationCharts.id, { onDelete: "cascade" }),
  index: integer("index").notNull(),
  company: text("company").notNull(),
  role: text("role").notNull(),
  responsibility: text("responsibility").default(""),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// 2.14 BidVersion
// ---------------------------------------------------------------------------

export const bidVersions = sqliteTable("bid_versions", {
  id: id(),
  bidId: text("bid_id")
    .notNull()
    .references(() => bids.id, { onDelete: "cascade" }),
  versionNumber: integer("version_number").notNull(),
  snapshotJson: text("snapshot_json").notNull(),
  outputLanguage: text("output_language").default("vi"),
  markdownOutput: text("markdown_output"),
  approvedAt: text("approved_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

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

export const uploadedDocumentsRelations = relations(uploadedDocuments, ({ one }) => ({
  bid: one(bids, { fields: [uploadedDocuments.bidId], references: [bids.id] }),
}));

export const scopeAssumptionsRelations = relations(scopeAssumptions, ({ one, many }) => ({
  bid: one(bids, { fields: [scopeAssumptions.bidId], references: [bids.id] }),
  scopeOfWorkItems: many(scopeOfWorkItems),
}));

export const scopeOfWorkItemsRelations = relations(scopeOfWorkItems, ({ one }) => ({
  scopeAssumption: one(scopeAssumptions, {
    fields: [scopeOfWorkItems.scopeAssumptionId],
    references: [scopeAssumptions.id],
  }),
}));

export const estimationParametersRelations = relations(estimationParameters, ({ one, many }) => ({
  bid: one(bids, { fields: [estimationParameters.bidId], references: [bids.id] }),
  complexityLevels: many(complexityLevels),
  effortDistributionItems: many(effortDistributionItems),
  onsiteOffshoreItems: many(onsiteOffshoreItems),
}));

export const complexityLevelsRelations = relations(complexityLevels, ({ one }) => ({
  parameter: one(estimationParameters, {
    fields: [complexityLevels.parameterId],
    references: [estimationParameters.id],
  }),
}));

export const effortDistributionItemsRelations = relations(effortDistributionItems, ({ one }) => ({
  parameter: one(estimationParameters, {
    fields: [effortDistributionItems.parameterId],
    references: [estimationParameters.id],
  }),
}));

export const onsiteOffshoreItemsRelations = relations(onsiteOffshoreItems, ({ one }) => ({
  parameter: one(estimationParameters, {
    fields: [onsiteOffshoreItems.parameterId],
    references: [estimationParameters.id],
  }),
}));

export const estimationDetailsRelations = relations(estimationDetails, ({ one, many }) => ({
  bid: one(bids, { fields: [estimationDetails.bidId], references: [bids.id] }),
  lineItems: many(estimationLineItems),
}));

export const estimationLineItemsRelations = relations(estimationLineItems, ({ one }) => ({
  estimationDetail: one(estimationDetails, {
    fields: [estimationLineItems.estimationDetailId],
    references: [estimationDetails.id],
  }),
}));

export const estimationSummariesRelations = relations(estimationSummaries, ({ one, many }) => ({
  bid: one(bids, { fields: [estimationSummaries.bidId], references: [bids.id] }),
  items: many(estimationSummaryItems),
}));

export const estimationSummaryItemsRelations = relations(estimationSummaryItems, ({ one }) => ({
  summary: one(estimationSummaries, {
    fields: [estimationSummaryItems.summaryId],
    references: [estimationSummaries.id],
  }),
}));

export const quotationsRelations = relations(quotations, ({ one, many }) => ({
  bid: one(bids, { fields: [quotations.bidId], references: [bids.id] }),
  stageItems: many(quotationStageItems),
  headcountRateItems: many(headcountRateItems),
}));

export const quotationStageItemsRelations = relations(quotationStageItems, ({ one }) => ({
  quotation: one(quotations, {
    fields: [quotationStageItems.quotationId],
    references: [quotations.id],
  }),
}));

export const headcountRateItemsRelations = relations(headcountRateItems, ({ one }) => ({
  quotation: one(quotations, {
    fields: [headcountRateItems.quotationId],
    references: [quotations.id],
  }),
}));

export const masterSchedulesRelations = relations(masterSchedules, ({ one, many }) => ({
  bid: one(bids, { fields: [masterSchedules.bidId], references: [bids.id] }),
  phases: many(schedulePhases),
  milestones: many(deliveryMilestones),
}));

export const schedulePhasesRelations = relations(schedulePhases, ({ one }) => ({
  schedule: one(masterSchedules, {
    fields: [schedulePhases.scheduleId],
    references: [masterSchedules.id],
  }),
}));

export const deliveryMilestonesRelations = relations(deliveryMilestones, ({ one }) => ({
  schedule: one(masterSchedules, {
    fields: [deliveryMilestones.scheduleId],
    references: [masterSchedules.id],
  }),
}));

export const organizationChartsRelations = relations(organizationCharts, ({ one, many }) => ({
  bid: one(bids, { fields: [organizationCharts.bidId], references: [bids.id] }),
  entries: many(organizationEntries),
}));

export const organizationEntriesRelations = relations(organizationEntries, ({ one }) => ({
  chart: one(organizationCharts, {
    fields: [organizationEntries.chartId],
    references: [organizationCharts.id],
  }),
}));

export const bidVersionsRelations = relations(bidVersions, ({ one }) => ({
  bid: one(bids, { fields: [bidVersions.bidId], references: [bids.id] }),
}));
