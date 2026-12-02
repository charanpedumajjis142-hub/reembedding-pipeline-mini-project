import express from 'express';
import { db } from '../infra.js';
import { embed } from '../embed.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const q = (req.query.q || '').trim();
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  if (!q) return res.status(400).json({ error: 'q is required' });

  const t0 = performance.now();

  // TODO: Choose which column to query based on process.env.EMBEDDING_VERSION.
  //   If EMBEDDING_VERSION === 'v2', use 'embedding_v2'.
  //   Otherwise, use 'embedding'.
  //   Name the variable: searchCol
  const searchCol = 'embedding'; // replace this with the feature flag check

  const queryVec = await embed(q);
  const { rows } = await db.query(
    `SELECT id, text, 1 - (${searchCol} <=> $1::vector) AS similarity
     FROM posts_embeddings
     ORDER BY ${searchCol} <=> $1::vector
     LIMIT $2`,
    [JSON.stringify(queryVec), limit]
  );

  res.json({ results: rows, latencyMs: Math.round(performance.now() - t0) });
});

export default router;
