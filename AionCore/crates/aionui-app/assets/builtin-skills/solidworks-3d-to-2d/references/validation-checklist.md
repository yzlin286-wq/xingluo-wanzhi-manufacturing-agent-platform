# Validation Checklist

Use this checklist before reporting done.

## Structure

- `SKILL.md` has only `name` and `description` frontmatter.
- `agents/openai.yaml` mentions `$solidworks-3d-to-2d`.
- `scripts/` compile with `py_compile`.
- `quick_validate.py` passes.

## Real SolidWorks

- Preflight status is `pass`.
- `conversion_report.json` status is `pass`.
- Outputs exist and are non-empty: `.SLDDRW`, `.PDF`, `.DXF` or requested set.
- Model review previews are created and not blank.
- Drawing preview is created and not blank.
- Requested drawing views appear in the report.
- Cleanup report shows job-owned documents were closed.
- User-owned documents that existed before the job remain open.

## AION Import

- Import through AION's real `/api/skills/import` path or Skills Hub.
- Confirm `solidworks-3d-to-2d`, `solidworks-automation`, and `sw-designer`
  appear as custom skills.
- Materialize the enabled skills for a temporary conversation and run
  preflight/smoke with `SW3D2D_SKILLS_ROOT` pointing at the materialized parent.
- Import the concrete `solidworks` MCP server and require a real tool list from
  AION's MCP test endpoint.
- Do not call the AION setup usable if only prompt text imported successfully.

## Failure Cases

Verify hard failure for:

- Missing input file.
- Missing GB sheet format.
- Unsupported standard such as `iso`.
- Unsupported export extension.
- Blank preview or failed export.

Do not convert these into warnings unless the user explicitly changes the
acceptance criteria.
