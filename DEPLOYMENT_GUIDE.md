# Automatic Deployment to Contabo - Setup Guide

This guide will help you set up automatic deployment from GitHub to your Contabo server.

## 📋 Prerequisites

1. **GitHub Repository**: Your code is pushed to GitHub
2. **Contabo Server**: SSH access to your server
3. **Node.js**: Installed on Contabo server
4. **PM2**: Process manager installed on Contabo (recommended)

---

## 🔧 Setup Steps

### 1. Configure Your Contabo Server

SSH into your Contabo server and set up the project:

```bash
# SSH into your Contabo server
ssh your-username@your-contabo-ip

# Navigate to web directory
cd /var/www

# Clone your repository (first time only)
git clone https://github.com/YOUR_USERNAME/4dna.git
cd 4dna

# Install dependencies
npm install

# Build the project
npm run build

# Install PM2 globally (if not already installed)
npm install -g pm2

# Start the application with PM2
pm2 start npm --name "4dna" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 to start on server reboot
pm2 startup
```

### 2. Generate SSH Key for GitHub Actions

On your **local machine** or **Contabo server**, generate an SSH key:

```bash
# Generate SSH key (press Enter for all prompts)
ssh-keygen -t rsa -b 4096 -C "github-actions" -f ~/.ssh/github_actions_rsa

# Display the public key
cat ~/.ssh/github_actions_rsa.pub

# Display the private key (keep this SECRET)
cat ~/.ssh/github_actions_rsa
```

### 3. Add Public Key to Contabo Server

```bash
# On your Contabo server, add the public key to authorized_keys
echo "YOUR_PUBLIC_KEY_HERE" >> ~/.ssh/authorized_keys

# Set proper permissions
chmod 600 ~/.ssh/authorized_keys
chmod 700 ~/.ssh
```

### 4. Configure GitHub Secrets

Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

Add these secrets:

| Secret Name | Value | Description |
|------------|-------|-------------|
| `CONTABO_HOST` | `your-server-ip` | Your Contabo server IP address |
| `CONTABO_USERNAME` | `root` or `your-username` | SSH username |
| `CONTABO_SSH_KEY` | Private key content | The entire private key from `~/.ssh/github_actions_rsa` |
| `CONTABO_PORT` | `22` | SSH port (usually 22) |
| `NEXT_PUBLIC_API_URL` | `https://your-domain.com/api` | Your API URL (if needed) |

**To add the SSH key:**
1. Copy the ENTIRE private key including:
   ```
   -----BEGIN OPENSSH PRIVATE KEY-----
   [key content]
   -----END OPENSSH PRIVATE KEY-----
   ```
2. Paste it into the `CONTABO_SSH_KEY` secret

### 5. Update Deployment Script

Edit `.github/workflows/deploy.yml` and update these values:

```yaml
branches:
  - main  # Change to 'master' if that's your main branch

script: |
  cd /var/www/4dna  # Change to YOUR project path on Contabo
  git pull origin main
  npm ci
  npm run build
  pm2 restart 4dna  # Change '4dna' to your PM2 app name
```

---

## 🚀 How It Works

1. **Push to GitHub**: When you push code to the `main` branch
2. **GitHub Actions Triggered**: Workflow starts automatically
3. **Build**: Code is built on GitHub servers
4. **Deploy**: Code is pulled and rebuilt on Contabo server
5. **Restart**: Application is restarted with PM2

---

## 📝 Usage

Simply push your code to GitHub:

```bash
git add .
git commit -m "Your commit message"
git push origin main
```

The deployment will happen automatically! 🎉

---

## 🔍 Monitor Deployment

### Check GitHub Actions
1. Go to your GitHub repository
2. Click on **Actions** tab
3. You'll see the deployment progress

### Check Contabo Server
```bash
# Check PM2 status
pm2 status

# View PM2 logs
pm2 logs 4dna

# Restart manually if needed
pm2 restart 4dna
```

---

## 🛠️ Alternative: Using Docker

If you prefer Docker, update the deployment script:

```yaml
script: |
  cd /var/www/4dna
  git pull origin main
  docker-compose down
  docker-compose up -d --build
```

---

## 🔐 Security Best Practices

1. **Never commit secrets** to your repository
2. **Use SSH keys** instead of passwords
3. **Limit SSH key permissions** (read-only for GitHub key)
4. **Enable firewall** on Contabo server
5. **Use HTTPS** for your domain
6. **Keep dependencies updated**

---

## 🐛 Troubleshooting

### Deployment Fails
- Check GitHub Actions logs for errors
- Verify all secrets are correctly set
- Test SSH connection manually: `ssh -i ~/.ssh/github_actions_rsa user@server`

### Application Not Starting
```bash
# Check PM2 logs
pm2 logs 4dna --lines 100

# Check if port is in use
netstat -tulpn | grep :3000

# Restart PM2
pm2 restart 4dna
```

### Build Fails
- Check Node.js version on Contabo matches your local version
- Clear `node_modules` and `.next` folders, then rebuild
- Check environment variables are properly set

---

## 📞 Support

If you encounter issues:
1. Check GitHub Actions logs
2. SSH into Contabo and check PM2 logs
3. Verify all secrets are correctly configured
4. Ensure SSH key has proper permissions

---

## ✅ Verification Checklist

- [ ] Contabo server is accessible via SSH
- [ ] Project is cloned on Contabo server
- [ ] PM2 is installed and running the app
- [ ] SSH key is generated and added to Contabo
- [ ] All GitHub secrets are configured
- [ ] Deployment workflow file is committed to repository
- [ ] First test deployment is successful

---

## 🎯 Next Steps

After setup:
1. Push a small change to test automatic deployment
2. Monitor the GitHub Actions tab
3. Verify the changes are live on your Contabo server
4. Set up domain and SSL certificate (if not already done)

Happy deploying! 🚀
