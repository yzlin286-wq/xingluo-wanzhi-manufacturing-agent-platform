# XLWZ V0.3 Current Capability Map

Generated at: 2026-07-03.

This Day 0 document records current source, runtime database evidence, and completed gate evidence. It intentionally omits the hidden provider Base URL, API key, and real model name.

## Summary

- AionUI repository: `C:\Users\Vision\Documents\AionUI`.
- AionCore repository: `C:\Users\Vision\Documents\AionCore`.
- Runtime builtin skills: 46. Source `SKILL.md` files scanned: 49. The difference comes from auto-inject and nested SolidWorks subskill asset layout; runtime count follows the `skills` table.
- Source manifest assistants: 27. Runtime assistant definitions: 29: 27 builtin plus 2 generated CLI entries.
- Homepage whitelist: 4 office assistants plus 8 manufacturing/CAD grouped agents.
- SolidWorks matrix gate: `pass`. CAD generator gate: available.

## Code And Asset Map

| area | paths |
| --- | --- |
| AionUI frontend entry | packages/desktop/src/index.ts, packages/desktop/src/renderer/pages/guid/GuidPage.tsx |
| Homepage assistants display | packages/desktop/src/renderer/pages/guid/hooks/useCustomAgentsLoader.ts, packages/desktop/src/renderer/pages/guid/components/AssistantSelectionArea.tsx |
| Conversation creation | packages/desktop/src/common/adapter/ipcBridge.ts, packages/desktop/src/common/adapter/apiModelMapper.ts, packages/desktop/src/renderer/pages/guid/hooks/useGuidSend.ts |
| Model selection hiding | packages/desktop/src/common/config/constants.ts, packages/desktop/src/process/utils/whiteLabelProviderBootstrap.ts, packages/desktop/src/renderer/pages/conversation/platforms/aionrs/AionrsModelSelector.tsx, packages/desktop/src/renderer/components/settings/SettingsModal/contents/ModelModalContent.tsx |
| MCP calls and built-in servers | packages/desktop/src/process/resources/builtinMcp/solidworksServer.ts, packages/desktop/src/process/resources/builtinMcp/cadGeneratorServer.ts, packages/desktop/src/process/utils/runBackendMigrations.ts, scripts/build-mcp-servers.js |
| File upload/download and workspace artifacts | packages/desktop/src/common/adapter/ipcBridge.ts, packages/desktop/src/renderer/components/media/FileAttachButton.tsx, packages/desktop/src/renderer/pages/conversation/Preview |
| Settings page | packages/desktop/src/renderer/components/settings/SettingsModal, packages/desktop/src/renderer/pages/settings |
| Log / issue entry | packages/desktop/src/renderer/components/settings/SettingsModal/contents/FeedbackReportModal.tsx, packages/desktop/src/renderer/utils/sentry.ts |
| AionCore assistants | crates/aionui-app/assets/builtin-assistants/assistants.json, crates/aionui-assistant/src/builtin.rs |
| AionCore builtin skills/materialize | crates/aionui-app/assets/builtin-skills, crates/aionui-extension/src/skill_service.rs, crates/aionui-extension/src/startup_materialize.rs |
| AionCore conversation/provider/MCP | crates/aionui-conversation/src/service.rs, crates/aionui-db/src/repository/sqlite_provider.rs, crates/aionui-db/src/repository/sqlite_mcp_server.rs |
| AionRS SkillTool/ACP/managed runtime | crates/aionui-ai-agent/src/manager/aionrs/agent.rs, crates/aionui-ai-agent/src/manager/acp, crates/aionui-runtime |

## Builtin Skills

