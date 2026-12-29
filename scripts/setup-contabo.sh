#!/bin/bash

# Initial setup script for Contabo server
# Run this script ONCE on your Contabo server to set up everything

set -e  # Exit on error

echo "🔧 Setting up Contabo server for 4DNA deployment..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js (using NodeSource)
echo "📥 Installing Node.js..."
if ! command -v node &> /dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt install -y nodejs
fi

echo "✅ Node.js version: $(node -v)"
echo "✅ npm version: $(npm -v)"

# Install PM2 globally
echo "📥 Installing PM2..."
if ! command -v pm2 &> /dev/null; then
  sudo npm install -g pm2
fi

echo "✅ PM2 version: $(pm2 -v)"

# Create project directory
echo "📁 Creating project directory..."
sudo mkdir -p /var/www/4dna
sudo chown -R $USER:$USER /var/www/4dna

# Setup PM2 log directory
echo "📁 Setting up PM2 logs..."
sudo mkdir -p /var/log/pm2
sudo chown -R $USER:$USER /var/log/pm2

# Clone repository
echo "📥 Cloning repository..."
cd /var/www
if [ -d "4dna/.git" ]; then
  echo "Repository already exists, skipping clone..."
else
  read -p "Enter your GitHub repository URL: " REPO_URL
  git clone $REPO_URL 4dna
fi

cd 4dna

# Install dependencies
echo "📦 Installing project dependencies..."
npm install

# Create .env.local file
echo "📝 Creating environment file..."
if [ ! -f .env.local ]; then
  cat > .env.local << EOF
# Environment Configuration
NODE_ENV=production
PORT=3000

# Add your environment variables here
# NEXT_PUBLIC_API_URL=https://your-domain.com/api
# DATABASE_URL=your-database-url
# JWT_SECRET=your-secret-key
EOF
  echo "⚠️  Please edit .env.local and add your environment variables!"
fi

# Build the application
echo "🔨 Building application..."
npm run build

# Start with PM2
echo "🚀 Starting application with PM2..."
pm2 start ecosystem.config.js
pm2 save

# Setup PM2 to start on boot
echo "🔄 Configuring PM2 to start on boot..."
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp /home/$USER
pm2 save

# Install Nginx (optional)
read -p "Do you want to install Nginx as reverse proxy? (y/n): " INSTALL_NGINX
if [[ $INSTALL_NGINX == "y" ]]; then
  echo "📥 Installing Nginx..."
  sudo apt install -y nginx
  
  # Create Nginx configuration
  echo "📝 Creating Nginx configuration..."
  read -p "Enter your domain name (e.g., 4dna.com): " DOMAIN_NAME
  
  sudo tee /etc/nginx/sites-available/4dna << EOF
server {
    listen 80;
    server_name $DOMAIN_NAME www.$DOMAIN_NAME;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

  # Enable site
  sudo ln -sf /etc/nginx/sites-available/4dna /etc/nginx/sites-enabled/
  sudo nginx -t
  sudo systemctl restart nginx
  
  echo "✅ Nginx configured for domain: $DOMAIN_NAME"
  echo "📌 Next steps:"
  echo "   1. Point your domain DNS to this server IP"
  echo "   2. Install SSL certificate with: sudo certbot --nginx -d $DOMAIN_NAME -d www.$DOMAIN_NAME"
fi

# Setup firewall
echo "🔥 Configuring firewall..."
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw --force enable

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📊 Application status:"
pm2 status
echo ""
echo "📝 Next steps:"
echo "   1. Configure your GitHub secrets for automatic deployment"
echo "   2. Edit /var/www/4dna/.env.local with your environment variables"
echo "   3. Push code to GitHub to trigger automatic deployment"
echo ""
echo "🔗 Useful commands:"
echo "   pm2 status          - Check application status"
echo "   pm2 logs 4dna       - View application logs"
echo "   pm2 restart 4dna    - Restart application"
echo "   pm2 monit           - Monitor application"
echo ""
