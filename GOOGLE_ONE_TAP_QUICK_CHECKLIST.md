# ⚡ Google One Tap - Quick Setup Checklist

Use this checklist to set up Google One Tap in 10 minutes.

---

## 🎯 Google Cloud Console

### 1. Create Project
- [ ] Go to https://console.cloud.google.com/
- [ ] Create new project or select existing
- [ ] Name: "4DNA Authentication"

### 2. OAuth Consent Screen
- [ ] Go to: APIs & Services → OAuth consent screen
- [ ] Select "External"
- [ ] App name: `4DNA`
- [ ] User support email: Your email
- [ ] Authorized domains: Add your domain
- [ ] Scopes: Add `userinfo.email`, `userinfo.profile`, `openid`
- [ ] Save

### 3. Create OAuth Client
- [ ] Go to: APIs & Services → Credentials
- [ ] Create Credentials → OAuth 2.0 Client ID
- [ ] Application type: Web application
- [ ] Name: `4DNA Web Client`

**Authorized JavaScript origins:**
```
http://localhost:3000
https://yourdomain.com
```

**Authorized redirect URIs:**
```
http://localhost:3000/auth/callback
https://yourdomain.com/auth/callback
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
```

- [ ] Click "Create"
- [ ] **Copy Client ID** (save it!)
- [ ] **Copy Client Secret** (save it!)

---

## 🗄️ Supabase Dashboard

### 1. Enable Google Provider
- [ ] Go to https://supabase.com/dashboard
- [ ] Select project: `hxasxwcbatbhjzqhauxl`
- [ ] Go to: Authentication → Providers
- [ ] Find "Google" and toggle ON

### 2. Add Credentials
- [ ] Paste **Client ID** from Google Console
- [ ] Paste **Client Secret** from Google Console
- [ ] Add Client ID to "Authorized Client IDs" field
- [ ] Enable "Skip nonce check" ✅
- [ ] Click "Save"

---

## 💻 Environment Variables

### Update `.env.local`
- [ ] Open `.env.local` file
- [ ] Find: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- [ ] Replace with your actual Client ID:
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
```
- [ ] Save file

---

## 🚀 Restart & Test

### Restart Server
```bash
npm run dev
```

### Test It
- [ ] Open browser in Incognito mode
- [ ] Go to: http://localhost:3000/sign-in
- [ ] Google One Tap should appear automatically
- [ ] Click your Google account
- [ ] Should sign in and redirect to dashboard

---

## ✅ Success Indicators

You'll know it's working when:
- ✅ Google One Tap popup appears on sign-in page
- ✅ Shows your Google accounts
- ✅ Clicking account signs you in instantly
- ✅ Redirects to dashboard after sign-in
- ✅ No errors in browser console

---

## 🆘 Quick Fixes

**One Tap doesn't appear?**
- Check `.env.local` has correct Client ID
- Restart dev server
- Clear browser cache/cookies
- Check browser console for errors

**"Invalid Client" error?**
- Verify Client ID matches in all 3 places:
  - `.env.local`
  - Google Console
  - Supabase Dashboard

**Authentication fails?**
- Check Supabase callback URL is in Google Console redirect URIs
- Verify "Skip nonce check" is enabled in Supabase
- Check Google provider is enabled in Supabase

---

## 📚 Full Documentation

For detailed explanations, see: `GOOGLE_ONE_TAP_COMPLETE_SETUP.md`

---

## 🎉 Done!

Once all checkboxes are checked, Google One Tap is ready to use!
