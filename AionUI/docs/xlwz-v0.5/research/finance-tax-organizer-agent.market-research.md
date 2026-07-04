# Finance Tax Organizer Agent Market Research

Agent ID: `finance-tax-organizer-agent`

## Positioning

Creates monthly finance packs and accountant handoff checklists for organization and risk review only.

## Buyer

财务主管、会计交接人员、中小企业老板

## Market Signals

- Finance-document organization is valuable for SMEs because it reduces accountant handoff friction.
- V0.5 explicitly excludes official tax submission, accounting signatures, and external accounting-system sync.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `monthly-finance-pack.xlsx`
- `tax-preparation-checklist.md`
- `expense-classification.json`
- `finance-risk-report.md`

## Risks And Boundaries

- `llm_provider_missing`
- `source_records_missing`
- `file_parse_failed`

## Official References

- https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice
- https://docs.cloud.google.com/document-ai/docs/processors-list
