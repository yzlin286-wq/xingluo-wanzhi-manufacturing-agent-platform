---
name: solidworks-parametric-parts
description: "SolidWorks parameter-driven part generation. Use for bolts, plates, brackets, shafts, families of parts, equation-driven dimensions, design-table-like variants, reusable parameter dictionaries, and structured template execution that still uses real SolidWorks COM and review validation."
---

# SolidWorks Parametric Parts

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation` wrappers as the only execution base. Parameter templates may be inspired by audited GitHub examples, but generated geometry must be rebuilt and reviewed in real SolidWorks.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Define all dimensions in a parameter dictionary with units and assumptions.
2. Generate or modify geometry through `sw_part.py` and stable feature wrappers.
3. For families of parts, write a per-configuration parameter report.
4. Run rebuild, export and review for each delivered variant.
5. Do not claim design-table or configuration success unless SolidWorks actually created and saved it.

## Validation

- Parameter JSON exists and matches the generated outputs.
- Each variant saves successfully and has a review report.
- Any default or inferred parameter is recorded as an assumption.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
