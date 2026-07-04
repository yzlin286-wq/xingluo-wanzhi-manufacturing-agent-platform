/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { XLWZ_GUID_ASSISTANT_ORDER } from '@/renderer/pages/guid/hooks/useCustomAgentsLoader';

describe('XLWZ_GUID_ASSISTANT_ORDER', () => {
  it('keeps the white-label homepage to office assistants plus V0.5 business agents', () => {
    expect(XLWZ_GUID_ASSISTANT_ORDER).toEqual([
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
    ]);
    expect(XLWZ_GUID_ASSISTANT_ORDER).not.toContain('solidworks-threaded-holes');
    expect(XLWZ_GUID_ASSISTANT_ORDER).not.toContain('parametric-step-generator');
    expect(XLWZ_GUID_ASSISTANT_ORDER).not.toContain('manufacturing-cad-router');
  });
});
