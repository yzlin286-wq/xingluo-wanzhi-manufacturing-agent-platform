from __future__ import annotations

import argparse
import importlib.util
import os
import platform
import subprocess
import sys
from pathlib import Path

from sw3d2d_common import (
    CODEX_HOME,
    SKILLS_ROOT,
    SW_DESIGNER_SKILL,
    UPSTREAM_SKILL,
    HardFailure,
    ensure_upstream_on_path,
    resolve_drawing_template,
    resolve_sheet_format,
    skill_resolution_report,
    write_json,
)


def module_available(name: str) -> bool:
    return importlib.util.find_spec(name) is not None


def solidworks_com_registered() -> bool:
    if os.name != "nt":
        return False
    try:
        import winreg

        winreg.QueryValue(winreg.HKEY_CLASSES_ROOT, r"SldWorks.Application\CLSID")
        return True
    except Exception:
        return False


def solidworks_processes() -> list[dict[str, str]]:
    if os.name != "nt":
        return []
    try:
        result = subprocess.run(
            ["powershell", "-NoProfile", "-Command",
             "Get-Process SLDWORKS -ErrorAction SilentlyContinue | "
             "Select-Object Id,ProcessName,MainWindowTitle | ConvertTo-Json"],
            check=False,
            capture_output=True,
            text=True,
            timeout=10,
        )
    except Exception:
        return []
    text = result.stdout.strip()
    if not text:
        return []
    try:
        import json

        payload = json.loads(text)
        if isinstance(payload, dict):
            payload = [payload]
        return [
            {
                "id": str(item.get("Id", "")),
                "process_name": str(item.get("ProcessName", "")),
                "window": str(item.get("MainWindowTitle", "")),
            }
            for item in payload
        ]
    except Exception:
        return [{"raw": text}]


def connect_solidworks_for_check() -> object:
    ensure_upstream_on_path()
    from sw_connect import connect_solidworks

    sw, _model = connect_solidworks()
    try:
        sw.UserControl = True
    except Exception:
        pass
    return sw


def run_preflight(args: argparse.Namespace) -> dict:
    checks: dict[str, object] = {
        "codex_home": str(CODEX_HOME),
        "skills_root": str(SKILLS_ROOT),
        "platform": platform.platform(),
        "is_windows": os.name == "nt",
        "python": sys.executable,
        "python_version": sys.version,
        "skill_resolution": skill_resolution_report(),
        "modules": {
            "win32com": module_available("win32com"),
            "pythoncom": module_available("pythoncom"),
            "comtypes": module_available("comtypes"),
            "mcp": module_available("mcp"),
        },
        "skills": {
            "solidworks_automation": UPSTREAM_SKILL.is_dir()
            and (UPSTREAM_SKILL / "scripts").is_dir(),
            "sw_designer": SW_DESIGNER_SKILL.is_dir(),
        },
        "solidworks_com_registered": solidworks_com_registered(),
        "solidworks_processes": solidworks_processes(),
    }

    failures: list[str] = []
    if not checks["is_windows"]:
        failures.append("This skill requires Windows.")
    for name, ok in checks["modules"].items():
        if name != "mcp" and not ok:
            failures.append(f"Missing Python module: {name}")
    if not checks["skills"]["solidworks_automation"]:
        failures.append(
            f"Missing or incomplete upstream skill: {UPSTREAM_SKILL}. "
            "Set SW3D2D_SKILLS_ROOT or SOLIDWORKS_AUTOMATION_SKILL_DIR."
        )
    if not checks["solidworks_com_registered"]:
        failures.append("SolidWorks COM ProgID is not registered.")

    sw = None
    if not args.skip_live_connection and not failures:
        try:
            sw = connect_solidworks_for_check()
            checks["live_connection"] = True
        except Exception as exc:
            checks["live_connection"] = False
            failures.append(f"Live SolidWorks connection failed: {exc}")
    else:
        checks["live_connection"] = None

    if not failures:
        try:
            drawing_template = resolve_drawing_template(
                sw,
                explicit=args.drawing_template,
            )
            checks["drawing_template"] = str(drawing_template)
        except Exception as exc:
            checks["drawing_template_error"] = str(exc)
            failures.append(str(exc))
        try:
            sheet_format = resolve_sheet_format(
                explicit=args.sheet_format,
                paper_size=args.paper_size,
            )
            checks["sheet_format"] = str(sheet_format)
        except Exception as exc:
            checks["sheet_format_error"] = str(exc)
            failures.append(str(exc))

    status = "pass" if not failures else "fail"
    report = {"status": status, "checks": checks, "failures": failures}
    if args.report:
        write_json(args.report, report)
    if failures:
        raise HardFailure("; ".join(failures))
    return report


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Preflight for the solidworks-3d-to-2d skill."
    )
    parser.add_argument("--drawing-template", help="Explicit .drwdot path.")
    parser.add_argument("--sheet-format", help="Explicit GB .slddrt path.")
    parser.add_argument("--paper-size", default="a3", help="Preferred GB paper size.")
    parser.add_argument("--skip-live-connection", action="store_true")
    parser.add_argument("--report", help="Optional JSON report path.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    report = run_preflight(args)
    print(f"solidworks-3d-to-2d preflight: {report['status']}")
    if args.report:
        print(f"report: {Path(args.report).resolve()}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except HardFailure as exc:
        print(f"preflight failed: {exc}", file=sys.stderr)
        raise SystemExit(2)
