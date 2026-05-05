"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, Plus, Trash2, CheckCircle2, AlertCircle, TestTube2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface AIProvider {
  id: string;
  provider_name: string;
  api_key: string;
  model_name: string;
  is_active: boolean;
  is_default: boolean;
  priority: number;
  max_tokens: number;
  temperature: number;
}

const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI", models: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"] },
  { value: "gemini", label: "Google Gemini", models: ["gemini-2.0-flash-exp", "gemini-1.5-pro", "gemini-1.5-flash"] },
  { value: "claude", label: "Anthropic Claude", models: ["claude-3-5-sonnet-20241022", "claude-3-opus-20240229", "claude-3-haiku-20240307"] },
  { value: "groq", label: "Groq", models: ["llama-3.3-70b-versatile", "mixtral-8x7b-32768", "gemma2-9b-it"] },
];

export default function AISettingsPage() {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      const response = await fetch("/api/admin/ai-settings");
      if (!response.ok) throw new Error("Failed to fetch providers");
      const data = await response.json();
      setProviders(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load AI provider settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (provider: AIProvider) => {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/ai-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(provider),
      });

      if (!response.ok) throw new Error("Failed to save provider");

      toast({
        title: "Success",
        description: `${provider.provider_name} settings saved successfully`,
      });

      fetchProviders();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save provider settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this provider?")) return;

    try {
      const response = await fetch(`/api/admin/ai-settings?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete provider");

      toast({
        title: "Success",
        description: "Provider deleted successfully",
      });

      fetchProviders();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete provider",
        variant: "destructive",
      });
    }
  };

  const handleTest = async (provider: AIProvider) => {
    if (!provider.api_key) {
      toast({
        title: "Error",
        description: "Please enter an API key first",
        variant: "destructive",
      });
      return;
    }

    setTesting(provider.id || provider.provider_name);
    try {
      const response = await fetch("/api/admin/ai-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
      } else {
        toast({
          title: "Test Failed",
          description: data.message || "Provider test failed",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to test provider connection",
        variant: "destructive",
      });
    } finally {
      setTesting(null);
    }
  };

  const handleAddProvider = () => {
    const newProvider: AIProvider = {
      id: "",
      provider_name: "openai",
      api_key: "",
      model_name: "gpt-4o-mini",
      is_active: false,
      is_default: false,
      priority: providers.length + 1,
      max_tokens: 4000,
      temperature: 0.7,
    };
    setProviders([...providers, newProvider]);
  };

  const updateProvider = (index: number, field: keyof AIProvider, value: any) => {
    const updated = [...providers];
    updated[index] = { ...updated[index], [field]: value };
    
    // If setting as default, unset others
    if (field === "is_default" && value === true) {
      updated.forEach((p, i) => {
        if (i !== index) p.is_default = false;
      });
    }
    
    setProviders(updated);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">AI Provider Settings</h1>
        <p className="text-muted-foreground">
          Configure AI providers for DNA analysis and other AI-powered features
        </p>
      </div>

      {/* Info Card */}
      <Card className="mb-6 border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-shrink-0">
              <AlertCircle className="h-6 w-6 text-blue-600" />
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-900">How to Add AI Providers</h3>
              <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                <li>Click "Add Provider" button below</li>
                <li>Select a provider (OpenAI, Gemini, Claude, or Groq)</li>
                <li>Get your API key from the provider's website</li>
                <li>Paste the API key and configure settings</li>
                <li>Toggle "Active" and optionally "Set as Default"</li>
                <li>Click "Test Connection" to verify it works</li>
                <li>Click "Save Configuration" to store the settings</li>
              </ol>
              <div className="mt-3 pt-3 border-t border-blue-200">
                <p className="text-sm font-medium text-blue-900 mb-1">Get API Keys:</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-blue-700">
                  <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    • OpenAI API Keys →
                  </a>
                  <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    • Gemini API Keys →
                  </a>
                  <a href="https://console.anthropic.com/" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    • Claude API Keys →
                  </a>
                  <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    • Groq API Keys →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mb-6">
        <Button onClick={handleAddProvider}>
          <Plus className="mr-2 h-4 w-4" />
          Add Provider
        </Button>
      </div>

      <div className="space-y-6">
        {providers.map((provider, index) => {
          const providerInfo = PROVIDER_OPTIONS.find(p => p.value === provider.provider_name);
          
          return (
            <Card key={provider.id || index}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {providerInfo?.label || provider.provider_name}
                      {provider.is_active && (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      )}
                      {provider.is_default && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                          Default
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription>
                      Configure {providerInfo?.label} API settings
                    </CardDescription>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => provider.id && handleDelete(provider.id)}
                    disabled={!provider.id}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Provider</Label>
                    <Select
                      value={provider.provider_name}
                      onValueChange={(value) => {
                        updateProvider(index, "provider_name", value);
                        const newProviderInfo = PROVIDER_OPTIONS.find(p => p.value === value);
                        if (newProviderInfo) {
                          updateProvider(index, "model_name", newProviderInfo.models[0]);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROVIDER_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Model</Label>
                    <Select
                      value={provider.model_name}
                      onValueChange={(value) => updateProvider(index, "model_name", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {providerInfo?.models.map((model) => (
                          <SelectItem key={model} value={model}>
                            {model}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>API Key</Label>
                  <Input
                    type="password"
                    value={provider.api_key}
                    onChange={(e) => updateProvider(index, "api_key", e.target.value)}
                    placeholder="Enter API key"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Max Tokens</Label>
                    <Input
                      type="number"
                      value={provider.max_tokens}
                      onChange={(e) => updateProvider(index, "max_tokens", parseInt(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Temperature</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={provider.temperature}
                      onChange={(e) => updateProvider(index, "temperature", parseFloat(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Input
                      type="number"
                      value={provider.priority}
                      onChange={(e) => updateProvider(index, "priority", parseInt(e.target.value))}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={provider.is_active}
                      onCheckedChange={(checked) => updateProvider(index, "is_active", checked)}
                    />
                    <Label>Active</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={provider.is_default}
                      onCheckedChange={(checked) => updateProvider(index, "is_default", checked)}
                    />
                    <Label>Set as Default</Label>
                  </div>
                </div>

                <Button
                  onClick={() => handleSave(provider)}
                  disabled={saving || !provider.api_key}
                  className="w-full"
                >
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save Configuration
                </Button>

                <Button
                  variant="outline"
                  onClick={() => handleTest(provider)}
                  disabled={testing === (provider.id || provider.provider_name) || !provider.api_key}
                  className="w-full"
                >
                  {testing === (provider.id || provider.provider_name) ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <TestTube2 className="mr-2 h-4 w-4" />
                  )}
                  Test Connection
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {providers.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No AI providers configured</p>
            <Button onClick={handleAddProvider} className="mt-4">
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Provider
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
