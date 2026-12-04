import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { firstSet, type ProviderDefinition } from './types.ts';

/**
 * Nebius Token Factory: hosted open-weight models behind an OpenAI-compatible API.
 * This is the primary path for AI Engineer Sydney (the same models OpenCode uses).
 * The default model was chosen by running the workshop task live; see docs/PROVIDERS.md.
 */
export const NEBIUS_BASE_URL = 'https://api.tokenfactory.nebius.com/v1';
export const NEBIUS_DEFAULT_MODEL = 'Qwen/Qwen3.8-27B';

export const nebius: ProviderDefinition = {
  id: 'nebius',
  label: 'Nebius Token Factory (open-weight models)',
  tier: 'core',
  defaultModel: NEBIUS_DEFAULT_MODEL,
  exampleModel: NEBIUS_DEFAULT_MODEL,
  credentialEnv: ['NEBIUS_API_KEY'],
  credentialRequired: true,
  requiredEnv: [],
  docsUrl: 'https://tokenfactory.nebius.com/',
  // Qwen and Kimi recommend 0.6 for agentic use; OpenCode applies similar per-model defaults.
  defaultTemperature: 0.6,
  createModel(modelId, settings) {
    const baseURL = (settings.baseURL ?? (settings.env.NEBIUS_BASE_URL?.trim() || NEBIUS_BASE_URL)).replace(/\/+$/, '');
    const provider = createOpenAICompatible({
      name: 'nebius',
      baseURL,
      apiKey: firstSet(settings.env, this.credentialEnv),
      includeUsage: true,
    });
    return provider(modelId);
  },
};
