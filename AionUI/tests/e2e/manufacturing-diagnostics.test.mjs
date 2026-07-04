import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputPath = path.join(repoRoot, 'outputs', 'manufacturing-diagnostics-gate.json');
const defaultBackend = path.join(os.homedir(), '.cargo', 'bin', process.platform === 'win32' ? 'aioncore.exe' : 'aioncore');
const backendBin = process.env.MANUFACTURING_DIAGNOSTICS_AIONCORE_BIN || defaultBackend;

const requiredCheckIds = [
  'platform_windows',
  'python',
  'build123d',
  'opencascade_ocp',
  'solidworks_com_registered',
  'solidworks_running',
  'solidworks_motion_typelib',
];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const writeGate = async (payload) => {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');
};

const request = async (baseUrl, method, route) => {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: { Accept: 'application/json' },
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
  if (processHandle.exitCode !== null || processHandle.signalCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    processHandle.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
};

const validateDiagnostics = (diagnostics) => {
  const failures = [];
  if (!['passed', 'blocked'].includes(diagnostics.status)) {
    failures.push(`unexpected diagnostics status: ${diagnostics.status}`);
  }
  if (!diagnostics.platform || typeof diagnostics.platform !== 'string') {
    failures.push('platform is missing');
  }
  const checksById = new Map((diagnostics.checks ?? []).map((check) => [check.id, check]));
  for (const id of requiredCheckIds) {
    if (!checksById.has(id)) {
      failures.push(`missing check: ${id}`);
    }
  }
  for (const check of diagnostics.checks ?? []) {
    if (!['passed', 'blocked'].includes(check.status)) {
      failures.push(`check ${check.id} has unexpected status ${check.status}`);
    }
    if (!check.details || typeof check.details !== 'string') {
      failures.push(`check ${check.id} is missing details`);
    }
    if (!Array.isArray(check.required_for)) {
      failures.push(`check ${check.id} is missing required_for`);
    }
  }
  const hasBlocked = (diagnostics.checks ?? []).some((check) => check.status === 'blocked');
  if (hasBlocked && diagnostics.status !== 'blocked') {
    failures.push('overall status must be blocked when any check is blocked');
  }
  if (!hasBlocked && diagnostics.status !== 'passed') {
    failures.push('overall status must be passed when all checks pass');
  }
  return failures;
};

const main = async () => {
  if (!existsSync(backendBin)) {
    throw new Error(`AionCore binary not found: ${backendBin}`);
  }

  const tmpRoot = await mkdir(path.join(os.tmpdir(), `xlwz-diagnostics-gate-${Date.now()}`), { recursive: true });
  const dataDir = path.join(tmpRoot, 'data');
  const workDir = path.join(tmpRoot, 'work');
  await mkdir(dataDir, { recursive: true });
  await mkdir(workDir, { recursive: true });

  const port = 26980 + Math.floor(Math.random() * 300);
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
    diagnostics: undefined,
  };

  try {
    await waitForBackend(baseUrl);
    const diagnostics = await request(baseUrl, 'GET', '/api/manufacturing/diagnostics');
    gate.diagnostics = {
      status: diagnostics.status,
      platform: diagnostics.platform,
      checked_at: diagnostics.checked_at,
      checks: diagnostics.checks.map((check) => ({
        id: check.id,
        status: check.status,
        required_for: check.required_for,
        details: check.details,
        command: check.command,
      })),
    };
    gate.failures = validateDiagnostics(diagnostics);
    gate.status = gate.failures.length === 0 ? 'pass' : 'fail';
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
    throw new Error(`manufacturing diagnostics gate failed: ${outputPath}`);
  }
  console.log(`manufacturing diagnostics gate passed: ${outputPath}`);
};

main().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
