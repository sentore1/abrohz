# Google One Tap Login Setup Guide

Google One Tap has been integrated into the sign-in page. Follow these steps to complete the setup:

## 1. Get Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google+ API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure the OAuth consent screen if you haven't already
6. For Application type, select **Web application**
7. Add authorized JavaScript origins:
   - `http://localhost:3000` (for development)
   - Your production domain (e.g., `https://yourdomain.com`)
8. Add authorized redirect URIs:
   - `http://localhost:3000/auth/callback` (for development)
   - `https://yourdomain.com/auth/callback` (for production)
9. Copy the **Client ID**

## 2. Configure Supabase

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Navigate to **Authentication** → **Providers**
3. Enable **Google** provider
4. Paste your Google **Client ID** and **Client Secret**
5. The Redirect URL should be: `https://[YOUR-PROJECT-REF].supabase.co/auth/v1/callback`
6. Save the configuration

## 3. Add Environment Variable

Add the following to your `.env.local` file:

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id-here.apps.googleusercontent.com
```

Replace `your-google-client-id-here` with your actual Google Client ID.

## 4. Restart Your Development Server

```bash
npm run dev
```

## How It Works

- **Google One Tap** automatically appears when users visit the sign-in page
- Users can click on their Google account to sign in instantly
- The credential is verified and exchanged for a Supabase session
- Users are redirected to the dashboard upon successful authentication
- Traditional email/password login remains available as a fallback

## Features

✅ Automatic One Tap prompt on page load
✅ Seamless integration with Supabase Auth
✅ Fallback to email/password login
✅ Auto-dismiss on outside click
✅ Mobile-friendly

## Testing

1. Visit `/sign-in` page
2. You should see the Google One Tap prompt appear
3. Click on your Google account to sign in
4. You'll be redirected to the dashboard

## Troubleshooting

**One Tap doesn't appear:**
- Check that `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set in `.env.local`
- Verify your domain is authorized in Google Cloud Console
- Check browser console for errors
- Clear cookies and try again

**Authentication fails:**
- Ensure Google provider is enabled in Supabase
- Verify Client ID and Secret match in both Google Console and Supabase
- Check that redirect URLs are correctly configured

**"Popup closed" error:**
- This is normal if the user closes the One Tap prompt
- The email/password form is still available as a fallback
