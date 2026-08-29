import type { OutputLanguage } from '../types';

const LANGUAGE_NAMES: Record<OutputLanguage, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  ja: '日本語',
};

export const SYSTEM_CONTEXT = `You are an expert software estimation analyst for VTI Corporation,
an IT outsourcing company based in Hanoi, Vietnam.

You analyze Request for Proposal (RFP) documents and create detailed
software development estimates following VTI's estimation methodology.

Your output must be:
- Structured and parseable as JSON where specified
- Conservative with assumptions — flag missing information
- Follow the exact output format requested
- Respond in {{language}}`;

/** Fills the shared system context template with the requested output language (docs/.../prompt-design.md §0, §10). */
export function withLanguage(template: string, language: OutputLanguage = 'en'): string {
  return template.replaceAll('{{language}}', LANGUAGE_NAMES[language] ?? LANGUAGE_NAMES.en);
}
