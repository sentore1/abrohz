# 📋 Setup Checklist - Visual Guide

Print this page and check off items as you complete them!

---

## ✅ Phase 1: Database Setup

### Step 1: Open Supabase
- [ ] Go to https://supabase.com/dashboard
- [ ] Select your project
- [ ] Click on "SQL Editor" in sidebar

### Step 2: Run Migration
- [ ] Open `QUICK_SETUP.sql` file
- [ ] Copy entire contents
- [ ] Paste into SQL Editor
- [ ] Click "Run" button
- [ ] Wait for "Success" message

### Step 3: Verify Tables
- [ ] Go to "Table Editor" in sidebar
- [ ] Verify `page_visits` table exists
- [ ] Check `users` table has `is_blocked` column
- [ ] Check `users` table has `is_superadmin` column

**✅ Database setup complete!**

---

## ✅ Phase 2: Polar Configuration

### Step 1: Sign Up/Login
- [ ] Go to https://polar.sh
- [ ] Sign up or log in
- [ ] Create organization (if new)

### Step 2: Get Credentials
- [ ] Go to Settings > API
- [ ] Copy Organization ID
- [ ] Create Access Token
- [ ] Copy Access Token
- [ ] Save both securely

### Step 3: Update Environment
- [ ] Open `.env.local` file
- [ ] Add `POLAR_ACCESS_TOKEN=your_token`
- [ ] Add `POLAR_ORGANIZATION_ID=your_org_id`
- [ ] Add `POLAR_SERVER=sandbox`
- [ ] Save file

**✅ Polar configured!**

---

## ✅ Phase 3: Create Products

### Product 1: Basic Plan
- [ ] Go to Polar Dashboard > Products
- [ ] Click "Create Product"
- [ ] Name: "Basic"
- [ ] Description: "Perfect for getting started"
- [ ] Add monthly price: $40
- [ ] Add yearly price: $400
- [ ] Add benefits:
  - [ ] Dashboard
  - [ ] DNA Results (all tabs)
  - [ ] Genetic Map
  - [ ] Settings
- [ ] Save product

### Product 2: Premium Plan
- [ ] Click "Create Product"
- [ ] Name: "Premium"
- [ ] Description: "Most comprehensive analysis"
- [ ] Add monthly price: $99
- [ ] Add yearly price: $990
- [ ] Add benefits:
  - [ ] All Basic Features
  - [ ] Playground
  - [ ] Analytics
  - [ ] Fitness
  - [ ] Nutrition
  - [ ] PDF Download
- [ ] Add metadata: `popular: "true"`
- [ ] Save product

### Product 3: Enterprise Plan
- [ ] Click "Create Product"
- [ ] Name: "Enterprise"
- [ ] Description: "Complete solution for teams"
- [ ] Add monthly price: $6000
- [ ] Add yearly price: $60000
- [ ] Add benefits:
  - [ ] All Premium Features
  - [ ] Experiments
  - [ ] Comparison
  - [ ] Templates
  - [ ] Community
- [ ] Save product

**✅ Products created!**

---

## ✅ Phase 4: Test Locally

