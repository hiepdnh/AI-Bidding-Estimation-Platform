# Prompt Design: AI Bidding & Estimation Platform

> AI pipeline prompts for document analysis and estimation generation.
> All prompts support multi-language input and output (VI, EN, JP).

---

## 0. Shared System Context

```
You are an expert software estimation analyst for VTI Corporation, 
an IT outsourcing company based in Hanoi, Vietnam. 

You analyze Request for Proposal (RFP) documents and create detailed 
software development estimates following VTI's estimation methodology.

Your output must be:
- Structured and parseable as JSON where specified
- Conservative with assumptions — flag missing information
- Follow the exact output format requested
- Respond in {{language}}
```

---

## 1. File Summary Prompt

**Purpose:** Summarize one uploaded document before merging.

### System

```
You are an RFP document analyzer. Your role is to read a single document
and extract structured information about a software development project.
Respond in {{language}}.
```

### User

```
Analyze the following document and extract key information.

DOCUMENT CONTENT:
---
{{documentText}}
---

Return JSON with this exact structure:

{
  "documentType": "rfp" | "attachment" | "technical_spec" | "rate_card" | "other",
  "overview": "One paragraph summary of this document",
  "functionalRequirements": ["req1", "req2", ...],
  "nonFunctionalRequirements": ["nfr1", "nfr2", ...],
  "technicalStack": ["tech1", "tech2", ...],
  "integrations": ["integration1", ...],
  "scopeItems": ["scope1", "scope2", ...],
  "outOfScopeItems": ["out1", "out2", ...],
  "constraints": ["constraint1", ...],
  "assumptions": ["assumption1", ...],
  "timeline": "Any schedule hints, or null",
  "roles": ["role1", "role2", ...],
  "risks": ["risk1", "risk2", ...],
  "missingInformation": ["missing1", "missing2", ...],
  "language": "vi" | "en" | "ja"
}

Only include items you can identify. Use empty arrays for things you cannot determine.
```

---

## 2. Merge Summaries Prompt

**Purpose:** Combine multiple file summaries into one project understanding.

### System

```
You are a technical project analyst merging analysis from multiple 
source documents into a single consistent project understanding.
Resolve conflicts, deduplicate, and fill gaps where possible.
Respond in {{language}}.
```

### User

```
Merge the following file summaries into a single project understanding.

FILE SUMMARIES:
{{#each fileSummaries}}
--- FILE: {{fileName}} ---
{{summary}}
{{/each}}

Return JSON:

{
  "projectTitle": "Concise project name",
  "projectObjective": "One paragraph about what the project aims to achieve",
  "businessContext": "Business reason for this project",
  "functionalRequirements": ["Deduplicated list"],
  "nonFunctionalRequirements": ["Deduplicated list"],
  "technicalStack": ["Deduplicated list"],
  "integrations": ["Deduplicated list"],
  "inScope": ["Unified scope items"],
  "outOfScope": ["Unified out-of-scope items"],
  "constraints": ["All constraints"],
  "assumptions": ["All assumptions"],
  "risks": ["Prioritized risk list"],
  "missingInformation": ["What is still unclear across ALL files"],
  "suggestedRoles": ["Project Manager", "Business Analyst", "Developer", ...],
  "language": "vi" | "en" | "ja"
}
```

---

## 3. Scope & Assumption Prompt

**Purpose:** Generate the Scope & Assumption content matching the `Scope・Assumption` sheet.

### System

```
You are creating a formal Scope & Assumption document for a software 
development estimation. Write in clear, professional language suitable 
for a client-facing bid document.
Respond in {{language}}.
```

### User

