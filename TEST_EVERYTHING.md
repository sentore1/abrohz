# 🧪 Complete Testing Guide

Follow these steps in order to verify everything works.

---

## ✅ Step 1: Database Migration (REQUIRED FIRST!)

### Option A: Using Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project: `hxasxwcbatbhjzqhauxl`

2. **Run the Migration**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"
   - Open the file `QUICK_SETUP.sql` in your project
   - Copy ALL the contents
   - Paste into the SQL Editor
   - Click "Run" (or press Ctrl+Enter)
   - Wait for "Success" message

3. **Verify Tables Created**
   - Click "Table Editor" in left sidebar
   - You should see:
     - ✅ `users` table (should already exist)
     - ✅ `page_visits` table (NEW)
   - Click on `users` table
   - Check columns include:
     - ✅ `is_blocked` (NEW)
     - ✅ `is_superadmin` (NEW)

### Option B: Using Supabase CLI (Advanced)

```bash
# If you have Supabase CLI installed
supabase db push
```

---

## ✅ Step 2: Configure Polar (Optional but Recommended)

### Get Polar Credentials

1. **Sign up/Login to Polar**
   - Go to: https://polar.sh
   - Sign up or log in
   - Create an organization if you don't have one

2. **Get Organization ID**
   - Go to Settings
   - Copy your Organization ID (starts with `org_`)

3. **Create Access Token**
   - Go to Settings > API
   - Click "Create Access Token"
   - Give it a name: "4DNA Production"
   - Copy the token (starts with `polar_oat_`)

4. **Update .env.local**
   ```env
   POLAR_ACCESS_TOKEN=polar_oat_YOUR_REAL_TOKEN_HERE
   POLAR_ORGANIZATION_ID=org_YOUR_REAL_ORG_ID_HERE
   POLAR_SERVER=sandbox
   ```

5. **Create Products in Polar** (Optional for now)
   - Go to Products
   - Create 3 products: Basic, Premium, Enterprise
   - Add prices and benefits
   - (You can skip this for now - fallback pricing will work)

---

## ✅ Step 3: Start the Development Server

```bash
# Make sure you're in the project directory
cd e:/4dnas

# Install dependencies (if not already done)
npm install

# Start the development server
npm run dev
```

**Expected Output:**
```
> 4-dna@0.1.0 dev
> next dev

  ▲ Next.js 14.2.23
  - Local:        http://localhost:3000
  - Environments: .env.local

 ✓ Ready in 2.3s
```

---

## ✅ Step 4: Test Basic Functionality

### Test 1: Homepage
```
URL: http://localhost:3000
Expected: Homepage loads without errors
Check: Open browser console (F12) - should have no red errors
```

### Test 2: Pricing Page
```
URL: http://localhost:3000/pricing
Expected: 
  - 3 pricing cards show (Basic, Premium, Enterprise)
  - If Polar configured: Shows Polar pricing
  - If Polar NOT configured: Shows fallback pricing ($40, $99, $6000)
  - "Premium" card has "POPULAR" badge
Check: Browser console for errors
```

---

## ✅ Step 5: Test Authentication

### Test 1: Sign In Page
```
URL: http://localhost:3000/sign-in
Expected: Sign in form appears
Action: Try to sign in with: abdousentore@gmail.com
```

**If user doesn't exist:**
```
URL: http://localhost:3000/sign-up
Action: Sign up with abdousentore@gmail.com
Expected: Account created, automatically set as superadmin
```

---

## ✅ Step 6: Test Admin Dashboard

### Test 1: Access Admin Dashboard
```
URL: http://localhost:3000/admin
Expected: 
  - If signed in as abdousentore@gmail.com: Admin dashboard shows
  - If NOT signed in: Redirected to /sign-in
  - If signed in as different user: Redirected to /dashboard
```

### Test 2: Check Admin Stats
```
On /admin page, verify you see:
  - ✅ Total Users (should show at least 1)
  - ✅ Active Subscriptions (may be 0)
  - ✅ Total Visits (may be 0 initially)
  - ✅ Unique Visitors (may be 0 initially)
  - ✅ Quick action buttons
  - ✅ Most Visited Pages section
```

### Test 3: Check Navbar
```
Expected: 
  - "Admin" link appears in navbar (blue text)
  - Only visible when signed in as superadmin
```

---

## ✅ Step 7: Test User Management

### Test 1: View Users
```
URL: http://localhost:3000/admin/users
Expected:
  - List of all users shows
  - Your email (abdousentore@gmail.com) appears
  - Filter buttons work: [All] [Active] [Blocked]
```

### Test 2: Block User (Create Test User First)
```
1. Open incognito window
2. Go to http://localhost:3000/sign-up
3. Sign up with test email: test@example.com
4. Go back to admin window
5. Go to /admin/users
6. Find test@example.com
7. Click [Block] button
8. Expected: User shows [Blocked] badge
9. In incognito window, try to access any page
10. Expected: User is signed out, redirected to sign-in
```

### Test 3: Unblock User
```
1. In admin window, find blocked user
2. Click [Unblock] button
3. Expected: [Blocked] badge disappears
4. In incognito window, sign in as test user
5. Expected: Can sign in successfully
```

---

## ✅ Step 8: Test Analytics

### Test 1: Generate Some Traffic
```
1. Visit several pages:
   - http://localhost:3000
   - http://localhost:3000/pricing
   - http://localhost:3000/features
   - http://localhost:3000/dashboard
2. Refresh each page 2-3 times
3. Wait 10 seconds
```

