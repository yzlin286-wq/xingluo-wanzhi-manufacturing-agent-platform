# grounded research

Schema: `grounding.schema.json`

## Scope

- geo-visibility-agent
- deep-research-agent
- research-project-agent
- knowledge-qa-agent

## Evidence Sources

- https://developers.openai.com/api/docs/guides/tools-web-search
- https://ai.google.dev/gemini-api/docs/google-search

## Runtime Rule

This adapter is optional at install time and explicit at runtime. If it is not configured or if evidence is incomplete, agents must return `blocked` or `missing`, not a simulated success.

## Acceptance

- OpenAI Responses web search or Gemini Grounding must return reachable citation URLs.
- Each claim must map to a citation title and claim span.
- GEO, deep research, research project, and knowledge QA cannot invent web or paper references.
