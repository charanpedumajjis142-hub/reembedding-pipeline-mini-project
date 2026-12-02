import 'dotenv/config';
import OpenAI from 'openai';
import pg from 'pg';
import Redis from 'ioredis';
import { createHash } from 'node:crypto';

for (const k of ['DATABASE_URL','REDIS_URL','OPENAI_API_KEY']) {
  if (!process.env[k]) throw new Error('Missing ' + k);
}
export const embeddingModel = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
export const db  = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1 });
export const llm = new OpenAI({ timeout: 30000, maxRetries: 1 });
redis.on('error', e => console.error('Redis error:', e.message));

/** Embed text, read from cache first, write to cache on miss. */
export async function rawEmbed(text) {
  const key = 'emb:' + embeddingModel + ':' + createHash('sha256').update(text).digest('hex');
  let hit;
  try { hit = await redis.get(key); } catch {}
  if (hit) return JSON.parse(hit);
  const res = await llm.embeddings.create({ model: embeddingModel, input: text });
  const vec = res.data[0].embedding;
  try { await redis.set(key, JSON.stringify(vec)); } catch {}
  return vec;
}
