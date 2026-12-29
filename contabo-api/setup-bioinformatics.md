# Bioinformatics Pipeline Setup Guide

This guide installs BWA, GATK, samtools, and VEP on your Contabo server to enable
full FASTQ → BAM → VCF variant calling using the 4-DNA pipeline orchestrator.

## Prerequisites

- Contabo server with Ubuntu 22.04+ (or any Linux)
- 16+ GB RAM (for GATK HaplotypeCaller)
- 100+ GB disk (for reference genome + alignments)
- Java 17 (for GATK)
- Python 3.10+ (for VEP and some tools)

---

## Quick Install (Docker   recommended)

The simplest approach   everything runs in containers, no system installation:

```bash
# Pull all required images
docker pull broadinstitute/gatk:latest
docker pull staphb/bwa:latest
docker pull staphb/samtools:latest
docker pull staphb/vep:latest

# Verify
docker run --rm broadinstitute/gatk:latest gatk --version
docker run --rm staphb/bwa:latest bwa
docker run --rm staphb/samtools:latest samtools --version
```

## Manual Install (without Docker)

### 1. Install Java 17

```bash
sudo apt update
sudo apt install -y openjdk-17-jdk
java --version
```

### 2. Install samtools (for BAM/SAM handling)

```bash
# Install dependencies
sudo apt install -y autoconf automake make gcc perl zlib1g-dev libbz2-dev liblzma-dev libcurl4-openssl-dev libssl-dev

# Build from source
cd /opt
git clone https://github.com/samtools/htslib.git
cd htslib && autoreconf -i && ./configure && make && sudo make install

cd /opt
git clone https://github.com/samtools/samtools.git
cd samtools && autoconf -i && ./configure && make && sudo make install

samtools --version
```

### 3. Install BWA-MEM2 (for read alignment)

```bash
# Pre-compiled binary (easiest)
cd /opt
wget https://github.com/bwa-mem2/bwa-mem2/releases/download/v2.2.1/bwa-mem2-2.2.1_x64-linux.tar.bz2
tar xjf bwa-mem2-2.2.1_x64-linux.tar.bz2
sudo cp bwa-mem2-2.2.1_x64-linux/bwa-mem2* /usr/local/bin/

# Verify
bwa-mem2
```

### 4. Install GATK (for variant calling)

```bash
cd /opt
wget https://github.com/broadinstitute/gatk/releases/download/4.5.0.0/gatk-4.5.0.0.zip
unzip gatk-4.5.0.0.zip
sudo cp gatk-4.5.0.0/gatk /usr/local/bin/
sudo cp -r gatk-4.5.0.0 /opt/gatk

# Verify
gatk --version
```

### 5. Install VEP (for variant annotation)

```bash
# Install VEP via conda or directly
cd /opt
git clone https://github.com/Ensembl/ensembl-vep.git
cd ensembl-vep
perl INSTALL.pl --NO_UPDATE

# Download VEP cache files (species: homo_sapiens, assembly: GRCh38)
./vep -i input.vcf -o annotated.vcf --database --assembly GRCh38 --everything
```

### 6. Download Reference Genome (GRCh38)

```bash
# Create directory
mkdir -p /data/reference

# Download GRCh38 reference (2bit format)
cd /data/reference
wget https://ftp.ensembl.org/pub/release-112/fasta/homo_sapiens/dna/Homo_sapiens.GRCh38.dna.primary_assembly.fa.gz
gunzip Homo_sapiens.GRCh38.dna.primary_assembly.fa.gz

# Index for BWA
bwa-mem2 index Homo_sapiens.GRCh38.dna.primary_assembly.fa

# Index for samtools
samtools faidx Homo_sapiens.GRCh38.dna.primary_assembly.fa

# Create sequence dictionary for GATK
gatk CreateSequenceDictionary -R Homo_sapiens.GRCh38.dna.primary_assembly.fa
```

### 7. Download Known Variant Databases

```bash
mkdir -p /data/databases

# dbSNP
cd /data/databases
wget https://ftp.ncbi.nih.gov/snp/organisms/human_9606_b151_GRCh38p13/VCF/common_all_20180418.vcf.gz
gunzip common_all_20180418.vcf.gz
bgzip common_all_20180418.vcf
tabix -p vcf common_all_20180418.vcf.gz

# ClinVar
wget https://ftp.ncbi.nlm.nih.gov/pub/clinvar/GRCh38/clinvar.vcf.gz
tabix -p vcf clinvar.vcf.gz
```

---

## Pipeline Integration with 4-DNA

Once installed, the `variant-calling-pipeline.ts` orchestrator generates
the exact commands needed. The pipeline flow is:

```
FASTQ → BWA-MEM2 (alignment) → samtools (sort+index) → GATK BQSR → 
GATK HaplotypeCaller (variants) → GATK VariantFiltration → VEP (annotation) → VCF
```

### Running a pipeline

```bash
# The orchestrator generates these commands (see variant-calling-pipeline.ts):
# 1. Align reads
bwa-mem2 mem -t 16 GRCh38.fa read1.fastq read2.fastq | samtools view -bS - | samtools sort -o output.bam

# 2. Index
samtools index output.bam

# 3. Base Quality Score Recalibration
gatk BaseRecalibrator -I output.bam --known-sites dbsnp.vcf -R GRCh38.fa -O recal.table
gatk ApplyBQSR -I output.bam -R GRCh38.fa --bqsr-recal-file recal.table -O output.recal.bam

# 4. Variant Calling (germline)
gatk HaplotypeCaller -I output.recal.bam -R GRCh38.fa -O variants.raw.vcf --native-pair-hmm-threads 16

# 5. Variant Filtering
gatk VariantFiltration -V variants.raw.vcf -R GRCh38.fa --filter-expression "QD < 2.0 || FS > 60.0 || MQ < 40.0" --filter-name "LowQuality" -O variants.vcf

# 6. Annotation
vep --input_file variants.vcf --output_file variants.annotated.vcf --database --assembly GRCh38 --everything
```

---

## Testing

Verify everything works:

```bash
# Create a small test FASTQ
echo -e "@read1\nACGTACGTACGTACGTACGTACGTACGTACGTACGT\n+\nIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII" > test.fastq

# Run QC
fastqc test.fastq

# Align (will fail without proper reference, but verifies BWA is installed)
bwa-mem2 mem GRCh38.fa test.fastq 2>&1 | head -5

# Verify GATK
gatk --version
```

---

## Storage Requirements

| Component | Size |
|---|---|
| GRCh38 reference | ~3 GB |
| BWA index | ~8 GB |
| dbSNP database | ~2 GB |
| ClinVar | ~50 MB |
| VEP cache (GRCh38) | ~15 GB |
| GATK jar | ~250 MB |
| Per-sample BAM (30x WGS) | ~90 GB |
| Per-sample VCF | ~10-50 MB |
| **Total (one-time)** | **~30 GB** |
| **Per sample** | **~90 GB** (BAM can be deleted after VCF) |

## Performance Expectations

| Sample Type | Reads | Alignment | Variant Calling | Total |
|---|---|---|---|---|
| 30x WGS (whole genome) | ~900M | 4-8 hours | 2-4 hours | 6-12 hours |
| WES (whole exome) | ~60M | 20-40 min | 10-30 min | 30-70 min |
| Targeted panel | ~10M | 5-10 min | 5-15 min | 10-25 min |
| RNA-Seq (STAR) | ~50M | 20-40 min | N/A | 20-40 min |

*Times based on 16-core server. Scale linearly with cores.*
