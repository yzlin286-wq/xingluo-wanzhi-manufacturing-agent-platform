# solidworks runtime

Schema: `solidworks-runtime.schema.json`

## Scope

- solidworks-session-preflight
- solidworks-general-automation
- solidworks-part-modeling
- solidworks-parametric-parts
- solidworks-assembly-mates
- solidworks-drawing-3d-to-2d
- solidworks-export-review
- solidworks-motion-study
- solidworks-threaded-holes
- solidworks-cnc-fillet-chamfer
- solidworks-vibecad-planner
- solidworks-api-safety
- sw-design-consultant

## Evidence Sources

- https://help.solidworks.com/2026/english/api/sldworksapiprogguide/Welcome.htm
- https://www.codestack.net/solidworks-tools/

## Runtime Rule

This adapter is optional at install time and explicit at runtime. If it is not configured or if evidence is incomplete, agents must return `blocked` or `missing`, not a simulated success.

## Acceptance

- SolidWorks COM preflight must show COM availability, version, and open-document count.
- Target files must exist before mutation; output paths must be writable.
- Each completed run needs exported files, screenshots/previews or review reports, and cleanup evidence.
- If COM or type library is unavailable, return `solidworks_com_unavailable`.