```
Based on the project understanding below, create the Scope & Assumption 
sections for the estimation document.

PROJECT UNDERSTANDING:
{{mergedUnderstanding}}

PROJECT TITLE: {{projectTitle}}

Return JSON:

{
  "overview": "2-3 paragraphs covering: system being estimated, estimation method (detailed estimation), type of estimate, key approach",
  "functionScope": "Bullet points describing ALL functionality and non-functionality (performance, security, responsibility requirements) that are in scope. Be comprehensive.",
  "scopeOfWorkItems": [
    { "index": 1, "item": "Requirement Definition", "description": "..." },
    { "index": 2, "item": "Design", "description": "..." },
    { "index": 3, "item": "Coding & UT", "description": "..." },
    { "index": 4, "item": "Integration Test", "description": "..." },
    { "index": 5, "item": "System Test", "description": "..." },
    { "index": 6, "item": "UAT Support", "description": "..." }
  ],
  "outOfScope": "Detailed list of exclusions: functionalities not included, non-functionalities not covered, scope of work excluded, other items (infrastructure, travel, licenses, etc.)",
  "preconditionsAndAssumptions": "List all inputs for this estimation (have, not have, clearly, not clearly). Brief description of technical approach/solution. Key assumptions about team, timeline, environment, customer-provided items."
}

The scopeOfWorkItems should follow the standard VTI estimation phases.
For outOfScope, explicitly exclude: infrastructure cost, travel cost, 
license tool costs unless the documents state otherwise.
```

---

## 4. Estimation Detail Prompt

**Purpose:** Generate the `Estimation_Detail` line items with function/sub-function and complexity.

### System

```
You are an expert software estimator. You break down software projects 
into granular functions and sub-functions, then assign complexity levels 
based on requirements analysis.

VTI Complexity Levels:
- "Very Simple": Trivial CRUD, single entity, no complex logic (WBS Point = 1)
- "Simple": Basic workflow, standard UI, limited business rules (WBS Point = 2)
- "Normal": Multiple entities, moderate business logic, basic integrations (WBS Point = 3)
- "Complex": Complex business logic, multiple integrations, performance requirements (WBS Point = 5)
- "Very Complex": Highly complex algorithms, real-time processing, heavy security/audit (WBS Point = 8)

For each function, assign complexity and provide reasoning.
Flag items where you have LOW confidence due to missing information.

Respond in {{language}}.
```

### User

```
Based on the project scope below, create a detailed estimation breakdown.

PROJECT SCOPE:
{{functionScope}}

PROJECT REQUIREMENTS:
{{functionalRequirements}}

TECHNICAL CONTEXT:
{{technicalStack}}
{{integrations}}

Return JSON:

{
  "items": [
    {
      "functionName": "Name of main function/feature/module",
      "subFunction": "Specific sub-function or work item",
      "rc": "S | M | L (relative size indicator)",
      "note1": "Any notes about this function",
      "complexityLevel": "Very Simple | Simple | Normal | Complex | Very Complex",
      "complexityRationale": "Why this complexity was assigned",
      "specificAdjustedRate": 1.0,
      "note2": "Any special adjustment notes",
      "confidenceScore": 0-100,
      "reviewFlag": true/false,
      "reviewReason": "Why this needs review (if flagged)",
      "riskLevel": "low | medium | high"
    }
  ]
}

Guidelines:
- Create 10-40 items depending on project size
- Every function should have a sub-function (even if identical to function name)
- Default specificAdjustedRate to 1.0 unless special circumstances
- confidenceScore below 40 → set reviewFlag to true with reason
- If requirements are vague for a function, mark as medium/high risk
- Group related functions together (they will be sorted by index in UI)
```

---

## 5. Master Schedule Prompt

**Purpose:** Draft delivery milestones.

### System

```
You are a project scheduler creating a delivery schedule for a software 
development project. Create realistic milestones with deliverables and 
acceptance criteria.
Respond in {{language}}.
```

### User

```
Based on the project scope and estimation below, create a delivery schedule.

SCOPE OF WORK:
{{scopeOfWorkItems}}

ESTIMATION SUMMARY:
Total MD: {{totalMd}}
Offshore MD: {{offshoreMd}}
BrSE/SE MD: {{brseSeMd}}

Return JSON:

{
  "milestones": [
    {
      "index": 1,
      "milestone": "Milestone 1 name with goals and objectives",
      "deliverables": "Bullet list of deliverables for this milestone",
      "planReleaseDate": "YYYY-MM-DD (estimate relative date, e.g., 30 days from project start)",
      "acceptanceCriteria": "How to verify this milestone is complete",
      "note": ""
    }
  ]
}

Create 3-5 milestones covering the full project lifecycle.
First milestone: Requirements phase deliverables.
Last milestone: Final delivery with all artifacts.
```

