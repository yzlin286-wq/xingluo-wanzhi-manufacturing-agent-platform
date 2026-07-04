from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any, Iterable, Sequence


def configure_stdio_utf8() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")


configure_stdio_utf8()


def _expand_path_unchecked(value: str | os.PathLike[str]) -> Path:
    return Path(os.path.expandvars(str(value))).expanduser().resolve()


SKILL_ROOT = Path(__file__).resolve().parents[1]
CODEX_HOME = Path(os.environ.get("CODEX_HOME", Path.home() / ".codex"))
SKILLS_ROOT = CODEX_HOME / "skills"


def _dedupe_paths(paths: Iterable[Path]) -> list[Path]:
    seen: set[str] = set()
    result: list[Path] = []
    for path in paths:
        key = str(path).lower()
        if key in seen:
            continue
        seen.add(key)
        result.append(path)
    return result


def _skill_candidates(skill_name: str, direct_env_vars: Sequence[str]) -> list[Path]:
    candidates: list[Path] = []
    for env_name in direct_env_vars:
        value = os.environ.get(env_name)
        if value:
            candidates.append(_expand_path_unchecked(value))

    skills_root_env = os.environ.get("SW3D2D_SKILLS_ROOT")
    if skills_root_env:
        candidates.append(_expand_path_unchecked(skills_root_env) / skill_name)

    candidates.extend([
        SKILL_ROOT.parent / skill_name,
        SKILLS_ROOT / skill_name,
        Path.home() / ".codex" / "skills" / skill_name,
    ])
    return _dedupe_paths(candidates)


def _select_skill_dir(
    skill_name: str,
    direct_env_vars: Sequence[str],
    required_child: str | None = None,
) -> tuple[Path, list[Path]]:
    candidates = _skill_candidates(skill_name, direct_env_vars)
    for candidate in candidates:
        if not candidate.is_dir():
            continue
        if required_child and not (candidate / required_child).exists():
            continue
        return candidate, candidates
    return candidates[0], candidates


UPSTREAM_SKILL, UPSTREAM_SKILL_CANDIDATES = _select_skill_dir(
    "solidworks-automation",
    ("SOLIDWORKS_AUTOMATION_SKILL_DIR", "SW3D2D_SOLIDWORKS_AUTOMATION_DIR"),
    required_child="scripts",
)
SW_DESIGNER_SKILL, SW_DESIGNER_SKILL_CANDIDATES = _select_skill_dir(
    "sw-designer",
    ("SW_DESIGNER_SKILL_DIR", "SW3D2D_SW_DESIGNER_DIR"),
    required_child="SKILL.md",
)


class HardFailure(RuntimeError):
    """A required real execution or validation step failed."""


def expand_path(value: str | os.PathLike[str]) -> Path:
    return _expand_path_unchecked(value)


def skill_resolution_report() -> dict[str, Any]:
    return {
        "skill_root": str(SKILL_ROOT),
        "codex_home": str(CODEX_HOME),
        "codex_skills_root": str(SKILLS_ROOT),
        "env": {
            "SW3D2D_SKILLS_ROOT": os.environ.get("SW3D2D_SKILLS_ROOT"),
            "SOLIDWORKS_AUTOMATION_SKILL_DIR": os.environ.get(
                "SOLIDWORKS_AUTOMATION_SKILL_DIR"
            ),
            "SW3D2D_SOLIDWORKS_AUTOMATION_DIR": os.environ.get(
                "SW3D2D_SOLIDWORKS_AUTOMATION_DIR"
            ),
            "SW_DESIGNER_SKILL_DIR": os.environ.get("SW_DESIGNER_SKILL_DIR"),
            "SW3D2D_SW_DESIGNER_DIR": os.environ.get("SW3D2D_SW_DESIGNER_DIR"),
        },
        "solidworks_automation": {
            "selected": str(UPSTREAM_SKILL),
            "exists": UPSTREAM_SKILL.is_dir(),
            "scripts_exists": (UPSTREAM_SKILL / "scripts").is_dir(),
            "candidates": [str(path) for path in UPSTREAM_SKILL_CANDIDATES],
        },
        "sw_designer": {
            "selected": str(SW_DESIGNER_SKILL),
            "exists": SW_DESIGNER_SKILL.is_dir(),
            "skill_md_exists": (SW_DESIGNER_SKILL / "SKILL.md").is_file(),
            "candidates": [str(path) for path in SW_DESIGNER_SKILL_CANDIDATES],
        },
    }


def require_file(path: str | os.PathLike[str], description: str) -> Path:
    resolved = expand_path(path)
    if not resolved.is_file():
        raise HardFailure(f"{description} not found: {resolved}")
    return resolved


def require_dir(path: str | os.PathLike[str], description: str) -> Path:
    resolved = expand_path(path)
    if not resolved.is_dir():
        raise HardFailure(f"{description} not found: {resolved}")
    return resolved


def ensure_upstream_on_path() -> None:
    scripts_dir = UPSTREAM_SKILL / "scripts"
    if not scripts_dir.is_dir():
        candidates = "; ".join(str(path) for path in UPSTREAM_SKILL_CANDIDATES)
        raise HardFailure(
            f"Required upstream skill is missing or incomplete: {UPSTREAM_SKILL}. "
            "Set SW3D2D_SKILLS_ROOT or SOLIDWORKS_AUTOMATION_SKILL_DIR to a "
            "real solidworks-automation skill directory. "
            f"Checked candidates: {candidates}"
        )
    text = str(scripts_dir)
    if text not in sys.path:
        sys.path.insert(0, text)


