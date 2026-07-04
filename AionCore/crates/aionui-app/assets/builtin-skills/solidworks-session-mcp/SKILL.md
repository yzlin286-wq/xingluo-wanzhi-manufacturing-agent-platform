---
name: solidworks-session-mcp
description: "SolidWorks Windows session and MCP operations. Use for SolidWorks COM preflight, Python dependency checks, live connection checks, AION MCP registration, MCP tool health, document cleanup policy, job-owned document handling, and troubleshooting local SolidWorks automation before modeling or exporting."
---

# SolidWorks Session MCP

## Core Rule

Use real local SolidWorks automation only. Do not report success from generated
code, mock files, static JSON, synthetic screenshots, or unverified scripts. If
SolidWorks, COM, MCP, export, preview, or validation fails, stop and preserve
the evidence.

The only allowed agentic degradation is switching to a configured real model for
planning or reasoning. Model degradation must not replace CAD execution or
verification.

## Execution Route

Use `solidworks-automation\scripts\sw_preflight.py` for local checks and `solidworks-automation\mcp-server\server.py` for AION MCP. Use the existing `solidworks` MCP server when it is already connected.

Always resolve the installed skill root dynamically. In AION built-in installs,
the expected root is `AION_DATA\aionui\builtin-skills`; in custom installs it
may be `AION_DATA\aionui\skills`. Prefer sibling `solidworks-automation` and
`solidworks-3d-to-2d` directories before any Codex-only path.

## Workflow

1. Run preflight before CAD work; require Windows, pywin32/pythoncom/comtypes, COM registration and a live or launchable SolidWorks instance.
2. Snapshot currently open documents before any operation.
3. Use the Python MCP server for tool calls; do not expose arbitrary Python or VBA execution tools.
4. Keep COM operations serial and close only job-owned documents.
5. Preserve stdout, stderr, JSON reports and cleanup summaries as evidence.

## Validation

- Preflight report has `status: pass` and no failures.
- AION MCP `test-connection` returns a non-empty real tool list.
- Cleanup evidence shows no job-owned residual documents and no user documents were closed.

## Shared References

- Use `$solidworks-session-mcp` first for preflight, MCP and cleanup rules.
- Use `$solidworks-api-safety` before any unwrapped or uncertain COM API call.
- Use `$solidworks-export-review` after creating, modifying, importing, or exporting CAD.
- Use `$sw-designer` for engineering design choices and manufacturability checks.
