#!/usr/bin/env node
/**
 * Final Xingluo Wanzhi V0.5 validation gate.
 *
 * This script deliberately does not synthesize successful business-agent runs.
 * Static registry checks can pass from local files. Live business-agent prompts
 * pass only when an explicit evidence JSON is provided through
 * XLWZ_V05_LIVE_EVIDENCE_ROOT or a per-gate environment variable.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.5');
const v04OutputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.4');
const liveEvidenceRoot = process.env.XLWZ_V05_LIVE_EVIDENCE_ROOT
  ? path.resolve(process.env.XLWZ_V05_LIVE_EVIDENCE_ROOT)
  : path.join(outputsRoot, 'live-evidence');

const expectedAgents = [
  { id: 'geo-visibility-agent', group: 'geo', blocker: 'live_grounded_search_evidence_missing' },
  { id: 'procurement-compare-agent', group: 'procurement', blocker: 'real_procurement_quote_prompt_evidence_missing' },
  { id: 'invoice-organizer-agent', group: 'invoice-finance', blocker: 'real_invoice_parse_prompt_evidence_missing' },
  { id: 'finance-tax-organizer-agent', group: 'invoice-finance', blocker: 'real_finance_tax_prompt_evidence_missing' },
  { id: 'research-project-agent', group: 'research', blocker: 'real_research_project_prompt_evidence_missing' },
  { id: 'deep-research-agent', group: 'research', blocker: 'live_grounded_deep_research_evidence_missing' },
  { id: 'inquiry-analysis-agent', group: 'inquiry', blocker: 'real_inquiry_prompt_evidence_missing' },
  { id: 'drawing-quote-agent', group: 'drawing-quote', blocker: 'real_drawing_quote_prompt_evidence_missing' },
  { id: 'cad-2d-3d-agent', group: 'cad-2d-3d', blocker: 'real_cad_2d_3d_prompt_evidence_missing' },
  { id: 'dfm-cnc-review-agent', group: 'dfm-cnc', blocker: 'real_dfm_cnc_prompt_evidence_missing' },
  { id: 'contract-bid-agent', group: 'contract-bid', blocker: 'real_contract_bid_prompt_evidence_missing' },
  { id: 'boss-dashboard-agent', group: 'boss-dashboard', blocker: 'real_business_data_dashboard_prompt_evidence_missing' },
];

const staticGateFiles = [
  'market-research-gate.json',
  'github-research-gate.json',
  'agent-registry-gate.json',
  'builtins-due-diligence-gate.json',
  'agent-runtime-validation-gate.json',
];

const carriedGateSpecs = [
  {
    target: 'cad-generator-gate.json',
    source: path.join(v04OutputsRoot, 'cad-generator-gate.json'),
    blocker: 'v04_cad_generator_evidence_missing_or_blocked',
  },
  {
    target: 'installed-cad-generator-gate.json',
    source: path.join(v04OutputsRoot, 'installed-cad-generator-gate.json'),
    blocker: 'v04_installed_cad_generator_evidence_missing_or_blocked',
  },
  {
    target: 'solidworks-matrix-gate.json',
    source: path.join(v04OutputsRoot, 'solidworks-matrix-gate.json'),
    blocker: 'v04_solidworks_matrix_evidence_missing_or_blocked',
  },
  {
    target: 'install-validation.json',
    sources: [
      path.join(outputsRoot, 'installer-smoke-current.json'),
      path.join(outputsRoot, 'installer-programfiles-smoke.json'),
      path.join(v04OutputsRoot, 'install-validation.json'),
    ],
    blocker: 'windows_install_validation_missing_or_blocked',
    preferPassingSource: true,
  },
];

const groupGateFiles = new Map([
  ['geo', 'geo-gate.json'],
  ['procurement', 'procurement-gate.json'],
  ['invoice-finance', 'invoice-finance-gate.json'],
  ['research', 'research-agent-gate.json'],
  ['inquiry', 'inquiry-analysis-gate.json'],
  ['drawing-quote', 'drawing-quote-gate.json'],
  ['cad-2d-3d', 'cad-2d-3d-gate.json'],
  ['dfm-cnc', 'dfm-cnc-review-gate.json'],
  ['contract-bid', 'contract-bid-gate.json'],
  ['boss-dashboard', 'boss-dashboard-gate.json'],
]);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(fileName, payload) {
  ensureDir(outputsRoot);
  fs.writeFileSync(path.join(outputsRoot, fileName), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

function statusOf(payload) {
  return payload?.status || payload?.final_status || 'missing';
}

function isPass(payload) {
  return statusOf(payload) === 'pass';
}

function blockersOf(payload) {
  if (Array.isArray(payload?.blockers)) return payload.blockers;
  if (Array.isArray(payload?.blocking_reasons)) return payload.blocking_reasons;
  return [];
}

function compactPaths(values) {
  return Array.from(
    new Set(
      values
        .flat()
        .filter((value) => typeof value === 'string' && value.trim().length > 0)
        .map((value) => value.trim())
    )
  );
}

function extractOutputPaths(payload) {
  const values = [];
  const maybePushObjectValues = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    for (const item of Object.values(value)) {
      if (typeof item === 'string') values.push(item);
    }
  };

  maybePushObjectValues(payload?.files);
  maybePushObjectValues(payload?.result?.files);
  maybePushObjectValues(payload?.result?.facts);
  maybePushObjectValues(payload?.deliverables);
  if (typeof payload?.workspace === 'string') values.push(payload.workspace);
  if (typeof payload?.workspace_dir === 'string') values.push(payload.workspace_dir);
  if (typeof payload?.installed_server_path === 'string') values.push(payload.installed_server_path);
  if (typeof payload?.installer === 'string') values.push(payload.installer);
  if (typeof payload?.target === 'string') values.push(payload.target);
  if (typeof payload?.install_path === 'string') values.push(payload.install_path);
  return compactPaths(values);
}

function envNameForAgent(agentId) {
  return `XLWZ_V05_EVIDENCE_${agentId.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
}

function evidenceCandidatesForAgent(agentId) {
  const candidates = [];
  const fromEnv = process.env[envNameForAgent(agentId)];
  if (fromEnv) candidates.push(path.resolve(fromEnv));
  if (liveEvidenceRoot) {
    candidates.push(path.join(liveEvidenceRoot, `${agentId}.json`));
    candidates.push(path.join(liveEvidenceRoot, `${agentId}-gate.json`));
  }
  return candidates;
}

function readPassingEvidence(candidates) {
  for (const candidate of candidates) {
    if (!exists(candidate)) continue;
    const payload = readJson(candidate);
    if (isPass(payload)) {
      return {
        status: 'pass',
        source: path.relative(repoRoot, candidate),
        evidence: payload,
      };
    }
    return {
      status: 'blocked',
      source: path.relative(repoRoot, candidate),
      evidence: payload,
      blockers: blockersOf(payload).length > 0 ? blockersOf(payload) : [`evidence_status_${statusOf(payload)}`],
    };
  }
  return null;
}

function carryGate(spec, checkedAt) {
  const sources = spec.sources || [spec.source];
  const existingSources = sources
    .filter((candidate) => exists(candidate))
    .map((candidate) => ({
      path: candidate,
      payload: readJson(candidate),
    }));
  const sourceEntry =
    spec.preferPassingSource && existingSources.length > 0
      ? existingSources.find((entry) => statusOf(entry.payload) === 'pass') || existingSources[0]
      : existingSources[0];
  const source = sourceEntry?.path;
  if (!source) {
    const payload = {
      status: 'blocked',
      checked_at: checkedAt,
      source_gate: sources.map((candidate) => path.relative(repoRoot, candidate)),
      carried_from_v0_4: true,
      blockers: [spec.blocker],
    };
    writeJson(spec.target, payload);
    return payload;
  }

  const sourcePayload = sourceEntry.payload;
  const sourceStatus = statusOf(sourcePayload);
  const payload = {
    status: sourceStatus === 'pass' ? 'pass' : 'blocked',
    checked_at: checkedAt,
    source_gate: path.relative(repoRoot, source),
    carried_from_v0_4: source.startsWith(v04OutputsRoot),
    source_status: sourceStatus,
    outputs: extractOutputPaths(sourcePayload),
    installed_package: sourcePayload.installer || sourcePayload.installed_package || null,
    installed_path: sourcePayload.target || sourcePayload.install_path || sourcePayload.installed_path || null,
    alternate_sources: existingSources
      .filter((entry) => entry.path !== source)
      .map((entry) => ({
        source_gate: path.relative(repoRoot, entry.path),
        source_status: statusOf(entry.payload),
        installed_path: entry.payload.target || entry.payload.install_path || entry.payload.installed_path || null,
        blockers: blockersOf(entry.payload),
      })),
    blockers: sourceStatus === 'pass' ? [] : [spec.blocker, ...blockersOf(sourcePayload)],
  };
  writeJson(spec.target, payload);
  return payload;
}

function buildAgentDialogueGate(checkedAt) {
  const perAgent = expectedAgents.map((agent) => {
    const evidence = readPassingEvidence(evidenceCandidatesForAgent(agent.id));
    if (evidence?.status === 'pass') {
      return {
        agent_id: agent.id,
        group: agent.group,
        status: 'pass',
        evidence_source: evidence.source,
        provider_present: evidence.evidence.provider_present === true,
        result_status: evidence.evidence.result_status || evidence.evidence.capability_status || 'pass',
        expected_outputs: Array.isArray(evidence.evidence.expected_outputs) ? evidence.evidence.expected_outputs : [],
        domain_blockers: Array.isArray(evidence.evidence.domain_blockers) ? evidence.evidence.domain_blockers : [],
        blockers: [],
      };
    }
    if (evidence?.status === 'blocked') {
      return {
        agent_id: agent.id,
        group: agent.group,
        status: 'blocked',
        evidence_source: evidence.source,
        provider_present: evidence.evidence?.provider_present === true,
        result_status: evidence.evidence?.result_status || evidence.evidence?.capability_status || 'blocked',
        expected_outputs: Array.isArray(evidence.evidence?.expected_outputs) ? evidence.evidence.expected_outputs : [],
        domain_blockers: Array.isArray(evidence.evidence?.domain_blockers) ? evidence.evidence.domain_blockers : [],
        blockers: evidence.blockers || [agent.blocker],
      };
    }
    return {
      agent_id: agent.id,
      group: agent.group,
      status: 'blocked',
      evidence_source: null,
      provider_present: false,
      result_status: 'blocked',
      expected_outputs: [],
      domain_blockers: [],
      blockers: [agent.blocker],
    };
  });

  const blockers = perAgent.flatMap((item) => item.blockers.map((blocker) => `${item.agent_id}:${blocker}`));
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: checkedAt,
    live_evidence_root: path.relative(repoRoot, liveEvidenceRoot),
    provider_present: perAgent.some((item) => item.provider_present === true),
    agents_checked: expectedAgents.length,
    per_agent: perAgent,
    blockers,
  };
  writeJson('agent-dialogue-gate.json', payload);
  return payload;
}

function buildGroupGates(agentDialogueGate, carriedGates, checkedAt) {
  const gates = [];
  const cadToolEvidence = {
    cad_generator: carriedGates.find((gate) => gate.target === 'cad-generator-gate.json')?.payload?.status || 'missing',
    installed_cad_generator:
      carriedGates.find((gate) => gate.target === 'installed-cad-generator-gate.json')?.payload?.status || 'missing',
    solidworks_matrix: carriedGates.find((gate) => gate.target === 'solidworks-matrix-gate.json')?.payload?.status || 'missing',
  };

  for (const [group, fileName] of groupGateFiles.entries()) {
    const agents = agentDialogueGate.per_agent.filter((item) => item.group === group);
    const blockers = agents.flatMap((item) => [
      ...item.blockers.map((blocker) => `${item.agent_id}:${blocker}`),
      ...item.domain_blockers.map((blocker) => `${item.agent_id}:${blocker}`),
    ]);
    const payload = {
      status: blockers.length === 0 ? 'pass' : 'blocked',
      checked_at: checkedAt,
      group,
      agents_checked: agents.map((item) => item.agent_id),
      tool_evidence:
        group === 'drawing-quote' || group === 'cad-2d-3d' || group === 'dfm-cnc' ? cadToolEvidence : undefined,
      blockers,
    };
    writeJson(fileName, payload);
    gates.push({ target: fileName, payload });
  }
  return gates;
}

function readOutputGate(fileName) {
  const filePath = path.join(outputsRoot, fileName);
  if (!exists(filePath)) {
    return {
      file: fileName,
      status: 'blocked',
      blockers: [`${fileName}:missing`],
    };
  }
  const payload = readJson(filePath);
  return {
    file: fileName,
    status: statusOf(payload),
    blockers: blockersOf(payload).map((blocker) => `${fileName}:${blocker}`),
  };
}

function readGatePayload(fileName) {
  const filePath = path.join(outputsRoot, fileName);
  if (!exists(filePath)) {
    return {
      status: 'blocked',
      blockers: [`${fileName}:missing`],
    };
  }
  return readJson(filePath);
}

function outputPathsForEvidence(group) {
  return compactPaths(
    agentDialogueGate.per_agent
      .filter((item) => item.group === group)
      .flatMap((item) => [item.evidence_source, item.expected_outputs])
  );
}

const checkedAt = new Date().toISOString();
const carriedGates = carriedGateSpecs.map((spec) => ({
  target: spec.target,
  payload: carryGate(spec, checkedAt),
}));
const agentDialogueGate = buildAgentDialogueGate(checkedAt);
buildGroupGates(agentDialogueGate, carriedGates, checkedAt);

const finalGateFiles = [
  ...staticGateFiles,
  'agent-dialogue-gate.json',
  ...Array.from(groupGateFiles.values()),
  ...carriedGateSpecs.map((spec) => spec.target),
];
const gateSummaries = finalGateFiles.map(readOutputGate);
const gatePayloads = Object.fromEntries(finalGateFiles.map((fileName) => [fileName, readGatePayload(fileName)]));
const blockers = gateSummaries.flatMap((gate) => (gate.status === 'pass' ? [] : gate.blockers));
const registryGate = gatePayloads['agent-registry-gate.json'] || {};
const installGate = gatePayloads['install-validation.json'] || {};
const cadGate = gatePayloads['cad-generator-gate.json'] || {};
const installedCadGate = gatePayloads['installed-cad-generator-gate.json'] || {};
const solidworksGate = gatePayloads['solidworks-matrix-gate.json'] || {};
const finalPayload = {
  status: blockers.length === 0 ? 'pass' : 'blocked',
  checked_at: checkedAt,
  blockers,
  agents_added: expectedAgents.map((agent) => agent.id),
  agents_passed: agentDialogueGate.per_agent
    .filter((agent) => agent.status === 'pass' && agent.result_status !== 'blocked')
    .map((agent) => agent.agent_id),
  agents_blocked: agentDialogueGate.per_agent
    .filter((agent) => agent.status !== 'pass' || agent.result_status === 'blocked' || agent.domain_blockers.length > 0)
    .map((agent) => agent.agent_id),
  market_research_pass: statusOf(gatePayloads['market-research-gate.json']) === 'pass',
  github_research_pass: statusOf(gatePayloads['github-research-gate.json']) === 'pass',
  provider_present: agentDialogueGate.provider_present,
  tracked_secret_scan: registryGate.tracked_secret_scan || 'unknown',
  cad_outputs: compactPaths([cadGate.outputs, installedCadGate.outputs]),
  solidworks_outputs: compactPaths([solidworksGate.outputs]),
  invoice_outputs: outputPathsForEvidence('invoice-finance'),
  procurement_outputs: outputPathsForEvidence('procurement'),
  geo_outputs: outputPathsForEvidence('geo'),
  research_outputs: outputPathsForEvidence('research'),
  installed_package: installGate.installed_package || null,
  installed_path: installGate.installed_path || null,
  gate_summaries: gateSummaries,
  gates: gatePayloads,
};

writeJson('xlwz-v0.5-validation.json', finalPayload);
console.log(`V0.5 final validation status: ${finalPayload.status}`);
if (blockers.length > 0) {
  console.log(`Blocked gates: ${gateSummaries.filter((gate) => gate.status !== 'pass').map((gate) => gate.file).join(', ')}`);
}
