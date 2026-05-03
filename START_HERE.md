# 🚀 START HERE - Quick Test Guide

## What You Need to Do Right Now

### ✅ Step 1: Run Database Migration (5 minutes)

**This is REQUIRED before anything else works!**

1. Open https://supabase.com/dashboard
2. Select your project
3. Click "SQL Editor" in sidebar
4. Click "New Query"
5. Open `QUICK_SETUP.sql` file in your project
6. Copy ALL contents
7. Paste into SQL Editor
8. Click "Run"
9. Wait for "Success" ✅

**Done? Great! Now continue...**

---

### ✅ Step 2: Start Development Server (1 minute)

```bash
npm run dev
```

Wait for:
```
✓ Ready in 2.3s
Local: http://localhost:3000
```

---

### ✅ Step 3: Quick Tests (5 minutes)

#### Test 1: Homepage
Open: http://localhost:3000
✅ Should load without errors

#### Test 2: Pricing Page
Open: http://localhost:3000/pricing
✅ Should show 3 pricing cards
✅ Prices: $40, $99, $6000 (fallback pricing)
✅ Premium has "POPULAR" badge

#### Test 3: Sign In
Open: http://localhost:3000/sign-in
✅ Sign in form appears

**If you don't have an account:**
- Go to http://localhost:3000/sign-up
- Sign up with: `abdousentore@gmail.com`
- This email is automatically superadmin!

#### Test 4: Admin Dashboard
Open: http://localhost:3000/admin
✅ Admin dashboard shows (if signed in as abdousentore@gmail.com)
✅ Shows statistics
✅ "Admin" link appears in navbar (blue text)

#### Test 5: User Management
Open: http://localhost:3000/admin/users
✅ Shows list of users
✅ Your email appears in list

#### Test 6: Analytics
Open: http://localhost:3000/admin/analytics
✅ Shows analytics dashboard
✅ May show 0 visits initially (normal)

---

## ✅ Everything Working?

If all 6 tests passed, you're done! 🎉

### What Works Now:
- ✅ Dynamic pricing (using fallback)
- ✅ Admin dashboard
- ✅ User management
- ✅ Analytics tracking
- ✅ User blocking system

### Optional: Configure Polar

To get real pricing from Polar instead of fallback:

1. Sign up at https://polar.sh
2. Get your credentials
3. Update `.env.local`:
   ```env
   POLAR_ACCESS_TOKEN=your_real_token
   POLAR_ORGANIZATION_ID=your_real_org_id
   ```
4. Restart server: `npm run dev`

---

## ❌ Something Not Working?

### Common Issues:

**"Cannot access /admin"**
```sql
-- Run in Supabase SQL Editor:
UPDATE users 
SET is_superadmin = TRUE 
WHERE email = 'abdousentore@gmail.com';
```

**"page_visits table does not exist"**
- You didn't run the database migration
- Go back to Step 1

**"Pricing page shows error"**
- Check browser console (F12)
- Check server terminal for errors
- Fallback pricing should still work

**"Admin link not showing"**
- Sign out completely
- Clear cookies
- Sign in again as abdousentore@gmail.com

---

## 📚 More Information

- **Complete Testing**: [TEST_EVERYTHING.md](TEST_EVERYTHING.md)
- **Troubleshooting**: [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
- **Features Guide**: [ADMIN_FEATURES_GUIDE.md](ADMIN_FEATURES_GUIDE.md)
- **Quick Start**: [QUICK_START.md](QUICK_START.md)

---

## 🎯 Summary

**What to do:**
1. ✅ Run database migration (QUICK_SETUP.sql)
2. ✅ Start server (npm run dev)
3. ✅ Test 6 URLs above
4. ✅ Done!

**Time needed:** ~10 minutes

**Superadmin email:** abdousentore@gmail.com

**Questions?** Check [TEST_EVERYTHING.md](TEST_EVERYTHING.md)

---

Good luck! 🚀
