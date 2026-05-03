# Fix Google OAuth with ngrok

## 🎯 The Issue

You're using **ngrok** to expose your local server:
```
https://epistylar-tonya-nontemporally.ngrok-free.dev
```

But Google doesn't recognize this URL. You need to add it to Google Cloud Console.

---

## ✅ Quick Fix

### Step 1: Add ngrok URL to Google Console

1. Go to: https://console.cloud.google.com/apis/credentials

2. Click your OAuth Client ID: `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`

3. Under **"Authorized JavaScript origins"**, click **+ ADD URI**

4. Add your ngrok URL:
```
https://epistylar-tonya-nontemporally.ngrok-free.dev
```

5. Click **SAVE**

6. Wait 5 minutes

7. Test again!

---

## ⚠️ Important: ngrok URLs Change!

### The Problem

Every time you restart ngrok, you get a **NEW URL**:
- First time: `https://epistylar-tonya-nontemporally.ngrok-free.dev`
- Next time: `https://different-name-here.ngrok-free.dev` ← Different!

This means you'll need to update Google Console every time.

### The Solution

**Option 1: Use localhost instead (Recommended)**

Stop using ngrok for Google OAuth testing:
1. Test on `http://localhost:3000`
2. Add `http://localhost:3000` to Google Console (one time)
3. No need to update every time

**Option 2: Get ngrok static domain (Paid)**

ngrok Pro gives you a permanent URL:
- `https://yourname.ngrok.io` (never changes)
- Add once to Google Console
- Works forever

**Option 3: Update Google Console each time (Free but annoying)**

Every time you restart ngrok:
1. Get new ngrok URL
2. Add to Google Console
3. Wait 5 minutes
4. Test

---

## 📋 Complete Configuration for ngrok

### Authorized JavaScript origins

Add ALL of these:
```
https://epistylar-tonya-nontemporally.ngrok-free.dev
http://localhost:3000
http://127.0.0.1:3000
```

### Authorized redirect URIs

Add ALL of these:
```
https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback
https://epistylar-tonya-nontemporally.ngrok-free.dev
http://localhost:3000
```

---

## 🔧 Recommended Setup

### For Development (Best Practice)

**Use localhost for OAuth testing:**
```
http://localhost:3000
```

**Use ngrok only for:**
- Webhook testing (Polar, Stripe, etc.)
- Sharing with others
- Mobile device testing

**Why?**
- ✅ No need to update Google Console
- ✅ Faster (no ngrok overhead)
- ✅ More reliable
- ✅ Free forever

### For Production

**Use your real domain:**
```
https://yourdomain.com
```

Add once to Google Console and forget about it.

---

## 🚀 Quick Fix Right Now

### Step 1: Add Current ngrok URL

```
https://epistylar-tonya-nontemporally.ngrok-free.dev
```

Add to **both**:
1. Authorized JavaScript origins
2. Authorized redirect URIs

### Step 2: Also Add localhost

```
http://localhost:3000
```

Add to **both** sections too.

### Step 3: Save and Wait

Click **SAVE** → Wait 5 minutes → Test

---

## 🧪 Testing

### Test with ngrok:
1. Go to: `https://epistylar-tonya-nontemporally.ngrok-free.dev/sign-in`
2. Click "Continue with Google"
3. Should work! ✅

### Test with localhost:
1. Go to: `http://localhost:3000/sign-in`
2. Click "Continue with Google"
3. Should also work! ✅

---

## 📸 What to Add in Google Console

```
┌─────────────────────────────────────────┐
│ Authorized JavaScript origins           │
├─────────────────────────────────────────┤
│ 1. https://epistylar-tonya-nontempora  │
│    lly.ngrok-free.dev                   │
│                                         │
│ 2. http://localhost:3000                │
│                                         │
│ 3. http://127.0.0.1:3000                │
│                                         │
│ [+ ADD URI]                             │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Authorized redirect URIs                │
├─────────────────────────────────────────┤
│ 1. https://hxasxwcbatbhjzqhauxl.supa   │
│    base.co/auth/v1/callback             │
│                                         │
│ 2. https://epistylar-tonya-nontempora  │
│    lly.ngrok-free.dev                   │
│                                         │
│ 3. http://localhost:3000                │
│                                         │
│ [+ ADD URI]                             │
└─────────────────────────────────────────┘
```

---

## 💡 Pro Tips

### Tip 1: Use localhost for OAuth

Only use ngrok when you need to:
- Test webhooks
- Share with team
- Test on mobile

For Google OAuth, use localhost.

### Tip 2: Keep localhost URLs

Always keep these in Google Console:
```
http://localhost:3000
http://127.0.0.1:3000
```

They never change!

### Tip 3: ngrok Static Domain

If you use ngrok often, get a static domain:
- ngrok Pro: $8/month
- Permanent URL: `https://yourname.ngrok.io`
- Add once, works forever

### Tip 4: Environment Variable

Update your `.env.local`:
```env
NEXT_PUBLIC_APP_URL=https://epistylar-tonya-nontemporally.ngrok-free.dev
```

Then use in code:
```typescript
const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
```

---

## 🔄 When ngrok URL Changes

### Next Time You Start ngrok:

1. **Get new URL:**
   ```bash
   ngrok http 3000
   ```
   
   Shows: `https://new-random-name.ngrok-free.dev`

2. **Update Google Console:**
   - Remove old ngrok URL
   - Add new ngrok URL
   - Keep localhost URLs

3. **Wait 5 minutes**

4. **Test again**

---

## ✅ Final Configuration

After adding everything:

**Authorized JavaScript origins:**
- ✅ `https://epistylar-tonya-nontemporally.ngrok-free.dev` (current ngrok)
- ✅ `http://localhost:3000` (always works)
- ✅ `http://127.0.0.1:3000` (backup)

**Authorized redirect URIs:**
- ✅ `https://hxasxwcbatbhjzqhauxl.supabase.co/auth/v1/callback` (Supabase)
- ✅ `https://epistylar-tonya-nontemporally.ngrok-free.dev` (current ngrok)
- ✅ `http://localhost:3000` (always works)

---

## 🎯 Summary

**Problem:** Using ngrok URL that's not in Google Console

**Solution:** Add ngrok URL to Google Console

**Better Solution:** Use localhost for OAuth testing

**Best Solution:** Get ngrok static domain or deploy to production

**Right Now:**
1. Add `https://epistylar-tonya-nontemporally.ngrok-free.dev` to Google Console
2. Add to both JavaScript origins AND redirect URIs
3. Click SAVE
4. Wait 5 minutes
5. Test! ✅

---

## 🔗 Quick Links

- **Google Console:** https://console.cloud.google.com/apis/credentials
- **Your OAuth Client:** `392273278771-rkoa63bij85vrm20qb1vogji43g0umfe`
- **Current ngrok URL:** `https://epistylar-tonya-nontemporally.ngrok-free.dev`

Add it now and wait 5 minutes! 🚀
