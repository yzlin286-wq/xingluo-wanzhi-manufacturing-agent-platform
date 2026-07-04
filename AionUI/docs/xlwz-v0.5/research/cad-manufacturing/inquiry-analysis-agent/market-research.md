# Inquiry Analysis Agent Market Research

Agent ID: `inquiry-analysis-agent`

## Positioning

Analyzes customer inquiries and attachments, then outputs missing information, follow-ups, and next-step routing.

## Buyer

外贸业务员、销售工程师、报价工程师、制造业老板

## Market Signals

- Inquiry triage sits directly before quotation and is a strong fit for existing manufacturing workflows.
- V0.5 must not infer customer requirements absent from the input.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `inquiry-analysis.md`
- `inquiry.json`
- `missing-info-checklist.md`
- `customer-reply-draft.md`

## Risks And Boundaries

- `llm_provider_missing`
- `customer_requirement_missing`
- `attachment_parse_failed`

## Official References

- No runtime external API is required for V0.5; references are local-platform and LLM-bound.
