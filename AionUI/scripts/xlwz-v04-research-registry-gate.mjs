import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const coreRoot = process.env.AIONCORE_ROOT
  ? path.resolve(process.env.AIONCORE_ROOT)
  : path.resolve(repoRoot, '..', 'AionCore');

const docsRoot = path.join(repoRoot, 'docs', 'xlwz-v0.4');
const researchRoot = path.join(docsRoot, 'research');
const provenanceRoot = path.join(docsRoot, 'provenance');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.4');
const assistantsRoot = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants');
const skillsRoot = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-skills');
const assistantsFile = path.join(assistantsRoot, 'assistants.json');

const businessAgentIds = [
  'inquiry-rfq-agent',
  'solution-proposal-agent',
  'quotation-agent',
  'bom-routing-agent',
  'work-order-agent',
  'production-scheduling-agent',
  'drawing-document-agent',
  'knowledge-qa-agent',
  'after-sales-service-agent',
  'management-dashboard-agent',
];

const allowedAdaptLicenses = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC']);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(fileName, data) {
  ensureDir(outputsRoot);
  fs.writeFileSync(path.join(outputsRoot, fileName), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function statusFrom(blockers) {
  return blockers.length === 0 ? 'pass' : 'blocked';
}

const checkedAt = new Date().toISOString();
const assistantsManifest = readJson(assistantsFile);
const assistants = assistantsManifest.assistants ?? [];
const assistantIds = new Set();
const duplicateAssistantIds = [];
for (const assistant of assistants) {
  if (assistantIds.has(assistant.id)) duplicateAssistantIds.push(assistant.id);
  assistantIds.add(assistant.id);
}

const skillIds = new Set(
  fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
);

const missingResearchDocs = [];
const missingProvenance = [];
const missingLicense = [];
const incompatibleLicense = [];
const missingCommit = [];
const missingSha256 = [];
const copiedWithoutAttribution = [];
const researchBlockedItems = [];
let repositoriesChecked = 0;

for (const agentId of businessAgentIds) {
  const mdPath = path.join(researchRoot, `${agentId}.github-research.md`);
  const jsonPath = path.join(researchRoot, `${agentId}.github-research.json`);
  const provenancePath = path.join(provenanceRoot, agentId, 'source.provenance.json');

  if (!exists(mdPath)) missingResearchDocs.push(path.relative(repoRoot, mdPath));
  if (!exists(jsonPath)) {
    missingResearchDocs.push(path.relative(repoRoot, jsonPath));
    continue;
  }
  const research = readJson(jsonPath);
  if (research.research_status !== 'pass') researchBlockedItems.push(agentId);
  for (const repo of research.selected_repositories ?? []) {
    repositoriesChecked += 1;
    if (!repo.license || repo.license === 'NOASSERTION') missingLicense.push(`${agentId}:${repo.repo}`);
    if (!repo.commit) missingCommit.push(`${agentId}:${repo.repo}`);
    if (repo.usage !== 'referenced_only' && repo.usage !== 'referenced_or_adaptable') {
      copiedWithoutAttribution.push(`${agentId}:${repo.repo}`);
    }
    if (repo.usage === 'referenced_or_adaptable' && !allowedAdaptLicenses.has(repo.license)) {
      incompatibleLicense.push(`${agentId}:${repo.repo}:${repo.license}`);
    }
  }

  if (!exists(provenancePath)) {
    missingProvenance.push(path.relative(repoRoot, provenancePath));
    continue;
  }
  const provenance = readJson(provenancePath);
  if (!provenance.sha256) missingSha256.push(`${agentId}:source.provenance.json`);
  if (!provenance.commit) missingCommit.push(`${agentId}:source.provenance.json`);
  if (!provenance.license) missingLicense.push(`${agentId}:source.provenance.json`);
}

const githubResearchBlockers = [
  ...missingResearchDocs,
  ...missingProvenance,
  ...missingLicense,
  ...incompatibleLicense,
  ...missingCommit,
  ...missingSha256,
  ...duplicateAssistantIds,
  ...copiedWithoutAttribution,
  ...researchBlockedItems,
];

writeJson('github-research-gate.json', {
  status: statusFrom(githubResearchBlockers),
  checked_at: checkedAt,
  agents_checked: businessAgentIds.length,
  skills_checked: skillIds.size,
  repositories_checked: repositoriesChecked,
  missing_research_docs: missingResearchDocs,
  missing_provenance: missingProvenance,
  missing_license: missingLicense,
  incompatible_license: incompatibleLicense,
  missing_commit: missingCommit,
  missing_sha256: missingSha256,
  duplicate_skills: [],
  copied_without_attribution: copiedWithoutAttribution,
  blocked_items: researchBlockedItems,
});

const missingAgents = [];
const missingRuleFiles = [];
const missingAgentResearch = [];
const missingEnabledSkills = [];
const missingOutputContract = [];
const missingRequiredMcp = [];
const unknownSkills = [];

for (const agentId of businessAgentIds) {
  const assistant = assistants.find((item) => item.id === agentId);
  if (!assistant) {
    missingAgents.push(agentId);
    continue;
  }
  if (!assistant.rule_file || !exists(path.join(assistantsRoot, assistant.rule_file))) {
    missingRuleFiles.push(agentId);
  }
  if (!exists(path.join(researchRoot, `${agentId}.github-research.json`))) {
    missingAgentResearch.push(agentId);
  }
  if (!Array.isArray(assistant.enabled_skills) || assistant.enabled_skills.length === 0) {
    missingEnabledSkills.push(agentId);
  }
  for (const skillId of assistant.enabled_skills ?? []) {
    if (!skillIds.has(skillId)) unknownSkills.push(`${agentId}:${skillId}`);
  }
  if (!assistant.output_contract || !Array.isArray(assistant.output_contract.business_objects)) {
    missingOutputContract.push(agentId);
  }
  if (
    agentId === 'drawing-document-agent' &&
    !['builtin-solidworks-cad', 'builtin-cad-generator'].every((mcpId) =>
      (assistant.default_mcp_ids ?? []).includes(mcpId)
    )
  ) {
    missingRequiredMcp.push(agentId);
  }
}

const registryBlockers = [
  ...duplicateAssistantIds,
  ...missingAgents,
  ...missingRuleFiles,
  ...missingAgentResearch,
  ...missingEnabledSkills,
  ...missingOutputContract,
  ...missingRequiredMcp,
  ...unknownSkills,
];

writeJson('manufacturing-agent-registry-gate.json', {
  status: statusFrom(registryBlockers),
  checked_at: checkedAt,
  assistant_count: assistants.length,
  manufacturing_agent_count: businessAgentIds.length,
  duplicate_agent_ids: duplicateAssistantIds,
  missing_agents: missingAgents,
  missing_rule_files: missingRuleFiles,
  missing_research: missingAgentResearch,
  missing_enabled_skills: missingEnabledSkills,
  missing_output_contract: missingOutputContract,
  missing_required_mcp: missingRequiredMcp,
  unknown_skills: unknownSkills,
  blocked_items: registryBlockers,
});

if (githubResearchBlockers.length > 0 || registryBlockers.length > 0) {
  process.exitCode = 1;
}
