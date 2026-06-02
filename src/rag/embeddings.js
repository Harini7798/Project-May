import axios from 'axios';
import { config } from '../gateway/config.js';

/**
 * Generates an embedding vector for the given text using Ollama.
 * @param {string} text - The text to embed.
 * @returns {Promise<number[]>} The embedding vector.
 */
export async function embed(text) {
  const response = await axios.post(`${config.ollamaBaseUrl}/api/embed`, {
    model: config.ollamaEmbedModel,
    input: text,
  });

  const embeddings = response.data.embeddings;
  if (!embeddings || embeddings.length === 0) {
    throw new Error('[embeddings] Ollama returned no embeddings');
  }

  return embeddings[0];
}

/**
 * Generates embedding vectors for an array of texts (batched).
 * @param {string[]} texts - Array of texts to embed.
 * @returns {Promise<number[][]>} Array of embedding vectors.
 */
export async function embedBatch(texts) {
  const results = await Promise.all(texts.map(t => embed(t)));
  return results;
}
