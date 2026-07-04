/**
 * @license
 * Copyright 2026 Xingluo Wanzhi Team
 * SPDX-License-Identifier: Apache-2.0
 */

import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export type SolidWorksRunResult =
  | {
      ok: true;
      stdout: string;
      stderr: string;
      savedFiles?: string[];
    }
  | {
      ok: false;
      code: SolidWorksErrorCode;
      message: string;
      stdout?: string;
      stderr?: string;
    };

export type SolidWorksErrorCode =
  | 'unsupported_platform'
  | 'solidworks_not_running'
  | 'solidworks_com_unavailable'
  | 'no_active_document'
  | 'not_a_drawing'
  | 'compile_or_runtime_error'
  | 'timeout'
  | 'file_not_created';

export type SolidWorksExportFormat = 'pdf' | 'dxf' | 'png';

export interface SolidWorksExecuteOptions {
  code: string;
  timeoutMs?: number;
  platform?: NodeJS.Platform;
}

export interface SolidWorksScreenshotOptions {
  workspaceDir?: string;
  outputPath?: string;
  width?: number;
  height?: number;
  timeoutMs?: number;
  platform?: NodeJS.Platform;
}

export interface SolidWorksExportDrawingOptions {
  workspaceDir?: string;
  outputPath?: string;
  outputFormat: SolidWorksExportFormat;
  timeoutMs?: number;
  platform?: NodeJS.Platform;
}

