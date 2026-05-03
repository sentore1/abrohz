# Troubleshooting Guide

## Common Issues and Solutions

### 🔴 Pricing Issues

#### Issue: Pricing page shows fallback pricing instead of Polar data

**Symptoms:**
- Pricing shows $40, $99, $6000
- Features are generic
- No Polar-specific data

**Solutions:**

1. **Check Polar Credentials**
   ```bash
   # Verify in .env.local
   POLAR_ACCESS_TOKEN=polar_oat_xxxxx  # Should start with polar_oat_
   POLAR_ORGANIZATION_ID=org_xxxxx     # Should start with org_
   POLAR_SERVER=sandbox                # or production
   ```

2. **Verify Products Exist in Polar**
   - Log in to Polar.sh
   - Go to Products
   - Ensure at least one product exists
   - Check products have prices and benefits

3. **Check Browser Console**
   ```javascript
   // Look for errors like:
   "Error fetching Polar products"
   "Polar client not initialized"
   ```

4. **Force Refresh**
   - Go to `/admin/pricing`
   - Click "Refresh Pricing from Polar"
   - Check for success message

5. **Test Polar API Directly**
   ```bash
   # Test if Polar API is accessible
   curl -H "Authorization: Bearer YOUR_TOKEN" \
        https://api.polar.sh/v1/products
   ```

---

#### Issue: Pricing not updating after Polar changes

**Symptoms:**
- Changed pricing in Polar
- Website still shows old pricing
- Waited more than 5 minutes

**Solutions:**

1. **Clear Cache**
   - Go to `/admin/pricing`
   - Click "Refresh Pricing from Polar"
   - Wait for success message

2. **Check Cache Duration**
   - Cache lasts 5 minutes
   - Wait full 5 minutes after change
   - Or use admin refresh button

3. **Verify Polar Changes Saved**
   - Log in to Polar
   - Check product was actually saved
   - Verify prices are correct

4. **Clear Browser Cache**
   ```bash
   # Hard refresh in browser
   Ctrl + Shift + R (Windows/Linux)
   Cmd + Shift + R (Mac)
   ```

---

### 🔴 Admin Access Issues

#### Issue: Cannot access /admin dashboard

**Symptoms:**
- Redirected to /dashboard
- "Forbidden" error
- Admin link not showing in navbar

**Solutions:**

1. **Verify Email**
   ```sql
   -- Check in Supabase SQL Editor
   SELECT email, is_superadmin FROM users 
   WHERE email = 'abdousentore@gmail.com';
   
   -- Should return: is_superadmin = true
   ```

2. **Set Superadmin Manually**
   ```sql
   -- Run in Supabase SQL Editor
   UPDATE users 
   SET is_superadmin = TRUE 
   WHERE email = 'abdousentore@gmail.com';
   ```

3. **Check Database Migration**
   - Verify `is_superadmin` column exists
   - Run `QUICK_SETUP.sql` if not

4. **Clear Cookies**
   - Sign out completely
   - Clear browser cookies
   - Sign in again

5. **Check Middleware**
   - Look for errors in server logs
   - Verify middleware.ts is running
   - Check for TypeScript errors

---

#### Issue: Admin link not showing in navbar

**Symptoms:**
- Signed in as superadmin
- No "Admin" link in navbar
- Can access /admin directly

**Solutions:**

1. **Hard Refresh Browser**
   ```bash
   Ctrl + Shift + R (Windows/Linux)
   Cmd + Shift + R (Mac)
   ```

2. **Check Database**
   ```sql
   SELECT is_superadmin FROM users 
   WHERE email = 'abdousentore@gmail.com';
   ```

3. **Sign Out and In**
   - Sign out completely
   - Clear cookies
   - Sign in again

4. **Check Console Errors**
   - Open browser console
   - Look for JavaScript errors
   - Check network tab for failed requests

---

### 🔴 Analytics Issues

#### Issue: Page visits not being tracked

**Symptoms:**
- Analytics shows 0 visits
- Recent visits empty
- Top pages empty

**Solutions:**

1. **Check page_visits Table**
   ```sql
   -- Run in Supabase SQL Editor
   SELECT COUNT(*) FROM page_visits;
   
   -- Should return number > 0
   ```

2. **Verify Table Exists**
   ```sql
   -- Check if table exists
   SELECT * FROM page_visits LIMIT 1;
   
   -- If error, run QUICK_SETUP.sql
   ```

3. **Check Browser Console**
   ```javascript
   // Look for errors like:
   "Error tracking page visit"
   "Failed to fetch"
   ```

4. **Verify JavaScript Enabled**
   - Analytics requires JavaScript
   - Check browser settings
   - Disable ad blockers

5. **Check RLS Policies**
   ```sql
   -- Verify RLS policies exist
   SELECT * FROM pg_policies 
   WHERE tablename = 'page_visits';
   ```

---

#### Issue: Analytics showing wrong data

**Symptoms:**
- Visit counts seem off
- Duplicate entries
- Missing visits

**Solutions:**

1. **Check Time Range**
   - Verify selected time range (7, 30, 90 days)
   - Data older than range won't show

2. **Check for Duplicates**
   ```sql
   -- Find duplicate visits
   SELECT page_path, COUNT(*) 
   FROM page_visits 
   GROUP BY page_path, visited_at 
   HAVING COUNT(*) > 1;
   ```

3. **Verify Session IDs**
   - Clear localStorage
   - Generate new session
   - Test tracking again

---

### 🔴 User Blocking Issues

#### Issue: Blocked user can still access site

**Symptoms:**
- User marked as blocked
- User still signed in
- User can access pages

**Solutions:**

1. **Verify Block Status**
   ```sql
   SELECT email, is_blocked FROM users 
   WHERE email = 'user@example.com';
   ```

