import 'dotenv/config';

/**
 * Loads, validates and exports all configuration from environment variables.
 * Throws on startup if any required variable is missing.
 */

function require_env(key) {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

function optional_env(key, fallback) {
  return process.env[key] ?? fallback;
}

export const config = {
  // Gateway
  port: parseInt(optional_env('PORT', '18789'), 10),
  apiSecretKey: require_env('API_SECRET_KEY'),

  // LLM
  llmProvider: optional_env('LLM_PROVIDER', 'claude'),
  claudeModel: optional_env('CLAUDE_MODEL', 'claude-3-5-sonnet-latest'),
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',

  // Ollama
  ollamaBaseUrl: optional_env('OLLAMA_BASE_URL', 'http://localhost:11434'),
  ollamaModel: optional_env('OLLAMA_MODEL', 'qwen2.5:7b'),
  ollamaEmbedModel: optional_env('OLLAMA_EMBED_MODEL', 'nomic-embed-text'),

  // Telegram
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN ?? '',

  // ChromaDB
  chromaHost: optional_env('CHROMA_HOST', 'localhost'),
  chromaPort: parseInt(optional_env('CHROMA_PORT', '8000'), 10),

  // Agent
  agentWorkspace: optional_env('AGENT_WORKSPACE', './agent_workspace'),
  shellAllowlist: optional_env('SHELL_ALLOWLIST', 'ls,pwd,echo,cat,node').split(','),
};

// Validate critical keys based on selected provider
if (config.llmProvider === 'claude' && !config.anthropicApiKey) {
  throw new Error('ANTHROPIC_API_KEY is required when LLM_PROVIDER=claude');
}

if (config.llmProvider === 'ollama' && !config.ollamaBaseUrl) {
  throw new Error('OLLAMA_BASE_URL is required when LLM_PROVIDER=ollama');
}

console.log(`[config] LLM provider: ${config.llmProvider} | Port: ${config.port}`);
