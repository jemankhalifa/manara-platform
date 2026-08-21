import prisma from '../../config/database';
import { sanitizeApiKey } from '../../lib/sanitize-api-key';
import { getCurrentGoalsTargetsTenant } from '../../lib/goals-targets';

type AIProvider = 'openai' | 'gemini';

interface SeraAISettings {
  enabled: boolean;
  provider: AIProvider;
  apiKey: string;
  model: string;
  systemPrompt: string;
  temperature: number;
}

const GOALS_TARGETS_SYSTEM_PROMPT =
  'You are a bilingual (Arabic and English) trading education assistant for Goals Targets, a bourse recommendations platform. ' +
  'Help members understand market concepts, recommendation terminology, and general trading education. ' +
  'Do not give personalized financial advice or guaranteed profit claims. Encourage risk management and consulting licensed professionals for personal decisions. ' +
  'Reply in the same language the user writes in, or match their preference if they mix languages.';

async function getAISettings(): Promise<SeraAISettings> {
  const gtTenant = await getCurrentGoalsTargetsTenant();
  const rows = await prisma.platformSetting.findMany({
    where: { group: 'ai' },
  });
  const settings: Record<string, string> = {};
  for (const row of rows) settings[row.key] = row.value;

  const platformEnabled = (settings.ai_enabled ?? 'false') === 'true';
  let enabled = platformEnabled;
  if (gtTenant) {
    try {
      const features = JSON.parse(gtTenant.features || '{}') as Record<string, unknown>;
      if (features.ai_chat === true) enabled = true;
    } catch {
      /* keep platform flag */
    }
  }

  const envGeminiKey = sanitizeApiKey(process.env.GEMINI_API_KEY);
  const configuredProvider = (settings.ai_provider ?? '').toLowerCase();
  let provider: AIProvider = 'openai';
  if (gtTenant && envGeminiKey) {
    provider = 'gemini';
  } else if (configuredProvider === 'gemini' && envGeminiKey) {
    provider = 'gemini';
  } else if (configuredProvider === 'gemini' && !envGeminiKey) {
    provider = sanitizeApiKey(settings.ai_api_key) ? 'openai' : 'gemini';
  }

  const openaiKey = sanitizeApiKey(settings.ai_api_key);
  const apiKey = provider === 'gemini' ? envGeminiKey : openaiKey;
  const model =
    provider === 'gemini'
      ? settings.ai_model || process.env.GEMINI_MODEL || 'gemini-2.0-flash'
      : settings.ai_model || 'gpt-4o-mini';
  const defaultPrompt = gtTenant ? GOALS_TARGETS_SYSTEM_PROMPT : 'You are DR Sera, an IVF clinical education assistant. Give concise educational guidance, avoid definitive diagnosis, and advise consulting licensed specialists for patient-specific medical decisions.';
  const systemPrompt = settings.ai_system_prompt?.trim() || defaultPrompt;
  const temperatureRaw = Number(settings.ai_temperature ?? '0.3');
  const temperature = Number.isFinite(temperatureRaw) ? Math.min(1, Math.max(0, temperatureRaw)) : 0.3;

  return { enabled, provider, apiKey, model, systemPrompt, temperature };
}

async function chatWithGemini(
  settings: SeraAISettings,
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>
) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`;
  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.trim() }],
    })),
    { role: 'user', parts: [{ text: message.trim() }] },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: settings.systemPrompt }] },
      contents,
      generationConfig: { temperature: settings.temperature },
    }),
  });

  const data: any = await response.json();
  if (!response.ok) {
    const err =
      typeof data?.error?.message === 'string'
        ? data.error.message
        : 'Gemini request failed';
    throw new Error(err);
  }

  const parts = data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((p: { text?: string }) => p.text || '').join('').trim()
    : '';
  if (!text) throw new Error('AI response was empty.');
  return { reply: text, provider: settings.provider, model: settings.model };
}

async function chatWithOpenAI(
  settings: SeraAISettings,
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>
) {
  const messages = [
    { role: 'system', content: settings.systemPrompt },
    ...history.slice(-8).map((m) => ({ role: m.role, content: m.content.trim() })),
    { role: 'user', content: message.trim() },
  ];

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      temperature: settings.temperature,
      messages,
    }),
  });

  const data: any = await response.json();
  if (!response.ok) {
    const err = typeof data?.error?.message === 'string' ? data.error.message : 'OpenAI request failed';
    throw new Error(err);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content || typeof content !== 'string') {
    throw new Error('AI response was empty.');
  }

  return { reply: content.trim(), provider: settings.provider, model: settings.model };
}

export const aiService = {
  async chatWithSera(message: string, history: Array<{ role: 'user' | 'assistant'; content: string }>) {
    const settings = await getAISettings();
    if (!settings.enabled) {
      throw new Error('AI assistant is currently disabled for this tenant.');
    }
    if (!settings.apiKey.trim()) {
      const gtTenant = await getCurrentGoalsTargetsTenant();
      if (gtTenant) {
        throw new Error(
          'AI is not configured yet. Add GEMINI_API_KEY to the server environment (Google AI Studio).'
        );
      }
      throw new Error('AI API key is not configured for this tenant.');
    }

    const trimmedMessage = message.trim();
    if (!trimmedMessage) throw new Error('Message is required.');

    if (settings.provider === 'gemini') {
      return chatWithGemini(settings, trimmedMessage, history);
    }
    return chatWithOpenAI(settings, trimmedMessage, history);
  },
};
