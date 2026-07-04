# Procurement Compare Agent GitHub Research

Agent ID: `procurement-compare-agent`

## Reuse Decision

No external repository is copied into V0.5. Listed repositories are reference-only for vocabulary, workflow shape, or future adapter design.

## Candidate References

- frappe/erpnext - https://github.com/frappe/erpnext - license: GPL-3.0 - usage: reference_only - Reference for purchasing object vocabulary; no copied code.
- odoo/odoo - https://github.com/odoo/odoo - license: LGPL-3.0 - usage: reference_only - Reference for procurement workflow concepts only.

## Adapter Boundary

V0.5 must ship with existing local skills and the real configured LLM. Any future adapter based on these references must pass a separate license, provenance, and live-tool gate before it can be treated as runtime capability.
