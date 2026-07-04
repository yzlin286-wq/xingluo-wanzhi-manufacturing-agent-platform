---
name: solidworks-export-review
description: "SolidWorks export and review automation. Use for exporting active documents to STEP, STL, IGES, Parasolid, PDF, DXF, BMP previews, generating multi-view review reports, checking non-empty outputs, and verifying model/drawing results after CAD work."
---

# SolidWorks Export Review

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\scripts\sw_export.py` and `sw_review.py`, or the validated MCP tools `solidworks_export_active` and `solidworks_review_active`.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Confirm the active document and requested export format are compatible.
2. Export through SolidWorks APIs and check return values and file sizes.
3. Generate isometric/front/top/right previews and JSON review report.
4. Inspect the report before telling the user the export succeeded.
5. Preserve all paths, sizes and review status in the final evidence.

## Validation

- All requested exports exist and are non-empty.
- Preview files are non-blank.
- Review report records expected outputs and evaluation status.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
