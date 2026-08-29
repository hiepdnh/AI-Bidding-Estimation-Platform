export type OutputLanguage = 'vi' | 'en' | 'ja';

export interface AICompleteParams {
  systemPrompt: string;
  userPrompt: string;
  responseFormat?: 'text' | 'json';
  temperature?: number;
}

/** Provider-agnostic AI adapter. Implementations must never leak vendor SDK types past `complete()`. */
export interface AIProvider {
  complete(params: AICompleteParams): Promise<string>;
}
