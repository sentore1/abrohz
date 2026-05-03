# Google OAuth - Complete Fix Guide

## 🎯 You've Encountered 3 Errors (All Fixable!)

1. ✅ `redirect_uri_mismatch` - Fixed by adding redirect URIs
2. ✅ `origin_mismatch` - Fixed by adding JavaScript origins  
3. ⚠️ `org_internal` - Need to change app to "External"

Let's fix all three at once!

---

## ✅ Complete Fix (One Time Setup)

### Part 1: OAuth Consent Screen (Fix org_internal)

**Link:** https://console.cloud.google.com/apis/credentials/consent

#### Step 1: Change to External

1. Click "EDIT APP" or look for User Type setting
2. Select **"External"** (not Internal)
3. Click "SAVE" or "CONTINUE"

#### Step 2: Fill Out App Information

**App Information:**
- App name: `4-DNA`
- User support email: `4brohz@gmail.com` (or your email)

**App domain:**
- Application home page: `http://localhost:3000`

**Developer contact:**
- Email: `4brohz@gmail.com`

Click "SAVE AND CONTINUE"

#### Step 3: Scopes

Should already have:
- `userinfo.email`
- `userinfo.profile`
- `openid`

Click "SAVE AND CONTINUE"

#### Step 4: Test Users (Optional)

For testing, add: `4brohz@gmail.com`

Or skip if you want to publish for everyone.

Click "SAVE AND CONTINUE"

#### Step 5: Publish App

Look for "PUBLISH APP" button and click it.

This makes your app available to everyone!

---

### Part 2: OAuth Credentials (Fix redirect_uri and origin_mismatch)

**Link:** https://console.cloud.google.com/apis/credentials

#### Step 1: Click Your OAuth Client

Client ID: `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`

#### Step 2: Add JavaScript Origins

Under **"Authorized JavaScript origins"**, add:

```
http://localhost:3000
```

```
http://127.0.0.1:3000
```

#### Step 3: Add Redirect URIs

Under **"Authorized redirect URIs"**, add:

```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

```
http://localhost:3000
```

#### Step 4: Save

Click **SAVE** at the bottom.

---

### Part 3: Wait and Test

#### Step 1: Wait 5 Minutes ⏰

Google needs time to propagate changes.

#### Step 2: Clear Browser Cache

Press `Ctrl + Shift + Delete` and clear cache.

#### Step 3: Test

1. Go to http://localhost:3000/sign-in
2. Click "Continue with Google"
3. Sign in with `4brohz@gmail.com`
4. Should work! ✅

---

## 📋 Complete Configuration Checklist

### OAuth Consent Screen

- [ ] User Type: **External** (not Internal)
- [ ] App name: `4-DNA`
- [ ] Support email: Your email
- [ ] Developer email: Your email
- [ ] Publishing status: **In Production** (or Testing with test users)

### OAuth Credentials

**Authorized JavaScript origins:**
- [ ] `http://localhost:3000`
- [ ] `http://127.0.0.1:3000`

**Authorized redirect URIs:**
- [ ] `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback`
- [ ] `http://localhost:3000`

---

## 📸 What It Should Look Like

### OAuth Consent Screen

```
┌─────────────────────────────────────────┐
│ OAuth consent screen                    │
├─────────────────────────────────────────┤
│                                         │
│ Publishing status: In production ✅     │
│ User type: External ✅                  │
│                                         │
│ App name: 4-DNA                         │
│ User support email: 4brohz@gmail.com    │
│                                         │
└─────────────────────────────────────────┘
```

### OAuth Credentials

```
┌─────────────────────────────────────────┐
│ OAuth 2.0 Client ID                     │
├─────────────────────────────────────────┤
│                                         │
│ Authorized JavaScript origins           │
│ 1. http://localhost:3000 ✅            │
│ 2. http://127.0.0.1:3000 ✅            │
│                                         │
│ Authorized redirect URIs                │
│ 1. https://hxasxwcbatbhjzqhauxl...✅   │
│ 2. http://localhost:3000 ✅            │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🚨 Error Reference

### Error 1: redirect_uri_mismatch

**Cause:** Redirect URI not added to Google Console

**Fix:** Add `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback` to redirect URIs

### Error 2: origin_mismatch

**Cause:** JavaScript origin not added to Google Console

**Fix:** Add `http://localhost:3000` to JavaScript origins

### Error 3: org_internal

**Cause:** App is set to "Internal" mode

**Fix:** Change User Type to "External" and publish app

---

## 🧪 Testing Checklist

After completing setup:

- [ ] Waited 5 minutes after saving
- [ ] Cleared browser cache
- [ ] Opened http://localhost:3000/sign-in
- [ ] Clicked "Continue with Google"
- [ ] Google login page opens (no errors)
- [ ] Selected Google account
- [ ] Redirected back to app
- [ ] Logged in successfully
- [ ] Redirected to dashboard
- [ ] Success! ✅

---

## 🎯 Quick Links

- **OAuth Consent Screen:** https://console.cloud.google.com/apis/credentials/consent
- **OAuth Credentials:** https://console.cloud.google.com/apis/credentials
- **Your Client ID:** `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`
- **Supabase Project:** `hxasxwcbatbhjzqhauxl`

---

## 📋 Copy-Paste URLs

### For JavaScript Origins:
```
http://localhost:3000
http://127.0.0.1:3000
```

### For Redirect URIs:
```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
http://localhost:3000
```

---

## ⏰ Timeline

- **Now:** Configure OAuth consent screen (External)
- **+2 min:** Configure OAuth credentials (origins + redirects)
- **+2 min:** Click SAVE and PUBLISH APP
- **+7 min:** Wait 5 minutes for Google to update
- **+7 min:** Clear browser cache
- **+8 min:** Test login
- **+8 min:** Success! 🎉

---

## 💡 Pro Tips

1. **Do consent screen first** - Fix org_internal before other errors
2. **Wait the full 5 minutes** - Google needs time to propagate
3. **Clear cache** - Old errors might be cached
4. **Use incognito** - Test in a fresh browser session
5. **Check both sections** - JavaScript origins AND redirect URIs

---

## ✅ Final Verification

Your setup is complete when:

**OAuth Consent Screen:**
- ✅ User Type: External
- ✅ Publishing Status: In Production
- ✅ App name filled out
- ✅ Emails filled out

**OAuth Credentials:**
- ✅ 2 JavaScript origins added
- ✅ 2 Redirect URIs added
- ✅ Saved successfully

**Testing:**
- ✅ No error messages
- ✅ Google login works
- ✅ Redirects to dashboard
- ✅ User is logged in

---

## 🎉 Success!

Once everything is configured:
- ✅ Anyone can sign in with Google
- ✅ No more OAuth errors
- ✅ Smooth login experience
- ✅ Production ready

Enjoy your working Google OAuth! 🚀

---

## 🆘 Still Having Issues?

If you still get errors after following all steps:

1. **Wait longer** - Sometimes takes 10 minutes
2. **Try incognito mode** - Eliminates cache issues
3. **Check all URLs** - Make sure no typos
4. **Verify publishing status** - Must be "In Production" or have test users
5. **Share the error** - I'll help debug!
