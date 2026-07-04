---
name: solidworks-part-modeling
description: "SolidWorks part modeling through real Python COM wrappers. Use for sketches, planes, extrudes, cuts, revolves, bosses, holes, patterns, shells, colors, materials, base parts, machined blocks, brackets, housings, and any SLDPRT creation or modification that must be validated in real SolidWorks."
---

# SolidWorks Part Modeling

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\scripts\sw_session.py`, `sw_connect.py`, `sw_part.py`, `sw_appearance.py` and `sw_review.py`. For unwrapped APIs, first use `$solidworks-api-safety`.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Run `$solidworks-session-mcp` preflight.
2. Use millimeter helpers such as `mm()`; never send raw millimeters into COM length arguments.
3. Create one sketch and one feature at a time; check every feature return value.
4. Prefer object-level selection over fragile edge or sketch names.
5. Save the SLDPRT, export requested formats, and run `$solidworks-export-review`.

## Validation

- Feature returns are not `None` or `False`.
- The saved part exists and is non-empty.
- Review previews are non-blank and the report is pass or an explicit hard failure.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
