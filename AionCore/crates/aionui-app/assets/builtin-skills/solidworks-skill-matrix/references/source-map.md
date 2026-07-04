# SolidWorks Skill Matrix Source Map

## Included Execution Foundation

- `solidworks-automation`: copied from local verified installation. It provides
  the Python COM wrappers, `scripts/sw_*.py`, the `mcp-server/server.py` stdio
  server, and specialized subskills. Local git head: `not-a-git-checkout`.
- `solidworks-3d-to-2d`: copied from the previously validated local skill for
  GB/metric 3D-to-2D drawing conversion. Local git head: `not-a-git-checkout`.
- `sw-designer`: copied from the installed design-knowledge skill. Local git
  head: `not-a-git-checkout`.

## GitHub Audit

- `wzyn20051216/solidworks-automation-skill`: accepted as execution base because
  this workstation already validated its COM scripts, MCP server, 16 MCP tools,
  3D-to-2D conversion, export, preview and cleanup path. Repo:
  https://github.com/wzyn20051216/solidworks-automation-skill
- `guoleizhen717/solidworks-api-skill`: absorbed as API/COM safety guidance only;
  do not treat it as the execution base unless it is separately validated on the
  target workstation. Cloned head: `875429a339878bab9db730095a38cb46401b838f`.
  Repo: https://github.com/guoleizhen717/solidworks-api-skill
- `591522345/solidworks-parametric-skill`: absorbed as parameterized sample
  inspiration only; generated parts must still run through `solidworks-automation`
  wrappers and review validation. Cloned head: `dcd579ae0f073d39944a122b2cf97e0cf611bf7d`.
  Repo: https://github.com/591522345/solidworks-parametric-skill
- `vespo92/SolidworksMCP-TS`: excluded as execution foundation for this package.
  It may be useful as a TypeScript MCP reference, but this package keeps the
  already validated Python COM/MCP path. Cloned head: `c50ba5867f1d1632a5f6857a2b4aa5ad9b1838b7`.
  Repo: https://github.com/vespo92/SolidworksMCP-TS

## Maturity Policy

Only skills backed by local real SolidWorks validation may claim execution
success. Less mature upstream ideas may be referenced as design guidance, but
they must not bypass COM execution, output-file checks, preview checks, or
cleanup reports.
