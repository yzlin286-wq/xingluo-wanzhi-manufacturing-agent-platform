---
name: solidworks-cnc-fillet-chamfer
description: "SolidWorks CNC fillet and chamfer automation. Use for machined aluminum mounts, brackets, connector blocks, shells, mounting plates, many fillets/chamfers, stable edge selection, countersinks, pockets, slots, STEP export, and preview review."
---

# SolidWorks CNC Fillet Chamfer

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\subskills\solidworks-fillet-chamfer-cnc` and parent scripts. Prefer stable feature ordering over fragile all-at-once topology edits.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Create simple base solids before complex edge features.
2. Apply large outside fillets/chamfers before cutting dense pockets or holes when that improves stability.
3. Use object-based edge enumeration and selection, not guessed `Edge1` names.
4. Add holes, countersinks, long slots and pockets after stable exterior geometry.
5. Save SLDPRT, export STEP and run review.

## Validation

- Expected Fillet/Chamfer/Cut features are present.
- STEP and review outputs are non-empty.
- Any skipped risky micro-fillet is recorded as a warning, not hidden.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
