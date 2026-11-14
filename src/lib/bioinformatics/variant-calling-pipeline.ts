/**
 * Variant Calling Pipeline Orchestrator
 * Coordinates FASTQ → BAM → VCF processing via external bioinformatics tools.
 *
 * This is NOT a reimplementation of GATK/BWA — those are complex C/Java
 * tools that require specific system dependencies. Instead, this orchestrator:
 *   1. Validates input FASTQ files
 *   2. Generates pipeline configuration (JSON) for external tools
 *   3. Tracks pipeline execution status
 *   4. Accepts and parses the resulting VCF output
 *
 * The actual alignment/calling can run on:
 *   - A Python bioinformatics server (with BWA + GATK installed)
 *   - A cloud pipeline (AWS Genomics, Google Life Sciences, DNAnexus)
 *   - An existing hospital/lab pipeline (via HL7 order messages)
 */

export type PipelineStage =
  | 'queued'
  | 'fastq_qc'
  | 'read_alignment'
  | 'bam_sorting'
  | 'variant_calling'
  | 'variant_filtering'
  | 'annotation'
  | 'completed'
  | 'failed';

export type PipelineType =
  | 'germline_wgs'      // Whole genome germline (GATK HaplotypeCaller)
  | 'germline_wes'      // Whole exome germline
  | 'somatic_tumor_only' // Tumor-only somatic (Mutect2)
  | 'somatic_tumor_normal' // Tumor-normal somatic (Mutect2 with matched normal)
  | 'rna_quantification'   // RNA-Seq → expression counts (STAR + Salmon)
  | 'targeted_panel';      // Targeted gene panel

export interface PipelineConfig {
  pipelineId:     string;
  type:           PipelineType;
  referenceGenome: 'GRCh38' | 'GRCh37' | 'GRCm39';
  fastqInputs:    FastqInput[];
  outputVcf:      string;
  outputBam:      string;
  options: {
    minBaseQuality:    number;    // Q-score filter (default 20)
    minMappingQuality: number;    // MAPQ filter (default 20)
    minVariantQuality: number;    // QUAL filter (default 30)
    minDepth:          number;    // Min read depth (default 10)
    minAlleleFraction: number;    // Min VAF for somatic (default 0.05)
    removeDuplicates:  boolean;
    realignIndels:      boolean;   // GATK IndelRealigner (legacy)
    recalibrateBqsr:    boolean;   // GATK BQSR
  };
  targetRegions?: string[];        // Bed file regions (for WES/panel)
}

export interface FastqInput {
  fileName:       string;
  readType:       'R1' | 'R2' | 'single';
  pairedWith?:    string;          // Paired read filename
  estimatedReads: number;
  estimatedBases: number;
  avgReadLength:  number;
  avgQuality:     number;
  q30Percentage:  number;
  gcContent:      number;
}

export interface PipelineStatus {
  pipelineId:  string;
  stage:       PipelineStage;
  progress:    number;          // 0-100
  message:      string;
  startedAt:   string;
  updatedAt:    string;
  metrics?:     PipelineMetrics;
  error?:      string;
}

export interface PipelineMetrics {
  totalReads?:        number;
  mappedReads?:       number;
  mappedPercentage?:  number;
  duplicatesRemoved?:  number;
  duplicatesPct?:     number;
  variantsCalled?:    number;
  variantsFiltered?:   number;
  variantsPassed?:     number;
  meanCoverage?:       number;
  targetCoverage?:    number;    // % of target covered at 20x
}

// ─────────────────────────────────────────────────────────────
// Pipeline factory — create config from FASTQ input
// ─────────────────────────────────────────────────────────────

/**
 * Create a pipeline configuration from FASTQ validation results.
 */
