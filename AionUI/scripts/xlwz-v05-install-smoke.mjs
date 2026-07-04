#!/usr/bin/env node
/**
 * Windows installer smoke for Xingluo Wanzhi V0.5.
 *
 * The script runs the built NSIS installer silently, verifies required packaged
 * resources, and writes an auditable JSON result. It never treats a partial
 * install as success.
 */

import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.5');
const defaultInstaller = path.join(repoRoot, 'out', 'XingluoWanzhi-2.1.27-windows-x64.exe');
const defaultRunId = (process.env.XLWZ_V05_INSTALL_RUN_ID || Date.now().toString(36)).replace(/[^0-9A-Za-z_-]/g, '-');
const defaultInstallDir = path.join(os.tmpdir(), 'xlwz-v05-smoke', defaultRunId, 'XingluoWanzhi');

const installer = path.resolve(process.env.XLWZ_V05_INSTALLER || defaultInstaller);
const installDir = path.resolve(process.env.XLWZ_V05_INSTALL_DIR || defaultInstallDir);
const timeoutMs = Number.parseInt(process.env.XLWZ_V05_INSTALL_TIMEOUT_MS || '900000', 10);
const outFile = path.resolve(process.env.XLWZ_V05_INSTALL_GATE || path.join(outputsRoot, 'installer-smoke-current.json'));
const logDir = path.resolve(
  process.env.XLWZ_V05_INSTALL_LOG_DIR || path.join(outputsRoot, `installer-smoke-${path.basename(outFile, '.json')}`)
);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').toUpperCase();
}

function fileInfo(filePath) {
  if (!fs.existsSync(filePath)) return { exists: false, size: 0, sha256: null };
  const stat = fs.statSync(filePath);
  return { exists: true, size: stat.size, sha256: sha256(filePath) };
}

function cleanupPreviousSmokeRegistry() {
  if (process.platform !== 'win32') {
    return { status: 'skipped', reason: 'not_windows', removed: [] };
  }

  const outputsLiteral = outputsRoot.replace(/'/g, "''");
  const script = `
$ErrorActionPreference = 'Stop'
$outputsRoot = [System.IO.Path]::GetFullPath('${outputsLiteral}')
$registryRoot = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
$removed = @()
if (Test-Path -LiteralPath $registryRoot) {
  Get-ChildItem -LiteralPath $registryRoot | ForEach-Object {
    $item = Get-ItemProperty -LiteralPath $_.PSPath
    $uninstall = [string]$item.UninstallString
    $isRepoSmokeInstall =
      $uninstall -and
      $uninstall.IndexOf($outputsRoot, [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -and
      $uninstall.IndexOf('installer-smoke', [System.StringComparison]::OrdinalIgnoreCase) -ge 0
    $isShortSmokeInstall =
      $uninstall -and
      $uninstall.IndexOf('xlwz-v05-smoke', [System.StringComparison]::OrdinalIgnoreCase) -ge 0
    $isSmokeInstall =
      ($isRepoSmokeInstall -or $isShortSmokeInstall) -and
      $uninstall.IndexOf('Uninstall XingluoWanzhi.exe', [System.StringComparison]::OrdinalIgnoreCase) -ge 0
    if ($isSmokeInstall) {
      $removed += [pscustomobject]@{
        key = $_.PSChildName
        uninstall_string = $uninstall
      }
      Remove-Item -LiteralPath $_.PSPath -Recurse -Force
    }
  }
}
[pscustomobject]@{
  status = 'pass'
  root = $registryRoot
  removed = $removed
} | ConvertTo-Json -Depth 8
`;

  const result = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script], {
    encoding: 'utf8',
    windowsHide: true,
  });
  if (result.status !== 0) {
    return {
      status: 'blocked',
      exitCode: result.status,
      stderr: result.stderr.trim(),
      stdout: result.stdout.trim(),
      removed: [],
    };
  }

  try {
    return JSON.parse(result.stdout);
  } catch {
    return {
      status: 'blocked',
      reason: 'registry_cleanup_output_not_json',
      stdout: result.stdout.trim(),
      stderr: result.stderr.trim(),
      removed: [],
    };
  }
}

function runInstaller() {
  ensureDir(logDir);
  const stdoutPath = path.join(logDir, 'installer.stdout.log');
  const stderrPath = path.join(logDir, 'installer.stderr.log');
  const stdout = fs.createWriteStream(stdoutPath);
  const stderr = fs.createWriteStream(stderrPath);
  const child = spawn(installer, ['/S', `/D=${installDir}`], {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.pipe(stdout);
  child.stderr.pipe(stderr);

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({
        status: 'timeout',
        exitCode: null,
        timedOut: true,
        stdoutPath,
        stderrPath,
      });
    }, timeoutMs);

    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({
        status: 'error',
        exitCode: null,
        timedOut: false,
        error: error.message,
        stdoutPath,
        stderrPath,
      });
    });

    child.on('exit', (code, signal) => {
      clearTimeout(timer);
      resolve({
        status: code === 0 ? 'exit' : 'error',
        exitCode: code,
        signal,
        timedOut: false,
        stdoutPath,
        stderrPath,
      });
    });
  });
}

function buildResult(runResult, registryCleanup) {
  const exePath = path.join(installDir, 'XingluoWanzhi.exe');
  const providerPath = path.join(installDir, 'resources', 'xlwz-provider.local.json');
  const aioncorePath = path.join(installDir, 'resources', 'bundled-aioncore', 'win32-x64', 'aioncore.exe');
  const appAsarPath = path.join(installDir, 'resources', 'app.asar');
  const installedChecks = {
    app_exe: fileInfo(exePath),
    provider_resource: fileInfo(providerPath),
    bundled_aioncore: fileInfo(aioncorePath),
    app_asar: fileInfo(appAsarPath),
  };
  const blockers = [];
  if (!fs.existsSync(installer)) blockers.push('installer_missing');
  if (registryCleanup.status === 'blocked') blockers.push('smoke_registry_cleanup_blocked');
  if (runResult.timedOut) blockers.push('installer_silent_install_timed_out');
  if (runResult.exitCode !== 0) blockers.push(`installer_exit_code_${runResult.exitCode ?? 'missing'}`);
  for (const [name, info] of Object.entries(installedChecks)) {
    if (!info.exists || info.size <= 0) blockers.push(`${name}_missing_or_empty`);
  }

  return {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    installer,
    installer_size: fs.existsSync(installer) ? fs.statSync(installer).size : 0,
    installer_sha256: fs.existsSync(installer) ? sha256(installer) : null,
    install_path: installDir,
    registry_cleanup: registryCleanup,
    run: runResult,
    installed_checks: installedChecks,
    blockers,
  };
}

ensureDir(outputsRoot);
const registryCleanup = cleanupPreviousSmokeRegistry();
const runResult = await runInstaller();
const result = buildResult(runResult, registryCleanup);
fs.writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(`V0.5 installer smoke status: ${result.status}`);
if (result.blockers.length > 0) {
  for (const blocker of result.blockers) console.log(`- ${blocker}`);
}
process.exitCode = result.status === 'pass' ? 0 : 1;
