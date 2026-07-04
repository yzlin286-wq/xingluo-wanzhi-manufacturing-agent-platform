# Xingluo Wanzhi Agent Evidence Runtime

This directory turns the 49-agent due-diligence result into executable runtime contracts. It does not add default SaaS/API dependencies. It defines what must be proven before an agent may claim success.

## Status Baseline

- Due diligence source: `docs\xlwz-builtins-due-diligence\agent-index.json`
- Agent count: 49
- Baseline counts: pass=9, partial=37, blocked=3

## Gates

- `node scripts/xlwz-agent-runtime-gates.mjs contract`
- `node scripts/xlwz-agent-runtime-gates.mjs grounding`
- `node scripts/xlwz-agent-runtime-gates.mjs document`
- `node scripts/xlwz-agent-runtime-gates.mjs business`
- `node scripts/xlwz-agent-runtime-gates.mjs solidworks`
- `node scripts/xlwz-agent-runtime-gates.mjs all`

## Delivery Rule

Every agent output must include structured evidence: input files, tool calls, citations, artifact paths, blocked conditions, and PM status. If a capability is missing, the output status must be `blocked`, `missing`, `estimate_only`, or `review_completed_not_formal_approval`.
