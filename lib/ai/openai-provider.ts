import OpenAI from 'openai';

import type { AICompleteParams, AIProvider } from './types';

export class OpenAIProvider implements AIProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor() {
    const apiKey = process.env.AI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'AI_API_KEY is not set. Configure it in .env.local, or set AI_PROVIDER=mock for offline dev.'
      );
    }
    this.client = new OpenAI({ apiKey });
    this.model = process.env.AI_MODEL ?? 'gpt-4o';
  }

  async complete({ systemPrompt, userPrompt, responseFormat, temperature }: AICompleteParams): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      temperature: temperature ?? 0.3,
      response_format: responseFormat === 'json' ? { type: 'json_object' } : undefined,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });
    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('AI provider returned an empty response');
    return content;
  }
}
