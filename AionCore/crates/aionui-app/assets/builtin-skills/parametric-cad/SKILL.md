---
name: parametric-cad
description: Use for real parametric CAD generation through the built-in aionui-cad-generator MCP server.
---

# Parametric CAD

Use this skill when the user provides dimensions and wants a real CAD artifact,
especially STEP output with validation facts and a preview image.

## Required Tools

- `cad_generate_elliptical_spiral_tube`: create a build123d/OpenCascade source
  file, generate STEP, write facts JSON, and create a PNG preview when requested.

## Non-Negotiables

- Do not claim a model exists unless the generated source, STEP, and facts files
  exist and have non-zero size.
- If Python, build123d, OpenCascade, or preview dependencies are missing, report a
  blocked task. Do not substitute a text description or fake CAD file.
- Convert vague prose into explicit dimensions before generating.
- Keep generator source beside the generated STEP file.
- Report bounding box, solid count, tube length, and output paths from the facts
  JSON, not from memory.

## Spiral Tube Workflow

1. Clarify envelope dimensions, axis direction, tube OD, wall thickness, turns,
   material, and whether preview is required.
2. Call `cad_generate_elliptical_spiral_tube` with millimeter values.
3. Check the returned `bbox_mm` against `expected_bbox_mm`.
4. Return the STEP path, source path, facts JSON path, and preview PNG path.

