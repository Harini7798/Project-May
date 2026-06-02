import Anthropic from '@anthropic-ai/sdk';
import { config } from '../gateway/config.js';

const client = new Anthropic({ apiKey: config.anthropicApiKey });

const MAX_RETRIES = 4;
const BASE_DELAY_MS = 1000;

/**
 * Sends a chat completion request to Claude with exponential backoff on rate limits.
 *
 * @param {object} opts
 * @param {string} opts.systemPrompt - The system message.
 * @param {Array<{role: string, content: string}>} opts.messages - Conversation history.
 * @param {object[]} [opts.tools] - Optional Claude tool definitions.
 * @param {boolean} [opts.stream] - Whether to stream the response.
 * @returns {Promise<string|import('@anthropic-ai/sdk').Stream>} Response text or stream.
 */
export async function chat({ systemPrompt, messages, tools = [], stream = false }) {
  let attempt = 0;

  while (attempt <= MAX_RETRIES) {
    try {
      const params = {
        model: config.claudeModel,
        max_tokens: 4096,
        system: systemPrompt,
        messages,
        ...(tools.length > 0 && { tools }),
      };

      if (stream) {
        return client.messages.stream(params);
      }

      const response = await client.messages.create(params);
      return response;
    } catch (err) {
      const isRateLimit = err?.status === 429;
      if (isRateLimit && attempt < MAX_RETRIES) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt);
        console.warn(`[claude] Rate limited — retrying in ${delay}ms (attempt ${attempt + 1})`);
        await new Promise(r => setTimeout(r, delay));
        attempt++;
      } else {
        throw err;
      }
    }
  }
}

/**
 * Extracts plain text from a Claude API response object.
 * @param {import('@anthropic-ai/sdk').Message} response
 * @returns {string}
 */
export function extractText(response) {
  return response.content
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('');
}

/**
 * Extracts tool_use blocks from a Claude API response.
 * @param {import('@anthropic-ai/sdk').Message} response
 * @returns {Array<{id: string, name: string, input: object}>}
 */
export function extractToolUses(response) {
  return response.content.filter(block => block.type === 'tool_use');
}
