# GB Template Configuration

The default drawing standard is GB/metric. Missing GB resources are hard
failures.

## Environment Variables

- `SW3D2D_DRAWING_TEMPLATE`: path to a real SolidWorks drawing template
  (`.drwdot`).
- `SW3D2D_SHEET_FORMAT`: path to a real GB sheet format (`.slddrt`), for example
  `C:\ProgramData\SOLIDWORKS\SOLIDWORKS 2025\lang\Chinese-Simplified\sheetformat\a3 - gb.slddrt`.

## Resolution Order

Drawing template:

1. `--drawing-template`
2. `SW3D2D_DRAWING_TEMPLATE`
3. SolidWorks user preference resolved by upstream `find_template(sw, "drawing")`
4. Fail

GB sheet format:

1. `--sheet-format`
2. `SW3D2D_SHEET_FORMAT`
3. Auto-detected `* - gb.slddrt` under SolidWorks ProgramData/Public roots
4. Fail

The script may use a normal drawing document template plus a GB sheet format.
It must not silently use non-GB sheet formats.

## Check

```powershell
python C:\Users\Vision\.codex\skills\solidworks-3d-to-2d\scripts\preflight.py `
  --report C:\temp\sw3d2d_preflight.json
```
