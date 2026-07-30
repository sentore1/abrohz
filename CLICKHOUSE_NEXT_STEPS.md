# ✅ Next Steps: Install ClickHouse

## ⚠️ Issue: Docker Desktop Not Running

Docker is installed but the Docker Desktop application needs to be running.

## 🔧 Fix This Now (2 minutes):

### Step 1: Start Docker Desktop
1. Press `Windows Key` and type **"Docker Desktop"**
2. Click on the Docker Desktop app to launch it
3. Wait 30-60 seconds for Docker to fully start
4. You should see the Docker icon in your system tray (bottom-right)

### Step 2: Verify Docker is Running
Open a new terminal and run:
```powershell
docker ps
```

**Expected output:**
```
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
```

If you see this (even if empty), Docker is ready! ✅

---

## 🚀 Once Docker Desktop is Running:

### Step 3: Install ClickHouse
Run this command:
```powershell
docker run -d --name clickhouse-server -p 8123:8123 -p 9000:9000 --ulimit nofile=262144:262144 clickhouse/clickhouse-server
```

**What this does:**
- `-d`: Runs in background
- `--name clickhouse-server`: Names the container
- `-p 8123:8123`: HTTP interface port
- `-p 9000:9000`: Native protocol port
- Downloads ClickHouse image (~500MB) on first run

**Expected output:**
```
Unable to find image 'clickhouse/clickhouse-server:latest' locally
latest: Pulling from clickhouse/clickhouse-server
[... downloading layers ...]
Status: Downloaded newer image for clickhouse/clickhouse-server:latest
abc123def456... (container ID)
```

### Step 4: Test ClickHouse Connection
Wait 10 seconds, then test:
```powershell
curl http://localhost:8123/
```

**Expected output:**
```
Ok.
```

✅ If you see "Ok.", ClickHouse is running successfully!

### Step 5: Verify Container Status
```powershell
docker ps
```

**Expected output:**
```
CONTAINER ID   IMAGE                          COMMAND            CREATED          STATUS          PORTS                                            NAMES
abc123...      clickhouse/clickhouse-server   "/entrypoint.sh"   30 seconds ago   Up 29 seconds   0.0.0.0:8123->8123/tcp, 0.0.0.0:9000->9000/tcp   clickhouse-server
```

---

## 📋 Common Issues:

### "Port 8123 already in use"
Someone else is using that port. Check:
```powershell
netstat -ano | findstr :8123
```

Solution: Stop the other service or use different ports:
```powershell
docker run -d --name clickhouse-server -p 8124:8123 -p 9001:9000 clickhouse/clickhouse-server
```

### "Cannot connect to Docker daemon"
Docker Desktop isn't fully started yet. Wait another minute and try again.

### Container exits immediately
Check logs:
```powershell
docker logs clickhouse-server
```

---

## ✅ After ClickHouse is Running

Come back here and we'll move to:
1. **Create the database schema** (5 minutes)
2. **Migrate your PostgreSQL data** (1-2 hours)
3. **Update API code** (30 minutes)
4. **Test with 1M variants** (see 75s → 8s improvement!)

---

## 🆘 Still Having Issues?

Run these diagnostics:
```powershell
# Check Docker version
docker --version

# Check Docker info
docker info

# Check if container exists
docker ps -a | findstr clickhouse
```

Share the output and I'll help troubleshoot!
