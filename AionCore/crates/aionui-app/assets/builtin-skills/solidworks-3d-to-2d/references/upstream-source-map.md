# Upstream Source Map

Use installed upstream skills instead of copying COM logic into this skill.

## Runtime Skill Resolution

Resolve `solidworks-automation` in this order:

1. `SOLIDWORKS_AUTOMATION_SKILL_DIR` or `SW3D2D_SOLIDWORKS_AUTOMATION_DIR`.
2. `SW3D2D_SKILLS_ROOT\solidworks-automation`.
3. A sibling `solidworks-automation` directory next to this skill.
4. `CODEX_HOME\skills\solidworks-automation` or `~\.codex\skills\solidworks-automation`.

Resolve `sw-designer` the same way with `SW_DESIGNER_SKILL_DIR`,
`SW3D2D_SW_DESIGNER_DIR`, or `SW3D2D_SKILLS_ROOT\sw-designer`.
If no real upstream directory is found, fail and keep the preflight report.

## solidworks-automation

Important files:

- `scripts/sw_preflight.py`: Windows, COM, dependency checks.
- `scripts/sw_connect.py`: connect, open, save, template lookup, unit helpers.
- `scripts/sw_session.py`: friendly session facade.
- `scripts/sw_part.py`: sketches and feature creation.
- `scripts/sw_drawing.py`: drawing views, sheet format, PDF helper.
- `scripts/sw_export.py`: PDF/DXF/STEP/STL/IGES export.
- `scripts/sw_review.py`: multi-view previews and review reports.
- `mcp-server/server.py`: local stdio MCP server.
- `scripts/validate_mcp.py`: protocol-level MCP tool-list validation.

## sw-designer

Use it for design principles and execution lessons, especially:

- Single SolidWorks instance and document lifecycle discipline.
- Write-Assert-Read validation.
- Real screenshots/previews over API return values alone.
- Strict cleanup in `finally`.

## MCP Registration

AION and Codex both use the upstream stdio server:

```json
{
  "mcpServers": {
    "solidworks": {
      "command": "python",
      "args": ["C:\\path\\to\\solidworks-automation\\mcp-server\\server.py"],
      "env": {
        "SW3D2D_SKILLS_ROOT": "C:\\path\\to\\materialized-skills"
      }
    }
  }
}
```

Use `references/aion-mcp.template.json` to generate the concrete AION import
JSON after the bundle has been imported or materialized. If MCP registration or
tool listing fails, do not continue with a prompt-only workflow.
