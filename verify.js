import 'dotenv/config';
import pg from 'pg';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const { rows } = await db.query('SELECT count(*) FROM posts_embeddings');
console.log('posts_embeddings rows:', rows[0].count);
await db.end();
