# manufacturing object

Schema: `manufacturing-object.schema.json`

## Scope

- inquiry-analysis-agent
- quotation-agent
- bom-routing-agent
- work-order-agent
- production-scheduling-agent
- manufacturing-ops-planner
- quality-apqp-agent
- maintenance-reliability-agent
- machine-tending-cell-agent
- after-sales-service-agent

## Evidence Sources

- https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html
- https://docs.frappe.io/erpnext/work-order

## Runtime Rule

This adapter is optional at install time and explicit at runtime. If it is not configured or if evidence is incomplete, agents must return `blocked` or `missing`, not a simulated success.

## Acceptance

- Default mode is local/imported data.
- Odoo and ERPNext are read-only adapters for BOM, routing, work order, supplier quote, inventory, and capacity data.
- Writeback, order placement, purchasing, and ERP mutation remain out of scope by default.
