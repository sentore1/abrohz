# 4-DNA - Genetic Analysis Platform

A comprehensive DNA analysis platform with dynamic pricing, admin dashboard, and analytics tracking.

## 🆕 New Features (May 2026)

### ⚡ Dynamic Pricing with Polar.sh
- Pricing automatically syncs from Polar.sh
- Features update when you change Polar products
- Automatic fallback if Polar is unavailable
- 5-minute caching for optimal performance

### 🎛️ Superadmin Dashboard
- Complete user management system
- Traffic analytics and insights
- Block/unblock users with one click
- Delete users and all associated data
- Force refresh pricing from Polar

### 📊 Analytics Tracking
- Automatic page visit tracking
- User activity monitoring
- Top pages report
- Unique visitor counting
- Session-based tracking

**Superadmin Email**: `abdousentore@gmail.com`

**Admin Dashboard**: [/admin](http://localhost:3000/admin)

## 📚 Documentation

### Quick Start
- **[5-Minute Setup Guide](QUICK_START.md)** - Get started immediately
- **[Quick Setup SQL](QUICK_SETUP.sql)** - Database setup in one file

### Complete Guides
- **[Admin Features Guide](ADMIN_FEATURES_GUIDE.md)** - Complete feature documentation
- **[Implementation Summary](IMPLEMENTATION_SUMMARY.md)** - Technical details
- **[Architecture Overview](ARCHITECTURE.md)** - System architecture
- **[Deployment Checklist](DEPLOYMENT_CHECKLIST.md)** - Production deployment

### Admin System
- **[Admin System README](README_ADMIN_SYSTEM.md)** - Complete admin system guide

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Database
Run `QUICK_SETUP.sql` in your Supabase SQL Editor

### 3. Configure Environment
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Polar.sh
POLAR_ACCESS_TOKEN=your_polar_token
POLAR_ORGANIZATION_ID=your_org_id
POLAR_SERVER=sandbox

# Other configs...
```

### 4. Run Development Server
```bash
npm run dev
```

Visit:
- **Main Site**: http://localhost:3000
- **Pricing**: http://localhost:3000/pricing
- **Admin Dashboard**: http://localhost:3000/admin (sign in as superadmin)

## 🎯 Key Features

### For Users
- DNA analysis and insights
- Personalized health recommendations
- Genetic ancestry mapping
- Fitness and nutrition guidance
- Secure data handling

### For Admins
- User management (block, delete, view)
- Traffic analytics and insights
- Dynamic pricing management
- Real-time statistics
- Top pages tracking

## 🔐 Admin Access

**Superadmin Email**: `abdousentore@gmail.com`

### Admin Routes
- `/admin` - Main dashboard
- `/admin/users` - User management
- `/admin/analytics` - Traffic analytics
- `/admin/pricing` - Pricing management

### Admin Features
- View all users with subscription status
- Block/unblock users (auto sign-out)
- Delete users and associated data
- View traffic statistics (7, 30, 90 days)
- See most visited pages
- Track unique visitors
- Force refresh pricing from Polar

## 📊 Analytics

### What Gets Tracked
- Page visits with timestamps
- User activity (logged in users)
- Anonymous sessions
- Top pages
- Unique visitors
- User agent and referrer

### Privacy
- Anonymous visitors tracked by session only
- No personal data beyond email for logged-in users
- Blocked users cannot generate analytics

## 💰 Pricing Management

### How It Works
1. Create products in [Polar.sh](https://polar.sh)
2. Add monthly and yearly prices
3. Add benefits (these become features)
4. Changes reflect automatically within 5 minutes
5. Or use admin refresh button for instant update

### Fallback Pricing
If Polar is unavailable, system uses:
- **Basic**: $40/month
- **Premium**: $99/month (popular)
- **Enterprise**: $6000/month

## 🛠️ Tech Stack

- **Framework**: Next.js 14
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Payments**: Polar.sh
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Analytics**: Custom tracking system

## 📁 Project Structure

```
├── src/
│   ├── app/
│   │   ├── admin/              # Admin dashboard pages
│   │   ├── api/                # API routes
│   │   ├── dashboard/          # User dashboard
│   │   └── pricing/            # Pricing page
│   ├── components/             # React components
│   └── lib/
│       ├── polar-pricing.ts    # Dynamic pricing service
│       ├── admin.ts            # Admin operations
│       └── analytics.ts        # Analytics tracking
├── supabase/
│   └── migrations/             # Database migrations
├── QUICK_SETUP.sql             # Quick database setup
└── Documentation files...
```

## 🔧 Development

### Run Development Server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Start Production Server
```bash
npm start
```

## 🚀 Deployment

See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) for complete deployment guide.

### Quick Checklist
- [ ] Run database migration
- [ ] Set production environment variables
- [ ] Configure Polar products
- [ ] Test all features
- [ ] Deploy to production
- [ ] Verify everything works

## 📖 Documentation Index

### Setup & Configuration
- [Quick Start Guide](QUICK_START.md) - 5-minute setup
- [Quick Setup SQL](QUICK_SETUP.sql) - Database setup
- [Deployment Checklist](DEPLOYMENT_CHECKLIST.md) - Production deployment

### Features & Usage
- [Admin Features Guide](ADMIN_FEATURES_GUIDE.md) - Complete feature docs
- [Admin System README](README_ADMIN_SYSTEM.md) - Admin system overview

### Technical Documentation
- [Implementation Summary](IMPLEMENTATION_SUMMARY.md) - Technical details
- [Architecture Overview](ARCHITECTURE.md) - System architecture
- [Polar Integration](README_POLAR_INTEGRATION.md) - Polar.sh integration

## 🔐 Security

- Row Level Security (RLS) on all tables
- Middleware protection for admin routes
- Superadmin email verification
- Automatic signout for blocked users
- API authorization checks
- Session-based tracking

## 📞 Support

### Documentation
Check the relevant documentation file for your issue:
- Setup issues → [QUICK_START.md](QUICK_START.md)
- Feature questions → [ADMIN_FEATURES_GUIDE.md](ADMIN_FEATURES_GUIDE.md)
- Technical details → [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)
- Deployment → [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)

### External Support
- **Polar Issues**: [Polar Support](https://polar.sh/support)
- **Supabase Issues**: [Supabase Support](https://supabase.com/support)

## 🎉 Success Criteria

Your system is working when:
- ✅ Pricing page shows Polar data
- ✅ Features update from Polar benefits
- ✅ Admin dashboard is accessible
- ✅ User blocking works
- ✅ Analytics tracking is active
- ✅ No errors in console

## 📝 License

Private project - All rights reserved

## 🙏 Acknowledgments

- [Polar.sh](https://polar.sh) - Payment and subscription management
- [Supabase](https://supabase.com) - Database and authentication
- [Next.js](https://nextjs.org) - React framework
- [Tailwind CSS](https://tailwindcss.com) - Styling

---

**Version**: 1.0.0
**Last Updated**: May 3, 2026
**Superadmin**: abdousentore@gmail.com

For detailed information, see [README_ADMIN_SYSTEM.md](README_ADMIN_SYSTEM.md)
