# drawing-document-agent GitHub Research

## Target Capability

CAD/drawing audit, revision control, real CAD/MCP blockers.

## Search Keywords

- FreeCAD parametric CAD github
- build123d OpenCascade STEP generation
- OpenCascade CAD kernel github

## Candidate Projects

| Project | URL | Domain | License | Stars | Last Activity | Reusable | Conclusion |
|---|---|---|---|---:|---|---|---|
| gumyr/build123d | https://github.com/gumyr/build123d | parametric CAD generation | Apache-2.0 | 2552 | 2026-07-02 | yes, reference/adapt allowed by gate | runtime dependency for CAD generator; fail hard if absent |
| FreeCAD/FreeCAD | https://github.com/FreeCAD/FreeCAD | parametric CAD | LGPL-2.1 | 31889 | 2026-07-02 | reference only | reference via existing skill; no copied code |
| Open-Cascade-SAS/OCCT | https://github.com/Open-Cascade-SAS/OCCT | CAD geometry kernel | LGPL-2.1 | 2605 | 2026-06-17 | reference only | runtime dependency; fail hard if unavailable |

## Key References

- gumyr/build123d pinned at 8371dca80715d041872929e2163ab8e5fb5a2864: runtime dependency for CAD generator; fail hard if absent.
- FreeCAD/FreeCAD pinned at c719516c82d21097d75fb0bf43df229a7b4c497e: reference via existing skill; no copied code.
- Open-Cascade-SAS/OCCT pinned at 4f95ecaa3b690e34988d42e2ca7fe882e7a8bc7d: runtime dependency; fail hard if unavailable.

## Directly Reused Content

No third-party source code or text was copied into the V0.4 agent rules. The repositories are used as architecture and data-model references only, with existing local skills handling domain execution.

## Reference-Only Content

GPL, AGPL, LGPL, and NOASSERTION repositories are treated as reference-only unless a separate legal review explicitly approves distribution.

## Rejected Projects And Reasons

- None for this agent.

## License Risk

Permissive sources may guide local validation logic. Copyleft, dual-license, or license-unknown sources are not copied and are not vendored.

## Final Implementation Decision

Use local AionCore business objects, workflow preflight, builtin skills, and MCP binding. External ERP/MES/PDM/CMMS/CAD systems stay blocked unless configured and verified.

## Xingluo Wanzhi Adaptation

The agent writes project-scoped business objects: solution. It never claims real CAD/ERP/MES/CMMS execution without evidence.

## Test Strategy

Static registry gate, business-object API tests, workflow blocker tests, retrieval tests, and install validation. CAD/SolidWorks functions remain real-tool gates.

## Blockers

Missing real files, missing cost/capacity/project context, missing external system configuration, incompatible licenses, or unverified CAD references must block.
