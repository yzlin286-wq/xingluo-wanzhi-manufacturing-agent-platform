# Research Project Agent Market Research

Agent ID: `research-project-agent`

## Positioning

Builds topic analysis, literature maps, proposal drafts, and reviewer comments from verifiable source material.

## Buyer

高校教师、科研秘书、企业研发负责人、咨询顾问

## Market Signals

- Research project support is useful when it preserves citations and source traceability.
- V0.5 does not fabricate literature, policy guidance, or grant statistics; unsupported claims are missing_sources.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `research-topic-analysis.md`
- `literature-map.md`
- `proposal-draft.md`
- `reviewer-comments.md`
- `research-evidence.json`

## Risks And Boundaries

- `llm_provider_missing`
- `missing_sources_for_literature_or_policy_claims`

## Official References

- https://developers.openalex.org/api-reference/introduction
- https://www.semanticscholar.org/product/api
- https://www.crossref.org/documentation/retrieve-metadata/rest-api/
