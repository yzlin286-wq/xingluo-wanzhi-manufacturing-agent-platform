#!/usr/bin/env node
/**
 * Static V0.5 gate for research docs, registry, AionCore assistant assets, and
 * white-label homepage exposure.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const coreRoot = process.env.AIONCORE_ROOT
  ? path.resolve(process.env.AIONCORE_ROOT)
  : path.resolve(repoRoot, '..', 'AionCore');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.5');
const docsRoot = path.join(repoRoot, 'docs', 'xlwz-v0.5');
const researchRoot = path.join(docsRoot, 'research');
const registryPath = path.join(docsRoot, 'agent-registry.json');
const assistantsRoot = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants');
const assistantsFile = path.join(assistantsRoot, 'assistants.json');
const skillsRoot = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-skills');

const expectedAgentIds = [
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
];

const expectedHomepageOrder = [
  'word-creator',
  'ppt-creator',
  'excel-creator',
  'dashboard-creator',
  ...expectedAgentIds,
];

const allowedRuntimeExternalDependencies = new Set(['optional-llm-grounding', 'optional-llm-vision']);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function writeGate(fileName, payload) {
  ensureDir(outputsRoot);
  fs.writeFileSync(path.join(outputsRoot, fileName), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

function statusFrom(blockers) {
  return blockers.length === 0 ? 'pass' : 'blocked';
}

function findAgentResearchDir(agentId) {
  const root = researchRoot;
  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || !exists(current)) continue;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const child = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === agentId) return child;
        stack.push(child);
      }
    }
  }
  return null;
}

function extractHomepageOrder() {
  const source = fs.readFileSync(
    path.join(repoRoot, 'packages', 'desktop', 'src', 'renderer', 'pages', 'guid', 'hooks', 'useCustomAgentsLoader.ts'),
    'utf8'
  );
  const match = source.match(/XLWZ_GUID_ASSISTANT_ORDER\s*=\s*\[([\s\S]*?)\]\s+as const/);
  if (!match) return [];
  return Array.from(match[1].matchAll(/'([^']+)'/g), (item) => item[1]);
}

function trackedTextFiles() {
  const raw = execFileSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8' });
  const textExtensions = new Set([
    '.css',
    '.html',
    '.js',
    '.json',
    '.jsx',
    '.md',
    '.mjs',
    '.rs',
    '.ts',
    '.tsx',
    '.toml',
    '.yaml',
    '.yml',
  ]);
  return raw
    .split('\0')
    .filter(Boolean)
    .filter((file) => textExtensions.has(path.extname(file).toLowerCase()))
    .map((file) => path.join(repoRoot, file));
}

function isAllowedPlaceholderSecret(value) {
  const normalized = value.toLowerCase();
  return (
    /^sk-(?:proj-)?abc123/.test(normalized) ||
    /^sk-ant-api03-123456/.test(normalized) ||
    normalized.includes('shouldnotleak') ||
    normalized.includes('abcdef123456789') ||
    normalized.includes('placeholder') ||
    normalized.includes('dummy') ||
    normalized.includes('fake-secret')
  );
}

function scanTrackedSecrets() {
  const findings = [];
  const patterns = [
    { name: 'openai_key', re: /\bsk-[A-Za-z0-9_-]{24,}\b/g },
    { name: 'bearer_token_literal', re: /\bBearer\s+[A-Za-z0-9._-]{32,}\b/g },
    {
      name: 'assigned_secret_literal',
      re: /\b(?:api[_-]?key|authorization|access[_-]?token)\b\s*[:=]\s*['"][A-Za-z0-9._-]{32,}['"]/gi,
    },
  ];
  for (const filePath of trackedTextFiles()) {
    const text = fs.readFileSync(filePath, 'utf8');
    for (const pattern of patterns) {
      const matches = Array.from(text.matchAll(pattern.re), (match) => match[0]).filter(
        (value) => !isAllowedPlaceholderSecret(value)
      );
      if (matches.length > 0) {
        findings.push({
          file: path.relative(repoRoot, filePath),
          pattern: pattern.name,
          count: matches.length,
        });
      }
    }
  }
  return findings;
}

const checkedAt = new Date().toISOString();
const registry = exists(registryPath) ? readJson(registryPath) : { agents: [] };
const registryAgents = Array.isArray(registry.agents) ? registry.agents : [];
const registryIds = new Set(registryAgents.map((agent) => agent.agent_id));
const assistantsManifest = exists(assistantsFile) ? readJson(assistantsFile) : { assistants: [] };
const assistants = Array.isArray(assistantsManifest.assistants) ? assistantsManifest.assistants : [];
const assistantById = new Map(assistants.map((assistant) => [assistant.id, assistant]));
const skillIds = exists(skillsRoot)
  ? new Set(
      fs
        .readdirSync(skillsRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    )
  : new Set();

const marketBlockers = [];
const githubBlockers = [];
const registryBlockers = [];

for (const agentId of expectedAgentIds) {
  const researchDir = findAgentResearchDir(agentId);
  if (!researchDir) {
    marketBlockers.push(`${agentId}:research_dir_missing`);
    githubBlockers.push(`${agentId}:research_dir_missing`);
    continue;
  }
  for (const fileName of ['market-research.md', 'market-research.json']) {
    const filePath = path.join(researchDir, fileName);
    if (!exists(filePath)) marketBlockers.push(`${agentId}:${fileName}:missing`);
  }
  for (const fileName of [`${agentId}.market-research.md`, `${agentId}.market-research.json`]) {
    const filePath = path.join(researchRoot, fileName);
    if (!exists(filePath)) marketBlockers.push(`${agentId}:${fileName}:missing`);
  }
  for (const fileName of ['github-research.md', 'github-research.json']) {
    const filePath = path.join(researchDir, fileName);
    if (!exists(filePath)) githubBlockers.push(`${agentId}:${fileName}:missing`);
  }
  for (const fileName of [`${agentId}.github-research.md`, `${agentId}.github-research.json`]) {
    const filePath = path.join(researchRoot, fileName);
    if (!exists(filePath)) githubBlockers.push(`${agentId}:${fileName}:missing`);
  }
  if (exists(path.join(researchDir, 'market-research.json'))) {
    const market = readJson(path.join(researchDir, 'market-research.json'));
    if (market.research_status !== 'pass') marketBlockers.push(`${agentId}:market_status_${market.research_status}`);
  }
  if (exists(path.join(researchDir, 'github-research.json'))) {
    const github = readJson(path.join(researchDir, 'github-research.json'));
    if (github.research_status !== 'pass') githubBlockers.push(`${agentId}:github_status_${github.research_status}`);
    if (github.copied_code !== false) githubBlockers.push(`${agentId}:copied_code_not_false`);
  }
}

for (const agentId of expectedAgentIds) {
  if (!registryIds.has(agentId)) registryBlockers.push(`${agentId}:registry_missing`);
  const assistant = assistantById.get(agentId);
  if (!assistant) {
    registryBlockers.push(`${agentId}:assistant_missing`);
    continue;
  }
  if (!assistant.rule_file || !exists(path.join(assistantsRoot, assistant.rule_file))) {
    registryBlockers.push(`${agentId}:rule_file_missing`);
  }
  if (!Array.isArray(assistant.enabled_skills) || assistant.enabled_skills.length === 0) {
    registryBlockers.push(`${agentId}:enabled_skills_missing`);
  }
  for (const skillId of assistant.enabled_skills || []) {
    if (!skillIds.has(skillId)) registryBlockers.push(`${agentId}:unknown_skill:${skillId}`);
  }
}

for (const agent of registryAgents) {
  if (!expectedAgentIds.includes(agent.agent_id)) continue;
  const externalDeps = Array.isArray(agent.external_dependencies) ? agent.external_dependencies : [];
  for (const dependency of externalDeps) {
    if (!allowedRuntimeExternalDependencies.has(dependency)) {
      registryBlockers.push(`${agent.agent_id}:disallowed_runtime_external_dependency:${dependency}`);
    }
  }
  if (!Array.isArray(agent.blocked_conditions) || agent.blocked_conditions.length === 0) {
    registryBlockers.push(`${agent.agent_id}:blocked_conditions_missing`);
  }
}

const homepageOrder = extractHomepageOrder();
if (JSON.stringify(homepageOrder) !== JSON.stringify(expectedHomepageOrder)) {
  registryBlockers.push('homepage_order_mismatch');
}

const secretFindings = scanTrackedSecrets();
if (secretFindings.length > 0) {
  registryBlockers.push('tracked_secret_scan_failed');
}

writeGate('market-research-gate.json', {
  status: statusFrom(marketBlockers),
  checked_at: checkedAt,
  agents_checked: expectedAgentIds.length,
  blockers: marketBlockers,
});
writeGate('github-research-gate.json', {
  status: statusFrom(githubBlockers),
  checked_at: checkedAt,
  agents_checked: expectedAgentIds.length,
  copied_code_allowed: false,
  blockers: githubBlockers,
});
writeGate('agent-registry-gate.json', {
  status: statusFrom(registryBlockers),
  checked_at: checkedAt,
  agents_checked: expectedAgentIds.length,
  assistant_count: assistants.length,
  skill_count: skillIds.size,
  homepage_order: homepageOrder,
  tracked_secret_scan: secretFindings.length === 0 ? 'pass' : 'blocked',
  secret_findings: secretFindings,
  blockers: registryBlockers,
});

const blockers = [...marketBlockers, ...githubBlockers, ...registryBlockers];
if (blockers.length > 0) {
  console.error(`V0.5 static gate blocked with ${blockers.length} blocker(s).`);
  for (const blocker of blockers) console.error(`- ${blocker}`);
  process.exitCode = 1;
} else {
  console.log('V0.5 static gate passed.');
}
