# Business Object Model

The V0.4 backend stores business objects in manufacturing_business_objects and exposes create/list/update APIs under project scope.

| Type | Purpose | Hard Gate |
|---|---|---|
| inquiry | RFQ intake and missing-info checklist | Customer, part, and quantity gaps become missing_info. |
| solution | Manufacturing process proposal | CAD/DFM facts must be real or explicitly blocked. |
| quotation | Estimate/formal quote | Formal quote requires real cost parameters; otherwise estimate_only or blocked. |
| bom_line | Material/component structure | Missing item, quantity, or unit stays draft. |
| routing | Process route | Missing operation or machine data stays draft. |
| work_order | Production order | Release requires customer confirmation, drawing revision, BOM, and routing. |
| schedule | Production schedule | Committed schedule requires machine, shift, capacity, and work-order data. |
| qa_record | QA or cited knowledge answer | Knowledge QA must cite files/evidence/business objects/skills. |
| service_case | After-sales case | Warranty, stock, and maintenance history cannot be invented. |
| management_summary | Management overview | Only aggregates existing system records. |
