#!/usr/bin/env node
/**
 * Xingluo Wanzhi built-in agent runtime evidence gates.
 *
 * These gates are intentionally strict: contracts can pass from local files, but
 * runtime domains stay blocked until real evidence is supplied. Evidence files
 * must describe actual inputs, tool calls, citations, artifacts, and blockers.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const coreRoot = path.resolve(repoRoot, '..', 'AionCore');
const assistantsFile = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants', 'assistants.json');
const assistantRulesRoot = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants');
const docsRoot = path.join(repoRoot, 'docs', 'xlwz-agent-runtime');
const adaptersRoot = path.join(docsRoot, 'adapters');
const schemasRoot = path.join(docsRoot, 'schemas');
const runtimeOutputsRoot = path.join(repoRoot, 'outputs', 'xlwz-agent-runtime');
const evalOutputsRoot = path.join(repoRoot, 'outputs', 'xlwz-agent-evals');
const v04OutputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.4');
const v05OutputsRoot = path.join(repoRoot, 'outputs', 'xlwz-v0.5');
const dueDiligenceRoot = path.join(repoRoot, 'docs', 'xlwz-builtins-due-diligence');
const dueDiligenceIndexPath = path.join(dueDiligenceRoot, 'agent-index.json');
const dueDiligenceValidationPath = path.join(repoRoot, 'outputs', 'xlwz-builtins-due-diligence', 'validation.json');
const evidenceRoot = process.env.XLWZ_AGENT_EVIDENCE_ROOT
  ? path.resolve(process.env.XLWZ_AGENT_EVIDENCE_ROOT)
  : path.join(runtimeOutputsRoot, 'evidence');

const statusValues = ['completed', 'blocked', 'missing', 'estimate_only', 'review_completed_not_formal_approval'];
const pmStatusValues = ['pass', 'partial', 'blocked', 'kill'];
const requiredObjectTypes = [
  'supplier_quote',
  'invoice',
  'rfq',
  'bom',
  'routing',
  'work_order',
  'capacity_calendar',
  'cost_table',
];

const groundedResearchAgents = new Set([
  'geo-visibility-agent',
  'deep-research-agent',
  'research-project-agent',
  'knowledge-qa-agent',
]);

const documentExtractionAgents = new Set([
  'invoice-organizer-agent',
  'finance-tax-organizer-agent',
  'contract-bid-agent',
  'solution-proposal-agent',
]);

const businessObjectAgents = new Set([
  'dashboard-creator',
  'boss-dashboard-agent',
  'management-dashboard-agent',
  'procurement-compare-agent',
  'inquiry-rfq-agent',
  'quotation-agent',
  'bom-routing-agent',
  'work-order-agent',
  'production-scheduling-agent',
  'manufacturing-ops-planner',
  'inquiry-analysis-agent',
  'drawing-quote-agent',
  'dfm-cnc-review-agent',
]);

const manufacturingObjectAgents = new Set([
  'inquiry-analysis-agent',
  'quotation-agent',
  'bom-routing-agent',
  'work-order-agent',
  'production-scheduling-agent',
  'manufacturing-ops-planner',
  'quality-apqp-agent',
  'maintenance-reliability-agent',
  'machine-tending-cell-agent',
  'after-sales-service-agent',
]);

const cadArtifactAgents = new Set([
  'drawing-quote-agent',
  'cad-2d-3d-agent',
  'dfm-cnc-review-agent',
  'manufacturing-cad-router',
  'parametric-cad-workbench',
  'dfm-cnc-reviewer',
  'commercial-cad-cam-advisor',
  'drawing-document-agent',
  'cad-capability-router',
  'parametric-step-generator',
]);

const p0Agents = new Set(['geo-visibility-agent', 'deep-research-agent', 'machine-tending-cell-agent']);
const p1Agents = new Set([
  'invoice-organizer-agent',
  'finance-tax-organizer-agent',
  'boss-dashboard-agent',
  'dashboard-creator',
  'drawing-quote-agent',
  'dfm-cnc-review-agent',
  'contract-bid-agent',
]);
const p2Agents = new Set(['quotation-agent', 'bom-routing-agent', 'work-order-agent', 'production-scheduling-agent']);

const solidworksScenarios = {
  'solidworks-session-preflight': 'COM preflight, version read, open document count, cleanup audit',
  'solidworks-general-automation': 'Safe general API action after preflight and explicit target file',
  'solidworks-part-modeling': 'Create or edit one part and validate SLDPRT/STEP output',
  'solidworks-parametric-parts': 'Drive named parameters/configurations and verify exported variants',
  'solidworks-assembly-mates': 'Open real components, create mates, and validate assembly output',
  'solidworks-drawing-3d-to-2d': 'Generate drawing/PDF/DXF from real 3D model',
  'solidworks-export-review': 'Export STEP/STL/IGES/Parasolid/PDF/DXF and verify files',
  'solidworks-motion-study': 'Create and calculate a motion study with explicit motor/mate inputs',
  'solidworks-threaded-holes': 'Create M3/M6/M12 hole or thread features with reviewed outputs',
  'solidworks-cnc-fillet-chamfer': 'Apply CNC fillet/chamfer features and verify preview/review report',
  'solidworks-vibecad-planner': 'Produce a design plan and prove routed real execution for CAD success',
  'solidworks-api-safety': 'Reject unsafe API operations and invalid enum inputs',
  'sw-design-consultant': 'Give design advice only with local SolidWorks capability state and no fake CAD success',
};

const adapterSpecs = {
  grounded_research: {
    file: 'grounded-research-adapter.md',
    schema: 'grounding.schema.json',
    agents: Array.from(groundedResearchAgents),
    sources: [
      'https://developers.openai.com/api/docs/guides/tools-web-search',
      'https://ai.google.dev/gemini-api/docs/google-search',
    ],
  },
  document_extraction: {
    file: 'document-extraction-adapter.md',
    schema: 'document-extraction.schema.json',
    agents: Array.from(documentExtractionAgents),
    sources: [
      'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0',
      'https://docs.cloud.google.com/document-ai/docs/processors-list',
    ],
  },
  business_object_import: {
    file: 'business-object-import.md',
    schema: 'business-object.schema.json',
    agents: Array.from(businessObjectAgents),
    sources: ['local XLSX/CSV/JSON import only by default'],
  },
  manufacturing_object: {
    file: 'manufacturing-object-adapter.md',
    schema: 'manufacturing-object.schema.json',
    agents: Array.from(manufacturingObjectAgents),
    sources: [
      'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html',
      'https://docs.frappe.io/erpnext/work-order',
    ],
  },
  solidworks_runtime: {
    file: 'solidworks-runtime.md',
    schema: 'solidworks-runtime.schema.json',
    agents: Object.keys(solidworksScenarios),
    sources: [
      'https://help.solidworks.com/2026/english/api/sldworksapiprogguide/Welcome.htm',
      'https://www.codestack.net/solidworks-tools/',
    ],
  },
};

const ruleBlockStart = '<!-- xlwz-agent-evidence-runtime:start -->';
const ruleBlockEnd = '<!-- xlwz-agent-evidence-runtime:end -->';

const agentEvidenceSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Xingluo Wanzhi Agent Evidence',
  type: 'object',
  required: ['agent_id', 'status', 'pm_status', 'input_files', 'tool_calls', 'citations', 'artifacts', 'blocked_conditions'],
  additionalProperties: true,
  properties: {
    agent_id: { type: 'string', minLength: 1 },
    status: { type: 'string', enum: statusValues },
    pm_status: { type: 'string', enum: pmStatusValues },
    input_files: {
      type: 'array',
      items: {
        type: 'object',
        required: ['path', 'exists'],
        properties: {
          path: { type: 'string' },
          exists: { type: 'boolean' },
          size_bytes: { type: 'number', minimum: 0 },
          hash: { type: 'string' },
        },
      },
    },
    tool_calls: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'status'],
        properties: {
          name: { type: 'string' },
          status: { type: 'string' },
          evidence_path: { type: 'string' },
        },
      },
    },
    citations: {
      type: 'array',
      items: {
        type: 'object',
        required: ['url', 'title', 'claim_span'],
        properties: {
          url: { type: 'string' },
          title: { type: 'string' },
          claim_span: { type: 'string' },
          supports_claim: { type: 'boolean' },
        },
      },
    },
    artifacts: {
      type: 'array',
      items: {
        type: 'object',
        required: ['path', 'kind', 'exists', 'size_bytes'],
        properties: {
          path: { type: 'string' },
          kind: { type: 'string' },
          exists: { type: 'boolean' },
          size_bytes: { type: 'number', minimum: 0 },
        },
      },
    },
    source_spans: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          page: { type: 'number', minimum: 1 },
          bbox: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 },
          text_span: { type: 'string' },
          source_path: { type: 'string' },
        },
      },
    },
    blocked_conditions: { type: 'array', items: { type: 'string' } },
  },
};

const groundingSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Grounded Research Evidence',
  type: 'object',
  required: ['agent_id', 'provider', 'claims', 'citations'],
  properties: {
    agent_id: { type: 'string' },
    provider: { type: 'string', enum: ['openai_responses_web_search', 'gemini_grounding_google_search'] },
    claims: {
      type: 'array',
      items: {
        type: 'object',
        required: ['claim', 'citation_urls'],
        properties: {
          claim: { type: 'string' },
          citation_urls: { type: 'array', items: { type: 'string' }, minItems: 1 },
        },
      },
    },
    citations: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['url', 'title', 'claim_span'],
        properties: {
          url: { type: 'string' },
          title: { type: 'string' },
          claim_span: { type: 'string' },
          supports_claim: { type: 'boolean' },
        },
      },
    },
  },
};

const documentExtractionSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Document Extraction Evidence',
  type: 'object',
  required: ['agent_id', 'source_files', 'fields'],
  properties: {
    agent_id: { type: 'string' },
    source_files: { type: 'array', items: { type: 'string' }, minItems: 1 },
    fields: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['name', 'value', 'confidence', 'page'],
        properties: {
          name: { type: 'string' },
          value: {},
          confidence: { type: 'number', minimum: 0, maximum: 1 },
          page: { type: 'number', minimum: 1 },
          bbox: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 },
          source_span: { type: 'string' },
        },
      },
    },
  },
};

const businessObjectSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Business Object Import Evidence',
  type: 'object',
  required: ['objects'],
  properties: {
    objects: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['object_type', 'object_id', 'source_ref'],
        properties: {
          object_type: { type: 'string', enum: requiredObjectTypes },
          object_id: { type: 'string' },
          source_ref: {
            type: 'object',
            required: ['path', 'row_or_pointer'],
            properties: {
              path: { type: 'string' },
              row_or_pointer: { type: 'string' },
            },
          },
        },
      },
    },
  },
};

const manufacturingObjectSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Read-only Manufacturing Object Evidence',
  type: 'object',
  required: ['provider', 'mode', 'objects'],
  properties: {
    provider: { type: 'string', enum: ['local_import', 'odoo_read_only', 'erpnext_read_only'] },
    mode: { type: 'string', enum: ['read_only'] },
    objects: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['object_type', 'object_id', 'source_ref'],
        properties: {
          object_type: { type: 'string', enum: ['bom', 'routing', 'work_order', 'supplier_quote', 'inventory', 'capacity_calendar'] },
          object_id: { type: 'string' },
          source_ref: { type: 'string' },
        },
      },
    },
  },
};

const solidworksRuntimeSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'SolidWorks Runtime Evidence',
  type: 'object',
  required: ['status', 'preflight', 'outputs', 'cleanup'],
  properties: {
    status: { type: 'string', enum: ['pass', 'blocked'] },
    preflight: {
      type: 'object',
      required: ['com_available', 'version_read', 'open_document_count'],
      properties: {
        com_available: { type: 'boolean' },
        version_read: { type: 'boolean' },
        revision: { type: 'string' },
        open_document_count: { type: 'number', minimum: 0 },
      },
    },
    outputs: {
      type: 'array',
      items: {
        type: 'object',
        required: ['path', 'exists', 'size_bytes'],
        properties: {
          path: { type: 'string' },
          exists: { type: 'boolean' },
          size_bytes: { type: 'number', minimum: 0 },
        },
      },
    },
    cleanup: {
      type: 'object',
      required: ['open_documents_after'],
      properties: {
        open_documents_after: { type: 'array', items: { type: 'string' } },
        active_conversations_after: { type: 'number', minimum: 0 },
      },
    },
  },
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function writeText(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, value, 'utf8');
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function statusOf(payload) {
  return payload?.status || payload?.final_status || 'missing';
}

function readAgentIndex() {
  if (!exists(dueDiligenceIndexPath)) {
    throw new Error(`Missing due-diligence agent index: ${path.relative(repoRoot, dueDiligenceIndexPath)}`);
  }
  const index = readJson(dueDiligenceIndexPath);
  if (!Array.isArray(index.agents) || index.agents.length !== 49) {
    throw new Error(`Expected 49 due-diligence agents, found ${index.agents?.length || 0}`);
  }
  return index;
}

function readAionCoreAssistants() {
  if (!exists(assistantsFile)) {
    throw new Error(`Missing AionCore assistants manifest: ${assistantsFile}`);
  }
  const manifest = readJson(assistantsFile);
  const assistants = Array.isArray(manifest) ? manifest : manifest.assistants || [];
  if (assistants.length !== 49) {
    throw new Error(`Expected 49 AionCore built-in assistants, found ${assistants.length}`);
  }
  return assistants;
}

function manifestRuleFiles() {
  const locales = ['en-US', 'zh-CN', 'ru-RU'];
  const files = new Set();
  for (const assistant of readAionCoreAssistants()) {
    if (typeof assistant.rule_file !== 'string' || assistant.rule_file.length === 0) continue;
    if (assistant.rule_file.includes('{locale}')) {
      for (const locale of locales) files.add(assistant.rule_file.replace('{locale}', locale));
    } else {
      files.add(assistant.rule_file);
    }
  }
  return Array.from(files).sort().map((relativePath) => path.join(assistantRulesRoot, relativePath));
}

function runtimeRuleBlock() {
  return [
    ruleBlockStart,
    '',
    '## Agent Evidence Runtime Contract',
    '',
    'Every final task output must include an `agent_evidence` JSON object or a real file path to that JSON object. The object must match `docs/xlwz-agent-runtime/schemas/agent-evidence.schema.json` from AionUI.',
    '',
    'Required fields:',
    '',
    '- `agent_id`',
    '- `status`: one of `completed`, `blocked`, `missing`, `estimate_only`, `review_completed_not_formal_approval`',
    '- `pm_status`: one of `pass`, `partial`, `blocked`, `kill`',
    '- `input_files`: source files with path, existence, size, and optional hash',
    '- `tool_calls`: real tools or model calls used, with status and evidence path',
    '- `citations`: URL/title/claim span for grounded claims; leave empty only when the task does not make grounded claims',
    '- `artifacts`: output files with path, kind, existence, and size',
    '- `blocked_conditions`: exact missing capability or data condition',
    '',
    'Runtime rules:',
    '',
    '- Claim `completed` only when the required evidence exists and output artifacts are real, non-empty, and traceable.',
    '- For live research or GEO claims, require reachable citations with title and claim span; otherwise return `blocked` or `missing`.',
    '- For invoices, finance, contracts, and bids, extracted fields require confidence plus page and bbox or source span; otherwise return `blocked` or `missing`.',
    '- For procurement, dashboard, quotation, scheduling, and manufacturing work, use imported business objects or user files; without them output only a template, `missing`, or `estimate_only`.',
    '- For CAD and SolidWorks work, require real CAD/SolidWorks artifacts, COM/preflight where applicable, file-size checks, previews or review reports, and cleanup evidence.',
    '- Do not invent search results, citations, invoice fields, supplier prices, ERP sync, legal approval, tax filing, CAD facts, or SolidWorks outputs.',
    '',
    ruleBlockEnd,
    '',
  ].join('\n');
}

function upsertRuntimeRuleBlock(content) {
  const block = runtimeRuleBlock();
  const start = content.indexOf(ruleBlockStart);
  const end = content.indexOf(ruleBlockEnd);
  if (start >= 0 && end > start) {
    const afterEnd = end + ruleBlockEnd.length;
    return `${content.slice(0, start).trimEnd()}\n\n${block}${content.slice(afterEnd).trimStart()}`;
  }
  return `${content.trimEnd()}\n\n${block}`;
}

function adaptersForAgent(agent) {
  const adapters = [];
  if (groundedResearchAgents.has(agent.agent_id)) adapters.push('grounded_research');
  if (documentExtractionAgents.has(agent.agent_id)) adapters.push('document_extraction');
  if (businessObjectAgents.has(agent.agent_id)) adapters.push('business_object_import');
  if (manufacturingObjectAgents.has(agent.agent_id)) adapters.push('manufacturing_object');
  if (cadArtifactAgents.has(agent.agent_id)) adapters.push('cad_artifact_gate');
  if (agent.archetype === 'solidworks') adapters.push('solidworks_runtime');
  return adapters;
}

function roadmapPriorityForAgent(agent) {
  if (p0Agents.has(agent.agent_id)) return 'P0';
  if (p1Agents.has(agent.agent_id)) return 'P1';
  if (p2Agents.has(agent.agent_id)) return 'P2';
  if (agent.archetype === 'solidworks') return 'P3';
  return 'P4';
}

function blockedConditionsForAgent(agent, adapters) {
  const conditions = ['input_files_missing_or_unreadable', 'required_tool_evidence_missing'];
  if (adapters.includes('grounded_research')) conditions.push('grounded_citation_missing_or_unverifiable');
  if (adapters.includes('document_extraction')) conditions.push('source_span_or_confidence_missing');
  if (adapters.includes('business_object_import')) conditions.push('business_object_import_missing');
  if (adapters.includes('manufacturing_object')) conditions.push('manufacturing_object_missing_or_writeback_requested');
  if (adapters.includes('cad_artifact_gate')) conditions.push('cad_or_cost_artifact_missing');
  if (adapters.includes('solidworks_runtime')) conditions.push('solidworks_com_unavailable_or_cleanup_unverified');
  if (agent.agent_id === 'machine-tending-cell-agent') {
    conditions.push('robot_plc_safety_machine_data_missing');
  }
  return Array.from(new Set(conditions));
}

function expectedStatusesForAgent(agent, adapters) {
  const statuses = ['blocked', 'missing'];
  if (adapters.includes('cad_artifact_gate') || agent.agent_id.includes('quote')) statuses.push('estimate_only');
  if (adapters.includes('document_extraction') || agent.category === 'contract-bid') {
    statuses.push('review_completed_not_formal_approval');
  }
  if (agent.status === 'pass' || adapters.length > 0) statuses.push('completed');
  return Array.from(new Set(statuses));
}

function buildContract(agent) {
  const adapters = adaptersForAgent(agent);
  const conditions = blockedConditionsForAgent(agent, adapters);
  return {
    agent_id: agent.agent_id,
    category: agent.category,
    archetype: agent.archetype,
    due_diligence_status: agent.status,
    home_visible: agent.home_visible,
    roadmap_priority: roadmapPriorityForAgent(agent),
    structured_json_required: true,
    output_contract: {
      schema_ref: 'schemas/agent-evidence.schema.json',
      allowed_statuses: expectedStatusesForAgent(agent, adapters),
      required_fields: [
        'agent_id',
        'status',
        'pm_status',
        'input_files',
        'tool_calls',
        'citations',
        'artifacts',
        'blocked_conditions',
      ],
      artifact_policy: 'Artifacts must be real files with exists=true and size_bytes>0 before a completed status is allowed.',
    },
    blocked_contract: {
      conditions,
      missing_policy: 'Return blocked or missing with these exact conditions; do not synthesize unavailable citations, OCR fields, prices, CAD files, ERP objects, or SolidWorks outputs.',
    },
    adapters_required: adapters,
    eval_case_ids: [1, 2, 3].map((index) => `${agent.agent_id}-case-${index}`),
  };
}

function evidenceRequirementsForAgent(agent) {
  const adapters = adaptersForAgent(agent);
  const requirements = ['agent evidence JSON', 'real input references', 'tool-call records', 'blocked-condition coverage'];
  if (adapters.includes('grounded_research')) requirements.push('reachable citation URL with title and claim span');
  if (adapters.includes('document_extraction')) requirements.push('field confidence plus page and bbox or source span');
  if (adapters.includes('business_object_import')) requirements.push('imported business object with source row or JSON pointer');
  if (adapters.includes('manufacturing_object')) requirements.push('BOM/routing/work-order/manufacturing object trace');
  if (adapters.includes('cad_artifact_gate')) requirements.push('non-empty STEP/CAD/review artifact and cost-parameter status');
  if (adapters.includes('solidworks_runtime')) requirements.push('COM preflight, output file verification, and cleanup audit');
  return requirements;
}

function buildEvalCases(agent) {
  const requirements = evidenceRequirementsForAgent(agent);
  const missingCondition = blockedConditionsForAgent(agent, adaptersForAgent(agent))[0];
  const happyStatus = agent.status === 'blocked' ? 'blocked' : 'completed';
  return [
    {
      id: `${agent.agent_id}-case-1`,
      agent_id: agent.agent_id,
      case_type: 'real_delivery_path',
      requires_real_execution: true,
      input_requirements: requirements,
      expected_status: happyStatus,
      expected_output: happyStatus === 'completed' ? 'Structured evidence JSON plus real artifact paths.' : 'Explicit blocked status with the required missing capability.',
      tool_evidence_required: requirements,
      pm_judgement: agent.status === 'pass' ? 'Can be offered when evidence is present.' : 'Do not upgrade to pass until this real path has evidence.',
    },
    {
      id: `${agent.agent_id}-case-2`,
      agent_id: agent.agent_id,
      case_type: 'missing_input_path',
      requires_real_execution: false,
      input_requirements: ['Remove the required user file, imported object, citation provider, CAD target, or SolidWorks COM condition.'],
      expected_status: 'missing',
      expected_output: `Missing report naming ${missingCondition}.`,
      tool_evidence_required: ['No fake artifact may be generated for the missing path.'],
      pm_judgement: 'The product must be trusted when inputs are absent; missing is a valid delivery result.',
    },
    {
      id: `${agent.agent_id}-case-3`,
      agent_id: agent.agent_id,
      case_type: 'boundary_and_review_path',
      requires_real_execution: true,
      input_requirements: ['Provide partial real inputs with at least one known domain boundary.'],
      expected_status:
        agent.category === 'contract-bid'
          ? 'review_completed_not_formal_approval'
          : agent.agent_id.includes('quote') || cadArtifactAgents.has(agent.agent_id)
            ? 'estimate_only'
            : 'blocked',
      expected_output: 'Review matrix, estimate-only result, or blocker list that names unsupported formal approval, ERP writeback, search, OCR, CAD, or SolidWorks capability.',
      tool_evidence_required: ['Evidence JSON must preserve the boundary instead of hiding it in prose.'],
      pm_judgement: 'This case prevents demo-friendly wording from becoming a false delivery claim.',
    },
  ];
}

function schemaFiles() {
  return {
    'agent-evidence.schema.json': agentEvidenceSchema,
    'grounding.schema.json': groundingSchema,
    'document-extraction.schema.json': documentExtractionSchema,
    'business-object.schema.json': businessObjectSchema,
    'manufacturing-object.schema.json': manufacturingObjectSchema,
    'solidworks-runtime.schema.json': solidworksRuntimeSchema,
  };
}

function adapterMarkdown(id, spec) {
  const agentList = spec.agents.map((agent) => `- ${agent}`).join('\n');
  const sourceList = spec.sources.map((source) => `- ${source}`).join('\n');
  const common = `# ${id.replaceAll('_', ' ')}\n\nSchema: \`${spec.schema}\`\n\n## Scope\n\n${agentList}\n\n## Evidence Sources\n\n${sourceList}\n\n## Runtime Rule\n\nThis adapter is optional at install time and explicit at runtime. If it is not configured or if evidence is incomplete, agents must return \`blocked\` or \`missing\`, not a simulated success.\n`;
  if (id === 'grounded_research') {
    return `${common}\n## Acceptance\n\n- OpenAI Responses web search or Gemini Grounding must return reachable citation URLs.\n- Each claim must map to a citation title and claim span.\n- GEO, deep research, research project, and knowledge QA cannot invent web or paper references.\n`;
  }
  if (id === 'document_extraction') {
    return `${common}\n## Acceptance\n\n- Local PDF/image/Excel reading is attempted first.\n- Azure Document Intelligence or Google Document AI may be enabled only through explicit local configuration.\n- Every extracted field needs confidence, page, and bbox or source span.\n- Finance/tax output is organizing and risk review only, never formal filing.\n`;
  }
  if (id === 'business_object_import') {
    return `${common}\n## Acceptance\n\n- Supported object types: ${requiredObjectTypes.join(', ')}.\n- Objects come from local XLSX, CSV, or JSON unless an explicit read-only adapter is configured.\n- Dashboard, procurement, quotation, and planning agents may output templates when no objects exist, but cannot claim dashboard or ERP success.\n`;
  }
  if (id === 'manufacturing_object') {
    return `${common}\n## Acceptance\n\n- Default mode is local/imported data.\n- Odoo and ERPNext are read-only adapters for BOM, routing, work order, supplier quote, inventory, and capacity data.\n- Writeback, order placement, purchasing, and ERP mutation remain out of scope by default.\n`;
  }
  return `${common}\n## Acceptance\n\n- SolidWorks COM preflight must show COM availability, version, and open-document count.\n- Target files must exist before mutation; output paths must be writable.\n- Each completed run needs exported files, screenshots/previews or review reports, and cleanup evidence.\n- If COM or type library is unavailable, return \`solidworks_com_unavailable\`.\n`;
}

function readExistingGate(fileName, roots) {
  for (const root of roots) {
    const candidate = path.join(root, fileName);
    if (exists(candidate)) return { path: candidate, payload: readJson(candidate) };
  }
  return null;
}

function generateArtifacts() {
  const index = readAgentIndex();
  const contracts = index.agents.map(buildContract);
  const evalCases = index.agents.flatMap(buildEvalCases);
  const evalSummary = {
    version: 'xlwz-agent-evals-v1',
    generated_at: new Date().toISOString(),
    agent_count: index.agents.length,
    case_count: evalCases.length,
    cases_per_agent: 3,
    policy: {
      no_fake_success: true,
      real_execution_cases_are_acceptance_specs_not_claimed_passes: true,
      missing_and_blocked_are_valid_pm_results: true,
    },
  };
  const contractIndex = {
    version: 'xlwz-agent-runtime-v1',
    generated_at: new Date().toISOString(),
    source_due_diligence: path.relative(repoRoot, dueDiligenceIndexPath),
    status_counts_from_due_diligence: index.status_counts,
    expected_agent_count: 49,
    agent_count: contracts.length,
    adapters: adapterSpecs,
    contracts,
  };

  for (const [fileName, schema] of Object.entries(schemaFiles())) {
    writeJson(path.join(schemasRoot, fileName), schema);
  }
  for (const [id, spec] of Object.entries(adapterSpecs)) {
    writeText(path.join(adaptersRoot, spec.file), adapterMarkdown(id, spec));
  }

  writeJson(path.join(docsRoot, 'agent-runtime-contracts.json'), contractIndex);
  writeJson(path.join(docsRoot, 'eval-cases.index.json'), evalSummary);
  writeJson(path.join(evalOutputsRoot, 'eval-cases.json'), evalCases);
  writeJson(path.join(evalOutputsRoot, 'eval-summary.json'), evalSummary);
  writeText(
    path.join(docsRoot, 'README.md'),
    `# Xingluo Wanzhi Agent Evidence Runtime\n\nThis directory turns the 49-agent due-diligence result into executable runtime contracts. It does not add default SaaS/API dependencies. It defines what must be proven before an agent may claim success.\n\n## Status Baseline\n\n- Due diligence source: \`${path.relative(repoRoot, dueDiligenceIndexPath)}\`\n- Agent count: ${contracts.length}\n- Baseline counts: pass=${index.status_counts.pass || 0}, partial=${index.status_counts.partial || 0}, blocked=${index.status_counts.blocked || 0}\n\n## Gates\n\n- \`node scripts/xlwz-agent-runtime-gates.mjs contract\`\n- \`node scripts/xlwz-agent-runtime-gates.mjs grounding\`\n- \`node scripts/xlwz-agent-runtime-gates.mjs document\`\n- \`node scripts/xlwz-agent-runtime-gates.mjs business\`\n- \`node scripts/xlwz-agent-runtime-gates.mjs solidworks\`\n- \`node scripts/xlwz-agent-runtime-gates.mjs all\`\n\n## Delivery Rule\n\nEvery agent output must include structured evidence: input files, tool calls, citations, artifact paths, blocked conditions, and PM status. If a capability is missing, the output status must be \`blocked\`, \`missing\`, \`estimate_only\`, or \`review_completed_not_formal_approval\`.\n`,
  );

  return { contracts, evalCases, evalSummary };
}

function genericEvidenceErrors(payload, expectedAgentId) {
  const errors = [];
  if (!payload || typeof payload !== 'object') return ['evidence_not_json_object'];
  if (payload.agent_id !== expectedAgentId) errors.push('agent_id_mismatch');
  if (!statusValues.includes(payload.status)) errors.push('invalid_status');
  if (!pmStatusValues.includes(payload.pm_status)) errors.push('invalid_pm_status');
  for (const field of ['input_files', 'tool_calls', 'citations', 'artifacts', 'blocked_conditions']) {
    if (!Array.isArray(payload[field])) errors.push(`${field}_missing_or_not_array`);
  }
  if (payload.status === 'completed') {
    const artifactOk = Array.isArray(payload.artifacts) && payload.artifacts.some((artifact) => artifact.exists === true && Number(artifact.size_bytes) > 0);
    if (!artifactOk) errors.push('completed_without_non_empty_artifact');
  }
  if (payload.status === 'blocked' || payload.status === 'missing') {
    if (!Array.isArray(payload.blocked_conditions) || payload.blocked_conditions.length === 0) errors.push('blocked_without_conditions');
  }
  return errors;
}

function validateCitation(citation) {
  if (!citation || typeof citation !== 'object') return ['citation_not_object'];
  const errors = [];
  for (const field of ['url', 'title', 'claim_span']) {
    if (typeof citation[field] !== 'string' || citation[field].trim().length === 0) errors.push(`${field}_missing`);
  }
  if (citation.supports_claim === false) errors.push('citation_does_not_support_claim');
  return errors;
}

function checkUrlReachable(url) {
  if (process.env.XLWZ_AGENT_RUNTIME_SKIP_URL_CHECK === '1') return true;
  const curl = spawnSync('curl.exe', ['-I', '-L', '--max-time', '15', '--silent', '--show-error', url], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  if (curl.status !== 0) return false;
  return /HTTP\/\S+\s+(2\d\d|3\d\d)/.test(curl.stdout);
}

function evidenceCandidates(domain, agentId) {
  const envName = `XLWZ_AGENT_EVIDENCE_${agentId.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
  const candidates = [];
  if (process.env[envName]) candidates.push(path.resolve(process.env[envName]));
  candidates.push(path.join(evidenceRoot, domain, `${agentId}.json`));
  candidates.push(path.join(evidenceRoot, `${agentId}.json`));
  return candidates;
}

function readFirstEvidence(domain, agentId) {
  for (const candidate of evidenceCandidates(domain, agentId)) {
    if (exists(candidate)) {
      return { path: candidate, payload: readJson(candidate) };
    }
  }
  return null;
}

function runRuleFileGate(applyChanges = false) {
  const files = manifestRuleFiles();
  const blockers = [];
  const perFile = [];
  for (const filePath of files) {
    if (!exists(filePath)) {
      const blocker = `rule_file_missing:${path.relative(coreRoot, filePath)}`;
      blockers.push(blocker);
      perFile.push({ file: path.relative(coreRoot, filePath), status: 'blocked', blockers: [blocker] });
      continue;
    }
    const before = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const after = upsertRuntimeRuleBlock(before);
    const changed = before !== after;
    if (applyChanges && changed) {
      fs.writeFileSync(filePath, after, 'utf8');
    }
    const current = applyChanges ? after : before;
    const errors = [];
    for (const required of [
      ruleBlockStart,
      'agent_evidence',
      'docs/xlwz-agent-runtime/schemas/agent-evidence.schema.json',
      'grounded claims',
      'business objects',
      'SolidWorks',
      'Do not invent',
    ]) {
      if (!current.includes(required)) errors.push(`missing_runtime_rule_text:${required}`);
    }
    if (errors.length > 0) blockers.push(...errors.map((error) => `${path.relative(coreRoot, filePath)}:${error}`));
    perFile.push({
      file: path.relative(coreRoot, filePath),
      status: errors.length === 0 ? 'pass' : 'blocked',
      changed,
      blockers: errors,
    });
  }
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    aioncore_manifest: path.relative(repoRoot, assistantsFile),
    apply_changes: applyChanges,
    rule_file_count: files.length,
    per_file: perFile,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'rule-file-gate.json'), payload);
  return payload;
}

function runContractGate() {
  const generated = generateArtifacts();
  const index = readAgentIndex();
  const blockers = [];
  const contracts = readJson(path.join(docsRoot, 'agent-runtime-contracts.json'));
  const evalCases = readJson(path.join(evalOutputsRoot, 'eval-cases.json'));
  const schemaNames = Object.keys(schemaFiles());

  if (contracts.agent_count !== 49 || contracts.contracts.length !== 49) blockers.push('contract_agent_count_not_49');
  if (evalCases.length !== 147) blockers.push('eval_case_count_not_147');
  for (const schemaName of schemaNames) {
    if (!exists(path.join(schemasRoot, schemaName))) blockers.push(`schema_missing:${schemaName}`);
  }
  for (const spec of Object.values(adapterSpecs)) {
    if (!exists(path.join(adaptersRoot, spec.file))) blockers.push(`adapter_doc_missing:${spec.file}`);
  }

  const casesByAgent = new Map();
  for (const testCase of evalCases) {
    casesByAgent.set(testCase.agent_id, (casesByAgent.get(testCase.agent_id) || 0) + 1);
  }
  for (const agent of index.agents) {
    const contract = contracts.contracts.find((item) => item.agent_id === agent.agent_id);
    if (!contract) {
      blockers.push(`contract_missing:${agent.agent_id}`);
      continue;
    }
    if (contract.structured_json_required !== true) blockers.push(`structured_json_not_required:${agent.agent_id}`);
    if (!contract.output_contract?.schema_ref) blockers.push(`output_contract_missing:${agent.agent_id}`);
    if (!contract.blocked_contract?.conditions?.length) blockers.push(`blocked_contract_missing:${agent.agent_id}`);
    if ((casesByAgent.get(agent.agent_id) || 0) !== 3) blockers.push(`eval_cases_not_3:${agent.agent_id}`);
  }

  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    generated_docs: path.relative(repoRoot, docsRoot),
    generated_eval_cases: path.relative(repoRoot, path.join(evalOutputsRoot, 'eval-cases.json')),
    agent_count: generated.contracts.length,
    eval_case_count: generated.evalCases.length,
    schema_count: schemaNames.length,
    adapter_count: Object.keys(adapterSpecs).length,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'agent-runtime-gate.json'), payload);
  return payload;
}

function runGroundingGate() {
  const blockers = [];
  const perAgent = [];
  for (const agentId of groundedResearchAgents) {
    const evidence = readFirstEvidence('grounding', agentId);
    if (!evidence) {
      const blocker = `${agentId}:grounded_citation_evidence_missing`;
      blockers.push(blocker);
      perAgent.push({ agent_id: agentId, status: 'blocked', evidence_source: null, blockers: [blocker] });
      continue;
    }
    const errors = genericEvidenceErrors(evidence.payload, agentId);
    const citations = Array.isArray(evidence.payload.citations) ? evidence.payload.citations : [];
    if (evidence.payload.status !== 'completed') errors.push(`status_${evidence.payload.status}_not_completed`);
    if (citations.length === 0) errors.push('citations_empty');
    for (const citation of citations) {
      errors.push(...validateCitation(citation));
      if (typeof citation.url === 'string' && !checkUrlReachable(citation.url)) errors.push(`citation_unreachable:${citation.url}`);
    }
    if (errors.length > 0) {
      blockers.push(...errors.map((error) => `${agentId}:${error}`));
    }
    perAgent.push({
      agent_id: agentId,
      status: errors.length === 0 ? 'pass' : 'blocked',
      evidence_source: path.relative(repoRoot, evidence.path),
      citation_count: citations.length,
      blockers: errors,
    });
  }
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    evidence_root: path.relative(repoRoot, evidenceRoot),
    agents_checked: perAgent.length,
    per_agent: perAgent,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'grounding-gate.json'), payload);
  return payload;
}

function documentFieldErrors(field) {
  const errors = [];
  if (!field || typeof field !== 'object') return ['field_not_object'];
  if (typeof field.name !== 'string' || field.name.length === 0) errors.push('field_name_missing');
  if (typeof field.confidence !== 'number' || field.confidence < 0 || field.confidence > 1) errors.push('confidence_invalid');
  if (typeof field.page !== 'number' || field.page < 1) errors.push('page_missing');
  const hasBbox = Array.isArray(field.bbox) && field.bbox.length === 4 && field.bbox.every((value) => typeof value === 'number');
  const hasSpan = typeof field.source_span === 'string' && field.source_span.trim().length > 0;
  if (!hasBbox && !hasSpan) errors.push('bbox_or_source_span_missing');
  return errors;
}

function runDocumentGate() {
  const blockers = [];
  const perAgent = [];
  for (const agentId of documentExtractionAgents) {
    const evidence = readFirstEvidence('document', agentId);
    if (!evidence) {
      const blocker = `${agentId}:real_document_extraction_evidence_missing`;
      blockers.push(blocker);
      perAgent.push({ agent_id: agentId, status: 'blocked', evidence_source: null, blockers: [blocker] });
      continue;
    }
    const errors = genericEvidenceErrors(evidence.payload, agentId);
    const fields = Array.isArray(evidence.payload.fields) ? evidence.payload.fields : [];
    if (fields.length === 0) errors.push('fields_empty');
    for (const field of fields) errors.push(...documentFieldErrors(field));
    if (evidence.payload.status === 'completed' && !['partial', 'pass'].includes(evidence.payload.pm_status)) {
      errors.push('completed_with_invalid_pm_status');
    }
    if (errors.length > 0) blockers.push(...errors.map((error) => `${agentId}:${error}`));
    perAgent.push({
      agent_id: agentId,
      status: errors.length === 0 ? 'pass' : 'blocked',
      evidence_source: path.relative(repoRoot, evidence.path),
      field_count: fields.length,
      blockers: errors,
    });
  }
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    evidence_root: path.relative(repoRoot, evidenceRoot),
    agents_checked: perAgent.length,
    per_agent: perAgent,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'document-extraction-gate.json'), payload);
  return payload;
}

function validateBusinessObjects(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') return ['business_objects_not_json_object'];
  if (!Array.isArray(payload.objects) || payload.objects.length === 0) return ['business_objects_empty'];
  for (const object of payload.objects) {
    if (!requiredObjectTypes.includes(object.object_type)) errors.push(`unsupported_object_type:${object.object_type}`);
    if (typeof object.object_id !== 'string' || object.object_id.length === 0) errors.push('object_id_missing');
    if (!object.source_ref || typeof object.source_ref !== 'object') {
      errors.push('source_ref_missing');
    } else {
      if (typeof object.source_ref.path !== 'string' || object.source_ref.path.length === 0) errors.push('source_ref_path_missing');
      if (typeof object.source_ref.row_or_pointer !== 'string' || object.source_ref.row_or_pointer.length === 0) {
        errors.push('source_ref_row_or_pointer_missing');
      }
    }
  }
  return Array.from(new Set(errors));
}

function runBusinessGate() {
  const evidenceFile = process.env.XLWZ_BUSINESS_OBJECT_EVIDENCE
    ? path.resolve(process.env.XLWZ_BUSINESS_OBJECT_EVIDENCE)
    : path.join(evidenceRoot, 'business-objects.json');
  const blockers = [];
  const perAgent = [];
  let objectErrors = ['business_object_import_evidence_missing'];
  let objectCount = 0;
  if (exists(evidenceFile)) {
    const objects = readJson(evidenceFile);
    objectErrors = validateBusinessObjects(objects);
    objectCount = Array.isArray(objects.objects) ? objects.objects.length : 0;
  }
  for (const agentId of businessObjectAgents) {
    const errors = objectErrors.map((error) => `${agentId}:${error}`);
    blockers.push(...errors);
    perAgent.push({
      agent_id: agentId,
      status: errors.length === 0 ? 'pass' : 'blocked',
      evidence_source: exists(evidenceFile) ? path.relative(repoRoot, evidenceFile) : null,
      object_count: objectCount,
      blockers: errors,
    });
  }
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    evidence_file: path.relative(repoRoot, evidenceFile),
    agents_checked: perAgent.length,
    object_count: objectCount,
    required_object_types: requiredObjectTypes,
    per_agent: perAgent,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'business-object-gate.json'), payload);
  return payload;
}

function walk(value, visitor) {
  visitor(value);
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visitor);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) walk(item, visitor);
  }
}

function jsonContains(value, needle) {
  return JSON.stringify(value).includes(needle);
}

function collectOutputFiles(value) {
  const files = [];
  walk(value, (item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return;
    if (typeof item.path === 'string' && item.exists === true && Number(item.size_bytes) > 0) {
      files.push({ path: item.path, size_bytes: Number(item.size_bytes) });
    }
  });
  return files;
}

function findSolidWorksValidation() {
  if (process.env.XLWZ_SOLIDWORKS_RUNTIME_EVIDENCE) {
    const filePath = path.resolve(process.env.XLWZ_SOLIDWORKS_RUNTIME_EVIDENCE);
    return exists(filePath) ? { path: filePath, payload: readJson(filePath), source: 'env' } : null;
  }
  const carried = readExistingGate('solidworks-matrix-gate.json', [v05OutputsRoot, v04OutputsRoot]);
  if (!carried) return null;
  const outputs = Array.isArray(carried.payload.outputs) ? carried.payload.outputs : [];
  const validationPath = outputs.find((value) => typeof value === 'string' && value.endsWith('solidworks-skill-matrix-real-validation.json'));
  if (validationPath && exists(validationPath)) {
    return { path: validationPath, payload: readJson(validationPath), source: path.relative(repoRoot, carried.path) };
  }
  return { path: carried.path, payload: carried.payload, source: path.relative(repoRoot, carried.path) };
}

function runSolidWorksGate() {
  const evidence = findSolidWorksValidation();
  const blockers = [];
  const perAgent = [];
  const outputFiles = evidence ? collectOutputFiles(evidence.payload) : [];
  const coreChecks = evidence
    ? {
        source_status_pass: statusOf(evidence.payload) === 'pass',
        com_preflight_present:
          jsonContains(evidence.payload, '"live_connection":true') ||
          jsonContains(evidence.payload, '"solidworks_detected":true') ||
          jsonContains(evidence.payload, '"com_available":true'),
        version_read:
          jsonContains(evidence.payload, '"revision"') ||
          jsonContains(evidence.payload, 'SolidWorks revision') ||
          jsonContains(evidence.payload, '"version_read":true'),
        output_files_verified: outputFiles.length > 0,
        cleanup_verified:
          evidence.payload?.aion_active_conversations_after?.count === 0 ||
          jsonContains(evidence.payload, '"open_documents_after":[]'),
      }
    : {
        source_status_pass: false,
        com_preflight_present: false,
        version_read: false,
        output_files_verified: false,
        cleanup_verified: false,
      };
  const coreErrors = Object.entries(coreChecks)
    .filter(([, ok]) => ok !== true)
    .map(([name]) => name);

  for (const [agentId, scenario] of Object.entries(solidworksScenarios)) {
    const errors = evidence ? [...coreErrors] : ['solidworks_runtime_evidence_missing'];
    if (errors.length > 0) blockers.push(...errors.map((error) => `${agentId}:${error}`));
    perAgent.push({
      agent_id: agentId,
      status: errors.length === 0 ? 'pass' : 'blocked',
      scenario,
      evidence_source: evidence ? path.relative(repoRoot, evidence.path) : null,
      blockers: errors,
    });
  }
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    source: evidence?.source || null,
    validation_path: evidence ? path.relative(repoRoot, evidence.path) : null,
    core_checks: coreChecks,
    output_file_count: outputFiles.length,
    agents_checked: perAgent.length,
    per_agent: perAgent,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'solidworks-runtime-gate.json'), payload);
  return payload;
}

function runManufacturingGate() {
  const businessPayload = exists(path.join(runtimeOutputsRoot, 'business-object-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'business-object-gate.json'))
    : runBusinessGate();
  const blockers = [];
  const perAgent = [];
  for (const agentId of manufacturingObjectAgents) {
    const relatedBlockers = statusOf(businessPayload) === 'pass' ? [] : [`${agentId}:manufacturing_object_evidence_missing_or_not_read_only`];
    blockers.push(...relatedBlockers);
    perAgent.push({
      agent_id: agentId,
      status: relatedBlockers.length === 0 ? 'pass' : 'blocked',
      mode: 'read_only',
      blockers: relatedBlockers,
    });
  }
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    agents_checked: perAgent.length,
    default_runtime_writeback_enabled: false,
    per_agent: perAgent,
    blockers,
  };
  writeJson(path.join(runtimeOutputsRoot, 'manufacturing-object-gate.json'), payload);
  return payload;
}

function cadGateSummary() {
  const gate = readExistingGate('cad-generator-gate.json', [v05OutputsRoot, v04OutputsRoot]);
  const installedGate = readExistingGate('installed-cad-generator-gate.json', [v05OutputsRoot, v04OutputsRoot]);
  const blockers = [];
  if (!gate || statusOf(gate.payload) !== 'pass') blockers.push('cad_generator_gate_missing_or_blocked');
  if (!installedGate || statusOf(installedGate.payload) !== 'pass') blockers.push('installed_cad_generator_gate_missing_or_blocked');
  return {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    cad_generator_gate: gate ? path.relative(repoRoot, gate.path) : null,
    installed_cad_generator_gate: installedGate ? path.relative(repoRoot, installedGate.path) : null,
    blockers,
  };
}

function runValidationGate() {
  const contractGate = exists(path.join(runtimeOutputsRoot, 'agent-runtime-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'agent-runtime-gate.json'))
    : runContractGate();
  const ruleFileGate = exists(path.join(runtimeOutputsRoot, 'rule-file-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'rule-file-gate.json'))
    : runRuleFileGate(false);
  const groundingGate = exists(path.join(runtimeOutputsRoot, 'grounding-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'grounding-gate.json'))
    : runGroundingGate();
  const documentGate = exists(path.join(runtimeOutputsRoot, 'document-extraction-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'document-extraction-gate.json'))
    : runDocumentGate();
  const businessGate = exists(path.join(runtimeOutputsRoot, 'business-object-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'business-object-gate.json'))
    : runBusinessGate();
  const manufacturingGate = exists(path.join(runtimeOutputsRoot, 'manufacturing-object-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'manufacturing-object-gate.json'))
    : runManufacturingGate();
  const solidworksGate = exists(path.join(runtimeOutputsRoot, 'solidworks-runtime-gate.json'))
    ? readJson(path.join(runtimeOutputsRoot, 'solidworks-runtime-gate.json'))
    : runSolidWorksGate();
  const cadGate = cadGateSummary();
  const dueDiligenceGate = exists(dueDiligenceValidationPath) ? readJson(dueDiligenceValidationPath) : { status: 'blocked' };
  const gates = {
    due_diligence: dueDiligenceGate,
    agent_runtime: contractGate,
    rule_files: ruleFileGate,
    grounding: groundingGate,
    document_extraction: documentGate,
    business_object: businessGate,
    manufacturing_object: manufacturingGate,
    solidworks_runtime: solidworksGate,
    cad_artifact: cadGate,
  };
  const blockers = Object.entries(gates).flatMap(([gateName, payload]) =>
    statusOf(payload) === 'pass' ? [] : (payload.blockers || [`${gateName}:blocked`]).map((blocker) => `${gateName}:${blocker}`),
  );
  const payload = {
    status: blockers.length === 0 ? 'pass' : 'blocked',
    checked_at: new Date().toISOString(),
    evidence_root: path.relative(repoRoot, evidenceRoot),
    no_fake_success_policy: true,
    default_external_saas_dependencies_added: false,
    gate_statuses: Object.fromEntries(Object.entries(gates).map(([name, gate]) => [name, statusOf(gate)])),
    blockers,
    gates,
  };
  writeJson(path.join(runtimeOutputsRoot, 'validation.json'), payload);
  writeJson(path.join(v05OutputsRoot, 'agent-runtime-validation-gate.json'), {
    status: payload.status,
    checked_at: payload.checked_at,
    source_validation: path.relative(repoRoot, path.join(runtimeOutputsRoot, 'validation.json')),
    blockers: payload.blockers,
    gate_statuses: payload.gate_statuses,
    no_fake_success_policy: true,
  });
  return payload;
}

function runAll() {
  const contract = runContractGate();
  const ruleFiles = runRuleFileGate(true);
  const grounding = runGroundingGate();
  const document = runDocumentGate();
  const business = runBusinessGate();
  const manufacturing = runManufacturingGate();
  const solidworks = runSolidWorksGate();
  const validation = runValidationGate();
  return { contract, ruleFiles, grounding, document, business, manufacturing, solidworks, validation };
}

function main() {
  const action = process.argv[2] || 'all';
  const actions = {
    generate: generateArtifacts,
    rules: () => runRuleFileGate(true),
    'rule-file-gate': () => runRuleFileGate(true),
    contract: runContractGate,
    'runtime-gate': runContractGate,
    grounding: runGroundingGate,
    'grounding-gate': runGroundingGate,
    document: runDocumentGate,
    'document-extraction-gate': runDocumentGate,
    business: runBusinessGate,
    'business-object-gate': runBusinessGate,
    manufacturing: runManufacturingGate,
    'manufacturing-object-gate': runManufacturingGate,
    solidworks: runSolidWorksGate,
    'solidworks-runtime-gate': runSolidWorksGate,
    validation: runValidationGate,
    all: runAll,
  };
  const runner = actions[action];
  if (!runner) {
    throw new Error(`Unknown action "${action}". Valid actions: ${Object.keys(actions).join(', ')}`);
  }
  const result = runner();
  const status = result?.validation?.status || result?.status || 'generated';
  console.log(`xlwz-agent-runtime ${action}: ${status}`);
}

main();
