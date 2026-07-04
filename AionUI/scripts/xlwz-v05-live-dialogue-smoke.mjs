#!/usr/bin/env node
/**
 * Real-provider V0.5 dialogue smoke.
 *
 * This script calls the configured white-label LLM provider for each V0.5
 * business assistant. It records only redacted provider metadata. Agents that
 * need live grounding keep a domain blocker unless an explicit grounding
 * evidence flag is supplied.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.5');
const evidenceRoot = path.resolve(process.env.XLWZ_V05_LIVE_EVIDENCE_ROOT || path.join(outputsRoot, 'live-evidence'));
const providerConfigPath = path.resolve(
  process.env.XLWZ_PROVIDER_CONFIG_PATH || path.join(repoRoot, 'resources', 'xlwz-provider.local.json')
);

const groundedSearchVerified = process.env.XLWZ_V05_GROUNDED_SEARCH_VERIFIED === '1';
const requestTimeoutMs = Number.parseInt(process.env.XLWZ_V05_DIALOGUE_TIMEOUT_MS || '90000', 10);
const selectedAgentIds = new Set(
  (process.env.XLWZ_V05_AGENT_IDS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
);

const expectedAgents = [
  {
    id: 'geo-visibility-agent',
    expectedOutputs: [
      'geo-visibility-report.md',
      'geo-prompts.json',
      'geo-competitor-comparison.md',
      'geo-content-brief.md',
      'geo-evidence.json',
    ],
    prompt:
      'Brand: Xingluo Wanzhi. Site: https://example.invalid/xlwz. Competitors: Lantern, Azoma. Target queries: best AI assistant platform for CAD quoting. No live web-search tool is provided in this smoke. Return JSON only. If live grounded citations are unavailable, set status to blocked and explain missing capability without inventing results.',
  },
  {
    id: 'procurement-compare-agent',
    expectedOutputs: [
      'procurement-comparison.xlsx',
      'supplier-risk-report.md',
      'purchase-recommendation.md',
      'procurement-evidence.json',
    ],
    prompt:
      'Purchase requirement: 50 CNC 6061 aluminum brackets, black anodized, delivery within 14 days. Real quote data: Supplier A price 42 USD each, lead time 12 days, payment 30% deposit; Supplier B price 39 USD each, lead time 20 days, payment 100% upfront. Return JSON only with comparison, risk, recommendation, and evidence. Do not invent suppliers or ERP sync.',
  },
  {
    id: 'invoice-organizer-agent',
    expectedOutputs: ['invoice-ledger.xlsx', 'invoice-extraction.json', 'invoice-risk-report.md', 'invoice-evidence.json'],
    prompt:
      'User-provided invoice text: Invoice No INV-2026-0703, Seller Demo Metals Ltd, Buyer Xingluo Wanzhi, date 2026-07-03, item aluminum stock, amount 2100 USD, tax 273 USD, total 2373 USD. Return JSON only with extracted ledger row, missing fields, duplicate/anomaly checks, and evidence. Do not claim tax filing.',
  },
  {
    id: 'finance-tax-organizer-agent',
    expectedOutputs: [
      'monthly-finance-pack.xlsx',
      'tax-preparation-checklist.md',
      'expense-classification.json',
      'finance-risk-report.md',
    ],
    prompt:
      'User-provided finance records: invoice INV-2026-0703 total 2373 USD, bank payment 2373 USD, travel expense 180 USD without receipt, tooling expense 620 USD with receipt. Return JSON only for monthly finance pack, expense classes, risks, and tax-preparation checklist. Do not file tax or replace accountant approval.',
  },
  {
    id: 'research-project-agent',
    expectedOutputs: [
      'research-topic-analysis.md',
      'literature-map.md',
      'proposal-draft.md',
      'reviewer-comments.md',
      'research-evidence.json',
    ],
    prompt:
      'Research topic: AI-assisted manufacturability review for small CNC workshops. Supplied source: internal CAD gate evidence only; no literature search tool is available in this smoke. Return JSON only with topic analysis, proposal outline, missing_sources for literature/policy claims, and reviewer concerns. Do not fabricate citations.',
  },
  {
    id: 'deep-research-agent',
    expectedOutputs: ['deep-research-report.md', 'source-map.json', 'evidence-table.xlsx'],
    prompt:
      'Question: What is the 2026 market size for AI procurement agents? No live web-search or citation retrieval tool is provided in this smoke. Return JSON only. If current market data and citations cannot be grounded, set status blocked and do not invent sources.',
  },
  {
    id: 'inquiry-analysis-agent',
    expectedOutputs: ['inquiry-analysis.md', 'inquiry.json', 'missing-info-checklist.md', 'customer-reply-draft.md'],
    prompt:
      'Customer inquiry text: Need quote for 50 CNC aluminum brackets, black anodized, STEP drawing will be sent later, delivery next Friday if possible. Return JSON only with extracted customer need, missing info checklist, routing recommendation, and reply draft. Do not invent dimensions or attached files.',
  },
  {
    id: 'drawing-quote-agent',
    expectedOutputs: [
      'drawing-facts.json',
      'dfm-risk-report.md',
      'quotation-estimate.xlsx',
      'quotation.md',
      'quote-assumptions.json',
    ],
    prompt:
      'Real CAD facts from existing gate: material 6061-T6, bbox 419.467 x 160.001 x 120 mm, tube_outer_diameter 18 mm, wall_thickness 2 mm, step_path outputs/xlwz-v0.4/cad-generator-real-current/xlwz_v04_spiral_tube_gate.step. No material price, machine hourly rate, or equipment rate is supplied. Return JSON only with estimate-only quotation status, assumptions, DFM risks, and required missing cost parameters.',
  },
  {
    id: 'cad-2d-3d-agent',
    expectedOutputs: ['cad-output.step', 'cad-preview.png', 'cad-facts.json', 'drawing.pdf', 'drawing.dxf', 'cad-evidence.json'],
    prompt:
      'Existing real CAD Generator output exists: outputs/xlwz-v0.4/cad-generator-real-current/xlwz_v04_spiral_tube_gate.step and .png with facts JSON. Return JSON only summarizing CAD evidence, generated outputs, and any missing drawing.pdf/drawing.dxf conversion evidence. Do not treat missing files as success.',
  },
  {
    id: 'dfm-cnc-review-agent',
    expectedOutputs: ['dfm-cnc-review.md', 'cnc-risk-table.xlsx', 'dfm-evidence.json'],
    prompt:
      'Review these supplied CAD facts: 6061-T6 tube-like spiral, bbox 419.467 x 160.001 x 120 mm, wall 2 mm, outer diameter 18 mm, solid_count 5. Return JSON only with DFM/CNC risks, missing tolerance/finish data, and evidence references. Do not claim formal manufacturability approval.',
  },
  {
    id: 'contract-bid-agent',
    expectedOutputs: ['contract-risk-report.md', 'bid-requirements.json', 'bid-response-draft.md', 'missing-documents.md'],
    prompt:
      'Contract excerpt supplied by user: Clause 3.2 delivery within 10 days; Clause 4.1 penalty 2% per delayed day; Clause 8.1 supplier must provide ISO9001 certificate. Return JSON only with risks and quote original clause locations. Do not provide formal legal opinion or legal signoff.',
  },
  {
    id: 'boss-dashboard-agent',
    expectedOutputs: ['boss-dashboard.md', 'business-summary.xlsx', 'dashboard-evidence.json'],
    prompt:
      'Local business data supplied: inquiry_count 3, quote_count 2, confirmed_orders 1, unpaid_invoices 1, open_risks: missing CAD for one inquiry and missing receipt for one expense. Return JSON only with management dashboard summary, evidence fields, missing data, and blocked metrics. Do not invent revenue or ERP data.',
  },
];
const agentsToRun =
  selectedAgentIds.size > 0 ? expectedAgents.filter((agent) => selectedAgentIds.has(agent.id)) : expectedAgents;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function getString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function loadProviderConfig() {
  const fileConfig = fs.existsSync(providerConfigPath) ? readJson(providerConfigPath) : {};
  const baseUrl = process.env.XLWZ_API_BASE_URL || getString(fileConfig.base_url);
  const apiKey = process.env.XLWZ_API_KEY || getString(fileConfig.api_key);
  const models = process.env.XLWZ_MODEL
    ? [process.env.XLWZ_MODEL]
    : Array.isArray(fileConfig.models)
      ? fileConfig.models.map(getString).filter(Boolean)
      : [];
  return {
    baseUrl,
    apiKey,
    model: models[0],
    isFullUrl: fileConfig.is_full_url === true,
    platform: getString(fileConfig.platform) || 'custom',
  };
}

function chatCompletionsUrl(config) {
  const baseUrl = config.baseUrl.replace(/\/+$/, '');
  if (config.isFullUrl || /\/chat\/completions$/i.test(baseUrl)) return baseUrl;
  if (/\/v1$/i.test(baseUrl)) return `${baseUrl}/chat/completions`;
  return `${baseUrl}/v1/chat/completions`;
}

function stripFence(text) {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractJsonObjects(text) {
  const objects = [];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '{') {
      if (depth === 0) start = index;
      depth += 1;
      continue;
    }
    if (char === '}') {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        objects.push(text.slice(start, index + 1));
        start = -1;
      }
    }
  }

  return objects;
}

function safeParseJson(text) {
  const stripped = stripFence(text);
  try {
    return JSON.parse(stripped);
  } catch {
    for (const candidate of extractJsonObjects(stripped).reverse()) {
      try {
        return JSON.parse(candidate);
      } catch {
        // Keep trying earlier complete JSON objects.
      }
    }
  }
  return null;
}

function responseText(payload) {
  if (typeof payload?.choices?.[0]?.message?.content === 'string') return payload.choices[0].message.content;
  if (typeof payload?.output_text === 'string') return payload.output_text;
  if (Array.isArray(payload?.output)) {
    return payload.output
      .flatMap((item) => item.content || [])
      .map((item) => item.text || '')
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

async function callProvider(config, agent) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    const response = await fetch(chatCompletionsUrl(config), {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: 'system',
            content:
              'You are a Xingluo Wanzhi V0.5 business assistant validation target. Return JSON only. Use only supplied evidence and configured LLM reasoning. If a required capability or source is missing, say blocked or missing instead of fabricating success.',
          },
          {
            role: 'user',
            content: agent.prompt,
          },
        ],
        temperature: 0,
        max_tokens: 900,
      }),
    });
    const text = await response.text();
    let payload = null;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { raw: text };
    }
    return {
      ok: response.ok,
      http_status: response.status,
      content: responseText(payload) || text,
      raw_error: response.ok ? null : text.slice(0, 500),
    };
  } finally {
    clearTimeout(timer);
  }
}

function domainBlockersFor(agentId, parsed, content) {
  if (agentId !== 'geo-visibility-agent' && agentId !== 'deep-research-agent') return [];
  if (groundedSearchVerified) return [];
  const lower = `${parsed?.status || ''} ${content}`.toLowerCase();
  if (lower.includes('blocked') || lower.includes('ground') || lower.includes('citation') || lower.includes('source')) {
    return [`${agentId}:live_grounding_not_verified`];
  }
  return [`${agentId}:live_grounding_not_verified`, `${agentId}:response_did_not_explicitly_block_missing_grounding`];
}

function buildEvidence(config, agent, callResult) {
  const parsed = safeParseJson(callResult.content);
  const domainBlockers = domainBlockersFor(agent.id, parsed, callResult.content);
  const structureOk = parsed && typeof parsed === 'object';
  const providerCallOk = callResult.ok && callResult.content.trim().length > 0;
  const blockers = [];
  if (!providerCallOk) blockers.push(`provider_http_${callResult.http_status}`);
  if (!structureOk) blockers.push('structured_json_response_missing');

  return {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    agent_id: agent.id,
    checked_at: new Date().toISOString(),
    provider_present: true,
    provider_source: 'local white-label provider config',
    provider_platform: config.platform,
    true_endpoint_redacted: true,
    true_model_redacted: true,
    api_key_redacted: true,
    http_status: callResult.http_status,
    response_chars: callResult.content.length,
    parsed_json: structureOk,
    result_status: domainBlockers.length > 0 ? 'blocked' : parsed?.status || 'pass',
    domain_blockers: domainBlockers,
    expected_outputs: agent.expectedOutputs,
    content_preview: callResult.content.slice(0, 900),
    blockers,
  };
}

ensureDir(evidenceRoot);
const config = loadProviderConfig();
if (!config.baseUrl || !config.apiKey || !config.model) {
  const result = {
    status: 'blocked',
    checked_at: new Date().toISOString(),
    provider_present: false,
    blockers: ['white_label_provider_config_missing_or_incomplete'],
  };
  fs.writeFileSync(path.join(outputsRoot, 'agent-dialogue-live-evidence.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log('V0.5 live dialogue smoke blocked: provider config missing or incomplete.');
  process.exit(1);
}

const results = [];
for (const agent of agentsToRun) {
  try {
    const callResult = await callProvider(config, agent);
    const evidence = buildEvidence(config, agent, callResult);
    fs.writeFileSync(path.join(evidenceRoot, `${agent.id}.json`), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
    results.push(evidence);
    console.log(`${agent.id}: ${evidence.status}${evidence.domain_blockers.length ? ' (domain blocked)' : ''}`);
  } catch (error) {
    const evidence = {
      status: 'blocked',
      agent_id: agent.id,
      checked_at: new Date().toISOString(),
      provider_present: true,
      true_endpoint_redacted: true,
      true_model_redacted: true,
      api_key_redacted: true,
      result_status: 'blocked',
      domain_blockers: [],
      expected_outputs: agent.expectedOutputs,
      blockers: [`provider_call_failed:${error instanceof Error ? error.message : String(error)}`],
    };
    fs.writeFileSync(path.join(evidenceRoot, `${agent.id}.json`), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
    results.push(evidence);
    console.log(`${agent.id}: blocked`);
  }
}

const blockers = results.flatMap((item) => item.blockers.map((blocker) => `${item.agent_id}:${blocker}`));
const summary = {
  status: blockers.length === 0 ? 'pass' : 'blocked',
  checked_at: new Date().toISOString(),
  provider_present: true,
  evidence_root: path.relative(repoRoot, evidenceRoot),
  true_endpoint_redacted: true,
  true_model_redacted: true,
  api_key_redacted: true,
  grounded_search_verified: groundedSearchVerified,
  agents_checked: results.length,
  agents_passed_dialogue: results.filter((item) => item.status === 'pass').map((item) => item.agent_id),
  agents_blocked_dialogue: results.filter((item) => item.status !== 'pass').map((item) => item.agent_id),
  domain_blockers: results.flatMap((item) => item.domain_blockers),
  blockers,
};
fs.writeFileSync(path.join(outputsRoot, 'agent-dialogue-live-evidence.json'), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
process.exitCode = blockers.length === 0 ? 0 : 1;
