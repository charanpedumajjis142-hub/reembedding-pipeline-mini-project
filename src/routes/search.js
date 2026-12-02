
import express from 'express';
import { db } from '../infra.js';
import { embed } from '../embed.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const limit = Math.min(Number(req.query.limit) || 10, 50);

    if (!q) {
      return res.status(400).json({ error: 'q is required' });
    }

    const t0 = performance.now();

    // Select the embedding column using the feature flag.
    // Only trusted column names are allowed.
    const searchCol =
      process.env.EMBEDDING_VERSION === 'v2'
        ? 'embedding_v2'
        : 'embedding';

    // Create an embedding for the search query.
    const queryVec = await embed(q);

    // Post text is stored in the posts table,
    // so join it with posts_embeddings.
    const { rows } = await db.query(
      `SELECT
         pe.id,
         p.text,
         1 - (pe.${searchCol} <=> $1::vector) AS similarity
       FROM posts_embeddings pe
       JOIN posts p ON p.id = pe.post_id
       WHERE pe.${searchCol} IS NOT NULL
       ORDER BY pe.${searchCol} <=> $1::vector
       LIMIT $2`,
      [JSON.stringify(queryVec), limit]
    );

    res.json({
      results: rows,
      latencyMs: Math.round(performance.now() - t0)
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

export default router;
