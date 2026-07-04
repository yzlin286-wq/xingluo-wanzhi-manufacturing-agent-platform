# 合同/标书智能体 Due Diligence

Agent ID: `contract-bid-agent`

Status: `partial`
Score: `72`
Category: `contract-bid`

## Product Verdict

PARTIAL: contract-bid-agent has real market/use evidence, but production delivery depends on user files, local tools, or domain data that must be verified per job.

## Target User And Paid Motivation

- Target user: Sales, legal operations, bid, or procurement team reviewing contracts, RFPs, and response packages.
- Paid motivation: Speeds review, risk extraction, compliance matrix creation, and bid/no-bid triage.

## Real Cases

- Contract playbook and issue-spotting evaluation (Axiom legal operations): Article describes real-world contract review mechanics and multi-team tool evaluation. Source: https://www.axiomlaw.com/blog/ai-contract-review-and-analysis-what-legal-teams-need-to-know
- Contract review benchmark dataset (Stanford ContractNLI): Dataset frames contract review as document-level inference over contract text. Source: https://stanfordnlp.github.io/contract-nli/

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://www.axiomlaw.com/blog/ai-contract-review-and-analysis-what-legal-teams-need-to-know
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://github.com/topics/contract-analysis
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://stanfordnlp.github.io/contract-nli/

## Delivery Fit

- Current platform path: Works on local files with explicit citation to source positions; legal advice and portal submission stay blocked.
- Acceptance task: Parse local contract/RFP files and output risk table, compliance matrix, and missing items.
- Capability match: true

## Boundaries And Gaps

- Not a licensed legal opinion.
- Needs source documents and approved playbooks for strong recommendations.

## Evidence Sources

- [AI contract review and analysis](https://www.axiomlaw.com/blog/ai-contract-review-and-analysis-what-legal-teams-need-to-know) - industry_article: Contract playbooks, issue spotting, and real-world evaluation cautions.
- [GitHub contract-analysis topic](https://github.com/topics/contract-analysis) - github_topic: Public contract-analysis projects and legal extraction tools.
- [ContractNLI dataset](https://stanfordnlp.github.io/contract-nli/) - dataset: Contract review as document-level natural language inference.
- [DeepRFP product page](https://deeprfp.com/) - product_doc: RFP analysis, risk organization, and proposal drafting workspace.
- [Inventive AI RFP software](https://www.inventive.ai/) - product_doc: RFP response automation, questionnaire handling, and proposal generation claims.
- [DreamAI RFP response multi-agent case study](https://dreamai.io/automating-rfp-responseprocesseswith-ai-drivenmulti-agent-systems/) - customer_case: Multi-agent RFP response workflow with human-in-the-loop review.
- [PandaDoc AI RFP response guide](https://www.pandadoc.com/blog/ai-rfp-response/) - industry_article: RFP response workflow, answer drafting, review, and proposal-tool positioning.
- [Applied AI legal extraction experiment](https://www.applied-ai.com/open-source/enterprise-agents/legal-extraction/) - open_source_project: Structured extraction of risk clauses from commercial contracts.
- [Generative AI for legal teams](https://www.legalfly.com/post/generative-ai-legal-teams) - industry_article: Contract drafting, review, legal summarization, and compliance workflows.
