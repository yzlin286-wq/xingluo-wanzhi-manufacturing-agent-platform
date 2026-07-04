import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputPath = path.join(repoRoot, 'outputs', 'manufacturing-delivery-package-gate.json');
const defaultBackend = path.join(os.homedir(), '.cargo', 'bin', process.platform === 'win32' ? 'aioncore.exe' : 'aioncore');
const backendBin = process.env.MANUFACTURING_DELIVERY_AIONCORE_BIN || defaultBackend;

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
    const error = new Error(`${method} ${route} failed ${response.status}: ${text}`);
    error.payload = payload;
    error.status = response.status;
    throw error;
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
  if (processHandle.exitCode !== null || processHandle.signalCode !== null) return;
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

const main = async () => {
  if (!existsSync(backendBin)) {
    throw new Error(`AionCore binary not found: ${backendBin}`);
  }

  const tmpRoot = await mkdir(path.join(os.tmpdir(), `xlwz-delivery-gate-${Date.now()}`), { recursive: true });
  const dataDir = path.join(tmpRoot, 'data');
  const workDir = path.join(tmpRoot, 'work');
  const fileDir = path.join(tmpRoot, 'files');
  const deliveryDir = path.join(tmpRoot, 'delivery-output');
  await mkdir(dataDir, { recursive: true });
  await mkdir(workDir, { recursive: true });
  await mkdir(fileDir, { recursive: true });
  await mkdir(deliveryDir, { recursive: true });

  const port = 26680 + Math.floor(Math.random() * 300);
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
    failures: [],
    checks: {},
  };

  try {
    await waitForBackend(baseUrl);
    const project = await request(baseUrl, 'POST', '/api/manufacturing/projects', {
      project_name: 'XLWZ delivery gate project',
      customer: 'ACME manufacturing',
      part_number: 'XLWZ-DEL-001',
      material: '6061 aluminum',
      process_type: 'CNC',
      active_agent_group: 'manufacturing-cad-router',
    });
    const facts = await createFixtureFile(fileDir, 'cad-review-facts.json', '{"volume_mm3":1200,"bbox_mm":[60,40,20]}');
    const evidenceFile = await createFixtureFile(fileDir, 'quality-evidence.json', '{"status":"passed","source_skill":"pfmea"}');
    const registeredFile = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/files`, {
      file_path: facts.filePath,
      source: 'manufacturing-delivery-gate',
    });
    const task = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/tasks`, {
      task_type: 'QUALITY_PLAN',
      input: { source_file_id: registeredFile.id, focus: 'PFMEA from CAD facts' },
    });
    const evidence = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/evidence`, {
      type: 'quality-evidence',
      task_id: task.id,
      source_tool: 'manufacturing-delivery-gate',
      source_skill: 'pfmea',
      file_path: evidenceFile.filePath,
      validation_status: 'passed',
      validation_errors: [],
    });
    const delivery = await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(project.id)}/delivery-package`, {
      output_dir: deliveryDir,
      include_project_files: true,
      include_evidence_files: true,
    });
    const manifestText = await readFile(delivery.manifest_path, 'utf8');
    const reportText = await readFile(delivery.report_path, 'utf8');
    const updatedProject = await request(baseUrl, 'GET', `/api/manufacturing/projects/${encodeURIComponent(project.id)}`);
    gate.checks.delivery_created = delivery.copied_files.length === 2;
    gate.checks.manifest_exists = existsSync(delivery.manifest_path) && manifestText.includes('no_fake_outputs');
    gate.checks.report_exists = existsSync(delivery.report_path) && reportText.includes('Manufacturing Delivery Package');
    gate.checks.project_file_sha_verified = delivery.copied_files.some((item) =>
      item.source_id === registeredFile.id && item.sha256 === facts.sha256 && existsSync(item.packaged_path)
    );
    gate.checks.evidence_file_sha_verified = delivery.copied_files.some((item) =>
      item.source_id === evidence.id && item.sha256 === evidenceFile.sha256 && existsSync(item.packaged_path)
    );
    gate.checks.linked_reports_updated = updatedProject.linked_reports.includes(delivery.report_path)
      && updatedProject.linked_reports.includes(delivery.manifest_path);

    const missingFile = await createFixtureFile(fileDir, 'will-be-missing.json', '{"status":"registered then deleted"}');
    const projectWithMissing = await request(baseUrl, 'POST', '/api/manufacturing/projects', {
      project_name: 'XLWZ delivery missing-file gate',
    });
    await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(projectWithMissing.id)}/files`, {
      file_path: missingFile.filePath,
      source: 'manufacturing-delivery-gate',
    });
    await unlink(missingFile.filePath);
    try {
      await request(baseUrl, 'POST', `/api/manufacturing/projects/${encodeURIComponent(projectWithMissing.id)}/delivery-package`, {
        output_dir: deliveryDir,
        include_project_files: true,
        include_evidence_files: true,
      });
      gate.checks.missing_source_file_hard_fails = false;
    } catch (error) {
      gate.checks.missing_source_file_hard_fails = error.status >= 400;
    }

    gate.delivery = {
      package_dir: delivery.package_dir,
      manifest_path: delivery.manifest_path,
      report_path: delivery.report_path,
      copied_files: delivery.copied_files.map((item) => ({
        source_type: item.source_type,
        source_id: item.source_id,
        sha256: item.sha256,
        size_bytes: item.size_bytes,
      })),
    };
    gate.status = Object.values(gate.checks).every(Boolean) ? 'pass' : 'fail';
    if (gate.status !== 'pass') {
      gate.failures.push('one or more delivery package checks failed');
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
    throw new Error(`manufacturing delivery package gate failed: ${outputPath}`);
  }
  console.log(`manufacturing delivery package gate passed: ${outputPath}`);
};

main().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
