# Drawing Quote Agent Market Research

Agent ID: `drawing-quote-agent`

## Positioning

Combines real CAD facts, DFM risks, and provided cost parameters into quotation estimates.

## Buyer

机加工厂报价员、销售工程师、工艺工程师、老板

## Market Signals

- Drawing quotation is a differentiated commercial path because the platform already has CAD Generator and SolidWorks gates.
- Formal quote success is blocked without explicit material, labor, machine, tax, and margin parameters.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `drawing-facts.json`
- `dfm-risk-report.md`
- `quotation-estimate.xlsx`
- `quotation.md`
- `quote-assumptions.json`

## Risks And Boundaries

- `llm_provider_missing`
- `cad_file_missing_or_empty`
- `cad_tool_failed`

## Official References

- No runtime external API is required for V0.5; references are local-platform and LLM-bound.
