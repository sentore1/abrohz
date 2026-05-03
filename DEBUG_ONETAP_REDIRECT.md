# Debug Google One Tap Redirect Issue

## 🐛 Problem

Google One Tap login succeeds but doesn't redirect to dashboard - stays on sign-in page.

## ✅ Fix Applied

I've updated your code to:
1. Add console logging to see what's happening
2. Remove the `setTimeout` delay
3. Check if user data exists before redirecting
4. Better error handling

## 🔍 How to Debug

### Step 1: Open Browser Console

1. Press `F12` to open DevTools
2. Go to **Console** tab
3. Keep it open

### Step 2: Try One Tap Login

1. Go to `/sign-in`
2. Click on Google One Tap popup
3. Watch the console for messages

### Step 3: Check Console Output

You should see:

```
Google One Tap: Starting sign in...
Google One Tap: Sign in response: { data: {...}, error: null }
Google One Tap: Success! User: your-email@gmail.com
Google One Tap: Redirecting to dashboard...
```

Then it should redirect to `/dashboard`.

---

## 🚨 Possible Issues & Solutions

### Issue 1: Error in Console

**If you see:**
```
Google One Tap: Error: [some error message]
```

**Common errors:**

#### Error: "Invalid token"
**Cause:** Google token expired or invalid
**Fix:** 
- Refresh the page
- Try again
- Check if Google OAuth is properly configured

#### Error: "User not found"
**Cause:** Supabase can't create/find user
**Fix:**
- Check Supabase Auth settings
- Verify Google provider is enabled in Supabase

#### Error: "signInWithIdToken is not a function"
**Cause:** Old Supabase client version
**Fix:**
```bash
npm install @supabase/supabase-js@latest
```

---

### Issue 2: No Console Messages

**If you see nothing in console:**

**Cause:** One Tap callback not firing

**Fix:**
1. Check if Google script loaded:
   ```javascript
   // In console, type:
   window.google
   ```
   Should show an object, not `undefined`

2. Check if One Tap initialized:
   ```javascript
   // In console, type:
   window.google?.accounts?.id
   ```
   Should show an object

3. Refresh page and try again

---

### Issue 3: Redirects but Immediately Back

**If it redirects to dashboard then back to sign-in:**

**Cause:** Middleware or auth check failing

**Check:**
1. Open `/dashboard` directly
2. If it redirects back to `/sign-in`, check middleware
3. Look for this file: `src/middleware.ts`

**Fix:** Check if session is being set properly

---

### Issue 4: Success Message Shows But No Redirect

**If you see "Login successful" but no redirect:**

**Cause:** `window.location.href` not working

**Fix:** Try using Next.js router instead:

```typescript
import { useRouter } from "next/navigation";

const router = useRouter();

// In callback:
router.push("/dashboard");
router.refresh();
```

---

## 🧪 Manual Testing Steps

### Test 1: Check if Login Works

1. Open browser console (F12)
2. Go to `/sign-in`
3. Click One Tap
4. Check console for:
   - ✅ "Starting sign in..."
   - ✅ "Success! User: ..."
   - ✅ "Redirecting to dashboard..."

### Test 2: Check Supabase Session

After One Tap login, in console type:

```javascript
const supabase = createClient();
const { data } = await supabase.auth.getSession();
console.log("Session:", data.session);
```

Should show a session object with user data.

### Test 3: Manual Redirect

After One Tap login, in console type:

```javascript
window.location.href = "/dashboard";
```

If this works, the issue is in the callback code.

---

## 🔧 Alternative Fix (If Still Not Working)

If the redirect still doesn't work, try this approach:

### Option 1: Use Router Instead of window.location

```typescript
const router = useRouter();

// In handleGoogleCallback:
if (data?.user) {
  console.log("Redirecting with router...");
  router.push("/dashboard");
  router.refresh();
}
```

### Option 2: Force Reload

```typescript
if (data?.user) {
  console.log("Redirecting with reload...");
  window.location.replace("/dashboard");
}
```

### Option 3: Add Delay Back (Last Resort)

```typescript
if (data?.user) {
  console.log("Redirecting in 1 second...");
  setTimeout(() => {
    window.location.href = "/dashboard";
  }, 1000);
}
```

---

## 📋 Checklist

Before testing:

- [ ] Code updated (already done ✅)
- [ ] Browser console open (F12)
- [ ] On `/sign-in` page
- [ ] Google One Tap popup visible
- [ ] Ready to click and watch console

After clicking One Tap:

- [ ] Console shows "Starting sign in..."
- [ ] Console shows "Sign in response"
- [ ] Console shows "Success! User: ..."
- [ ] Console shows "Redirecting to dashboard..."
- [ ] Page redirects to `/dashboard`
- [ ] User is logged in

---

## 🎯 Expected Flow

```
1. User clicks One Tap
   ↓
2. Google returns credential token
   ↓
3. handleGoogleCallback() called
   ↓
4. supabase.auth.signInWithIdToken()
   ↓
5. Success! User data returned
   ↓
6. window.location.href = "/dashboard"
   ↓
7. Page redirects
   ↓
8. User sees dashboard ✅
```

---

## 🆘 Still Not Working?

### Share These Details:

1. **Console output** - Copy all messages
2. **Any errors** - Red text in console
3. **Network tab** - Check if API calls succeed
4. **What happens** - Does it show success message?
5. **Browser** - Chrome, Firefox, Edge?

### Quick Checks:

```javascript
// In console after One Tap:

// Check 1: Is user logged in?
const { data } = await supabase.auth.getUser();
console.log("User:", data.user);

// Check 2: Is session valid?
const { data: session } = await supabase.auth.getSession();
console.log("Session:", session);

// Check 3: Can we redirect manually?
window.location.href = "/dashboard";
```

---

## 💡 Pro Tips

1. **Always check console first** - Errors show there
2. **Clear cache** - Old code might be cached
3. **Try incognito** - Fresh browser state
4. **Check Network tab** - See if API calls fail
5. **Disable extensions** - They might interfere

---

## ✅ Success Indicators

You'll know it's working when:
- ✅ Console shows all log messages
- ✅ No errors in console
- ✅ "Redirecting to dashboard..." appears
- ✅ Page actually redirects
- ✅ Dashboard loads
- ✅ User is logged in

Test it now and check the console! 🚀
