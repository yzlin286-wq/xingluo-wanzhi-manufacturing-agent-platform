import { describe, expect, it } from 'vitest';

import {
  buildSpiralTubePython,
  classifyCadGeneratorFailure,
  normalizeSpiralTubeInput,
} from '@/process/resources/builtinMcp/cad/cadGeneratorCore';

describe('cadGeneratorCore', () => {
  it('rejects impossible tube dimensions before writing CAD artifacts', () => {
    const result = normalizeSpiralTubeInput({
      lengthMm: 100,
      widthMm: 40,
      heightMm: 20,
      tubeOuterDiameterMm: 48,
      wallThicknessMm: 30,
      turns: 0,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toEqual(
        expect.arrayContaining([
          'turns must be a positive integer.',
          'heightMm must be larger than tubeOuterDiameterMm so the outer envelope can contain the tube.',
          'wallThicknessMm must be less than half of tubeOuterDiameterMm.',
        ])
      );
    }
  });

  it('normalizes a manufacturable elliptical spiral tube request', () => {
    const result = normalizeSpiralTubeInput({
      lengthMm: 3000,
      widthMm: 2000,
      heightMm: 1000,
      tubeOuterDiameterMm: 48,
      wallThicknessMm: 3,
      turns: 22,
      basename: '3m spiral tube',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.basename).toBe('3m_spiral_tube');
      expect(result.value.requirePreview).toBe(true);
      expect(result.value.timeoutMs).toBe(600_000);
    }
  });

  it('generates Python that requires a real build123d/OpenCascade kernel', () => {
    const normalized = normalizeSpiralTubeInput({
      lengthMm: 3000,
      widthMm: 2000,
      heightMm: 1000,
      tubeOuterDiameterMm: 48,
      wallThicknessMm: 3,
      turns: 22,
      material: 'SS304',
      basename: 'spiral_tube',
      workspaceDir: 'C:\\cad',
    });

    expect(normalized.ok).toBe(true);
    if (!normalized.ok) return;

    const script = buildSpiralTubePython(normalized.value);

    expect(script).toContain('from build123d import Circle, Compound, Plane, Spline, Vector, export_step, sweep');
    expect(script).toContain('CAD_KERNEL_MISSING');
    expect(script).toContain('PARAMS = json.loads(');
    expect(script).toContain('"expected_bbox_mm"');
    expect(script).toContain('"x": round(length_mm, 3)');
    expect(script).toContain('export_step(model, STEP_PATH)');
  });

  it('maps dependency and artifact failures to explicit error codes', () => {
    expect(classifyCadGeneratorFailure('CAD_KERNEL_MISSING: build123d/OpenCascade is required')).toBe(
      'cad_kernel_missing'
    );
    expect(classifyCadGeneratorFailure('FILE_NOT_CREATED: STEP file was not created')).toBe('file_not_created');
    expect(classifyCadGeneratorFailure('ENOENT: python was not found')).toBe('python_not_found');
    expect(classifyCadGeneratorFailure('Traceback')).toBe('generation_failed');
  });
});
