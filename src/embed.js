
import { rawEmbed, embeddingModel, db } from './infra.js';

/**
 * Embed text and log the estimated cost.
 * Token count is approximate: text length divided by 4.
 */
export async function embed(text) {
  const vector = await rawEmbed(text);

  const tokenEstimate = Math.ceil(text.length / 4);
  const dollarCost = (tokenEstimate / 1_000_000) * 0.02;

  // Cost logging is non-fatal: a logging error should not stop embedding.
  await db.query(
    `INSERT INTO embedding_costs
       (model_version, text_length, token_estimate, dollar_cost)
     VALUES ($1, $2, $3, $4)`,
    [embeddingModel, text.length, tokenEstimate, dollarCost]
  ).catch(error => {
    console.error('Cost log failed (non-fatal):', error.message);
  });

  return vector;
}
