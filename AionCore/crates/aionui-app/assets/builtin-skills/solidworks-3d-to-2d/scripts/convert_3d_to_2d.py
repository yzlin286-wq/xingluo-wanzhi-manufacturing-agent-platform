from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

from sw3d2d_common import (
    HardFailure,
    assert_nonempty_file,
    close_job_documents,
    doc_key,
    document_summary,
    ensure_upstream_on_path,
    expand_path,
    file_info,
    get_com_member,
    list_open_documents,
    resolve_drawing_template,
    resolve_sheet_format,
    write_json,
)


VALID_EXPORTS = {"slddrw", "pdf", "dxf", "dwg"}
VIEW_MAP = {
    "front": ("*Front", 0.12, 0.19),
    "top": ("*Top", 0.12, 0.09),
    "right": ("*Right", 0.24, 0.19),
    "left": ("*Left", 0.24, 0.19),
    "isometric": ("SW3D2D_ISO", 0.25, 0.08),
}
STANDARD_TRIPLE = {"front", "top", "right"}
SOLIDWORKS_3D_EXTS = {".sldprt", ".sldasm"}
IMPORT_3D_EXTS = {".step", ".stp", ".iges", ".igs"}


def parse_csv(value: str) -> list[str]:
    return [item.strip().lower() for item in value.split(",") if item.strip()]


def activate_document(sw: Any, title: str) -> None:
    try:
        sw.ActivateDoc3(title, False, 0, 0)
    except Exception:
        try:
            sw.ActivateDoc2(title, False, 0)
        except Exception:
            pass


def save_drawing_preview(drawing: Any, output_path: Path) -> dict[str, Any]:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        drawing.ViewZoomtofit2()
        drawing.GraphicsRedraw2()
    except Exception:
        pass
    ok = drawing.SaveBMP(str(output_path), 1600, 1000)
    if not ok:
        raise HardFailure(f"Drawing preview export failed: {output_path}")
    info = inspect_bmp_line_art(output_path)
    if info["likely_blank"]:
        raise HardFailure(f"Drawing preview is likely blank: {output_path}")
    return info


