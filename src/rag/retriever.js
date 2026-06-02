import { embed } from './embeddings.js';
import { querySimilar } from './vectorstore.js';

const TOP_K = 5;
const SCORE_THRESHOLD = 0.75; // cosine distance — lower = more similar

/**
 * Retrieves the most relevant document chunks for a given query.
 * Filters out chunks with a cosine distance above SCORE_THRESHOLD.
 *
 * @param {string} query - The user's question.
 * @returns {Promise<Array<{ text: string, metadata: object, score: number }>>}
 */
export async function retrieve(query) {
  const queryEmbedding = await embed(query);
  const results = await querySimilar(queryEmbedding, TOP_K);

  const documents = results.documents?.[0] ?? [];
  const metadatas = results.metadatas?.[0] ?? [];
  const distances = results.distances?.[0] ?? [];

  const filtered = documents
    .map((text, i) => ({
      text,
      metadata: metadatas[i] ?? {},
      score: distances[i],
    }))
    .filter(chunk => chunk.score <= SCORE_THRESHOLD && chunk.text);

  console.log(`[retriever] ${filtered.length}/${documents.length} chunks passed threshold (≤${SCORE_THRESHOLD})`);
  return filtered;
}
