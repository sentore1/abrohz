# ClickHouse Installation Guide - Windows

## Option A: Docker (Recommended - Easiest)

```powershell
# 1. Install Docker Desktop if not already installed
# Download from: https://www.docker.com/products/docker-desktop/

# 2. Start ClickHouse container
docker run -d `
  --name clickhouse-server `
  -p 8123:8123 `
  -p 9000:9000 `
  -v clickhouse_data:/var/lib/clickhouse `
  clickhouse/clickhouse-server

# 3. Verify it's running
docker ps | findstr clickhouse

# 4. Test connection
docker exec -it clickhouse-server clickhouse-client --query "SELECT 1"
# Should output: 1
```

## Option B: Windows WSL (If no Docker)

```powershell
# 1. Install WSL if not already installed
wsl --install Ubuntu

# 2. Restart computer (if first time)

# 3. Open WSL Ubuntu terminal
wsl

# 4. Install ClickHouse in Ubuntu
curl https://clickhouse.com/ | sh
sudo ./clickhouse install

# 5. Start ClickHouse
sudo clickhouse start

# 6. Test connection
clickhouse-client --query "SELECT 1"
# Should output: 1
```

## Step 2: Verify Installation

```powershell
# Test from Windows (Docker or WSL)
curl http://localhost:8123/
# Should return: Ok.

# Check version
curl http://localhost:8123/?query=SELECT%20version()
```

## Step 3: Install Node.js Client

```powershell
cd contabo-api
npm install @clickhouse/client
```

## Next Steps

After installation:
1. Run `MIGRATE_TO_CLICKHOUSE.md` to copy data from PostgreSQL
2. Update API routes to use ClickHouse
3. Test with sample data
