# solution-proposal-agent GitHub Research

## Target Capability

Manufacturing solution and process proposal generation.

## Search Keywords

- manufacturing process planning github
- DFM workflow open source
- Odoo manufacturing routing addons

## Candidate Projects

| Project | URL | Domain | License | Stars | Last Activity | Reusable | Conclusion |
|---|---|---|---|---:|---|---|---|
| frappe/erpnext | https://github.com/frappe/erpnext | ERP/MRP/manufacturing | GPL-3.0 | 36484 | 2026-07-03 | reference only | reference only; no copied code |
| OCA/manufacture | https://github.com/OCA/manufacture | Odoo manufacturing addons | AGPL-3.0 | 258 | 2026-07-02 | reference only | reference only; no copied code |
| odoo/odoo | https://github.com/odoo/odoo | ERP/MRP/manufacturing | NOASSERTION | 52799 | 2026-07-03 | reference only | rejected for reuse because GitHub API does not expose a single repo license; reference only for concepts |

## Key References

- frappe/erpnext pinned at ecc8ec672bab513619ae35cdb7dde49b264cc722: reference only; no copied code.
- OCA/manufacture pinned at bb254b850423e9eafe24a9cd966dbf26c5406ffd: reference only; no copied code.

## Directly Reused Content

No third-party source code or text was copied into the V0.4 agent rules. The repositories are used as architecture and data-model references only, with existing local skills handling domain execution.

## Reference-Only Content

GPL, AGPL, LGPL, and NOASSERTION repositories are treated as reference-only unless a separate legal review explicitly approves distribution.

## Rejected Projects And Reasons

- odoo/odoo: rejected for reuse because GitHub API does not expose a single repo license; reference only for concepts.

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
