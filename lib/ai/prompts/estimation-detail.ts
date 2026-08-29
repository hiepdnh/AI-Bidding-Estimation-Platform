import type { OutputLanguage } from '../types';
import type { MergedUnderstanding } from './merge-summaries';
import { withLanguage } from './language';

export interface EstimationDetailDraftItem {
  functionName: string;
  subFunction: string;
  rc: string;
  note1: string;
  complexityLevel: 'Very Simple' | 'Simple' | 'Normal' | 'Complex' | 'Very Complex';
  complexityRationale: string;
  specificAdjustedRate: number;
  note2: string;
  confidenceScore: number;
  reviewFlag: boolean;
  reviewReason: string;
  riskLevel: 'low' | 'medium' | 'high';
}

/** docs/tasks/ai-bidding-estimation-platform/prompt-design.md §4. */
export function buildEstimationDetailPrompt(understanding: MergedUnderstanding, language: OutputLanguage) {
  const system = withLanguage(
    `You are an expert software estimator. You break down software projects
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

Respond in {{language}}.`,
    language
  );

  const user = `Based on the project scope below, create a detailed estimation breakdown.

PROJECT SCOPE:
${understanding.inScope.join('\n')}

PROJECT REQUIREMENTS:
${understanding.functionalRequirements.join('\n')}

TECHNICAL CONTEXT:
${understanding.technicalStack.join(', ')}
${understanding.integrations.join(', ')}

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
- Group related functions together (they will be sorted by index in UI)`;

  return { system, user };
}
