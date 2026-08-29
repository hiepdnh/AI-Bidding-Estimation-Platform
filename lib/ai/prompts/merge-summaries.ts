import type { OutputLanguage } from '../types';
import type { FileSummary } from './file-summary';
import { withLanguage } from './language';

export interface MergedUnderstanding {
  projectTitle: string;
  projectObjective: string;
  businessContext: string;
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  technicalStack: string[];
  integrations: string[];
  inScope: string[];
  outOfScope: string[];
  constraints: string[];
  assumptions: string[];
  risks: string[];
  missingInformation: string[];
  suggestedRoles: string[];
  language: OutputLanguage;
}

/** docs/tasks/ai-bidding-estimation-platform/prompt-design.md §2. */
export function buildMergeSummariesPrompt(
  fileSummaries: Array<{ fileName: string; summary: FileSummary }>,
  language: OutputLanguage
) {
  const system = withLanguage(
    `You are a technical project analyst merging analysis from multiple
source documents into a single consistent project understanding.
Resolve conflicts, deduplicate, and fill gaps where possible.
Respond in {{language}}.`,
    language
  );

  const filesBlock = fileSummaries
    .map(({ fileName, summary }) => `--- FILE: ${fileName} ---\n${JSON.stringify(summary)}`)
    .join('\n\n');

  const user = `Merge the following file summaries into a single project understanding.

FILE SUMMARIES:
${filesBlock}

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
}`;

  return { system, user };
}
