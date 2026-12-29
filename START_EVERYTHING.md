# 🚀 HOW TO START EVERYTHING

## **STEP 1: Start Docker Desktop** ⭐ IMPORTANT!

### **Option A: Via Start Menu**
1. Press Windows key
2. Type "Docker Desktop"
3. Click to open
4. Wait for Docker to start (~30 seconds)
5. Look for Docker icon in system tray (bottom-right)
6. When ready, icon will be steady (not spinning)

### **Option B: Via Command**
```powershell
# Open Docker Desktop
Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
```

**WAIT until Docker is fully started before continuing!**

---

## **STEP 2: Start ClickHouse Database**

After Docker is running:

```powershell
# Check if ClickHouse container exists
docker ps -a | findstr clickhouse

# If it exists but stopped, start it:
docker start clickhouse-variant-db

# If it doesn't exist, create it:
docker run -d `
  --name clickhouse-variant-db `
  -p 8123:8123 `
  -p 9000:9000 `
  -e CLICKHOUSE_PASSWORD=clickhouse123 `
  clickhouse/clickhouse-server:latest
```

**Verify it's running:**
```powershell
docker ps | findstr clickhouse
```

Should show: `clickhouse-variant-db` with status "Up"

---

## **STEP 3: Start Backend API**

Open a new PowerShell/Terminal and run:

```powershell
cd e:\4dnas\contabo-api
npm run dev
```

**Should show:**
```
╔════════════════════════════════════════╗
║   4DNA Variant API   Running           ║
║   http://localhost:3002               ║
╚════════════════════════════════════════╝
```

**Keep this terminal open!**

---

## **STEP 4: Start Rust Parser**

Open another PowerShell/Terminal and run:

```powershell
cd e:\4dnas\contabo-api\dna-parser
cargo run --release
```

**Should show:**
```
╔════════════════════════════════════════╗
║  🦀 Rust DNA Parser                    ║
║  http://127.0.0.1:3003                ║
╚════════════════════════════════════════╝
```

**Keep this terminal open!**

---

## **STEP 5: Start Frontend**

Open another PowerShell/Terminal and run:

```powershell
cd e:\4dnas
npm run dev
```

**Should show:**
```
▲ Next.js 14.2.23
- Local:        http://localhost:3000
✓ Ready in 30s
```

**Keep this terminal open!**

---

## **STEP 6: Test!**

Now open browser:
```
http://localhost:3000
```

Upload file:
```
test-files/synthetic-1000k-variants.txt
```

---

## ✅ **QUICK START CHECKLIST:**

- [ ] Docker Desktop started (check system tray)
- [ ] ClickHouse running (`docker ps`)
- [ ] Backend API running (Terminal 1 - port 3002)
- [ ] Rust Parser running (Terminal 2 - port 3003)
- [ ] Frontend running (Terminal 3 - port 3000)
- [ ] Browser open to http://localhost:3000

---

## 🔍 **VERIFY ALL SERVICES:**

```powershell
# Check Docker
docker ps

# Check ClickHouse
curl http://localhost:8123

# Check Backend API
curl http://localhost:3002/api/health

# Check Frontend
curl http://localhost:3000
```

All should respond without errors!

---

## 📝 **COMMON ISSUES:**

### **"Docker daemon not running"**
→ Start Docker Desktop first, wait for it to fully start

### **"Port already in use"**
→ Close any existing terminals running these services

### **"Cannot find module"**
→ Run `npm install` in the directory first

---

## 🎯 **THAT'S IT!**

After all 5 steps, you're ready to test the 1M variant file!
