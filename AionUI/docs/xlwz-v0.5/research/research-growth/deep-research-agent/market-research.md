# Deep Research Agent Market Research

Agent ID: `deep-research-agent`

## Positioning

Produces research reports with source maps and evidence tables; current data requires grounded citations.

## Buyer

战略分析师、咨询顾问、投研人员、产品经理

## Market Signals

- Deep research has value only when claims are tied to sources.
- V0.5 blocks live-current conclusions unless the configured LLM supplies verifiable citations or the user provides sources.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `deep-research-report.md`
- `source-map.json`
- `evidence-table.xlsx`

## Risks And Boundaries

- `llm_provider_missing`
- `grounding_missing_for_current_news_prices_policy_or_market_data`

## Official References

- https://developers.openai.com/api/docs/guides/tools-web-search
- https://ai.google.dev/gemini-api/docs/google-search
