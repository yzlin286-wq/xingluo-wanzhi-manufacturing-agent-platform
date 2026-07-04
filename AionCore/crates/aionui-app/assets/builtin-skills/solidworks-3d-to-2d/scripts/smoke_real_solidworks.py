from __future__ import annotations

import argparse
import subprocess
import sys
from datetime import datetime
from pathlib import Path

from sw3d2d_common import (
    HardFailure,
    assert_nonempty_file,
    close_job_documents,
    document_summary,
    ensure_upstream_on_path,
    expand_path,
    list_open_documents,
    resolve_sheet_format,
    write_json,
)


def create_smoke_part(output_dir: Path) -> Path:
    ensure_upstream_on_path()
    from sw_connect import connect_solidworks, find_template, get_com_member, mm, save_document
    from sw_part import extrude_boss, sketch, sketch_rectangle
    from sw_preflight import import_com_dependencies

    pythoncom, _client, _variant = import_com_dependencies(allow_install=False)
    pythoncom.CoInitialize()
    sw = None
    job_titles: list[str] = []
    job_paths: list[str] = []
    try:
        sw, _active = connect_solidworks()
        try:
            sw.UserControl = True
        except Exception:
            pass
        before = list_open_documents(sw)
        template = find_template(sw, "part")
        model = sw.NewDocument(template, 0, 0, 0)
        if model is None:
            raise HardFailure("Failed to create smoke part document.")
        title = document_summary(model)["title"]
        job_titles.append(title)

        with sketch(model, "Front Plane") as sketch_name:
            sketch_rectangle(model, 0, 0, mm(80), mm(50))
        feature = extrude_boss(model, sketch_name, mm(12))
        if feature is None:
            raise HardFailure("Smoke part extrusion returned None.")
        get_com_member(model, "ForceRebuild3", False)
        part_path = output_dir / "smoke_plate.SLDPRT"
        if not save_document(model, str(part_path)):
            raise HardFailure(f"Failed to save smoke part: {part_path}")
        saved_title = document_summary(model)["title"]
        if saved_title and saved_title not in job_titles:
            job_titles.append(saved_title)
        job_paths.append(str(part_path))
        assert_nonempty_file(part_path, "smoke source part")
        report = {
            "status": "pass",
            "part": str(part_path),
            "template": template,
            "open_documents_before": before,
            "created_document": document_summary(model),
        }
        write_json(output_dir / "smoke_part_report.json", report)
        return part_path
    finally:
        if sw is not None:
            cleanup = close_job_documents(sw, job_titles, job_paths)
            write_json(output_dir / "smoke_part_cleanup.json", cleanup)
        pythoncom.CoUninitialize()


def run_conversion(part_path: Path, output_dir: Path, args: argparse.Namespace) -> Path:
    script_path = Path(__file__).with_name("convert_3d_to_2d.py")
    sheet_format = args.sheet_format or str(resolve_sheet_format(paper_size=args.paper_size))
    cmd = [
        sys.executable,
        str(script_path),
        "--input",
        str(part_path),
        "--output-dir",
        str(output_dir / "conversion"),
        "--standard",
        "gb",
        "--exports",
        "slddrw,pdf,dxf",
        "--views",
        "front,top,right,isometric",
        "--sheet-format",
        sheet_format,
        "--paper-size",
        args.paper_size,
        "--basename",
        "smoke_plate_drawing",
        "--fail-on-warn",
    ]
    if args.drawing_template:
        cmd.extend(["--drawing-template", args.drawing_template])
    result = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if result.returncode != 0:
        raise HardFailure(
            "Smoke conversion failed.\nSTDOUT:\n"
            f"{result.stdout}\nSTDERR:\n{result.stderr}"
        )
    return output_dir / "conversion" / "conversion_report.json"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run a real SolidWorks smoke test.")
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--drawing-template")
    parser.add_argument("--sheet-format")
    parser.add_argument("--paper-size", default="a3")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    output_dir = expand_path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    started_at = datetime.now().isoformat(timespec="seconds")
    summary_path = output_dir / "smoke_summary.json"
    try:
        part_path = create_smoke_part(output_dir)
        conversion_report = run_conversion(part_path, output_dir, args)
        summary = {
            "status": "pass",
            "started_at": started_at,
            "source_part": str(part_path),
            "conversion_report": str(conversion_report),
        }
        write_json(summary_path, summary)
        print(f"smoke summary: {summary_path}")
        return 0
    except HardFailure as exc:
        summary = {"status": "fail", "started_at": started_at, "error": str(exc)}
        write_json(summary_path, summary)
        print(f"smoke failed: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
