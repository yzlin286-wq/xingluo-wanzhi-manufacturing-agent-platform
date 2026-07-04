# 财税整理智能体 Due Diligence

Agent ID: `finance-tax-organizer-agent`

Status: `partial`
Score: `68`
Category: `finance-docs`

## Product Verdict

PARTIAL: finance-tax-organizer-agent has real market/use evidence, but production delivery depends on user files, local tools, or domain data that must be verified per job.

## Target User And Paid Motivation

- Target user: Finance, AP, admin, tax organizer, or SMB owner organizing invoices and financial documents.
- Paid motivation: Reduces manual ledger preparation and document reconciliation effort.

## Real Cases

- Prebuilt invoice extraction model (Microsoft Azure Document Intelligence): Official docs describe extracting fields and line items from PDFs, scans, and images. Source: https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0
- GPT-4o invoice processing pipeline (ruizguille/invoice-processing): Repository processes PDF invoices, validates data, performs analysis, and generates Excel output. Source: https://github.com/ruizguille/invoice-processing

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/model-overview?view=doc-intel-4.0.0
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/auto-vendr-invc-process

## Delivery Fit

- Current platform path: Works for provided PDFs, images, text, and spreadsheets when readable by local tools or a vision-capable model.
- Acceptance task: Organize supplied finance/tax documents into a checklist, ledger, and risk notes without filing advice.
- Capability match: true

## Boundaries And Gaps

- No formal tax filing or regulated advice.
- Image/PDF extraction blocks if no vision/OCR path is available.

## Evidence Sources

- [Azure Document Intelligence invoice model](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0) - official_doc: Invoice extraction of fields and line items from PDFs, scans, and images.
- [Azure Document Intelligence model overview](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/model-overview?view=doc-intel-4.0.0) - official_doc: Prebuilt document models including invoices.
- [Dynamics 365 automated vendor invoicing overview](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/auto-vendr-invc-process) - official_doc: Automated vendor invoice processing workflow and benefits in Dynamics 365 Finance.
- [Auxis AP automation retailer case study](https://www.auxis.com/case-study/accounts-payable-automation-case-study-for-retailer/) - customer_case: Touchless invoice processing and AP automation case evidence.
- [Ramp AP automation case studies](https://ramp.com/blog/accounts-payable/ap-automation-case-studies) - customer_case: AI-powered invoice extraction, routing, approval, and ERP sync patterns.
- [Invoice Processing AI GitHub repository](https://github.com/ypratap11/invoice-processing-ai) - github_repo: End-to-end invoice processing built around Google Document AI.
- [GPT-4o invoice processing GitHub repository](https://github.com/ruizguille/invoice-processing) - github_repo: PDF invoice extraction, validation, analysis, and Excel report generation.
- [Real-life ways accountants are using AI](https://www.journalofaccountancy.com/issues/2025/jun/real-life-ways-accountants-are-using-ai/) - industry_article: Accounting memo, analysis, and RAG usage patterns in finance work.
- [SheetJS documentation](https://docs.sheetjs.com/docs/) - official_doc: Spreadsheet parsing and workbook generation workflows.
