# V0.4 Validation Report

Final status: pass.

Primary evidence:

- `outputs/xlwz-v0.4/manufacturing-v0.4-validation.json`
- `outputs/xlwz-v0.4/install-validation.json`
- `outputs/xlwz-v0.4/solidworks-matrix-gate.json`
- `outputs/xlwz-v0.4/installed-cad-generator-gate.json`
- `out/XingluoWanzhi-2.1.27-windows-x64.exe`

Final installer SHA256:

`2FA16F25050F0EA24C0ADC7BF3116369820F76CA3EA70C91E44740EE56ED8DE9`

The Windows installer was rebuilt with the local CAD-enabled `aioncore.exe`, installed into an isolated current-user smoke directory, and launched with a fresh user data directory. The final report records the installer hash, installed path, provider presence, builtin MCP resources, business/CAD agent materialization, corrected zh-CN/zh-TW manufacturing UI text, real CAD Generator outputs, SolidWorks matrix pass status, and white-label model smoke results.

Mac packaging remains intentionally out of scope for this phase.
