# DFM CNC Review Agent Market Research

Agent ID: `dfm-cnc-review-agent`

## Positioning

Performs DFM/CNC risk review from real CAD evidence.

## Buyer

工艺工程师、CNC 主管、报价工程师

## Market Signals

- DFM/CNC review is valuable as a pre-quote and pre-production gate.
- V0.5 must preserve the existing no-fake-CAD rule and block on missing files or failed tools.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `dfm-risk-report.md`
- `cnc-review.json`
- `manufacturability-actions.md`
- `cad-evidence.json`

## Risks And Boundaries

- `llm_provider_missing`
- `cad_file_missing_or_unverified`
- `cad_tool_failed`

## Official References

- No runtime external API is required for V0.5; references are local-platform and LLM-bound.
