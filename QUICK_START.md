# 🚀 Quick Start - Auto Deploy to Contabo

Follow these steps to set up automatic deployment from GitHub to Contabo.

---

## ⚡ 5-Minute Setup

### Step 1: Setup Contabo Server (One-time)

SSH into your Contabo server and run:

```bash
# Download and run setup script
cd ~
wget https://raw.githubusercontent.com/YOUR_USERNAME/4dna/main/scripts/setup-contabo.sh
chmod +x setup-contabo.sh
./setup-contabo.sh
```

Or manually:

```bash
# Clone your repository
cd /var/www
git clone https://github.com/YOUR_USERNAME/4dna.git
cd 4dna

# Install dependencies and build
npm install
npm run build

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### Step 2: Generate SSH Key

On your **local machine**:

```bash
ssh-keygen -t rsa -b 4096 -f ~/.ssh/github_contabo -N ""
```

Copy public key to Contabo:

```bash
ssh-copy-id -i ~/.ssh/github_contabo.pub your-username@your-contabo-ip
```

### Step 3: Add GitHub Secrets

Go to: **GitHub Repo** → **Settings** → **Secrets and variables** → **Actions**

Add these secrets:

```
CONTABO_HOST: your-server-ip (e.g., 123.45.67.89)
CONTABO_USERNAME: root (or your username)
CONTABO_SSH_KEY: (paste ENTIRE private key from ~/.ssh/github_contabo)
CONTABO_PORT: 22
```

To get your private key:

```bash
# Windows (PowerShell)
Get-Content ~/.ssh/github_contabo | Set-Clipboard

# Mac/Linux
cat ~/.ssh/github_contabo | pbcopy
```

### Step 4: Push to Deploy! 🎉

```bash
git add .
git commit -m "Setup auto deployment"
git push origin main
```

**That's it!** Your site will automatically deploy to Contabo.

---

## 📊 Monitor Deployment

### On GitHub
- Go to **Actions** tab
- Watch the deployment progress

### On Contabo
```bash
# Check status
pm2 status

# View logs
pm2 logs 4dna

# Monitor in real-time
pm2 monit
```

---

## 🔧 Common Commands

### On Contabo Server

```bash
# View application status
pm2 status

# View logs (last 100 lines)
pm2 logs 4dna --lines 100

# Restart application
pm2 restart 4dna

# Stop application
pm2 stop 4dna

# View detailed info
pm2 info 4dna

# Manual deployment
cd /var/www/4dna
bash scripts/deploy.sh
```

### From Local Machine

```bash
# Deploy to production
git push origin main

# Check deployment status
# (Go to GitHub Actions tab)

# SSH into Contabo
ssh your-username@your-contabo-ip

# View remote logs
ssh your-username@your-contabo-ip "pm2 logs 4dna --lines 50 --nostream"
```

---

## 🌐 Setup Domain (Optional)

### 1. Install Nginx

```bash
sudo apt install nginx -y
```

### 2. Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/4dna
```

Paste this configuration:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 3. Enable Site

```bash
sudo ln -s /etc/nginx/sites-available/4dna /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 4. Install SSL Certificate

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## 🐛 Troubleshooting

### Deployment Failed?

1. **Check GitHub Actions logs**
   - Go to Actions tab
   - Click on failed workflow
   - Read error messages

2. **Check Contabo server**
   ```bash
   ssh your-username@your-contabo-ip
   pm2 logs 4dna --lines 100
   ```

3. **Test SSH connection**
   ```bash
   ssh -i ~/.ssh/github_contabo your-username@your-contabo-ip
   ```

### Application Not Working?

```bash
# Check if app is running
pm2 status

# View errors
pm2 logs 4dna --err --lines 50

# Restart app
pm2 restart 4dna

# Check port 3000
netstat -tulpn | grep :3000

# Check Nginx (if using)
sudo nginx -t
sudo systemctl status nginx
```

### Can't Connect to Server?

```bash
# Test connection
ping your-contabo-ip

# Test SSH
ssh your-username@your-contabo-ip

# Check firewall
sudo ufw status
```

---

## 📚 Additional Resources

- [Full Deployment Guide](./DEPLOYMENT_GUIDE.md)
- [PM2 Documentation](https://pm2.keymetrics.io/docs/usage/quick-start/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [GitHub Actions](https://docs.github.com/en/actions)

---

## ✅ Verification Checklist

- [ ] Contabo server accessible via SSH
- [ ] Node.js and PM2 installed on server
- [ ] Project cloned in `/var/www/4dna`
- [ ] Application runs with `pm2 start`
- [ ] SSH key generated and added to Contabo
- [ ] GitHub secrets configured
- [ ] `.github/workflows/deploy.yml` exists
- [ ] First deployment successful
- [ ] Domain pointed to server (optional)
- [ ] SSL certificate installed (optional)

---

Need help? Check the full [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed instructions!
