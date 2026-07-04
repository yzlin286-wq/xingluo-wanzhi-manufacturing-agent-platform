# XLWZ V0.3 Manufacturing Workflow Model

Generated at: 2026-07-03.

This model defines the Day 0 target shape for moving from an assistant list to a manufacturing workspace. It is not feature code.

## Closed Loop

```mermaid
flowchart LR
  A["Demand / Order"] --> B["CAD Design"]
  B --> C["3D / Assembly Review"]
  C --> D["2D Drawing"]
  D --> E["DFM / CNC Review"]
  E --> F["BOM"]
  F --> G["Routing"]
  G --> H["Quality Plan"]
  G --> I["Maintenance Plan"]
  G --> J["Machine Tending Cell"]
  H --> K["Delivery Report"]
  I --> K
  J --> K
  K --> L["Evidence Package"]
  L --> M["Replay Gate"]
```

## Stages

| Stage | Inputs | Main agents | Real execution / blocker rule | Outputs |
| --- | --- | --- | --- | --- |
| Demand / Order | requirements, quantity, due date, material, constraints | manufacturing-cad-router | ask for missing critical inputs; do not invent order facts | requirement summary, constraint list |
| CAD Design | requirements, sketches, dimensions, references | parametric-cad-workbench, commercial-cad-cam-advisor | STEP/preview must be produced by a real CAD kernel or SolidWorks | CAD model, parameter facts |
| 3D / Assembly Review | SLDPRT, SLDASM, STEP | SolidWorks specialist agents | SLDASM missing references is a blocker | review report, screenshots, issue list |
| 2D Drawing | verified 3D model | solidworks-drawing-3d-to-2d | only real SLDDRW/PDF/DXF/PNG exports pass | drawings and exports |
| DFM / CNC | CAD facts, drawings, material, process | dfm-cnc-reviewer | without geometry facts, output only pending checks, not pass claims | DFM list, CNC risks |
| BOM | assembly structure, part metadata | manufacturing-ops-planner | current app lacks a BOM data model; V0.3 should persist it | BOM rows and revision |
| Routing | BOM, machine capability, operations | manufacturing-ops-planner | no MES/ERP/Odoo write claims without real connector | routing, takt/cycle assumptions |
| Quality | characteristics, failure modes, controls | quality-apqp-agent | APQP/PFMEA/Control Plan/MSA/SPC must be based on provided facts | quality package |
| Maintenance | assets, cycle, risks, failure modes | maintenance-reliability-agent | no CMMS/EAM work-order claims without connector | PM/TPM/RCM plan |
| Machine Tending | machine, robot, gripper, safety, fixture | machine-tending-cell-agent | planning only unless real device/simulation is configured | cell concept and safety boundary |
| Report / Evidence | all artifacts and logs | office assistants | files must exist and be verified before cited | reports, evidence package, rerun commands |

## Task State Machine

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Ready: inputs_complete
  Ready --> Running: real_gate_started
  Running --> Passed: evidence_verified
  Running --> Blocked: dependency_or_validation_failed
  Blocked --> Ready: admin_fix_or_user_sync
  Passed --> Reported: report_exported
  Reported --> Replayed: replay_gate_passed
  Replayed --> [*]
```

## Evidence Contract

Every executable step should write input file inventory, selected tool/assistant, runtime parameters, artifact paths, file sizes, validation result, error code, and rerun command. CAD, LLM, file, or external-system dependency failure moves the task to `Blocked`.

## Workspace Target

V0.3 should make projects the center of gravity: requirements, files, tasks, assistant runs, evidence packages, report exports, and replay gates should live under one manufacturing project rather than only inside isolated chat turns.
