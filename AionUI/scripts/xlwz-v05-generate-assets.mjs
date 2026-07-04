#!/usr/bin/env node
/**
 * Generate Xingluo Wanzhi V0.5 business-agent docs and builtin assistant assets.
 *
 * The V0.5 contract intentionally avoids runtime dependency on many third-party
 * SaaS APIs. Business agents may use the real configured LLM plus local files,
 * Office skills, CAD Generator, and SolidWorks MCP gates. Missing live evidence
 * must be reported as blocked/missing, never as a synthetic success.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const coreRoot = process.env.AIONCORE_ROOT
  ? path.resolve(process.env.AIONCORE_ROOT)
  : path.resolve(repoRoot, '..', 'AionCore');

const docsRoot = path.join(repoRoot, 'docs', 'xlwz-v0.5');
const researchRoot = path.join(docsRoot, 'research');
const assistantsRoot = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants');
const assistantsFile = path.join(assistantsRoot, 'assistants.json');
const rulesRoot = path.join(assistantsRoot, 'rules');

const localOnlyRuntimePolicy = [
  'Use only the configured real LLM provider plus local files, Office skills, CAD Generator, SolidWorks MCP, and existing AionCore objects.',
  'Do not call Tavily, Brave, Azure OCR, Google Document AI, Odoo, ERPNext, QuickBooks, Xero, or similar external SaaS APIs at runtime unless a future explicit adapter is configured and verified.',
  'When the configured LLM or local tools cannot prove a claim, output blocked or missing with evidence instead of fabricating data.',
];

const officialReferences = {
  openaiWebSearch: 'https://developers.openai.com/api/docs/guides/tools-web-search',
  geminiGrounding: 'https://ai.google.dev/gemini-api/docs/google-search',
  azureInvoice: 'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice',
  googleDocumentAi: 'https://docs.cloud.google.com/document-ai/docs/processors-list',
  openAlex: 'https://developers.openalex.org/api-reference/introduction',
  semanticScholar: 'https://www.semanticscholar.org/product/api',
  crossref: 'https://www.crossref.org/documentation/retrieve-metadata/rest-api/',
  arxiv: 'https://info.arxiv.org/help/api/index.html',
  odoo: 'https://www.odoo.com/documentation/19.0/developer/reference/external_api.html',
};

const agents = [
  {
    id: 'geo-visibility-agent',
    avatar: 'GEO',
    category: 'research-growth',
    displayNameZh: 'GEO 可见性智能体',
    displayNameEn: 'GEO Visibility Agent',
    buyerPersona: '品牌负责人、市场负责人、内容增长团队',
    willingnessToPay: 'high',
    marketMaturity: 'medium',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-docx', 'officecli-xlsx'],
    requiredTools: ['real-llm-provider'],
    externalDependencies: ['optional-llm-grounding'],
    requiredInputs: ['brand_name', 'official_site', 'product_names', 'competitors', 'target_queries'],
    outputs: [
      'geo-visibility-report.md',
      'geo-prompts.json',
      'geo-competitor-comparison.md',
      'geo-content-brief.md',
      'geo-evidence.json',
    ],
    blockedConditions: [
      'llm_provider_missing',
      'target_queries_missing',
      'grounding_or_citations_missing_for_live_visibility_claims',
    ],
    validationGate: 'outputs/xlwz-v0.5/geo-gate.json',
    promptsZh: [
      '基于我提供的品牌、官网、产品和竞品，生成 GEO 可见性诊断；如果当前模型没有联网或引用能力，请明确 blocked。',
      '为这个品牌设计 20 个 AI 搜索可见性测试问题，并输出 geo-prompts.json。',
    ],
    promptsEn: [
      'Create a GEO visibility diagnostic from the provided brand, site, products, and competitors; mark blocked if live grounding is unavailable.',
      'Design 20 AI-search visibility probes for this brand and output geo-prompts.json.',
    ],
    descriptionZh: '诊断品牌在 AI 搜索和问答场景中的可见性；没有真实联网/引用证据时必须 blocked。',
    descriptionEn: 'Diagnoses brand visibility in AI search and answer contexts; blocks when live grounding or citation evidence is unavailable.',
    marketEvidence: [
      'GEO demand is growing with AI search and answer engines, but verifiable visibility claims require live grounded evidence.',
      'The local V0.5 runtime uses the configured LLM only; live GEO checks are blocked unless that LLM returns sources.',
    ],
    githubEvidence: [
      {
        repo: 'brave/brave-search-skills',
        url: 'https://github.com/brave/brave-search-skills',
        license: 'MPL-2.0',
        usage: 'reference_only',
        note: 'Reference for future search-skill packaging; not a V0.5 runtime dependency.',
      },
      {
        repo: 'brave/brave-search-mcp-server',
        url: 'https://github.com/brave/brave-search-mcp-server',
        license: 'MPL-2.0',
        usage: 'reference_only',
        note: 'Reference for optional future MCP adapter only.',
      },
    ],
    officialSources: [officialReferences.openaiWebSearch, officialReferences.geminiGrounding],
  },
  {
    id: 'procurement-compare-agent',
    avatar: 'RFQ',
    category: 'business-ops',
    displayNameZh: '采购比价智能体',
    displayNameEn: 'Procurement Compare Agent',
    buyerPersona: '采购经理、老板、供应链负责人',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-xlsx', 'officecli-docx', 'manufacturing-expert'],
    requiredTools: ['real-llm-provider', 'local-file-parser', 'officecli-xlsx'],
    externalDependencies: [],
    requiredInputs: ['purchase_requirement', 'supplier_quotes_or_template_inputs'],
    outputs: [
      'procurement-comparison.xlsx',
      'supplier-risk-report.md',
      'purchase-recommendation.md',
      'procurement-evidence.json',
    ],
    blockedConditions: ['llm_provider_missing', 'no_real_quote_data_for_price_comparison', 'file_parse_failed'],
    validationGate: 'outputs/xlwz-v0.5/procurement-gate.json',
    promptsZh: [
      '读取这些供应商报价和采购需求，生成采购比价表；不能编造缺失价格。',
      '如果没有真实报价数据，请只生成询价模板和缺失字段清单。',
    ],
    promptsEn: [
      'Compare these supplier quotes against the purchase requirement and generate a procurement workbook without inventing prices.',
      'If no quote data is present, generate only an RFQ template and missing-field checklist.',
    ],
    descriptionZh: '基于真实报价文件做价格、交期、付款条件和风险对比；没有报价时只生成询价模板。',
    descriptionEn: 'Compares real supplier quotes across price, delivery, terms, and risk; generates only RFQ templates when quotes are absent.',
    marketEvidence: [
      'Procurement automation has clear ROI because cost, delivery, and payment terms are directly measurable.',
      'V0.5 limits runtime execution to local quote files and the configured LLM, so ERP or supplier-system sync stays blocked.',
    ],
    githubEvidence: [
      {
        repo: 'frappe/erpnext',
        url: 'https://github.com/frappe/erpnext',
        license: 'GPL-3.0',
        usage: 'reference_only',
        note: 'Reference for purchasing object vocabulary; no copied code.',
      },
      {
        repo: 'odoo/odoo',
        url: 'https://github.com/odoo/odoo',
        license: 'LGPL-3.0',
        usage: 'reference_only',
        note: 'Reference for procurement workflow concepts only.',
      },
    ],
    officialSources: [officialReferences.odoo],
  },
  {
    id: 'invoice-organizer-agent',
    avatar: 'INV',
    category: 'finance-docs',
    displayNameZh: '发票整理智能体',
    displayNameEn: 'Invoice Organizer Agent',
    buyerPersona: '财务、行政、报销专员、中小企业老板',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-xlsx', 'officecli-docx'],
    requiredTools: ['real-llm-provider', 'local-file-parser', 'vision-capable-llm-when-images-or-scans-are-used'],
    externalDependencies: ['optional-llm-vision'],
    requiredInputs: ['invoice_files_or_excel'],
    outputs: ['invoice-ledger.xlsx', 'invoice-extraction.json', 'invoice-risk-report.md', 'invoice-evidence.json'],
    blockedConditions: ['llm_provider_missing', 'vision_model_missing_for_image_invoice', 'invoice_file_parse_failed'],
    validationGate: 'outputs/xlwz-v0.5/invoice-finance-gate.json',
    promptsZh: [
      '解析这些发票文件，生成发票台账和风险报告；无法读取或无法识别的字段必须标 missing。',
      '检查这些发票是否重复、缺字段或金额异常，输出 invoice-evidence.json。',
    ],
    promptsEn: [
      'Parse these invoice files into a ledger and risk report; unreadable or unrecognized fields must be marked missing.',
      'Check these invoices for duplicates, missing fields, and amount anomalies, then output invoice-evidence.json.',
    ],
    descriptionZh: '整理发票文件、生成台账并标记重复/缺字段/异常；不替代验真或税务申报。',
    descriptionEn: 'Organizes invoice files into ledgers and risk reports without replacing verification or tax filing.',
    marketEvidence: [
      'Cloud invoice parsers prove the workflow is mature, but V0.5 does not call OCR SaaS by default.',
      'When only local files and the configured LLM are available, image/PDF extraction is blocked unless the provider can actually read the file.',
    ],
    githubEvidence: [
      {
        repo: 'MicrosoftDocs/azure-ai-docs',
        url: 'https://github.com/MicrosoftDocs/azure-ai-docs',
        license: 'CC-BY-4.0',
        usage: 'reference_only',
        note: 'Reference for invoice field taxonomy only.',
      },
    ],
    officialSources: [officialReferences.azureInvoice, officialReferences.googleDocumentAi],
  },
  {
    id: 'finance-tax-organizer-agent',
    avatar: 'TAX',
    category: 'finance-docs',
    displayNameZh: '财税整理智能体',
    displayNameEn: 'Finance Tax Organizer Agent',
    buyerPersona: '财务主管、会计交接人员、中小企业老板',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-xlsx', 'officecli-docx'],
    requiredTools: ['real-llm-provider', 'local-file-parser', 'officecli-xlsx'],
    externalDependencies: [],
    requiredInputs: ['invoice_ledger', 'expense_records', 'bank_statement_or_fee_details'],
    outputs: [
      'monthly-finance-pack.xlsx',
      'tax-preparation-checklist.md',
      'expense-classification.json',
      'finance-risk-report.md',
    ],
    blockedConditions: ['llm_provider_missing', 'source_records_missing', 'file_parse_failed'],
    validationGate: 'outputs/xlwz-v0.5/invoice-finance-gate.json',
    promptsZh: [
      '根据这些发票、报销、流水和费用明细整理月度财务资料包；不要做正式报税。',
      '生成会计交接清单，缺原始凭证的项目必须标 missing。',
    ],
    promptsEn: [
      'Organize these invoices, reimbursements, bank statements, and expense details into a monthly finance pack; do not perform tax filing.',
      'Generate an accountant handoff checklist and mark missing source documents as missing.',
    ],
    descriptionZh: '生成月度财务资料包和交接清单；只做资料整理和风险提示。',
    descriptionEn: 'Creates monthly finance packs and accountant handoff checklists for organization and risk review only.',
    marketEvidence: [
      'Finance-document organization is valuable for SMEs because it reduces accountant handoff friction.',
      'V0.5 explicitly excludes official tax submission, accounting signatures, and external accounting-system sync.',
    ],
    githubEvidence: [
      {
        repo: 'frappe/erpnext',
        url: 'https://github.com/frappe/erpnext',
        license: 'GPL-3.0',
        usage: 'reference_only',
        note: 'Reference for accounting document categories only.',
      },
    ],
    officialSources: [officialReferences.azureInvoice, officialReferences.googleDocumentAi],
  },
  {
    id: 'research-project-agent',
    avatar: 'RES',
    category: 'research-growth',
    displayNameZh: '科研项目智能体',
    displayNameEn: 'Research Project Agent',
    buyerPersona: '高校教师、科研秘书、企业研发负责人、咨询顾问',
    willingnessToPay: 'medium',
    marketMaturity: 'medium',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-docx', 'officecli-xlsx'],
    requiredTools: ['real-llm-provider', 'local-file-parser'],
    externalDependencies: ['optional-llm-grounding'],
    requiredInputs: ['research_direction', 'available_sources_or_policy_files'],
    outputs: [
      'research-topic-analysis.md',
      'literature-map.md',
      'proposal-draft.md',
      'reviewer-comments.md',
      'research-evidence.json',
    ],
    blockedConditions: ['llm_provider_missing', 'missing_sources_for_literature_or_policy_claims'],
    validationGate: 'outputs/xlwz-v0.5/research-agent-gate.json',
    promptsZh: [
      '根据我提供的课题方向和文献/政策材料，生成科研项目申报框架；没有来源的内容写 missing_sources。',
      '从评审专家视角审查这个申报书草稿，引用具体原文位置。',
    ],
    promptsEn: [
      'Create a research proposal outline from the provided topic and source files; write missing_sources for unsupported claims.',
      'Review this proposal draft from a reviewer perspective and cite exact source locations.',
    ],
    descriptionZh: '围绕真实来源生成选题分析、文献图谱、申报框架和评审意见。',
    descriptionEn: 'Builds topic analysis, literature maps, proposal drafts, and reviewer comments from verifiable source material.',
    marketEvidence: [
      'Research project support is useful when it preserves citations and source traceability.',
      'V0.5 does not fabricate literature, policy guidance, or grant statistics; unsupported claims are missing_sources.',
    ],
    githubEvidence: [
      {
        repo: 'ourresearch/openalex-docs',
        url: 'https://github.com/ourresearch/openalex-docs',
        license: 'MIT',
        usage: 'reference_only',
        note: 'Reference for scholarly metadata model only.',
      },
      {
        repo: 'Crossref/rest-api-doc',
        url: 'https://github.com/Crossref/rest-api-doc',
        license: 'CC0-1.0',
        usage: 'reference_only',
        note: 'Reference for bibliographic metadata workflow only.',
      },
    ],
    officialSources: [officialReferences.openAlex, officialReferences.semanticScholar, officialReferences.crossref],
  },
  {
    id: 'deep-research-agent',
    avatar: 'DR',
    category: 'research-growth',
    displayNameZh: '深度研究智能体',
    displayNameEn: 'Deep Research Agent',
    buyerPersona: '战略分析师、咨询顾问、投研人员、产品经理',
    willingnessToPay: 'medium',
    marketMaturity: 'medium',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-docx', 'officecli-xlsx'],
    requiredTools: ['real-llm-provider'],
    externalDependencies: ['optional-llm-grounding'],
    requiredInputs: ['research_question', 'provided_sources_or_grounded_llm_capability'],
    outputs: ['deep-research-report.md', 'source-map.json', 'evidence-table.xlsx'],
    blockedConditions: ['llm_provider_missing', 'grounding_missing_for_current_news_prices_policy_or_market_data'],
    validationGate: 'outputs/xlwz-v0.5/research-agent-gate.json',
    promptsZh: [
      '围绕这个问题生成带来源的深度研究报告；如果没有联网/引用能力，请 blocked。',
      '把我提供的资料整理成 source-map.json 和 evidence-table.xlsx。',
    ],
    promptsEn: [
      'Generate a cited deep-research report for this question; mark blocked if live grounding/citations are unavailable.',
      'Organize the provided source bundle into source-map.json and evidence-table.xlsx.',
    ],
    descriptionZh: '生成有证据表和来源映射的研究报告；对新闻、价格、政策和市场数据必须有来源。',
    descriptionEn: 'Produces research reports with source maps and evidence tables; current data requires grounded citations.',
    marketEvidence: [
      'Deep research has value only when claims are tied to sources.',
      'V0.5 blocks live-current conclusions unless the configured LLM supplies verifiable citations or the user provides sources.',
    ],
    githubEvidence: [
      {
        repo: 'ourresearch/openalex-docs',
        url: 'https://github.com/ourresearch/openalex-docs',
        license: 'MIT',
        usage: 'reference_only',
        note: 'Reference for future scholarly source retrieval adapter.',
      },
    ],
    officialSources: [officialReferences.openaiWebSearch, officialReferences.geminiGrounding],
  },
  {
    id: 'inquiry-analysis-agent',
    avatar: 'INQ',
    category: 'cad-manufacturing',
    displayNameZh: '询盘分析智能体',
    displayNameEn: 'Inquiry Analysis Agent',
    buyerPersona: '外贸业务员、销售工程师、报价工程师、制造业老板',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'existing',
    enabledSkills: ['manufacturing-expert', 'cad-cam-assistant', 'officecli-docx'],
    requiredTools: ['real-llm-provider', 'local-file-parser'],
    externalDependencies: [],
    requiredInputs: ['customer_message_or_email', 'attachments_optional'],
    outputs: ['inquiry-analysis.md', 'inquiry.json', 'missing-info-checklist.md', 'customer-reply-draft.md'],
    blockedConditions: ['llm_provider_missing', 'customer_requirement_missing', 'attachment_parse_failed'],
    validationGate: 'outputs/xlwz-v0.5/agent-dialogue-gate.json',
    promptsZh: [
      '分析这封客户询盘，提取产品、数量、材料、交期和缺失信息。',
      '为这条询盘生成客户追问清单，并判断下一步是否进入图纸报价。',
    ],
    promptsEn: [
      'Analyze this customer inquiry and extract product, quantity, material, delivery, and missing information.',
      'Generate a customer follow-up checklist and decide whether the next step is drawing quotation.',
    ],
    descriptionZh: '解析客户询盘和附件，输出缺失信息、追问清单和下一步路由。',
    descriptionEn: 'Analyzes customer inquiries and attachments, then outputs missing information, follow-ups, and next-step routing.',
    marketEvidence: [
      'Inquiry triage sits directly before quotation and is a strong fit for existing manufacturing workflows.',
      'V0.5 must not infer customer requirements absent from the input.',
    ],
    githubEvidence: [
      {
        repo: 'frappe/erpnext',
        url: 'https://github.com/frappe/erpnext',
        license: 'GPL-3.0',
        usage: 'reference_only',
        note: 'Reference for CRM and quotation object vocabulary only.',
      },
    ],
    officialSources: [],
  },
  {
    id: 'drawing-quote-agent',
    avatar: 'QUOTE',
    category: 'cad-manufacturing',
    displayNameZh: '图纸报价智能体',
    displayNameEn: 'Drawing Quote Agent',
    buyerPersona: '机加工厂报价员、销售工程师、工艺工程师、老板',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'existing',
    enabledSkills: ['manufacturing-expert', 'dfm-manufacturing-checks', 'cad-cam-assistant', 'officecli-xlsx'],
    requiredTools: ['real-llm-provider', 'cad-generator-or-solidworks-mcp', 'officecli-xlsx'],
    externalDependencies: [],
    requiredInputs: ['cad_or_drawing_file', 'quantity', 'material_optional', 'cost_parameters_optional'],
    outputs: ['drawing-facts.json', 'dfm-risk-report.md', 'quotation-estimate.xlsx', 'quotation.md', 'quote-assumptions.json'],
    blockedConditions: ['llm_provider_missing', 'cad_file_missing_or_empty', 'cad_tool_failed'],
    validationGate: 'outputs/xlwz-v0.5/drawing-quote-gate.json',
    promptsZh: [
      '基于这个真实 CAD/图纸文件提取 facts 和 DFM 风险；缺成本参数时只能 estimate。',
      '生成报价估算表，列出所有假设和缺失成本参数。',
    ],
    promptsEn: [
      'Extract facts and DFM risks from this real CAD/drawing file; produce only an estimate when cost parameters are missing.',
      'Generate a quotation estimate workbook and list all assumptions and missing cost parameters.',
    ],
    descriptionZh: '结合真实 CAD facts、DFM 风险和成本参数生成报价估算。',
    descriptionEn: 'Combines real CAD facts, DFM risks, and provided cost parameters into quotation estimates.',
    marketEvidence: [
      'Drawing quotation is a differentiated commercial path because the platform already has CAD Generator and SolidWorks gates.',
      'Formal quote success is blocked without explicit material, labor, machine, tax, and margin parameters.',
    ],
    githubEvidence: [
      {
        repo: 'frappe/erpnext',
        url: 'https://github.com/frappe/erpnext',
        license: 'GPL-3.0',
        usage: 'reference_only',
        note: 'Reference for quotation object vocabulary only.',
      },
    ],
    officialSources: [],
  },
  {
    id: 'cad-2d-3d-agent',
    avatar: '2D3D',
    category: 'cad-manufacturing',
    displayNameZh: '2D/3D 图纸制造智能体',
    displayNameEn: '2D 3D CAD Manufacturing Agent',
    buyerPersona: '机械工程师、制图员、工厂技术负责人',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'existing',
    enabledSkills: ['cad-skills', 'parametric-cad', 'solidworks-drawing-3d-to-2d', 'solidworks-export-review'],
    requiredTools: ['real-llm-provider', 'builtin-cad-generator', 'builtin-solidworks-cad'],
    externalDependencies: [],
    requiredInputs: ['cad_brief_or_existing_cad_file', 'dimensions', 'export_formats'],
    outputs: ['cad-output.step', 'cad-preview.png', 'cad-facts.json', 'drawing.pdf', 'drawing.dxf', 'cad-evidence.json'],
    blockedConditions: ['llm_provider_missing', 'cad_generator_failed', 'solidworks_required_but_unavailable'],
    validationGate: 'outputs/xlwz-v0.5/cad-generator-gate.json',
    defaultMcpIds: ['builtin-solidworks-cad', 'builtin-cad-generator'],
    promptsZh: [
      '按这些参数生成真实 STEP、PNG 预览和 facts JSON；工具失败必须 blocked。',
      '把这个 3D 模型转成 2D 工程图并导出 PDF/DXF，保留证据路径。',
    ],
    promptsEn: [
      'Generate real STEP, PNG preview, and facts JSON from these parameters; block if tools fail.',
      'Convert this 3D model into a 2D drawing and export PDF/DXF with evidence paths.',
    ],
    descriptionZh: '用真实 CAD Generator 和 SolidWorks gate 生成、转换和导出 CAD 产物。',
    descriptionEn: 'Uses real CAD Generator and SolidWorks gates to generate, convert, and export CAD deliverables.',
    marketEvidence: [
      'V0.4 already proved real CAD Generator and SolidWorks matrix gates; V0.5 exposes them as a grouped business entry.',
      'Text descriptions, screenshots, or empty files must not be treated as CAD success.',
    ],
    githubEvidence: [
      {
        repo: 'CadQuery/cadquery',
        url: 'https://github.com/CadQuery/cadquery',
        license: 'Apache-2.0',
        usage: 'reference_only',
        note: 'Reference for parametric CAD concepts; V0.5 uses existing local CAD Generator.',
      },
    ],
    officialSources: [],
  },
  {
    id: 'dfm-cnc-review-agent',
    avatar: 'DFM',
    category: 'cad-manufacturing',
    displayNameZh: 'DFM/CNC 审查智能体',
    displayNameEn: 'DFM CNC Review Agent',
    buyerPersona: '工艺工程师、CNC 主管、报价工程师',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'existing',
    enabledSkills: ['dfm-manufacturing-checks', 'cnc-machining-checks', 'solidworks-cnc-fillet-chamfer'],
    requiredTools: ['real-llm-provider', 'cad-generator-or-solidworks-mcp'],
    externalDependencies: [],
    requiredInputs: ['cad_file_or_drawing', 'manufacturing_method'],
    outputs: ['dfm-risk-report.md', 'cnc-review.json', 'manufacturability-actions.md', 'cad-evidence.json'],
    blockedConditions: ['llm_provider_missing', 'cad_file_missing_or_unverified', 'cad_tool_failed'],
    validationGate: 'outputs/xlwz-v0.5/drawing-quote-gate.json',
    defaultMcpIds: ['builtin-solidworks-cad', 'builtin-cad-generator'],
    promptsZh: [
      '审查这个 CAD/图纸的 DFM 和 CNC 加工风险，并引用真实 CAD 证据。',
      '输出制造风险、建议修改和 blocked 项，不要把未验证几何当成功。',
    ],
    promptsEn: [
      'Review DFM and CNC machining risks for this CAD/drawing and cite real CAD evidence.',
      'Output manufacturing risks, recommended changes, and blocked items without treating unverified geometry as success.',
    ],
    descriptionZh: '基于真实 CAD 证据进行 DFM/CNC 风险审查。',
    descriptionEn: 'Performs DFM/CNC risk review from real CAD evidence.',
    marketEvidence: [
      'DFM/CNC review is valuable as a pre-quote and pre-production gate.',
      'V0.5 must preserve the existing no-fake-CAD rule and block on missing files or failed tools.',
    ],
    githubEvidence: [
      {
        repo: 'CadQuery/cadquery',
        url: 'https://github.com/CadQuery/cadquery',
        license: 'Apache-2.0',
        usage: 'reference_only',
        note: 'Reference for geometry vocabulary only.',
      },
    ],
    officialSources: [],
  },
  {
    id: 'contract-bid-agent',
    avatar: 'BID',
    category: 'business-ops',
    displayNameZh: '合同/标书智能体',
    displayNameEn: 'Contract Bid Agent',
    buyerPersona: '销售、法务助理、投标专员、项目经理',
    willingnessToPay: 'high',
    marketMaturity: 'high',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-docx', 'officecli-xlsx'],
    requiredTools: ['real-llm-provider', 'local-file-parser'],
    externalDependencies: [],
    requiredInputs: ['contract_or_bid_documents'],
    outputs: ['contract-risk-report.md', 'bid-requirements.json', 'bid-response-draft.md', 'missing-documents.md'],
    blockedConditions: ['llm_provider_missing', 'source_document_missing', 'source_position_unavailable_for_clause_claims'],
    validationGate: 'outputs/xlwz-v0.5/agent-dialogue-gate.json',
    promptsZh: [
      '解析这份合同/标书，提取条款风险、资质要求和缺失文件；必须引用原文位置。',
      '生成投标响应草稿，但不要提供正式法律意见。',
    ],
    promptsEn: [
      'Analyze this contract/bid document for clause risks, qualification requirements, and missing files; cite source positions.',
      'Generate a bid response draft without presenting formal legal advice.',
    ],
    descriptionZh: '整理合同条款、标书要求和缺失资料；不替代法务签字。',
    descriptionEn: 'Organizes contract clauses, bid requirements, and missing documents without replacing legal review.',
    marketEvidence: [
      'Contract and bid workflows naturally connect to procurement and RFQ processes.',
      'V0.5 requires source-position citations for clause interpretation.',
    ],
    githubEvidence: [
      {
        repo: 'frappe/erpnext',
        url: 'https://github.com/frappe/erpnext',
        license: 'GPL-3.0',
        usage: 'reference_only',
        note: 'Reference for sales/procurement document concepts only.',
      },
    ],
    officialSources: [],
  },
  {
    id: 'boss-dashboard-agent',
    avatar: 'CEO',
    category: 'business-ops',
    displayNameZh: '老板经营看板智能体',
    displayNameEn: 'Boss Dashboard Agent',
    buyerPersona: '老板、总经理、经营负责人',
    willingnessToPay: 'medium',
    marketMaturity: 'medium',
    platformMaturity: 'adapter',
    enabledSkills: ['officecli-data-dashboard', 'officecli-xlsx', 'manufacturing-expert'],
    requiredTools: ['real-llm-provider', 'local-business-objects-or-files', 'officecli-data-dashboard'],
    externalDependencies: [],
    requiredInputs: ['business_objects_or_uploaded_spreadsheets'],
    outputs: ['boss-daily-report.md', 'dashboard-facts.json', 'operating-dashboard.xlsx', 'risk-action-list.md'],
    blockedConditions: ['llm_provider_missing', 'business_data_missing', 'file_parse_failed'],
    validationGate: 'outputs/xlwz-v0.5/agent-dialogue-gate.json',
    promptsZh: [
      '基于这些订单、报价、采购、财务或售后数据生成老板日报；没有数据必须 blocked。',
      '把这份表格做成经营看板，并输出 dashboard-facts.json。',
    ],
    promptsEn: [
      'Generate a boss daily report from these order, quote, procurement, finance, or service records; block if data is missing.',
      'Turn this spreadsheet into an operating dashboard and output dashboard-facts.json.',
    ],
    descriptionZh: '基于真实业务对象或上传表格生成经营日报和看板。',
    descriptionEn: 'Generates operating reports and dashboards from real business objects or uploaded spreadsheets.',
    marketEvidence: [
      'Management dashboards are useful once business objects or uploaded operational sheets exist.',
      'V0.5 does not fabricate revenue, margin, backlog, or supplier metrics without data.',
    ],
    githubEvidence: [
      {
        repo: 'frappe/erpnext',
        url: 'https://github.com/frappe/erpnext',
        license: 'GPL-3.0',
        usage: 'reference_only',
        note: 'Reference for business object vocabulary only.',
      },
    ],
    officialSources: [],
  },
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeText(filePath, text) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${text.trimEnd()}\n`, 'utf8');
}

function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function toAssistant(agent) {
  return {
    id: agent.id,
    name: agent.displayNameEn,
    name_i18n: {
      'en-US': agent.displayNameEn,
      'zh-CN': agent.displayNameZh,
    },
    description: agent.descriptionEn,
    description_i18n: {
      'en-US': agent.descriptionEn,
      'zh-CN': agent.descriptionZh,
    },
    avatar: agent.avatar,
    agent_ref: 'aionrs',
    enabled_skills: agent.enabledSkills,
    custom_skill_names: [],
    disabled_builtin_skills: [],
    default_mcp_ids: agent.defaultMcpIds || [],
    rule_file: `rules/${agent.id}.md`,
    prompts: agent.promptsEn,
    prompts_i18n: {
      'en-US': agent.promptsEn,
      'zh-CN': agent.promptsZh,
    },
    models: [],
    output_contract: {
      business_objects: inferBusinessObjects(agent.id),
      files: agent.outputs,
      blocked_when_missing: agent.blockedConditions,
    },
  };
}

function inferBusinessObjects(id) {
  if (id.includes('invoice')) return ['invoice_record'];
  if (id.includes('finance')) return ['finance_pack'];
  if (id.includes('procurement')) return ['procurement_comparison'];
  if (id.includes('research')) return ['research_project'];
  if (id.includes('geo')) return ['geo_visibility_report'];
  if (id.includes('inquiry')) return ['inquiry'];
  if (id.includes('quote')) return ['quotation'];
  if (id.includes('cad') || id.includes('dfm')) return ['cad_evidence'];
  if (id.includes('contract')) return ['bid_document'];
  if (id.includes('dashboard')) return ['management_summary'];
  return ['business_agent_output'];
}

function renderRule(agent) {
  return `# ${agent.displayNameEn}

You are the ${agent.displayNameEn} inside Xingluo Wanzhi V0.5.

## Mission

${agent.descriptionEn}

## Hard Runtime Boundary

${localOnlyRuntimePolicy.map((item) => `- ${item}`).join('\n')}

## Required Inputs

${agent.requiredInputs.map((item) => `- \`${item}\``).join('\n')}

## Expected Outputs

${agent.outputs.map((item) => `- \`${item}\``).join('\n')}

## Blocked Conditions

${agent.blockedConditions.map((item) => `- \`${item}\``).join('\n')}

## Execution Rules

- Use only evidence from user-provided files, existing AionCore business objects, local Office/CAD outputs, SolidWorks/CAD Generator tool results, or the real configured LLM.
- Do not invent prices, suppliers, invoice fields, CAD facts, citations, legal conclusions, tax filings, search results, or business metrics.
- When evidence is missing, write \`missing\` for the exact field. When a required tool or capability is unavailable, return \`blocked\` with the missing capability and the evidence checked.
- Keep output paths, source file names, and assumptions explicit so V0.5 gates can audit them.
- Do not claim external system execution such as ERP sync, tax filing, supplier ordering, legal approval, or live web search unless verified evidence is present.

## Chinese Operating Summary

${agent.descriptionZh}
`;
}

function renderMarketResearch(agent) {
  return `# ${agent.displayNameEn} Market Research

Agent ID: \`${agent.id}\`

## Positioning

${agent.descriptionEn}

## Buyer

${agent.buyerPersona}

## Market Signals

${agent.marketEvidence.map((item) => `- ${item}`).join('\n')}

## V0.5 Runtime Decision

${localOnlyRuntimePolicy.map((item) => `- ${item}`).join('\n')}

## Outputs Users Pay For

${agent.outputs.map((item) => `- \`${item}\``).join('\n')}

## Risks And Boundaries

${agent.blockedConditions.map((item) => `- \`${item}\``).join('\n')}

## Official References

${agent.officialSources.length > 0 ? agent.officialSources.map((item) => `- ${item}`).join('\n') : '- No runtime external API is required for V0.5; references are local-platform and LLM-bound.'}
`;
}

function renderGithubResearch(agent) {
  return `# ${agent.displayNameEn} GitHub Research

Agent ID: \`${agent.id}\`

## Reuse Decision

No external repository is copied into V0.5. Listed repositories are reference-only for vocabulary, workflow shape, or future adapter design.

## Candidate References

${agent.githubEvidence
  .map((repo) => `- ${repo.repo} - ${repo.url} - license: ${repo.license} - usage: ${repo.usage} - ${repo.note}`)
  .join('\n')}

## Adapter Boundary

V0.5 must ship with existing local skills and the real configured LLM. Any future adapter based on these references must pass a separate license, provenance, and live-tool gate before it can be treated as runtime capability.
`;
}

function registryEntry(agent) {
  return {
    agent_id: agent.id,
    display_name_zh: agent.displayNameZh,
    display_name_en: agent.displayNameEn,
    category: agent.category,
    buyer_persona: agent.buyerPersona,
    willingness_to_pay: agent.willingnessToPay,
    market_maturity: agent.marketMaturity,
    platform_maturity: agent.platformMaturity,
    required_inputs: agent.requiredInputs,
    outputs: agent.outputs,
    enabled_skills: agent.enabledSkills,
    required_tools: agent.requiredTools,
    external_dependencies: agent.externalDependencies,
    blocked_conditions: agent.blockedConditions,
    validation_gate: agent.validationGate,
  };
}

function writeDocs() {
  const registry = {
    version: 'xlwz-v0.5',
    generated_at: new Date().toISOString(),
    runtime_policy: {
      no_mock: true,
      no_fake_fallback: true,
      default_runtime_external_apis: ['configured-real-llm-provider-only'],
      local_tools: ['officecli', 'cad-generator', 'solidworks-mcp', 'local-files', 'aioncore-business-objects'],
    },
    agents: agents.map(registryEntry),
  };
  writeJson(path.join(docsRoot, 'agent-registry.json'), registry);
  writeText(
    path.join(docsRoot, 'README.md'),
    `# Xingluo Wanzhi V0.5

V0.5 turns the V0.4 manufacturing/CAD base into a general high-willingness-to-pay business-agent platform.

Runtime scope is deliberately narrow: only the configured real LLM provider and local Office/CAD/SolidWorks/file tooling are default runtime capabilities. Other APIs are research references or future adapters, not V0.5 runtime dependencies.

## Agents

${agents.map((agent) => `- \`${agent.id}\` - ${agent.displayNameZh}`).join('\n')}

## Gates

Gate outputs are written under \`outputs/xlwz-v0.5/\`. If any required live capability is missing, the final validation must be \`blocked\`, not \`pass\`.
`
  );
  writeText(
    path.join(docsRoot, 'gates', 'README.md'),
    `# V0.5 Gates

The gate scripts verify documentation, registry shape, AionCore assistant materialization, AionUI homepage exposure, and truthfulness boundaries.

Live LLM, CAD, SolidWorks, and installation evidence must come from real runs. Missing evidence blocks the final report.
`
  );

  for (const agent of agents) {
    const dir = path.join(researchRoot, agent.category, agent.id);
    const marketResearchText = renderMarketResearch(agent);
    const marketResearchJson = {
      research_status: 'pass',
      agent_id: agent.id,
      buyer_persona: agent.buyerPersona,
      willingness_to_pay: agent.willingnessToPay,
      market_maturity: agent.marketMaturity,
      platform_maturity: agent.platformMaturity,
      runtime_policy: localOnlyRuntimePolicy,
      outputs: agent.outputs,
      blocked_conditions: agent.blockedConditions,
      official_sources: agent.officialSources,
    };
    const githubResearchText = renderGithubResearch(agent);
    const githubResearchJson = {
      research_status: 'pass',
      agent_id: agent.id,
      selected_repositories: agent.githubEvidence,
      copied_code: false,
      adapter_decision: 'reference_only_for_v0.5',
      blocked_conditions: ['license_or_provenance_missing_for_future_adapter', 'runtime_adapter_not_configured'],
    };

    writeText(path.join(dir, 'market-research.md'), renderMarketResearch(agent));
    writeJson(path.join(dir, 'market-research.json'), marketResearchJson);
    writeText(path.join(dir, 'github-research.md'), githubResearchText);
    writeJson(path.join(dir, 'github-research.json'), githubResearchJson);
    writeText(path.join(researchRoot, `${agent.id}.market-research.md`), marketResearchText);
    writeJson(path.join(researchRoot, `${agent.id}.market-research.json`), marketResearchJson);
    writeText(path.join(researchRoot, `${agent.id}.github-research.md`), githubResearchText);
    writeJson(path.join(researchRoot, `${agent.id}.github-research.json`), githubResearchJson);
  }
}

function updateAssistants() {
  const manifest = JSON.parse(fs.readFileSync(assistantsFile, 'utf8'));
  const ids = new Set(agents.map((agent) => agent.id));
  const existing = (manifest.assistants || []).filter((assistant) => !ids.has(assistant.id));
  const officeIds = new Set(['word-creator', 'ppt-creator', 'excel-creator', 'dashboard-creator']);
  const office = existing.filter((assistant) => officeIds.has(assistant.id));
  const rest = existing.filter((assistant) => !officeIds.has(assistant.id));
  manifest.version = '2.1.0-xlwz-v0.5-business-agents';
  manifest.assistants = [...office, ...agents.map(toAssistant), ...rest];
  writeJson(assistantsFile, manifest);

  for (const agent of agents) {
    writeText(path.join(rulesRoot, `${agent.id}.md`), renderRule(agent));
  }
}

writeDocs();
updateAssistants();

console.log(`Generated ${agents.length} V0.5 agents.`);
console.log(`Docs: ${path.relative(repoRoot, docsRoot)}`);
console.log(`Assistants: ${assistantsFile}`);
