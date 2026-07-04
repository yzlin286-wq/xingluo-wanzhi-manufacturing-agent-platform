#!/usr/bin/env node
/**
 * Generate product-manager due-diligence dossiers for all built-in assistants.
 *
 * The data below is curated from public documentation, papers, product pages,
 * public case studies, and open-source repositories. It is intentionally not a
 * runtime integration plan: these sources are development-time evidence only.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const coreRoot = path.resolve(repoRoot, '..', 'AionCore');
const assistantsFile = path.join(coreRoot, 'crates', 'aionui-app', 'assets', 'builtin-assistants', 'assistants.json');
const docsRoot = path.join(repoRoot, 'docs', 'xlwz-builtins-due-diligence');
const dossiersRoot = path.join(docsRoot, 'dossiers');
const outputsRoot = path.join(repoRoot, 'outputs', 'xlwz-builtins-due-diligence');

const STATUS = new Set(['pass', 'partial', 'blocked', 'kill']);

const sources = {
  pyDocxDocs: {
    title: 'python-docx documentation',
    url: 'https://python-docx.readthedocs.io/',
    type: 'official_doc',
    supports: 'Programmatic creation and update of DOCX files.',
  },
  pyDocxGithub: {
    title: 'python-docx GitHub repository',
    url: 'https://github.com/python-openxml/python-docx',
    type: 'github_repo',
    supports: 'Open-source implementation for reading, creating, and updating Word files.',
  },
  pptxGenHome: {
    title: 'PptxGenJS home',
    url: 'https://gitbrent.github.io/PptxGenJS/',
    type: 'official_doc',
    supports: 'Programmatic PowerPoint generation with demos and TypeScript definitions.',
  },
  pptxGenQuickStart: {
    title: 'PptxGenJS quick start',
    url: 'https://gitbrent.github.io/PptxGenJS/docs/quick-start/',
    type: 'official_doc',
    supports: 'Minimal reproducible workflow for creating PPTX files.',
  },
  pptxGenGithub: {
    title: 'PptxGenJS GitHub repository',
    url: 'https://github.com/gitbrent/PptxGenJS',
    type: 'github_repo',
    supports: 'Open-source PPTX generation implementation used from Node and browser contexts.',
  },
  sheetjsDocs: {
    title: 'SheetJS documentation',
    url: 'https://docs.sheetjs.com/docs/',
    type: 'official_doc',
    supports: 'Spreadsheet parsing and workbook generation workflows.',
  },
  sheetjsWrite: {
    title: 'SheetJS writing files documentation',
    url: 'https://docs.sheetjs.com/docs/api/write-options/',
    type: 'official_doc',
    supports: 'Export of workbook objects to XLSX and other formats.',
  },
  sheetjsGithub: {
    title: 'SheetJS GitHub repository',
    url: 'https://github.com/SheetJS/sheetjs',
    type: 'github_repo',
    supports: 'Open-source spreadsheet data toolkit implementation.',
  },
  copilot365: {
    title: 'Microsoft 365 Copilot overview',
    url: 'https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-overview',
    type: 'official_doc',
    supports: 'Document, presentation, spreadsheet, and meeting productivity AI patterns.',
  },
  powerBiCases: {
    title: 'Power BI case studies',
    url: 'https://poweredbypowerbi.com/case-studies/',
    type: 'customer_case',
    supports: 'Dashboard and analytics delivery examples for business users.',
  },
  fabricGallery: {
    title: 'Power BI sample datasets',
    url: 'https://learn.microsoft.com/en-us/power-bi/create-reports/sample-datasets',
    type: 'official_doc',
    supports: 'Sample dashboards and datasets for reproducible analytics report workflows.',
  },

  aiProcurement: {
    title: 'AI procurement use cases and case studies',
    url: 'https://aimultiple.com/ai-procurement',
    type: 'industry_article',
    supports: 'Procurement use cases such as spend classification, supplier risk, and compliance monitoring.',
  },
  odooRfq: {
    title: 'Odoo RFQ documentation',
    url: 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html',
    type: 'official_doc',
    supports: 'RFQ workflow with multiple vendors, prices, delivery times, and purchase confirmation.',
  },
  odooVendorPricelist: {
    title: 'Odoo vendor pricelist documentation',
    url: 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/purchase/products/pricelist.html',
    type: 'official_doc',
    supports: 'Vendor price import/export and supplier pricing records.',
  },
  erpnextProcurement: {
    title: 'ERPNext open-source procurement',
    url: 'https://frappe.io/erpnext/open-source-procurement',
    type: 'product_doc',
    supports: 'Supplier quotation comparison and buying workflow evidence.',
  },
  openProcurement: {
    title: 'OpenProcurement GitHub organization',
    url: 'https://github.com/openprocurement',
    type: 'open_source_project',
    supports: 'Public procurement-related open-source projects and data models.',
  },
  githubProcurement: {
    title: 'GitHub procurement topic',
    url: 'https://github.com/topics/procurement',
    type: 'github_topic',
    supports: 'Public procurement-related software repositories.',
  },
  kavidaQuoteComparison: {
    title: 'Kavida quote comparison use case',
    url: 'https://www.kavida.ai/use-cases/quote-comparison/',
    type: 'product_doc',
    supports: 'Supplier quote comparison workflow and buyer-facing outcomes.',
  },
  tericRfqCase: {
    title: 'Teric RFQ automation case study',
    url: 'https://www.terictechnology.com/our-work/faster-quotes-smarter-wins/',
    type: 'customer_case',
    supports: 'RFQ automation results, productivity improvement, and savings evidence.',
  },
  spiralRfq: {
    title: 'AI manufacturing RFQ automation',
    url: 'https://spiralscout.com/blog/ai-manufacturing-rfq-automation',
    type: 'industry_article',
    supports: 'Manufacturing RFQ extraction, quoting, workflow mapping, and implementation cautions.',
  },

  azureInvoice: {
    title: 'Azure Document Intelligence invoice model',
    url: 'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0',
    type: 'official_doc',
    supports: 'Invoice extraction of fields and line items from PDFs, scans, and images.',
  },
  azureDocModels: {
    title: 'Azure Document Intelligence model overview',
    url: 'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/model-overview?view=doc-intel-4.0.0',
    type: 'official_doc',
    supports: 'Prebuilt document models including invoices.',
  },
  coupaApCases: {
    title: 'Dynamics 365 automated vendor invoicing overview',
    url: 'https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/auto-vendr-invc-process',
    type: 'official_doc',
    supports: 'Automated vendor invoice processing workflow and benefits in Dynamics 365 Finance.',
  },
  auxisApCase: {
    title: 'Auxis AP automation retailer case study',
    url: 'https://www.auxis.com/case-study/accounts-payable-automation-case-study-for-retailer/',
    type: 'customer_case',
    supports: 'Touchless invoice processing and AP automation case evidence.',
  },
  rampApCases: {
    title: 'Ramp AP automation case studies',
    url: 'https://ramp.com/blog/accounts-payable/ap-automation-case-studies',
    type: 'customer_case',
    supports: 'AI-powered invoice extraction, routing, approval, and ERP sync patterns.',
  },
  invoiceAiGithub: {
    title: 'Invoice Processing AI GitHub repository',
    url: 'https://github.com/ypratap11/invoice-processing-ai',
    type: 'github_repo',
    supports: 'End-to-end invoice processing built around Google Document AI.',
  },
  invoiceGptGithub: {
    title: 'GPT-4o invoice processing GitHub repository',
    url: 'https://github.com/ruizguille/invoice-processing',
    type: 'github_repo',
    supports: 'PDF invoice extraction, validation, analysis, and Excel report generation.',
  },
  journalAccountancyAi: {
    title: 'Real-life ways accountants are using AI',
    url: 'https://www.journalofaccountancy.com/issues/2025/jun/real-life-ways-accountants-are-using-ai/',
    type: 'industry_article',
    supports: 'Accounting memo, analysis, and RAG usage patterns in finance work.',
  },

  geoPaper: {
    title: 'GEO: Generative Engine Optimization',
    url: 'https://arxiv.org/abs/2311.09735',
    type: 'paper',
    supports: 'Academic definition and experiments for generative engine optimization.',
  },
  aiVisibilityPaper: {
    title: 'Measuring Brand Visibility Across AI Search Engines',
    url: 'https://arxiv.org/abs/2606.20065',
    type: 'paper',
    supports: 'Measurement of brand visibility across AI engines.',
  },
  openaiWebSearch: {
    title: 'OpenAI web search documentation',
    url: 'https://developers.openai.com/api/docs/guides/tools-web-search',
    type: 'official_doc',
    supports: 'Grounded web search with citations in model responses.',
  },
  geminiGrounding: {
    title: 'Gemini grounding with Google Search',
    url: 'https://ai.google.dev/gemini-api/docs/google-search',
    type: 'official_doc',
    supports: 'Real-time Google Search grounding and citation metadata.',
  },
  semanticScholarApi: {
    title: 'Semantic Scholar Academic Graph API',
    url: 'https://www.semanticscholar.org/product/api',
    type: 'official_doc',
    supports: 'Publication, author, citation, and venue search API for research workflows.',
  },
  openAlexDocs: {
    title: 'OpenAlex documentation',
    url: 'https://docs.openalex.org/',
    type: 'official_doc',
    supports: 'Open scholarly graph API for literature and research intelligence.',
  },
  goFishGeoCase: {
    title: 'GEO case study from Go Fish Digital',
    url: 'https://gofishdigital.com/blog/generative-engine-optimization-geo-case-study-driving-leads/',
    type: 'customer_case',
    supports: 'Applied GEO work across AI search environments and measured lead impact.',
  },
  techRadarAso: {
    title: 'Agentic search optimization and brand visibility',
    url: 'https://www.techradar.com/pro/agentic-search-optimization-reshapes-brand-visibility-in-ai-search',
    type: 'industry_article',
    supports: 'AI-search brand visibility and cross-channel signal consistency.',
  },

  cadqueryDocs: {
    title: 'CadQuery documentation',
    url: 'https://cadquery.readthedocs.io/',
    type: 'official_doc',
    supports: 'Python parametric CAD modeling and STEP-capable output.',
  },
  cadqueryImportExport: {
    title: 'CadQuery import/export documentation',
    url: 'https://cadquery.readthedocs.io/en/latest/importexport.html',
    type: 'official_doc',
    supports: 'Import/export file formats for CadQuery including STEP/DXF-related workflows.',
  },
  cadqueryGithub: {
    title: 'CadQuery GitHub repository',
    url: 'https://github.com/CadQuery/cadquery',
    type: 'github_repo',
    supports: 'Open-source parametric CAD implementation.',
  },
  freecadPython: {
    title: 'FreeCAD Python scripting tutorial',
    url: 'https://wiki.freecad.org/Python_scripting_tutorial',
    type: 'official_doc',
    supports: 'Python automation examples inside FreeCAD.',
  },
  freecadBasics: {
    title: 'FreeCAD scripting basics',
    url: 'https://wiki.freecad.org/FreeCAD_Scripting_Basics',
    type: 'official_doc',
    supports: 'FreeCAD automation and object model access from Python.',
  },
  occtStep: {
    title: 'Open CASCADE STEP translator guide',
    url: 'https://dev.opencascade.org/doc/overview/html/occt_user_guides__step.html',
    type: 'official_doc',
    supports: 'STEP read/write capabilities in the OCCT CAD kernel.',
  },
  awesomeCadquery: {
    title: 'Awesome CadQuery',
    url: 'https://github.com/CadQuery/awesome-cadquery',
    type: 'github_repo',
    supports: 'Real CadQuery project examples including electronics and generated STEP assets.',
  },
  occtCadAssistant: {
    title: 'Open Cascade CAD Assistant',
    url: 'https://www.opencascade.com/products/cad-assistant/',
    type: 'product_doc',
    supports: 'CAD file reading and neutral-format conversion use cases.',
  },

  solidworksApiWelcome: {
    title: 'GitHub solidworks-api topic',
    url: 'https://github.com/topics/solidworks-api',
    type: 'github_topic',
    supports: 'Public SOLIDWORKS API repositories, macros, export utilities, and examples.',
  },
  codestackSolidworks: {
    title: 'CodeStack SOLIDWORKS API examples',
    url: 'https://www.codestack.net/solidworks-api/',
    type: 'implementation_guide',
    supports: 'Macro, add-in, and standalone SOLIDWORKS automation examples.',
  },
  codestackDrawings: {
    title: 'CodeStack drawing automation',
    url: 'https://www.codestack.net/solidworks-api/document/drawing/',
    type: 'implementation_guide',
    supports: 'Drawing views, annotations, dimensions, and sheet automation.',
  },
  codestackMotion: {
    title: 'CodeStack motion study automation',
    url: 'https://www.codestack.net/solidworks-api/motion-study/',
    type: 'implementation_guide',
    supports: 'SOLIDWORKS Motion Study API examples.',
  },
  solidworksPdfData: {
    title: 'CodeStack holes table macro',
    url: 'https://www.codestack.net/solidworks-api/document/tables/insert-holes-table/',
    type: 'implementation_guide',
    supports: 'Drawing table automation and preselection discipline for hole-related documentation.',
  },
  rylanSolidworks: {
    title: 'SolidWorks Automation Tool GitHub repository',
    url: 'https://github.com/RylanLN/SolidWorks-Automation-Tool',
    type: 'github_repo',
    supports: 'Processing part files, generating engineering drawings, and exporting manufacturing files.',
  },
  codestackExamples: {
    title: 'codestackdev SOLIDWORKS API examples',
    url: 'https://github.com/codestackdev/solidworks-api-examples',
    type: 'github_repo',
    supports: 'Public examples for SOLIDWORKS add-ins, geometry APIs, and document automation.',
  },
  xarialExamples: {
    title: 'xarial xCAD examples',
    url: 'https://github.com/xarial/xcad-examples',
    type: 'github_repo',
    supports: 'SOLIDWORKS-related add-in and event handling examples.',
  },
  bluebyteBatchPdf: {
    title: 'Batch rebuild and export SOLIDWORKS drawings to PDF',
    url: 'https://bluebyte.biz/macros/solidworks-macro-to-batch-rebuild-and-export-drawings-to-pdf/',
    type: 'implementation_guide',
    supports: 'Batch drawing rebuild and PDF export macro workflow.',
  },
  cadInnovationsExport: {
    title: 'SOLIDWORKS export to DXF and PDF',
    url: 'https://cadinnovations.ca/solidworks-api-tip-3-export-to-dxf-pdf/',
    type: 'implementation_guide',
    supports: 'Exporting sheet metal DXF and drawings to PDF through API patterns.',
  },
  cadCoderFillet: {
    title: 'SOLIDWORKS macro create fillet',
    url: 'https://thecadcoder.com/solidworks-macros/create-fillet/',
    type: 'implementation_guide',
    supports: 'FeatureFillet automation with SOLIDWORKS VBA macros.',
  },
  solidworksHoleWizard: {
    title: 'The CAD Coder SOLIDWORKS extrude macro',
    url: 'https://thecadcoder.com/solidworks-macros/create-extrude-feature/',
    type: 'implementation_guide',
    supports: 'Feature creation through SOLIDWORKS VBA macro patterns.',
  },

  odooManufacturing: {
    title: 'Odoo Manufacturing documentation',
    url: 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing.html',
    type: 'official_doc',
    supports: 'Manufacturing orders, work center control, shop-floor feedback, and maintenance hooks.',
  },
  odooBom: {
    title: 'Odoo bill of materials documentation',
    url: 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html',
    type: 'official_doc',
    supports: 'BOM components, quantities, operations, and manufacturing instructions.',
  },
  erpnextManufacturing: {
    title: 'ERPNext manufacturing documentation',
    url: 'https://docs.frappe.io/erpnext/manufacturing',
    type: 'official_doc',
    supports: 'BOM, work orders, job cards, production planning, and quality control.',
  },
  deepwikiWorkOrders: {
    title: 'ERPNext work orders and production source walkthrough',
    url: 'https://deepwiki.com/frappe/erpnext/6.2-work-orders-and-production',
    type: 'code_analysis',
    supports: 'Work order lifecycle, production plan integration, and source file references.',
  },
  leewayManufacturingAi: {
    title: 'AI use cases in manufacturing',
    url: 'https://www.leewayhertz.com/ai-use-cases-in-manufacturing/',
    type: 'industry_article',
    supports: 'Manufacturing AI opportunity mapping and subprocess-level use cases.',
  },
  automationAnywhereManufacturing: {
    title: 'Automation Anywhere manufacturing solutions',
    url: 'https://www.automationanywhere.com/solutions/manufacturing',
    type: 'product_doc',
    supports: 'Alarm-to-work-order, maintenance scheduling, and parts coordination agent patterns.',
  },
  datamaticsManufacturing: {
    title: 'Agentic AI manufacturing use cases',
    url: 'https://www.datamatics.com/technology/ai-and-cognitive-sciences/agenticai/use-cases/manufacturing',
    type: 'industry_article',
    supports: 'Manufacturing AI use case inventory across quality, maintenance, scheduling, and digital twins.',
  },

  axiomContractReview: {
    title: 'AI contract review and analysis',
    url: 'https://www.axiomlaw.com/blog/ai-contract-review-and-analysis-what-legal-teams-need-to-know',
    type: 'industry_article',
    supports: 'Contract playbooks, issue spotting, and real-world evaluation cautions.',
  },
  githubContractAnalysis: {
    title: 'GitHub contract-analysis topic',
    url: 'https://github.com/topics/contract-analysis',
    type: 'github_topic',
    supports: 'Public contract-analysis projects and legal extraction tools.',
  },
  contractNli: {
    title: 'ContractNLI dataset',
    url: 'https://stanfordnlp.github.io/contract-nli/',
    type: 'dataset',
    supports: 'Contract review as document-level natural language inference.',
  },
  deepRfp: {
    title: 'DeepRFP product page',
    url: 'https://deeprfp.com/',
    type: 'product_doc',
    supports: 'RFP analysis, risk organization, and proposal drafting workspace.',
  },
  inventiveAi: {
    title: 'Inventive AI RFP software',
    url: 'https://www.inventive.ai/',
    type: 'product_doc',
    supports: 'RFP response automation, questionnaire handling, and proposal generation claims.',
  },
  dreamAiRfpCase: {
    title: 'DreamAI RFP response multi-agent case study',
    url: 'https://dreamai.io/automating-rfp-responseprocesseswith-ai-drivenmulti-agent-systems/',
    type: 'customer_case',
    supports: 'Multi-agent RFP response workflow with human-in-the-loop review.',
  },
  hsoRfpCase: {
    title: 'PandaDoc AI RFP response guide',
    url: 'https://www.pandadoc.com/blog/ai-rfp-response/',
    type: 'industry_article',
    supports: 'RFP response workflow, answer drafting, review, and proposal-tool positioning.',
  },
  appliedAiLegalExtraction: {
    title: 'Applied AI legal extraction experiment',
    url: 'https://www.applied-ai.com/open-source/enterprise-agents/legal-extraction/',
    type: 'open_source_project',
    supports: 'Structured extraction of risk clauses from commercial contracts.',
  },
  legalFlyLegalAi: {
    title: 'Generative AI for legal teams',
    url: 'https://www.legalfly.com/post/generative-ai-legal-teams',
    type: 'industry_article',
    supports: 'Contract drafting, review, legal summarization, and compliance workflows.',
  },
};

const bundles = {
  office: [
    'pyDocxDocs',
    'pyDocxGithub',
    'pptxGenHome',
    'pptxGenQuickStart',
    'pptxGenGithub',
    'sheetjsDocs',
    'sheetjsWrite',
    'sheetjsGithub',
    'copilot365',
    'powerBiCases',
    'fabricGallery',
  ],
  dashboard: [
    'powerBiCases',
    'fabricGallery',
    'copilot365',
    'sheetjsDocs',
    'sheetjsWrite',
    'sheetjsGithub',
    'pyDocxDocs',
    'pptxGenHome',
    'pptxGenGithub',
  ],
  procurement: [
    'aiProcurement',
    'odooRfq',
    'odooVendorPricelist',
    'erpnextProcurement',
    'openProcurement',
    'githubProcurement',
    'kavidaQuoteComparison',
    'tericRfqCase',
    'spiralRfq',
  ],
  finance: [
    'azureInvoice',
    'azureDocModels',
    'coupaApCases',
    'auxisApCase',
    'rampApCases',
    'invoiceAiGithub',
    'invoiceGptGithub',
    'journalAccountancyAi',
    'sheetjsDocs',
  ],
  research: [
    'geoPaper',
    'aiVisibilityPaper',
    'openaiWebSearch',
    'geminiGrounding',
    'semanticScholarApi',
    'openAlexDocs',
    'goFishGeoCase',
    'techRadarAso',
    'copilot365',
  ],
  contract: [
    'axiomContractReview',
    'githubContractAnalysis',
    'contractNli',
    'deepRfp',
    'inventiveAi',
    'dreamAiRfpCase',
    'hsoRfpCase',
    'appliedAiLegalExtraction',
    'legalFlyLegalAi',
  ],
  manufacturing: [
    'odooManufacturing',
    'odooBom',
    'erpnextManufacturing',
    'deepwikiWorkOrders',
    'leewayManufacturingAi',
    'automationAnywhereManufacturing',
    'datamaticsManufacturing',
    'spiralRfq',
    'tericRfqCase',
  ],
  cad: [
    'cadqueryDocs',
    'cadqueryImportExport',
    'cadqueryGithub',
    'freecadPython',
    'freecadBasics',
    'occtStep',
    'awesomeCadquery',
    'occtCadAssistant',
    'rylanSolidworks',
  ],
  solidworks: [
    'solidworksApiWelcome',
    'codestackSolidworks',
    'codestackDrawings',
    'codestackMotion',
    'solidworksPdfData',
    'rylanSolidworks',
    'codestackExamples',
    'xarialExamples',
    'bluebyteBatchPdf',
    'cadInnovationsExport',
    'cadCoderFillet',
    'solidworksHoleWizard',
  ],
};

const archetypeDefaults = {
  office: {
    buyer: 'Business operator, analyst, PM, or founder producing repeatable Office artifacts.',
    paidMotivation: 'Saves document production time while keeping final files editable in standard Office tools.',
    status: 'pass',
    score: 82,
    platformFit: 'Fits local Office file generation and real LLM planning; requires user-provided facts for factual reports.',
    gaps: ['No external enterprise document system sync by default.', 'Factual claims require supplied data or grounded sources.'],
  },
  dashboard: {
    buyer: 'Owner, operations lead, finance lead, or growth manager who needs recurring KPI visibility.',
    paidMotivation: 'Turns local tables and business objects into digestible dashboards and executive narratives.',
    status: 'partial',
    score: 72,
    platformFit: 'Useful with imported spreadsheets or generated artifacts; blocked when no business data exists.',
    gaps: ['No live BI warehouse connector by default.', 'Cannot claim real-time metrics without imported data.'],
  },
  procurement: {
    buyer: 'Procurement manager, supply-chain lead, founder, or operations owner comparing supplier options.',
    paidMotivation: 'Directly targets cost, lead time, terms, and supplier risk decisions.',
    status: 'pass',
    score: 84,
    platformFit: 'Fits local RFQ, quote, and spreadsheet comparison workflows; ERP synchronization stays out of scope.',
    gaps: ['No ERP write-back or supplier portal integration by default.', 'No generated prices without real quotes.'],
  },
  finance: {
    buyer: 'Finance, AP, admin, tax organizer, or SMB owner organizing invoices and financial documents.',
    paidMotivation: 'Reduces manual ledger preparation and document reconciliation effort.',
    status: 'partial',
    score: 74,
    platformFit: 'Works for provided PDFs, images, text, and spreadsheets when readable by local tools or a vision-capable model.',
    gaps: ['No formal tax filing or regulated advice.', 'Image/PDF extraction blocks if no vision/OCR path is available.'],
  },
  research: {
    buyer: 'Research, market, strategy, SEO, or product team needing source-grounded analysis.',
    paidMotivation: 'Compresses source discovery, synthesis, and report drafting when citations are verifiable.',
    status: 'blocked',
    score: 58,
    platformFit: 'Current runtime can synthesize supplied sources; live search claims require a verified grounding provider.',
    gaps: ['Live web search and citations are not enabled by default.', 'Must not invent references, rankings, or literature.'],
  },
  contract: {
    buyer: 'Sales, legal operations, bid, or procurement team reviewing contracts, RFPs, and response packages.',
    paidMotivation: 'Speeds review, risk extraction, compliance matrix creation, and bid/no-bid triage.',
    status: 'partial',
    score: 71,
    platformFit: 'Works on local files with explicit citation to source positions; legal advice and portal submission stay blocked.',
    gaps: ['Not a licensed legal opinion.', 'Needs source documents and approved playbooks for strong recommendations.'],
  },
  manufacturing: {
    buyer: 'Manufacturing owner, planner, quality engineer, maintenance lead, or quoting team.',
    paidMotivation: 'Turns messy manufacturing documents into structured decisions, checklists, and planning artifacts.',
    status: 'partial',
    score: 70,
    platformFit: 'Useful with local drawings, BOMs, routings, work orders, and user-provided business data.',
    gaps: ['No MES/ERP/PLC integration by default.', 'Formal schedules, costs, and release decisions require plant data.'],
  },
  cad: {
    buyer: 'Mechanical engineer, CAD operator, CNC programmer, or technical sales engineer.',
    paidMotivation: 'Reduces repetitive CAD generation, review preparation, and manufacturing-document handoff.',
    status: 'pass',
    score: 80,
    platformFit: 'Fits local CAD Generator and file artifact validation; formal manufacturing approval still needs engineering review.',
    gaps: ['No default CAM quoting database.', 'Generated geometry must be validated with real files and screenshots.'],
  },
  solidworks: {
    buyer: 'SOLIDWORKS engineer, CAD automation owner, fixture designer, or manufacturing engineering team.',
    paidMotivation: 'Automates repetitive SOLIDWORKS operations, exports, drawings, and parameterized modeling.',
    status: 'partial',
    score: 73,
    platformFit: 'Strong when local SOLIDWORKS COM is available and validated; otherwise must block explicitly.',
    gaps: ['Requires installed/licensed SOLIDWORKS and healthy COM/type library.', 'Must manage document cleanup and user confirmation for destructive edits.'],
  },
};

const agentOverrides = {
  'word-creator': { archetype: 'office', score: 86, acceptance: 'Create a DOCX report from supplied source data with headings, tables, citations, and evidence notes.' },
  'ppt-creator': { archetype: 'office', score: 84, acceptance: 'Create a PPTX proposal from supplied brief, charts, and company facts; output editable slides.' },
  'excel-creator': { archetype: 'office', score: 86, acceptance: 'Create an XLSX workbook with formulas, charts, and validation from supplied tabular data.' },
  'dashboard-creator': { archetype: 'dashboard', score: 76, acceptance: 'Build a dashboard report from imported spreadsheet/business-object data and label missing metrics.' },
  'geo-visibility-agent': { archetype: 'research', score: 46, acceptance: 'Run grounded visibility checks only when web-search citations are returned by the provider.' },
  'procurement-compare-agent': { archetype: 'procurement', score: 85, acceptance: 'Compare at least two real supplier quotes and produce a recommendation with evidence table.' },
  'invoice-organizer-agent': { archetype: 'finance', score: 76, acceptance: 'Extract fields from provided invoices and generate a ledger plus extraction confidence report.' },
  'finance-tax-organizer-agent': { archetype: 'finance', score: 68, acceptance: 'Organize supplied finance/tax documents into a checklist, ledger, and risk notes without filing advice.' },
  'research-project-agent': { archetype: 'research', status: 'partial', score: 66, acceptance: 'Create a literature/project brief from user-supplied papers or verified scholarly APIs.' },
  'deep-research-agent': { archetype: 'research', score: 48, acceptance: 'Produce a cited deep-research report only with live grounding/citation evidence.' },
  'inquiry-analysis-agent': { archetype: 'manufacturing', score: 74, acceptance: 'Analyze a real customer inquiry package and list missing technical/commercial fields.' },
  'drawing-quote-agent': { archetype: 'cad', status: 'partial', score: 72, acceptance: 'Estimate from provided drawings/CAD and mark formal quote blocked when cost tables are missing.' },
  'cad-2d-3d-agent': { archetype: 'cad', score: 81, acceptance: 'Generate or convert real CAD artifacts and verify non-empty STEP/PNG/facts outputs.' },
  'dfm-cnc-review-agent': { archetype: 'cad', status: 'partial', score: 73, acceptance: 'Review provided CAD/drawing for DFM risks and mark review as non-approval.' },
  'contract-bid-agent': { archetype: 'contract', score: 72, acceptance: 'Parse local contract/RFP files and output risk table, compliance matrix, and missing items.' },
  'boss-dashboard-agent': { archetype: 'dashboard', score: 70, acceptance: 'Summarize imported business data into owner KPIs and block when no data is present.' },
  'manufacturing-cad-router': { archetype: 'cad', status: 'partial', score: 74, acceptance: 'Route a CAD/manufacturing request to generator, review, or SolidWorks path with missing-tool blockers.' },
  'parametric-cad-workbench': { archetype: 'cad', score: 83, acceptance: 'Generate a parameterized model from explicit dimensions and validate CAD artifacts.' },
  'dfm-cnc-reviewer': { archetype: 'cad', status: 'partial', score: 74, acceptance: 'Produce CNC manufacturability risks from real geometry and process assumptions.' },
  'commercial-cad-cam-advisor': { archetype: 'cad', status: 'partial', score: 66, acceptance: 'Advise CAD/CAM workflow choices from user-supplied machine/process constraints.' },
  'manufacturing-ops-planner': { archetype: 'manufacturing', score: 70, acceptance: 'Draft an operations plan from provided demand, routing, capacity, and staffing assumptions.' },
  'quality-apqp-agent': { archetype: 'manufacturing', score: 68, acceptance: 'Build APQP/control-plan draft from supplied part, process, and customer requirements.' },
  'maintenance-reliability-agent': { archetype: 'manufacturing', status: 'partial', score: 64, acceptance: 'Turn supplied failure logs or maintenance history into reliability actions and blockers.' },
  'machine-tending-cell-agent': { archetype: 'manufacturing', status: 'blocked', score: 42, acceptance: 'Only produce a concept checklist; real cell design requires machine, robot, PLC, safety, and integrator data.' },
  'inquiry-rfq-agent': { archetype: 'procurement', status: 'partial', score: 76, acceptance: 'Turn a real RFQ/inquiry into structured requirements and supplier/customer response questions.' },
  'solution-proposal-agent': { archetype: 'contract', status: 'partial', score: 70, acceptance: 'Draft a proposal from local RFP/customer notes and cite source sections.' },
  'quotation-agent': { archetype: 'manufacturing', status: 'partial', score: 69, acceptance: 'Create an estimate from real BOM/routing/cost inputs and block formal quote without cost basis.' },
  'bom-routing-agent': { archetype: 'manufacturing', status: 'partial', score: 72, acceptance: 'Extract or draft BOM/routing from real product/process inputs and flag unknown operations.' },
  'work-order-agent': { archetype: 'manufacturing', status: 'partial', score: 70, acceptance: 'Create work-order instructions from supplied BOM, routing, due date, and shop-floor assumptions.' },
  'production-scheduling-agent': { archetype: 'manufacturing', status: 'partial', score: 66, acceptance: 'Draft a schedule from capacity/order data and mark optimizer/ERP sync unavailable.' },
  'drawing-document-agent': { archetype: 'cad', status: 'partial', score: 75, acceptance: 'Generate drawing-document package from real CAD/drawing files with traceability.' },
  'knowledge-qa-agent': { archetype: 'research', status: 'partial', score: 72, acceptance: 'Answer only from supplied local knowledge files with citations; block unsupported claims.' },
  'after-sales-service-agent': { archetype: 'manufacturing', status: 'partial', score: 68, acceptance: 'Use supplied manuals/tickets to draft service triage and missing-info list.' },
  'management-dashboard-agent': { archetype: 'dashboard', score: 72, acceptance: 'Create management dashboard from imported business objects and block missing KPIs.' },
  'cad-capability-router': { archetype: 'cad', status: 'partial', score: 74, acceptance: 'Route CAD tasks based on requested file type, available tools, and validation requirements.' },
  'solidworks-session-preflight': { archetype: 'solidworks', status: 'pass', score: 78, acceptance: 'Check local SOLIDWORKS process/COM health and return exact blocker if unavailable.' },
  'solidworks-general-automation': { archetype: 'solidworks', score: 76, acceptance: 'Run a safe SOLIDWORKS macro/API action only after preflight and explicit file target.' },
  'solidworks-part-modeling': { archetype: 'solidworks', score: 76, acceptance: 'Create or edit a part from explicit dimensions and save traceable SLDPRT/STEP outputs.' },
  'solidworks-parametric-parts': { archetype: 'solidworks', score: 78, acceptance: 'Drive parametric part changes from named variables/configurations and verify exported files.' },
  'solidworks-assembly-mates': { archetype: 'solidworks', status: 'partial', score: 70, acceptance: 'Create assembly/mates only from real components and mate definitions; block ambiguous constraints.' },
  'solidworks-drawing-3d-to-2d': { archetype: 'solidworks', status: 'partial', score: 74, acceptance: 'Generate drawing/PDF/DXF from real 3D model and validate views/dimensions.' },
  'solidworks-export-review': { archetype: 'solidworks', status: 'partial', score: 75, acceptance: 'Export PDF/DXF/STEP and record file existence, size, and source model traceability.' },
  'solidworks-motion-study': { archetype: 'solidworks', status: 'partial', score: 64, acceptance: 'Only run motion-study automation with explicit mates, motors, and simulation assumptions.' },
  'solidworks-threaded-holes': { archetype: 'solidworks', score: 74, acceptance: 'Create threaded/hole-wizard features from exact standard, size, depth, and placement.' },
  'solidworks-cnc-fillet-chamfer': { archetype: 'solidworks', score: 74, acceptance: 'Apply CNC-ready fillets/chamfers from explicit edge/radius rules and verify geometry.' },
  'solidworks-vibecad-planner': { archetype: 'solidworks', status: 'partial', score: 71, acceptance: 'Turn natural-language CAD intent into a structured SOLIDWORKS execution plan and blockers.' },
  'solidworks-api-safety': { archetype: 'solidworks', status: 'pass', score: 80, acceptance: 'Classify unsafe API operations and require explicit user/file confirmation before mutations.' },
  'sw-design-consultant': { archetype: 'solidworks', status: 'partial', score: 72, acceptance: 'Give design guidance grounded in supplied requirements and local SolidWorks capability state.' },
  'parametric-step-generator': { archetype: 'cad', score: 84, acceptance: 'Generate parameterized STEP artifacts with validation facts and image preview.' },
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function slugName(agent) {
  return agent.name_i18n?.['zh-CN'] || agent.name || agent.id;
}

function sourceObjects(ids) {
  return ids.map((id) => ({ id, ...sources[id] }));
}

function evidenceUrls(ids) {
  return sourceObjects(ids).map((source) => source.url);
}

function capabilityMatches(archetype, status) {
  if (status === 'pass') return true;
  if (archetype === 'solidworks') return false;
  if (archetype === 'research') return false;
  return status === 'partial';
}

function caseFrom(sourceId, organization, title, evidence, sourceType = sources[sourceId].type) {
  return {
    title,
    organization_or_project: organization,
    source_id: sourceId,
    evidence_url: sources[sourceId].url,
    source_type: sourceType,
    evidence_summary: evidence,
    pm_read: 'Real enough for product evidence, but the assistant must still cite user files or runtime tool outputs before making customer-specific claims.',
  };
}

function casesFor(agentId, archetype) {
  if (agentId === 'word-creator') {
    return [
      caseFrom('pyDocxDocs', 'python-docx project', 'DOCX report generation and editing', 'Official docs show programmatic headings, paragraphs, formatting, and document generation.'),
      caseFrom('pyDocxGithub', 'python-openxml/python-docx', 'Open-source Word document automation', 'Repository provides an implementation used for reading, creating, and updating DOCX files.'),
    ];
  }
  if (agentId === 'ppt-creator') {
    return [
      caseFrom('pptxGenQuickStart', 'PptxGenJS project', 'PowerPoint creation from JavaScript', 'Quick start documents a reproducible four-step PPTX creation flow.'),
      caseFrom('pptxGenGithub', 'gitbrent/PptxGenJS', 'Open-source PPTX generation library', 'Repository implements Node/browser PowerPoint generation compatible with standard presentation tools.'),
    ];
  }
  if (agentId === 'excel-creator') {
    return [
      caseFrom('sheetjsWrite', 'SheetJS project', 'Workbook export to XLSX', 'Official docs describe writing workbook objects to local files.'),
      caseFrom('sheetjsGithub', 'SheetJS/sheetjs', 'Spreadsheet data toolkit', 'Repository provides open-source spreadsheet parsing and generation evidence.'),
    ];
  }
  if (agentId.includes('dashboard')) {
    return [
      caseFrom('powerBiCases', 'Power BI dashboard implementers', 'Business dashboard case studies', 'Public case-study page documents dashboard and analytics deployments.'),
      caseFrom('fabricGallery', 'Microsoft Fabric community', 'Public dashboard gallery', 'Community gallery provides real dashboard examples and visual design patterns.'),
    ];
  }

  switch (archetype) {
    case 'procurement':
      return [
        caseFrom('odooRfq', 'Odoo Purchase', 'RFQ and supplier price workflow', 'Official documentation shows RFQs for vendors with prices and delivery times.'),
        caseFrom('tericRfqCase', 'Teric RFQ automation client', 'RFQ automation with productivity and savings metrics', 'Case study reports measurable quote-processing productivity and savings.'),
      ];
    case 'finance':
      return [
        caseFrom('azureInvoice', 'Microsoft Azure Document Intelligence', 'Prebuilt invoice extraction model', 'Official docs describe extracting fields and line items from PDFs, scans, and images.'),
        caseFrom('invoiceGptGithub', 'ruizguille/invoice-processing', 'GPT-4o invoice processing pipeline', 'Repository processes PDF invoices, validates data, performs analysis, and generates Excel output.'),
      ];
    case 'research':
      return [
        caseFrom('openaiWebSearch', 'OpenAI Responses API', 'Web-search grounded answers with citations', 'Official docs describe model access to up-to-date web information and sourced citations.'),
        caseFrom('semanticScholarApi', 'Semantic Scholar', 'Scholarly graph API for papers and citations', 'Official API supports paper, author, citation, and venue discovery for research agents.'),
      ];
    case 'contract':
      return [
        caseFrom('axiomContractReview', 'Axiom legal operations', 'Contract playbook and issue-spotting evaluation', 'Article describes real-world contract review mechanics and multi-team tool evaluation.'),
        caseFrom('contractNli', 'Stanford ContractNLI', 'Contract review benchmark dataset', 'Dataset frames contract review as document-level inference over contract text.'),
      ];
    case 'manufacturing':
      return [
        caseFrom('odooManufacturing', 'Odoo Manufacturing', 'Manufacturing orders and shop-floor work centers', 'Official docs describe manufacturing scheduling, work centers, and shop-floor feedback.'),
        caseFrom('erpnextManufacturing', 'ERPNext Manufacturing', 'BOM, work-order, job-card, and production planning workflow', 'Official docs show a full manufacturing workflow from BOM to production execution.'),
      ];
    case 'cad':
      return [
        caseFrom('cadqueryDocs', 'CadQuery project', 'Parametric CAD generation with STEP output', 'Official docs describe scriptable parametric CAD modeling and high-quality CAD exports.'),
        caseFrom('freecadPython', 'FreeCAD project', 'Python scripting for CAD automation', 'Official FreeCAD docs show Python scripting as an automation path for CAD workflows.'),
      ];
    case 'solidworks':
      return [
        caseFrom('solidworksApiWelcome', 'GitHub solidworks-api topic', 'Public SOLIDWORKS API macro and add-in ecosystem', 'GitHub topic page lists public SOLIDWORKS API repositories, macros, exporters, and add-in examples.'),
        caseFrom('rylanSolidworks', 'RylanLN/SolidWorks-Automation-Tool', 'Open-source SolidWorks processing and drawing automation', 'Repository automates part processing, engineering drawings, and manufacturing file exports.'),
      ];
    default:
      return [
        caseFrom('copilot365', 'Microsoft 365 Copilot', 'Productivity AI workflow reference', 'Official documentation frames AI-assisted Office productivity patterns.'),
        caseFrom('sheetjsDocs', 'SheetJS project', 'Spreadsheet workflow reference', 'Official docs provide real spreadsheet parsing and generation patterns.'),
      ];
  }
}

function usagePatternsFor(agent, archetype, bundle) {
  const first = sourceObjects(bundle).slice(0, 3);
  return [
    {
      pattern: 'Evidence-first intake',
      required_input: 'User-provided files, structured data, or a verified grounded source path.',
      output: 'A missing-info checklist before any claim that depends on unavailable data.',
      evidence_url: first[0].url,
    },
    {
      pattern: 'Structured artifact generation',
      required_input: 'Explicit task parameters and domain constraints.',
      output: 'Editable file, report, table, CAD artifact, or review matrix with source traceability.',
      evidence_url: first[1].url,
    },
    {
      pattern: 'Human review gate',
      required_input: 'Generated output and the source evidence used to create it.',
      output: 'PM-safe status: completed, estimate_only, review_completed_not_formal_approval, blocked, or missing.',
      evidence_url: first[2].url,
    },
  ];
}

function categoryFor(archetype) {
  return {
    office: 'office-productivity',
    dashboard: 'business-dashboard',
    procurement: 'procurement',
    finance: 'finance-docs',
    research: 'research-growth',
    contract: 'contract-bid',
    manufacturing: 'manufacturing-ops',
    cad: 'cad-manufacturing',
    solidworks: 'solidworks-automation',
  }[archetype];
}

function decisionFor(agent, archetype, defaults, override) {
  const status = override.status || defaults.status;
  if (status === 'pass') {
    return `PASS: ${agent.id} has real external usage evidence and a current local-platform path. It can be sold only with the stated input requirements and blocked conditions.`;
  }
  if (status === 'partial') {
    return `PARTIAL: ${agent.id} has real market/use evidence, but production delivery depends on user files, local tools, or domain data that must be verified per job.`;
  }
  if (status === 'blocked') {
    return `BLOCKED: ${agent.id} has real demand evidence, but the current default runtime lacks a required verified capability. It must block instead of simulating success.`;
  }
  return `KILL: ${agent.id} should not be positioned as a deliverable assistant until evidence and platform fit improve.`;
}

function dossierMarkdown(agent, dossier, sourceList) {
  const caseLines = dossier.real_cases
    .map(
      (item) =>
        `- ${item.title} (${item.organization_or_project}): ${item.evidence_summary} Source: ${item.evidence_url}`
    )
    .join('\n');
  const usageLines = dossier.usage_patterns
    .map((item) => `- ${item.pattern}: input=${item.required_input}; output=${item.output}; evidence=${item.evidence_url}`)
    .join('\n');
  const sourceLines = sourceList.map((source) => `- [${source.title}](${source.url}) - ${source.type}: ${source.supports}`).join('\n');
  return `# ${slugName(agent)} Due Diligence

Agent ID: \`${agent.id}\`

Status: \`${dossier.status}\`
Score: \`${dossier.score}\`
Category: \`${dossier.category}\`

## Product Verdict

${dossier.pm_decision}

## Target User And Paid Motivation

- Target user: ${dossier.target_user}
- Paid motivation: ${dossier.paid_motivation}

## Real Cases

${caseLines}

## Real Usage Patterns

${usageLines}

## Delivery Fit

- Current platform path: ${dossier.delivery_fit.current_platform_path}
- Acceptance task: ${dossier.delivery_fit.acceptance_task}
- Capability match: ${dossier.delivery_fit.has_current_platform_path}

## Boundaries And Gaps

${dossier.capability_gaps.map((gap) => `- ${gap}`).join('\n')}

## Evidence Sources

${sourceLines}
`;
}

function buildDossier(agent, homeVisibleIds) {
  const override = agentOverrides[agent.id];
  if (!override) throw new Error(`No due-diligence override for ${agent.id}`);
  const defaults = archetypeDefaults[override.archetype];
  const status = override.status || defaults.status;
  const score = override.score || defaults.score;
  if (!STATUS.has(status)) throw new Error(`Invalid status for ${agent.id}: ${status}`);
  const bundle = bundles[override.archetype];
  const sourceList = sourceObjects(bundle);
  const realCases = casesFor(agent.id, override.archetype);
  const deliveryFit = {
    current_platform_path: defaults.platformFit,
    has_current_platform_path: capabilityMatches(override.archetype, status),
    acceptance_task: override.acceptance,
    blocked_when: defaults.gaps,
  };
  return {
    agent_id: agent.id,
    display_name: agent.name,
    display_name_zh: agent.name_i18n?.['zh-CN'] || null,
    category: categoryFor(override.archetype),
    archetype: override.archetype,
    manifest_rule_file: agent.rule_file || null,
    home_visible: homeVisibleIds.has(agent.id),
    status,
    score,
    target_user: defaults.buyer,
    paid_motivation: defaults.paidMotivation,
    real_cases: realCases,
    usage_patterns: usagePatternsFor(agent, override.archetype, bundle),
    delivery_fit: deliveryFit,
    capability_gaps: defaults.gaps,
    evidence_urls: evidenceUrls(bundle),
    evidence_source_ids: bundle,
    pm_decision: decisionFor(agent, override.archetype, defaults, override),
  };
}

function main() {
  ensureDir(dossiersRoot);
  ensureDir(outputsRoot);

  const manifest = readJson(assistantsFile);
  const assistants = Array.isArray(manifest) ? manifest : manifest.assistants || [];
  const homeVisibleIds = new Set([
    'word-creator',
    'ppt-creator',
    'excel-creator',
    'dashboard-creator',
    'geo-visibility-agent',
    'procurement-compare-agent',
    'invoice-organizer-agent',
    'finance-tax-organizer-agent',
    'research-project-agent',
    'deep-research-agent',
    'inquiry-analysis-agent',
    'drawing-quote-agent',
    'cad-2d-3d-agent',
    'dfm-cnc-review-agent',
    'contract-bid-agent',
    'boss-dashboard-agent',
  ]);

  const missing = assistants.filter((agent) => !agentOverrides[agent.id]).map((agent) => agent.id);
  if (missing.length > 0) {
    throw new Error(`Missing due-diligence config for: ${missing.join(', ')}`);
  }

  const dossiers = assistants.map((agent) => buildDossier(agent, homeVisibleIds));
  for (const dossier of dossiers) {
    const agent = assistants.find((item) => item.id === dossier.agent_id);
    const sourceList = sourceObjects(dossier.evidence_source_ids);
    writeJson(path.join(dossiersRoot, `${dossier.agent_id}.json`), dossier);
    fs.writeFileSync(path.join(dossiersRoot, `${dossier.agent_id}.md`), dossierMarkdown(agent, dossier, sourceList), 'utf8');
  }

  const sourceIndex = Object.fromEntries(Object.entries(sources).map(([id, source]) => [id, { id, ...source }]));
  const statusCounts = dossiers.reduce((acc, dossier) => {
    acc[dossier.status] = (acc[dossier.status] || 0) + 1;
    return acc;
  }, {});
  const agentIndex = {
    version: 'xlwz-builtins-due-diligence-v1',
    generated_at: new Date().toISOString(),
    manifest_path: path.relative(repoRoot, assistantsFile),
    expected_agent_count: 49,
    agent_count: dossiers.length,
    status_counts: statusCounts,
    evidence_policy: {
      minimum_evidence_urls_per_agent: 8,
      minimum_real_cases_per_agent: 2,
      minimum_usage_patterns_per_agent: 1,
      no_fabricated_cases: true,
      runtime_external_apis_unchanged: true,
      pass_requires_real_cases_usage_reproducible_task_and_platform_fit: true,
    },
    agents: dossiers.map((dossier) => ({
      agent_id: dossier.agent_id,
      display_name: dossier.display_name,
      display_name_zh: dossier.display_name_zh,
      category: dossier.category,
      archetype: dossier.archetype,
      status: dossier.status,
      score: dossier.score,
      home_visible: dossier.home_visible,
      manifest_rule_file: dossier.manifest_rule_file,
      dossier_json: `dossiers/${dossier.agent_id}.json`,
      dossier_md: `dossiers/${dossier.agent_id}.md`,
    })),
  };

  writeJson(path.join(docsRoot, 'agent-index.json'), agentIndex);
  writeJson(path.join(docsRoot, 'source-index.json'), sourceIndex);
  writeJson(path.join(outputsRoot, 'agent-index.snapshot.json'), agentIndex);

  const matrixRows = [
    '| Agent | Status | Score | Category | PM decision |',
    '| --- | --- | ---: | --- | --- |',
    ...dossiers.map(
      (dossier) =>
        `| ${dossier.agent_id} | ${dossier.status} | ${dossier.score} | ${dossier.category} | ${dossier.pm_decision.replaceAll('|', '/')} |`
    ),
  ];
  fs.writeFileSync(
    path.join(docsRoot, 'pm-decision-matrix.md'),
    `# Built-in Agent PM Decision Matrix\n\n${matrixRows.join('\n')}\n`,
    'utf8'
  );

  const deliverableRows = [
    '| Agent | Deliverable acceptance task | Blocked when |',
    '| --- | --- | --- |',
    ...dossiers.map(
      (dossier) =>
        `| ${dossier.agent_id} | ${dossier.delivery_fit.acceptance_task.replaceAll('|', '/')} | ${dossier.delivery_fit.blocked_when.join('; ').replaceAll('|', '/')} |`
    ),
  ];
  fs.writeFileSync(
    path.join(docsRoot, 'deliverable-checklist.md'),
    `# Built-in Agent Deliverable Checklist\n\n${deliverableRows.join('\n')}\n`,
    'utf8'
  );

  fs.writeFileSync(
    path.join(docsRoot, 'README.md'),
    `# Xingluo Wanzhi Built-in Agent Due Diligence\n\nThis directory contains PM-grade evidence dossiers for all ${dossiers.length} built-in assistants in the current AionCore manifest.\n\n- Agent index: \`agent-index.json\`\n- Source index: \`source-index.json\`\n- Dossiers: \`dossiers/<agent-id>.md\` and \`dossiers/<agent-id>.json\`\n- PM matrix: \`pm-decision-matrix.md\`\n- Delivery checklist: \`deliverable-checklist.md\`\n\nStatus counts: ${Object.entries(statusCounts)
      .map(([status, count]) => `${status}=${count}`)
      .join(', ')}.\n\nA \`pass\` status means the agent has public evidence, real usage, a reproducible acceptance task, and a current local-platform path. \`partial\` or \`blocked\` is a valid product conclusion and must not be hidden.\n`,
    'utf8'
  );

  console.log(`Generated due-diligence dossiers for ${dossiers.length} built-in agents.`);
}

main();
