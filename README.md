# 星罗万智-制造业智能体平台

Public source snapshot for **Xingluo Wanzhi Manufacturing Agent Platform**.

This repository packages the current Windows-focused white-label development snapshot as a public audit and distribution repository. It contains the current `AionUI` desktop source snapshot, the current `AionCore` backend source snapshot, lightweight validation evidence, and GitHub Release metadata for the Windows installer.

## Repository Layout

- `AionUI/` - desktop application source snapshot for the Xingluo Wanzhi white-label build.
- `AionCore/` - backend source snapshot with built-in office, manufacturing, CAD, and SolidWorks agent assets.
- `release/` - release notes, installer hash, manifest, and lightweight validation evidence.

## Windows Installer

The Windows installer is distributed as a GitHub Release asset instead of a Git file because it is about 290 MB.

- Release tag: `v0.4.0`
- Installer: `XingluoWanzhi-2.1.27-windows-x64.exe`
- SHA256: `D427C88389843C105F82C1B24E7E0A359283EA60C57CA415BCA6E84564D9D0F4`

After the Release is published, download it from:

https://github.com/yzlin286-wq/xingluo-wanzhi-manufacturing-agent-platform/releases/tag/v0.4.0

## Build Notes

This snapshot intentionally does not include local provider secrets, local API configuration files, build caches, Electron output directories, Rust `target/`, or bundled runtime binaries. Build-time provider injection must be supplied locally and must not be committed.

Windows packaging uses the local CAD-enabled backend binary during build, then distributes the final installer through GitHub Releases.

## Validation Evidence

Lightweight validation evidence is stored in `release/evidence/`, including:

- manufacturing application validation reports
- installed-app validation reports
- SolidWorks matrix gate report
- CAD generator facts, STEP, and preview evidence

The full raw debug output is intentionally excluded from Git because it is large and contains transient local runtime artifacts.

## License

The upstream `AionUI` and `AionCore` source trees retain their original Apache-2.0 license files. Additional Xingluo Wanzhi white-label materials and generated validation metadata are included for this public snapshot.
