import 'dotenv/config';
const PORT = process.env.PORT || 3000;
const QUESTIONS = [
  'how do I cache API responses?',
  'why is my postgres query slow?',
  'best way to handle rate limits',
  'what is connection pooling?',
  'how to set a TTL in Redis',
];
for (const q of QUESTIONS) {
  const url = `http://localhost:${PORT}/search?q=${encodeURIComponent(q)}&limit=3`;
  const res = await fetch(url);
  const body = await res.json();
  const col = process.env.EMBEDDING_VERSION === 'v2' ? 'embedding_v2' : 'embedding';
  console.log('[' + col + '] Q:', q.slice(0,40));
  console.log('  Top result:', body.results[0]?.text?.slice(0,60) || 'none');
  console.log('  Latency:', body.latencyMs + 'ms');
}
