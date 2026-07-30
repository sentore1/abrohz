# Fix: Contabo API Timeout Due to Slow Queries

## 🚨 **The Problem:**

Your database queries are taking **1,500-2,500ms each** (should be 300-500ms), causing:
- ❌ Connection timeouts
- ❌ Contabo API crashes
- ❌ System falls back to AI (only 200 variants)
- ❌ You get 110 variants instead of 2,000+

---

## ✅ **Solution 1: Increase Connection Timeout (Quick Fix)**

### **Edit: `contabo-api/src/db/postgres.ts`**

Find this line:
```typescript
connectionTimeoutMillis: 5000,
```

Change to:
```typescript
connectionTimeoutMillis: 60000,  // 60 seconds instead of 5
```

Also add:
```typescript
query_timeout: 120000,  // 2 minutes per query
statement_timeout: 120000,
```

**Full config should look like:**
```typescript
const pool = new Pool({
  host:     process.env.PG_HOST     || 'localhost',
  port:     parseInt(process.env.PG_PORT || '5432'),
  database: process.env.PG_DATABASE || 'variants',
  user:     process.env.PG_USER     || 'postgres',
  password: process.env.PG_PASSWORD || '',
  max:      parseInt(process.env.PG_MAX_CONNECTIONS || '20'),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 60000,  // ← Increase this
  query_timeout: 120000,            // ← Add this
  statement_timeout: 120000,        // ← Add this
});
```

**Restart Contabo API after changing.**

---

## ✅ **Solution 2: Optimize PostgreSQL (Best Fix)**

### **Find your `postgresql.conf` file:**

**Windows locations:**
- `C:\Program Files\PostgreSQL\14\data\postgresql.conf`
- `C:\Program Files\PostgreSQL\15\data\postgresql.conf`
- `C:\PostgreSQL\14\data\postgresql.conf`

### **Edit these settings:**

```ini
# Memory Settings (CRITICAL for speed)
shared_buffers = 512MB              # Was probably 128MB
effective_cache_size = 2GB          # Total RAM available
work_mem = 64MB                     # Was probably 4MB
maintenance_work_mem = 256MB

# Connection Settings
max_connections = 50                # Was probably 100
statement_timeout = 120000          # 2 minutes

# Query Performance
random_page_cost = 1.1              # For SSD
effective_io_concurrency = 200      # For SSD
```

### **Restart PostgreSQL:**

```powershell
# Stop
net stop postgresql-x64-14

# Start
net start postgresql-x64-14
```

**Expected improvement:** Query time 1500ms → 500ms (3x faster!)

---

## ✅ **Solution 3: Add Database Indexes (Best Performance)**

Connect to PostgreSQL and run:

```sql
-- Connect
psql -U postgres -d variants

-- Add hash index for ultra-fast lookups
CREATE INDEX CONCURRENTLY idx_rsid_hash 
  ON variant_lookup USING hash(rsid_num);

-- Analyze table to update statistics
ANALYZE variant_lookup;

-- Check index was created
\di
```

**Expected improvement:** Query time 1500ms → 300ms (5x faster!)

---

## ✅ **Solution 4: Reduce Parallel Queries (Temporary)**

If queries are competing for resources, reduce parallelism:

**Edit: `contabo-api/src/routes/analyze.ts`**

Find:
```typescript
const PARALLEL = 6;
```

Change to:
```typescript
const PARALLEL = 3;  // Reduce from 6 to 3
```

This gives each query more resources, making them faster.

**Trade-off:** Total time might increase slightly (51s → 60s), but **no more timeouts/crashes**.

---

## 🎯 **Recommended Order:**

### **Phase 1: Quick Fixes (5 minutes)**

1. ✅ Increase timeout in `postgres.ts` (60 seconds)
2. ✅ Restart Contabo API
3. ✅ Test upload

### **Phase 2: PostgreSQL Optimization (10 minutes)**

1. ✅ Edit `postgresql.conf`
2. ✅ Increase `shared_buffers` to 512MB
3. ✅ Increase `work_mem` to 64MB
4. ✅ Restart PostgreSQL
5. ✅ Test upload

### **Phase 3: Database Indexes (15 minutes)**

1. ✅ Add hash index on `rsid_num`
2. ✅ Run `ANALYZE`
3. ✅ Test upload

---

## 📊 **Expected Results:**

| Change | Query Time | Total Time | Crashes |
|--------|-----------|------------|---------|
| **Before** | 1500-2500ms | 51s + crashes | ❌ Yes |
| **Timeout increase** | 1500-2500ms | 51s | ✅ No crashes |
| **PostgreSQL tuning** | 500-800ms | 20s | ✅ No crashes |
| **Add indexes** | 300-500ms | 12s | ✅ No crashes |
| **All combined** | 300-500ms | **12s** ⚡ | ✅ No crashes |

---

## 🔧 **Quick Implementation:**

I'll make the timeout fix for you now...

