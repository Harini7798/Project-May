import { ChromaClient } from 'chromadb';
import { config } from '../gateway/config.js';

const client = new ChromaClient({
  host: config.chromaHost,
  port: config.chromaPort,
});

/** @type {import('chromadb').Collection | null} */
let collection = null;

const COLLECTION_NAME = 'knowledge_base';

/**
 * Initialises (or retrieves) the ChromaDB collection.
 * Must be called once on server startup.
 * @returns {Promise<import('chromadb').Collection>}
 */
export async function initCollection() {
  collection = await client.getOrCreateCollection({
    name: COLLECTION_NAME,
    metadata: { 'hnsw:space': 'cosine' },
    embeddingFunction: null,
  });
  console.log(`[vectorstore] Collection "${COLLECTION_NAME}" ready.`);
  return collection;
}

/**
 * Returns the active collection, throwing if not yet initialised.
 * @returns {import('chromadb').Collection}
 */
export function getCollection() {
  if (!collection) {
    throw new Error('[vectorstore] Collection not initialised. Call initCollection() first.');
  }
  return collection;
}

/**
 * Upserts document chunks with their embeddings into ChromaDB.
 * @param {string[]} ids - Unique IDs for each chunk.
 * @param {number[][]} embeddings - Embedding vectors.
 * @param {string[]} documents - The chunk texts.
 * @param {object[]} metadatas - Metadata for each chunk.
 */
export async function upsertChunks(ids, embeddings, documents, metadatas) {
  const col = getCollection();
  await col.upsert({ ids, embeddings, documents, metadatas });
  console.log(`[vectorstore] Upserted ${ids.length} chunks.`);
}

/**
 * Queries ChromaDB for the most similar chunks to a given embedding.
 * @param {number[]} queryEmbedding - The query vector.
 * @param {number} nResults - Number of results to return.
 * @returns {Promise<import('chromadb').QueryResponse>}
 */
export async function querySimilar(queryEmbedding, nResults = 5) {
  const col = getCollection();
  return col.query({
    queryEmbeddings: [queryEmbedding],
    nResults,
    include: ['documents', 'metadatas', 'distances'],
  });
}
