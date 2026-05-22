# AI Provider Setup Guide

## Quick Setup Instructions

### 1. Get Your API Keys

#### Groq (Fast & Free)
1. Go to: https://console.groq.com/keys
2. Sign up or log in
3. Click "Create API Key"
4. Copy the key (starts with `gsk_...`)
5. Paste it in `.env.local` as `GROQ_API_KEY`

**Benefits:**
- ⚡ **Extremely fast** (fastest inference speed)
- 💰 **Free tier** with generous limits
- 🎯 **Great for DNA analysis** (good at structured data)
- Models: Llama 3.3 70B, Mixtral 8x7B

#### Google Gemini (Free & Powerful)
1. Go to: https://aistudio.google.com/app/apikey
2. Sign in with Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIza...`)
5. Paste it in `.env.local` as `GEMINI_API_KEY`

**Benefits:**
- 💰 **Free tier** with high limits (60 requests/minute)
- 🚀 **Fast and accurate**
- 🎯 **Excellent for medical/scientific analysis**
- Models: Gemini 2.0 Flash, Gemini 1.5 Pro

#### OpenAI (Most Accurate, Paid)
1. Go to: https://platform.openai.com/api-keys
2. Sign in or create account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-proj-...`)
5. Replace the existing `OPENAI_API_KEY` in `.env.local`

**Benefits:**
- 🎯 **Most accurate** for medical analysis
- 📚 **Best trained** on scientific literature
- 💡 **Most detailed insights**
- Models: GPT-4o, GPT-4o-mini

### 2. Update Your .env.local File

Open `.env.local` and add your keys:

```env
# AI Provider API Keys
OPENAI_API_KEY=sk-proj-your_openai_key_here
GROQ_API_KEY=gsk_your_groq_key_here
GEMINI_API_KEY=AIza_your_gemini_key_here
```

### 3. Restart Your Development Server

```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
```

## Provider Priority System

The system will automatically use providers in this order:

1. **OpenAI** (Priority 3) - Default if available
2. **Groq** (Priority 2) - Fallback if OpenAI fails
3. **Gemini** (Priority 1) - Fallback if both fail

You can change priorities in the Admin Panel at `/admin/ai-settings`

## Recommended Setup for DNA Analysis

### Option 1: Cost-Effective (Recommended)
```env
GROQ_API_KEY=gsk_...        # Primary (fast & free)
GEMINI_API_KEY=AIza_...     # Backup (free)
```
**Cost:** $0/month for most usage
**Speed:** Very fast
**Quality:** Excellent

### Option 2: Maximum Accuracy
```env
OPENAI_API_KEY=sk-proj-...  # Primary (most accurate)
GROQ_API_KEY=gsk_...        # Backup (fast & free)
```
**Cost:** ~$0.30-0.60 per 1,000 variants
**Speed:** Fast
**Quality:** Best

### Option 3: All Three (Best Reliability)
```env
OPENAI_API_KEY=sk-proj-...  # Primary
GROQ_API_KEY=gsk_...        # Backup 1
GEMINI_API_KEY=AIza_...     # Backup 2
```
**Cost:** ~$0.30-0.60 per 1,000 variants (only charges OpenAI)
**Speed:** Fast
**Quality:** Best with automatic fallback

## Model Comparison for DNA Analysis

| Provider | Model | Speed | Cost | Accuracy | Best For |
|----------|-------|-------|------|----------|----------|
| **Groq** | Llama 3.3 70B | ⚡⚡⚡⚡⚡ | Free | ⭐⭐⭐⭐ | High-volume, fast results |
| **Gemini** | Gemini 2.0 Flash | ⚡⚡⚡⚡ | Free | ⭐⭐⭐⭐⭐ | Scientific analysis |
| **OpenAI** | GPT-4o-mini | ⚡⚡⚡ | $0.15/1M | ⭐⭐⭐⭐⭐ | Detailed insights |
| **OpenAI** | GPT-4o | ⚡⚡ | $2.50/1M | ⭐⭐⭐⭐⭐ | Maximum accuracy |

## Testing Your Setup

After adding API keys, test them:

1. Go to: http://localhost:3000/admin/ai-settings
2. You'll see all configured providers
3. Click "Test Connection" for each provider
4. Green checkmark = Working ✅
5. Red X = Check your API key ❌

## Switching Between Providers

### Method 1: Admin Panel (Recommended)
1. Go to `/admin/ai-settings`
2. Toggle providers on/off
3. Set which one is default
4. Changes apply immediately

### Method 2: Environment Variables
Edit `.env.local` and restart the server

### Method 3: Database (Advanced)
Providers can be configured per-user in the database

## Troubleshooting

### "No AI provider configured" Error
- Check that at least one API key is in `.env.local`
- Restart your development server
- Verify the key format is correct

### "API key invalid" Error
- **OpenAI**: Keys start with `sk-proj-` (new format) or `sk-` (old format)
- **Groq**: Keys start with `gsk_`
- **Gemini**: Keys start with `AIza`
- Make sure there are no extra spaces or quotes

### Provider Not Showing Up
- Restart the development server after adding keys
- Check for typos in the environment variable names
- Ensure `.env.local` is in the root directory

### Rate Limit Errors
- **Groq Free**: 30 requests/minute
- **Gemini Free**: 60 requests/minute
- **OpenAI**: Depends on your plan
- Solution: Add multiple providers for automatic fallback

## Cost Estimates

### For 1,000 Variants (~20 batches)

| Provider | Cost | Time |
|----------|------|------|
| Groq | **$0** (Free) | ~8 min |
| Gemini | **$0** (Free) | ~10 min |
| GPT-4o-mini | ~$0.30 | ~10 min |
| GPT-4o | ~$5.00 | ~8 min |

### For 10,000 Variants (~200 batches)

| Provider | Cost | Time |
|----------|------|------|
| Groq | **$0** (Free) | ~80 min |
| Gemini | **$0** (Free) | ~100 min |
| GPT-4o-mini | ~$3.00 | ~100 min |
| GPT-4o | ~$50.00 | ~80 min |

## Recommended Configuration

For most users, I recommend:

```env
# Best balance of cost, speed, and quality
GROQ_API_KEY=gsk_your_key_here          # Primary (free & fast)
GEMINI_API_KEY=AIza_your_key_here       # Backup (free)
OPENAI_API_KEY=sk-proj-your_key_here    # Optional (for premium users)
```

This gives you:
- ✅ Free DNA analysis for most users
- ✅ Automatic fallback if one provider fails
- ✅ Fast processing (8-10 minutes per 1,000 variants)
- ✅ High-quality medical insights

## Next Steps

1. Get your API keys from the links above
2. Add them to `.env.local`
3. Restart your server
4. Test at `/admin/ai-settings`
5. Upload a DNA file to see it in action!

## Support

If you need help:
- Check the troubleshooting section above
- Verify your API keys are valid
- Make sure you've restarted the server
- Check the console for error messages
