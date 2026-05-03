# Fix Origin Mismatch Error - Google OAuth

## ❌ New Error

```
Error 400: origin_mismatch
You can't sign in to this app because it doesn't comply with Google's OAuth 2.0 policy.
Register the JavaScript origin in the Google Cloud Console.
```

## 🎯 What This Means

Google doesn't recognize the **domain/origin** where your app is running. You need to add it to **Authorized JavaScript origins**.

---

## ✅ Quick Fix

### Step 1: Find Your Current URL

Look at your browser address bar. What URL are you using?

**Common options:**
- `http://localhost:3000` (local development)
- `http://127.0.0.1:3000` (local development)
- `https://yourdomain.com` (production)
- `https://yourdomain.vercel.app` (Vercel deployment)
- `https://yourdomain.netlify.app` (Netlify deployment)

### Step 2: Go to Google Cloud Console

Link: https://console.cloud.google.com/apis/credentials

### Step 3: Click Your OAuth Client

Client ID: `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`

### Step 4: Add to "Authorized JavaScript origins"

Click **+ ADD URI** under **Authorized JavaScript origins**

Add these:

```
http://localhost:3000
```

```
http://127.0.0.1:3000
```

If you're on production, also add:
```
https://yourdomain.com
```

### Step 5: Verify "Authorized redirect URIs"

Make sure these are also added:

```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

```
http://localhost:3000
```

### Step 6: Save

Click **SAVE** at the bottom

### Step 7: Wait 5 Minutes

Google needs time to propagate changes.

### Step 8: Test Again

Refresh your page and try "Continue with Google" again.

---

## 📋 Complete Configuration

Your Google OAuth client should have:

### Authorized JavaScript origins
```
http://localhost:3000
http://127.0.0.1:3000
https://yourdomain.com (if deployed)
```

### Authorized redirect URIs
```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
http://localhost:3000
http://127.0.0.1:3000
```

---

## 🔍 How to Check Your Current Origin

### Method 1: Browser Console

1. Open browser DevTools (F12)
2. Go to Console tab
3. Type: `window.location.origin`
4. Press Enter
5. Copy the result and add it to Google Console

### Method 2: Look at Address Bar

If you see:
- `http://localhost:3000/sign-in` → Origin is `http://localhost:3000`
- `http://127.0.0.1:3000/sign-in` → Origin is `http://127.0.0.1:3000`
- `https://myapp.com/sign-in` → Origin is `https://myapp.com`

---

## 📸 Visual Guide

### What You Should See in Google Console:

```
┌─────────────────────────────────────────┐
│ Edit OAuth client                       │
├─────────────────────────────────────────┤
│                                         │
│ Authorized JavaScript origins           │
│ ┌─────────────────────────────────┐    │
│ │ http://localhost:3000           │ ← ADD
│ └─────────────────────────────────┘    │
│ ┌─────────────────────────────────┐    │
│ │ http://127.0.0.1:3000           │ ← ADD
│ └─────────────────────────────────┘    │
│ [+ ADD URI]                             │
│                                         │
│ Authorized redirect URIs                │
│ ┌─────────────────────────────────┐    │
│ │ https://hxasxwcbatbhjzqhauxl... │ ← ALREADY ADDED
│ └─────────────────────────────────┘    │
│ ┌─────────────────────────────────┐    │
│ │ http://localhost:3000           │ ← ADD
│ └─────────────────────────────────┘    │
│ [+ ADD URI]                             │
│                                         │
│                    [CANCEL]  [SAVE]     │
└─────────────────────────────────────────┘
```

---

## ⚠️ Common Mistakes

### ❌ Wrong: Adding origin to redirect URIs
```
Authorized redirect URIs
└─ http://localhost:3000  ← WRONG SECTION!
```

### ✅ Correct: Adding origin to JavaScript origins
```
Authorized JavaScript origins
└─ http://localhost:3000  ← CORRECT!
```

---

## 🚨 Still Not Working?

### Issue 1: Using different port

If you're running on a different port (e.g., 3001), add:
```
http://localhost:3001
```

### Issue 2: Using HTTPS locally

If you have HTTPS locally, add:
```
https://localhost:3000
```

### Issue 3: Deployed to production

Add your production domain:
```
https://yourdomain.com
```

---

## 🧪 Test Checklist

After waiting 5 minutes:

- [ ] Added `http://localhost:3000` to JavaScript origins
- [ ] Added `http://127.0.0.1:3000` to JavaScript origins
- [ ] Added redirect URIs (from previous step)
- [ ] Clicked SAVE
- [ ] Waited 5 minutes
- [ ] Cleared browser cache (Ctrl+Shift+Delete)
- [ ] Refreshed page
- [ ] Clicked "Continue with Google"
- [ ] Should work! ✅

---

## 📋 Copy-Paste URLs

### For Authorized JavaScript origins:

```
http://localhost:3000
```

```
http://127.0.0.1:3000
```

### For Authorized redirect URIs:

```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

```
http://localhost:3000
```

---

## 🎯 Quick Summary

**Problem:** Google doesn't recognize your website's origin

**Solution:** Add your origin to "Authorized JavaScript origins"

**What to add:**
1. `http://localhost:3000` (JavaScript origins)
2. `http://127.0.0.1:3000` (JavaScript origins)
3. `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback` (Redirect URIs)
4. `http://localhost:3000` (Redirect URIs)

**Time:** 5 minutes to propagate

**Then:** Test again! ✅

---

## ✅ Final Configuration

After adding everything, your OAuth client should look like this:

**Authorized JavaScript origins:**
- ✅ `http://localhost:3000`
- ✅ `http://127.0.0.1:3000`

**Authorized redirect URIs:**
- ✅ `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback`
- ✅ `http://localhost:3000`

Click SAVE → Wait 5 minutes → Test! 🎉
