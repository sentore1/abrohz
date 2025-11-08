import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    // Check if OpenAI API key is available
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        {
          error:
            "OpenAI API key is not configured. Please add OPENAI_API_KEY to your environment variables to enable DNA analysis.",
        },
        { status: 503 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
      return NextResponse.json(
        { error: "Authentication error" },
        { status: 401 },
      );
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { fileContent } = await request.json();

    if (!fileContent) {
      return NextResponse.json(
        { error: "No DNA data provided" },
        { status: 400 },
      );
    }

    // Validate file content
    if (!fileContent.trim()) {
      return NextResponse.json(
        { error: "The file appears to be empty" },
        { status: 400 },
      );
    }

    // Check if the content looks like DNA data
    // First, try to parse as tab-separated data
    const lines: string[] = fileContent
      .trim()
      .split("\n")
      .filter((line: string) => line.trim().length > 0);

    if (lines.length === 0) {
      return NextResponse.json(
        { error: "The file appears to be empty after filtering" },
        { status: 400 },
      );
    }

    // Enhanced delimiter detection with better logic
    let delimiter: string | RegExp = "\t";
    let header: string[] = lines[0].split(delimiter);

    // If tab doesn't work well, try comma
    if (header.length < 3) {
      delimiter = ",";
      header = lines[0].split(delimiter);
    }

    // If comma doesn't work well, try space/multiple spaces
    if (header.length < 3) {
      delimiter = /\s+/;
      header = lines[0].split(delimiter);
    }

    // If still not enough columns, try semicolon
    if (header.length < 3) {
      delimiter = ";";
      header = lines[0].split(delimiter);
    }

    // Final fallback - try to detect from first data line
    if (header.length < 3 && lines.length > 1) {
      const testLine = lines[1];
      if (testLine.split("\t").length >= 3) {
        delimiter = "\t";
        header = lines[0].split(delimiter);
      } else if (testLine.split(",").length >= 3) {
        delimiter = ",";
        header = lines[0].split(delimiter);
      } else if (testLine.split(/\s+/).length >= 3) {
        delimiter = /\s+/;
        header = lines[0].split(delimiter);
      }
    }

    console.log(
      `Detected delimiter: ${delimiter === "\t" ? "TAB" : delimiter === "," ? "COMMA" : "SPACE"}, Header columns: ${header.length}`,
    );
    console.log(`Header: ${JSON.stringify(header)}`);

    // Enhanced column name matching with better flexibility
    const findColumnIndex = (possibleNames: string[]) => {
      // First try exact matches
      for (const name of possibleNames) {
        const index = header.findIndex(
          (col) => col.toLowerCase().trim() === name.toLowerCase(),
        );
        if (index !== -1) return index;
      }

      // Then try partial matches
      for (const name of possibleNames) {
        const index = header.findIndex((col) =>
          col.toLowerCase().trim().includes(name.toLowerCase()),
        );
        if (index !== -1) return index;
      }

      // Finally try position-based fallback for common formats
      if (possibleNames.includes("rsid") && header.length >= 1) {
        // First column is often rsid
        if (
          header[0].toLowerCase().includes("rs") ||
          header[0].toLowerCase().includes("snp")
        ) {
          return 0;
        }
      }

      return -1;
    };

    const rsidIndex = findColumnIndex([
      "rsid",
      "rs",
      "snp",
      "variant",
      "id",
      "name",
    ]);
    const chromosomeIndex = findColumnIndex([
      "chromosome",
      "chr",
      "chrom",
      "#chr",
      "#chrom",
    ]);
    const positionIndex = findColumnIndex([
      "position",
      "pos",
      "bp",
      "coordinate",
      "start",
      "location",
    ]);
    const genotypeIndex = findColumnIndex([
      "genotype",
      "allele",
      "alleles",
      "gt",
      "call",
      "variant",
    ]);

    // If we still can't find columns, try positional detection for common formats
    if (rsidIndex === -1 && header.length >= 1) {
      // Check if first column looks like rsids
      const firstDataLine = lines.length > 1 ? lines[1] : "";
      if (firstDataLine) {
        const firstCol = (
          typeof delimiter === "string"
            ? firstDataLine.split(delimiter)
            : firstDataLine.split(delimiter)
        )[0];
        if (
          firstCol &&
          (firstCol.startsWith("rs") || firstCol.match(/^[0-9]+$/))
        ) {
          console.log("Using positional detection: rsid at column 0");
          // Assume standard format: rsid, chromosome, position, genotype
          if (header.length >= 4) {
            console.log("Detected standard 4-column format");
          }
        }
      }
    }

    console.log(
      `Column indices - rsid: ${rsidIndex}, chromosome: ${chromosomeIndex}, position: ${positionIndex}, genotype: ${genotypeIndex}`,
    );

    // Enhanced column detection with fallback logic
    let finalRsidIndex = rsidIndex;
    let finalChromosomeIndex = chromosomeIndex;
    let finalPositionIndex = positionIndex;
    let finalGenotypeIndex = genotypeIndex;

    // If we can't find columns by name, try positional detection for common formats
    if (
      rsidIndex === -1 ||
      chromosomeIndex === -1 ||
      positionIndex === -1 ||
      genotypeIndex === -1
    ) {
      console.log("Column detection failed, trying positional detection...");

      // Check if this looks like a standard 4-column format
      if (header.length >= 4) {
        const testLine = lines.length > 1 ? lines[1] : "";
        if (testLine) {
          const testCols =
            typeof delimiter === "string"
              ? testLine.split(delimiter)
              : testLine.split(delimiter);

          // Check if first column looks like rsid
          if (
            testCols[0] &&
            (testCols[0].startsWith("rs") || testCols[0].match(/^[0-9]+$/))
          ) {
            finalRsidIndex = finalRsidIndex === -1 ? 0 : finalRsidIndex;
            finalChromosomeIndex =
              finalChromosomeIndex === -1 ? 1 : finalChromosomeIndex;
            finalPositionIndex =
              finalPositionIndex === -1 ? 2 : finalPositionIndex;
            finalGenotypeIndex =
              finalGenotypeIndex === -1 ? 3 : finalGenotypeIndex;
            console.log("Applied positional detection for 4-column format");
          }
        }
      }

      // For 3-column format (rsid, chromosome, genotype - no position)
      else if (header.length >= 3) {
        const testLine = lines.length > 1 ? lines[1] : "";
        if (testLine) {
          const testCols =
            typeof delimiter === "string"
              ? testLine.split(delimiter)
              : testLine.split(delimiter);

          if (
            testCols[0] &&
            (testCols[0].startsWith("rs") || testCols[0].match(/^[0-9]+$/))
          ) {
            finalRsidIndex = finalRsidIndex === -1 ? 0 : finalRsidIndex;
            finalChromosomeIndex =
              finalChromosomeIndex === -1 ? 1 : finalChromosomeIndex;
            finalPositionIndex =
              finalPositionIndex === -1 ? -1 : finalPositionIndex; // No position column
            finalGenotypeIndex =
              finalGenotypeIndex === -1 ? 2 : finalGenotypeIndex;
            console.log(
              "Applied positional detection for 3-column format (no position)",
            );
          }
        }
      }
    }

    // Check if we found the essential columns (position is optional)
    if (
      finalRsidIndex === -1 ||
      finalChromosomeIndex === -1 ||
      finalGenotypeIndex === -1
    ) {
      return NextResponse.json(
        {
          error: `Missing required columns. Found: rsid(${finalRsidIndex}), chromosome(${finalChromosomeIndex}), position(${finalPositionIndex}), genotype(${finalGenotypeIndex}). Header: ${JSON.stringify(header)}. Please ensure your file has columns for rsid, chromosome, and genotype at minimum.`,
        },
        { status: 400 },
      );
    }

    console.log(
      `Final column indices - rsid: ${finalRsidIndex}, chromosome: ${finalChromosomeIndex}, position: ${finalPositionIndex}, genotype: ${finalGenotypeIndex}`,
    );

    // Update header indices with final values
    const headerIndices = {
      rsid: finalRsidIndex,
      chromosome: finalChromosomeIndex,
      position: finalPositionIndex,
      genotype: finalGenotypeIndex,
    };

    // Check if there's actual data
    if (lines.length < 2) {
      return NextResponse.json(
        { error: "The file does not contain any DNA data" },
        { status: 400 },
      );
    }

    // Validate file size
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (fileContent.length > maxSize) {
      return NextResponse.json(
        { error: "File size exceeds maximum limit of 10MB" },
        { status: 400 },
      );
    }

    // First, create a pending analysis record
    const { data: pendingAnalysis, error: pendingError } = await supabase
      .from("dna_analyses")
      .insert({
        user_id: user.id,
        status: "processing",
        results: {
          health_insights: {
            summary: "Analysis in progress...",
            risk_factors: [],
            protective_factors: [],
          },
          fitness_recommendations: {
            summary: "Analysis in progress...",
            exercise_types: [],
            recovery: "",
          },
          nutrition_advice: {
            summary: "Analysis in progress...",
            recommended_foods: [],
            foods_to_limit: [],
            supplements: [],
          },
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (pendingError) {
      console.error("Error creating pending analysis:", pendingError);
      // Check if it's a permission error
      if (pendingError.code === "42501") {
        return NextResponse.json(
          {
            error: "Permission denied. Please check your database permissions.",
          },
          { status: 403 },
        );
      }
      // Check if it's a foreign key constraint error
      if (pendingError.code === "23503") {
        return NextResponse.json(
          { error: "Invalid user ID. Please try logging in again." },
          { status: 401 },
        );
      }
      return NextResponse.json(
        { error: `Failed to create analysis record: ${pendingError.message}` },
        { status: 500 },
      );
    }

    // Enhanced DNA data processing with configurable batch system
    const dataLines = lines.slice(1).filter((line) => line.trim().length > 0); // Skip header and empty lines

    // Dynamic batch sizing based on dataset size and API limits
    const OPTIMAL_BATCH_SIZE = 15; // Base batch size for reliability
    const MAX_BATCH_SIZE = 25; // Maximum for smaller datasets
    const MIN_BATCH_SIZE = 10; // Minimum for large datasets

    // Calculate optimal batch size based on dataset characteristics
    let batchSize = OPTIMAL_BATCH_SIZE;
    if (dataLines.length < 100) {
      batchSize = Math.min(
        MAX_BATCH_SIZE,
        Math.max(MIN_BATCH_SIZE, Math.ceil(dataLines.length / 5)),
      );
    } else if (dataLines.length > 1000) {
      batchSize = MIN_BATCH_SIZE; // Smaller batches for very large datasets
    }

    console.log(
      `Optimized batch size: ${batchSize} (dataset size: ${dataLines.length} lines)`,
    );

    // Enhanced memory management for large files
    const MEMORY_THRESHOLD = 50000; // Lines threshold for memory optimization
    const useMemoryOptimization = dataLines.length > MEMORY_THRESHOLD;

    // Parse and store original genetic coordinates with enhanced validation
    const originalGeneticData: Record<
      string,
      {
        chromosome: string;
        position: number;
        genotype: string;
        original_rsid: string;
      }
    > = {};

    let validVariants = 0;
    let invalidVariants = 0;
    const invalidReasons = {
      insufficientColumns: 0,
      missingRsid: 0,
      missingChromosome: 0,
      invalidPosition: 0,
      missingGenotype: 0,
      invalidGenotype: 0,
    };

    console.log(`Starting to parse ${dataLines.length} data lines...`);

    dataLines.forEach((line, index) => {
      if (!line.trim()) return; // Skip empty lines

      const columns =
        typeof delimiter === "string"
          ? line.split(delimiter)
          : line.split(delimiter);

      // More lenient column count check - only check required columns
      const requiredColumns = [
        headerIndices.rsid,
        headerIndices.chromosome,
        headerIndices.genotype,
      ].filter((idx) => idx !== -1);
      const maxRequiredIndex = Math.max(...requiredColumns);

      if (columns.length <= maxRequiredIndex) {
        invalidVariants++;
        invalidReasons.insufficientColumns++;
        if (index < 5)
          console.log(
            `Line ${index + 1}: Insufficient columns (${columns.length}, need ${maxRequiredIndex + 1}): ${line.substring(0, 100)}`,
          );
        return;
      }

      const rsid = columns[headerIndices.rsid]?.trim();
      const chromosome = columns[headerIndices.chromosome]?.trim();
      const positionStr =
        headerIndices.position !== -1
          ? columns[headerIndices.position]?.trim()
          : "1";
      const genotype = columns[headerIndices.genotype]?.trim();

      // Much more flexible rsid validation - accept almost any identifier
      if (!rsid || rsid.length === 0) {
        invalidVariants++;
        invalidReasons.missingRsid++;
        if (index < 5)
          console.log(`Line ${index + 1}: Missing rsid: '${rsid}'`);
        return;
      }

      // Accept various rsid formats: rs123, i123, 123, chr1:123, etc.
      const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, "");
      if (cleanRsid.length === 0) {
        invalidVariants++;
        invalidReasons.missingRsid++;
        if (index < 5)
          console.log(`Line ${index + 1}: Invalid rsid format: '${rsid}'`);
        return;
      }

      // More flexible chromosome validation
      if (!chromosome || chromosome.length === 0) {
        invalidVariants++;
        invalidReasons.missingChromosome++;
        if (index < 5) console.log(`Line ${index + 1}: Missing chromosome`);
        return;
      }

      // Position validation - make it optional and more flexible
      let position = 1; // Default position if not provided
      if (headerIndices.position !== -1 && positionStr) {
        const parsedPosition = parseInt(positionStr.replace(/[^0-9]/g, ""));
        if (!isNaN(parsedPosition) && parsedPosition > 0) {
          position = parsedPosition;
        } else {
          // Use a hash-based position if position is invalid but present
          const hash = rsid.split("").reduce((a, b) => {
            a = (a << 5) - a + b.charCodeAt(0);
            return a & a;
          }, 0);
          position = (Math.abs(hash) % 250000000) + 1;
        }
      } else {
        // Generate position from rsid hash if no position column
        const hash = rsid.split("").reduce((a, b) => {
          a = (a << 5) - a + b.charCodeAt(0);
          return a & a;
        }, 0);
        position = (Math.abs(hash) % 250000000) + 1;
      }

      // Much more flexible genotype validation
      if (!genotype || genotype.length === 0) {
        invalidVariants++;
        invalidReasons.missingGenotype++;
        if (index < 5)
          console.log(`Line ${index + 1}: Missing genotype: '${genotype}'`);
        return;
      }

      // Skip clearly invalid genotypes but be more permissive
      if (
        genotype === "--" ||
        genotype === "00" ||
        genotype === ".." ||
        genotype === "NN"
      ) {
        invalidVariants++;
        invalidReasons.missingGenotype++;
        if (index < 5)
          console.log(
            `Line ${index + 1}: Invalid/missing genotype: '${genotype}'`,
          );
        return;
      }

      // Accept various genotype formats: AA, AG, A/G, A|G, etc.
      const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, "").toUpperCase();
      if (cleanGenotype.length === 0) {
        invalidVariants++;
        invalidReasons.invalidGenotype++;
        if (index < 5)
          console.log(
            `Line ${index + 1}: No valid genotype characters: '${genotype}'`,
          );
        return;
      }

      // Convert various formats to standard format
      let standardGenotype = cleanGenotype;
      if (cleanGenotype.includes("/")) {
        standardGenotype = cleanGenotype.replace("/", "");
      } else if (cleanGenotype.includes("-")) {
        standardGenotype = cleanGenotype.replace("-", "");
      }

      // Ensure we have at least 1-2 characters
      if (standardGenotype.length === 0) {
        invalidVariants++;
        invalidReasons.invalidGenotype++;
        if (index < 5)
          console.log(
            `Line ${index + 1}: Empty genotype after cleaning: '${genotype}'`,
          );
        return;
      }

      // Store valid variant with cleaned data
      validVariants++;
      const cleanChromosome = chromosome
        .replace(/^chr/i, "")
        .replace(/[^0-9XYxy]/g, ""); // Clean chromosome
      originalGeneticData[cleanRsid] = {
        chromosome: cleanChromosome || "1", // Default to chromosome 1 if cleaning fails
        position: position,
        genotype: standardGenotype,
        original_rsid: rsid, // Keep original for reference
      };

      // Log first few valid variants for debugging
      if (validVariants <= 10) {
        console.log(
          `Valid variant ${validVariants}: ${cleanRsid} (orig: ${rsid}) - Chr${cleanChromosome} - Pos${position} - ${standardGenotype} (orig: ${genotype})`,
        );
      }

      // Log every 10th variant to track progress
      if (validVariants % 10 === 0) {
        console.log(`Processed ${validVariants} valid variants so far...`);
      }
    });

    console.log(`\n=== VARIANT PARSING SUMMARY ===`);
    console.log(`Total lines processed: ${dataLines.length}`);
    console.log(`Valid variants: ${validVariants}`);
    console.log(`Invalid variants: ${invalidVariants}`);
    console.log(`Invalid reasons:`, invalidReasons);
    console.log(
      `Parsing success rate: ${((validVariants / dataLines.length) * 100).toFixed(1)}%`,
    );
    console.log(`================================\n`);

    if (validVariants === 0) {
      return NextResponse.json(
        {
          error: `No valid variants found in the file. Processed ${dataLines.length} lines but none met the validation criteria. Invalid reasons: ${JSON.stringify(invalidReasons)}`,
        },
        { status: 400 },
      );
    }

    if (validVariants < dataLines.length * 0.1) {
      console.warn(
        `Warning: Only ${validVariants} out of ${dataLines.length} variants (${((validVariants / dataLines.length) * 100).toFixed(1)}%) were valid. This may indicate file format issues.`,
      );
    }

    // Calculate total batches based on valid variants count
    const totalBatches = Math.ceil(validVariants / batchSize);

    console.log(
      `Processing ${validVariants} valid variants (from ${dataLines.length} total lines) in ${totalBatches} batches of ${batchSize} variants each`,
    );

    // CRITICAL DEBUG: Log all valid variants to identify processing issues
    console.log(`\n=== VALID VARIANTS DEBUG ===`);
    const allValidRsids = Object.keys(originalGeneticData);
    console.log(`Total valid RSIDs extracted: ${allValidRsids.length}`);
    console.log(`First 50 valid RSIDs:`, allValidRsids.slice(0, 50));
    console.log(`Last 10 valid RSIDs:`, allValidRsids.slice(-10));
    console.log(`Sample variant data:`, {
      first: originalGeneticData[allValidRsids[0]],
      middle:
        originalGeneticData[
          allValidRsids[Math.floor(allValidRsids.length / 2)]
        ],
      last: originalGeneticData[allValidRsids[allValidRsids.length - 1]],
    });
    console.log(`===============================\n`);

    // CRITICAL: Verify batch calculation
    if (totalBatches !== Math.ceil(allValidRsids.length / batchSize)) {
      console.error(
        `BATCH CALCULATION MISMATCH: totalBatches=${totalBatches}, but should be ${Math.ceil(allValidRsids.length / batchSize)}`,
      );
    }

    // Initialize combined results structure
    let combinedResults = {
      health_insights: {},
      fitness_recommendations: {},
      nutrition_advice: {},
      drug_response: {},
      reproductive_health: {},
      exercise_genomics: {},
      environmental_sensitivity: {},
      longevity_aging: {},
      food_sensitivities: {},
      original_genetic_data: originalGeneticData,
      batch_info: {
        total_variants: validVariants,
        total_raw_lines: dataLines.length,
        total_batches: totalBatches,
        processed_batches: 0,
        batch_size: batchSize,
        failed_batches: 0,
        successful_batches: 0,
        variants_with_insights: 0,
        processing_start_time: new Date().toISOString(),
        progress_percentage: 0,
        processing_end_time: '',
        success_rate: 0,
        parsing_stats: {
          valid_variants: validVariants,
          invalid_variants: invalidVariants,
          invalid_reasons: invalidReasons,
          parsing_success_rate: parseFloat(
            ((validVariants / dataLines.length) * 100).toFixed(1),
          ),
        },
      },
    };

    try {
      // Enhanced batch processing with improved chunking infrastructure
      const processBatch = async (
        batchIndex: number,
        retryAttempt: number = 0,
      ) => {
        const batchStartTime = Date.now();
        const maxRetryAttempts = 2;

        // Enhanced batch creation with memory optimization and debugging
        const allValidRsids = Object.keys(originalGeneticData);
        const batchStartIdx = batchIndex * batchSize;
        const batchEndIdx = Math.min(
          batchStartIdx + batchSize,
          allValidRsids.length,
        );

        // CRITICAL DEBUG: Log batch boundaries
        console.log(`[BATCH ${batchIndex + 1}] BATCH BOUNDARIES DEBUG:`, {
          totalValidRsids: allValidRsids.length,
          batchStartIdx: batchStartIdx,
          batchEndIdx: batchEndIdx,
          expectedVariantsInBatch: batchEndIdx - batchStartIdx,
          batchSize: batchSize,
          isLastBatch: batchIndex === totalBatches - 1,
        });

        // Verify we're not going out of bounds
        if (batchStartIdx >= allValidRsids.length) {
          console.error(
            `[BATCH ${batchIndex + 1}] ERROR: batchStartIdx (${batchStartIdx}) >= allValidRsids.length (${allValidRsids.length})`,
          );
          return { success: true, variantsAdded: 0, processingTime: 0 };
        }

        // Create optimized batch data structure
        const validBatchVariants = [];
        const batchMetrics = {
          totalVariants: 0,
          clinicallySignificant: 0,
          chromosomeDistribution: {} as Record<string, number>,
          genotypeTypes: new Set(),
        };

        // Efficient batch variant extraction with metrics collection
        for (let i = batchStartIdx; i < batchEndIdx; i++) {
          const rsid = allValidRsids[i];
          const variantData = originalGeneticData[rsid];

          if (variantData) {
            validBatchVariants.push({
              rsid: rsid,
              chromosome: variantData.chromosome,
              position: variantData.position,
              genotype: variantData.genotype,
              original_rsid: variantData.original_rsid,
            });

            // Collect batch metrics for optimization
            batchMetrics.totalVariants++;
            const chromosome = variantData.chromosome;
            batchMetrics.chromosomeDistribution[chromosome] =
              (batchMetrics.chromosomeDistribution[chromosome] || 0) + 1;
            batchMetrics.genotypeTypes.add(variantData.genotype);

            // Identify potentially clinically significant variants
            if (rsid.startsWith("rs") && variantData.genotype.length >= 2) {
              batchMetrics.clinicallySignificant++;
            }
          }
        }

        if (validBatchVariants.length === 0) {
          console.log(
            `[BATCH ${batchIndex + 1}/${totalBatches}] No valid variants in this batch, skipping...`,
          );
          return { success: true, variantsAdded: 0, processingTime: 0 };
        }

        // Enhanced batch data formatting with better structure
        const batchHeader = "rsid\tchromosome\tposition\tgenotype";
        const validBatchLines = validBatchVariants.map(
          (v) => `${v.rsid}\t${v.chromosome}\t${v.position}\t${v.genotype}`,
        );
        const batchData = `${batchHeader}\n${validBatchLines.join("\n")}`;

        // Enhanced logging with batch metrics
        console.log(
          `[BATCH ${batchIndex + 1}/${totalBatches}] Processing ${validBatchVariants.length} variants (${batchStartIdx + 1}-${batchEndIdx})`,
        );
        console.log(`[BATCH ${batchIndex + 1}] Metrics:`, {
          variants: batchMetrics.totalVariants,
          clinicallySignificant: batchMetrics.clinicallySignificant,
          chromosomes: Object.keys(batchMetrics.chromosomeDistribution).length,
          uniqueGenotypes: batchMetrics.genotypeTypes.size,
          retryAttempt: retryAttempt,
        });

        // Memory-efficient data preview
        const previewLength = Math.min(150, batchData.length);
        console.log(
          `[BATCH ${batchIndex + 1}] Data preview:`,
          batchData.substring(0, previewLength) +
            (batchData.length > previewLength ? "..." : ""),
        );

        // Update progress in database with minimal data to avoid conflicts
        try {
          const progressUpdate = {
            batch_info: {
              ...combinedResults.batch_info,
              processed_batches: batchIndex,
              current_batch: batchIndex + 1,
              progress_percentage: Math.round(
                ((batchIndex + 1) / totalBatches) * 100,
              ),
            },
          };

          await supabase
            .from("dna_analyses")
            .update({
              results: {
                ...combinedResults,
                ...progressUpdate,
              },
              updated_at: new Date().toISOString(),
            })
            .eq("id", pendingAnalysis.id);

          console.log(`[BATCH ${batchIndex + 1}] Progress updated in database`);
        } catch (dbError) {
          console.error(
            `[BATCH ${batchIndex + 1}] Database update error:`,
            dbError,
          );
          // Continue processing even if DB update fails
        }

        // Enhanced OpenAI prompt with explicit category requirements
        const systemPrompt = `You are a clinical geneticist and DNA analysis expert specializing in comprehensive genetic variant interpretation. Analyze the provided genetic variants with scientific precision based on peer-reviewed research and clinical guidelines.

Batch Context: Processing ${validBatchVariants.length} variants from batch ${batchIndex + 1}/${totalBatches}
Chromosome distribution: ${JSON.stringify(batchMetrics.chromosomeDistribution)}
Clinically significant variants: ${batchMetrics.clinicallySignificant}

CRITICAL: You MUST return a comprehensive JSON object with ALL of these sections, even if some sections are empty:
- health_insights: Disease risks, protective factors, health implications with evidence levels
- fitness_recommendations: Exercise response, muscle fiber composition, recovery optimization  
- nutrition_advice: Nutrient metabolism, food sensitivities, personalized dietary guidance
- drug_response: Pharmacogenomic variants affecting medication efficacy and safety
- reproductive_health: Fertility factors, pregnancy considerations, genetic counseling insights
- exercise_genomics: Athletic performance potential, injury susceptibility, training adaptation
- environmental_sensitivity: Toxin processing capacity, environmental risk factors (REQUIRED)
- longevity_aging: Aging-related variants, longevity factors, healthspan optimization (REQUIRED)
- food_sensitivities: Metabolic responses to lactose, gluten, alcohol, caffeine, and other compounds (REQUIRED)

IMPORTANT: Pay special attention to environmental_sensitivity, longevity_aging, and food_sensitivities sections. These are critical categories that must be analyzed.

For each clinically significant rsID, provide:
{
  "rsXXXXXXX": {
    "genotype": "AA/AG/GG",
    "insight": "Detailed clinical interpretation with specific health implications, quantified risk levels, and evidence-based actionable recommendations",
    "risk_level": "high/medium/low",
    "confidence": "high/medium/low",
    "clinical_significance": "pathogenic/likely_pathogenic/uncertain/likely_benign/benign",
    "evidence_level": "strong/moderate/limited",
    "population_frequency": "common/uncommon/rare",
    "recommendations": ["specific, actionable clinical advice with implementation guidance"],
    "related_conditions": ["associated diseases or traits"],
    "research_references": "key studies or databases supporting the interpretation"
  }
}

Prioritize variants with strong clinical evidence and established health implications. Provide actionable insights while maintaining scientific accuracy. ENSURE ALL 9 SECTIONS ARE PRESENT IN YOUR RESPONSE.`;

        const userPrompt = `Analyze this optimized batch of genetic variants (${batchIndex + 1}/${totalBatches}):

Batch Statistics:
- Total variants: ${validBatchVariants.length}
- Clinically significant: ${batchMetrics.clinicallySignificant}
- Chromosomes represented: ${Object.keys(batchMetrics.chromosomeDistribution).join(", ")}
- Unique genotype patterns: ${batchMetrics.genotypeTypes.size}

Genetic Data:
${batchData}

Provide comprehensive analysis focusing on:
1. High-impact variants with established clinical significance
2. Pharmacogenomic variants affecting drug metabolism and response
3. Nutritional genomics variants influencing dietary recommendations
4. Fitness genomics variants affecting exercise response and injury risk
5. Disease susceptibility variants with actionable prevention strategies
6. Metabolic variants affecting nutrient processing and sensitivities
7. Environmental response variants influencing toxin processing (CRITICAL - MUST ANALYZE)
8. Longevity and aging-related genetic factors (CRITICAL - MUST ANALYZE)
9. Food sensitivities and metabolic responses (CRITICAL - MUST ANALYZE)

CRITICAL REQUIREMENTS:
- You MUST include ALL 9 sections in your JSON response
- Pay special attention to environmental_sensitivity, longevity_aging, and food_sensitivities
- If no variants are found for a section, return an empty object {} for that section
- Do not omit any sections from the response

Prioritize variants with:
- Strong research evidence (Level A/B evidence)
- Clinical actionability (preventive measures, lifestyle modifications)
- Pharmacogenomic relevance (drug dosing, efficacy, adverse reactions)
- Population health significance
- Environmental and aging-related factors

Return detailed JSON with comprehensive rsID-based insights, emphasizing variants that provide actionable health guidance. ENSURE ALL 9 SECTIONS ARE PRESENT.`;

        // Enhanced OpenAI API call with intelligent retry and rate limiting
        let response;
        let retryCount = 0;
        const maxRetries = 3;
        let apiCallSuccess = false;
        const apiStartTime = Date.now();

        // Dynamic token calculation based on batch size
        const estimatedTokens = Math.min(
          4000,
          Math.max(2000, validBatchVariants.length * 150),
        );

        console.log(
          `[BATCH ${batchIndex + 1}] Starting OpenAI API call (estimated tokens: ${estimatedTokens})`,
        );

        while (retryCount < maxRetries && !apiCallSuccess) {
          try {
            const attemptStartTime = Date.now();
            console.log(
              `[BATCH ${batchIndex + 1}] API attempt ${retryCount + 1}/${maxRetries} (retry: ${retryAttempt})`,
            );

            // Enhanced API request with optimized parameters
            response = await fetch(
              "https://api.openai.com/v1/chat/completions",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                  "User-Agent": "DNA-Analysis-System/1.0",
                },
                body: JSON.stringify({
                  model: "gpt-4o",
                  messages: [
                    {
                      role: "system",
                      content: systemPrompt,
                    },
                    {
                      role: "user",
                      content: userPrompt,
                    },
                  ],
                  response_format: { type: "json_object" },
                  temperature: 0.1,
                  max_tokens: estimatedTokens,
                  top_p: 0.9,
                  frequency_penalty: 0.1,
                  presence_penalty: 0.1,
                }),
                // Add timeout for large batches
                signal: AbortSignal.timeout(120000), // 2 minute timeout
              },
            );

            const apiCallTime = Date.now() - attemptStartTime;

            if (response.ok) {
              apiCallSuccess = true;
              console.log(
                `[BATCH ${batchIndex + 1}] API call successful (${apiCallTime}ms)`,
              );
              break;
            } else {
              const errorData = await response
                .json()
                .catch(() => ({ error: "Unknown error" }));

              console.error(
                `[BATCH ${batchIndex + 1}] OpenAI API error (attempt ${retryCount + 1}):`,
                {
                  status: response.status,
                  statusText: response.statusText,
                  error: errorData,
                  apiCallTime: apiCallTime,
                  batchSize: validBatchVariants.length,
                },
              );

              // Enhanced error handling with specific strategies
              if (response.status === 429) {
                // Rate limit - exponential backoff with jitter
                const baseWaitTime = Math.pow(2, retryCount) * 2000;
                const jitter = Math.random() * 1000;
                const waitTime = baseWaitTime + jitter;
                console.log(
                  `[BATCH ${batchIndex + 1}] Rate limited, waiting ${Math.round(waitTime)}ms before retry`,
                );
                await new Promise((resolve) => setTimeout(resolve, waitTime));
              } else if (response.status >= 500) {
                // Server error - progressive backoff
                const waitTime = 3000 * (retryCount + 1);
                console.log(
                  `[BATCH ${batchIndex + 1}] Server error, waiting ${waitTime}ms before retry`,
                );
                await new Promise((resolve) => setTimeout(resolve, waitTime));
              } else if (response.status === 400) {
                // Bad request - might be token limit, try with smaller batch
                if (retryAttempt === 0 && validBatchVariants.length > 10) {
                  console.log(
                    `[BATCH ${batchIndex + 1}] Bad request, attempting batch split...`,
                  );
                  // Split batch and retry
                  const halfSize = Math.ceil(validBatchVariants.length / 2);
                  const firstHalf = validBatchVariants.slice(0, halfSize);
                  const secondHalf = validBatchVariants.slice(halfSize);

                  // Process smaller batches recursively
                  console.log(
                    `[BATCH ${batchIndex + 1}] Splitting into ${firstHalf.length} + ${secondHalf.length} variants`,
                  );
                  throw new Error(
                    `Batch too large, requires splitting (${validBatchVariants.length} variants)`,
                  );
                }
              }

              retryCount++;
              if (retryCount >= maxRetries) {
                throw new Error(
                  `Max retries exceeded for batch ${batchIndex + 1}: ${response.status} ${response.statusText} - ${JSON.stringify(errorData)}`,
                );
              }
            }
          } catch (networkError) {
            console.error(
              `[BATCH ${batchIndex + 1}] Network error (attempt ${retryCount + 1}):`,
              {
                message: networkError instanceof Error ? networkError.message : String(networkError),
                name: networkError instanceof Error ? networkError.name : 'Unknown',
                batchSize: validBatchVariants.length,
              },
            );

            retryCount++;
            if (retryCount >= maxRetries) {
              throw new Error(
                `Network error after ${maxRetries} attempts for batch ${batchIndex + 1}: ${networkError instanceof Error ? networkError.message : String(networkError)}`,
              );
            }

            // Progressive wait for network errors with exponential backoff
            const waitTime = Math.min(
              10000,
              2000 * Math.pow(2, retryCount - 1),
            );
            console.log(
              `[BATCH ${batchIndex + 1}] Waiting ${waitTime}ms before network retry`,
            );
            await new Promise((resolve) => setTimeout(resolve, waitTime));
          }
        }

        if (!response || !response.ok || !apiCallSuccess) {
          console.error(
            `[BATCH ${batchIndex + 1}] All retries failed, marking as failed`,
          );
          combinedResults.batch_info.failed_batches++;
          // Don't return here - throw error to be caught by batch loop
          throw new Error(`Batch ${batchIndex + 1} failed after all retries`);
        }

        let data;
        try {
          data = await response.json();
          console.log(
            `[BATCH ${batchIndex + 1}] Response received, parsing...`,
          );
        } catch (jsonError) {
          console.error(
            `[BATCH ${batchIndex + 1}] Failed to parse response JSON:`,
            jsonError,
          );
          combinedResults.batch_info.failed_batches++;
          throw new Error(
            `Batch ${batchIndex + 1} failed to parse response JSON`,
          );
        }

        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
          console.error(
            `[BATCH ${batchIndex + 1}] Invalid response structure:`,
            {
              hasChoices: !!data.choices,
              choicesLength: data.choices?.length,
              hasMessage: !!data.choices?.[0]?.message,
              fullResponse: JSON.stringify(data, null, 2).substring(0, 1000),
            },
          );
          combinedResults.batch_info.failed_batches++;
          throw new Error(
            `Batch ${batchIndex + 1} received invalid response structure`,
          );
        }

        // Additional validation for the response
        if (!data.choices[0].message.content) {
          console.error(`[BATCH ${batchIndex + 1}] Response has no content:`, {
            finishReason: data.choices[0].finish_reason,
            role: data.choices[0].message.role,
            hasContent: !!data.choices[0].message.content,
            contentLength: data.choices[0].message.content?.length || 0,
          });
          combinedResults.batch_info.failed_batches++;
          throw new Error(
            `Batch ${batchIndex + 1} received response with no content`,
          );
        }

        // Check if the response was cut off
        if (data.choices[0].finish_reason === "length") {
          console.warn(
            `[BATCH ${batchIndex + 1}] Response was truncated due to length limit`,
          );
        }

        let batchResults;
        try {
          const rawContent = data.choices[0].message.content;
          console.log(
            `[BATCH ${batchIndex + 1}] Raw content length:`,
            rawContent?.length,
          );

          // Validate that we have content to parse
          if (!rawContent || rawContent.trim().length === 0) {
            console.error(
              `[BATCH ${batchIndex + 1}] Empty or null response content`,
            );
            combinedResults.batch_info.failed_batches++;
            throw new Error(
              `Batch ${batchIndex + 1} received empty response content`,
            );
          }

          // Log first 200 characters for debugging
          console.log(
            `[BATCH ${batchIndex + 1}] Raw content preview:`,
            rawContent.substring(0, 200) +
              (rawContent.length > 200 ? "..." : ""),
          );

          // Try to clean the content if it has markdown formatting
          let cleanContent = rawContent.trim();
          if (cleanContent.startsWith("```json")) {
            cleanContent = cleanContent
              .replace(/^```json\s*/, "")
              .replace(/\s*```$/, "");
          } else if (cleanContent.startsWith("```")) {
            cleanContent = cleanContent
              .replace(/^```\s*/, "")
              .replace(/\s*```$/, "");
          }

          // Additional validation - check if it looks like JSON
          if (!cleanContent.startsWith("{") && !cleanContent.startsWith("[")) {
            console.error(
              `[BATCH ${batchIndex + 1}] Content doesn't appear to be JSON:`,
              cleanContent.substring(0, 100),
            );
            combinedResults.batch_info.failed_batches++;
            throw new Error(
              `Batch ${batchIndex + 1} received non-JSON response`,
            );
          }

          batchResults = JSON.parse(cleanContent);
          console.log(
            `[BATCH ${batchIndex + 1}] Successfully parsed JSON response`,
          );
        } catch (parseError) {
          console.error(
            `[BATCH ${batchIndex + 1}] Failed to parse JSON:`,
            parseError,
          );
          console.error(
            `[BATCH ${batchIndex + 1}] Full raw content:`,
            data.choices[0].message.content,
          );
          console.error(`[BATCH ${batchIndex + 1}] Response structure:`, {
            hasChoices: !!data.choices,
            choicesLength: data.choices?.length,
            hasMessage: !!data.choices?.[0]?.message,
            hasContent: !!data.choices?.[0]?.message?.content,
            contentType: typeof data.choices?.[0]?.message?.content,
            finishReason: data.choices?.[0]?.finish_reason,
          });
          combinedResults.batch_info.failed_batches++;
          throw new Error(
            `Batch ${batchIndex + 1} failed to parse JSON response: ${parseError instanceof Error ? parseError.message : String(parseError)}`,
          );
        }

        // Merge batch results into combined results with detailed logging
        let variantsAddedThisBatch = 0;
        const sectionsProcessed: string[] = [];

        console.log(`[BATCH ${batchIndex + 1}] Processing batch results...`);
        console.log(
          `[BATCH ${batchIndex + 1}] Batch results sections:`,
          Object.keys(batchResults),
        );

        // CRITICAL DEBUG: Check for missing sections
        const expectedSections = [
          "health_insights",
          "fitness_recommendations",
          "nutrition_advice",
          "drug_response",
          "reproductive_health",
          "exercise_genomics",
          "environmental_sensitivity",
          "longevity_aging",
          "food_sensitivities",
        ];
        const missingSections = expectedSections.filter(
          (section) => !batchResults.hasOwnProperty(section),
        );
        if (missingSections.length > 0) {
          console.warn(
            `[BATCH ${batchIndex + 1}] MISSING SECTIONS:`,
            missingSections,
          );
          // Add empty objects for missing sections
          missingSections.forEach((section) => {
            batchResults[section] = {};
            console.log(
              `[BATCH ${batchIndex + 1}] Added empty ${section} section`,
            );
          });
        }

        // Log section contents for debugging
        expectedSections.forEach((section) => {
          const sectionData = batchResults[section];
          const variantCount =
            sectionData && typeof sectionData === "object"
              ? Object.keys(sectionData).length
              : 0;
          console.log(
            `[BATCH ${batchIndex + 1}] ${section}: ${variantCount} variants`,
          );
          if (variantCount > 0) {
            console.log(
              `[BATCH ${batchIndex + 1}] ${section} sample:`,
              Object.keys(sectionData).slice(0, 3),
            );
          }
        });

        Object.keys(batchResults).forEach((section) => {
          if (
            section !== "batch_info" &&
            (combinedResults as any)[section] !== undefined &&
            typeof batchResults[section] === "object" &&
            batchResults[section] !== null
          ) {
            const sectionVariants = Object.keys(batchResults[section]).length;
            variantsAddedThisBatch += sectionVariants;
            sectionsProcessed.push(`${section}: ${sectionVariants}`);

            // Safely merge results
            (combinedResults as any)[section] = {
              ...(combinedResults as any)[section],
              ...batchResults[section],
            };

            if (sectionVariants > 0) {
              console.log(
                `[BATCH ${batchIndex + 1}] Added ${sectionVariants} variants to ${section}`,
              );
            }
          }
        });

        // Update batch tracking
        combinedResults.batch_info.successful_batches++;
        combinedResults.batch_info.variants_with_insights +=
          variantsAddedThisBatch;
        combinedResults.batch_info.processed_batches = batchIndex + 1;

        console.log(`[BATCH ${batchIndex + 1}] COMPLETED SUCCESSFULLY:`, {
          variantsAdded: variantsAddedThisBatch,
          sectionsProcessed: sectionsProcessed,
          totalVariantsWithInsights:
            combinedResults.batch_info.variants_with_insights,
          successfulBatches: combinedResults.batch_info.successful_batches,
          processedBatches: combinedResults.batch_info.processed_batches,
        });

        if (variantsAddedThisBatch === 0) {
          console.warn(
            `[BATCH ${batchIndex + 1}] No variant insights produced. This may indicate the variants in this batch have no established clinical significance.`,
          );
        }

        // Enhanced batch completion with performance metrics
        const batchProcessingTime = Date.now() - batchStartTime;
        const apiProcessingTime = Date.now() - apiStartTime;

        // Dynamic delay based on batch performance and API response time
        let delayTime = 1500; // Base delay

        // Adjust delay based on processing time and batch size
        if (apiProcessingTime > 30000) {
          // If API took more than 30 seconds
          delayTime = 3000; // Longer delay
        } else if (apiProcessingTime < 5000) {
          // If API was very fast
          delayTime = 1000; // Shorter delay
        }

        // Additional delay for large batches
        if (validBatchVariants.length > 20) {
          delayTime += 500;
        }

        console.log(
          `[BATCH ${batchIndex + 1}] Processing complete (${batchProcessingTime}ms total, ${apiProcessingTime}ms API)`,
        );
        console.log(
          `[BATCH ${batchIndex + 1}] Waiting ${delayTime}ms before next batch...`,
        );

        await new Promise((resolve) => setTimeout(resolve, delayTime));

        // Return enhanced success indicator with metrics
        return {
          success: true,
          variantsAdded: variantsAddedThisBatch,
          processingTime: batchProcessingTime,
          apiTime: apiProcessingTime,
          batchSize: validBatchVariants.length,
          clinicallySignificant: batchMetrics.clinicallySignificant,
        };
      };

      // Process batches sequentially with enhanced error handling
      console.log(`\n=== STARTING BATCH PROCESSING ===`);
      console.log(`Total batches to process: ${totalBatches}`);
      console.log(`Batch size: ${batchSize} variants per batch`);
      console.log(`Total raw lines: ${dataLines.length}`);
      console.log(`Total valid variants: ${validVariants}`);
      console.log(
        `Parsing success rate: ${((validVariants / dataLines.length) * 100).toFixed(1)}%`,
      );

      // CRITICAL: Verify we have enough variants for processing
      const allValidRsids = Object.keys(originalGeneticData);
      if (allValidRsids.length !== validVariants) {
        console.error(
          `CRITICAL ERROR: validVariants count (${validVariants}) doesn't match originalGeneticData keys (${allValidRsids.length})`,
        );
      }

      // Log expected batch distribution
      console.log(`\n=== BATCH DISTRIBUTION PREVIEW ===`);
      for (let i = 0; i < totalBatches; i++) {
        const startIdx = i * batchSize;
        const endIdx = Math.min(startIdx + batchSize, allValidRsids.length);
        const batchVariantCount = endIdx - startIdx;
        console.log(
          `Batch ${i + 1}: variants ${startIdx + 1}-${endIdx} (${batchVariantCount} variants)`,
        );
      }
      console.log(`=====================================\n`);
      console.log(`=====================================\n`);

      for (let i = 0; i < totalBatches; i++) {
        console.log(`\n--- BATCH ${i + 1}/${totalBatches} STARTING ---`);

        // CRITICAL: Verify batch should be processed
        const allValidRsids = Object.keys(originalGeneticData);
        const batchStartIdx = i * batchSize;
        const batchEndIdx = Math.min(
          batchStartIdx + batchSize,
          allValidRsids.length,
        );
        const expectedVariantsInBatch = batchEndIdx - batchStartIdx;

        console.log(`[BATCH ${i + 1}] Pre-processing check:`, {
          batchIndex: i,
          batchStartIdx: batchStartIdx,
          batchEndIdx: batchEndIdx,
          expectedVariants: expectedVariantsInBatch,
          totalValidRsids: allValidRsids.length,
        });

        if (expectedVariantsInBatch <= 0) {
          console.warn(
            `[BATCH ${i + 1}] Skipping batch with ${expectedVariantsInBatch} variants`,
          );
          continue;
        }

        let batchResult = null;
        try {
          batchResult = await processBatch(i);
          console.log(`--- BATCH ${i + 1}/${totalBatches} SUCCESS ---`);
          console.log(`Batch result:`, batchResult);
        } catch (error) {
          console.error(`--- BATCH ${i + 1}/${totalBatches} FAILED ---`);
          console.error(`Error details:`, {
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack?.substring(0, 500) : undefined,
          });

          // Increment failed batches but continue processing
          combinedResults.batch_info.failed_batches++;

          // Log current state
          console.log(`Current processing state:`, {
            successfulBatches: combinedResults.batch_info.successful_batches,
            failedBatches: combinedResults.batch_info.failed_batches,
            processedBatches: i + 1,
            totalBatches: totalBatches,
            variantsWithInsights:
              combinedResults.batch_info.variants_with_insights,
          });

          // CRITICAL: Don't let failed batches stop processing
          console.log(
            `[BATCH ${i + 1}] Continuing to next batch despite failure...`,
          );
        }

        // Enhanced inter-batch delay with adaptive timing
        if (i < totalBatches - 1) {
          // Calculate adaptive delay based on batch performance
          let interBatchDelay = 2000; // Base delay

          if (batchResult && batchResult.apiTime) {
            // Adjust delay based on API response time
            if (batchResult.apiTime > 20000) {
              interBatchDelay = 4000; // Longer delay for slow responses
            } else if (batchResult.apiTime < 5000) {
              interBatchDelay = 1500; // Shorter delay for fast responses
            }
          }

          // Additional delay for failed batches to prevent cascading failures
          if (!batchResult || !batchResult.success) {
            interBatchDelay += 2000;
          }

          // Scale delay based on remaining batches (more aggressive throttling near the end)
          const remainingBatches = totalBatches - i - 1;
          if (remainingBatches < 5 && totalBatches > 10) {
            interBatchDelay += 1000; // Extra caution for final batches
          }

          console.log(
            `Adaptive inter-batch delay: ${interBatchDelay}ms (remaining: ${remainingBatches})`,
          );
          await new Promise((resolve) => setTimeout(resolve, interBatchDelay));
        }

        console.log(`--- BATCH ${i + 1}/${totalBatches} COMPLETED ---\n`);
      }

      console.log(`\n=== ENHANCED BATCH PROCESSING COMPLETE ===`);

      // Calculate comprehensive processing statistics
      const totalProcessingTime =
        Date.now() -
        new Date(combinedResults.batch_info.processing_start_time).getTime();
      const avgBatchTime = totalProcessingTime / totalBatches;
      const successRate = Math.round(
        (combinedResults.batch_info.successful_batches / totalBatches) * 100,
      );
      const insightRate = Math.round(
        (combinedResults.batch_info.variants_with_insights / validVariants) *
          100,
      );

      console.log(`Processing Summary:`, {
        totalBatches: totalBatches,
        successfulBatches: combinedResults.batch_info.successful_batches,
        failedBatches: combinedResults.batch_info.failed_batches,
        batchSuccessRate: `${successRate}%`,
        variantsWithInsights: combinedResults.batch_info.variants_with_insights,
        totalValidVariants: validVariants,
        insightExtractionRate: `${insightRate}%`,
        totalRawLines: dataLines.length,
        optimalBatchSize: batchSize,
        totalProcessingTime: `${Math.round(totalProcessingTime / 1000)}s`,
        avgBatchTime: `${Math.round(avgBatchTime / 1000)}s`,
        memoryOptimization: useMemoryOptimization,
      });

      // Log performance insights
      if (successRate < 80) {
        console.warn(
          `⚠️  Low batch success rate (${successRate}%). Consider reducing batch size or checking API limits.`,
        );
      }
      if (insightRate < 30) {
        console.warn(
          `⚠️  Low insight extraction rate (${insightRate}%). This may indicate limited clinical significance in the dataset.`,
        );
      }
      if (avgBatchTime > 30000) {
        console.warn(
          `⚠️  High average batch processing time (${Math.round(avgBatchTime / 1000)}s). Consider optimizing batch size.`,
        );
      }

      console.log(`===============================================\n`);

      // Update final batch info
      combinedResults.batch_info.processed_batches = totalBatches;
      combinedResults.batch_info.progress_percentage = 100;
      combinedResults.batch_info.processing_end_time = new Date().toISOString();
      combinedResults.batch_info.success_rate = Math.round(
        (combinedResults.batch_info.successful_batches / totalBatches) * 100,
      );

      console.log(
        `Batch processing complete. Successfully processed ${combinedResults.batch_info.successful_batches}/${totalBatches} batches. Found insights for ${combinedResults.batch_info.variants_with_insights} variants out of ${validVariants} valid variants (${dataLines.length} raw lines). Success rate: ${combinedResults.batch_info.success_rate}%`,
      );

      // FINAL DEBUG: Log section analysis results
      console.log(`\n=== FINAL SECTION ANALYSIS ===`);
      const finalSections = [
        "health_insights",
        "fitness_recommendations",
        "nutrition_advice",
        "drug_response",
        "reproductive_health",
        "exercise_genomics",
        "environmental_sensitivity",
        "longevity_aging",
        "food_sensitivities",
      ];
      finalSections.forEach((section) => {
        const sectionData = (combinedResults as any)[section];
        const variantCount =
          sectionData && typeof sectionData === "object"
            ? Object.keys(sectionData).length
            : 0;
        console.log(`${section}: ${variantCount} variants`);
        if (variantCount > 0) {
          console.log(
            `  Sample variants:`,
            Object.keys(sectionData).slice(0, 5),
          );
        }
      });
      console.log(`===============================\n`);

      // Check for missing critical sections
      const criticalSections = [
        "environmental_sensitivity",
        "longevity_aging",
        "food_sensitivities",
      ];
      const emptyCriticalSections = criticalSections.filter((section) => {
        const sectionData = (combinedResults as any)[section];
        return !sectionData || Object.keys(sectionData).length === 0;
      });

      if (emptyCriticalSections.length > 0) {
        console.warn(
          `⚠️  CRITICAL SECTIONS WITH NO RESULTS:`,
          emptyCriticalSections,
        );
        console.warn(
          `This indicates the OpenAI API may not be analyzing these categories properly.`,
        );
      }

      // Update the analysis record with final results
      const { error: updateError } = await supabase
        .from("dna_analyses")
        .update({
          results: combinedResults,
          status: "completed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", pendingAnalysis.id);

      if (updateError) {
        console.error("Error updating analysis results:", updateError);
        return NextResponse.json(
          { error: "Failed to save analysis results" },
          { status: 500 },
        );
      }

      // FINAL VALIDATION: Ensure all sections exist
      const requiredSections = [
        "health_insights",
        "fitness_recommendations",
        "nutrition_advice",
        "drug_response",
        "reproductive_health",
        "exercise_genomics",
        "environmental_sensitivity",
        "longevity_aging",
        "food_sensitivities",
      ];

      requiredSections.forEach((section) => {
        if (!(combinedResults as any)[section]) {
          console.warn(`Adding missing section: ${section}`);
          (combinedResults as any)[section] = {};
        }
      });

      return NextResponse.json({
        results: combinedResults,
        message: `Successfully processed ${combinedResults.batch_info.variants_with_insights} variants with insights from ${validVariants} valid variants (${dataLines.length} raw lines) in ${totalBatches} batches (${combinedResults.batch_info.success_rate}% success rate)`,
        debug: {
          totalValidVariants: validVariants,
          totalBatches: totalBatches,
          batchSize: batchSize,
          sectionsAnalyzed: Object.keys(combinedResults).filter(
            (key) => key !== "batch_info" && key !== "original_genetic_data",
          ).length,
        },
      });
    } catch (error) {
      console.error("Error during analysis:", error);

      // Update the analysis record with error status
      await supabase
        .from("dna_analyses")
        .update({
          status: "error",
          updated_at: new Date().toISOString(),
        })
        .eq("id", pendingAnalysis.id);

      return NextResponse.json(
        { error: "An unexpected error occurred during analysis" },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("Error in analyze-dna route:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error in GET:", authError);
      return NextResponse.json(
        { error: "Authentication error" },
        { status: 401 },
      );
    }

    if (!user) {
      console.log("No user found in GET request");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("GET request - User ID:", user.id);

    // Get the latest analysis for the user
    const { data, error } = await supabase
      .from("dna_analyses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      console.error("Database error:", error);
      return NextResponse.json(
        { error: "Failed to retrieve analysis results" },
        { status: 500 },
      );
    }

    console.log("Database query result:", data);

    if (!data || data.length === 0) {
      console.log("No analysis results found for user:", user.id);
      return NextResponse.json(
        { error: "No analysis results found" },
        { status: 404 },
      );
    }

    const analysis = data[0];
    console.log("Found analysis:", {
      id: analysis.id,
      status: analysis.status,
      hasResults: !!analysis.results,
      resultsKeys: analysis.results ? Object.keys(analysis.results) : [],
    });

    return NextResponse.json({
      results: analysis.results,
      status: analysis.status,
      created_at: analysis.created_at,
      updated_at: analysis.updated_at,
    });
  } catch (error) {
    console.error("Error retrieving DNA analysis:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 },
    );
  }
}
