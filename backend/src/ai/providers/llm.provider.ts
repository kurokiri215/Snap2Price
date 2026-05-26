import {
  filterConditionsSchema,
  productAttributesSchema,
  suggestionCardSchema,
  type FilterConditions,
  type Product,
  type ProductAttributes,
  type SuggestionCard
} from '../../schemas/product.js';
import { filterParsingPrompt, suggestionPrompt, visionRecognitionPrompt } from '../prompts.js';
import { buildProductStats } from '../../services/productStats.service.js';
import type { AIProvider } from './types.js';

export interface LocalLLMProviderConfig {
  apiFormat: 'openai-compatible' | 'volcengine-ark' | 'ollama';
  baseUrl: string;
  apiKey?: string;
  model: string;
}

interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

export class LocalLLMProvider implements AIProvider {
  readonly name = 'llm';

  constructor(private readonly config: LocalLLMProviderConfig) {}

  async recognizeProduct(image: string): Promise<ProductAttributes> {
    const json = await this.chatJson([
      { role: 'system', content: visionRecognitionPrompt.system },
      { role: 'user', content: visionRecognitionPrompt.user }
    ], image);

    return productAttributesSchema.parse(normalizeProductAttributes(json));
  }

  async parseFilterQuery(query: string): Promise<FilterConditions> {
    const json = await this.chatJson([
      { role: 'system', content: filterParsingPrompt.system },
      { role: 'user', content: query }
    ]);

    return filterConditionsSchema.parse(json);
  }

  async generateSuggestions(products: Product[]): Promise<SuggestionCard[]> {
    const stats = buildProductStats(products);
    const sampleProducts = products.slice(0, 20).map((product) => ({
      platform: product.platform,
      title: product.title,
      price: product.price,
      sales: product.sales,
      rating: product.rating,
      storeType: product.store.type
    }));

    const json = await this.chatJson([
      { role: 'system', content: suggestionPrompt.system },
      { role: 'user', content: JSON.stringify({ stats, products: sampleProducts }) }
    ]);

    const suggestions = Array.isArray(json)
      ? json
      : (json as { suggestions?: unknown[] }).suggestions ?? [];

    return suggestionCardSchema.array().parse(suggestions).slice(0, 5);
  }

  private async chatJson(messages: ChatMessage[], image?: string): Promise<unknown> {
    const response = await fetch(resolveChatUrl(this.config), {
      method: 'POST',
      headers: buildHeaders(this.config),
      body: JSON.stringify(buildPayload(this.config, messages, image))
    });

    if (!response.ok) {
      throw new Error(
        `LLM request failed with ${response.status}: ${await readErrorBody(response)}`
      );
    }

    const payload = await response.json();
    const content = extractContent(payload);
    if (!content) {
      throw new Error('LLM response did not include message content');
    }

    return JSON.parse(stripCodeFence(content));
  }
}

function stripCodeFence(value: string): string {
  return value.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
}

async function readErrorBody(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) return response.statusText;
  return text.length > 500 ? `${text.slice(0, 500)}...` : text;
}

function resolveChatUrl(config: LocalLLMProviderConfig): string {
  const normalized = config.baseUrl.replace(/\/$/, '');
  if (config.apiFormat === 'ollama') {
    return normalized.endsWith('/api/chat') ? normalized : `${normalized}/api/chat`;
  }

  return normalized.endsWith('/chat/completions')
    ? normalized
    : `${normalized}/chat/completions`;
}

function buildHeaders(config: LocalLLMProviderConfig): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {})
  };
}

function buildPayload(
  config: LocalLLMProviderConfig,
  messages: ChatMessage[],
  image?: string
): Record<string, unknown> {
  if (config.apiFormat === 'ollama') {
    return {
      model: config.model,
      messages: messages.map((message) => ({
        ...message,
        ...(image && message.role === 'user' ? { images: [stripDataUrl(image)] } : {})
      })),
      stream: false,
      format: 'json',
      options: { temperature: 0.2 }
    };
  }

  const openAiMessages = messages.map((message) => {
    if (!image || message.role !== 'user') return message;

    return {
      role: message.role,
      content: [
        { type: 'text', text: message.content },
        {
          type: 'image_url',
          image_url: {
            url: image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`
          }
        }
      ]
    };
  });

  return {
    model: config.model,
    messages: openAiMessages,
    temperature: 0.2,
    ...(config.apiFormat === 'openai-compatible'
      ? { response_format: { type: 'json_object' } }
      : {})
  };
}

function extractContent(payload: unknown): string | undefined {
  const value = payload as {
    choices?: Array<{ message?: { content?: string } }>;
    message?: { content?: string };
  };

  return value.choices?.[0]?.message?.content ?? value.message?.content;
}

function stripDataUrl(image: string): string {
  return image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
}

function normalizeProductAttributes(value: unknown): unknown {
  const data = value as Record<string, unknown>;
  if (!data || typeof data !== 'object') return value;

  return {
    ...data,
    price_range: normalizePriceRange(data.price_range),
    keywords: normalizeKeywords(data.keywords)
  };
}

function normalizePriceRange(value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'object') {
    return value;
  }

  const text = String(value);
  const numbers = [...text.matchAll(/\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
  if (numbers.length === 0) return null;
  if (numbers.length === 1) return { min: 0, max: numbers[0] };
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}

function normalizeKeywords(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];

  return String(value)
    .split(/[,，、\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}
