-- Check current AI provider settings
SELECT id, provider_name, LEFT(api_key, 10) as api_key_prefix, model_name, is_active, is_default, priority 
FROM ai_provider_settings;

-- Update OpenAI provider to use correct API key from environment
-- This assumes you want to use OpenAI with the correct key
UPDATE ai_provider_settings 
SET api_key = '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'
WHERE provider_name = 'openai';

-- OR if you want to use Groq instead, update the provider_name
-- UPDATE ai_provider_settings 
-- SET provider_name = 'groq', model_name = 'llama-3.3-70b-versatile'
-- WHERE api_key LIKE 'gsk_%';

-- Verify the fix
SELECT id, provider_name, LEFT(api_key, 10) as api_key_prefix, model_name, is_active, is_default, priority 
FROM ai_provider_settings;
