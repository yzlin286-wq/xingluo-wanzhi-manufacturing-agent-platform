# document extraction

Schema: `document-extraction.schema.json`

## Scope

- invoice-organizer-agent
- finance-tax-organizer-agent
- contract-bid-agent
- solution-proposal-agent

## Evidence Sources

- https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0
- https://docs.cloud.google.com/document-ai/docs/processors-list

## Runtime Rule

This adapter is optional at install time and explicit at runtime. If it is not configured or if evidence is incomplete, agents must return `blocked` or `missing`, not a simulated success.

## Acceptance

- Local PDF/image/Excel reading is attempted first.
- Azure Document Intelligence or Google Document AI may be enabled only through explicit local configuration.
- Every extracted field needs confidence, page, and bbox or source span.
- Finance/tax output is organizing and risk review only, never formal filing.
