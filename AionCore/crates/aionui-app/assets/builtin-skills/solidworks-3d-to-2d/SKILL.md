---
name: solidworks-3d-to-2d
description: Operate local Windows SolidWorks through real COM automation and convert 3D CAD models into validated GB/metric 2D drawings. Use when the user asks Codex to control SolidWorks, work with SW/SolidWorks files, create or modify 3D CAD, convert SLDPRT/SLDASM/STEP/STP/IGES into SLDDRW/PDF/DXF/DWG outputs, generate drawing previews, validate model-to-drawing results, configure the SolidWorks MCP server, or troubleshoot real SolidWorks automation without mock or fallback execution.
---

# SolidWorks 3D to 2D

## Core Rule

Use real SolidWorks automation only. Do not report success from generated code,
mock files, synthetic reports, screenshots from another job, or a deterministic
parser standing in for the CAD operation. If SolidWorks, COM, templates, exports,
or validation fail, stop and preserve the failure evidence.

The only acceptable "degrade" path for an agentic modeling decision is a
configured real model downgrade that still calls an actual LLM. It must not
replace CAD execution or validation.

## Dependencies

This skill is a thin workstation entrypoint over installed upstream skills:

- `solidworks-automation`: required. Provides the real COM scripts and MCP
  server. Use its `scripts/` modules instead of reimplementing SolidWorks COM.
- `sw-designer`: recommended. Use for design rules, parameterization guidance,
  and strict execution lessons.

Resolve this skill's installed root before running commands. In Codex it is
normally under `~\.codex\skills`; in AION it may be a materialized per-session
directory. If AION materializes the three bundled skills into one parent
directory, set `SW3D2D_SKILLS_ROOT` to that parent.

Before SolidWorks work, run:

```powershell
$env:SW3D2D_SKILL_DIR = "C:\path\to\solidworks-3d-to-2d"
python "$env:SW3D2D_SKILL_DIR\scripts\preflight.py"
```

If the user asks for MCP integration, validate the upstream server:

```powershell
$env:SOLIDWORKS_AUTOMATION_SKILL_DIR = "C:\path\to\solidworks-automation"
python "$env:SOLIDWORKS_AUTOMATION_SKILL_DIR\scripts\validate_mcp.py"
```

For AION, import the bundle zip through Skills Hub or `/api/skills/import`,
then import a concrete MCP JSON generated from
`references/aion-mcp.template.json`. The MCP server must point to the imported
or materialized `solidworks-automation\mcp-server\server.py`.

## Workflow

1. Run `scripts/preflight.py`. Require Windows, COM registration, Python COM
   dependencies, the upstream `solidworks-automation` skill, and a GB sheet
   format. Do not continue if a required check fails.
2. Snapshot existing SolidWorks documents before touching the session.
3. Connect with `GetActiveObject("SldWorks.Application")` first. Starting a new
   SolidWorks instance is allowed only when none exists.
4. Set `sw.UserControl = True` when available. Keep all COM operations serial.
5. For 3D-to-2D conversion, run:

```powershell
python "$env:SW3D2D_SKILL_DIR\scripts\convert_3d_to_2d.py" `
  --input C:\path\model.SLDPRT `
  --output-dir C:\path\out `
  --standard gb `
  --exports slddrw,pdf,dxf `
  --views front,top,right,isometric `
  --fail-on-warn
```

6. Verify every write. Check files exist, are non-empty, drawing views were
   created, model previews are non-blank, and the conversion report says
   `status: pass`.
7. Close only job-owned documents. Never close user documents that were already
   open before the job.

## 3D to 2D Rules

- Default standard is `gb`. Use a GB sheet format (`*.slddrt`) or fail.
- Accept an explicit drawing template with `--drawing-template` or
  `SW3D2D_DRAWING_TEMPLATE`. Accept an explicit sheet format with
  `--sheet-format` or `SW3D2D_SHEET_FORMAT`.
- Do not switch silently to ISO, DIN, ANSI, tutorial, or arbitrary default sheet
  formats when GB resources are missing.
- Do not fix failed 3D geometry by editing only drawing annotations.
- Do not claim dimensions or BOM tables unless the script actually inserted and
  validated them.
- For imported STEP/STP/IGES, save a verified intermediate SolidWorks model in
  the output directory before creating drawing views.

## References

Read only the reference needed for the current task:

- `references/no-fallback-policy.md`: hard boundaries for real execution.
- `references/3d-to-2d-workflow.md`: conversion flow and validation contract.
- `references/gb-template-config.md`: template and sheet-format setup.
- `references/validation-checklist.md`: acceptance checks and reports.
- `references/upstream-source-map.md`: upstream script and MCP routing.
- `references/aion-mcp.template.json`: AION MCP import template.

For upstream details, load from `solidworks-automation` on demand:

- `references/drawing.md` for drawing API helpers.
- `references/review.md` for model preview and review reports.
- `mcp-server/README.md` for the MCP server.
- `scripts/sw_part.py`, `sw_drawing.py`, `sw_export.py`, `sw_review.py`,
  `sw_session.py`, and `sw_preflight.py` for real COM wrappers.

## Smoke Test

After installing or changing this skill, run a real smoke test if SolidWorks is
available:

```powershell
python "$env:SW3D2D_SKILL_DIR\scripts\smoke_real_solidworks.py" `
  --output-dir C:\path\to\solidworks-3d-to-2d-smoke
```

The smoke must create a real part, convert it to a drawing, export PDF/DXF,
write JSON reports, and close only job-owned documents.