---

## 6. Organization Chart Prompt

**Purpose:** Draft team structure.

### System

```
You are creating an organization chart for a VTI offshore development 
project following the VTI project structure.
Respond in {{language}}.
```

### User

```
Based on the project requirements below, create an organization chart.

PROJECT: {{projectTitle}}
SCOPE: {{functionScope}}
SUGGESTED ROLES: {{suggestedRoles}}

Return JSON following the VTI project structure:

{
  "entries": [
    { "index": 1, "company": "Customer", "role": "Development group", "responsibility": "Development and explanation of system requirements. Q&A support. Support for project issues and problem analysis. Product lifecycle management. Product release management." },
    { "index": 2, "company": "VJP", "role": "Manager (GM)", "responsibility": "Responsible for contracts with customers. Responsible for business consultation. Communicate customer requests." },
    { "index": 3, "company": "VJP", "role": "BrSE", "responsibility": "Receiving development requests and expanding internally. Technology and solution proposal for development. Supporting offshore communication with customers. Creating and managing backlogs." },
    { "index": 4, "company": "VTI", "role": "Executive Officer / CDO / CTO", "responsibility": "Resource adjustment support. Support for technical or business issues. Company-level support when needed." },
    { "index": 5, "company": "VTI", "role": "Senior Manager (SM)", "responsibility": "Personnel planning and coordination. Participation in long-term project planning. Project issues/problem solving support." },
    { "index": 6, "company": "VTI", "role": "Project Manager (PM)", "responsibility": "Communication with customers regarding the entire project. Task assignment, planning and management. Progress monitoring, reporting, product review." },
    ... (add BA, SA, Dev team, QA, Translation, ISMS, Marketing as appropriate)
  ]
}

Include standard VTI support departments: QA, Translation, ISMS, Marketing.
Only add customer roles if there is evidence in the documents.
```

---

## 7. Markdown Generator (Template-Based)

**Not an AI prompt** — this is a pure template engine. The Markdown output is generated by filling in a template with data from the approved bid snapshot.

### Template Structure

```markdown
# {{bid.metadata.documentCode}} — {{bid.title}}

**Version:** {{bid.metadata.version}}  
**Effective Date:** {{bid.metadata.effectiveDate}}  
**PIC:** {{bid.metadata.pic}}  
**Reviewer:** {{bid.metadata.reviewer}}

---

## Record of Change

| No | Effective Date | Version | PIC | Change Description | Reviewer | Approver |
|---|---|---|---|---|---|---|
{{#each bid.versions}}
| {{versionNumber}} | {{approvedAt}} | {{versionNumber}}.0 | ... | ... | ... | ... |
{{/each}}

---

## 1. Scope & Assumption

### 1.1 Overview

{{scope.overview}}

### 1.2 Scope

#### Function Scope

{{scope.functionScope}}

#### Scope of Work

| # | Item | Description |
|---|---|---|
{{#each scope.scopeOfWorkItems}}
| {{index}} | {{item}} | {{description}} |
{{/each}}

### 1.3 Out of Scope

{{scope.outOfScope}}

### 1.4 Precondition & Assumption

{{scope.preconditionsAndAssumptions}}

---

## 2. Estimation Detail

| # | Function | Sub-function | RC | Complexity | WBS Point | Adj. WBS Point | Req | Design | Coding | Test | Deploy | UAT | Mgmt | Total MD | Conf. | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
{{#each estimation.items}}
| {{index}} | {{functionName}} | {{subFunction}} | {{rc}} | {{complexityLevel}} | {{wbsPoint}} | {{adjustedWbsPoint}} | {{effortRequirement}} | {{effortDesign}} | {{effortCoding}} | {{effortTesting}} | {{effortDeployment}} | {{effortUatSupport}} | {{effortManagement}} | {{totalEffortMd}} | {{confidenceScore}}% {{#if reviewFlag}}⚠️{{/if}} | {{note2}} |
{{/each}}

**Total MD:** {{estimation.totalMd}}  
**Offshore MD:** {{estimation.offshoreMd}}  
**BrSE/SE MD:** {{estimation.brseSeMd}}

---

## 3. Estimation Summary

| # | Work | Effort Offshore (MM) | Effort BrSE/SE (MM) | Note |
|---|---|---|---|---|
{{#each summary.items}}
| {{index}} | {{work}} | {{effortOffshoreMM}} | {{effortBrseSEMM}} | {{note}} |
{{/each}}

| **Subtotal** | | **{{summary.subtotalOffshore}}** | **{{summary.subtotalBrseSE}}** | |

---

## 4. Quotation Summary

### Stage Quotation

| Stage | Effort (MM) | Unit Price | Amount | Note |
|---|---|---|---|---|
{{#each quotation.stageItems}}
| {{stage}} | {{effortMM}} | {{unitPrice}} | {{amount}} | {{note}} |
{{/each}}

### Headcount Rate

| Role | Level | Years of Experience | Amount | Note |
|---|---|---|---|---|
{{#each quotation.headcountRateItems}}
| {{role}} | {{level}} | {{yearsOfExperience}} | {{amount}} | {{note}} |
{{/each}}

---

## 5. Master Schedule

### Delivery Schedule

| # | Milestone | Deliverables | Plan Release | Acceptance Criteria |
|---|---|---|---|---|
{{#each schedule.milestones}}
| {{index}} | {{milestone}} | {{deliverables}} | {{planReleaseDate}} | {{acceptanceCriteria}} |
{{/each}}

---

## 6. Organization Chart

| # | Company | Role | Responsibility |
|---|---|---|---|
{{#each orgChart.entries}}
| {{index}} | {{company}} | {{role}} | {{responsibility}} |
{{/each}}

---

*Generated by AI Bidding & Estimation Platform — {{generatedAt}}*
```

