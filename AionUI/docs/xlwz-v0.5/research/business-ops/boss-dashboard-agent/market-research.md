# Boss Dashboard Agent Market Research

Agent ID: `boss-dashboard-agent`

## Positioning

Generates operating reports and dashboards from real business objects or uploaded spreadsheets.

## Buyer

老板、总经理、经营负责人

## Market Signals

- Management dashboards are useful once business objects or uploaded operational sheets exist.
- V0.5 does not fabricate revenue, margin, backlog, or supplier metrics without data.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `boss-daily-report.md`
- `dashboard-facts.json`
- `operating-dashboard.xlsx`
- `risk-action-list.md`

## Risks And Boundaries

- `llm_provider_missing`
- `business_data_missing`
- `file_parse_failed`

## Official References

- No runtime external API is required for V0.5; references are local-platform and LLM-bound.