| skill id | domain | type | CAD | SolidWorks | Python/OCCT | external | gate | consult/review only |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| automotivemanufacturing | quality-apqp | quality system method guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| cad-cam-assistant | dfm-cnc-cam | manufacturing/CAM review guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| cad-skills | parametric-cad | knowledge guidance | yes | no | yes | CMMS/EAM, CadQuery, FreeCAD, OCCT/OpenCascade, Odoo MRP/MES, OpenSCAD, Robot / CNC cell hardware, SolveSpace | not separately gated in Day 0 map | yes |
| cadquery | parametric-cad | external CAD kernel/tool guidance | yes | no | yes | CMMS/EAM, CadQuery, FreeCAD, OCCT/OpenCascade, Odoo MRP/MES, OpenSCAD, Robot / CNC cell hardware, SolveSpace | hard-block for live execution unless the external tool/system is installed and configured | yes |
| cnc-machining-checks | dfm-cnc-cam | manufacturing/CAM review guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| cnc-operator | machine-tending-and-production-cell | manufacturing/CAM review guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| controlplan | quality-apqp | quality system method guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| cron | office-or-internal | internal automation helper | no | no | no | Odoo MRP/MES | not separately gated in Day 0 map | yes |
| dfm-manufacturing-checks | dfm-cnc-cam | manufacturing/CAM review guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| freecad | parametric-cad | external CAD kernel/tool guidance | yes | no | yes | CMMS/EAM, CadQuery, FreeCAD, OCCT/OpenCascade, Odoo MRP/MES, OpenSCAD, Robot / CNC cell hardware, SolveSpace | hard-block for live execution unless the external tool/system is installed and configured | yes |
| fusion360-expert | commercial-cad-cam | manufacturing/CAM review guidance | yes | yes | no | CMMS/EAM, Fusion 360, Odoo MRP/MES, Robot / CNC cell hardware, SolidWorks | hard-block for live execution unless the external tool/system is installed and configured | yes |
| maintenance-engineer | maintenance-reliability | manufacturing operations guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| manufacturing-expert | manufacturing-operations | manufacturing operations guidance | yes | no | yes | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| msa | quality-apqp | quality system method guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| occt | parametric-cad | external CAD kernel/tool guidance | yes | no | yes | CMMS/EAM, CadQuery, FreeCAD, OCCT/OpenCascade, Odoo MRP/MES, Robot / CNC cell hardware, SolveSpace | hard-block for live execution unless the external tool/system is installed and configured | yes |
| odoo-manufacturing-advisor-v2 | manufacturing-operations | manufacturing operations guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | hard-block for live execution unless the external tool/system is installed and configured | yes |
| officecli | office-or-internal | office artifact execution | yes | no | yes | Odoo MRP/MES | available: Office execution skill; V0.3 manufacturing gate not applicable | no |
| officecli-data-dashboard | office-or-internal | office artifact execution | yes | no | yes | CMMS/EAM, Odoo MRP/MES | available: Office execution skill; V0.3 manufacturing gate not applicable | no |
| officecli-docx | office-or-internal | office artifact execution | yes | no | yes | CMMS/EAM, Odoo MRP/MES | available: Office execution skill; V0.3 manufacturing gate not applicable | no |
| officecli-pptx | office-or-internal | office artifact execution | yes | no | yes | CMMS/EAM, Odoo MRP/MES | available: Office execution skill; V0.3 manufacturing gate not applicable | no |
| officecli-xlsx | office-or-internal | office artifact execution | yes | no | yes | CMMS/EAM, Odoo MRP/MES | available: Office execution skill; V0.3 manufacturing gate not applicable | no |
| openscad | parametric-cad | external CAD kernel/tool guidance | yes | no | yes | CMMS/EAM, CadQuery, FreeCAD, Odoo MRP/MES, OpenSCAD, Robot / CNC cell hardware, SolveSpace | hard-block for live execution unless the external tool/system is installed and configured | yes |
| os-09-manufacturing-and-industrial-production | machine-tending-and-production-cell | manufacturing operations guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| parametric-cad | parametric-cad | real parametric STEP generation via MCP | yes | no | yes | OCCT/OpenCascade | pass: CAD generator real gate wrote non-empty Python, STEP, facts JSON, and PNG preview | no |
| pfmea | quality-apqp | quality system method guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| production-scheduling | manufacturing-operations | manufacturing operations guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| robot-09-machine-tending-robot | machine-tending-and-production-cell | manufacturing operations guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| skill-creator | office-or-internal | internal automation helper | yes | no | yes | Odoo MRP/MES | not separately gated in Day 0 map | yes |
| solidworks-3d-to-2d | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | yes | CMMS/EAM, SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-api-safety | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | Odoo MRP/MES, SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-assembly-mates | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-automation | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | yes | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-cnc-fillet-chamfer | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | Odoo MRP/MES, SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-drawing-3d-to-2d | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-expert | solidworks-cad | knowledge guidance | yes | yes | no | CMMS/EAM, Fusion 360, Odoo MRP/MES, Robot / CNC cell hardware, SolidWorks | not separately gated in Day 0 map | yes |
| solidworks-export-review | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-motion-study | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-parametric-parts | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-part-modeling | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | yes | Odoo MRP/MES, SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-session-mcp | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | yes | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-skill-matrix | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | yes | CMMS/EAM, SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-threaded-holes | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solidworks-vibecad-planner | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | no | Odoo MRP/MES, SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |
| solvespace | parametric-cad | external CAD kernel/tool guidance | yes | no | yes | CMMS/EAM, CadQuery, FreeCAD, OCCT/OpenCascade, Odoo MRP/MES, OpenSCAD, Robot / CNC cell hardware, SolveSpace | hard-block for live execution unless the external tool/system is installed and configured | yes |
| spc | quality-apqp | quality system method guidance | yes | no | no | CMMS/EAM, Odoo MRP/MES, Robot / CNC cell hardware | knowledge/review skill: requires real LLM; external-system or CAD-file claims require provided facts or a blocker | yes |
| sw-designer | solidworks-cad | real SolidWorks COM automation and guidance | yes | yes | yes | SolidWorks | pass: SolidWorks matrix real gate covers live COM, 16 MCP tools, Motion, 3D-to-2D, export, threaded holes, cleanup | no |

