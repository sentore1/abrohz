import { createClient } from "@/lib/supabase/server";

export interface AIProvider {
  id: string;
  provider_name: "openai" | "gemini" | "claude" | "groq";
  api_key: string;
  model_name: string;
  is_active: boolean;
  is_default: boolean;
  priority: number;
  max_tokens: number;
  temperature: number;
}

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIResponse {
  content: string;
  provider: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Get the active AI provider based on priority and availability
 */
export async function getActiveAIProvider(): Promise<AIProvider | null> {
  const supabase = await createClient();

  // First try to get the default provider
  const { data: defaultProvider } = await supabase
    .from("ai_provider_settings")
    .select("*")
    .eq("is_active", true)
    .eq("is_default", true)
    .single();

  if (defaultProvider && defaultProvider.api_key) {
    return defaultProvider;
  }

  // If no default, get the highest priority active provider
  const { data: providers } = await supabase
    .from("ai_provider_settings")
    .select("*")
    .eq("is_active", true)
    .order("priority", { ascending: false })
    .limit(1);

  if (providers && providers.length > 0 && providers[0].api_key) {
    return providers[0];
  }

  // Fallback to environment variables
  const envProviders: AIProvider[] = [];
  
  if (process.env.OPENAI_API_KEY) {
    envProviders.push({
      id: "env-openai",
      provider_name: "openai",
      api_key: process.env.OPENAI_API_KEY,
      model_name: "gpt-4o-mini",
      is_active: true,
      is_default: true,
      priority: 3,
      max_tokens: 4000,
      temperature: 0.7,
    });
  }

  if (process.env.GROQ_API_KEY) {
    envProviders.push({
      id: "env-groq",
      provider_name: "groq",
      api_key: process.env.GROQ_API_KEY,
      model_name: "llama-3.3-70b-specdec",
      is_active: true,
      is_default: false,
      priority: 2,
      max_tokens: 4000,
      temperature: 0.7,
    });
  }

  if (process.env.GEMINI_API_KEY) {
    envProviders.push({
      id: "env-gemini",
      provider_name: "gemini",
      api_key: process.env.GEMINI_API_KEY,
      model_name: "gemini-2.0-flash-exp",
      is_active: true,
      is_default: false,
      priority: 1,
      max_tokens: 4000,
      temperature: 0.7,
    });
  }

  // Return the highest priority provider from env
  if (envProviders.length > 0) {
    return envProviders.sort((a, b) => b.priority - a.priority)[0];
  }

  return null;
}

/**
 * Call the AI provider with messages
 */
export async function callAI(
  messages: AIMessage[],
  options?: {
    provider?: AIProvider;
    maxTokens?: number;
    temperature?: number;
  }
): Promise<AIResponse> {
  const provider = options?.provider || (await getActiveAIProvider());

  if (!provider) {
    throw new Error("No AI provider configured");
  }

  const maxTokens = options?.maxTokens || provider.max_tokens;
  const temperature = options?.temperature ?? provider.temperature;

  switch (provider.provider_name) {
    case "openai":
      return await callOpenAI(provider, messages, maxTokens, temperature);
    case "gemini":
      return await callGemini(provider, messages, maxTokens, temperature);
    case "claude":
      return await callClaude(provider, messages, maxTokens, temperature);
    case "groq":
      return await callGroq(provider, messages, maxTokens, temperature);
    default:
      throw new Error(`Unsupported provider: ${provider.provider_name}`);
  }
}

async function callOpenAI(
  provider: AIProvider,
  messages: AIMessage[],
  maxTokens: number,
  temperature: number
): Promise<AIResponse> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.api_key}`,
    },
    body: JSON.stringify({
      model: provider.model_name,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  const data = await response.json();

  return {
    content: data.choices[0].message.content,
    provider: "openai",
    model: provider.model_name,
    usage: data.usage,
  };
}

async function callGemini(
  provider: AIProvider,
  messages: AIMessage[],
  maxTokens: number,
  temperature: number
): Promise<AIResponse> {
  // Convert messages to Gemini format
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const systemInstruction = messages.find((m) => m.role === "system")?.content;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${provider.model_name}:generateContent?key=${provider.api_key}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents,
        systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${error}`);
  }

  const data = await response.json();

  return {
    content: data.candidates[0].content.parts[0].text,
    provider: "gemini",
    model: provider.model_name,
    usage: {
      prompt_tokens: data.usageMetadata?.promptTokenCount || 0,
      completion_tokens: data.usageMetadata?.candidatesTokenCount || 0,
      total_tokens: data.usageMetadata?.totalTokenCount || 0,
    },
  };
}

async function callClaude(
  provider: AIProvider,
  messages: AIMessage[],
  maxTokens: number,
  temperature: number
): Promise<AIResponse> {
  // Extract system message
  const systemMessage = messages.find((m) => m.role === "system")?.content || "";
  const conversationMessages = messages.filter((m) => m.role !== "system");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": provider.api_key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: provider.model_name,
      max_tokens: maxTokens,
      temperature,
      system: systemMessage,
      messages: conversationMessages,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Claude API error: ${error}`);
  }

  const data = await response.json();

  return {
    content: data.content[0].text,
    provider: "claude",
    model: provider.model_name,
    usage: {
      prompt_tokens: data.usage.input_tokens,
      completion_tokens: data.usage.output_tokens,
      total_tokens: data.usage.input_tokens + data.usage.output_tokens,
    },
  };
}

async function callGroq(
  provider: AIProvider,
  messages: AIMessage[],
  maxTokens: number,
  temperature: number
): Promise<AIResponse> {
  // ── Remap deprecated Groq model names to their current replacements ──
  // Groq periodically retires model deployments; this prevents hard failures
  // when an old model name is stored in the database.
  const GROQ_MODEL_ALIASES: Record<string, string> = {
    "llama-3.3-70b-versatile":               "llama-3.3-70b-specdec",
    "llama-3.1-70b-versatile":               "llama-3.3-70b-specdec",
    "llama-3.1-8b-instant":                  "llama3-8b-8192",
    "llama2-70b-4096":                        "llama3-70b-8192",
    "mixtral-8x7b-32768":                    "llama-3.3-70b-specdec",
    "openai/gpt-oss-20b":                    "llama-3.3-70b-specdec",
  };

  const resolvedModel = GROQ_MODEL_ALIASES[provider.model_name] || provider.model_name;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.api_key}`,
    },
    body: JSON.stringify({
      model: resolvedModel,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq API error: ${error}`);
  }

  const data = await response.json();

  return {
    content: data.choices[0].message.content,
    provider: "groq",
    model: resolvedModel,
    usage: data.usage,
  };
}

/**
 * Test an AI provider connection
 */
export async function testAIProvider(provider: AIProvider): Promise<boolean> {
  try {
    const response = await callAI(
      [
        {
          role: "user",
          content: "Say 'OK' if you can read this message.",
        },
      ],
      { provider, maxTokens: 10 }
    );

    return response.content.toLowerCase().includes("ok");
  } catch (error) {
    console.error("AI provider test failed:", error);
    return false;
  }
}
