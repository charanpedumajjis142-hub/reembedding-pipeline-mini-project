
import 'dotenv/config';
import pg from 'pg';
import Redis from 'ioredis';
import { createHash } from 'node:crypto';
import { pipeline } from '@xenova/transformers';
import OpenAI from 'openai';

for (const key of ['DATABASE_URL', 'REDIS_URL']) {
  if (!process.env[key]) {
    throw new Error('Missing ' + key + ' in .env');
  }
}

// Local model: 384-dimensional embeddings.
// No OpenAI API key is required for embedding.
export const embeddingModel =
  process.env.EMBEDDING_MODEL || 'Xenova/all-MiniLM-L6-v2';

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});

export const redis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 1
});

// Keep OpenAI available for other features that may use chat.
// It is optional for local embedding/backfill.
export const llm = process.env.OPENAI_API_KEY &&
  process.env.OPENAI_API_KEY !== 'replace-me'
    ? new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
        timeout: 30000,
        maxRetries: 1
      })
    : null;

redis.on('error', error => {
  console.error('Redis error:', error.message);
});

// Load the local embedding model once, then reuse it.
let extractorPromise;

async function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = pipeline(
      'feature-extraction',
      embeddingModel
    );
  }

  return extractorPromise;
}

/**
 * Embed text using the local Transformers.js model.
 * Redis cache is checked first.
 */
export async function rawEmbed(text) {
  const cacheKey =
    'emb:' +
    embeddingModel +
    ':' +
    createHash('sha256').update(text).digest('hex');

  let cached;

  try {
    cached = await redis.get(cacheKey);
  } catch {
    // Continue with local model if Redis is unavailable.
  }

  if (cached) {
    return JSON.parse(cached);
  }

  const extractor = await getExtractor();

  const output = await extractor(text, {
    pooling: 'mean',
    normalize: true
  });

  const vector = output.tolist()[0];

  try {
    await redis.set(cacheKey, JSON.stringify(vector));
  } catch {
    // Embedding still works if Redis cache write fails.
  }

  return vector;
}