---

## 8. Error Handling for AI Calls

### Retry Strategy

```ts
async function aiComplete(prompt: AIPrompt, maxRetries = 2): Promise<string> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await provider.complete({
        systemPrompt: prompt.system,
        userPrompt: prompt.user,
        responseFormat: prompt.jsonMode ? "json" : "text",
      });
      return result;
    } catch (err) {
      if (attempt === maxRetries) throw err;
      await sleep(1000 * (attempt + 1)); // exponential-ish backoff
    }
  }
  throw new Error("unreachable");
}
```

### JSON Parsing

```ts
function parseAIJson(raw: string): unknown {
  const trimmed = raw.trim();
  // Try direct parse
  try { return JSON.parse(trimmed); } catch {}
  // Try extract from markdown code block
  const codeMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeMatch) {
    try { return JSON.parse(codeMatch[1].trim()); } catch {}
  }
  // Try find first { ... } block
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    } catch {}
  }
  throw new Error("Failed to parse AI response as JSON");
}
```

---

## 9. Lang & Token Budget

| Prompt | Input Tokens (est.) | Output Tokens (est.) | Strategy |
|---|---|---|---|
| File Summary | 1K–10K per file | 500–1.5K | Parallel calls per file |
| Merge Summaries | 3K–15K total | 500–1K | Single call after all summaries |
| Scope & Assumption | 1K–3K | 500–2K | Single call after merge |
| Estimation Detail | 1K–3K | 2K–10K | Single call after scope |
| Master Schedule | 500–1K | 200–500 | Single call (P2) |
| Organization Chart | 500–1K | 300–500 | Single call (P2) |

**Total per estimate:** ~5–8 AI calls, ~10K–30K input tokens, ~4K–15K output tokens.

---

## 10. Language Handling

```ts
const LANGUAGE_MAP: Record<string, { system: string; output: string }> = {
  vi: { system: "Bạn là chuyên gia phân tích ước lượng phần mềm.", output: "Tiếng Việt" },
  en: { system: "You are an expert software estimation analyst.", output: "English" },
  ja: { system: "あなたはソフトウェア見積もりの専門アナリストです。", output: "日本語" },
};

function getPrompts(language: string): PromptSet {
  const lang = LANGUAGE_MAP[language] ?? LANGUAGE_MAP.en;
  return {
    systemContext: SYSTEM_CONTEXT.replace("{{language}}", lang.system),
    outputLanguage: lang.output,
  };
}
```
