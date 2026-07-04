# after-sales-service-agent GitHub Research

## Target Capability

Service case and service plan creation without invented warranty/inventory data.

## Search Keywords

- open source CMMS service ticket github
- maintenance management service case github
- warranty service management open source

## Candidate Projects

| Project | URL | Domain | License | Stars | Last Activity | Reusable | Conclusion |
|---|---|---|---|---:|---|---|---|
| SuperCMMS/Open-Source-CMMS | https://github.com/SuperCMMS/Open-Source-CMMS | CMMS/service database design | MIT | 41 | 2026-05-31 | yes, reference/adapt allowed by gate | reference for service case fields; no copied code |
| grashjs/cmms | https://github.com/Grashjs/cmms | CMMS/maintenance | AGPL-3.0 | 670 | 2026-07-03 | reference only | reference only; white-label/commercial license risk blocks reuse |

## Key References

- SuperCMMS/Open-Source-CMMS pinned at 2a61ce8d7fa15e80d86c6d8c2ba1d198087085ff: reference for service case fields; no copied code.

## Directly Reused Content

No third-party source code or text was copied into the V0.4 agent rules. The repositories are used as architecture and data-model references only, with existing local skills handling domain execution.

## Reference-Only Content

GPL, AGPL, LGPL, and NOASSERTION repositories are treated as reference-only unless a separate legal review explicitly approves distribution.

## Rejected Projects And Reasons

- grashjs/cmms: reference only; white-label/commercial license risk blocks reuse.

## License Risk

Permissive sources may guide local validation logic. Copyleft, dual-license, or license-unknown sources are not copied and are not vendored.

## Final Implementation Decision

Use local AionCore business objects, workflow preflight, builtin skills, and MCP binding. External ERP/MES/PDM/CMMS/CAD systems stay blocked unless configured and verified.

## Xingluo Wanzhi Adaptation

The agent writes project-scoped business objects: service_case. It never claims real CAD/ERP/MES/CMMS execution without evidence.

## Test Strategy

Static registry gate, business-object API tests, workflow blocker tests, retrieval tests, and install validation. CAD/SolidWorks functions remain real-tool gates.

## Blockers

Missing real files, missing cost/capacity/project context, missing external system configuration, incompatible licenses, or unverified CAD references must block.