interface ProcessResult {
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_SCREENSHOT_WIDTH = 1600;
const DEFAULT_SCREENSHOT_HEIGHT = 1000;

export function isSupportedSolidWorksPlatform(platform: NodeJS.Platform = process.platform): boolean {
  return platform === 'win32';
}

export function csharpStringLiteral(value: string): string {
  return `@"${value.replace(/"/g, '""')}"`;
}

export function buildSolidWorksCSharpSource(userCode: string): string {
  return `using System;
using System.Dynamic;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;

public static class AionUiSolidWorksSnippet
{
    private sealed class ComDispatch : DynamicObject
    {
        public ComDispatch(object target)
        {
            Target = target;
        }

        public object Target { get; private set; }

        public override bool TryGetMember(GetMemberBinder binder, out object result)
        {
            result = Wrap(Invoke(Target, binder.Name, BindingFlags.GetProperty, new object[] {}));
            return true;
        }

        public override bool TrySetMember(SetMemberBinder binder, object value)
        {
            Invoke(Target, binder.Name, BindingFlags.SetProperty, new object[] { Unwrap(value) });
            return true;
        }

        public override bool TryInvokeMember(InvokeMemberBinder binder, object[] args, out object result)
        {
            result = Wrap(Invoke(Target, binder.Name, BindingFlags.InvokeMethod, args));
            return true;
        }
    }

    private static object Unwrap(object value)
    {
        ComDispatch dispatch = value as ComDispatch;
        return dispatch != null ? dispatch.Target : value;
    }

    private static object Wrap(object value)
    {
        if (value == null) return null;
        return Marshal.IsComObject(value) ? new ComDispatch(value) : value;
    }

    public static object ComGet(object target, string name)
    {
        return Wrap(Invoke(target, name, BindingFlags.GetProperty, new object[] {}));
    }

    public static object ComInvoke(object target, string name, params object[] args)
    {
        return Wrap(Invoke(target, name, BindingFlags.InvokeMethod, args));
    }

    private static object Invoke(object target, string name, BindingFlags flags, object[] args)
    {
        object rawTarget = Unwrap(target);
        if (rawTarget == null)
        {
            throw new InvalidOperationException("SOLIDWORKS_COM_NULL: Cannot access SolidWorks member '" + name + "' on null.");
        }

        object[] invokeArgs = args ?? new object[] {};
        for (int i = 0; i < invokeArgs.Length; i++)
        {
            invokeArgs[i] = Unwrap(invokeArgs[i]);
        }

        object result = rawTarget.GetType().InvokeMember(name, flags, null, rawTarget, invokeArgs);

        if (args != null)
        {
            for (int i = 0; i < args.Length && i < invokeArgs.Length; i++)
            {
                args[i] = Wrap(invokeArgs[i]);
            }
        }

        return result;
    }

    public static void Run()
    {
        object rawSwApp = null;
        try
        {
            rawSwApp = Marshal.GetActiveObject("SldWorks.Application");
        }
        catch (COMException ex)
        {
            throw new InvalidOperationException("SOLIDWORKS_NOT_RUNNING: SolidWorks is not running or is not registered in the COM Running Object Table.", ex);
        }

        if (rawSwApp == null)
        {
            throw new InvalidOperationException("SOLIDWORKS_NOT_RUNNING: SolidWorks COM application is unavailable.");
        }

        dynamic swApp = Wrap(rawSwApp);
        dynamic swModel = swApp.ActiveDoc;
#line 1 "aionui-solidworks-snippet.cs"
${userCode}
    }
}
`;
}

export function buildPowerShellRunnerScript(): string {
  return `param(
  [Parameter(Mandatory=$true)][string]$SourcePath
)

$ErrorActionPreference = 'Stop'
$source = [System.IO.File]::ReadAllText($SourcePath)
Add-Type -TypeDefinition $source -Language CSharp -ReferencedAssemblies @('System.dll', 'System.Core.dll', 'Microsoft.CSharp.dll')
[AionUiSolidWorksSnippet]::Run()
`;
}

export function classifySolidWorksFailure(stderr: string, stdout = ''): SolidWorksErrorCode {
  const combined = `${stdout}\n${stderr}`;
  if (combined.includes('SOLIDWORKS_NOT_RUNNING')) return 'solidworks_not_running';
  if (combined.includes('TYPE_E_ELEMENTNOTFOUND') || combined.includes('0x8002802B')) {
    return 'solidworks_com_unavailable';
  }
  if (combined.includes('NO_ACTIVE_DOCUMENT')) return 'no_active_document';
  if (combined.includes('NOT_A_DRAWING')) return 'not_a_drawing';
  if (combined.includes('FILE_NOT_CREATED')) return 'file_not_created';
  return 'compile_or_runtime_error';
}

export function resolveSolidWorksOutputPath(
  workspaceDir: string | undefined,
  outputPath: string | undefined,
  extension: string
): string {
  if (outputPath && path.isAbsolute(outputPath)) {
    return outputPath;
  }

  const baseDir = workspaceDir || process.cwd();
  const outDir = path.join(baseDir, 'connectors', 'solidworks');
  const filename = outputPath || `solidworks-${new Date().toISOString().replace(/[:.]/g, '-')}.${extension}`;
  return path.resolve(outDir, filename);
}

export async function executeSolidWorksCSharp(options: SolidWorksExecuteOptions): Promise<SolidWorksRunResult> {
  const platform = options.platform || process.platform;
  if (!isSupportedSolidWorksPlatform(platform)) {
    return {
      ok: false,
      code: 'unsupported_platform',
      message: 'SolidWorks automation is Windows-only and requires a running local SolidWorks COM session.',
    };
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aionui-solidworks-'));
  const sourcePath = path.join(tempDir, `${randomUUID()}.cs`);
  const runnerPath = path.join(tempDir, 'run.ps1');

  try {
    await fs.writeFile(sourcePath, buildSolidWorksCSharpSource(options.code), 'utf8');
    await fs.writeFile(runnerPath, buildPowerShellRunnerScript(), 'utf8');
    const result = await runPowerShell(runnerPath, [sourcePath], options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    if (result.timedOut) {
      return {
        ok: false,
        code: 'timeout',
        message: `SolidWorks automation exceeded ${options.timeoutMs ?? DEFAULT_TIMEOUT_MS}ms.`,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    }

    if (result.exitCode !== 0) {
      return {
        ok: false,
        code: classifySolidWorksFailure(result.stderr, result.stdout),
        message: result.stderr.trim() || result.stdout.trim() || `PowerShell exited with code ${result.exitCode}.`,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    }

    return {
      ok: true,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

export async function captureSolidWorksScreenshot(
  options: SolidWorksScreenshotOptions = {}
): Promise<SolidWorksRunResult> {
  const width = options.width ?? DEFAULT_SCREENSHOT_WIDTH;
  const height = options.height ?? DEFAULT_SCREENSHOT_HEIGHT;
  const outputPath = resolveSolidWorksOutputPath(options.workspaceDir, options.outputPath, 'bmp');
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const code = `
if (swModel == null)
{
    throw new InvalidOperationException("NO_ACTIVE_DOCUMENT: Open a SolidWorks part, assembly, or drawing before capturing a screenshot.");
}
swModel.ViewZoomtofit2();
bool ok = swModel.SaveBMP(${csharpStringLiteral(outputPath)}, ${width}, ${height});
if (!ok || !File.Exists(${csharpStringLiteral(outputPath)}))
{
    throw new InvalidOperationException("FILE_NOT_CREATED: SolidWorks did not create the screenshot file.");
}
Console.WriteLine("screenshot_path=" + ${csharpStringLiteral(outputPath)});
`;

  const result = await executeSolidWorksCSharp({ code, timeoutMs: options.timeoutMs, platform: options.platform });
  if (!result.ok) return result;

  const exists = await fileExists(outputPath);
  if (!exists) {
    return {
      ok: false,
      code: 'file_not_created',
      message: `SolidWorks reported success but the screenshot file does not exist: ${outputPath}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  return {
    ...result,
    savedFiles: [outputPath],
  };
}

export async function exportSolidWorksDrawing(options: SolidWorksExportDrawingOptions): Promise<SolidWorksRunResult> {
  const outputPath = resolveSolidWorksOutputPath(options.workspaceDir, options.outputPath, options.outputFormat);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const code =
    options.outputFormat === 'png'
      ? `
if (swModel == null)
{
    throw new InvalidOperationException("NO_ACTIVE_DOCUMENT: Open a SolidWorks drawing before exporting.");
}
int docType = Convert.ToInt32(swModel.GetType());
if (docType != 3)
{
    throw new InvalidOperationException("NOT_A_DRAWING: Active document must be a SolidWorks drawing.");
}
bool ok = swModel.SaveBMP(${csharpStringLiteral(outputPath)}, 2200, 1600);
if (!ok || !File.Exists(${csharpStringLiteral(outputPath)}))
{
    throw new InvalidOperationException("FILE_NOT_CREATED: SolidWorks did not create the PNG file.");
}
Console.WriteLine("export_path=" + ${csharpStringLiteral(outputPath)});
`
      : `
if (swModel == null)
{
    throw new InvalidOperationException("NO_ACTIVE_DOCUMENT: Open a SolidWorks drawing before exporting.");
}
int docType = Convert.ToInt32(swModel.GetType());
if (docType != 3)
{
    throw new InvalidOperationException("NOT_A_DRAWING: Active document must be a SolidWorks drawing.");
}
object[] saveAsArgs = new object[] { ${csharpStringLiteral(outputPath)}, 0, 1, null, 0, 0 };
bool ok = Convert.ToBoolean(ComInvoke(swModel.Extension, "SaveAs", saveAsArgs));
int errors = Convert.ToInt32(saveAsArgs[4]);
int warnings = Convert.ToInt32(saveAsArgs[5]);
if (!ok || errors != 0 || !File.Exists(${csharpStringLiteral(outputPath)}))
{
    throw new InvalidOperationException("FILE_NOT_CREATED: SolidWorks SaveAs failed. errors=" + errors + " warnings=" + warnings);
}
Console.WriteLine("export_path=" + ${csharpStringLiteral(outputPath)});
Console.WriteLine("warnings=" + warnings);
`;

  const result = await executeSolidWorksCSharp({ code, timeoutMs: options.timeoutMs, platform: options.platform });
  if (!result.ok) return result;

  const exists = await fileExists(outputPath);
  if (!exists) {
    return {
      ok: false,
      code: 'file_not_created',
      message: `SolidWorks reported success but the export file does not exist: ${outputPath}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  return {
    ...result,
    savedFiles: [outputPath],
  };
}

async function runPowerShell(scriptPath: string, args: string[], timeoutMs: number): Promise<ProcessResult> {
  const executable = 'powershell.exe';
  const child = spawn(executable, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-File', scriptPath, ...args], {
    windowsHide: true,
  });
  let stdout = '';
  let stderr = '';
  let timedOut = false;

  child.stdout.on('data', (chunk: Buffer) => {
    stdout += chunk.toString('utf8');
  });
  child.stderr.on('data', (chunk: Buffer) => {
    stderr += chunk.toString('utf8');
  });

  const timer = setTimeout(() => {
    timedOut = true;
    child.kill();
  }, timeoutMs);

  return await new Promise((resolve) => {
    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({
        exitCode: 1,
        signal: null,
        stdout,
        stderr: stderr || String(error),
        timedOut,
      });
    });
    child.on('close', (exitCode, signal) => {
      clearTimeout(timer);
      resolve({
        exitCode,
        signal,
        stdout,
        stderr,
        timedOut,
      });
    });
  });
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}
