---
name: solidworks-skill-matrix
description: "SolidWorks skill matrix index for AION built-in agents. Use when the user asks for SolidWorks/SW/SolarWord skill routing, capability selection, AION built-in SolidWorks skills, source audit, MCP setup, no-fallback CAD execution rules, or choosing the right specialized SolidWorks skill for modeling, assemblies, drawings, export, review, Motion, threaded holes, CNC fillets/chamfers, VibeCAD planning, or API safety."
---

# SolidWorks Skill Matrix

## Purpose

Route SolidWorks requests to the narrowest mature built-in skill. This is an
index skill; do not use it to bypass the specialist skills or the real
SolidWorks validation path.

## Matrix

| Need | Use |
|---|---|
| Environment, MCP, live COM, cleanup | `$solidworks-session-mcp` |
| General part modeling | `$solidworks-part-modeling` |
| Reusable parameterized families | `$solidworks-parametric-parts` |
| Assemblies and mates | `$solidworks-assembly-mates` |
| 3D model to GB/metric drawing | `$solidworks-drawing-3d-to-2d` |
| STEP/STL/IGES/PDF/DXF export and preview review | `$solidworks-export-review` |
| Motion Study and motors | `$solidworks-motion-study` |
| Tapped/threaded holes | `$solidworks-threaded-holes` |
| CNC fillets, chamfers, pockets | `$solidworks-cnc-fillet-chamfer` |
| Natural language to design plan | `$solidworks-vibecad-planner` |
| New/uncertain COM API usage | `$solidworks-api-safety` |
| Design judgement and manufacturability | `$sw-designer` |

## Non-Fallback Rule

Every execution path must end in real SolidWorks state or a hard failure. Do not
replace SolidWorks with generated code, SVGs, static screenshots, mock reports,
or a deterministic parser. Plans and source audits are useful, but they are not
CAD execution.

## References

- `references/matrix.json`: machine-readable matrix for AION developers.
- `references/source-map.md`: upstream source audit and maturity decisions.
- `references/aion-mcp.template.json`: MCP import template for the real Python MCP server.
