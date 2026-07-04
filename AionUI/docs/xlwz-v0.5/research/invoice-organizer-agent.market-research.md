# Invoice Organizer Agent Market Research

Agent ID: `invoice-organizer-agent`

## Positioning

Organizes invoice files into ledgers and risk reports without replacing verification or tax filing.

## Buyer

财务、行政、报销专员、中小企业老板

## Market Signals

- Cloud invoice parsers prove the workflow is mature, but V0.5 does not call OCR SaaS by default.
- When only local files and the configured LLM are available, image/PDF extraction is blocked unless the provider can actually read the file.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `invoice-ledger.xlsx`
- `invoice-extraction.json`
- `invoice-risk-report.md`
- `invoice-evidence.json`

## Risks And Boundaries

- `llm_provider_missing`
- `vision_model_missing_for_image_invoice`
- `invoice_file_parse_failed`

## Official References

- https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice
- https://docs.cloud.google.com/document-ai/docs/processors-list
