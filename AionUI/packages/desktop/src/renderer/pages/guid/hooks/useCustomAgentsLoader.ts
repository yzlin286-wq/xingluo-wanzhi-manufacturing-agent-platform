/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { WHITE_LABEL_PROVIDER_FORCED } from '@/common/config/constants';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import { useEffect } from 'react';
import useSWR, { mutate as swrMutate } from 'swr';

type UseCustomAgentsLoaderResult = {
  /**
   * Preset assistant catalog returned by the backend — merged builtin + user +
   * extension, already sorted. This is the list the Guid pill bar and the
   * Settings list render.
   */
  assistants: Assistant[];
};

export const XLWZ_GUID_ASSISTANT_ORDER = [
  'word-creator',
  'ppt-creator',
  'excel-creator',
  'dashboard-creator',
  'geo-visibility-agent',
  'procurement-compare-agent',
  'invoice-organizer-agent',
  'finance-tax-organizer-agent',
  'research-project-agent',
  'deep-research-agent',
  'inquiry-analysis-agent',
  'drawing-quote-agent',
  'cad-2d-3d-agent',
  'dfm-cnc-review-agent',
  'contract-bid-agent',
  'boss-dashboard-agent',
] as const;

const XLWZ_GUID_ASSISTANT_ORDER_INDEX = new Map<string, number>(
  XLWZ_GUID_ASSISTANT_ORDER.map((assistantId, index) => [assistantId, index])
);

const filterWhiteLabelGuidAssistants = (assistants: Assistant[]): Assistant[] => {
  if (!WHITE_LABEL_PROVIDER_FORCED) {
    return assistants;
  }

  return assistants
    .filter((assistant) => XLWZ_GUID_ASSISTANT_ORDER_INDEX.has(assistant.id))
    .map((assistant) => ({
      ...assistant,
      sort_order: XLWZ_GUID_ASSISTANT_ORDER_INDEX.get(assistant.id) ?? assistant.sort_order,
    }));
};

/**
 * Loads the assistant catalog consumed by Guid. Phase 2 removes `/api/agents`
 * as a user-facing candidate source, so this hook intentionally exposes only
 * the assistant list shared with settings/conversation flows.
 */
export const useCustomAgentsLoader = (): UseCustomAgentsLoaderResult => {
  // Preset assistants share their own cache so settings / guid / conversation
  // all see the same list without duplicate HTTP calls.
  const { data: assistantList } = useSWR('assistants.list', async () => {
    try {
      return await ipcBridge.assistants.list.invoke();
    } catch (error) {
      console.error('Failed to load assistants:', error);
      return [] as Assistant[];
    }
  });
  const assistants = filterWhiteLabelGuidAssistants(assistantList ?? []);

  useEffect(() => {
    void swrMutate('assistants.list');
  }, []);

  return {
    assistants,
  };
};
