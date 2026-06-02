#!/usr/bin/env node

/**
 * CLI tool to ingest documents into the knowledge base from the command line.
 *
 * Usage:
 *   node scripts/ingest-cli.js <file-path> [file-path ...]
 *   npm run ingest -- path/to/document.pdf
 */

import path from 'path';
import { initCollection } from '../src/rag/vectorstore.js';
import { ingestFile } from '../src/rag/ingestion.js';

const files = process.argv.slice(2);

if (files.length === 0) {
  console.error('Usage: npm run ingest -- <file1> [file2] ...');
  console.error('Supported formats: PDF, TXT, MD, DOCX');
  process.exit(1);
}

async function main() {
  console.log('[ingest-cli] Connecting to ChromaDB...');
  await initCollection();

  for (const filePath of files) {
    const resolved = path.resolve(filePath);
    const source = path.basename(resolved);

    try {
      console.log(`\n[ingest-cli] Ingesting: ${source}`);
      const result = await ingestFile(resolved, { source, via: 'cli' });
      console.log(`[ingest-cli] ✅ ${source} — ${result.count} chunks added.`);
    } catch (err) {
      console.error(`[ingest-cli] ❌ Failed to ingest ${source}: ${err.message}`);
    }
  }

  console.log('\n[ingest-cli] Done.');
  process.exit(0);
}

main();
