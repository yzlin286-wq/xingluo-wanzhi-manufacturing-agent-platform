---
name: solidworks-threaded-holes
description: "SolidWorks threaded hole automation. Use for M3/M4/M5/M6/M8/M10/M12 tapped holes, pilot holes, blind or through holes, chamfered hole mouths, explicit helical swept-cut internal threads, ThreadFeatureData features, and validating thread-hole manufacturing semantics in real SolidWorks."
---

# SolidWorks Threaded Holes

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\subskills\solidworks-threaded-holes` for rules and templates, with execution through the parent `solidworks-automation` scripts.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Choose the thread standard, size, pitch, blind/through depth and pilot-hole diameter.
2. Create real pilot-hole geometry first.
3. Attempt real `ThreadFeatureData` first. If it fails, create explicit real helical swept-cut internal-thread geometry.
4. Write custom properties recording thread size, pitch, depth and the real thread creation method.
5. Chamfer the hole mouth, save, export STEP if requested, and run review.

## Validation

- Pilot hole and chamfer geometry exist.
- `thread_status` is either `real-thread-feature-created` or `real-helical-thread-cut-created`.
- CosmeticThread, custom properties, visible sketch helices, or screenshots alone are not accepted as thread success.
- Review report and parameter JSON are present and non-empty.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
