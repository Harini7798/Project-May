import { retrieve } from '../src/rag/retriever.js';
import { ingestFile } from '../src/rag/ingestion.js';
import { embed } from '../src/rag/embeddings.js';

describe('RAG Pipeline', () => {
  test('embed() returns a non-empty vector', async () => {
    // This test requires Ollama running locally — skip in CI
    if (!process.env.OLLAMA_BASE_URL) {
      console.log('Skipping embed test — OLLAMA_BASE_URL not set');
      return;
    }
    const vector = await embed('Hello world');
    expect(Array.isArray(vector)).toBe(true);
    expect(vector.length).toBeGreaterThan(0);
  });

  test('retrieve() returns an array', async () => {
    // Returns empty array when ChromaDB has no data — that is fine
    if (!process.env.CHROMA_HOST) {
      console.log('Skipping retrieve test — CHROMA_HOST not set');
      return;
    }
    const results = await retrieve('test query');
    expect(Array.isArray(results)).toBe(true);
  });
});
