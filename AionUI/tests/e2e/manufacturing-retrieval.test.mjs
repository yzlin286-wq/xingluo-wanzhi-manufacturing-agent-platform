import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputPath = path.join(repoRoot, 'outputs', 'manufacturing-retrieval-gate.json');
const defaultBackend = path.join(os.homedir(), '.cargo', 'bin', process.platform === 'win32' ? 'aioncore.exe' : 'aioncore');
const backendBin = process.env.MANUFACTURING_RETRIEVAL_AIONCORE_BIN || defaultBackend;

const sha256 = (content) => createHash('sha256').update(content).digest('hex');
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const writeGate = async (payload) => {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');
};

const request = async (baseUrl, method, route, body) => {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : undefined;
  if (!response.ok || payload?.success === false) {
    throw new Error(`${method} ${route} failed ${response.status}: ${text}`);
  }
  return payload?.data ?? payload;
};

const waitForBackend = async (baseUrl) => {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    try {
      await request(baseUrl, 'GET', '/api/auth/status');
      return;
    } catch {
      await delay(500);
    }
  }
  throw new Error(`Backend did not become ready at ${baseUrl}`);
};

const waitForProcessExit = async (processHandle, timeoutMs = 5000) => {
  if (processHandle.exitCode !== null || processHandle.signalCode !== null) {
    return;
  }
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    processHandle.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
};

const createFixtureFile = async (dir, name, content) => {
  const filePath = path.join(dir, name);
  await writeFile(filePath, content, 'utf8');
  return { filePath, sha256: sha256(content), size: Buffer.byteLength(content) };
};

