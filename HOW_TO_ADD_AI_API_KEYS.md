# How to Add AI API Keys - Step by Step Guide

## Quick Answer
**Go to: `/admin/ai-settings`** (Admin Dashboard → Configure AI)

---

## Detailed Steps

### Step 1: Login as Admin
- Make sure you're logged in with an admin account
- Check that your user has `is_admin = true` in the profiles table

### Step 2: Navigate to Admin Dashboard
- Go to: **`https://yourdomain.com/admin`**
- You'll see the admin dashboard with various cards

### Step 3: Click "Configure AI"
- Look for the card titled **"AI Provider Settings"**
- Description: "Configure OpenAI, Gemini, Claude, Groq"
- Click the **"Configure AI"** button

### Step 4: Add a New Provider
- Click the **"Add Provider"** button at the top
- A new card will appear with a form

### Step 5: Fill in the Form

#### Provider Selection
- **Provider**: Choose from dropdown
  - OpenAI
  - Google Gemini
  - Anthropic Claude
  - Groq

#### Model Selection
- **Model**: Choose the model (dropdown updates based on provider)
  - OpenAI: gpt-4o, gpt-4o-mini, gpt-4-turbo, gpt-3.5-turbo
  - Gemini: gemini-2.0-flash-exp, gemini-1.5-pro, gemini-1.5-flash
  - Claude: claude-3-5-sonnet-20241022, claude-3-opus-20240229, claude-3-haiku-20240307
  - Groq: llama-3.3-70b-versatile, mixtral-8x7b-32768, gemma2-9b-it

#### API Key
- **API Key**: Paste your API key here (shown as password field)
  - Get OpenAI key: https://platform.openai.com/api-keys
  - Get Gemini key: https://aistudio.google.com/app/apikey
  - Get Claude key: https://console.anthropic.com/
  - Get Groq key: https://console.groq.com/keys

#### Advanced Settings
- **Max Tokens**: 4000 (default, adjust as needed)
- **Temperature**: 0.7 (default, 0.0-2.0 range)
- **Priority**: 1 (higher = more priority for fallback)

#### Activation
- **Active**: Toggle ON to enable this provider
- **Set as Default**: Toggle ON to make this the primary provider

### Step 6: Test Connection
- Click **"Test Connection"** button
- Wait for the test to complete
- You'll see a success or error message

### Step 7: Save Configuration
- Click **"Save Configuration"** button
- You'll see a success message
- The provider is now saved and ready to use

---

## Visual Layout

```
┌─────────────────────────────────────────────────────────────┐
│  AI Provider Settings                                        │
│  Configure AI providers for DNA analysis and other features  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [+ Add Provider]                                            │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │ OpenAI ✓ [Default]                    [🗑️ Delete] │    │
│  │ Configure OpenAI API settings                       │    │
│  ├────────────────────────────────────────────────────┤    │
│  │                                                     │    │
│  │ Provider: [OpenAI ▼]    Model: [gpt-4o-mini ▼]    │    │
│  │                                                     │    │
│  │ API Key: [••••••••••••••••••••••••••••••••••]     │    │
│  │                                                     │    │
│  │ Max Tokens: [4000]  Temperature: [0.7]  Priority: [1] │
│  │                                                     │    │
│  │ ☑ Active    ☑ Set as Default                      │    │
│  │                                                     │    │
│  │ [💾 Save Configuration]                            │    │
│  │ [🧪 Test Connection]                               │    │
│  └────────────────────────────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Example: Adding OpenAI

1. Click "Add Provider"
2. Select **Provider**: OpenAI
3. Select **Model**: gpt-4o-mini
4. Paste **API Key**: sk-proj-xxxxxxxxxxxxx
5. Set **Max Tokens**: 4000
6. Set **Temperature**: 0.7
7. Set **Priority**: 1
8. Toggle **Active**: ON
9. Toggle **Set as Default**: ON
10. Click "Test Connection" (wait for success)
11. Click "Save Configuration"

✅ Done! OpenAI is now configured and will be used for DNA analysis.

---

## Example: Adding Multiple Providers

### Primary: Groq (Fast & Free)
- Provider: Groq
- Model: llama-3.3-70b-versatile
- API Key: gsk_xxxxxxxxxxxxx
- Priority: 3
- Active: ON
- Default: ON

### Fallback 1: OpenAI (Reliable)
- Provider: OpenAI
- Model: gpt-4o-mini
- API Key: sk-proj-xxxxxxxxxxxxx
- Priority: 2
- Active: ON
- Default: OFF

### Fallback 2: Gemini (Backup)
- Provider: Google Gemini
- Model: gemini-1.5-flash
- API Key: AIzaSyxxxxxxxxxxxxx
- Priority: 1
- Active: ON
- Default: OFF

This setup uses Groq first (fastest/cheapest), falls back to OpenAI if Groq fails, and uses Gemini as final backup.

---

## Where is the Data Stored?

Your API keys are stored in the **`ai_provider_settings`** table in Supabase:
- Encrypted in the database
- Only accessible by admin users
- Protected by Row Level Security (RLS) policies

---

## Troubleshooting

### Can't See the Page
- Make sure you're logged in as admin
- Check `profiles` table: your user should have `is_admin = true`
- Try accessing directly: `/admin/ai-settings`

### Can't Save Provider
- Make sure you filled in all required fields (Provider, Model, API Key)
- Check browser console for errors
- Verify your admin permissions

### Test Connection Fails
- Double-check your API key is correct
- Make sure you copied the entire key (no spaces)
- Verify the API key is active in the provider's dashboard
- Check if you have credits/quota remaining

### Provider Not Being Used
- Make sure the provider is toggled as "Active"
- Check that at least one provider is set as "Default"
- Verify the API key is valid by testing the connection

---

## Quick Reference: Where to Get API Keys

| Provider | Get API Key From |
|----------|------------------|
| OpenAI | https://platform.openai.com/api-keys |
| Gemini | https://aistudio.google.com/app/apikey |
| Claude | https://console.anthropic.com/ |
| Groq | https://console.groq.com/keys |

---

## Security Notes

✅ API keys are stored securely in the database
✅ Only admin users can view/edit AI settings
✅ Keys are displayed as password fields (masked)
✅ Row Level Security (RLS) enforces admin-only access
✅ All API calls are server-side (keys never exposed to client)
