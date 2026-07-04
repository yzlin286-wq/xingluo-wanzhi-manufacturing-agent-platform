# 2D 3D CAD Manufacturing Agent Market Research

Agent ID: `cad-2d-3d-agent`

## Positioning

Uses real CAD Generator and SolidWorks gates to generate, convert, and export CAD deliverables.

## Buyer

机械工程师、制图员、工厂技术负责人

## Market Signals

- V0.4 already proved real CAD Generator and SolidWorks matrix gates; V0.5 exposes them as a grouped business entry.
- Text descriptions, screenshots, or empty files must not be treated as CAD success.

## V0.5 Runtime Decision

- Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.
- Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.
- When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.

## Outputs Users Pay For

- `cad-output.step`
- `cad-preview.png`
- `cad-facts.json`
- `drawing.pdf`
- `drawing.dxf`
- `cad-evidence.json`

## Risks And Boundaries

- `llm_provider_missing`
- `cad_generator_failed`
- `solidworks_required_but_unavailable`

## Official References

- No runtime external API is required for V0.5; references are local-platform and LLM-bound.