const assertSearch = async (baseUrl, projectId, name, search, predicate) => {
  const result = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(projectId)}/search`, search);
  const pass = predicate(result);
  return {
    name,
    status: pass ? 'pass' : 'fail',
    query: search.query,
    result_count: result.results.length,
    blocker_codes: result.blockers.map((item) => item.code),
    sample_sources: result.results.slice(0, 5).map((item) => ({
      source_type: item.source_type,
      title: item.title,
      sha256: item.sha256,
    })),
  };
};

const main = async () => {
  if (!existsSync(backendBin)) {
    throw new Error(`AionCore binary not found: ${backendBin}`);
  }

  const tmpRoot = await mkdir(path.join(os.tmpdir(), `xlwz-retrieval-gate-${Date.now()}`), { recursive: true });
  const dataDir = path.join(tmpRoot, 'data');
  const workDir = path.join(tmpRoot, 'work');
  const fileDir = path.join(tmpRoot, 'files');
  await mkdir(dataDir, { recursive: true });
  await mkdir(workDir, { recursive: true });
  await mkdir(fileDir, { recursive: true });

  const port = 26320 + Math.floor(Math.random() * 300);
  const baseUrl = `http://127.0.0.1:${port}`;
  const backend = spawn(backendBin, [
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--data-dir',
    dataDir,
    '--work-dir',
    workDir,
    '--local',
    '--log-level',
    'info',
  ], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  const stdout = [];
  const stderr = [];
  backend.stdout.on('data', (chunk) => stdout.push(chunk.toString()));
  backend.stderr.on('data', (chunk) => stderr.push(chunk.toString()));

  const gate = {
    status: 'running',
    created_at: new Date().toISOString(),
    backend_bin: backendBin,
    base_url: baseUrl,
    output_path: outputPath,
    cases: [],
    fixtures: [],
    failures: [],
  };

  try {
    await waitForBackend(baseUrl);

    const project = await request(baseUrl, 'POST', '/api/manufacturing/projects', {
      project_name: 'XLWZ retrieval gate project',
      customer: 'ACME manufacturing',
      part_number: 'XLWZ-RET-001',
      material: '6061 aluminum',
      process_type: 'CNC',
      active_agent_group: 'manufacturing-cad-router',
    });

    const fixtures = [
      await createFixtureFile(fileDir, 'cad-review-facts.json', '{"bbox_mm":[120,80,35],"volume_mm3":336000,"step_part":"pump bracket","risk":"thin wall near datum A"}'),
      await createFixtureFile(fileDir, 'dfm-report.md', '# DFM report\nThin wall risk near datum A. Add radius before CNC machining.'),
      await createFixtureFile(fileDir, 'pfmea.md', '# PFMEA\nSeverity 8 clamp slip risk for datum A during milling.'),
      await createFixtureFile(fileDir, 'control-plan.csv', 'process,characteristic,method\nmilling,diameter 12mm,caliper inspection'),
      await createFixtureFile(fileDir, 'cnc-recommendations.md', '# CNC\nUse 6mm end mill at 12000 rpm and verify burr removal.'),
      await createFixtureFile(fileDir, 'maintenance-plan.md', '# Maintenance\nDaily lubrication check and spindle warmup are required.'),
      await createFixtureFile(fileDir, 'quality-evidence.json', '{"status":"passed","source_skill":"pfmea","finding":"control plan requires caliper inspection"}'),
      await createFixtureFile(fileDir, 'drawing-review.pdf', '%PDF-1.4\nreal pdf fixture for blocked text extraction\n%%EOF'),
    ];

    const registered = [];
    for (const fixture of fixtures) {
      const file = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/files`, {
        file_path: fixture.filePath,
        source: 'manufacturing-retrieval-gate',
      });
      registered.push(file);
      gate.fixtures.push({
        file_name: file.file_name,
        file_ext: file.file_ext,
        sha256: file.sha256,
        expected_sha256: fixture.sha256,
        size_bytes: file.size_bytes,
        expected_size_bytes: fixture.size,
      });
    }

    const qualityTask = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/tasks`, {
      task_type: 'QUALITY_PLAN',
      input: { focus: 'PFMEA Severity 8 clamp slip and Control Plan caliper inspection' },
    });
    const maintenanceTask = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/tasks`, {
      task_type: 'MAINTENANCE_PLAN',
      input: { focus: 'Daily lubrication check for CNC spindle reliability' },
    });
    const qualityEvidence = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/evidence`, {
      type: 'quality-evidence',
      task_id: qualityTask.id,
      source_tool: 'manufacturing-retrieval-gate',
      source_skill: 'pfmea',
      file_path: fixtures[6].filePath,
      validation_status: 'passed',
      validation_errors: [],
    });
    await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/evidence`, {
      type: 'maintenance-evidence',
      task_id: maintenanceTask.id,
      source_tool: 'manufacturing-retrieval-gate',
      source_skill: 'maintenance-engineer',
      file_path: fixtures[5].filePath,
      validation_status: 'passed',
      validation_errors: [],
    });

    gate.cases.push(await assertSearch(baseUrl, project.id, 'CAD facts bbox query', { query: 'bbox_mm', source_types: ['file'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'cad-review-facts.json' && item.sha256 === registered[0].sha256)
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'STEP volume facts query', { query: 'volume_mm3', source_types: ['file'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'cad-review-facts.json')
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'DFM report query', { query: 'Thin wall risk', source_types: ['file'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'dfm-report.md')
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'PFMEA risk query', { query: 'Severity 8 clamp', source_types: ['file', 'task'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'pfmea.md') && result.results.some((item) => item.source_type === 'task')
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'Control Plan query', { query: 'caliper inspection', source_types: ['file', 'task', 'evidence'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'control-plan.csv') && result.results.some((item) => item.title === 'quality-evidence.json')
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'CNC recommendation query', { query: '12000 rpm', source_types: ['file'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'cnc-recommendations.md')
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'Maintenance plan query', { query: 'Daily lubrication', source_types: ['file', 'task'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'maintenance-plan.md') && result.results.some((item) => item.source_id === maintenanceTask.id)
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'Project file location query', { query: 'control-plan.csv', source_types: ['file'], limit: 10 }, (result) =>
      result.results.some((item) => item.title === 'control-plan.csv')
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'Evidence file location query', { query: 'quality-evidence', source_types: ['evidence'], limit: 10 }, (result) =>
      result.results.some((item) => item.source_id === qualityEvidence.id)
    ));
    gate.cases.push(await assertSearch(baseUrl, project.id, 'Unsupported PDF extraction blocker', { query: 'drawing-review', source_types: ['file'], limit: 10 }, (result) =>
      result.blockers.some((item) => item.code === 'FILE_TEXT_EXTRACTION_UNSUPPORTED')
    ));

    gate.status = gate.cases.every((item) => item.status === 'pass') ? 'pass' : 'fail';
    if (gate.status !== 'pass') {
      gate.failures.push('one or more retrieval cases failed');
    }
  } catch (error) {
    gate.status = 'fail';
    gate.failures.push(error && error.stack ? error.stack : String(error));
  } finally {
    backend.kill();
    await waitForProcessExit(backend);
    gate.backend_stdout_tail = stdout.join('').slice(-4000);
    gate.backend_stderr_tail = stderr.join('').slice(-4000);
    await writeGate(gate);
    try {
      await rm(tmpRoot, { recursive: true, force: true });
    } catch (error) {
      await delay(1000);
      try {
        await rm(tmpRoot, { recursive: true, force: true });
      } catch (retryError) {
        gate.cleanup_warning = retryError && retryError.message ? retryError.message : String(retryError);
        await writeGate(gate);
      }
    }
  }

  if (gate.status !== 'pass') {
    throw new Error(`manufacturing retrieval gate failed: ${outputPath}`);
  }
  console.log(`manufacturing retrieval gate passed: ${outputPath}`);
};

main().catch(async (error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
