#!/usr/bin/env node
/**
 * Validation gate for built-in assistant PM due-diligence dossiers.
 *
 * This gate checks structure and evidence discipline. It does not turn a
 * `partial` or `blocked` PM decision into a failure; those are valid product
 * conclusions when evidence or runtime capability is insufficient.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const coreRoot = path.resolve(repoRoot, '..', 'AionCore');
const assistantsFile = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants', 'assistants.json');
const docsRoot = path.join(repoRoot, 'docs', 'xlwz-builtins-due-diligence');
const dossiersRoot = path.join(docsRoot, 'dossiers');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-builtins-due-diligence');
const v05OutputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.5');
const skipUrlChecks = process.env.XLWZ_DD_SKIP_URL_CHECK === '1';
const urlConcurrency = Number.parseInt(process.env.XLWZ_DD_URL_CONCURRENCY || '8', 10);
const curlTimeoutSeconds = Number.parseInt(process.env.XLWZ_DD_URL_TIMEOUT_SECONDS || '20', 10);
const allowedStatuses = new Set(['pass', 'partial', 'blocked', 'kill']);
const allowedSourceTypes = new Set([
  'official_doc',
  'github_repo',
  'github_topic',
  'customer_case',
  'industry_article',
  'product_doc',
  'open_source_project',
  'implementation_guide',
  'paper',
  'dataset',
  'community_gallery',
  'code_analysis',
]);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function statusOfSourceCheck(result) {
  if (typeof result.http_status !== 'number') return 'blocked';
  if (result.http_status >= 200 && result.http_status < 400) return 'pass';
  return 'blocked';
}

function runCurl(url) {
  return new Promise((resolve) => {
    const args = [
      '--ssl-no-revoke',
      '--location',
      '--head',
      '--silent',
      '--show-error',
      '--max-time',
      String(curlTimeoutSeconds),
      '--output',
      'NUL',
      '--write-out',
      '%{http_code} %{url_effective}',
      url,
    ];
    const child = spawn('curl.exe', args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (error) => {
      resolve({ url, ok: false, http_status: null, error: error.message });
    });
    child.on('exit', (code) => {
      const match = stdout.trim().match(/^(\d{3})\s+(.+)$/s);
      const httpStatus = match ? Number.parseInt(match[1], 10) : null;
      const effectiveUrl = match ? match[2].trim() : null;
      resolve({
        url,
        ok: code === 0 && httpStatus >= 200 && httpStatus < 400,
        exit_code: code,
        http_status: httpStatus,
        effective_url: effectiveUrl,
        stderr: stderr.trim(),
      });
    });
  });
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

function validateDossier(dossier, manifestAgent, sourceIndex) {
  const blockers = [];
  if (!allowedStatuses.has(dossier.status)) blockers.push('invalid_status');
  if (typeof dossier.score !== 'number' || dossier.score < 0 || dossier.score > 100) blockers.push('invalid_score');
  if (!dossier.pm_decision || typeof dossier.pm_decision !== 'string') blockers.push('pm_decision_missing');
  if (!Array.isArray(dossier.evidence_urls) || dossier.evidence_urls.length < 8) blockers.push('evidence_url_count_below_8');
  if (new Set(dossier.evidence_urls || []).size !== (dossier.evidence_urls || []).length) blockers.push('duplicate_evidence_urls');
  if (!Array.isArray(dossier.real_cases) || dossier.real_cases.length < 2) blockers.push('real_case_count_below_2');
  if (!Array.isArray(dossier.usage_patterns) || dossier.usage_patterns.length < 1) blockers.push('usage_pattern_missing');
  if (!dossier.delivery_fit?.acceptance_task) blockers.push('acceptance_task_missing');
  if (!dossier.delivery_fit?.current_platform_path) blockers.push('current_platform_path_missing');
  if (!Array.isArray(dossier.capability_gaps) || dossier.capability_gaps.length < 1) blockers.push('capability_gaps_missing');
  if (dossier.manifest_rule_file !== (manifestAgent.rule_file || null)) blockers.push('manifest_rule_file_mismatch');

  for (const [index, item] of (dossier.real_cases || []).entries()) {
    if (!item.title || !item.organization_or_project || !item.evidence_url || !item.evidence_summary) {
      blockers.push(`real_case_${index}_missing_required_fields`);
    }
    if (!allowedSourceTypes.has(item.source_type)) blockers.push(`real_case_${index}_invalid_source_type`);
    if (!(dossier.evidence_urls || []).includes(item.evidence_url)) blockers.push(`real_case_${index}_url_not_in_evidence_urls`);
    if (/example|sample|placeholder|fictional/i.test(item.organization_or_project || '')) {
      blockers.push(`real_case_${index}_looks_synthetic`);
    }
  }

  for (const [index, item] of (dossier.usage_patterns || []).entries()) {
    if (!item.pattern || !item.required_input || !item.output || !item.evidence_url) {
      blockers.push(`usage_pattern_${index}_missing_required_fields`);
    }
    if (!(dossier.evidence_urls || []).includes(item.evidence_url)) blockers.push(`usage_pattern_${index}_url_not_in_evidence_urls`);
  }

  if (dossier.status === 'pass' && dossier.delivery_fit?.has_current_platform_path !== true) {
    blockers.push('pass_without_current_platform_path');
  }

  for (const sourceId of dossier.evidence_source_ids || []) {
    if (!sourceIndex[sourceId]) blockers.push(`missing_source_index_${sourceId}`);
  }

  return blockers;
}

async function main() {
  ensureDir(outputsRoot);
  ensureDir(v05OutputsRoot);
  const blockers = [];
  const checkedAt = new Date().toISOString();

  if (!exists(assistantsFile)) blockers.push('builtin_assistants_manifest_missing');
  if (!exists(path.join(docsRoot, 'agent-index.json'))) blockers.push('agent_index_missing');
  if (!exists(path.join(docsRoot, 'source-index.json'))) blockers.push('source_index_missing');

  const manifest = exists(assistantsFile) ? readJson(assistantsFile) : [];
  const assistants = Array.isArray(manifest) ? manifest : manifest.assistants || [];
  const manifestById = new Map(assistants.map((agent) => [agent.id, agent]));
  const agentIndex = exists(path.join(docsRoot, 'agent-index.json')) ? readJson(path.join(docsRoot, 'agent-index.json')) : { agents: [] };
  const sourceIndex = exists(path.join(docsRoot, 'source-index.json')) ? readJson(path.join(docsRoot, 'source-index.json')) : {};

  if (assistants.length !== 49) blockers.push(`manifest_agent_count_${assistants.length}_expected_49`);
  if ((agentIndex.agents || []).length !== assistants.length) blockers.push('agent_index_count_mismatch');

  const perAgent = [];
  const allUrls = new Set();
  for (const agent of assistants) {
    const dossierJson = path.join(dossiersRoot, `${agent.id}.json`);
    const dossierMd = path.join(dossiersRoot, `${agent.id}.md`);
    const agentBlockers = [];
    if (!exists(dossierJson)) agentBlockers.push('dossier_json_missing');
    if (!exists(dossierMd)) agentBlockers.push('dossier_md_missing');
    let dossier = null;
    if (exists(dossierJson)) {
      dossier = readJson(dossierJson);
      if (dossier.agent_id !== agent.id) agentBlockers.push('agent_id_mismatch');
      agentBlockers.push(...validateDossier(dossier, manifestById.get(agent.id), sourceIndex));
      for (const url of dossier.evidence_urls || []) allUrls.add(url);
    }
    if (agentBlockers.length > 0) blockers.push(`${agent.id}:${agentBlockers.join(',')}`);
    perAgent.push({
      agent_id: agent.id,
      status: dossier?.status || 'blocked',
      score: dossier?.score ?? null,
      evidence_url_count: dossier?.evidence_urls?.length || 0,
      real_case_count: dossier?.real_cases?.length || 0,
      usage_pattern_count: dossier?.usage_patterns?.length || 0,
      blockers: agentBlockers,
    });
  }

  const sourceUrls = Object.values(sourceIndex).map((source) => source.url);
  for (const [id, source] of Object.entries(sourceIndex)) {
    if (!source.title || !source.url || !source.type || !source.supports) blockers.push(`source_${id}_missing_required_fields`);
    if (!allowedSourceTypes.has(source.type)) blockers.push(`source_${id}_invalid_type`);
    if (!/^https:\/\//.test(source.url)) blockers.push(`source_${id}_not_https`);
  }

  const duplicateSourceUrls = sourceUrls.filter((url, index) => sourceUrls.indexOf(url) !== index);
  if (duplicateSourceUrls.length > 0) blockers.push(`duplicate_source_index_urls:${duplicateSourceUrls.join(',')}`);

  let urlChecks = [];
  if (skipUrlChecks) {
    urlChecks = Array.from(allUrls).map((url) => ({
      url,
      ok: null,
      status: 'skipped',
      reason: 'XLWZ_DD_SKIP_URL_CHECK=1',
    }));
    blockers.push('url_checks_skipped');
  } else {
    urlChecks = await mapLimit(Array.from(allUrls).toSorted(), urlConcurrency, runCurl);
    const failed = urlChecks.filter((item) => statusOfSourceCheck(item) !== 'pass');
    for (const item of failed) {
      blockers.push(`url_unreachable:${item.url}:${item.http_status ?? item.error ?? item.stderr ?? 'unknown'}`);
    }
  }

  const statusCounts = perAgent.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: checkedAt,
    blockers,
    manifest_agent_count: assistants.length,
    dossier_count: perAgent.length,
    source_count: Object.keys(sourceIndex).length,
    unique_evidence_url_count: allUrls.size,
    agent_status_counts: statusCounts,
    per_agent: perAgent,
    url_checks: {
      skipped: skipUrlChecks,
      concurrency: urlConcurrency,
      timeout_seconds: curlTimeoutSeconds,
      checked_count: urlChecks.length,
      passed_count: urlChecks.filter((item) => item.ok === true || statusOfSourceCheck(item) === 'pass').length,
      failed_count: urlChecks.filter((item) => item.ok === false || statusOfSourceCheck(item) === 'blocked').length,
      results: urlChecks,
    },
  };

  writeJson(path.join(outputsRoot, 'validation.json'), payload);
  writeJson(path.join(v05OutputsRoot, 'builtins-due-diligence-gate.json'), {
    status: payload.status,
    checked_at: checkedAt,
    source_gate: path.relative(repoRoot, path.join(outputsRoot, 'validation.json')),
    agent_status_counts: statusCounts,
    manifest_agent_count: assistants.length,
    dossier_count: perAgent.length,
    source_count: Object.keys(sourceIndex).length,
    unique_evidence_url_count: allUrls.size,
    blockers,
  });

  console.log(`Built-in due-diligence validation status: ${payload.status}`);
  console.log(`Agents: ${perAgent.length}; sources: ${Object.keys(sourceIndex).length}; unique URLs: ${allUrls.size}`);
  if (blockers.length > 0) {
    for (const blocker of blockers.slice(0, 30)) console.log(`- ${blocker}`);
    if (blockers.length > 30) console.log(`... ${blockers.length - 30} more blockers`);
  }
  process.exitCode = payload.status === 'pass' ? 0 : 1;
}

main().catch((error) => {
  ensureDir(outputsRoot);
  const payload = {
    status: 'blocked',
    checked_at: new Date().toISOString(),
    blockers: ['due_diligence_gate_crashed'],
    error: error.stack || error.message,
  };
  writeJson(path.join(outputsRoot, 'validation.json'), payload);
  console.error(error);
  process.exitCode = 1;
});
