import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { config } from '../../gateway/config.js';
import { clearSession } from '../../memory/session.js';
import { ingestFile } from '../../rag/ingestion.js';
import { formatForTelegram } from './formatter.js';

const INTERNAL_URL = `http://localhost:${config.port}`;
const HEADERS = { 'x-api-key': config.apiSecretKey, 'Content-Type': 'application/json' };

/**
 * Registers all Telegram command and message handlers on the bot instance.
 * @param {import('node-telegram-bot-api')} bot
 */
export function registerHandlers(bot) {
  // /start
  bot.onText(/\/start/, (msg) => {
    const name = msg.from?.first_name ?? 'there';
    bot.sendMessage(
      msg.chat.id,
      `👋 Hey ${name}! I'm your RAG assistant.\n\nI can answer questions from your knowledge base, browse the web, run code, and more.\n\nSend me a message to get started, or use /ingest to add a document.`
    );
  });

  // /clear
  bot.onText(/\/clear/, (msg) => {
    const sessionId = String(msg.chat.id);
    clearSession(sessionId);
    bot.sendMessage(msg.chat.id, '🧹 Your conversation history has been cleared.');
  });

  // /ingest — user sends the command, then the bot waits for a file
  bot.onText(/\/ingest/, (msg) => {
    bot.sendMessage(
      msg.chat.id,
      '📎 Please send the file you want to add to the knowledge base (PDF, TXT, MD, or DOCX).'
    );
  });

  // Handle document uploads
  bot.on('document', async (msg) => {
    const chatId = msg.chat.id;
    const doc = msg.document;

    if (!doc) return;

    const ALLOWED_EXTS = ['.pdf', '.txt', '.md', '.docx'];
    const ext = path.extname(doc.file_name ?? '').toLowerCase();

    // Reject unsupported types before even downloading
    if (!ALLOWED_EXTS.includes(ext)) {
      await bot.sendMessage(
        chatId,
        `⚠️ I can only ingest text documents\\.\n\nSupported formats: PDF, TXT, MD, DOCX\n\nYou sent: \`${ext || 'unknown'}\``,
        { parse_mode: 'MarkdownV2' }
      );
      return;
    }

    try {
      await bot.sendMessage(chatId, `⏳ Ingesting *${doc.file_name}*...`, { parse_mode: 'Markdown' });

      const fileLink = await bot.getFileLink(doc.file_id);
      const tempPath = path.join('uploads', `tg_${doc.file_id}_${doc.file_name}`);

      // Download the file
      const response = await axios.get(fileLink, { responseType: 'stream' });
      const writer = fs.createWriteStream(tempPath);
      await new Promise((resolve, reject) => {
        response.data.pipe(writer);
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      const result = await ingestFile(tempPath, { source: doc.file_name, via: 'telegram' });
      await bot.sendMessage(
        chatId,
        `✅ *${doc.file_name}* ingested — ${result.count} chunks added to your knowledge base.`,
        { parse_mode: 'Markdown' }
      );
    } catch (err) {
      console.error('[telegram] Ingest error:', err);
      await bot.sendMessage(chatId, `❌ Failed to ingest file: ${err.message}`);
    }
  });

  // Handle photo / sticker / video — unsupported, reply gracefully
  bot.on('photo', (msg) => {
    bot.sendMessage(
      msg.chat.id,
      '🖼️ I can only process text messages for now. If you want to add a document to my knowledge base, use /ingest and send a PDF, TXT, MD, or DOCX file.'
    );
  });

  bot.on('sticker', (msg) => {
    bot.sendMessage(msg.chat.id, '😄 Nice sticker! I only understand text though.');
  });

  // Handle plain text messages → call /chat
  bot.on('message', async (msg) => {
    // Skip commands, file uploads, photos and any message without text
    if (msg.text?.startsWith('/') || msg.document || msg.photo || msg.sticker || !msg.text) return;

    const chatId = msg.chat.id;
    const sessionId = String(chatId);

    try {
      // Show typing indicator
      bot.sendChatAction(chatId, 'typing');

      const { data } = await axios.post(
        `${INTERNAL_URL}/chat`,
        { message: msg.text, session_id: sessionId },
        { headers: HEADERS, timeout: 60_000 }
      );

      const formatted = formatForTelegram(data.reply);
      await bot.sendMessage(chatId, formatted, { parse_mode: 'MarkdownV2' });
    } catch (err) {
      console.error('[telegram] Chat error:', err);
      await bot.sendMessage(chatId, `❌ Something went wrong: ${err.message}`);
    }
  });

  console.log('[telegram] Handlers registered.');
}
