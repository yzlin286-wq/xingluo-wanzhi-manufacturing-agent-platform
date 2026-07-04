# Manufacturing Agent Map

| Agent | Workflow | Business Objects | Skills | MCP |
|---|---|---|---|---|
| inquiry-rfq-agent | RFQ_TO_SOLUTION | inquiry | manufacturing-expert, cad-cam-assistant | none |
| solution-proposal-agent | RFQ_TO_SOLUTION | solution | manufacturing-expert, dfm-manufacturing-checks, cad-cam-assistant, parametric-cad | builtin-cad-generator |
| quotation-agent | SOLUTION_TO_QUOTE | quotation | manufacturing-expert, odoo-manufacturing-advisor-v2, officecli-xlsx | none |
| bom-routing-agent | QUOTE_TO_WORK_ORDER | bom_line, routing | manufacturing-expert, cad-cam-assistant, cnc-machining-checks, odoo-manufacturing-advisor-v2 | none |
| work-order-agent | QUOTE_TO_WORK_ORDER | work_order | manufacturing-expert, odoo-manufacturing-advisor-v2, production-scheduling | none |
| production-scheduling-agent | WORK_ORDER_TO_SCHEDULE | schedule | production-scheduling, manufacturing-expert | none |
| drawing-document-agent | DRAWING_CAD_REVIEW | solution | cad-skills, solidworks-skill-matrix, solidworks-drawing-3d-to-2d, solidworks-export-review, dfm-manufacturing-checks | builtin-solidworks-cad, builtin-cad-generator |
| knowledge-qa-agent | PROJECT_KNOWLEDGE_QA | qa_record | manufacturing-expert, cad-skills, solidworks-skill-matrix | none |
| after-sales-service-agent | AFTER_SALES_SERVICE | service_case | maintenance-engineer, manufacturing-expert, automotivemanufacturing, pfmea | none |
| management-dashboard-agent | PROJECT_KNOWLEDGE_QA | management_summary | manufacturing-expert, officecli-data-dashboard, production-scheduling | none |

Homepage should expose the office assistants and the manufacturing agent center, while detailed SolidWorks skills stay attached to these grouped agents instead of being flattened into the primary surface.
