# 4DNA Variant API

Local/Contabo backend for 28M+ genetic variant analysis.
Runs alongside the existing 4DNA Next.js app.

## Architecture

```
Vercel (Next.js) ──→ Supabase (users, auth, results)
                 └──→ This API (variant lookup, AI analysis)
```

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 14+ running locally
- (Optional) Redis

### 2. Create the PostgreSQL database
```powershell
# In psql or pgAdmin, run:
CREATE DATABASE variants;
```

### 3. Install dependencies
```powershell
cd contabo-api
npm install
```

### 4. Configure environment
```powershell
copy .env.example .env
# Edit .env with your PostgreSQL password and Groq API key
```

### 5. Set up database schema
```powershell
npm run db:setup
```

### 6. Load ClinVar data (2.5M variants)
```powershell
# Download ClinVar data first (500MB):
# https://ftp.ncbi.nlm.nih.gov/pub/clinvar/tab_delimited/variant_summary.txt.gz
# Save to: contabo-api/data/variant_summary.txt.gz

npm run load:clinvar
# Takes 10-20 minutes, loads ~2.5M variants
```

### 7. Start the API
```powershell
npm run dev
# API runs at http://localhost:3002
```

### 8. Test it works
```powershell
npm run test:query
```

---

## Connect to 4DNA App

Add to `e:\4dnas\.env.local`:
```
CONTABO_API_URL=http://localhost:3002
CONTABO_API_KEY=your-secret-key-from-contabo-api-.env
```

Copy the client file:
```powershell
copy contabo-api\src\client\variant-client.ts ..\src\lib\variant-client.ts
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/health | Health check + DB stats |
| GET | /api/variants/:rsid | Single variant lookup |
| POST | /api/variants/batch | Batch variant lookup |
| POST | /api/analyze | Full analysis pipeline |

### POST /api/analyze
```json
{
  "variants": [
    { "rsid": "rs429358", "chromosome": "19", "position": 44908684, "genotype": "TC" }
  ],
  "client_id": "optional-user-hash"
}
```

Response:
```json
{
  "results": [...],
  "stats": {
    "total_variants": 1000,
    "found_in_db": 980,
    "novel_variants": 20,
    "analyzed_by_groq": 20,
    "coverage_pct": 98,
    "elapsed_ms": 145
  }
}
```

---

## Data Loading

| Script | Data | Variants | Size | Time |
|--------|------|----------|------|------|
| `npm run load:clinvar` | ClinVar | 2.5M | 500MB | 10-20 min |
| `npm run load:pharmgkb` | PharmGKB | 20k | 100MB | 1 min |

Download links:
- ClinVar: https://ftp.ncbi.nlm.nih.gov/pub/clinvar/tab_delimited/variant_summary.txt.gz
- PharmGKB: https://www.pharmgkb.org/downloads (Variants section)

---

## Deploy to Contabo

```bash
# On Contabo VPS (Ubuntu 22.04)
sudo apt update
sudo apt install -y nodejs npm postgresql-16 redis

# Create DB
sudo -u postgres psql -c "CREATE DATABASE variants;"
sudo -u postgres psql -c "CREATE USER variants_user WITH PASSWORD 'yourpassword';"
sudo -u postgres psql -c "GRANT ALL ON DATABASE variants TO variants_user;"

# Copy project
scp -r contabo-api/ user@your-contabo-ip:/home/user/

# Install + setup
cd contabo-api
npm install
npm run db:setup
npm run load:clinvar

# Run with PM2 (keeps it running)
npm install -g pm2
pm2 start npm --name "variant-api" -- start
pm2 startup
pm2 save
```

Then update Vercel env var:
```
CONTABO_API_URL=http://your-contabo-ip:3002
```

---

## Performance

| Query Type | Speed |
|------------|-------|
| Redis cache hit | < 1ms |
| PostgreSQL lookup (indexed) | < 5ms |
| 1000 variant batch | < 50ms |
| 50 novel variants (Groq) | ~3 sec |
| Full 4M variant WGS analysis | < 2 min |
