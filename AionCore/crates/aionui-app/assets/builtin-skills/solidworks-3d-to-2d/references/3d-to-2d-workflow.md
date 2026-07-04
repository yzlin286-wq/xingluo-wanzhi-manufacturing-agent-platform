# 3D to 2D Workflow

Use `scripts/convert_3d_to_2d.py` for production conversions.

## Inputs

- Supported real 3D inputs: `.SLDPRT`, `.SLDASM`, `.STEP`, `.STP`, `.IGES`,
  `.IGS`.
- Unsupported inputs must fail.
- Imported neutral files are saved as a verified intermediate `.SLDPRT` in the
  output directory before drawing views are created.

## Required Flow

1. Run preflight and resolve the GB sheet format.
2. Snapshot open SolidWorks documents.
3. Connect to SolidWorks, set `UserControl = True`, and open the input model.
4. Force rebuild and export 3D preview views with `sw_review.run_review`.
5. Create a drawing from a real `.drwdot` template.
6. Apply the GB sheet format.
7. Create the requested model views.
8. Save `.SLDDRW` and export requested `.PDF`, `.DXF`, or `.DWG`.
9. Export a drawing BMP preview and inspect it for blank output.
10. Write `conversion_report.json`.
11. Close job-owned documents only.

## Command

```powershell
python C:\Users\Vision\.codex\skills\solidworks-3d-to-2d\scripts\convert_3d_to_2d.py `
  --input C:\work\model.SLDPRT `
  --output-dir C:\work\out `
  --standard gb `
  --exports slddrw,pdf,dxf `
  --views front,top,right,isometric `
  --fail-on-warn
```

## Report Contract

`conversion_report.json` must include:

- `status`: `pass` only after all required writes and validation checks pass.
- `resources`: drawing template and GB sheet format paths.
- `source_model`: opened model and drawing-view source path.
- `model_review`: upstream review report paths and evaluation.
- `drawing_views`: requested and created views.
- `outputs`: non-empty output file info and drawing preview inspection.
- `cleanup`: job-owned close results.
- `open_documents_before` and `open_documents_after`.
