---
name: solidworks-cad
description: Use for real SolidWorks automation through the built-in aionui-solidworks-cad MCP server.
---

# SolidWorks CAD

Use this skill when the user needs to inspect, modify, draw, dimension, screenshot,
or export a real SolidWorks part, assembly, or drawing.

## Required Tools

- `solidworks_status`: verify Windows, SolidWorks COM, and the active document.
- `solidworks_execute`: run C# statements with `swApp` and `swModel` already bound.
- `solidworks_screenshot`: save a real viewport bitmap.
- `solidworks_export_drawing`: export the active drawing as PDF, DXF, or PNG.

## Non-Negotiables

- Do not fabricate CAD files, drawings, screenshots, or exports.
- SolidWorks must be open on Windows before any operation can succeed.
- Uploaded `.SLDASM` files are not enough by themselves. Assemblies require all
  referenced parts to be available on the local SolidWorks machine.
- Use millimeters when talking to users, but convert to meters at the SolidWorks
  API boundary when writing model dimensions.
- After a drawing or model mutation, rebuild, screenshot, inspect the image, and
  repair visible issues before claiming completion.

## Drawing Workflow

1. Run `solidworks_status`.
2. If there is no active document, ask the user to open the assembly, part, or
   drawing locally.
3. Inspect document type, path, referenced files, template paths, and bounding box.
4. Create or update drawing views using the local drawing template.
5. Add or reposition dimensions only after checking view extents.
6. Capture a screenshot and inspect it.
7. Export PDF/DXF/PNG only from an active drawing.