def file_info(path: str | os.PathLike[str]) -> dict[str, Any]:
    resolved = expand_path(path)
    return {
        "path": str(resolved),
        "exists": resolved.exists(),
        "size_bytes": resolved.stat().st_size if resolved.exists() else 0,
    }


def assert_nonempty_file(path: str | os.PathLike[str], label: str) -> dict[str, Any]:
    info = file_info(path)
    if not info["exists"] or info["size_bytes"] <= 0:
        raise HardFailure(f"{label} was not created or is empty: {info['path']}")
    return info


def write_json(path: str | os.PathLike[str], payload: dict[str, Any]) -> Path:
    resolved = expand_path(path)
    resolved.parent.mkdir(parents=True, exist_ok=True)
    with resolved.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
    return resolved


def find_gb_sheet_format(paper_size: str = "a3") -> Path:
    env_value = os.environ.get("SW3D2D_SHEET_FORMAT")
    if env_value:
        return require_file(env_value, "SW3D2D_SHEET_FORMAT")

    paper_order = []
    for item in (paper_size.lower(), "a3", "a4", "a2", "a1"):
        if item not in paper_order:
            paper_order.append(item)

    roots = [
        Path(r"C:\ProgramData\SOLIDWORKS"),
        Path(r"C:\Program Files\SOLIDWORKS Corp"),
        Path(r"C:\Users\Public\Documents\SOLIDWORKS"),
    ]
    candidates: list[Path] = []
    for root in roots:
        if not root.exists():
            continue
        for path in root.rglob("*.slddrt"):
            name = path.name.lower()
            if name.endswith(" - gb.slddrt") or name.endswith("- gb.slddrt"):
                candidates.append(path.resolve())

    for paper in paper_order:
        prefix = f"{paper} "
        for candidate in candidates:
            if candidate.name.lower().startswith(prefix):
                return candidate

    if candidates:
        return candidates[0]
    raise HardFailure(
        "No GB sheet format (*.slddrt) was found. Set SW3D2D_SHEET_FORMAT "
        "to a real GB sheet format such as 'a3 - gb.slddrt'."
    )


def resolve_drawing_template(sw: Any | None, explicit: str | None = None) -> Path:
    if explicit:
        return require_file(explicit, "drawing template")
    env_value = os.environ.get("SW3D2D_DRAWING_TEMPLATE")
    if env_value:
        return require_file(env_value, "SW3D2D_DRAWING_TEMPLATE")

    if sw is not None:
        ensure_upstream_on_path()
        from sw_connect import find_template

        try:
            template = find_template(sw, "drawing")
            if template and Path(template).suffix.lower() == ".drwdot":
                return require_file(template, "SolidWorks drawing template")
        except Exception as exc:
            raise HardFailure(
                "Could not resolve a SolidWorks drawing template. Set "
                f"SW3D2D_DRAWING_TEMPLATE explicitly. Details: {exc}"
            ) from exc

    raise HardFailure(
        "No drawing template is configured. Set SW3D2D_DRAWING_TEMPLATE "
        "to a real .drwdot template."
    )


def resolve_sheet_format(explicit: str | None = None, paper_size: str = "a3") -> Path:
    if explicit:
        return require_file(explicit, "sheet format")
    return find_gb_sheet_format(paper_size=paper_size)


def get_com_member(obj: Any, name: str, *args: Any) -> Any:
    ensure_upstream_on_path()
    from sw_connect import get_com_member as upstream_get_com_member

    return upstream_get_com_member(obj, name, *args)


def document_summary(doc: Any) -> dict[str, Any]:
    def read(name: str, default: Any = None) -> Any:
        try:
            return get_com_member(doc, name)
        except Exception:
            return default

    return {
        "title": read("GetTitle", ""),
        "path": read("GetPathName", ""),
        "type": read("GetType", None),
    }


def list_open_documents(sw: Any) -> list[dict[str, Any]]:
    docs: list[Any] = []
    try:
        raw = get_com_member(sw, "GetDocuments")
        if raw is None:
            raw = ()
        if isinstance(raw, (tuple, list)):
            docs.extend(item for item in raw if item is not None)
        else:
            docs.append(raw)
    except Exception:
        try:
            active = sw.ActiveDoc
            if active is not None:
                docs.append(active)
        except Exception:
            pass
    return [document_summary(doc) for doc in docs]


def doc_key(summary: dict[str, Any]) -> str:
    path = str(summary.get("path") or "").lower()
    title = str(summary.get("title") or "").lower()
    return path or title


def close_job_documents(
    sw: Any,
    job_titles: Iterable[str],
    job_paths: Iterable[str] | None = None,
) -> dict[str, Any]:
    title_set = {str(item).lower() for item in job_titles if item}
    path_set = {str(expand_path(item)).lower() for item in (job_paths or []) if item}
    current_docs = list_open_documents(sw)
    current_titles = {
        str(item.get("title") or "")
        for item in current_docs
        if str(item.get("title") or "").lower() in title_set
        or str(item.get("path") or "").lower() in path_set
    }
    closed: list[str] = []
    failed: list[dict[str, str]] = []
    for title in sorted(current_titles):
        try:
            sw.CloseDoc(title)
            try:
                sw.QuitDoc(title)
            except Exception:
                pass
            closed.append(title)
        except Exception as exc:
            failed.append({"title": title, "error": str(exc)})

    remaining = [
        item
        for item in list_open_documents(sw)
        if str(item.get("title") or "").lower() in title_set
        or str(item.get("path") or "").lower() in path_set
    ]
    for item in remaining:
        failed.append({
            "title": str(item.get("title") or ""),
            "error": "document remained open after cleanup",
        })
    return {"closed": closed, "failed": failed, "remaining": remaining}
