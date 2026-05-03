# Fix Google OAuth Error - Step by Step

## ❌ Current Error

```
Error 400: redirect_uri_mismatch
redirect_uri=https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

**Translation:** Google doesn't recognize this redirect URI. You need to add it.

---

## ✅ Fix in 3 Minutes

### Step 1: Open Google Cloud Console

Click this link: https://console.cloud.google.com/apis/credentials

### Step 2: Find Your OAuth Client

Look for:
```
OAuth 2.0 Client ID
Name: Web client 1 (or similar)
Client ID: 392273278771-rkoa63bij85vrm20qb1vogji43g0umfe
```

Click on it to edit.

### Step 3: Add Redirect URI

Scroll down to **Authorized redirect URIs**

Click **+ ADD URI**

Paste this EXACT URL:
```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

### Step 4: Add Localhost (for testing)

Click **+ ADD URI** again

Paste:
```
http://localhost:3000
```

### Step 5: Save

Click **SAVE** button at the bottom

### Step 6: Wait 5 Minutes

Google needs time to update. Grab a coffee ☕

### Step 7: Test

1. Go to your app: http://localhost:3000/sign-in
2. Click "Continue with Google"
3. Should work now! ✅

---

## 📸 Visual Guide

### What You Should See:

```
┌─────────────────────────────────────────┐
│ Edit OAuth client                       │
├─────────────────────────────────────────┤
│                                         │
│ Name: Web client 1                      │
│                                         │
│ Client ID:                              │
│ 392273278771-rkoa63bij85vrm20qb1...    │
│                                         │
│ Authorized JavaScript origins           │
│ ┌─────────────────────────────────┐    │
│ │ http://localhost:3000           │    │
│ └─────────────────────────────────┘    │
│ [+ ADD URI]                             │
│                                         │
│ Authorized redirect URIs                │
│ ┌─────────────────────────────────┐    │
│ │ https://hxasxwcbatbhjzqhauxl... │ ← ADD THIS
│ └─────────────────────────────────┘    │
│ ┌─────────────────────────────────┐    │
│ │ http://localhost:3000           │ ← ADD THIS
│ └─────────────────────────────────┘    │
│ [+ ADD URI]                             │
│                                         │
│                    [CANCEL]  [SAVE]     │
└─────────────────────────────────────────┘
```

---

## ⚠️ Common Mistakes

### ❌ Wrong: Adding to JavaScript Origins
```
Authorized JavaScript origins
└─ https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback  ← WRONG!
```

### ✅ Correct: Adding to Redirect URIs
```
Authorized redirect URIs
└─ https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback  ← CORRECT!
```

---

## 🔍 Verify It's Added

After saving, you should see:

```
Authorized redirect URIs
1. https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
2. http://localhost:3000
```

---

## 🧪 Test Checklist

After waiting 5 minutes:

- [ ] Go to http://localhost:3000/sign-in
- [ ] Click "Continue with Google" button
- [ ] Google login page opens
- [ ] Select your account
- [ ] Redirects back to your app
- [ ] You're logged in and on dashboard ✅

---

## 🚨 Still Not Working?

### Issue 1: Still getting error after 5 minutes

**Solution:** Clear browser cache and try again. Sometimes Google caches the old config.

### Issue 2: Different error appears

**Solution:** Share the new error message.

### Issue 3: Can't find OAuth client in console

**Solution:** 
1. Make sure you're in the correct Google Cloud project
2. Check if you're using the right Google account
3. Look under "APIs & Services" → "Credentials"

---

## 📋 Copy-Paste URLs

### For Authorized redirect URIs:

```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

```
http://localhost:3000
```

### For Authorized JavaScript origins:

```
http://localhost:3000
```

---

## ✅ Final Check

Your Google OAuth client should have:

**Authorized JavaScript origins:**
- `http://localhost:3000`

**Authorized redirect URIs:**
- `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback`
- `http://localhost:3000`

---

## 🎯 Quick Summary

1. Open: https://console.cloud.google.com/apis/credentials
2. Click your OAuth client
3. Add to **Authorized redirect URIs**: `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback`
4. Add to **Authorized redirect URIs**: `http://localhost:3000`
5. Click SAVE
6. Wait 5 minutes
7. Test login

Done! 🎉
