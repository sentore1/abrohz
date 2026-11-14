# PGx Benchmark Report

Samples: 6 · Comparisons: 6

**Overall diplotype concordance: 50%**
**Overall phenotype concordance: 60%**
**No-call rate: 16.7%**
**Reduced-confidence calls: 2**

## Per-gene concordance

| Gene | n | Diplotype concordance | Phenotype concordance | No-calls | Reduced-conf. |
|------|---|-----------------------|-----------------------|----------|---------------|
| CYP2C19 | 1 | 1/1 (100%) | 1/1 (100%) | 0 | 0 |
| CYP2D6 | 2 | 1/2 (50%) | 1/2 (50%) | 0 | 2 |
| DPYD | 1 | 0/1 (0%) | 0/1 (0%) | 1 | 0 |
| SLCO1B1 | 1 | 1/1 (100%) | 1/1 (100%) | 0 | 0 |
| TPMT | 1 | 0/1 (0%) | 0/1 (0%) | 0 | 0 |

## Discordant / no-call detail

| Sample | Gene | Truth | Called | Status | Note |
|--------|------|-------|--------|--------|------|
| SYN-003 | CYP2D6 | *1/*5 (intermediate) | *1/*1 (normal) | discordant | Called *1/*1, truth *1/*5 |
| SYN-004 | TPMT | *1/*3A (intermediate) | *3A/*3C (poor) | discordant | Called *3A/*3C, truth *1/*3A |
| SYN-006 | DPYD | *1/*1 (normal) | — | no-call | No defining rsID present in sample — engine emitted no call |