export function createPipelineConfig(
  type: PipelineType,
  fastqInputs: FastqInput[],
  options?: Partial<PipelineConfig['options']>,
): PipelineConfig {
  const pipelineId = `pipeline-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  const defaultOptions: PipelineConfig['options'] = {
    minBaseQuality:    20,
    minMappingQuality: 20,
    minVariantQuality: 30,
    minDepth:          10,
    minAlleleFraction: 0.05,
    removeDuplicates:  true,
    realignIndels:     false,  // Deprecated in GATK 4
    recalibrateBqsr:   true,
  };

  return {
    pipelineId,
    type,
    referenceGenome: 'GRCh38',
    fastqInputs,
    outputVcf: `${pipelineId}.vcf`,
    outputBam: `${pipelineId}.bam`,
    options: { ...defaultOptions, ...options },
  };
}

// ─────────────────────────────────────────────────────────────
// Pipeline execution commands — generates tool command strings
// ─────────────────────────────────────────────────────────────

/**
 * Generate the shell commands for each pipeline stage.
 * These are for documentation/execution on a bioinformatics server.
 */
export function generatePipelineCommands(config: PipelineConfig): Record<PipelineStage, string[]> {
  const ref = config.referenceGenome;
  const r1 = config.fastqInputs.find(f => f.readType === 'R1')?.fileName || 'read1.fastq';
  const r2 = config.fastqInputs.find(f => f.readType === 'R2')?.fileName;
  const bam = config.outputBam;
  const vcf = config.outputVcf;
  const opts = config.options;

  const commands: Partial<Record<PipelineStage, string[]>> = {};

  // Stage 1: FASTQ QC
  commands.fastq_qc = [
    `fastqc -o qc_reports ${r1}${r2 ? ` ${r2}` : ''}`,
    `multiqc -o qc_reports/multiqc qc_reports`,
  ];

  // Stage 2: Read alignment (BWA-MEM2)
  if (r2) {
    commands.read_alignment = [
      `bwa-mem2 mem -t 16 ${ref} ${r1} ${r2} | samtools view -bS - | samtools sort -o ${bam}`,
    ];
  } else {
    commands.read_alignment = [
      `bwa-mem2 mem -t 16 ${ref} ${r1} | samtools view -bS - | samtools sort -o ${bam}`,
    ];
  }

  // Stage 3: BAM sorting + indexing
  commands.bam_sorting = [
    `samtools index ${bam}`,
  ];

  // Stage 4: BQSR (optional)
  if (opts.recalibrateBqsr) {
    commands.bam_sorting.push(
      `gatk BaseRecalibrator -I ${bam} --known-sites dbsnp_138.${ref}.vcf -R ${ref} -O recal.table`,
      `gatk ApplyBQSR -I ${bam} -R ${ref} --bqsr-recal-file recal.table -O ${bam}.recal.bam`,
    );
  }

  // Stage 5: Variant calling
  if (config.type.startsWith('germline')) {
    commands.variant_calling = [
      `gatk HaplotypeCaller -I ${bam}.recal.bam -R ${ref} -O ${vcf}.raw --native-pair-hmm-threads 16`,
    ];
  } else if (config.type.startsWith('somatic')) {
    const tumorNormal = config.type === 'somatic_tumor_normal'
      ? ` -I ${bam}.normal.recal.bam --normal-sample normal`
      : '';
    commands.variant_calling = [
      `gatk Mutect2 -I ${bam}.recal.bam${tumorNormal} -R ${ref} -O ${vcf}.raw --native-pair-hmm-threads 16`,
    ];
  } else if (config.type === 'rna_quantification') {
    commands.variant_calling = [
      `star --genomeDir ${ref}_star --readFilesIn ${r1}${r2 ? ` ${r2}` : ''} --outSAMtype BAM SortedByCoordinate`,
      `salmon quant -i ${ref}_salmon -l A -r ${r1}${r2 ? ` -r ${r2} --validateMappings` : ''} -o quant/`,
    ];
  }

  // Stage 6: Variant filtering
  commands.variant_filtering = [
    config.type.startsWith('somatic')
      ? `gatk FilterMutectCalls -V ${vcf}.raw -R ${ref} -O ${vcf}`
      : `gatk VariantFiltration -V ${vcf}.raw -R ${ref} --filter-expression "QD < 2.0 || FS > 60.0 || MQ < 40.0" --filter-name "LowQuality" -O ${vcf}`,
  ];

  // Stage 7: Annotation
  commands.annotation = [
    `vep --input_file ${vcf} --output_file ${vcf}.annotated --database --assembly ${ref} --everything`,
    `bgzip ${vcf} && tabix -p vcf ${vcf}.gz`,
  ];

  return commands as Record<PipelineStage, string[]>;
}

// ─────────────────────────────────────────────────────────────
// Pipeline status tracker
// ─────────────────────────────────────────────────────────────

const pipelineStates = new Map<string, PipelineStatus>();

/**
 * Initialize a new pipeline run.
 */
export function initPipeline(config: PipelineConfig): PipelineStatus {
  const now = new Date().toISOString();
  const status: PipelineStatus = {
    pipelineId: config.pipelineId,
    stage: 'queued',
    progress: 0,
    message: 'Pipeline queued. Waiting for resources.',
    startedAt: now,
    updatedAt: now,
  };
  pipelineStates.set(config.pipelineId, status);
  return status;
}

/**
 * Update pipeline status.
 */
export function updatePipelineStatus(
  pipelineId: string,
  stage: PipelineStage,
  progress: number,
  message: string,
  metrics?: Partial<PipelineMetrics>,
): PipelineStatus | null {
  const current = pipelineStates.get(pipelineId);
  if (!current) return null;

  const updated: PipelineStatus = {
    ...current,
    stage,
    progress,
    message,
    updatedAt: new Date().toISOString(),
    metrics: metrics ? { ...current.metrics, ...metrics } : current.metrics,
  };

  if (stage === 'completed' || stage === 'failed') {
    updated.progress = stage === 'completed' ? 100 : 0;
    if (stage === 'failed' && !updated.error) updated.error = message;
  }

  pipelineStates.set(pipelineId, updated);
  return updated;
}

/**
 * Get current pipeline status.
 */
export function getPipelineStatus(pipelineId: string): PipelineStatus | null {
  return pipelineStates.get(pipelineId) || null;
}

/**
 * Progress percentage by stage (approximate)
 */
export const STAGE_PROGRESS: Record<PipelineStage, number> = {
  queued:           0,
  fastq_qc:        10,
  read_alignment:  30,
  bam_sorting:     45,
  variant_calling: 65,
  variant_filtering: 80,
  annotation:      90,
  completed:       100,
  failed:          0,
};

/**
 * Estimate pipeline runtime based on input size and type.
 */
export function estimateRuntime(
  config: PipelineConfig,
  totalReads: number,
): { estimatedMinutes: number; stages: Record<PipelineStage, number> } {
  // Rough estimates (minutes) based on read count
  // Real-world: 30x WGS (~900M reads) takes ~4-8 hours on 16 cores
  const readMillions = totalReads / 1_000_000;

  const stages: Record<PipelineStage, number> = {
    queued:            0,
    fastq_qc:         Math.max(1, readMillions * 0.02),
    read_alignment:   Math.max(5, readMillions * 0.5),
    bam_sorting:      Math.max(1, readMillions * 0.1),
    variant_calling:  Math.max(10, readMillions * 0.3),
    variant_filtering: Math.max(2, readMillions * 0.05),
    annotation:       Math.max(5, readMillions * 0.1),
    completed:         0,
    failed:            0,
  };

  // Somatic pipelines take longer (Mutect2)
  if (config.type.startsWith('somatic')) {
    stages.variant_calling *= 1.5;
  }
  // RNA is faster for alignment but needs quantification
  if (config.type === 'rna_quantification') {
    stages.read_alignment = Math.max(5, readMillions * 0.3);
    stages.variant_calling = Math.max(5, readMillions * 0.15);
  }

  const total = Object.values(stages).reduce((a, b) => a + b, 0);
  return {
    estimatedMinutes: Math.round(total),
    stages,
  };
}
