# Research Project Agent GitHub Research

Agent ID: `research-project-agent`

## Reuse Decision

No external repository is copied into V0.5. Listed repositories are reference-only for vocabulary, workflow shape, or future adapter design.

## Candidate References

- ourresearch/openalex-docs - https://github.com/ourresearch/openalex-docs - license: MIT - usage: reference_only - Reference for scholarly metadata model only.
- Crossref/rest-api-doc - https://github.com/Crossref/rest-api-doc - license: CC0-1.0 - usage: reference_only - Reference for bibliographic metadata workflow only.

## Adapter Boundary

V0.5 must ship with existing local skills and the real configured LLM. Any future adapter based on these references must pass a separate license, provenance, and live-tool gate before it can be treated as runtime capability.
