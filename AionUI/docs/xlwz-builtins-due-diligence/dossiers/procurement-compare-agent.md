# 采购比价智能体 Due Diligence

Agent ID: `procurement-compare-agent`

Status: `pass`
Score: `85`
Category: `procurement`

## Product Verdict

PASS: procurement-compare-agent has real external usage evidence and a current local-platform path. It can be sold only with the stated input requirements and blocked conditions.

## Target User And Paid Motivation

- Target user: Procurement manager, supply-chain lead, founder, or operations owner comparing supplier options.
- Paid motivation: Directly targets cost, lead time, terms, and supplier risk decisions.

## Real Cases

- RFQ and supplier price workflow (Odoo Purchase): Official documentation shows RFQs for vendors with prices and delivery times. Source: https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html
- RFQ automation with productivity and savings metrics (Teric RFQ automation client): Case study reports measurable quote-processing productivity and savings. Source: https://www.terictechnology.com/our-work/faster-quotes-smarter-wins/

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://aimultiple.com/ai-procurement
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/products/pricelist.html

## Delivery Fit

- Current platform path: Fits local RFQ, quote, and spreadsheet comparison workflows; ERP synchronization stays out of scope.
- Acceptance task: Compare at least two real supplier quotes and produce a recommendation with evidence table.
- Capability match: true

## Boundaries And Gaps

- No ERP write-back or supplier portal integration by default.
- No generated prices without real quotes.

## Evidence Sources

- [AI procurement use cases and case studies](https://aimultiple.com/ai-procurement) - industry_article: Procurement use cases such as spend classification, supplier risk, and compliance monitoring.
- [Odoo RFQ documentation](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html) - official_doc: RFQ workflow with multiple vendors, prices, delivery times, and purchase confirmation.
- [Odoo vendor pricelist documentation](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/products/pricelist.html) - official_doc: Vendor price import/export and supplier pricing records.
- [ERPNext open-source procurement](https://frappe.io/erpnext/open-source-procurement) - product_doc: Supplier quotation comparison and buying workflow evidence.
- [OpenProcurement GitHub organization](https://github.com/openprocurement) - open_source_project: Public procurement-related open-source projects and data models.
- [GitHub procurement topic](https://github.com/topics/procurement) - github_topic: Public procurement-related software repositories.
- [Kavida quote comparison use case](https://www.kavida.ai/use-cases/quote-comparison/) - product_doc: Supplier quote comparison workflow and buyer-facing outcomes.
- [Teric RFQ automation case study](https://www.terictechnology.com/our-work/faster-quotes-smarter-wins/) - customer_case: RFQ automation results, productivity improvement, and savings evidence.
- [AI manufacturing RFQ automation](https://spiralscout.com/blog/ai-manufacturing-rfq-automation) - industry_article: Manufacturing RFQ extraction, quoting, workflow mapping, and implementation cautions.