### Test 2: View Analytics
```
URL: http://localhost:3000/admin/analytics
Expected:
  - Total Visits shows number > 0
  - Unique Visitors shows 1 or more
  - Most Visited Pages shows the pages you visited
  - Recent Visits shows your visits with timestamps
```

### Test 3: Time Range Filters
```
On /admin/analytics:
1. Click [7 Days] button
2. Click [30 Days] button
3. Click [90 Days] button
Expected: Data updates for each time range
```

---

## ✅ Step 9: Test Pricing Management

### Test 1: Access Pricing Management
```
URL: http://localhost:3000/admin/pricing
Expected:
  - "How it works" section shows
  - "Refresh Pricing from Polar" button shows
  - Configuration section shows
  - Instructions section shows
```

### Test 2: Refresh Pricing
```
On /admin/pricing:
1. Click "Refresh Pricing from Polar" button
2. Expected:
   - If Polar configured: Success message appears
   - If Polar NOT configured: Uses fallback pricing
3. Go to /pricing page
4. Expected: Pricing still displays correctly
```

---

## ✅ Step 10: Check for Errors

### Browser Console
```
1. Open browser DevTools (F12)
2. Go to Console tab
3. Visit each page:
   - /
   - /pricing
   - /dashboard
   - /admin
   - /admin/users
   - /admin/analytics
   - /admin/pricing
4. Check for red errors
5. Expected: No critical errors (warnings are OK)
```

### Server Console
```
Check your terminal where npm run dev is running
Look for:
  - ✅ No red error messages
  - ⚠️ Warnings are OK
  - ✅ Requests should show 200 status codes
```

---

## 🔍 Common Issues & Solutions

### Issue: "Cannot access /admin"
**Solution:**
```sql
-- Run in Supabase SQL Editor
UPDATE users 
SET is_superadmin = TRUE 
WHERE email = 'abdousentore@gmail.com';
```

### Issue: "page_visits table does not exist"
**Solution:** Run the database migration (Step 1)

### Issue: "Pricing shows fallback"
**Solution:** This is normal if Polar is not configured. Either:
1. Configure Polar credentials in .env.local
2. Or use fallback pricing (works fine for testing)

### Issue: "Analytics shows 0 visits"
**Solution:** 
1. Visit some pages first
2. Wait 10 seconds
3. Refresh analytics page
4. Check browser console for errors

### Issue: "Admin link not showing"
**Solution:**
1. Sign out completely
2. Clear browser cookies
3. Sign in again as abdousentore@gmail.com

---

## ✅ Success Checklist

Mark each item when it works:

### Database
- [ ] Migration ran successfully
- [ ] `page_visits` table exists
- [ ] `users` table has `is_blocked` column
- [ ] `users` table has `is_superadmin` column

### Authentication
- [ ] Can sign up
- [ ] Can sign in
- [ ] Can sign out
- [ ] Superadmin email works

### Pages Load
- [ ] Homepage loads
- [ ] Pricing page loads
- [ ] Dashboard loads
- [ ] Admin dashboard loads

### Admin Features
- [ ] Can access /admin
- [ ] Can view users list
- [ ] Can block user
- [ ] Can unblock user
- [ ] Can view analytics
- [ ] Can refresh pricing
- [ ] "Admin" link shows in navbar

### Analytics
- [ ] Page visits are tracked
- [ ] Analytics show correct data
- [ ] Time range filters work
- [ ] Recent visits show

### No Errors
- [ ] No console errors
- [ ] No server errors
- [ ] All pages load correctly

---

## 📊 Quick Test Commands

### Check if server is running
```bash
curl http://localhost:3000
# Should return HTML
```

### Check API endpoints
```bash
# This will fail with 401 (expected - needs auth)
curl http://localhost:3000/api/admin/users
```

### Check database connection
```bash
# In Supabase SQL Editor
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM page_visits;
```

---

## 🎯 What Should Work Now

### ✅ Working Features
1. **Dynamic Pricing**
   - Pricing page loads
   - Shows 3 plans
   - Features display
   - Fallback works if Polar not configured

2. **Admin Dashboard**
   - Accessible at /admin
   - Shows statistics
   - Quick action buttons work

3. **User Management**
   - View all users
   - Block/unblock users
   - Filter users
   - Delete users

4. **Analytics**
   - Track page visits
   - View statistics
   - Time range filters
   - Recent visits

5. **Security**
   - Only superadmin can access /admin
   - Blocked users are signed out
   - RLS policies protect data

### ⚠️ Optional Features (Need Configuration)
1. **Polar Integration**
   - Needs real Polar credentials
   - Fallback pricing works without it

2. **Email Notifications**
   - Already configured with Gmail
   - Should work for password resets

---

## 🚀 Next Steps After Testing

### If Everything Works:
1. ✅ Configure Polar with real credentials
2. ✅ Create products in Polar
3. ✅ Test with real users
4. ✅ Deploy to production

### If Issues Found:
1. Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. Review error messages
3. Check database migration
4. Verify environment variables

---

## 📞 Need Help?

### Documentation
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - Fix common issues
- [ADMIN_FEATURES_GUIDE.md](ADMIN_FEATURES_GUIDE.md) - Feature details
- [QUICK_START.md](QUICK_START.md) - Setup guide

### Check These First
1. Database migration completed?
2. Server running without errors?
3. Signed in as correct email?
4. Browser console clear of errors?

---

**Start Testing Now!**

1. Run database migration (Step 1)
2. Start dev server (Step 3)
3. Follow tests in order
4. Check off items as you go

Good luck! 🎉
