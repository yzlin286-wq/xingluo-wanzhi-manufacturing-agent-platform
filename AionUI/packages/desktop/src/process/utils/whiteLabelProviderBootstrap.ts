/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { httpRequest } from '@/common/adapter/httpBridge';
import {
  WHITE_LABEL_PROVIDER_CONFIG_RESOURCE,
  WHITE_LABEL_PROVIDER_DISPLAY_NAME,
  WHITE_LABEL_PROVIDER_ID,
} from '@/common/config/constants';
import type { IProvider } from '@/common/config/storage';
import type { CreateProviderRequest, UpdateProviderRequest } from '@/common/types/provider/providerApi';

type WhiteLabelProviderConfigFile = {
  platform?: unknown;
  base_url?: unknown;
  api_key?: unknown;
  models?: unknown;
  is_full_url?: unknown;
  context_limit?: unknown;
};

type WhiteLabelProviderBootstrapOptions = {
  requireConfig?: boolean;
  phase?: string;
};

const getString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;

const getWhiteLabelProviderConfigCandidates = (): string[] => {
  const candidates = [
    process.env.XLWZ_PROVIDER_CONFIG_PATH,
    (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath
      ? path.join(
          (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath as string,
          WHITE_LABEL_PROVIDER_CONFIG_RESOURCE
        )
      : undefined,
    path.join(process.cwd(), 'resources', WHITE_LABEL_PROVIDER_CONFIG_RESOURCE),
  ];
  return Array.from(new Set(candidates.filter((item): item is string => Boolean(item))));
};

const readWhiteLabelProviderConfigFile = async (): Promise<WhiteLabelProviderConfigFile | null> => {
  for (const candidate of getWhiteLabelProviderConfigCandidates()) {
    if (!existsSync(candidate)) continue;
    const raw = (await readFile(candidate, 'utf8')).replace(/^\uFEFF/, '');
    return JSON.parse(raw) as WhiteLabelProviderConfigFile;
  }
  return null;
};

const loadWhiteLabelProviderRequest = async (
  options: WhiteLabelProviderBootstrapOptions = {}
): Promise<CreateProviderRequest | null> => {
  const config = (await readWhiteLabelProviderConfigFile()) ?? {};
  const baseUrl = process.env.XLWZ_API_BASE_URL || getString(config.base_url);
  const apiKey = process.env.XLWZ_API_KEY || getString(config.api_key);
  const envModel = process.env.XLWZ_MODEL;
  const fileModels = Array.isArray(config.models)
    ? config.models.map(getString).filter((item): item is string => Boolean(item))
    : [];
  const models = envModel ? [envModel] : fileModels;

  if (!baseUrl && !apiKey && models.length === 0) {
    if (options.requireConfig) {
      throw new Error('White-label provider config is required but was not found.');
    }
    console.info('[WhiteLabel] bundled provider skipped because no local provider config was found');
    return null;
  }
  if (!baseUrl || !apiKey || models.length === 0) {
    throw new Error('White-label provider config must include base_url, api_key, and at least one model.');
  }

  const platform = process.env.XLWZ_PROVIDER_PLATFORM || getString(config.platform) || 'custom';
  const modelProtocols = Object.fromEntries(models.map((model) => [model, 'openai']));
  const contextLimit = typeof config.context_limit === 'number' ? config.context_limit : undefined;

  return {
    id: WHITE_LABEL_PROVIDER_ID,
    platform,
    name: WHITE_LABEL_PROVIDER_DISPLAY_NAME,
    base_url: baseUrl,
    api_key: apiKey,
    models,
    enabled: true,
    is_full_url: config.is_full_url === true,
    context_limit: contextLimit,
    model_protocols: modelProtocols,
    model_enabled: Object.fromEntries(models.map((model) => [model, true])),
    capabilities: [{ type: 'text' }, { type: 'vision' }, { type: 'function_calling' }],
  };
};

export async function ensureWhiteLabelProviderReady(
  options: WhiteLabelProviderBootstrapOptions = {}
): Promise<boolean> {
  const request = await loadWhiteLabelProviderRequest(options);
  if (!request) return false;

  const providers = (await httpRequest<IProvider[]>('GET', '/api/providers')) || [];
  const existing = providers.find((provider) => provider.id === WHITE_LABEL_PROVIDER_ID);
  if (existing) {
    const { id: _id, ...body } = request;
    await httpRequest<IProvider>('PUT', `/api/providers/${WHITE_LABEL_PROVIDER_ID}`, body satisfies UpdateProviderRequest);
    console.info('[WhiteLabel] bundled provider updated in backend provider catalog', options.phase ?? '');
    return true;
  }

  await httpRequest<IProvider>('POST', '/api/providers', request);
  console.info('[WhiteLabel] bundled provider created in backend provider catalog', options.phase ?? '');
  return true;
}
