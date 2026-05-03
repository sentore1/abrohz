# Fix Google OAuth - org_internal Error

## ❌ Current Error

```
Error 403: org_internal
4-dna can only be used within its organization
4-dna is restricted to users within its organization
```

## 🔍 What This Means

Your Google OAuth app is set to **"Internal"** mode, which only allows users from your Google Workspace organization to sign in. You need to change it to **"External"** to allow anyone with a Google account to sign in.

---

## ✅ Quick Fix (2 Minutes)

### Step 1: Go to OAuth Consent Screen

https://console.cloud.google.com/apis/credentials/consent

### Step 2: Check Current User Type

You'll see:
```
User Type: Internal
```

This is the problem!

### Step 3: Click "MAKE EXTERNAL"

Look for a button or link that says:
- "Make External"
- "Edit App"
- "Change to External"

Click it.

### Step 4: Select "External"

Choose:
```
○ Internal
● External  ← Select this
```

### Step 5: Fill Out OAuth Consent Screen

You'll need to provide:

**App Information:**
- App name: `4-DNA` (or your app name)
- User support email: Your email
- App logo: (optional)

**App domain:**
- Application home page: `http://localhost:3000` (or your domain)
- Privacy policy: (optional for testing)
- Terms of service: (optional for testing)

**Developer contact:**
- Email addresses: Your email

### Step 6: Scopes

On the "Scopes" page, you need:
- `userinfo.email`
- `userinfo.profile`
- `openid`

These should already be added. Click "SAVE AND CONTINUE"

### Step 7: Test Users (Optional)

For testing mode, you can add test users. But if you want anyone to sign in, skip this.

Click "SAVE AND CONTINUE"

### Step 8: Summary

Review and click "BACK TO DASHBOARD"

### Step 9: Publish App (Important!)

Look for a button that says:
- "PUBLISH APP"
- "Push to Production"

Click it to make your app available to everyone.

**Note:** If you don't publish, only test users can sign in.

### Step 10: Test

1. Go to http://localhost:3000/sign-in
2. Click "Continue with Google"
3. Should work now! ✅

---

## 📋 OAuth Consent Screen Settings

### User Type
```
● External  ← Must be this
○ Internal
```

### Publishing Status
```
● Production  ← Must be this (or Testing with test users added)
○ Testing
```

---

## 📸 Visual Guide

### Step 1: OAuth Consent Screen

```
┌─────────────────────────────────────────┐
│ OAuth consent screen                    │
├─────────────────────────────────────────┤
│                                         │
│ User Type                               │
│ ○ Internal                              │
│   Only for users in your organization   │
│                                         │
│ ● External  ← SELECT THIS               │
│   Available to any Google Account user  │
│                                         │
│              [CONTINUE]                 │
└─────────────────────────────────────────┘
```

### Step 2: Publishing Status

```
┌─────────────────────────────────────────┐
│ Publishing status                       │
├─────────────────────────────────────────┤
│                                         │
│ ⚠️  Testing                             │
│ Your app is in testing mode             │
│                                         │
│ [PUBLISH APP] ← CLICK THIS              │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🚨 Two Options

### Option 1: Publish App (Recommended)

**Pros:**
- Anyone can sign in
- No restrictions
- Production ready

**Cons:**
- Need to fill out consent screen
- May need verification for sensitive scopes (not needed for basic login)

**How:**
1. Set User Type to "External"
2. Fill out consent screen
3. Click "PUBLISH APP"

### Option 2: Add Test Users (For Testing Only)

**Pros:**
- Quick setup
- Good for development

**Cons:**
- Only specific users can sign in
- Need to add each user manually
- Not suitable for production

**How:**
1. Keep User Type as "Testing"
2. Add test users (email addresses)
3. Only those users can sign in

---

## 🔍 Check Current Status

### Step 1: Go to OAuth Consent Screen

https://console.cloud.google.com/apis/credentials/consent

### Step 2: Look for These Indicators

**User Type:**
- ✅ External (Good - anyone can sign in)
- ❌ Internal (Bad - only your org)

**Publishing Status:**
- ✅ In Production (Good - anyone can sign in)
- ⚠️ Testing (Only test users can sign in)

---

## 🧪 Testing

### If Published (Production):

1. Go to http://localhost:3000/sign-in
2. Click "Continue with Google"
3. Sign in with ANY Google account
4. Should work! ✅

### If Testing Mode:

1. Add test user: `4brohz@gmail.com`
2. Go to http://localhost:3000/sign-in
3. Click "Continue with Google"
4. Sign in with test user account
5. Should work! ✅

---

## ⚠️ Common Issues

### Issue 1: Can't find "Make External" button

**Solution:** 
- You might be using Google Workspace
- Contact your workspace admin
- Or create a new project with a personal Google account

### Issue 2: "Publish App" is grayed out

**Solution:**
- Fill out all required fields in consent screen
- Add app name, support email, developer email
- Then "Publish App" will be enabled

### Issue 3: Google wants to verify my app

**Solution:**
- For basic login (email, profile), no verification needed
- Only needed for sensitive scopes (Gmail, Drive, etc.)
- You can publish without verification for basic scopes

---

## 📋 Required Information for Consent Screen

### App Information
- **App name:** 4-DNA
- **User support email:** your-email@gmail.com
- **App logo:** (optional)

### App Domain
- **Application home page:** http://localhost:3000
- **Privacy Policy:** (optional for testing)
- **Terms of Service:** (optional for testing)

### Authorized Domains
- **localhost** (for testing)
- **yourdomain.com** (for production)

### Developer Contact
- **Email:** your-email@gmail.com

### Scopes
- ✅ `userinfo.email`
- ✅ `userinfo.profile`
- ✅ `openid`

---

## ✅ Final Checklist

- [ ] Go to OAuth consent screen
- [ ] Change User Type to "External"
- [ ] Fill out app information
- [ ] Add required scopes
- [ ] Click "PUBLISH APP"
- [ ] Wait 1 minute
- [ ] Test with any Google account
- [ ] Should work! ✅

---

## 🎯 Quick Summary

**Problem:** App is set to "Internal" - only your organization can sign in

**Solution:** Change to "External" and publish

**Steps:**
1. Go to: https://console.cloud.google.com/apis/credentials/consent
2. Change User Type to "External"
3. Fill out consent screen
4. Click "PUBLISH APP"
5. Test with any Google account

**Time:** 2-3 minutes

**Result:** Anyone with a Google account can sign in! 🎉

---

## 🔗 Quick Links

- **OAuth Consent Screen:** https://console.cloud.google.com/apis/credentials/consent
- **Credentials:** https://console.cloud.google.com/apis/credentials
- **Your Client ID:** `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`

---

## 💡 Pro Tip

If you're just testing and don't want to publish yet:
1. Keep it in "Testing" mode
2. Add your test email: `4brohz@gmail.com`
3. Only you can sign in (perfect for development)
4. Publish later when ready for production

---

## ✅ Success!

After publishing, you should see:
```
✅ Publishing status: In production
✅ User type: External
✅ Anyone can sign in with Google
```

Test it and you're done! 🚀
