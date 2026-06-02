import { config } from '../gateway/config.js';
import * as claude from './claudeClient.js';
import * as ollama from './ollamaClient.js';

/**
 * Routes a chat request to Claude or Ollama based on LLM_PROVIDER env var.
 * Both clients now return the same normalised { content, stop_reason } shape.
 *
 * @param {object}   opts
 * @param {string}   opts.systemPrompt
 * @param {object[]} opts.messages
 * @param {object[]} [opts.tools]
 * @returns {Promise<{content: object[], stop_reason: string}>}
 */
export async function chat(opts) {
  if (config.llmProvider === 'ollama') {
    console.log('[llm-router] Using Ollama');
    // ollamaClient.chat() already returns the normalised { content, stop_reason } shape
    return ollama.chat(opts);
  }

  console.log('[llm-router] Using Claude');
  return claude.chat(opts);
}

export { extractText, extractToolUses } from './claudeClient.js';
