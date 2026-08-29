import type { OutputLanguage } from '../types';
import type { MergedUnderstanding } from './merge-summaries';
import { withLanguage } from './language';

export interface ScopeDraft {
  overview: string;
  functionScope: string;
  scopeOfWorkItems: Array<{ index: number; item: string; description: string }>;
  outOfScope: string;
  preconditionsAndAssumptions: string;
}

/** docs/tasks/ai-bidding-estimation-platform/prompt-design.md §3. */
export function buildScopePrompt(understanding: MergedUnderstanding, language: OutputLanguage) {
  const system = withLanguage(
    `You are creating a formal Scope & Assumption document for a software
development estimation. Write in clear, professional language suitable
for a client-facing bid document.
Respond in {{language}}.`,
    language
  );

  const user = `Based on the project understanding below, create the Scope & Assumption
sections for the estimation document.

PROJECT UNDERSTANDING:
${JSON.stringify(understanding)}

PROJECT TITLE: ${understanding.projectTitle}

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
license tool costs unless the documents state otherwise.`;

  return { system, user };
}
