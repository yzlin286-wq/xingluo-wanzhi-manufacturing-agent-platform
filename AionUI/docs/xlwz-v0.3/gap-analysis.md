# XLWZ V0.3 Gap Analysis

Generated at: 2026-07-03.

## Current Strengths

- Windows white-label app, hidden white-label provider, 4 office assistants, and 8 manufacturing/CAD homepage agents.
- AionCore runtime has 46 builtin skills and 29 assistant definitions.
- SolidWorks matrix real gate passed; CAD generator real gate produced non-empty STEP/facts/PNG outputs.
- Builtin MCP servers for SolidWorks and CAD generator are registered and can be injected by fixed assistants.

## Main Gaps

| area | gap | recommended next step |
| --- | --- | --- |
| Project model | No manufacturing project entity, project state, customer/part/revision fields. | Design project/task/evidence data model first. |
| Manufacturing file center | Conversation file use exists, but CAD/BOM/drawing/report classification and reference integrity are missing. | Add project file center and referenced-file sync state. |
| BOM structure | No unified BOM line, version, make/buy, material, quantity, or substitute model. | Define BOM schema and import/export contracts. |
| Task state machine | Conversation turns are not manufacturing task states. | Introduce Draft/Ready/Running/Passed/Blocked/Reported/Replayed. |
| Evidence center | Gate evidence exists on disk but is not productized in UI. | Store artifacts, logs, checks, and rerun commands as evidence packages. |
| Report export | Office assistants can create files, but there are no manufacturing report templates with evidence references. | Add Word/PPT/Excel templates and evidence index rules. |
| KB/RAG | Skills are static assets; enterprise knowledge/RAG binding is absent. | Plan local/enterprise knowledge base with permissions. |
| Enterprise config page | Model settings are hidden, but external dependencies lack admin configuration UI. | Add dependency diagnostics and connector configuration surface. |
| Error blocker visualization | Blockers mainly appear in chat text. | Add blocker panel with dependency, error code, owner, and fix guidance. |
| Real gate dashboard | SolidWorks/CAD gates have files but no product dashboard. | Show latest gates, artifacts, failures, and replay status. |
| Post-install self-check | Install validation still needs scripts/manual checks. | Add first-run checks for provider, MCP, Python, SolidWorks, and CAD kernel. |
| Dependency diagnostics | FreeCAD/OpenSCAD/Fusion/Odoo/MES/CMMS are only rule-level blockers today. | Expose them as disabled/hard-block dependencies until configured. |
| External connector placeholders | Skills can discuss external systems, but real connectors are absent. | Keep placeholders explicit and hard-block execution claims. |

## Hard Blocker Policy

- CAD artifacts must come from real CAD toolchains, never from text, code snippets, or static reports pretending to be execution.
- Knowledge agents still require the real white-label LLM; unavailable model access is a blocker.
- Unconfigured external systems may be discussed as planning context only. The app must not claim writes to Odoo/MES/ERP/CMMS/Fusion 360 without real connectors.
- Missing SLDASM references, closed SolidWorks, missing Python/build123d/OpenCascade, or empty exports must create blockers.

## Recommended V0.3 Entry Order

1. Build project/task/evidence data model before adding more entry cards.
2. Bring CAD generator and SolidWorks gate outputs into an evidence center.
3. Add post-install self-check and dependency diagnostics so execution/blocker boundaries are visible in UI.
4. Then connect BOM, routing, quality, and report export on top of the evidence model.
