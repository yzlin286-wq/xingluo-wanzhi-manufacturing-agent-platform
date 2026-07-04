# business object import

Schema: `business-object.schema.json`

## Scope

- dashboard-creator
- boss-dashboard-agent
- management-dashboard-agent
- procurement-compare-agent
- inquiry-rfq-agent
- quotation-agent
- bom-routing-agent
- work-order-agent
- production-scheduling-agent
- manufacturing-ops-planner
- inquiry-analysis-agent
- drawing-quote-agent
- dfm-cnc-review-agent

## Evidence Sources

- local XLSX/CSV/JSON import only by default

## Runtime Rule

This adapter is optional at install time and explicit at runtime. If it is not configured or if evidence is incomplete, agents must return `blocked` or `missing`, not a simulated success.

## Acceptance

- Supported object types: supplier_quote, invoice, rfq, bom, routing, work_order, capacity_calendar, cost_table.
- Objects come from local XLSX, CSV, or JSON unless an explicit read-only adapter is configured.
- Dashboard, procurement, quotation, and planning agents may output templates when no objects exist, but cannot claim dashboard or ERP success.
