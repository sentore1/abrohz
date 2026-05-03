# 🚀 Complete Google One Tap Setup Guide

This guide will walk you through setting up Google One Tap authentication for your 4DNA application.

---

## 📋 Prerequisites

- Google Account
- Supabase Project (already set up)
- Your application domain (for production)

---

## Part 1: Google Cloud Console Setup

### Step 1: Create/Select a Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top
3. Click **"New Project"** or select an existing project
4. Name it something like "4DNA Authentication"
5. Click **"Create"**

### Step 2: Enable Google+ API (Optional but Recommended)

1. In the left sidebar, go to **"APIs & Services"** → **"Library"**
2. Search for **"Google+ API"**
3. Click on it and press **"Enable"**

### Step 3: Configure OAuth Consent Screen

1. Go to **"APIs & Services"** → **"OAuth consent screen"**
2. Select **"External"** (unless you have a Google Workspace)
3. Click **"Create"**

**Fill in the required fields:**
- **App name:** `4DNA`
- **User support email:** Your email
- **App logo:** (Optional) Upload your logo
- **Application home page:** `https://yourdomain.com` (or `http://localhost:3000` for testing)
- **Authorized domains:** Add your domain (e.g., `yourdomain.com`)
- **Developer contact email:** Your email

4. Click **"Save and Continue"**
5. **Scopes:** Click **"Add or Remove Scopes"**
   - Select: `userinfo.email`
   - Select: `userinfo.profile`
   - Select: `openid`
6. Click **"Save and Continue"**
7. **Test users:** (Optional for development) Add your email
8. Click **"Save and Continue"**
9. Review and click **"Back to Dashboard"**

### Step 4: Create OAuth 2.0 Credentials

1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"+ Create Credentials"** → **"OAuth 2.0 Client ID"**
3. **Application type:** Select **"Web application"**
4. **Name:** `4DNA Web Client`

**Add Authorized JavaScript origins:**
```
http://localhost:3000
https://yourdomain.com
```

**Add Authorized redirect URIs:**
```
http://localhost:3000/auth/callback
https://yourdomain.com/auth/callback
https://[YOUR-SUPABASE-PROJECT-REF].supabase.co/auth/v1/callback
```

5. Click **"Create"**
6. **IMPORTANT:** Copy both:
   - ✅ **Client ID** (looks like: `123456789-abc.apps.googleusercontent.com`)
   - ✅ **Client Secret** (looks like: `GOCSPX-abc123xyz`)

---

## Part 2: Supabase Configuration

### Step 1: Enable Google Provider

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project: `hxasxwcbatbhjzqhauxl`
3. Go to **"Authentication"** → **"Providers"**
4. Find **"Google"** in the list
5. Toggle it **ON** (enable it)

### Step 2: Add Google Credentials

In the Google provider settings:

**Paste your credentials:**
- **Client ID:** Paste the Client ID from Google Console
- **Client Secret:** Paste the Client Secret from Google Console

**Authorized Client IDs (for One Tap):**
- Add the same Client ID again here

**Skip nonce check:** ✅ Enable this (required for One Tap)

6. Click **"Save"**

### Step 3: Note Your Redirect URL

Supabase will show you the redirect URL:
```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

Make sure this URL is added to Google Console (Step 4 above).

---

## Part 3: Environment Variables

### Update Your `.env.local` File

Replace the placeholder with your actual Google Client ID:

```env
# Google OAuth Configuration (for One Tap Login)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
```

**Example:**
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=987654321-xyz123abc456def789.apps.googleusercontent.com
```

---

## Part 4: Restart Your Application

```bash
# Stop your dev server (Ctrl+C)
# Then restart it
npm run dev
```

---

## ✅ Testing

### Test Google One Tap

1. Open your browser in **Incognito/Private mode** (to avoid cached sessions)
2. Go to `http://localhost:3000/sign-in`
3. You should see the **Google One Tap prompt** appear automatically
4. Click on your Google account
5. You should be signed in and redirected to the dashboard

### Test Sign Up Page

1. Go to `http://localhost:3000/sign-up`
2. Google One Tap should also appear here
3. Click your Google account to sign up

---

## 🎯 What You Should See

### On Sign-In Page:
- Google One Tap popup appears in the top-right corner
- Shows your Google accounts
- Click to sign in instantly

### On Sign-Up Page:
- Same Google One Tap experience
- Creates a new account if you don't have one

### Fallback:
- Traditional email/password forms still work
- Users can choose their preferred method

---

## 🔧 Troubleshooting

### One Tap Doesn't Appear

**Check 1: Environment Variable**
```bash
# Make sure this is set in .env.local
echo $NEXT_PUBLIC_GOOGLE_CLIENT_ID
```

**Check 2: Browser Console**
- Open DevTools (F12)
- Check for errors in Console tab
- Look for Google-related errors

**Check 3: Domain Authorization**
- Verify `localhost:3000` is in Google Console authorized origins
- Clear browser cookies and cache

### "Popup Closed" Error

This is normal if user closes the One Tap prompt. The email/password form is still available.

### "Invalid Client" Error

- Double-check Client ID matches in:
  - `.env.local`
  - Google Console
  - Supabase Dashboard

### Authentication Fails

**Check Supabase:**
1. Go to Supabase Dashboard → Authentication → Providers
2. Verify Google is enabled
3. Verify Client ID and Secret are correct
4. Verify "Skip nonce check" is enabled

**Check Google Console:**
1. Verify redirect URIs include Supabase callback URL
2. Verify authorized origins include your domain

---

## 📝 Quick Checklist

- [ ] Created Google Cloud project
- [ ] Configured OAuth consent screen
- [ ] Created OAuth 2.0 Client ID
- [ ] Copied Client ID and Client Secret
- [ ] Added authorized JavaScript origins
- [ ] Added authorized redirect URIs (including Supabase)
- [ ] Enabled Google provider in Supabase
- [ ] Added Client ID and Secret to Supabase
- [ ] Enabled "Skip nonce check" in Supabase
- [ ] Added `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to `.env.local`
- [ ] Restarted development server
- [ ] Tested sign-in with Google One Tap
- [ ] Tested sign-up with Google One Tap

---

## 🚀 Production Deployment

When deploying to production:

1. **Update Google Console:**
   - Add production domain to authorized origins
   - Add production redirect URIs

2. **Update Environment Variables:**
   - Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to your hosting platform
   - Use the same Client ID (works for both dev and production)

3. **Verify Supabase:**
   - Ensure Google provider is enabled in production project
   - Verify credentials are correct

---

## 🎉 You're Done!

Your users can now sign in with Google One Tap! The experience is:
- ✅ Fast and seamless
- ✅ No password required
- ✅ Secure OAuth 2.0 flow
- ✅ Works on mobile and desktop
- ✅ Fallback to email/password available

