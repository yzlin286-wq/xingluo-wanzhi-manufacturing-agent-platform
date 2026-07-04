# knowledge-qa-agent GitHub Research

## Target Capability

Project-scoped cited QA from files, evidence, business objects, and skills.

## Search Keywords

- enterprise RAG citations github
- document QA source citations github
- multimodal RAG framework github

## Candidate Projects

| Project | URL | Domain | License | Stars | Last Activity | Reusable | Conclusion |
|---|---|---|---|---:|---|---|---|
| andresrodriguez55/knowledge-base | https://github.com/andresrodriguez55/knowledge-base | enterprise RAG/citations | Apache-2.0 | 6 | 2026-04-08 | yes, reference/adapt allowed by gate | reference for cited answers; no copied code |
| hkuds/rag-anything | https://github.com/HKUDS/RAG-Anything | multimodal RAG/document QA | MIT | 21893 | 2026-06-15 | yes, reference/adapt allowed by gate | reference for retrieval/citation strategy; no copied code |

## Key References

- andresrodriguez55/knowledge-base pinned at e21c9a29257c12f19e2a013fe31866d681332b86: reference for cited answers; no copied code.
- hkuds/rag-anything pinned at 32eef6ecc2cc9d84befe9fa042b0559b2a862901: reference for retrieval/citation strategy; no copied code.

## Directly Reused Content

No third-party source code or text was copied into the V0.4 agent rules. The repositories are used as architecture and data-model references only, with existing local skills handling domain execution.

## Reference-Only Content

GPL, AGPL, LGPL, and NOASSERTION repositories are treated as reference-only unless a separate legal review explicitly approves distribution.

## Rejected Projects And Reasons

- None for this agent.

## License Risk

Permissive sources may guide local validation logic. Copyleft, dual-license, or license-unknown sources are not copied and are not vendored.

## Final Implementation Decision

Use local AionCore business objects, workflow preflight, builtin skills, and MCP binding. External ERP/MES/PDM/CMMS/CAD systems stay blocked unless configured and verified.

## Xingluo Wanzhi Adaptation

The agent writes project-scoped business objects: qa_record. It never claims real CAD/ERP/MES/CMMS execution without evidence.

## Test Strategy

Static registry gate, business-object API tests, workflow blocker tests, retrieval tests, and install validation. CAD/SolidWorks functions remain real-tool gates.

## Blockers

Missing real files, missing cost/capacity/project context, missing external system configuration, incompatible licenses, or unverified CAD references must block.
