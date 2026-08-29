import type { OutputLanguage } from '../types';
import { withLanguage } from './language';

export interface FileSummary {
  documentType: 'rfp' | 'attachment' | 'technical_spec' | 'rate_card' | 'other';
  overview: string;
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  technicalStack: string[];
  integrations: string[];
  scopeItems: string[];
  outOfScopeItems: string[];
  constraints: string[];
  assumptions: string[];
  timeline: string | null;
  roles: string[];
  risks: string[];
  missingInformation: string[];
  language: OutputLanguage;
}

/** docs/tasks/ai-bidding-estimation-platform/prompt-design.md §1. */
export function buildFileSummaryPrompt(documentText: string, language: OutputLanguage) {
  const system = withLanguage(
    `You are an RFP document analyzer. Your role is to read a single document
and extract structured information about a software development project.
Respond in {{language}}.`,
    language
  );

  const user = `Analyze the following document and extract key information.

DOCUMENT CONTENT:
---
${documentText}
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

Only include items you can identify. Use empty arrays for things you cannot determine.`;

  return { system, user };
}
