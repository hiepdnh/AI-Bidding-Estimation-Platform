import type { OutputLanguage } from '@/lib/ai/types';

export interface BidSnapshot {
  bid: {
    documentCode: string;
    title: string;
    version: string;
    effectiveDate: string;
    pic: string;
    reviewer: string;
  };
  versions: Array<{ versionNumber: number; approvedAt: string }>;
  scope: {
    overview: string;
    functionScope: string;
    outOfScope: string;
    preconditionsAndAssumptions: string;
    scopeOfWorkItems: Array<{ index: number; item: string; description: string }>;
  } | null;
  estimation: {
    totalMd: number;
    offshoreMd: number;
    brseSeMd: number;
    items: Array<{
      index: number;
      functionName: string;
      subFunction: string;
      rc: string;
      complexityLevel: string;
      wbsPoint: number;
      adjustedWbsPoint: number;
      effortRequirement: number;
      effortDesign: number;
      effortCoding: number;
      effortTesting: number;
      effortDeployment: number;
      effortUatSupport: number;
      effortManagement: number;
      totalEffortMd: number;
      confidenceScore: number;
      reviewFlag: boolean;
      note2: string;
    }>;
  } | null;
  summary: {
    items: Array<{ index: number; work: string; effortOffshoreMM: number; effortBrseSEMM: number; note: string }>;
    subtotalOffshore: number;
    subtotalBrseSE: number;
  } | null;
  quotation: {
    stageItems: Array<{ stage: string; effortMM: number; unitPrice: number; amount: number; note: string }>;
    headcountRateItems: Array<{ role: string; level: string; yearsOfExperience: string; amount: number; note: string }>;
  } | null;
  schedule: {
    milestones: Array<{
      index: number;
      milestone: string;
      deliverables: string;
      planReleaseDate: string;
      acceptanceCriteria: string;
    }>;
  } | null;
  orgChart: {
    entries: Array<{ index: number; company: string; role: string; responsibility: string }>;
  } | null;
}

const SECTION_TITLES: Record<OutputLanguage, Record<string, string>> = {
  vi: {
    changeRecord: 'Lịch sử thay đổi',
    scope: '1. Phạm vi & Giả định',
    overview: '1.1 Tổng quan',
    functionScope: '1.2 Phạm vi chức năng',
    scopeOfWork: 'Hạng mục công việc',
    outOfScope: '1.3 Ngoài phạm vi',
    assumptions: '1.4 Điều kiện tiên quyết & Giả định',
    detail: '2. Chi tiết ước lượng',
    estSummary: '3. Tổng hợp ước lượng',
    quotation: '4. Báo giá',
    schedule: '5. Kế hoạch tiến độ',
    org: '6. Sơ đồ tổ chức',
    empty: 'Chưa có dữ liệu.',
  },
  en: {
    changeRecord: 'Record of Change',
    scope: '1. Scope & Assumption',
    overview: '1.1 Overview',
    functionScope: '1.2 Function Scope',
    scopeOfWork: 'Scope of Work',
    outOfScope: '1.3 Out of Scope',
    assumptions: '1.4 Precondition & Assumption',
    detail: '2. Estimation Detail',
    estSummary: '3. Estimation Summary',
    quotation: '4. Quotation Summary',
    schedule: '5. Master Schedule',
    org: '6. Organization Chart',
    empty: 'No data.',
  },
  ja: {
    changeRecord: '変更履歴',
    scope: '1. 範囲と前提条件',
    overview: '1.1 概要',
    functionScope: '1.2 機能範囲',
    scopeOfWork: '作業範囲',
    outOfScope: '1.3 範囲外',
    assumptions: '1.4 前提条件・仮定',
    detail: '2. 見積詳細',
    estSummary: '3. 見積サマリー',
    quotation: '4. 見積金額',
    schedule: '5. マスタースケジュール',
    org: '6. 体制図',
    empty: 'データなし。',
  },
};

