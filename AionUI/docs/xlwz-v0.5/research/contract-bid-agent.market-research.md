# Contract Bid Agent Market Research

Agent ID: `contract-bid-agent`

## Positioning

Organizes contract clauses, bid requirements, and missing documents without replacing legal review.

## Buyer

销售、法务助理、投标专员、项目经理

## Market Signals

- Contract and bid workflows naturally connect to procurement and RFQ processes.
- V0.5 requires source-position citations for clause interpretation.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `contract-risk-report.md`
- `bid-requirements.json`
- `bid-response-draft.md`
- `missing-documents.md`

## Risks And Boundaries

- `llm_provider_missing`
- `source_document_missing`
- `source_position_unavailable_for_clause_claims`

## Official References

- No runtime external API is required for V0.5; references are local-platform and LLM-bound.
