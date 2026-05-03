# AI Provider Configuration Guide

This guide explains how to configure and use multiple AI providers (OpenAI, Gemini, Claude, Groq) in your application.

## Overview

The AI provider system allows you to:
- Configure multiple AI providers (OpenAI, Gemini, Claude, Groq)
- Switch between providers dynamically
- Set a default provider with fallback options
- Prioritize providers based on availability
- Test provider connections before use

## Setup Instructions

### 1. Run Database Migration

First, apply the database migration to create the AI provider settings table:

```bash
# If using Supabase CLI
supabase db push

# Or apply the migration manually in your Supabase dashboard
```

The migration file is located at: `supabase/migrations/20260504_add_ai_provider_settings.sql`

### 2. Access Admin Settings

1. Log in as an admin user
2. Navigate to `/admin`
3. Click on "Configure AI" under "AI Provider Settings"

### 3. Configure AI Providers

For each provider you want to use:

#### OpenAI
- **Provider**: Select "OpenAI"
- **Model**: Choose from `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo`, `gpt-3.5-turbo`
- **API Key**: Get from https://platform.openai.com/api-keys
- **Max Tokens**: 4000 (recommended)
- **Temperature**: 0.7 (default)

#### Google Gemini
- **Provider**: Select "Google Gemini"
- **Model**: Choose from `gemini-2.0-flash-exp`, `gemini-1.5-pro`, `gemini-1.5-flash`
- **API Key**: Get from https://aistudio.google.com/app/apikey
- **Max Tokens**: 4000 (recommended)
- **Temperature**: 0.7 (default)

#### Anthropic Claude
- **Provider**: Select "Anthropic Claude"
- **Model**: Choose from `claude-3-5-sonnet-20241022`, `claude-3-opus-20240229`, `claude-3-haiku-20240307`
- **API Key**: Get from https://console.anthropic.com/
- **Max Tokens**: 4000 (recommended)
- **Temperature**: 0.7 (default)

#### Groq
- **Provider**: Select "Groq"
- **Model**: Choose from `llama-3.3-70b-versatile`, `mixtral-8x7b-32768`, `gemma2-9b-it`
- **API Key**: Get from https://console.groq.com/keys
- **Max Tokens**: 4000 (recommended)
- **Temperature**: 0.7 (default)

### 4. Configure Provider Settings

For each provider:

1. **Active**: Toggle to enable/disable the provider
2. **Set as Default**: Toggle to make this the primary provider
3. **Priority**: Higher numbers = higher priority (used for fallback)
4. **Test Connection**: Click to verify the API key works

### 5. Save Configuration

Click "Save Configuration" to store the settings in the database.

## How It Works

### Provider Selection Logic

The system selects an AI provider in this order:

1. **Default Provider**: If a provider is marked as default and active
2. **Highest Priority**: If no default, uses the active provider with highest priority
3. **Environment Variable**: Falls back to `OPENAI_API_KEY` if set
4. **Error**: Returns error if no provider is available

### Using AI Providers in Code

#### Basic Usage

```typescript
import { callAI } from "@/lib/ai-provider";

const response = await callAI([
  { role: "system", content: "You are a helpful assistant" },
  { role: "user", content: "Hello!" }
]);

console.log(response.content); // AI response
console.log(response.provider); // "openai", "gemini", "claude", or "groq"
console.log(response.model); // Model name used
```

#### Specify a Provider

```typescript
import { callAI, getActiveAIProvider } from "@/lib/ai-provider";

// Get specific provider
const supabase = await createClient();
const { data: provider } = await supabase
  .from("ai_provider_settings")
  .select("*")
  .eq("provider_name", "gemini")
  .single();

// Use specific provider
const response = await callAI(
  [{ role: "user", content: "Hello!" }],
  { provider }
);
```

#### DNA Analysis Integration

The DNA analysis system automatically uses the configured AI provider:

```typescript
import { analyzeDNABatch } from "@/lib/dna-ai-helper";

const result = await analyzeDNABatch(
  batchData,
  batchIndex,
  totalBatches,
  batchMetrics
);
```

## API Endpoints

### GET /api/admin/ai-settings
Fetch all configured AI providers (admin only)

### POST /api/admin/ai-settings
Create or update an AI provider configuration (admin only)

**Request Body:**
```json
{
  "id": "uuid (optional for update)",
  "provider_name": "openai|gemini|claude|groq",
  "api_key": "your-api-key",
  "model_name": "model-name",
  "is_active": true,
  "is_default": false,
  "priority": 1,
  "max_tokens": 4000,
  "temperature": 0.7
}
```

### DELETE /api/admin/ai-settings?id={id}
Delete an AI provider configuration (admin only)

### POST /api/admin/ai-settings/test
Test an AI provider connection (admin only)

**Request Body:**
```json
{
  "provider": {
    "provider_name": "openai",
    "api_key": "your-api-key",
    "model_name": "gpt-4o-mini",
    "max_tokens": 4000,
    "temperature": 0.7
  }
}
```

## Environment Variables (Fallback)

If no providers are configured in the database, the system falls back to:

```env
OPENAI_API_KEY=sk-...
```

## Security Notes

1. **API Keys**: Stored encrypted in the database
2. **Admin Only**: Only admin users can view/modify AI settings
3. **RLS Policies**: Row-level security enforces admin-only access
4. **Password Fields**: API keys are displayed as password fields in the UI

## Troubleshooting

### Provider Not Working

1. Check if the provider is marked as "Active"
2. Verify the API key is correct
3. Use the "Test Connection" button
4. Check the browser console for errors
5. Verify the model name is correct for the provider

### No Provider Available

If you see "No AI provider configured":

1. Configure at least one provider in `/admin/ai-settings`
2. Or set `OPENAI_API_KEY` in your environment variables
3. Ensure the provider is marked as "Active"

### Rate Limiting

If you hit rate limits:

1. Configure multiple providers with different priorities
2. The system will automatically try the next available provider
3. Adjust the `max_tokens` setting to reduce usage

## Best Practices

1. **Configure Multiple Providers**: Set up 2-3 providers for redundancy
2. **Set Priorities**: Higher priority for faster/cheaper models
3. **Test Regularly**: Use the test button to verify connections
4. **Monitor Usage**: Check provider dashboards for usage stats
5. **Rotate Keys**: Regularly update API keys for security

## Example Configuration

Here's a recommended setup:

| Provider | Model | Priority | Default | Use Case |
|----------|-------|----------|---------|----------|
| Groq | llama-3.3-70b-versatile | 3 | Yes | Fast, cheap, primary |
| OpenAI | gpt-4o-mini | 2 | No | Fallback, reliable |
| Gemini | gemini-1.5-flash | 1 | No | Secondary fallback |

This setup uses Groq as the primary provider (fastest/cheapest), with OpenAI and Gemini as fallbacks.
