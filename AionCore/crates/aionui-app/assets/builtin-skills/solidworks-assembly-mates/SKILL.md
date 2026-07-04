---
name: solidworks-assembly-mates
description: "SolidWorks assembly automation. Use for SLDASM creation, adding components, fixing or floating parts, coincident/distance/concentric/gear-like mate planning, component resolution, mechanical freedom checks, and validating that assemblies are real and interactive in SolidWorks."
---

# SolidWorks Assembly Mates

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\scripts\sw_assembly.py`, `sw_session.py`, `sw_review.py` and `references/assembly.md`. For Motion Study, route to `$solidworks-motion-study`.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Create or open all component parts first and save them before insertion.
2. Insert components with stable paths and record fixed/floating state.
3. Use object/feature resolution helpers for planes, cylinders and mate references.
4. Add mates with checked return values and keep required rotational freedom unlocked.
5. Review the assembly and, when motion is claimed, verify it in SolidWorks rather than with fake transforms.

## Validation

- SLDASM saves and reopens.
- Mate features exist in the feature tree or mate summary.
- Preview/report confirms components are present and not obviously overlapping or missing.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
