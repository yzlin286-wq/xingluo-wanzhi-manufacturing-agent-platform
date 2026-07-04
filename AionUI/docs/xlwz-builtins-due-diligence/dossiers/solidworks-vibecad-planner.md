# SolidWorks VibeCAD 规划助手 Due Diligence

Agent ID: `solidworks-vibecad-planner`

Status: `partial`
Score: `71`
Category: `solidworks-automation`

## Product Verdict

PARTIAL: solidworks-vibecad-planner has real market/use evidence, but production delivery depends on user files, local tools, or domain data that must be verified per job.

## Target User And Paid Motivation

- Target user: SOLIDWORKS engineer, CAD automation owner, fixture designer, or manufacturing engineering team.
- Paid motivation: Automates repetitive SOLIDWORKS operations, exports, drawings, and parameterized modeling.

## Real Cases

- Public SOLIDWORKS API macro and add-in ecosystem (GitHub solidworks-api topic): GitHub topic page lists public SOLIDWORKS API repositories, macros, exporters, and add-in examples. Source: https://github.com/topics/solidworks-api
- Open-source SolidWorks processing and drawing automation (RylanLN/SolidWorks-Automation-Tool): Repository automates part processing, engineering drawings, and manufacturing file exports. Source: https://github.com/RylanLN/SolidWorks-Automation-Tool

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://github.com/topics/solidworks-api
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://www.codestack.net/solidworks-api/
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://www.codestack.net/solidworks-api/document/drawing/

## Delivery Fit

- Current platform path: Strong when local SOLIDWORKS COM is available and validated; otherwise must block explicitly.
- Acceptance task: Turn natural-language CAD intent into a structured SOLIDWORKS execution plan and blockers.
- Capability match: false

## Boundaries And Gaps

- Requires installed/licensed SOLIDWORKS and healthy COM/type library.
- Must manage document cleanup and user confirmation for destructive edits.

## Evidence Sources

- [GitHub solidworks-api topic](https://github.com/topics/solidworks-api) - github_topic: Public SOLIDWORKS API repositories, macros, export utilities, and examples.
- [CodeStack SOLIDWORKS API examples](https://www.codestack.net/solidworks-api/) - implementation_guide: Macro, add-in, and standalone SOLIDWORKS automation examples.
- [CodeStack drawing automation](https://www.codestack.net/solidworks-api/document/drawing/) - implementation_guide: Drawing views, annotations, dimensions, and sheet automation.
- [CodeStack motion study automation](https://www.codestack.net/solidworks-api/motion-study/) - implementation_guide: SOLIDWORKS Motion Study API examples.
- [CodeStack holes table macro](https://www.codestack.net/solidworks-api/document/tables/insert-holes-table/) - implementation_guide: Drawing table automation and preselection discipline for hole-related documentation.
- [SolidWorks Automation Tool GitHub repository](https://github.com/RylanLN/SolidWorks-Automation-Tool) - github_repo: Processing part files, generating engineering drawings, and exporting manufacturing files.
- [codestackdev SOLIDWORKS API examples](https://github.com/codestackdev/solidworks-api-examples) - github_repo: Public examples for SOLIDWORKS add-ins, geometry APIs, and document automation.
- [xarial xCAD examples](https://github.com/xarial/xcad-examples) - github_repo: SOLIDWORKS-related add-in and event handling examples.
- [Batch rebuild and export SOLIDWORKS drawings to PDF](https://bluebyte.biz/macros/solidworks-macro-to-batch-rebuild-and-export-drawings-to-pdf/) - implementation_guide: Batch drawing rebuild and PDF export macro workflow.
- [SOLIDWORKS export to DXF and PDF](https://cadinnovations.ca/solidworks-api-tip-3-export-to-dxf-pdf/) - implementation_guide: Exporting sheet metal DXF and drawings to PDF through API patterns.
- [SOLIDWORKS macro create fillet](https://thecadcoder.com/solidworks-macros/create-fillet/) - implementation_guide: FeatureFillet automation with SOLIDWORKS VBA macros.
- [The CAD Coder SOLIDWORKS extrude macro](https://thecadcoder.com/solidworks-macros/create-extrude-feature/) - implementation_guide: Feature creation through SOLIDWORKS VBA macro patterns.
