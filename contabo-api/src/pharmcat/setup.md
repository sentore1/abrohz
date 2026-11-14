# PharmCAT Sidecar — Server Setup Guide

This guide installs PharmCAT on your Contabo server so the 4DNA platform
can use it as a validated CPIC genotype caller for VCF uploads.

---

## What gets installed

| Item | Size | Location |
|---|---|---|
| Java 17 JRE | ~200MB | system package |
| pharmcat.jar | ~200MB | `/opt/pharmcat/pharmcat.jar` |

Total disk: ~400MB on top of your existing Node.js stack.
No new server, no Docker required.

---

## Step 1 — Install Java 17

**Ubuntu / Debian (most Contabo VPS images):**
```bash
sudo apt update
sudo apt install -y openjdk-17-jre-headless
java -version   # should print: openjdk version "17.x.x"
```

**CentOS / RHEL:**
```bash
sudo dnf install -y java-17-openjdk-headless
java -version
```

---

## Step 2 — Download PharmCAT

```bash
# Create install directory
sudo mkdir -p /opt/pharmcat

# Download latest PharmCAT jar
# Check for the latest release at: https://github.com/PharmGKB/PharmCAT/releases
PHARMCAT_VERSION="3.4.0"   # update this to the latest release
sudo wget -O /opt/pharmcat/pharmcat.jar \
  "https://github.com/PharmGKB/PharmCAT/releases/download/v${PHARMCAT_VERSION}/pharmcat-${PHARMCAT_VERSION}-all.jar"

# Verify the download
java -jar /opt/pharmcat/pharmcat.jar --version
```

---

## Step 3 — Set environment variables

Add these to your Contabo server's environment. The easiest place is the
`contabo-api/.env` file (already gitignored):

```env
PHARMCAT_JAR_PATH=/opt/pharmcat/pharmcat.jar
PHARMCAT_JAVA_PATH=java
PHARMCAT_JAVA_OPTS=-Xmx2g
PHARMCAT_TIMEOUT_MS=120000
```

`-Xmx2g` gives PharmCAT 2 GB heap. For a server with 4+ GB RAM this is
safe. Increase to `-Xmx4g` if you see OutOfMemoryError in logs.

---

## Step 4 — Restart the contabo-api server

```bash
# If running with pm2:
pm2 restart contabo-api

# If running directly:
npm run build && npm start
```

---

## Step 5 — Verify it works

```bash
# Check status endpoint (from the Next.js server or curl):
curl -H "X-API-Key: 4dna-local-dev-key-2026" \
     http://localhost:3002/api/pharmcat/status

# Expected response:
# { "available": true, "jarPath": "/opt/pharmcat/pharmcat.jar", "java": "java" }
```

If `available` is `false`, check that the jar path is correct and Java 17
is on the PATH.

---

## How PharmCAT is invoked

For each VCF upload, the Next.js `analyze-dna` route:

1. Calls `GET /api/pharmcat/status` — if `available: false`, skips PharmCAT
2. Calls `POST /api/pharmcat` with the raw VCF as `text/plain` body
3. The contabo-api writes a temp file, runs:
   ```
   java -Xmx2g -jar /opt/pharmcat/pharmcat.jar \
        -vcf /tmp/pharmcat-<uuid>/input.vcf \
        -o   /tmp/pharmcat-<uuid>/output \
        -reporterJson
   ```
4. Reads the JSON report, parses it into `GenotypeCall[]`
5. Returns the calls to the Next.js route
6. Temp files are cleaned up immediately after

If PharmCAT fails or times out, the route **automatically falls back** to
the existing SNP-counting engine — no user-visible error.

---

## Phase 2 — Adding Cyrius (CYP2D6 CNV detection)

Phase 1 (this setup) covers all PGx genes from VCF SNPs but still marks
CYP2D6 as `reduced` confidence because structural variants (deletions,
duplications) require BAM/CRAM read-depth data, not just VCF.

Phase 2 (future) will add:
- BAM/CRAM file upload endpoint
- Cyrius (Python tool, bundled with PharmCAT) for CYP2D6 CNV calling
- Updated runner to pass `--cyrius` flag and BAM path to PharmCAT

This will give CYP2D6 `high` confidence for WGS users.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `available: false` | Jar path wrong or Java not installed | Re-run steps 1-2 |
| `PharmCAT exited with code 1` | VCF fails PharmCAT validation | Ensure VCF is bgzipped/indexed or use the preprocessor |
| `Timeout after 120000ms` | Server has too little RAM | Increase `-Xmx` or `PHARMCAT_TIMEOUT_MS` |
| `No JSON report produced` | Old PharmCAT version | Use `--version` to check; upgrade to ≥3.0 |

For PharmCAT-specific issues, see: https://pharmcat.org/using/
