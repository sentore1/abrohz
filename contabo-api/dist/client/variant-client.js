"use strict";
/**
 * 4DNA → Contabo API Client
 *
 * Drop this file into the existing 4DNA project at:
 * src/lib/variant-client.ts
 *
 * Then in src/app/api/analyze-dna/route.ts, replace the
 * ClinVar/dbSNP verification block with a call to this client.
 *
 * When CONTABO_API_URL is not set, falls back to the original
 * ClinVar/dbSNP API behavior — so nothing breaks locally.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkContaboHealth = exports.lookupVariantsBatch = exports.analyzeWithContabo = void 0;
const CONTABO_API_URL = process.env.CONTABO_API_URL || '';
const CONTABO_API_KEY = process.env.CONTABO_API_KEY || '';
/**
 * Send variants to Contabo API for analysis.
 * Returns null if Contabo is not configured (falls back to existing behavior).
 */
async function analyzeWithContabo(variants, clientId) {
    // If Contabo API is not configured, return null → use existing ClinVar/dbSNP flow
    if (!CONTABO_API_URL) {
        console.log('[ContaboClient] CONTABO_API_URL not set — using fallback analysis');
        return null;
    }
    if (variants.length === 0)
        return null;
    try {
        console.log(`[ContaboClient] Sending ${variants.length} variants to Contabo API...`);
        const start = Date.now();
        const response = await fetch(`${CONTABO_API_URL}/api/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': CONTABO_API_KEY,
            },
            body: JSON.stringify({ variants, client_id: clientId }),
            // 5 minute timeout for very large files
            signal: AbortSignal.timeout(300000),
        });
        if (!response.ok) {
            const err = await response.text();
            console.error(`[ContaboClient] API error ${response.status}: ${err}`);
            return null; // Fall back to existing behavior
        }
        const data = await response.json();
        console.log(`[ContaboClient] Done in ${Date.now() - start}ms — ` +
            `${data.stats.found_in_db} from DB (${data.stats.coverage_pct}% coverage), ` +
            `${data.stats.analyzed_by_groq} from Groq AI`);
        return data;
    }
    catch (err) {
        console.error('[ContaboClient] Request failed:', err.message);
        return null; // Fall back gracefully
    }
}
exports.analyzeWithContabo = analyzeWithContabo;
/**
 * Quick batch lookup — just checks the DB, no AI analysis
 * Useful for fast pre-screening
 */
async function lookupVariantsBatch(rsids) {
    if (!CONTABO_API_URL || rsids.length === 0)
        return null;
    try {
        const response = await fetch(`${CONTABO_API_URL}/api/variants/batch`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': CONTABO_API_KEY,
            },
            body: JSON.stringify({ rsids }),
        });
        if (!response.ok)
            return null;
        return await response.json();
    }
    catch {
        return null;
    }
}
exports.lookupVariantsBatch = lookupVariantsBatch;
/**
 * Check if Contabo API is available and healthy
 */
async function checkContaboHealth() {
    if (!CONTABO_API_URL)
        return null;
    try {
        const response = await fetch(`${CONTABO_API_URL}/api/health`, {
            signal: AbortSignal.timeout(5000),
        });
        if (!response.ok)
            return null;
        const data = await response.json();
        return {
            available: data.status === 'ok',
            variants_in_db: data.capacity?.variants_in_db || 0,
            ai_cache_size: data.capacity?.ai_cache_size || 0,
        };
    }
    catch {
        return null;
    }
}
exports.checkContaboHealth = checkContaboHealth;
//# sourceMappingURL=variant-client.js.map