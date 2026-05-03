# Google OAuth Complete Setup - Final Checklist

## 🎯 You Need to Add BOTH Origins AND Redirect URIs

You've encountered two errors:
1. ✅ `redirect_uri_mismatch` - Need to add redirect URIs
2. ⚠️ `origin_mismatch` - Need to add JavaScript origins

Let's fix both at once!

---

## ✅ Complete Fix (One Time Setup)

### Step 1: Open Google Cloud Console

https://console.cloud.google.com/apis/credentials

### Step 2: Click Your OAuth Client

Look for: `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`

### Step 3: Add ALL These URLs

#### Section A: Authorized JavaScript origins

Click **+ ADD URI** and add:

```
http://localhost:3000
```

Click **+ ADD URI** again and add:

```
http://127.0.0.1:3000
```

#### Section B: Authorized redirect URIs

Click **+ ADD URI** and add:

```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

Click **+ ADD URI** again and add:

```
http://localhost:3000
```

### Step 4: Click SAVE

### Step 5: Wait 5 Minutes ⏰

Google needs time to update. This is important!

### Step 6: Clear Browser Cache

Press `Ctrl + Shift + Delete` and clear cache.

### Step 7: Test

1. Go to http://localhost:3000/sign-in
2. Click "Continue with Google"
3. Should work! ✅

---

## 📋 Final Configuration Checklist

Your Google OAuth client should have:

### ✅ Authorized JavaScript origins (2 entries)
- [ ] `http://localhost:3000`
- [ ] `http://127.0.0.1:3000`

### ✅ Authorized redirect URIs (2 entries)
- [ ] `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback`
- [ ] `http://localhost:3000`

---

## 📸 What It Should Look Like

```
┌──────────────────────────────────────────────────┐
│ OAuth 2.0 Client ID                              │
│ Client ID: 392273278771-rkoa63bij85vrm20qb1...  │
├──────────────────────────────────────────────────┤
│                                                  │
│ Authorized JavaScript origins                    │
│ ┌──────────────────────────────────────────┐    │
│ │ 1. http://localhost:3000                 │    │
│ └──────────────────────────────────────────┘    │
│ ┌──────────────────────────────────────────┐    │
│ │ 2. http://127.0.0.1:3000                 │    │
│ └──────────────────────────────────────────┘    │
│ [+ ADD URI]                                      │
│                                                  │
│ Authorized redirect URIs                         │
│ ┌──────────────────────────────────────────┐    │
│ │ 1. https://hxasxwcbatbhjzqhauxl.supabase │    │
│ │    .co/auth/v1/callback                  │    │
│ └──────────────────────────────────────────┘    │
│ ┌──────────────────────────────────────────┐    │
│ │ 2. http://localhost:3000                 │    │
│ └──────────────────────────────────────────┘    │
│ [+ ADD URI]                                      │
│                                                  │
│                         [CANCEL]  [SAVE] ←CLICK │
└──────────────────────────────────────────────────┘
```

---

## 🔍 Understanding the Two Sections

### Authorized JavaScript origins
**What:** The domain where your app runs
**Why:** Google needs to know where the login button is clicked from
**Example:** `http://localhost:3000`

### Authorized redirect URIs
**What:** Where Google sends users after login
**Why:** Security - prevents malicious redirects
**Example:** `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback`

---

## 🚨 Troubleshooting

### Still getting `redirect_uri_mismatch`?

Check:
- [ ] Added `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback` to **redirect URIs**
- [ ] Waited 5 minutes
- [ ] Cleared browser cache

### Still getting `origin_mismatch`?

Check:
- [ ] Added `http://localhost:3000` to **JavaScript origins**
- [ ] Added `http://127.0.0.1:3000` to **JavaScript origins**
- [ ] Waited 5 minutes
- [ ] Cleared browser cache

### Different error?

Share the error message and I'll help!

---

## 🧪 Testing Steps

1. **Open browser** (Chrome/Edge/Firefox)
2. **Go to** http://localhost:3000/sign-in
3. **Click** "Continue with Google" button
4. **Select** your Google account
5. **Should redirect** to dashboard
6. **Check** you're logged in ✅

---

## 📱 For Production Deployment

When you deploy to production, add:

### Authorized JavaScript origins
```
https://yourdomain.com
```

### Authorized redirect URIs
```
https://yourdomain.com
```

---

## ✅ Success Indicators

You'll know it's working when:
- ✅ No error messages
- ✅ Google login page opens
- ✅ Can select account
- ✅ Redirects back to your app
- ✅ You're logged in
- ✅ Redirected to dashboard

---

## 🎯 Quick Copy-Paste

### For Authorized JavaScript origins:
```
http://localhost:3000
http://127.0.0.1:3000
```

### For Authorized redirect URIs:
```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
http://localhost:3000
```

---

## ⏰ Timeline

- **Now:** Add URLs to Google Console
- **+0 min:** Click SAVE
- **+5 min:** Google updates (wait!)
- **+5 min:** Clear browser cache
- **+6 min:** Test login
- **+6 min:** Success! 🎉

---

## 💡 Pro Tips

1. **Always wait 5 minutes** after saving in Google Console
2. **Clear browser cache** before testing
3. **Use incognito mode** to test fresh
4. **Check browser console** (F12) for errors
5. **Try both localhost and 127.0.0.1** if one doesn't work

---

## 🔗 Quick Links

- **Google Cloud Console:** https://console.cloud.google.com/apis/credentials
- **Your Client ID:** `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`
- **Supabase Project:** `hxasxwcbatbhjzqhauxl`

---

## ✅ Final Checklist

Before testing:

- [ ] Opened Google Cloud Console
- [ ] Found OAuth client
- [ ] Added `http://localhost:3000` to JavaScript origins
- [ ] Added `http://127.0.0.1:3000` to JavaScript origins
- [ ] Added Supabase callback to redirect URIs
- [ ] Added `http://localhost:3000` to redirect URIs
- [ ] Clicked SAVE
- [ ] Waited 5 minutes
- [ ] Cleared browser cache
- [ ] Ready to test!

---

## 🎉 After It Works

Once Google login works:
- ✅ Users can sign in with Google
- ✅ Users can sign up with Google
- ✅ Google One Tap also works
- ✅ No more OAuth errors

Enjoy! 🚀
