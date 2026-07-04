from __future__ import annotations

import argparse
import re
import zipfile
from pathlib import Path
from typing import Any

from sw3d2d_common import HardFailure, expand_path, write_json


DEFAULT_SKILLS = ("solidworks-3d-to-2d", "solidworks-automation", "sw-designer")
DEFAULT_MAX_FILE_BYTES = 10 * 1024 * 1024
DEFAULT_MAX_TOTAL_BYTES = 50 * 1024 * 1024
SAFE_SKILL_NAME = re.compile(r"^[a-z0-9][a-z0-9-]{0,62}$")
EXCLUDED_DIR_NAMES = {
    ".git",
    ".mypy_cache",
    ".pytest_cache",
    ".ruff_cache",
    "__pycache__",
    "node_modules",
}
EXCLUDED_FILE_SUFFIXES = {".pyc", ".pyo"}
EXCLUDED_FILE_NAMES = {".DS_Store", "Thumbs.db"}


def validate_skill_name(name: str) -> None:
    if not SAFE_SKILL_NAME.fullmatch(name):
        raise HardFailure(f"AION-unsafe skill directory name: {name}")


def iter_packable_files(skill_dir: Path) -> list[Path]:
    files: list[Path] = []
    for path in sorted(skill_dir.rglob("*")):
        rel_parts = path.relative_to(skill_dir).parts
        if any(part in EXCLUDED_DIR_NAMES for part in rel_parts):
            continue
        if path.is_symlink():
            raise HardFailure(f"AION import rejects symlinks: {path}")
        if path.is_dir():
            continue
        if path.name in EXCLUDED_FILE_NAMES or path.suffix.lower() in EXCLUDED_FILE_SUFFIXES:
            continue
        files.append(path)
    return files


def validate_skill_dir(
    skill_dir: Path,
    skill_name: str,
    max_file_bytes: int,
    max_total_bytes: int,
) -> dict[str, Any]:
    validate_skill_name(skill_name)
    if not skill_dir.is_dir():
        raise HardFailure(f"Skill directory not found: {skill_dir}")
    skill_md = skill_dir / "SKILL.md"
    if not skill_md.is_file():
        raise HardFailure(f"Skill is missing SKILL.md: {skill_dir}")

    text = skill_md.read_text(encoding="utf-8-sig", errors="replace")
    if "---" not in text[:8] or f"name: {skill_name}" not in text:
        raise HardFailure(f"SKILL.md frontmatter does not name {skill_name}: {skill_md}")

    files = iter_packable_files(skill_dir)
    if not files:
        raise HardFailure(f"No packable files found for skill: {skill_dir}")

    total_bytes = 0
    largest: dict[str, Any] = {"path": "", "size_bytes": 0}
    for file_path in files:
        size = file_path.stat().st_size
        total_bytes += size
        if size > max_file_bytes:
            raise HardFailure(
                f"File exceeds AION import max_file_bytes ({max_file_bytes}): "
                f"{file_path} ({size} bytes)"
            )
        if size > int(largest["size_bytes"]):
            largest = {"path": str(file_path), "size_bytes": size}

    if total_bytes > max_total_bytes:
        raise HardFailure(
            f"Skill exceeds AION import max_total_bytes ({max_total_bytes}): "
            f"{skill_dir} ({total_bytes} bytes)"
        )

    return {
        "name": skill_name,
        "path": str(skill_dir),
        "file_count": len(files),
        "total_bytes": total_bytes,
        "largest_file": largest,
    }


def build_bundle(args: argparse.Namespace) -> dict[str, Any]:
    skills_root = expand_path(args.skills_root)
    output = expand_path(args.output)
    report_path = expand_path(args.report) if args.report else None
    skill_names = tuple(args.skills)

    summaries: list[dict[str, Any]] = []
    files_by_skill: dict[str, list[Path]] = {}
    for skill_name in skill_names:
        skill_dir = skills_root / skill_name
        summaries.append(
            validate_skill_dir(
                skill_dir,
                skill_name,
                max_file_bytes=args.max_file_bytes,
                max_total_bytes=args.max_total_bytes,
            )
        )
        files_by_skill[skill_name] = iter_packable_files(skill_dir)

    output.parent.mkdir(parents=True, exist_ok=True)
    tmp_output = output.with_suffix(output.suffix + ".tmp")
    if tmp_output.exists():
        tmp_output.unlink()

    with zipfile.ZipFile(tmp_output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for skill_name in skill_names:
            skill_dir = skills_root / skill_name
            for file_path in files_by_skill[skill_name]:
                rel = file_path.relative_to(skill_dir).as_posix()
                archive.write(file_path, f"{skill_name}/{rel}")

    tmp_output.replace(output)
    bundle_info = {
        "status": "pass",
        "bundle": str(output),
        "bundle_size_bytes": output.stat().st_size,
        "skills_root": str(skills_root),
        "skills": summaries,
        "aion_limits": {
            "max_file_bytes": args.max_file_bytes,
            "max_total_bytes": args.max_total_bytes,
        },
    }
    if report_path:
        write_json(report_path, bundle_info)
    return bundle_info


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Export an AION-importable SolidWorks skill bundle.")
    parser.add_argument(
        "--skills-root",
        default=str(Path.home() / ".codex" / "skills"),
        help="Parent directory containing the skill folders.",
    )
    parser.add_argument("--output", required=True, help="Output .zip path.")
    parser.add_argument("--report", help="Optional JSON report path.")
    parser.add_argument(
        "--skills",
        nargs="+",
        default=list(DEFAULT_SKILLS),
        help="Skill directories to include at zip root.",
    )
    parser.add_argument("--max-file-bytes", type=int, default=DEFAULT_MAX_FILE_BYTES)
    parser.add_argument("--max-total-bytes", type=int, default=DEFAULT_MAX_TOTAL_BYTES)
    return parser.parse_args()


def main() -> int:
    info = build_bundle(parse_args())
    print(f"AION bundle exported: {info['bundle']}")
    print(f"bundle size: {info['bundle_size_bytes']} bytes")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except HardFailure as exc:
        print(f"AION bundle export failed: {exc}")
        raise SystemExit(2)
