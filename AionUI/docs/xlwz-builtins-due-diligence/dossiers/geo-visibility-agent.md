# GEO 可见性智能体 Due Diligence

Agent ID: `geo-visibility-agent`

Status: `blocked`
Score: `46`
Category: `research-growth`

## Product Verdict

BLOCKED: geo-visibility-agent has real demand evidence, but the current default runtime lacks a required verified capability. It must block instead of simulating success.

## Target User And Paid Motivation

- Target user: Research, market, strategy, SEO, or product team needing source-grounded analysis.
- Paid motivation: Compresses source discovery, synthesis, and report drafting when citations are verifiable.

## Real Cases

- Web-search grounded answers with citations (OpenAI Responses API): Official docs describe model access to up-to-date web information and sourced citations. Source: https://developers.openai.com/api/docs/guides/tools-web-search
- Scholarly graph API for papers and citations (Semantic Scholar): Official API supports paper, author, citation, and venue discovery for research agents. Source: https://www.semanticscholar.org/product/api

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://arxiv.org/abs/2311.09735
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://arxiv.org/abs/2606.20065
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://developers.openai.com/api/docs/guides/tools-web-search

## Delivery Fit

- Current platform path: Current runtime can synthesize supplied sources; live search claims require a verified grounding provider.
- Acceptance task: Run grounded visibility checks only when web-search citations are returned by the provider.
- Capability match: false

## Boundaries And Gaps

- Live web search and citations are not enabled by default.
- Must not invent references, rankings, or literature.

## Evidence Sources

- [GEO: Generative Engine Optimization](https://arxiv.org/abs/2311.09735) - paper: Academic definition and experiments for generative engine optimization.
- [Measuring Brand Visibility Across AI Search Engines](https://arxiv.org/abs/2606.20065) - paper: Measurement of brand visibility across AI engines.
- [OpenAI web search documentation](https://developers.openai.com/api/docs/guides/tools-web-search) - official_doc: Grounded web search with citations in model responses.
- [Gemini grounding with Google Search](https://ai.google.dev/gemini-api/docs/google-search) - official_doc: Real-time Google Search grounding and citation metadata.
- [Semantic Scholar Academic Graph API](https://www.semanticscholar.org/product/api) - official_doc: Publication, author, citation, and venue search API for research workflows.
- [OpenAlex documentation](https://docs.openalex.org/) - official_doc: Open scholarly graph API for literature and research intelligence.
- [GEO case study from Go Fish Digital](https://gofishdigital.com/blog/generative-engine-optimization-geo-case-study-driving-leads/) - customer_case: Applied GEO work across AI search environments and measured lead impact.
- [Agentic search optimization and brand visibility](https://www.techradar.com/pro/agentic-search-optimization-reshapes-brand-visibility-in-ai-search) - industry_article: AI-search brand visibility and cross-channel signal consistency.
- [Microsoft 365 Copilot overview](https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-overview) - official_doc: Document, presentation, spreadsheet, and meeting productivity AI patterns.