## Assistant Definitions

| assistant id | source | homepage | skills | fixed MCP | normal user | admin config |
| --- | --- | --- | --- | --- | --- | --- |
| cad-capability-router | builtin | no | solidworks-skill-matrix, solidworks-api-safety, solidworks-automation, parametric-cad | builtin-solidworks-cad, builtin-cad-generator | no | yes |
| commercial-cad-cam-advisor | builtin | yes | solidworks-expert, fusion360-expert, cad-cam-assistant, solidworks-api-safety, sw-designer | builtin-solidworks-cad | yes | yes |
| dashboard-creator | builtin | yes | officecli-data-dashboard | - | yes | no |
| dfm-cnc-reviewer | builtin | yes | dfm-manufacturing-checks, cnc-machining-checks, cnc-operator, solidworks-cnc-fillet-chamfer, solidworks-export-review | builtin-solidworks-cad, builtin-cad-generator | yes | yes |
| excel-creator | builtin | yes | officecli-xlsx | - | yes | no |
| machine-tending-cell-agent | builtin | yes | os-09-manufacturing-and-industrial-production, robot-09-machine-tending-robot, cnc-operator, cad-cam-assistant | - | yes | no |
| maintenance-reliability-agent | builtin | yes | maintenance-engineer, manufacturing-expert | - | yes | no |
| manufacturing-cad-router | builtin | yes | cad-skills, cad-cam-assistant, manufacturing-expert, solidworks-skill-matrix, parametric-cad | builtin-solidworks-cad, builtin-cad-generator | yes | yes |
| manufacturing-ops-planner | builtin | yes | manufacturing-expert, production-scheduling, odoo-manufacturing-advisor-v2 | - | yes | yes |
| parametric-cad-workbench | builtin | yes | freecad, cadquery, openscad, occt, solvespace, parametric-cad | builtin-cad-generator | yes | yes |
| parametric-step-generator | builtin | no | parametric-cad | builtin-cad-generator | no | yes |
| ppt-creator | builtin | yes | officecli-pptx | - | yes | no |
| quality-apqp-agent | builtin | yes | automotivemanufacturing, pfmea, controlplan, msa, spc | - | yes | no |
| solidworks-api-safety | builtin | no | solidworks-api-safety, solidworks-session-mcp | builtin-solidworks-cad | no | yes |
| solidworks-assembly-mates | builtin | no | solidworks-assembly-mates, solidworks-automation, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-cnc-fillet-chamfer | builtin | no | solidworks-cnc-fillet-chamfer, solidworks-part-modeling, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-drawing-3d-to-2d | builtin | no | solidworks-drawing-3d-to-2d, solidworks-3d-to-2d, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-export-review | builtin | no | solidworks-export-review, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-general-automation | builtin | no | solidworks-automation, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-motion-study | builtin | no | solidworks-motion-study, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-parametric-parts | builtin | no | solidworks-parametric-parts, solidworks-part-modeling, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-part-modeling | builtin | no | solidworks-part-modeling, solidworks-automation, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-session-preflight | builtin | no | solidworks-session-mcp, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-threaded-holes | builtin | no | solidworks-threaded-holes, solidworks-automation, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| solidworks-vibecad-planner | builtin | no | solidworks-vibecad-planner, solidworks-api-safety, solidworks-automation | builtin-solidworks-cad | no | yes |
| sw-design-consultant | builtin | no | sw-designer, solidworks-vibecad-planner, solidworks-api-safety | builtin-solidworks-cad | no | yes |
| word-creator | builtin | yes | officecli-docx | - | yes | no |
| bare:632f31d2 | generated | no | - | - | no | no |
| bare:8e1acf31 | generated | no | - | - | no | no |

