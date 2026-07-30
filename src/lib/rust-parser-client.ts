/**
 * Rust DNA Parser Client
 * Calls the Rust microservice for 10-20x faster file parsing
 */

export interface RustParseResult {
  success: true;
  original_genetic_data: Record<string, {
    chromosome: string;
    position: number;
    genotype: string;
    original_rsid: string;
  }>;
  valid_variants: number;
  data_lines_count: number;
  file_format: string;
  parse_time_ms: number;
}

export interface RustParseError {
  success: false;
  error: string;
}

const RUST_PARSER_URL = process.env.RUST_PARSER_URL || 'http://127.0.0.1:3003';

/**
 * Parse DNA file using Rust parser (10-20x faster than Node.js)
 * Falls back to Node.js parser if Rust service is unavailable
 */
export async function parseWithRust(
  fileContent: string
): Promise<RustParseResult | RustParseError> {
  try {
    console.log(`[Rust Parser] Sending ${(fileContent.length / 1024 / 1024).toFixed(2)} MB to Rust parser...`);
    
    const response = await fetch(`${RUST_PARSER_URL}/parse`, {
      method: 'POST',
      body: fileContent,
      headers: {
        'Content-Type': 'text/plain',
      },
      // 60 second timeout
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Rust Parser] HTTP error: ${response.status} - ${errorText}`);
      
      return {
        success: false,
        error: `Rust parser returned error: ${response.status}`,
      };
    }

    const result = await response.json();
    
    console.log(
      `[Rust Parser] ✅ Parsed ${result.valid_variants?.toLocaleString()} variants in ${result.parse_time_ms}ms ` +
      `(${Math.round(result.valid_variants / (result.parse_time_ms / 1000)).toLocaleString()} variants/sec)`
    );
    
    return result;
    
  } catch (error: any) {
    console.error('[Rust Parser] Error:', error.message);
    
    // Return error for fallback
    return {
      success: false,
      error: error.message || 'Rust parser connection failed',
    };
  }
}

/**
 * Check if Rust parser is available
 */
export async function isRustParserAvailable(): Promise<boolean> {
  try {
    const response = await fetch(`${RUST_PARSER_URL}/parse`, {
      method: 'POST',
      body: 'rsid\tchromosome\tposition\tgenotype\nrs1\t1\t100\tAA',
      headers: { 'Content-Type': 'text/plain' },
      signal: AbortSignal.timeout(2000), // 2 second timeout for health check
    });
    
    return response.ok;
  } catch {
    return false;
  }
}
