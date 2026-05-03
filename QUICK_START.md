# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Run Database Migration (2 minutes)

1. Open your [Supabase Dashboard](https://supabase.com/dashboard)
2. Go to **SQL Editor**
3. Copy the entire contents of `QUICK_SETUP.sql`
4. Paste and click **Run**
5. ✅ Done! Database is ready

### Step 2: Configure Polar (2 minutes)

1. Sign up at [Polar.sh](https://polar.sh) if you haven't
2. Get your credentials from Polar dashboard
3. Update `.env.local`:

```env
POLAR_ACCESS_TOKEN=your_token_here
POLAR_ORGANIZATION_ID=your_org_id_here
POLAR_SERVER=sandbox
```

### Step 3: Test Everything (1 minute)

```bash
# Start your dev server
npm run dev

# Visit these URLs:
# 1. http://localhost:3000/pricing (should show pricing)
# 2. Sign in as: abdousentore@gmail.com
# 3. http://localhost:3000/admin (admin dashboard)
```

## ✅ What You Get

### Dynamic Pricing
- Pricing automatically syncs from Polar
- Features update when you change Polar products
- Automatic fallback if Polar is down
- 5-minute caching for performance

### Admin Dashboard
- **URL**: `/admin`
- **Email**: `abdousentore@gmail.com`
- View all users
- Block/unblock users
- Delete users
- View traffic analytics
- Refresh pricing

### Analytics Tracking
- Automatic page visit tracking
- User email tracking (logged in)
- Anonymous session tracking
- Top pages report
- Unique visitor counting

### User Management
- Block users (auto sign-out)
- Delete users (removes all data)
- View user subscriptions
- Track user activity

## 📋 Quick Checklist

- [ ] Database migration completed
- [ ] Polar credentials added to `.env.local`
- [ ] Products created in Polar
- [ ] Tested pricing page
- [ ] Signed in as superadmin
- [ ] Accessed admin dashboard
- [ ] Tested user blocking
- [ ] Verified analytics tracking

## 🔧 Troubleshooting

### Pricing not showing?
- Check Polar credentials in `.env.local`
- Verify products exist in Polar
- Check browser console for errors
- Fallback pricing should still work

### Can't access admin?
- Verify email is exactly `abdousentore@gmail.com`
- Check database migration ran successfully
- Clear browser cookies and try again

### Analytics not tracking?
- Check browser console for errors
- Verify `page_visits` table exists
- Ensure JavaScript is enabled

## 📚 Full Documentation

- **Complete Guide**: `ADMIN_FEATURES_GUIDE.md`
- **Implementation Details**: `IMPLEMENTATION_SUMMARY.md`
- **Database Setup**: `QUICK_SETUP.sql`

## 🎯 Next Steps

1. Create products in Polar with benefits
2. Test all admin features
3. Monitor analytics
4. Manage users as needed
5. Deploy to production

---

**Need Help?** Check `ADMIN_FEATURES_GUIDE.md` for detailed instructions.
