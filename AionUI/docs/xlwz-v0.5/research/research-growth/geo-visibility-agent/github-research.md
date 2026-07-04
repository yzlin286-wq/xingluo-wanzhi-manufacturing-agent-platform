# GEO Visibility Agent GitHub Research

Agent ID: `geo-visibility-agent`

## Reuse Decision

No external repository is copied into V0.5. Listed repositories are reference-only for vocabulary, workflow shape, or future adapter design.

## Candidate References

- brave/brave-search-skills - https://github.com/brave/brave-search-skills - license: MPL-2.0 - usage: reference_only - Reference for future search-skill packaging; not a V0.5 runtime dependency.
- brave/brave-search-mcp-server - https://github.com/brave/brave-search-mcp-server - license: MPL-2.0 - usage: reference_only - Reference for optional future MCP adapter only.

## Adapter Boundary

V0.5 must ship with existing local skills and the real configured LLM. Any future adapter based on these references must pass a separate license, provenance, and live-tool gate before it can be treated as runtime capability.
