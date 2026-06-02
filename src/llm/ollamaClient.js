import axios from 'axios';
import { config } from '../gateway/config.js';

// ── Format converters ─────────────────────────────────────────────────────────

/**
 * Converts our internal tool definitions (Claude-style input_schema)
 * to Ollama's function-calling format.
 */
function toOllamaTools(tools) {
  return tools.map(t => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema,
    },
  }));
}

/**
 * Converts our internal messages (which may contain Claude-style content blocks
 * like tool_use / tool_result arrays) to Ollama's flat message format.
 */
function toOllamaMessages(systemPrompt, messages) {
  const result = [{ role: 'system', content: systemPrompt }];

  for (const msg of messages) {
    if (!Array.isArray(msg.content)) {
      // Plain string message — pass through as-is
      result.push(msg);
      continue;
    }

    const toolResults = msg.content.filter(b => b.type === 'tool_result');
    const toolUses    = msg.content.filter(b => b.type === 'tool_use');
    const textBlocks  = msg.content.filter(b => b.type === 'text');

    if (toolResults.length > 0) {
      // Claude tool_result blocks → Ollama role:tool messages
      for (const tr of toolResults) {
        result.push({ role: 'tool', content: String(tr.content) });
      }
    } else if (toolUses.length > 0) {
      // Assistant message that contains tool_use blocks → Ollama tool_calls
      result.push({
        role: 'assistant',
        content: textBlocks.map(b => b.text).join('') || '',
        tool_calls: toolUses.map(tu => ({
          function: { name: tu.name, arguments: tu.input },
        })),
      });
    } else {
      // Only text blocks
      result.push({ role: msg.role, content: textBlocks.map(b => b.text).join('') });
    }
  }

  return result;
}

/**
 * Normalises an Ollama response message into our internal format
 * (same shape as a Claude response) so the rest of the code is provider-agnostic.
 */
function normalizeOllamaResponse(ollamaMessage) {
  const content = [];

  if (ollamaMessage.content) {
    content.push({ type: 'text', text: ollamaMessage.content });
  }

  if (Array.isArray(ollamaMessage.tool_calls) && ollamaMessage.tool_calls.length > 0) {
    for (const tc of ollamaMessage.tool_calls) {
      const args = tc.function.arguments;
      content.push({
        type: 'tool_use',
        // Generate a stable ID for the executor to reference back
        id: `ollama-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: tc.function.name,
        input: typeof args === 'string' ? JSON.parse(args) : args,
      });
    }
  }

  return {
    content,
    stop_reason: ollamaMessage.tool_calls?.length ? 'tool_use' : 'end_turn',
  };
}

// ── Main chat function ────────────────────────────────────────────────────────

/**
 * Sends a chat request to Ollama, with optional tool/function calling.
 * Returns a normalised response object (same shape as Claude's) so callers
 * can use extractText() / extractToolUses() without knowing the provider.
 *
 * @param {object}   opts
 * @param {string}   opts.systemPrompt
 * @param {object[]} opts.messages
 * @param {object[]} [opts.tools]     - Tool definitions in Claude input_schema format.
 * @returns {Promise<{content: object[], stop_reason: string}>}
 */
export async function chat({ systemPrompt, messages, tools = [] }) {
  const ollamaMessages = toOllamaMessages(systemPrompt, messages);

  const payload = {
    model: config.ollamaModel,
    stream: false,
    messages: ollamaMessages,
    ...(tools.length > 0 && { tools: toOllamaTools(tools) }),
  };

  const response = await axios.post(
    `${config.ollamaBaseUrl}/api/chat`,
    payload,
    { timeout: 120_000 }
  );

  const message = response.data?.message;
  if (!message) {
    throw new Error('[ollama] Empty response from Ollama /api/chat');
  }

  return normalizeOllamaResponse(message);
}