## MCP And Model Runtime Rules

- The white-label provider was verified as the single runtime provider, but sensitive fields are not recorded here.
- `builtin-solidworks-cad` and `builtin-cad-generator` are registered as builtin MCP servers; they remain globally disabled and are injected when a fixed assistant selects them.
- SolidWorks work only succeeds through a live Windows SolidWorks COM session and verified output files.
- Parametric CAD work only succeeds through real Python plus build123d/OpenCascade execution with STEP, facts JSON, and PNG preview outputs.

## Existing Gate Evidence

- SolidWorks matrix: status `pass`, final zip size `352196` bytes.
- SolidWorks pass gates: static_and_package_candidate, aion_builtin_materialize_mcp_list, mcp_16_tools_real_calls_motion, skill_parametric_parts, skill_drawing_3d_to_2d_sldprt_sldasm_step, skill_export_review_all_formats, skill_threaded_holes_m3_m6_m12, skill_cnc_fillet_chamfer, skill_vibecad_planner_routed_execution, skill_api_safety_sw_designer_rules, aion_dialogue_layer_skill_group_audit.
- CAD generator artifacts: {"py": {"path": "C:\\Users\\Vision\\AppData\\Local\\XingluoWanzhiValidation-20260703-r5\\cad-generator-real-gate\\xlwz_spiral_tube_gate_r5.py", "size": 4856}, "step": {"path": "C:\\Users\\Vision\\AppData\\Local\\XingluoWanzhiValidation-20260703-r5\\cad-generator-real-gate\\xlwz_spiral_tube_gate_r5.step", "size": 790391}, "facts.json": {"path": "C:\\Users\\Vision\\AppData\\Local\\XingluoWanzhiValidation-20260703-r5\\cad-generator-real-gate\\xlwz_spiral_tube_gate_r5.facts.json", "size": 708}, "png": {"path": "C:\\Users\\Vision\\AppData\\Local\\XingluoWanzhiValidation-20260703-r5\\cad-generator-real-gate\\xlwz_spiral_tube_gate_r5.png", "size": 96285}}.

## Current Boundary

- The product currently has assistant, skill, MCP, provider, and conversation capability. It is not yet a project-centered manufacturing workspace.
- Quality, maintenance, scheduling, Odoo, Fusion 360, FreeCAD, OpenSCAD, and SolveSpace entries are mostly knowledge/advisory or external-tool routes. Live execution must hard-block until the real dependency is configured.
- Unified project files, evidence, reports, BOM, routings, task state, and replay gates are not yet first-class product objects.
