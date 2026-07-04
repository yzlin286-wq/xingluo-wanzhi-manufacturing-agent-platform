# GEO Visibility Agent Market Research

Agent ID: `geo-visibility-agent`

## Positioning

Diagnoses brand visibility in AI search and answer contexts; blocks when live grounding or citation evidence is unavailable.

## Buyer

品牌负责人、市场负责人、内容增长团队

## Market Signals

- GEO demand is growing with AI search and answer engines, but verifiable visibility claims require live grounded evidence.
- The local V0.5 runtime uses the configured LLM only; live GEO checks are blocked unless that LLM returns sources.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `geo-visibility-report.md`
- `geo-prompts.json`
- `geo-competitor-comparison.md`
- `geo-content-brief.md`
- `geo-evidence.json`

## Risks And Boundaries

- `llm_provider_missing`
- `target_queries_missing`
- `grounding_or_citations_missing_for_live_visibility_claims`

## Official References

- https://developers.openai.com/api/docs/guides/tools-web-search
- https://ai.google.dev/gemini-api/docs/google-search