/** Pure template renderer — not an AI call (docs/tasks/.../prompt-design.md §7). */
export function generateMarkdown(snapshot: BidSnapshot, language: OutputLanguage, generatedAt: string): string {
  const t = SECTION_TITLES[language] ?? SECTION_TITLES.en;
  const { bid } = snapshot;

  const changeRecordRows = snapshot.versions
    .map((v) => `| ${v.versionNumber} | ${v.approvedAt} | ${v.versionNumber}.0 | ${bid.pic} | | ${bid.reviewer} | |`)
    .join('\n');

  const scopeOfWorkRows =
    snapshot.scope?.scopeOfWorkItems.map((s) => `| ${s.index} | ${s.item} | ${s.description} |`).join('\n') || '';

  const estimationRows =
    snapshot.estimation?.items
      .map(
        (i) =>
          `| ${i.index} | ${i.functionName} | ${i.subFunction} | ${i.rc} | ${i.complexityLevel} | ${i.wbsPoint} | ${i.adjustedWbsPoint} | ${i.effortRequirement} | ${i.effortDesign} | ${i.effortCoding} | ${i.effortTesting} | ${i.effortDeployment} | ${i.effortUatSupport} | ${i.effortManagement} | ${i.totalEffortMd} | ${i.confidenceScore}%${i.reviewFlag ? ' ⚠️' : ''} | ${i.note2} |`
      )
      .join('\n') || '';

  const summaryRows =
    snapshot.summary?.items
      .map((s) => `| ${s.index} | ${s.work} | ${s.effortOffshoreMM} | ${s.effortBrseSEMM} | ${s.note} |`)
      .join('\n') || '';

  const stageRows =
    snapshot.quotation?.stageItems
      .map((s) => `| ${s.stage} | ${s.effortMM} | ${s.unitPrice} | ${s.amount} | ${s.note} |`)
      .join('\n') || '';

  const headcountRows =
    snapshot.quotation?.headcountRateItems
      .map((h) => `| ${h.role} | ${h.level} | ${h.yearsOfExperience} | ${h.amount} | ${h.note} |`)
      .join('\n') || '';

  const scheduleRows =
    snapshot.schedule?.milestones
      .map((m) => `| ${m.index} | ${m.milestone} | ${m.deliverables} | ${m.planReleaseDate} | ${m.acceptanceCriteria} |`)
      .join('\n') || '';

  const orgRows =
    snapshot.orgChart?.entries.map((e) => `| ${e.index} | ${e.company} | ${e.role} | ${e.responsibility} |`).join('\n') || '';

  return `# ${bid.documentCode} — ${bid.title}

**Version:** ${bid.version}
**Effective Date:** ${bid.effectiveDate}
**PIC:** ${bid.pic}
**Reviewer:** ${bid.reviewer}

---

## ${t.changeRecord}

| No | Effective Date | Version | PIC | Reviewer |
|---|---|---|---|---|
${changeRecordRows || `| | | | | |`}

---

## ${t.scope}

### ${t.overview}

${snapshot.scope?.overview || t.empty}

### ${t.functionScope}

${snapshot.scope?.functionScope || t.empty}

#### ${t.scopeOfWork}

| # | Item | Description |
|---|---|---|
${scopeOfWorkRows || `| | | |`}

### ${t.outOfScope}

${snapshot.scope?.outOfScope || t.empty}

### ${t.assumptions}

${snapshot.scope?.preconditionsAndAssumptions || t.empty}

---

## ${t.detail}

| # | Function | Sub-function | RC | Complexity | WBS | Adj. WBS | Req | Design | Coding | Test | Deploy | UAT | Mgmt | Total MD | Conf. | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
${estimationRows || `| | | | | | | | | | | | | | | | |`}

**Total MD:** ${snapshot.estimation?.totalMd ?? 0}
**Offshore MD:** ${snapshot.estimation?.offshoreMd ?? 0}
**BrSE/SE MD:** ${snapshot.estimation?.brseSeMd ?? 0}

---

## ${t.estSummary}

| # | Work | Effort Offshore (MM) | Effort BrSE/SE (MM) | Note |
|---|---|---|---|---|
${summaryRows || `| | | | |`}

| **Subtotal** | | **${snapshot.summary?.subtotalOffshore ?? 0}** | **${snapshot.summary?.subtotalBrseSE ?? 0}** | |

---

## ${t.quotation}

### Stage Quotation

| Stage | Effort (MM) | Unit Price | Amount | Note |
|---|---|---|---|---|
${stageRows || `| | | | |`}

### Headcount Rate

| Role | Level | Years of Experience | Amount | Note |
|---|---|---|---|---|
${headcountRows || `| | | | |`}

---

## ${t.schedule}

| # | Milestone | Deliverables | Plan Release | Acceptance Criteria |
|---|---|---|---|---|
${scheduleRows || `| | | | |`}

---

## ${t.org}

| # | Company | Role | Responsibility |
|---|---|---|---|
${orgRows || `| | | |`}

---

*Generated by AI Bidding & Estimation Platform — ${generatedAt}*
`;
}
