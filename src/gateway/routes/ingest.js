import { Router } from 'express';
import upload from '../upload.js';
import { ingestFile } from '../../rag/ingestion.js';
import { readFileSync, unlinkSync, statSync } from 'fs';
import path from 'path';


const router = Router();

// File types that go through the RAG ingestion pipeline (chunked + embedded)
const RAG_TYPES = new Set(['.pdf', '.txt', '.md', '.docx']);

// File types that are read directly as text and returned as a summary
const PLAIN_TEXT_TYPES = new Set([
  '.csv', '.json', '.js', '.ts', '.jsx', '.tsx',
  '.py', '.c', '.cpp', '.h', '.java', '.rs',
  '.html', '.css', '.xml', '.yaml', '.yml', '.sh', '.ps1',
  '.log', '.ini', '.toml', '.env',
]);

// Image types — return metadata only (no vision model required)
const IMAGE_TYPES = new Set(['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg']);

/**
 * POST /ingest
 * Accepts any file. RAG types are chunked and embedded into ChromaDB.
 * Code/CSV/plain types are read and returned as a text summary for immediate use.
 * Images return file metadata.
 */
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Use field name "file".' });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const ext = path.extname(originalName).toLowerCase();

    // ── RAG ingestion (PDF, DOCX, TXT, MD) ──────────────────────────────────
    if (RAG_TYPES.has(ext)) {
      console.log(`[ingest] RAG pipeline: ${originalName}`);
      const result = await ingestFile(filePath, { source: originalName });
      return res.json({
        type: 'ingested',
        success: true,
        chunks_upserted: result.count,
        source: originalName,
        message: `${result.count} chunks added to knowledge base. You can now ask questions about this document.`,
      });
    }

    // ── Plain text / code files ──────────────────────────────────────────────
    if (PLAIN_TEXT_TYPES.has(ext)) {
      console.log(`[ingest] Reading as text: ${originalName}`);
      let content;
      try {
        content = readFileSync(filePath, 'utf-8');
      } catch {
        content = readFileSync(filePath, 'latin1'); // fallback encoding
      }
      unlinkSync(filePath);

      const preview = content.length > 12_000
        ? content.slice(0, 12_000) + `\n\n... [truncated — ${content.length} total chars]`
        : content;

      return res.json({
        type: 'text',
        success: true,
        source: originalName,
        content: preview,
        lines: content.split('\n').length,
        size_kb: (content.length / 1024).toFixed(1),
        message: `File read successfully (${(content.length / 1024).toFixed(1)} KB, ${content.split('\n').length} lines).`,
      });
    }

    // ── Images — metadata only ────────────────────────────────────────────────
    if (IMAGE_TYPES.has(ext)) {
      const { size } = statSync(filePath);
      unlinkSync(filePath);
      return res.json({
        type: 'image',
        success: true,
        source: originalName,
        size_kb: (size / 1024).toFixed(1),
        message: `Image received (${(size / 1024).toFixed(1)} KB). Note: image content understanding requires a vision model. Currently only metadata is available.`,
      });
    }

    // ── Unsupported ──────────────────────────────────────────────────────────
    unlinkSync(filePath);
    const allSupported = [...RAG_TYPES, ...PLAIN_TEXT_TYPES, ...IMAGE_TYPES].join(', ');
    return res.status(400).json({
      error: `Unsupported file type: ${ext}`,
      supported: allSupported,
    });

  } catch (err) {
    next(err);
  }
});

export default router;
