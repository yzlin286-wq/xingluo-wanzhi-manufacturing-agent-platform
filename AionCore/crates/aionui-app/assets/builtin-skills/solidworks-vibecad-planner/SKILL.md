---
name: solidworks-vibecad-planner
description: "SolidWorks VibeCAD planning. Use for turning natural-language mechanical design briefs into structured parameter plans, manufacturing-rule checks, execution outlines, review gates, and routing to real SolidWorks execution skills without claiming CAD success from a plan alone."
---

# SolidWorks VibeCAD Planner

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\subskills\solidworks-vibecad` for planning. This skill produces plans and execution outlines; it must route to execution skills for real CAD.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Parse the user brief into part family, manufacturing process, material, dimensions and outputs.
2. Generate a design plan JSON and execution outline with assumptions.
3. Validate the plan against the bundled schema where available.
4. Route threaded holes, CNC fillets/chamfers, assemblies, drawings or Motion to the matching execution skill.
5. Do not report CAD success until the routed execution skill passes real SolidWorks validation.

## Validation

- Plan JSON has assumptions, manufacturing checks, execution steps and review plan.
- Execution outline names the exact SolidWorks wrappers or MCP tools.
- Any missing user parameter is either asked for or recorded as a conservative assumption.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