2. **Check Middleware**
   - Verify middleware.ts is running
   - Check for errors in logs
   - Restart dev server

3. **Force Sign Out**
   - User may have cached session
   - Wait for next request
   - Middleware will catch it

4. **Clear User Sessions**
   ```sql
   -- In Supabase Dashboard
   -- Go to Authentication > Users
   -- Find user and click "Sign out user"
   ```

---

#### Issue: Cannot unblock user

**Symptoms:**
- Click unblock button
- User still blocked
- No error message

**Solutions:**

1. **Check API Response**
   - Open browser console
   - Check network tab
   - Look for error responses

2. **Verify Permissions**
   ```sql
   -- Check your superadmin status
   SELECT is_superadmin FROM users 
   WHERE id = auth.uid();
   ```

3. **Manual Unblock**
   ```sql
   UPDATE users 
   SET is_blocked = FALSE 
   WHERE email = 'user@example.com';
   ```

4. **Check RLS Policies**
   - Verify superadmin can update users
   - Check policy definitions

---

### 🔴 Database Issues

#### Issue: Migration failed

**Symptoms:**
- SQL errors when running migration
- Tables not created
- Columns missing

**Solutions:**

1. **Check Existing Schema**
   ```sql
   -- Check if users table exists
   SELECT * FROM users LIMIT 1;
   ```

2. **Run Migration Step by Step**
   - Copy one section at a time
   - Run each section separately
   - Identify which part fails

3. **Check for Conflicts**
   ```sql
   -- Check if columns already exist
   SELECT column_name 
   FROM information_schema.columns 
   WHERE table_name = 'users';
   ```

4. **Drop and Recreate**
   ```sql
   -- Only if safe to do so!
   DROP TABLE IF EXISTS page_visits CASCADE;
   -- Then run migration again
   ```

---

#### Issue: RLS policies blocking operations

**Symptoms:**
- "Permission denied" errors
- Cannot insert/update data
- Queries return empty

**Solutions:**

1. **Check RLS Status**
   ```sql
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE schemaname = 'public';
   ```

2. **Verify Policies**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename IN ('users', 'page_visits');
   ```

3. **Test with Service Role**
   - Use service role key for testing
   - Bypasses RLS
   - Helps identify policy issues

4. **Recreate Policies**
   - Drop existing policies
   - Run migration again
   - Test each policy

---

### 🔴 Environment Issues

#### Issue: Environment variables not loading

**Symptoms:**
- "undefined" errors
- Missing configuration
- API calls failing

**Solutions:**

1. **Verify .env.local Exists**
   ```bash
   ls -la .env.local
   ```

2. **Check Variable Names**
   ```bash
   # Must match exactly
   POLAR_ACCESS_TOKEN  # Not POLAR_TOKEN
   POLAR_ORGANIZATION_ID  # Not POLAR_ORG_ID
   ```

3. **Restart Dev Server**
   ```bash
   # Stop server (Ctrl+C)
   npm run dev
   ```

4. **Check for Typos**
   - No spaces around =
   - No quotes unless needed
   - Correct variable names

5. **Verify in Code**
   ```typescript
   console.log(process.env.POLAR_ACCESS_TOKEN);
   // Should not be undefined
   ```

---

### 🔴 Build/Deploy Issues

#### Issue: Build fails in production

**Symptoms:**
- TypeScript errors
- Missing dependencies
- Build timeout

**Solutions:**

1. **Test Build Locally**
   ```bash
   npm run build
   ```

2. **Check TypeScript Errors**
   ```bash
   npx tsc --noEmit
   ```

3. **Verify Dependencies**
   ```bash
   npm install
   ```

4. **Check Environment Variables**
   - Verify all vars set in production
   - Use deployment platform's env var UI

5. **Check Build Logs**
   - Look for specific error messages
   - Check for missing files
   - Verify import paths

---

## Quick Diagnostic Commands

### Check Database
```sql
-- Verify tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public';

-- Check superadmin
SELECT email, is_superadmin FROM users 
WHERE is_superadmin = TRUE;

-- Check blocked users
SELECT email, is_blocked FROM users 
WHERE is_blocked = TRUE;

-- Check recent visits
SELECT * FROM page_visits 
ORDER BY visited_at DESC LIMIT 10;
```

### Check Environment
```bash
# List env vars (be careful with sensitive data)
printenv | grep POLAR
printenv | grep SUPABASE

# Test Polar API
curl -H "Authorization: Bearer $POLAR_ACCESS_TOKEN" \
     https://api.polar.sh/v1/products
```

### Check Logs
```bash
# Development server logs
npm run dev

# Check browser console
# Open DevTools > Console

# Check network requests
# Open DevTools > Network
```

## Getting Help

### Before Asking for Help

1. **Check Documentation**
   - [ADMIN_FEATURES_GUIDE.md](ADMIN_FEATURES_GUIDE.md)
   - [QUICK_START.md](QUICK_START.md)
   - [ARCHITECTURE.md](ARCHITECTURE.md)

2. **Gather Information**
   - Error messages (full text)
   - Browser console logs
   - Server logs
   - Steps to reproduce

3. **Try Basic Fixes**
   - Restart dev server
   - Clear browser cache
   - Sign out and in
   - Hard refresh page

### Where to Get Help

- **Polar Issues**: [Polar Support](https://polar.sh/support)
- **Supabase Issues**: [Supabase Support](https://supabase.com/support)
- **Next.js Issues**: [Next.js Docs](https://nextjs.org/docs)

### What to Include

When reporting an issue:
- Exact error message
- Steps to reproduce
- Expected vs actual behavior
- Browser and version
- Environment (dev/production)
- Relevant code snippets
- Screenshots if applicable

---

**Last Updated**: May 3, 2026
**Version**: 1.0.0
