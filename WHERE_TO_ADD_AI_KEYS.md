# 🔑 Where to Add AI API Keys

## Quick Answer
**Navigate to: `/admin/ai-settings`**

---

## Navigation Path

```
1. Login as Admin
   ↓
2. Go to /admin
   ↓
3. Find "AI Provider Settings" card
   ↓
4. Click "Configure AI" button
   ↓
5. You're now at /admin/ai-settings
   ↓
6. Click "Add Provider"
   ↓
7. Fill in your API key
   ↓
8. Save & Test
```

---

## Visual Guide

### 1️⃣ Admin Dashboard (`/admin`)

```
┌─────────────────────────────────────────────────────┐
│                  Admin Dashboard                     │
├─────────────────────────────────────────────────────┤
│                                                      │
│  [User Management]  [Traffic Analytics]             │
│  [Pricing Management]  [SEO Optimization]           │
│                                                      │
│  ┌──────────────────────────────────────────┐      │
│  │  🤖 AI Provider Settings                 │      │
│  │  Configure OpenAI, Gemini, Claude, Groq  │      │
│  │                                           │      │
│  │  [Configure AI] ← CLICK HERE             │      │
│  └──────────────────────────────────────────┘      │
│                                                      │
└─────────────────────────────────────────────────────┘
```

### 2️⃣ AI Settings Page (`/admin/ai-settings`)

```
┌─────────────────────────────────────────────────────┐
│           AI Provider Settings                       │
│  Configure AI providers for DNA analysis             │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ℹ️ How to Add AI Providers                         │
│  1. Click "Add Provider" button below               │
│  2. Select a provider                               │
│  3. Get your API key from provider's website        │
│  4. Paste the API key and configure settings        │
│  5. Toggle "Active" and "Set as Default"            │
│  6. Test Connection                                 │
│  7. Save Configuration                              │
│                                                      │
│  Get API Keys:                                      │
│  • OpenAI API Keys →                                │
│  • Gemini API Keys →                                │
│  • Claude API Keys →                                │
│  • Groq API Keys →                                  │
│                                                      │
│  [+ Add Provider] ← CLICK TO ADD NEW PROVIDER       │
│                                                      │
│  ┌────────────────────────────────────────┐        │
│  │ 🟢 OpenAI [Default]        [Delete]    │        │
│  │ Configure OpenAI API settings           │        │
│  ├────────────────────────────────────────┤        │
│  │ Provider: [OpenAI ▼]                   │        │
│  │ Model: [gpt-4o-mini ▼]                 │        │
│  │                                         │        │
│  │ API Key: [sk-...] ← PASTE KEY HERE     │        │
│  │                                         │        │
│  │ Max Tokens: [4000]                     │        │
│  │ Temperature: [0.7]                     │        │
│  │ Priority: [1]                          │        │
│  │                                         │        │
│  │ ☑ Active  ☑ Set as Default            │        │
│  │                                         │        │
│  │ [💾 Save Configuration]                │        │
│  │ [🧪 Test Connection]                   │        │
│  └────────────────────────────────────────┘        │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

## Form Fields Explained

### Required Fields
- **Provider**: Choose OpenAI, Gemini, Claude, or Groq
- **Model**: Select the AI model (dropdown changes based on provider)
- **API Key**: Paste your API key here (THIS IS WHERE YOU ADD IT!)

### Optional Settings
- **Max Tokens**: Maximum response length (default: 4000)
- **Temperature**: Creativity level 0-2 (default: 0.7)
- **Priority**: Fallback order (higher = used first)

### Toggles
- **Active**: Turn this provider on/off
- **Set as Default**: Make this the primary provider

---

## Example: Adding Your First API Key

Let's say you want to add OpenAI:

1. **Get API Key**
   - Go to https://platform.openai.com/api-keys
   - Click "Create new secret key"
   - Copy the key (starts with `sk-proj-...`)

2. **Navigate to Settings**
   - Go to `/admin`
   - Click "Configure AI"

3. **Add Provider**
   - Click "Add Provider" button
   - Select Provider: **OpenAI**
   - Select Model: **gpt-4o-mini**

4. **Paste API Key**
   - In the "API Key" field, paste: `sk-proj-xxxxxxxxxxxxx`

5. **Configure**
   - Max Tokens: `4000`
   - Temperature: `0.7`
   - Priority: `1`
   - Toggle **Active**: ON
   - Toggle **Set as Default**: ON

6. **Test & Save**
   - Click "Test Connection" (wait for ✅ success)
   - Click "Save Configuration"

✅ **Done!** Your AI provider is now configured.

---

## Where is the API Key Field?

The API key field is located in the provider configuration card:

```
┌────────────────────────────────────────┐
│ Provider: [OpenAI ▼]                   │
│ Model: [gpt-4o-mini ▼]                 │
│                                         │
│ API Key: [••••••••••••••••••••••]     │  ← HERE!
│          ↑                              │
│          Paste your API key here        │
│                                         │
│ Max Tokens: [4000]                     │
│ Temperature: [0.7]                     │
│ Priority: [1]                          │
└────────────────────────────────────────┘
```

It's a password field (shows dots) to keep your key secure.

---

## Multiple Providers

You can add multiple providers for redundancy:

```
Provider 1: Groq (Priority 3, Default)
  ↓ If fails...
Provider 2: OpenAI (Priority 2)
  ↓ If fails...
Provider 3: Gemini (Priority 1)
```

Just click "Add Provider" multiple times and configure each one.

---

## Direct URL

If you want to go directly to the AI settings page:

**`https://yourdomain.com/admin/ai-settings`**

(Make sure you're logged in as admin first!)

---

## Summary

**Where**: `/admin/ai-settings`
**What**: Paste your API key in the "API Key" field
**When**: After clicking "Add Provider"
**How**: Get key from provider → Paste → Test → Save

That's it! 🎉
