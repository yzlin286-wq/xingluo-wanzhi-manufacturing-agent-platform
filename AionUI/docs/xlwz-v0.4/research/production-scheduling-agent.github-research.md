# production-scheduling-agent GitHub Research

## Target Capability

Machine/shift/capacity aware schedule suggestions.

## Search Keywords

- Google OR-Tools flexible job shop scheduling
- PyJobShop production scheduling github
- constraint programming manufacturing scheduling

## Candidate Projects

| Project | URL | Domain | License | Stars | Last Activity | Reusable | Conclusion |
|---|---|---|---|---:|---|---|---|
| google/or-tools | https://github.com/google/or-tools | constraint optimization/job shop scheduling | Apache-2.0 | 13715 | 2026-07-02 | yes, reference/adapt allowed by gate | architecture reference; no solver vendored in V0.4 |
| PyJobShop/PyJobShop | https://github.com/PyJobShop/PyJobShop | production scheduling | MIT | 142 | 2026-06-30 | yes, reference/adapt allowed by gate | reference for scheduling vocabulary; no copied code |
| frappe/erpnext | https://github.com/frappe/erpnext | ERP/MRP/manufacturing | GPL-3.0 | 36484 | 2026-07-03 | reference only | reference only; no copied code |

## Key References

- google/or-tools pinned at 98c165af62df62b3056c2ee0fca66b24e79097cb: architecture reference; no solver vendored in V0.4.
- PyJobShop/PyJobShop pinned at 20d51abc40c11d32880898f038c4addc1e6e77c5: reference for scheduling vocabulary; no copied code.

## Directly Reused Content

No third-party source code or text was copied into the V0.4 agent rules. The repositories are used as architecture and data-model references only, with existing local skills handling domain execution.

## Reference-Only Content

GPL, AGPL, LGPL, and NOASSERTION repositories are treated as reference-only unless a separate legal review explicitly approves distribution.

## Rejected Projects And Reasons

- frappe/erpnext: reference only; no copied code.

## License Risk

Permissive sources may guide local validation logic. Copyleft, dual-license, or license-unknown sources are not copied and are not vendored.

## Final Implementation Decision

Use local AionCore business objects, workflow preflight, builtin skills, and MCP binding. External ERP/MES/PDM/CMMS/CAD systems stay blocked unless configured and verified.

## Xingluo Wanzhi Adaptation

The agent writes project-scoped business objects: schedule. It never claims real CAD/ERP/MES/CMMS execution without evidence.

## Test Strategy

Static registry gate, business-object API tests, workflow blocker tests, retrieval tests, and install validation. CAD/SolidWorks functions remain real-tool gates.

## Blockers

Missing real files, missing cost/capacity/project context, missing external system configuration, incompatible licenses, or unverified CAD references must block.