def inspect_bmp_line_art(path: Path) -> dict[str, Any]:
    data = path.read_bytes()
    if len(data) < 54 or data[:2] != b"BM":
        raise HardFailure(f"Drawing preview is not a BMP file: {path}")
    offset = int.from_bytes(data[10:14], "little")
    width = abs(int.from_bytes(data[18:22], "little", signed=True))
    height = abs(int.from_bytes(data[22:26], "little", signed=True))
    payload = data[offset:]
    stride = max(1, len(payload) // 500000)
    sample = payload[::stride]
    nonwhite = sum(1 for item in sample if item < 245)
    nonwhite_ratio = nonwhite / len(sample) if sample else 0.0
    return {
        "path": str(path),
        "exists": path.exists(),
        "size_bytes": path.stat().st_size if path.exists() else 0,
        "width": width,
        "height": height,
        "sample_stride": stride,
        "sample_size": len(sample),
        "nonwhite_sample_ratio": nonwhite_ratio,
        "likely_blank": nonwhite_ratio < 0.001,
    }


def save_intermediate_if_needed(model: Any, input_path: Path, output_dir: Path) -> Path:
    ensure_upstream_on_path()
    from sw_connect import get_com_member, save_document

    ext = input_path.suffix.lower()
    current_path = str(get_com_member(model, "GetPathName") or "")
    if ext in SOLIDWORKS_3D_EXTS and current_path:
        return input_path
    if ext not in IMPORT_3D_EXTS:
        raise HardFailure(
            f"Unsupported 3D input extension: {input_path.suffix}. "
            "Use SLDPRT, SLDASM, STEP, STP, IGES, or IGS."
        )
    intermediate = output_dir / f"{input_path.stem}_imported.SLDPRT"
    if not save_document(model, str(intermediate)):
        raise HardFailure(f"Failed to save imported model: {intermediate}")
    assert_nonempty_file(intermediate, "intermediate SolidWorks model")
    return intermediate


def prepare_named_isometric_view(model: Any, view_name: str = "SW3D2D_ISO") -> None:
    get_com_member(model, "ShowNamedView2", "", 7)
    get_com_member(model, "ViewZoomtofit2")
    get_com_member(model, "NameView", view_name)
    get_com_member(model, "Save")
    saved_path = str(get_com_member(model, "GetPathName") or "")
    if saved_path:
        assert_nonempty_file(saved_path, f"model with named view {view_name}")


def open_model_document(sw: Any, input_path: Path, silent: bool = False) -> Any:
    ext = input_path.suffix.lower()
    if ext in IMPORT_3D_EXTS:
        result = sw.LoadFile4(str(input_path), "", None, 0)
        if isinstance(result, tuple):
            model = result[0] if result else None
            errors = result[1] if len(result) > 1 else None
        else:
            model = result
            errors = None
        if model is None:
            raise HardFailure(f"SolidWorks LoadFile4 failed for {input_path}; errors={errors}")
        return model
    type_map = {
        ".sldprt": 1,
        ".sldasm": 2,
    }
    doc_type = type_map.get(ext)
    if doc_type is None:
        raise HardFailure(
            f"Unsupported 3D input extension: {input_path.suffix}. "
            "Use SLDPRT, SLDASM, STEP, STP, IGES, or IGS."
        )
    options = 1 if silent else 0
    # Current SolidWorks 2025 makepy wrappers reject explicit VARIANT byrefs here.
    result = sw.OpenDoc6(str(input_path), doc_type, options, "", 0, 0)
    if isinstance(result, tuple):
        model = result[0] if result else None
        errors = result[1] if len(result) > 1 else None
        warnings = result[2] if len(result) > 2 else None
        if model is None:
            raise HardFailure(
                f"SolidWorks OpenDoc6 failed for {input_path}; "
                f"errors={errors}, warnings={warnings}"
            )
        return model
    model = result
    if model is None:
        raise HardFailure(f"SolidWorks OpenDoc6 returned None for: {input_path}")
    return model


def add_requested_views(drawing: Any, model_path: Path, views: list[str]) -> list[dict[str, Any]]:
    ensure_upstream_on_path()
    from sw_drawing import get_all_views

    created: list[dict[str, Any]] = []
    requested = set(views)
    unknown = sorted(requested - set(VIEW_MAP))
    if unknown:
        raise HardFailure(f"Unsupported view(s): {', '.join(unknown)}")

    if requested & STANDARD_TRIPLE:
        ok = drawing.Create3rdAngleViews2(str(model_path))
        if not ok:
            raise HardFailure("SolidWorks did not create standard third-angle views.")
        for name in ["front", "top", "right"]:
            if name in requested:
                created.append({"requested": name, "solidworks_api": "Create3rdAngleViews2"})

    for view_name in [item for item in views if item not in STANDARD_TRIPLE]:
        sw_view_name, x, y = VIEW_MAP[view_name]
        view = drawing.CreateDrawViewFromModelView3(str(model_path), sw_view_name, x, y, 0)
        if view is None:
            raise HardFailure(f"SolidWorks did not create requested view: {view_name}")
        created.append({"requested": view_name, "solidworks_view": sw_view_name})
    try:
        all_views = get_all_views(drawing)
    except Exception as exc:
        all_views = [{"warning": f"could not enumerate views: {exc}"}]
    if len(created) < len(views):
        raise HardFailure("Not all requested drawing views were created.")
    return [{"created": created, "all_views": all_views}]


def apply_sheet_format(drawing: Any, sheet_format: Path) -> None:
    sheet = get_com_member(drawing, "GetCurrentSheet")
    get_com_member(sheet, "SetTemplateName", str(sheet_format))
    try:
        get_com_member(sheet, "ReloadTemplate", True)
    except Exception:
        pass
    actual = str(get_com_member(sheet, "GetTemplateName") or "")
    if actual.lower() != str(sheet_format).lower():
        raise HardFailure(f"Failed to apply GB sheet format: {sheet_format}")


def save_as_with_extension(model: Any, output_path: Path, label: str) -> None:
    ensure_upstream_on_path()
    from sw_connect import create_empty_dispatch_variant
    from sw_preflight import import_com_dependencies

    pythoncom, _client, variant = import_com_dependencies(allow_install=False)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    errors = variant(pythoncom.VT_BYREF | pythoncom.VT_I4, 0)
    warnings = variant(pythoncom.VT_BYREF | pythoncom.VT_I4, 0)
    result = model.Extension.SaveAs(
        str(output_path),
        0,
        1,
        create_empty_dispatch_variant(),
        errors,
        warnings,
    )
    success = result[0] if isinstance(result, tuple) else result
    if not success:
        raise HardFailure(f"Failed to export {label}: {output_path}; result={result}")
    assert_nonempty_file(output_path, f"{label} output")


def export_drawing(drawing: Any, output_dir: Path, base_name: str, exports: list[str]) -> dict[str, Any]:
    ensure_upstream_on_path()
    from sw_connect import save_document

    outputs: dict[str, Any] = {}
    drawing_path = output_dir / f"{base_name}.SLDDRW"
    if "slddrw" in exports:
        if not save_document(drawing, str(drawing_path)):
            raise HardFailure(f"Failed to save drawing: {drawing_path}")
        outputs["slddrw"] = assert_nonempty_file(drawing_path, "SLDDRW output")

    if "pdf" in exports:
        pdf_path = output_dir / f"{base_name}.pdf"
        save_as_with_extension(drawing, pdf_path, "PDF")
        outputs["pdf"] = assert_nonempty_file(pdf_path, "PDF output")

    for ext in ("dxf", "dwg"):
        if ext in exports:
            cad_path = output_dir / f"{base_name}.{ext}"
            save_as_with_extension(drawing, cad_path, ext.upper())
            outputs[ext] = assert_nonempty_file(cad_path, f"{ext.upper()} output")
    return outputs


def convert(args: argparse.Namespace) -> dict[str, Any]:
    ensure_upstream_on_path()
    from sw_connect import connect_solidworks, get_com_member, new_document
    from sw_review import run_review
    from sw_preflight import import_com_dependencies

    pythoncom, _client, _variant = import_com_dependencies(allow_install=False)
    pythoncom.CoInitialize()

    input_path = expand_path(args.input)
    output_dir = expand_path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    report_path = output_dir / "conversion_report.json"
    if not input_path.is_file():
        raise HardFailure(f"Input 3D file does not exist: {input_path}")
    if args.standard.lower() != "gb":
        raise HardFailure("Only --standard gb is supported by this skill.")

    exports = parse_csv(args.exports)
    invalid_exports = sorted(set(exports) - VALID_EXPORTS)
    if invalid_exports:
        raise HardFailure(f"Unsupported export(s): {', '.join(invalid_exports)}")
    views = parse_csv(args.views)
    if not views:
        raise HardFailure("At least one drawing view is required.")

    sw = None
    job_titles: list[str] = []
    job_paths: list[str] = []
    report: dict[str, Any] = {
        "status": "running",
        "input": str(input_path),
        "output_dir": str(output_dir),
        "standard": args.standard.lower(),
        "requested_exports": exports,
        "requested_views": views,
    }

    try:
        sw, _active = connect_solidworks()
        try:
            sw.UserControl = True
        except Exception:
            pass
        before_docs = list_open_documents(sw)
        before_keys = {doc_key(item) for item in before_docs}
        report["open_documents_before"] = before_docs

        drawing_template = resolve_drawing_template(sw, explicit=args.drawing_template)
        sheet_format = resolve_sheet_format(
            explicit=args.sheet_format,
            paper_size=args.paper_size,
        )
        report["resources"] = {
            "drawing_template": str(drawing_template),
            "sheet_format": str(sheet_format),
        }

        model = open_model_document(sw, input_path, silent=args.silent_open)
        model_summary = document_summary(model)
        if doc_key(model_summary) not in before_keys:
            job_titles.append(model_summary["title"])
            if model_summary.get("path"):
                job_paths.append(model_summary["path"])
        source_model_path = save_intermediate_if_needed(model, input_path, output_dir)
        if str(source_model_path).lower().startswith(str(output_dir).lower()):
            job_paths.append(str(source_model_path))
        if "isometric" in views:
            prepare_named_isometric_view(model)
        report["source_model"] = document_summary(model)
        report["source_model"]["drawing_view_path"] = str(source_model_path)

        get_com_member(model, "ForceRebuild3", False)
        get_com_member(model, "ViewZoomtofit2")
        review_dir = output_dir / "model_review"
        review_report, review_report_path = run_review(
            model,
            output_dir=review_dir,
            basename=input_path.stem,
            views=views,
            expected_outputs=[str(source_model_path)],
        )
        report["model_review"] = {
            "report_path": str(review_report_path),
            "summary_path": review_report.get("summary_path"),
            "evaluation": review_report.get("evaluation"),
        }

        drawing_model = new_document(sw, "drawing", template_path=str(drawing_template))
        drawing_summary = document_summary(drawing_model)
        job_titles.append(drawing_summary["title"])
        apply_sheet_format(drawing_model, sheet_format)

        view_info = add_requested_views(drawing_model, source_model_path, views)
        report["drawing_views"] = view_info
        try:
            get_com_member(drawing_model, "ForceRebuild3", False)
        except Exception:
            pass

        base_name = args.basename or f"{input_path.stem}_drawing"
        outputs = export_drawing(drawing_model, output_dir, base_name, exports)
        drawing_path = output_dir / f"{base_name}.SLDDRW"
        job_paths.append(str(drawing_path))
        final_drawing_title = document_summary(drawing_model)["title"]
        if final_drawing_title:
            job_titles.append(final_drawing_title)
        final_model_title = document_summary(model)["title"]
        if final_model_title:
            job_titles.append(final_model_title)
        preview_path = output_dir / f"{base_name}_drawing_preview.bmp"
        drawing_preview = save_drawing_preview(drawing_model, preview_path)
        outputs["drawing_preview"] = drawing_preview
        report["outputs"] = outputs

        status = "pass"
        issues: list[str] = []
        evaluation = review_report.get("evaluation") or {}
        if evaluation.get("status") == "fail":
            status = "fail"
            issues.append("model review failed")
        elif args.fail_on_warn and evaluation.get("status") == "warn":
            status = "fail"
            issues.append("model review warned and --fail-on-warn was set")

        report["status"] = status
        report["issues"] = issues
        if status != "pass":
            raise HardFailure("; ".join(issues))
        return report
    finally:
        if sw is not None:
            if args.keep_open:
                report["cleanup"] = {"skipped": True, "job_owned_titles": job_titles}
            else:
                report["cleanup"] = close_job_documents(sw, job_titles, job_paths)
            report["open_documents_after"] = list_open_documents(sw)
        write_json(report_path, report)
        pythoncom.CoUninitialize()
        print(f"conversion report: {report_path}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Convert a real SolidWorks 3D model to GB/metric 2D drawing outputs."
    )
    parser.add_argument("--input", required=True, help="Input SLDPRT/SLDASM/STEP/STP/IGES/IGS.")
    parser.add_argument("--output-dir", required=True, help="Output directory.")
    parser.add_argument("--standard", default="gb", help="Only gb is supported.")
    parser.add_argument("--exports", default="slddrw,pdf,dxf")
    parser.add_argument("--views", default="front,top,right,isometric")
    parser.add_argument("--drawing-template", help="Explicit .drwdot path.")
    parser.add_argument("--sheet-format", help="Explicit GB .slddrt path.")
    parser.add_argument("--paper-size", default="a3")
    parser.add_argument("--basename", help="Output file basename.")
    parser.add_argument("--silent-open", action="store_true")
    parser.add_argument("--fail-on-warn", action="store_true")
    parser.add_argument("--keep-open", action="store_true", help="Do not close job-owned documents.")
    return parser.parse_args()


def main() -> int:
    report = convert(parse_args())
    print(f"solidworks-3d-to-2d conversion: {report['status']}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except HardFailure as exc:
        print(f"conversion failed: {exc}", file=sys.stderr)
        raise SystemExit(2)
