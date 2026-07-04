# Admin Dependency Checklist

- White-label provider local resource must exist outside tracked files.
- CAD generator requires Python, build123d, OpenCascade, and preview dependencies.
- SolidWorks automation requires Windows, a running SolidWorks COM session, and complete SLDASM references.
- ERP/MES/PDM/PLM/Odoo/Fusion/CMMS integrations are blocked unless explicitly configured and verified.
- Windows packaging must use the local CAD-enabled aioncore.exe; do not download official release backends over it.
