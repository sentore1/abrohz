/**
 * Fisher's Exact Test (one-tailed, over-representation)
 * and Benjamini-Hochberg FDR correction.
 *
 * No external dependencies — pure TypeScript.
 *
 * The 2×2 contingency table for pathway enrichment:
 *
 *                  In pathway   Not in pathway   Total
 *  DE genes (sig)      k            n-k             n   ← query set
 *  Non-DE genes      K-k          N-K-(n-k)       N-n
 *  Total               K            N-K             N   ← background
 *
 *  N = background universe size (total tested genes)
 *  K = genes in the pathway that are also in the universe
 *  n = number of DE (significant) query genes
 *  k = overlap: DE genes that are also in the pathway
 */

// ─────────────────────────────────────────────────────────────
// Log-factorial cache for speed
// ─────────────────────────────────────────────────────────────

const _logFacCache: number[] = [0];

function logFac(n: number): number {
  if (n < 0) return Infinity;
  if (n < _logFacCache.length) return _logFacCache[n];
  // Fill cache up to n
  for (let i = _logFacCache.length; i <= n; i++) {
    _logFacCache[i] = _logFacCache[i - 1] + Math.log(i);
  }
  return _logFacCache[n];
}

// ─────────────────────────────────────────────────────────────
// Log hypergeometric PMF: P(X = k) for HyperGeometric(N, K, n)
// ─────────────────────────────────────────────────────────────

function logHypergeomPmf(k: number, N: number, K: number, n: number): number {
  // P(X=k) = C(K,k)*C(N-K,n-k) / C(N,n)
  return (
    logFac(K) - logFac(k) - logFac(K - k) +
    logFac(N - K) - logFac(n - k) - logFac(N - K - (n - k)) -
    (logFac(N) - logFac(n) - logFac(N - n))
  );
}

// ─────────────────────────────────────────────────────────────
// One-tailed Fisher's exact p-value: P(X >= k)
// ─────────────────────────────────────────────────────────────

export function fisherExactPvalue(
  k: number,  // overlap
  N: number,  // universe size
  K: number,  // pathway size (in universe)
  n: number,  // query set size
): number {
  // Clamp to valid range
  const kMin = Math.max(0, n + K - N);
  const kMax = Math.min(n, K);
  if (k < kMin || k > kMax) return 1;

  // Sum P(X >= k) using log-space to avoid underflow
  let logPsum = -Infinity;
  for (let i = k; i <= kMax; i++) {
    const logP = logHypergeomPmf(i, N, K, n);
    // log-sum-exp trick
    if (logP > logPsum) {
      logPsum = logP + Math.log1p(Math.exp(logPsum - logP));
    } else {
      logPsum = logPsum + Math.log1p(Math.exp(logP - logPsum));
    }
  }

  return Math.min(1, Math.exp(logPsum));
}

// ─────────────────────────────────────────────────────────────
// Benjamini-Hochberg FDR correction
// ─────────────────────────────────────────────────────────────

export interface BHInput {
  id:      string;
  pvalue:  number;
}

export interface BHOutput extends BHInput {
  padj: number;
  rank: number;
}

export function bhCorrection(items: BHInput[]): BHOutput[] {
  const m = items.length;
  if (m === 0) return [];

  // Sort by p-value ascending, track original order
  const sorted = items
    .map((item, i) => ({ ...item, origIdx: i }))
    .sort((a, b) => a.pvalue - b.pvalue);

  // BH formula: padj[i] = p[i] * m / rank[i], applied from largest to smallest
  const padjs = new Array<number>(m);
  let minSoFar = 1;

  for (let i = m - 1; i >= 0; i--) {
    const rank = i + 1; // 1-indexed
    const bh   = sorted[i].pvalue * (m / rank);
    minSoFar   = Math.min(minSoFar, bh);
    padjs[i]   = minSoFar;
  }

  return sorted.map((item, i) => ({
    id:     item.id,
    pvalue: item.pvalue,
    padj:   Math.min(1, padjs[i]),
    rank:   i + 1,
  }));
}
