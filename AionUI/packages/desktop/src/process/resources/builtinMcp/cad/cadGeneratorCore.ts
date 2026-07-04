/**
 * @license
 * Copyright 2026 Xingluo Wanzhi Team
 * SPDX-License-Identifier: Apache-2.0
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface SpiralTubeInput {
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  tubeOuterDiameterMm: number;
  wallThicknessMm: number;
  turns: number;
  material?: string;
  basename?: string;
  workspaceDir?: string;
  requirePreview?: boolean;
  timeoutMs?: number;
}

export interface NormalizedSpiralTubeInput extends Required<Omit<SpiralTubeInput, 'timeoutMs' | 'workspaceDir'>> {
  workspaceDir: string;
  timeoutMs: number;
}

export type CadGeneratorResult =
  | {
      ok: true;
      facts: SpiralTubeFacts;
      files: {
        source: string;
        step: string;
        facts: string;
        previewPng?: string;
      };
      stdout: string;
      stderr: string;
    }
  | {
      ok: false;
      code: CadGeneratorErrorCode;
      message: string;
      stdout?: string;
      stderr?: string;
    };

export type CadGeneratorErrorCode =
  | 'invalid_input'
  | 'python_not_found'
  | 'cad_kernel_missing'
  | 'generation_failed'
  | 'timeout'
  | 'file_not_created'
  | 'facts_parse_failed';

export interface SpiralTubeFacts {
  basename: string;
  material: string;
  units: 'mm';
  bbox_mm: {
    x: number;
    y: number;
    z: number;
  };
  expected_bbox_mm: {
    x: number;
    y: number;
    z: number;
  };
  tube_length_mm: number;
  tube_outer_diameter_mm: number;
  wall_thickness_mm: number;
  solid_count: number;
  volume_mm3: number;
  step_path: string;
  preview_png_path?: string;
}

interface ProcessResult {
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

const DEFAULT_TIMEOUT_MS = 600_000;
const DEFAULT_BASENAME = 'aionui_spiral_tube';

export function normalizeSpiralTubeInput(input: SpiralTubeInput):
  | { ok: true; value: NormalizedSpiralTubeInput }
  | {
      ok: false;
      errors: string[];
    } {
  const errors: string[] = [];
  const basename = sanitizeBasename(input.basename || DEFAULT_BASENAME);
  const workspaceDir = path.resolve(input.workspaceDir || process.cwd());
  const requirePreview = input.requirePreview !== false;
  const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (!Number.isFinite(input.lengthMm) || input.lengthMm <= 0) errors.push('lengthMm must be a positive number.');
  if (!Number.isFinite(input.widthMm) || input.widthMm <= 0) errors.push('widthMm must be a positive number.');
  if (!Number.isFinite(input.heightMm) || input.heightMm <= 0) errors.push('heightMm must be a positive number.');
  if (!Number.isFinite(input.tubeOuterDiameterMm) || input.tubeOuterDiameterMm <= 0) {
    errors.push('tubeOuterDiameterMm must be a positive number.');
  }
  if (!Number.isFinite(input.wallThicknessMm) || input.wallThicknessMm <= 0) {
    errors.push('wallThicknessMm must be a positive number.');
  }
  if (!Number.isInteger(input.turns) || input.turns <= 0) errors.push('turns must be a positive integer.');
  if (!Number.isFinite(timeoutMs) || timeoutMs < 10_000) errors.push('timeoutMs must be at least 10000.');
  if (!basename) errors.push('basename must contain at least one file-safe character.');

  const radius = input.tubeOuterDiameterMm / 2;
  if (Number.isFinite(radius)) {
    if (input.widthMm <= input.tubeOuterDiameterMm) {
      errors.push('widthMm must be larger than tubeOuterDiameterMm so the outer envelope can contain the tube.');
    }
    if (input.heightMm <= input.tubeOuterDiameterMm) {
      errors.push('heightMm must be larger than tubeOuterDiameterMm so the outer envelope can contain the tube.');
    }
    if (input.lengthMm <= input.tubeOuterDiameterMm) {
      errors.push('lengthMm must be larger than tubeOuterDiameterMm so the outer envelope can contain the tube.');
    }
  }
  if (input.wallThicknessMm * 2 >= input.tubeOuterDiameterMm) {
    errors.push('wallThicknessMm must be less than half of tubeOuterDiameterMm.');
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      lengthMm: input.lengthMm,
      widthMm: input.widthMm,
      heightMm: input.heightMm,
      tubeOuterDiameterMm: input.tubeOuterDiameterMm,
      wallThicknessMm: input.wallThicknessMm,
      turns: input.turns,
      material: input.material || 'unspecified',
      basename,
      workspaceDir,
      requirePreview,
      timeoutMs,
    },
  };
}

export function buildSpiralTubePython(input: NormalizedSpiralTubeInput): string {
  const params = JSON.stringify(
    {
      length_mm: input.lengthMm,
      width_mm: input.widthMm,
      height_mm: input.heightMm,
      tube_outer_diameter_mm: input.tubeOuterDiameterMm,
      wall_thickness_mm: input.wallThicknessMm,
      turns: input.turns,
      material: input.material,
      basename: input.basename,
      require_preview: input.requirePreview,
    },
    null,
    2
  );
  const paramsLiteral = JSON.stringify(params);

  return `import json
import math
import os
import sys

PARAMS = json.loads(${paramsLiteral})

try:
    from build123d import Circle, Compound, Plane, Spline, Vector, export_step, sweep
except Exception as exc:
    print("CAD_KERNEL_MISSING: build123d/OpenCascade is required for real CAD generation.", file=sys.stderr)
    print(str(exc), file=sys.stderr)
    sys.exit(20)

WORKSPACE_DIR = os.path.abspath(os.path.dirname(__file__))
BASENAME = PARAMS["basename"]
STEP_PATH = os.path.join(WORKSPACE_DIR, BASENAME + ".step")
FACTS_PATH = os.path.join(WORKSPACE_DIR, BASENAME + ".facts.json")
PREVIEW_PATH = os.path.join(WORKSPACE_DIR, BASENAME + ".png")

length_mm = float(PARAMS["length_mm"])
width_mm = float(PARAMS["width_mm"])
height_mm = float(PARAMS["height_mm"])
outer_diameter_mm = float(PARAMS["tube_outer_diameter_mm"])
wall_mm = float(PARAMS["wall_thickness_mm"])
turns = int(PARAMS["turns"])
outer_radius = outer_diameter_mm / 2.0
inner_radius = outer_radius - wall_mm
center_y_radius = width_mm / 2.0 - outer_radius
center_z_radius = height_mm / 2.0 - outer_radius
x_start = outer_radius
x_span = length_mm - outer_diameter_mm
t_max = 2.0 * math.pi * turns
points_per_turn = 24

def point_at(t):
    return Vector(
        x_start + x_span * (t / t_max),
        center_y_radius * math.cos(t),
        center_z_radius * math.sin(t),
    )

def make_turn(index):
    start = 2.0 * math.pi * index
    end = 2.0 * math.pi * (index + 1)
    steps = points_per_turn
    points = [point_at(start + (end - start) * i / steps) for i in range(steps + 1)]
    path_curve = Spline(*points)
    section_plane = Plane(origin=points[0], z_dir=path_curve.tangent_at(0.0))
    section = section_plane * (Circle(outer_radius) - Circle(inner_radius))
    return sweep(section, path_curve, is_frenet=True)

solids = [make_turn(index) for index in range(turns)]
model = Compound(children=solids, label=BASENAME)
export_step(model, STEP_PATH)

bbox = model.bounding_box()
size = bbox.size
volume = float(model.volume)
tube_length = 0.0
previous = point_at(0.0)
samples = max(2000, turns * 400)
for i in range(1, samples + 1):
    current = point_at(t_max * i / samples)
    tube_length += (current - previous).length
    previous = current

facts = {
    "basename": BASENAME,
    "material": PARAMS["material"],
    "units": "mm",
    "bbox_mm": {
        "x": round(float(size.X), 3),
        "y": round(float(size.Y), 3),
        "z": round(float(size.Z), 3),
    },
    "expected_bbox_mm": {
        "x": round(length_mm, 3),
        "y": round(width_mm, 3),
        "z": round(height_mm, 3),
    },
    "tube_length_mm": round(tube_length, 3),
    "tube_outer_diameter_mm": outer_diameter_mm,
    "wall_thickness_mm": wall_mm,
    "solid_count": len(model.solids()),
    "volume_mm3": round(volume, 3),
    "step_path": STEP_PATH,
}

if not os.path.exists(STEP_PATH) or os.path.getsize(STEP_PATH) <= 0:
    print("FILE_NOT_CREATED: STEP file was not created.", file=sys.stderr)
    sys.exit(30)

if PARAMS["require_preview"]:
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        import numpy as np
        ts = np.linspace(0.0, t_max, max(2000, turns * 240))
        xs = [x_start + x_span * (t / t_max) for t in ts]
        ys = [center_y_radius * math.cos(t) for t in ts]
        zs = [center_z_radius * math.sin(t) for t in ts]
        fig = plt.figure(figsize=(12, 6))
        axis = fig.add_subplot(111, projection="3d")
        axis.plot(xs, ys, zs, color="#2a7fbf", linewidth=1.8)
        axis.scatter([xs[0]], [ys[0]], [zs[0]], color="#1a9850", s=36)
        axis.scatter([xs[-1]], [ys[-1]], [zs[-1]], color="#d73027", s=36)
        axis.set_box_aspect((length_mm, width_mm, height_mm))
        axis.set_xlabel("X mm")
        axis.set_ylabel("Y mm")
        axis.set_zlabel("Z mm")
        axis.set_title("Elliptical helical tube centerline preview")
        axis.view_init(elev=20, azim=-62)
        plt.tight_layout()
        plt.savefig(PREVIEW_PATH, dpi=120)
        plt.close(fig)
    except Exception as exc:
        print("PREVIEW_FAILED: matplotlib preview generation failed.", file=sys.stderr)
        print(str(exc), file=sys.stderr)
        sys.exit(40)

    if not os.path.exists(PREVIEW_PATH) or os.path.getsize(PREVIEW_PATH) <= 0:
        print("FILE_NOT_CREATED: preview PNG file was not created.", file=sys.stderr)
        sys.exit(31)
    facts["preview_png_path"] = PREVIEW_PATH

with open(FACTS_PATH, "w", encoding="utf-8") as handle:
    json.dump(facts, handle, indent=2)

print(json.dumps(facts, indent=2))
`;
}

export async function generateSpiralTube(input: SpiralTubeInput): Promise<CadGeneratorResult> {
  const normalized = normalizeSpiralTubeInput(input);
  if (normalized.ok === false) {
    return {
      ok: false,
      code: 'invalid_input',
      message: normalized.errors.join(' '),
    };
  }

  const value = normalized.value;
  await fs.mkdir(value.workspaceDir, { recursive: true });

  const sourcePath = path.join(value.workspaceDir, `${value.basename}.py`);
  const factsPath = path.join(value.workspaceDir, `${value.basename}.facts.json`);
  const stepPath = path.join(value.workspaceDir, `${value.basename}.step`);
  await fs.writeFile(sourcePath, buildSpiralTubePython(value), 'utf8');

  const python = process.env.AIONUI_CAD_PYTHON || 'python';
  const result = await runProcess(python, [sourcePath], value.timeoutMs, value.workspaceDir);
  if (result.timedOut) {
    return {
      ok: false,
      code: 'timeout',
      message: `CAD generation exceeded ${value.timeoutMs}ms.`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }
  if (result.exitCode !== 0) {
    return {
      ok: false,
      code: classifyCadGeneratorFailure(result.stderr),
      message: result.stderr.trim() || result.stdout.trim() || `Python exited with code ${result.exitCode}.`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  const facts = await readFacts(factsPath);
  if (!facts) {
    return {
      ok: false,
      code: 'facts_parse_failed',
      message: `CAD generation completed but facts could not be read: ${factsPath}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  const stepExists = await fileExists(stepPath);
  if (!stepExists) {
    return {
      ok: false,
      code: 'file_not_created',
      message: `CAD generation completed but STEP file is missing: ${stepPath}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  const previewPath = facts.preview_png_path;
  if (value.requirePreview && (!previewPath || !(await fileExists(previewPath)))) {
    return {
      ok: false,
      code: 'file_not_created',
      message: `CAD generation completed but preview PNG is missing: ${previewPath || '(none)'}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  return {
    ok: true,
    facts,
    files: {
      source: sourcePath,
      step: stepPath,
      facts: factsPath,
      previewPng: previewPath,
    },
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

export function classifyCadGeneratorFailure(stderr: string): CadGeneratorErrorCode {
  if (stderr.includes('CAD_KERNEL_MISSING')) return 'cad_kernel_missing';
  if (stderr.includes('FILE_NOT_CREATED')) return 'file_not_created';
  if (stderr.includes('PREVIEW_FAILED')) return 'generation_failed';
  if (stderr.includes('ENOENT')) return 'python_not_found';
  return 'generation_failed';
}

function sanitizeBasename(value: string): string {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9_.-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

async function runProcess(command: string, args: string[], timeoutMs: number, cwd: string): Promise<ProcessResult> {
  const child = spawn(command, args, { cwd, windowsHide: true });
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
    child.on('error', (error: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      resolve({
        exitCode: 1,
        signal: null,
        stdout,
        stderr: error.code === 'ENOENT' ? `ENOENT: ${command} was not found.` : String(error),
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

async function readFacts(factsPath: string): Promise<SpiralTubeFacts | null> {
  try {
    const raw = await fs.readFile(factsPath, 'utf8');
    return JSON.parse(raw) as SpiralTubeFacts;
  } catch {
    return null;
  }
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

export function defaultCadWorkspaceDir(): string {
  return path.join(os.tmpdir(), 'aionui-cad-workspace');
}
