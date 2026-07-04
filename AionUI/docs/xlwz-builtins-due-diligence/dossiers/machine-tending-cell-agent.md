# 机床上下料单元智能体 Due Diligence

Agent ID: `machine-tending-cell-agent`

Status: `blocked`
Score: `42`
Category: `manufacturing-ops`

## Product Verdict

BLOCKED: machine-tending-cell-agent has real demand evidence, but the current default runtime lacks a required verified capability. It must block instead of simulating success.

## Target User And Paid Motivation

- Target user: Manufacturing owner, planner, quality engineer, maintenance lead, or quoting team.
- Paid motivation: Turns messy manufacturing documents into structured decisions, checklists, and planning artifacts.

## Real Cases

- Manufacturing orders and shop-floor work centers (Odoo Manufacturing): Official docs describe manufacturing scheduling, work centers, and shop-floor feedback. Source: https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing.html
- BOM, work-order, job-card, and production planning workflow (ERPNext Manufacturing): Official docs show a full manufacturing workflow from BOM to production execution. Source: https://docs.frappe.io/erpnext/manufacturing

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing.html
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://docs.frappe.io/erpnext/manufacturing

## Delivery Fit

- Current platform path: Useful with local drawings, BOMs, routings, work orders, and user-provided business data.
- Acceptance task: Only produce a concept checklist; real cell design requires machine, robot, PLC, safety, and integrator data.
- Capability match: false

## Boundaries And Gaps

- No MES/ERP/PLC integration by default.
- Formal schedules, costs, and release decisions require plant data.

## Evidence Sources

- [Odoo Manufacturing documentation](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing.html) - official_doc: Manufacturing orders, work center control, shop-floor feedback, and maintenance hooks.
- [Odoo bill of materials documentation](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html) - official_doc: BOM components, quantities, operations, and manufacturing instructions.
- [ERPNext manufacturing documentation](https://docs.frappe.io/erpnext/manufacturing) - official_doc: BOM, work orders, job cards, production planning, and quality control.
- [ERPNext work orders and production source walkthrough](https://deepwiki.com/frappe/erpnext/6.2-work-orders-and-production) - code_analysis: Work order lifecycle, production plan integration, and source file references.
- [AI use cases in manufacturing](https://www.leewayhertz.com/ai-use-cases-in-manufacturing/) - industry_article: Manufacturing AI opportunity mapping and subprocess-level use cases.
- [Automation Anywhere manufacturing solutions](https://www.automationanywhere.com/solutions/manufacturing) - product_doc: Alarm-to-work-order, maintenance scheduling, and parts coordination agent patterns.
- [Agentic AI manufacturing use cases](https://www.datamatics.com/technology/ai-and-cognitive-sciences/agenticai/use-cases/manufacturing) - industry_article: Manufacturing AI use case inventory across quality, maintenance, scheduling, and digital twins.
- [AI manufacturing RFQ automation](https://spiralscout.com/blog/ai-manufacturing-rfq-automation) - industry_article: Manufacturing RFQ extraction, quoting, workflow mapping, and implementation cautions.
- [Teric RFQ automation case study](https://www.terictechnology.com/our-work/faster-quotes-smarter-wins/) - customer_case: RFQ automation results, productivity improvement, and savings evidence.