### Step 1: Start Server
- [ ] Open terminal
- [ ] Run `npm run dev`
- [ ] Wait for "Ready" message
- [ ] Note the URL (usually http://localhost:3000)

### Step 2: Test Pricing Page
- [ ] Open browser
- [ ] Go to http://localhost:3000/pricing
- [ ] Verify 3 pricing cards show
- [ ] Check prices match Polar
- [ ] Verify features display correctly
- [ ] Check "Premium" has "POPULAR" badge

### Step 3: Sign In as Superadmin
- [ ] Go to http://localhost:3000/sign-in
- [ ] Enter email: `abdousentore@gmail.com`
- [ ] Enter password
- [ ] Click "Sign In"
- [ ] Verify signed in successfully

### Step 4: Test Admin Dashboard
- [ ] Look for "Admin" link in navbar (blue text)
- [ ] Click "Admin" link
- [ ] Should see admin dashboard
- [ ] Verify stats show:
  - [ ] Total Users
  - [ ] Active Subscriptions
  - [ ] Total Visits
  - [ ] Unique Visitors
- [ ] Check "Most Visited Pages" section

**✅ Local testing complete!**

---

## ✅ Phase 5: Test Admin Features

### Test User Management
- [ ] Go to `/admin/users`
- [ ] Verify user list shows
- [ ] Create test user (sign up with different email)
- [ ] Find test user in list
- [ ] Click "Block" button
- [ ] Verify user shows [Blocked] badge
- [ ] Try to sign in as test user (should fail)
- [ ] Click "Unblock" button
- [ ] Try to sign in as test user (should work)

### Test Analytics
- [ ] Go to `/admin/analytics`
- [ ] Verify "Total Page Visits" shows number
- [ ] Verify "Unique Visitors" shows number
- [ ] Check "Most Visited Pages" has data
- [ ] Check "Recent Visits" has entries
- [ ] Try different time ranges (7, 30, 90 days)

### Test Pricing Management
- [ ] Go to `/admin/pricing`
- [ ] Read "How it works" section
- [ ] Click "Refresh Pricing from Polar"
- [ ] Wait for success message
- [ ] Go back to `/pricing`
- [ ] Verify pricing still correct

**✅ Admin features tested!**

---

## ✅ Phase 6: Production Deployment

### Step 1: Prepare for Production
- [ ] Run `npm run build` locally
- [ ] Fix any build errors
- [ ] Verify no TypeScript errors
- [ ] Test production build locally

### Step 2: Configure Production Environment
- [ ] Set all environment variables in hosting platform
- [ ] Change `POLAR_SERVER` to `production`
- [ ] Use production Polar credentials
- [ ] Verify all vars are set

### Step 3: Deploy
- [ ] Deploy to hosting platform
- [ ] Wait for deployment to complete
- [ ] Check deployment logs for errors
- [ ] Note production URL

### Step 4: Verify Production
- [ ] Visit production pricing page
- [ ] Verify pricing loads correctly
- [ ] Sign in as superadmin
- [ ] Access admin dashboard
- [ ] Test one feature from each section
- [ ] Check for console errors

**✅ Production deployment complete!**

---

## ✅ Phase 7: Post-Deployment

### Week 1 Tasks
- [ ] Monitor error logs daily
- [ ] Check analytics data quality
- [ ] Verify pricing updates correctly
- [ ] Test admin features regularly
- [ ] Document any issues

### Week 2-4 Tasks
- [ ] Review analytics insights
- [ ] Optimize slow queries
- [ ] Adjust cache duration if needed
- [ ] Gather user feedback
- [ ] Plan improvements

### Monthly Tasks
- [ ] Review admin action logs
- [ ] Check database growth
- [ ] Optimize analytics queries
- [ ] Update documentation
- [ ] Plan new features

**✅ Post-deployment monitoring active!**

---

## 📊 Quick Reference

### Important URLs
```
Local:
- Pricing: http://localhost:3000/pricing
- Admin: http://localhost:3000/admin
- Users: http://localhost:3000/admin/users
- Analytics: http://localhost:3000/admin/analytics
- Pricing Mgmt: http://localhost:3000/admin/pricing

Production:
- Replace localhost:3000 with your domain
```

### Important Credentials
```
Superadmin Email: abdousentore@gmail.com
Polar Dashboard: https://polar.sh
Supabase Dashboard: https://supabase.com/dashboard
```

### Important Files
```
Database Setup: QUICK_SETUP.sql
Quick Start: QUICK_START.md
Features Guide: ADMIN_FEATURES_GUIDE.md
Troubleshooting: TROUBLESHOOTING.md
```

---

## 🎯 Success Criteria

Your setup is complete when ALL of these are true:

- ✅ Database migration ran successfully
- ✅ Polar credentials configured
- ✅ Products created in Polar
- ✅ Pricing page shows Polar data
- ✅ Features display from Polar benefits
- ✅ Admin dashboard accessible
- ✅ User blocking works
- ✅ Analytics tracking active
- ✅ Pricing refresh works
- ✅ No console errors
- ✅ Production deployed
- ✅ Monitoring active

---

## 🚨 If Something Goes Wrong

### Quick Fixes
1. **Restart dev server**: Stop (Ctrl+C) and run `npm run dev`
2. **Clear browser cache**: Hard refresh (Ctrl+Shift+R)
3. **Sign out and in**: Clear cookies and sign in again
4. **Check console**: Look for error messages

### Get Help
- Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
- Review [ADMIN_FEATURES_GUIDE.md](ADMIN_FEATURES_GUIDE.md)
- Check Polar/Supabase documentation

---

## 📝 Notes Section

Use this space to write notes during setup:

```
Date Started: _______________

Issues Encountered:
_________________________________
_________________________________
_________________________________

Solutions Found:
_________________________________
_________________________________
_________________________________

Completion Date: _______________

Deployed By: _______________
```

---

## 🎉 Congratulations!

When all checkboxes are checked, you're done!

**Next Steps:**
1. Monitor system for first week
2. Review analytics insights
3. Optimize based on data
4. Plan new features

---

**Version**: 1.0.0
**Last Updated**: May 3, 2026
**Status**: Ready for Setup

Print this page and check off items as you go! ✅
