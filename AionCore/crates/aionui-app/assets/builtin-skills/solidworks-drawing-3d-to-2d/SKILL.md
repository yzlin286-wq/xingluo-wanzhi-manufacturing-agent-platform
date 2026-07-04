---
name: solidworks-drawing-3d-to-2d
description: "SolidWorks 3D-to-2D drawing conversion. Use for converting SLDPRT, SLDASM, STEP, STP, IGES, or IGS into validated GB/metric SLDDRW, PDF, DXF, DWG-like outputs, drawing previews, view placement, sheet templates, and no-fallback engineering drawing checks."
---

# SolidWorks Drawing 3D to 2D

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-3d-to-2d\scripts\preflight.py` and `convert_3d_to_2d.py`. It already resolves AION sibling skills through `SW3D2D_SKILLS_ROOT`.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Require a real GB/metric drawing template or GB sheet format; do not silently switch standards.
2. Open or import the 3D model through SolidWorks and save an intermediate model for STEP/STP/IGES.
3. Create drawing views, export SLDDRW/PDF/DXF, and generate previews.
4. Do not edit 2D annotations to hide failed 3D geometry.
5. Close only job-owned model and drawing documents.

## Validation

- Conversion report has `status: pass`.
- SLDDRW, PDF, DXF and preview files exist and are non-empty.
- Preview is non-blank and cleanup report has no failed or remaining job documents.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
