# Procurement Compare Agent Market Research

Agent ID: `procurement-compare-agent`

## Positioning

Compares real supplier quotes across price, delivery, terms, and risk; generates only RFQ templates when quotes are absent.

## Buyer

采购经理、老板、供应链负责人

## Market Signals

- Procurement automation has clear ROI because cost, delivery, and payment terms are directly measurable.
- V0.5 limits runtime execution to local quote files and the configured LLM, so ERP or supplier-system sync stays blocked.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `procurement-comparison.xlsx`
- `supplier-risk-report.md`
- `purchase-recommendation.md`
- `procurement-evidence.json`

## Risks And Boundaries

- `llm_provider_missing`
- `no_real_quote_data_for_price_comparison`
- `file_parse_failed`

## Official References

- https://www.odoo.com/documentation/19.0/developer/reference/external_api.html
