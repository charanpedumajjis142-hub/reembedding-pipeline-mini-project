import { db, embeddingModel } from './infra.js';
import { embed } from './embed.js';

const BATCH = 50;
const JOB   = 're-embed-v2';

async function runBackfill() {
  // TODO 1: Read last_id from job_progress WHERE job_name = JOB.
  //         If no row exists, use 0.
  let lastId = 0; // replace this

  console.log('Starting from id:', lastId);

  while (true) {
    // TODO 2: Fetch BATCH rows WHERE id > lastId AND embedding_v2 IS NULL ORDER BY id LIMIT BATCH.
    //         If rows is empty, log 'Backfill complete.' and break.
    const rows = []; // replace this

    if (rows.length === 0) { console.log('Backfill complete.'); break; }

    for (const row of rows) {
      const vector = await embed(row.text);
      await db.query(
        'UPDATE posts_embeddings SET embedding_v2 = $1 WHERE id = $2',
        [JSON.stringify(vector), row.id]
      );
      lastId = row.id;
    }

    // TODO 3: Save lastId to job_progress using INSERT ... ON CONFLICT (job_name) DO UPDATE.
    //         This is the checkpoint. If the job is killed and restarted, it continues from here.

    console.log('Batch done. Last id:', lastId);

    // TODO 4: Add a 200ms pause here to avoid hitting rate limits.
  }

  await db.end();
}

runBackfill().catch(e => { console.error(e.message); process.exit(1); });
