import { MockProvider } from './mock-provider';
import { OpenAIProvider } from './openai-provider';
import type { AICompleteParams, AIProvider } from './types';

export function createAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER ?? 'mock';
  switch (provider) {
    case 'mock':
      return new MockProvider();
    case 'openai':
      return new OpenAIProvider();
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}

/** Retries a completion call with linear backoff (docs/tasks/.../prompt-design.md §8). */
export async function aiComplete(provider: AIProvider, params: AICompleteParams, maxRetries = 2): Promise<string> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await provider.complete(params);
    } catch (err) {
      if (attempt === maxRetries) throw err;
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 1000 * (attempt + 1));
      await promise;
    }
  }
  throw new Error('unreachable');
}

/** Parses an AI JSON response defensively: direct parse, markdown code fence, or first {...} block. */
export function parseAIJson<T = unknown>(raw: string): T {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // fall through
  }
  const codeMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeMatch) {
    try {
      return JSON.parse(codeMatch[1].trim()) as T;
    } catch {
      // fall through
    }
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as T;
  }
  throw new Error('Failed to parse AI response as JSON');
}
