---
name: solidworks-api-safety
description: "SolidWorks API safety and COM guardrails. Use when adding or diagnosing unwrapped SolidWorks API calls, long-parameter methods, VARIANT/by-ref values, unit conversion, Chinese/English plane names, macro guardrails, official API lookup, and preventing guessed COM signatures from entering real CAD execution."
---

# SolidWorks API Safety

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use this before implementing or diagnosing any API call not already wrapped by `solidworks-automation\scripts`. Prefer official SolidWorks API documentation and local SDK/type libraries over memory.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Identify the exact COM interface, method, version, argument order, enum values and return semantics.
2. Confirm units; SolidWorks API lengths are meters, not millimeters.
3. Handle `VARIANT` and by-ref parameters explicitly for long COM methods.
4. Prefer object-level selection; avoid fragile localized names except for known bilingual plane fallbacks.
5. Run the smallest real SolidWorks script before integrating a new call into a larger workflow.

## Validation

- The evidence records the source of the API signature.
- The minimal script checks `None`/`False` return values and runs in SolidWorks.
- New findings are captured in the task evidence or a reference update.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
