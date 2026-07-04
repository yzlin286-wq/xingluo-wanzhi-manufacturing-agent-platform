# management-dashboard-agent GitHub Research

## Target Capability

Management summary from existing project records only.

## Search Keywords

- manufacturing KPI dashboard github
- MES dashboard OEE github
- production reporting open source

## Candidate Projects

| Project | URL | Domain | License | Stars | Last Activity | Reusable | Conclusion |
|---|---|---|---|---:|---|---|---|
| frappe/erpnext | https://github.com/frappe/erpnext | ERP/MRP/manufacturing | GPL-3.0 | 36484 | 2026-07-03 | reference only | reference only; no copied code |
| google/or-tools | https://github.com/google/or-tools | constraint optimization/job shop scheduling | Apache-2.0 | 13715 | 2026-07-02 | yes, reference/adapt allowed by gate | architecture reference; no solver vendored in V0.4 |
| industrial-edge/Performance-Insight-OEE-Dashboard | https://github.com/industrial-edge/Performance-Insight-OEE-Dashboard | OEE dashboard/reporting | NOASSERTION | 25 | 2026-03-03 | reference only | rejected for reuse because license is not asserted; reference only for dashboard vocabulary |

## Key References

- frappe/erpnext pinned at ecc8ec672bab513619ae35cdb7dde49b264cc722: reference only; no copied code.
- google/or-tools pinned at 98c165af62df62b3056c2ee0fca66b24e79097cb: architecture reference; no solver vendored in V0.4.

## Directly Reused Content

No third-party source code or text was copied into the V0.4 agent rules. The repositories are used as architecture and data-model references only, with existing local skills handling domain execution.

## Reference-Only Content

GPL, AGPL, LGPL, and NOASSERTION repositories are treated as reference-only unless a separate legal review explicitly approves distribution.

## Rejected Projects And Reasons

- industrial-edge/Performance-Insight-OEE-Dashboard: rejected for reuse because license is not asserted; reference only for dashboard vocabulary.

## License Risk

Permissive sources may guide local validation logic. Copyleft, dual-license, or license-unknown sources are not copied and are not vendored.

## Final Implementation Decision

Use local AionCore business objects, workflow preflight, builtin skills, and MCP binding. External ERP/MES/PDM/CMMS/CAD systems stay blocked unless configured and verified.

## Xingluo Wanzhi Adaptation

The agent writes project-scoped business objects: management_summary. It never claims real CAD/ERP/MES/CMMS execution without evidence.

## Test Strategy

Static registry gate, business-object API tests, workflow blocker tests, retrieval tests, and install validation. CAD/SolidWorks functions remain real-tool gates.

## Blockers

Missing real files, missing cost/capacity/project context, missing external system configuration, incompatible licenses, or unverified CAD references must block.
