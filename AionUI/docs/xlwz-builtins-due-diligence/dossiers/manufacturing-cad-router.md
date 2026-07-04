# 制造业 CAD 能力路由 Due Diligence

Agent ID: `manufacturing-cad-router`

Status: `partial`
Score: `74`
Category: `cad-manufacturing`

## Product Verdict

PARTIAL: manufacturing-cad-router has real market/use evidence, but production delivery depends on user files, local tools, or domain data that must be verified per job.

## Target User And Paid Motivation

- Target user: Mechanical engineer, CAD operator, CNC programmer, or technical sales engineer.
- Paid motivation: Reduces repetitive CAD generation, review preparation, and manufacturing-document handoff.

## Real Cases

- Parametric CAD generation with STEP output (CadQuery project): Official docs describe scriptable parametric CAD modeling and high-quality CAD exports. Source: https://cadquery.readthedocs.io/
- Python scripting for CAD automation (FreeCAD project): Official FreeCAD docs show Python scripting as an automation path for CAD workflows. Source: https://wiki.freecad.org/Python_scripting_tutorial

## Real Usage Patterns

- Evidence-first intake: input=User-provided files, structured data, or a verified grounded source path.; output=A missing-info checklist before any claim that depends on unavailable data.; evidence=https://cadquery.readthedocs.io/
- Structured artifact generation: input=Explicit task parameters and domain constraints.; output=Editable file, report, table, CAD artifact, or review matrix with source traceability.; evidence=https://cadquery.readthedocs.io/en/latest/importexport.html
- Human review gate: input=Generated output and the source evidence used to create it.; output=PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.; evidence=https://github.com/CadQuery/cadquery

## Delivery Fit

- Current platform path: Fits local CAD Generator and file artifact validation; formal manufacturing approval still needs engineering review.
- Acceptance task: Route a CAD/manufacturing request to generator, review, or SolidWorks path with missing-tool blockers.
- Capability match: true

## Boundaries And Gaps

- No default CAM quoting database.
- Generated geometry must be validated with real files and screenshots.

## Evidence Sources

- [CadQuery documentation](https://cadquery.readthedocs.io/) - official_doc: Python parametric CAD modeling and STEP-capable output.
- [CadQuery import/export documentation](https://cadquery.readthedocs.io/en/latest/importexport.html) - official_doc: Import/export file formats for CadQuery including STEP/DXF-related workflows.
- [CadQuery GitHub repository](https://github.com/CadQuery/cadquery) - github_repo: Open-source parametric CAD implementation.
- [FreeCAD Python scripting tutorial](https://wiki.freecad.org/Python_scripting_tutorial) - official_doc: Python automation examples inside FreeCAD.
- [FreeCAD scripting basics](https://wiki.freecad.org/FreeCAD_Scripting_Basics) - official_doc: FreeCAD automation and object model access from Python.
- [Open CASCADE STEP translator guide](https://dev.opencascade.org/doc/overview/html/occt_user_guides__step.html) - official_doc: STEP read/write capabilities in the OCCT CAD kernel.
- [Awesome CadQuery](https://github.com/CadQuery/awesome-cadquery) - github_repo: Real CadQuery project examples including electronics and generated STEP assets.
- [Open Cascade CAD Assistant](https://www.opencascade.com/products/cad-assistant/) - product_doc: CAD file reading and neutral-format conversion use cases.
- [SolidWorks Automation Tool GitHub repository](https://github.com/RylanLN/SolidWorks-Automation-Tool) - github_repo: Processing part files, generating engineering drawings, and exporting manufacturing files.
