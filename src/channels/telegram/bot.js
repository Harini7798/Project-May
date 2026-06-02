import TelegramBot from 'node-telegram-bot-api';
import { config } from '../../gateway/config.js';
import { registerHandlers } from './handlers.js';

/** @type {TelegramBot|null} */
let bot = null;

/**
 * Initialises the Telegram bot and registers all command and message handlers.
 * Uses long-polling (no webhook needed for local daemon setup).
 */
export function startBot() {
  if (!config.telegramBotToken) {
    throw new Error('[telegram] TELEGRAM_BOT_TOKEN is not set.');
  }

  bot = new TelegramBot(config.telegramBotToken, { polling: true });

  bot.setMyCommands([
    { command: 'start', description: 'Start the bot and get a greeting' },
    { command: 'clear', description: 'Clear your conversation history' },
    { command: 'ingest', description: 'Send a file to add to the knowledge base' },
  ]);

  registerHandlers(bot);

  console.log('[telegram] Bot started with long-polling.');
  return bot;
}

/**
 * Returns the active bot instance.
 * @returns {TelegramBot}
 */
export function getBot() {
  if (!bot) throw new Error('[telegram] Bot not started. Call startBot() first.');
  return bot;
}
