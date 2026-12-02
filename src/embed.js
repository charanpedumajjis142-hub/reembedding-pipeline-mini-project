import { rawEmbed, embeddingModel, db } from './infra.js';

/**
 * Embed text and log the cost.
 * TODO: After a successful embedding API call (cache miss or cache hit),
 *   insert one row into embedding_costs with:
 *     model_version = embeddingModel
 *     text_length   = text.length
 *     token_estimate = Math.ceil(text.length / 4)   (rough estimate, not exact)
 *     dollar_cost    = (token_estimate / 1_000_000) * 0.02
 * Note: this is an estimate. Exact counts require the model's tokenizer.
 */
export async function embed(text) {
  const vector = await rawEmbed(text);

  // TODO: log the cost here

  return vector;
}
