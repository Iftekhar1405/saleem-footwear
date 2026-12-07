/**
 * Ordering unit: customers buy in sets, and 1 set is always 6 pairs
 * ("Pair of 6"). Product.price is per pair; the backend prices a cart line
 * as price x 6 x sets.
 */
export const PAIRS_PER_SET = 6;
export const SET_LABEL = "Pair of 6";

export const pairsForSets = (sets) => (Number(sets) || 0) * PAIRS_PER_SET;
export const setPrice = (pairPrice) => (Number(pairPrice) || 0) * PAIRS_PER_SET;

export const formatINR = (n) =>
  `₹${(Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** "2 × Pair of 6 (12 pairs)" */
export const formatSets = (sets) => {
  const n = Number(sets) || 0;
  return `${n} × ${SET_LABEL} (${pairsForSets(n)} pairs)`;
};
