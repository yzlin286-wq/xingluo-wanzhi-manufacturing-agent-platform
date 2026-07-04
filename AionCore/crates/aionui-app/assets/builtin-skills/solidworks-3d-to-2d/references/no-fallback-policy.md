# No-Fallback Policy

Use this reference before any real SolidWorks or agentic CAD operation.

## Hard Boundaries

- Do not replace SolidWorks execution with generated source code, pseudo output,
  hand-written JSON, copied screenshots, or deterministic parsing.
- Do not claim a CAD operation succeeded until the real file outputs and review
  reports prove it.
- Do not repair a failed 3D model by changing only the drawing dimensions or
  notes. Fix the 3D model first, regenerate the drawing, then validate again.
- Do not silently switch standards, templates, units, model providers, or output
  formats when the requested path fails.
- Do not close user-owned SolidWorks documents. Close only documents opened or
  created during the current job.

## Permitted Degradation

When an LLM-generated modeling decision fails and the workflow is explicitly
configured with multiple real model providers, the agent may call a lower-tier
real LLM. The downgraded result must still execute through SolidWorks and pass
the same validation gates. It must not be a local rule-based replacement.

## Failure Handling

On failure:

1. Stop the workflow.
2. Write or preserve the JSON report, stderr, and output paths already produced.
3. Explain the failing gate: COM connection, template resolution, file open,
   drawing view creation, export, preview blankness, or cleanup.
4. Do not soften the result into a pass/warn unless the report says so.
