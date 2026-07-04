---
name: solidworks-motion-study
description: "SolidWorks Motion Study automation. Use for motion studies, rotary motors, moving assemblies, hinges, shafts, impellers, mechanical motion validation, Motion typelib checks, and distinguishing real SolidWorks mates/motors from fake scripted animation."
---

# SolidWorks Motion Study

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\scripts\sw_motion.py`, `sw_assembly.py`, and `references/motion-study.md`. Require a SolidWorks edition/license that exposes Motion APIs.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Verify the Motion type library and active assembly before creating a study.
2. Ensure the moving component is not fixed and its concentric mate does not lock rotation.
3. Create the Motion Study and rotary motor through real SolidWorks APIs.
4. Calculate/play only when API calls succeed; fake transform animation is not proof.
5. Export review artifacts and record any license/API limitation as a hard blocker.

## Validation

- Motion preflight succeeds.
- Motion Study and motor features are present or the task fails with evidence.
- Assembly still has the required mechanical freedom after mates are applied.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
