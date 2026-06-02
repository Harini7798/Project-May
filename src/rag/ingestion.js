import fs from 'fs/promises';
import path from 'path';
import { createRequire } from 'module';
import { v4 as uuidv4 } from 'uuid';
import { embed } from './embeddings.js';
import { upsertChunks } from './vectorstore.js';

// Load CJS-only packages via createRequire (ESM-safe)
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');


// ── File parsers ──────────────────────────────────────────────────────────────

/**
 * Reads and parses a file based on its extension.
 * Supports .pdf, .docx, .txt, .md
 * @param {string} filePath
 * @returns {Promise<string>} Raw text content
 */
async function parseFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.pdf') {
    const buffer = await fs.readFile(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  }

  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  // .txt and .md
  return fs.readFile(filePath, 'utf-8');
}

// ── Chunking ──────────────────────────────────────────────────────────────────

const CHUNK_SIZE = 512;
const CHUNK_OVERLAP = 50;

/**
 * Splits text into overlapping chunks by word count.
 * @param {string} text
 * @returns {string[]} Array of chunk strings
 */
function chunkText(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];

  let start = 0;
  while (start < words.length) {
    const end = Math.min(start + CHUNK_SIZE, words.length);
    chunks.push(words.slice(start, end).join(' '));
    if (end === words.length) break;
    start += CHUNK_SIZE - CHUNK_OVERLAP;
  }

  return chunks;
}

// ── Main ingestion ────────────────────────────────────────────────────────────

/**
 * Parses a document, chunks it, embeds each chunk, and upserts into ChromaDB.
 * @param {string} filePath - Absolute or relative path to the file.
 * @param {object} [meta={}] - Additional metadata to store with each chunk.
 * @returns {Promise<{ count: number }>} Number of chunks upserted.
 */
export async function ingestFile(filePath, meta = {}) {
  console.log(`[ingestion] Parsing: ${filePath}`);
  const text = await parseFile(filePath);

  if (!text || text.trim().length === 0) {
    throw new Error('[ingestion] Parsed file is empty.');
  }

  const chunks = chunkText(text);
  console.log(`[ingestion] ${chunks.length} chunks from ${path.basename(filePath)}`);

  const ids = chunks.map(() => uuidv4());
  const metadatas = chunks.map((_, i) => ({ ...meta, chunk_index: i }));

  console.log('[ingestion] Embedding chunks...');
  const embeddings = await Promise.all(chunks.map(c => embed(c)));

  await upsertChunks(ids, embeddings, chunks, metadatas);
  console.log(`[ingestion] Done — ${chunks.length} chunks upserted.`);

  return { count: chunks.length };
}
