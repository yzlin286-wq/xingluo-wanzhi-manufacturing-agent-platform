export type ManufacturingProjectStatus = 'active' | 'completed' | 'archived';

export type ManufacturingTaskType =
  | 'CAD_REVIEW'
  | 'CAD_3D_TO_2D'
  | 'PARAMETRIC_CAD_GENERATION'
  | 'DFM_REVIEW'
  | 'CNC_REVIEW'
  | 'BOM_EXTRACTION'
  | 'QUALITY_PLAN'
  | 'MAINTENANCE_PLAN'
  | 'ROBOT_CELL_PLAN'
  | 'REPORT_GENERATION';

export type ManufacturingWorkflowType =
  | 'CAD_REVIEW'
  | 'CAD_3D_TO_2D'
  | 'PARAMETRIC_CAD_GENERATION'
  | 'QUALITY_PLAN'
  | 'MAINTENANCE_ROBOT_CELL'
  | 'RFQ_TO_SOLUTION'
  | 'SOLUTION_TO_QUOTE'
  | 'QUOTE_TO_WORK_ORDER'
  | 'WORK_ORDER_TO_SCHEDULE'
  | 'PROJECT_KNOWLEDGE_QA'
  | 'AFTER_SALES_SERVICE'
  | 'DRAWING_CAD_REVIEW';

export type ManufacturingTaskStatus = 'created' | 'ready' | 'running' | 'blocked' | 'failed' | 'passed' | 'completed';

export type ManufacturingValidationStatus = 'pending' | 'passed' | 'blocked' | 'failed';

export type ManufacturingProject = {
  id: string;
  project_name: string;
  customer?: string | null;
  part_number?: string | null;
  drawing_number?: string | null;
  revision?: string | null;
  material?: string | null;
  process_type?: string | null;
  status: ManufacturingProjectStatus;
  linked_conversations: string[];
  linked_files: string[];
  linked_outputs: string[];
  linked_reports: string[];
  active_agent_group?: string | null;
  created_at: number;
  updated_at: number;
};

export type CreateManufacturingProjectRequest = {
  project_name: string;
  customer?: string;
  part_number?: string;
  drawing_number?: string;
  revision?: string;
  material?: string;
  process_type?: string;
  active_agent_group?: string;
};

export type UpdateManufacturingProjectRequest = {
  project_name?: string;
  customer?: string | null;
  part_number?: string | null;
  drawing_number?: string | null;
  revision?: string | null;
  material?: string | null;
  process_type?: string | null;
  status?: ManufacturingProjectStatus;
  active_agent_group?: string | null;
};

export type ManufacturingProjectFile = {
  id: string;
  project_id: string;
  file_path: string;
  file_name: string;
  file_ext: string;
  sha256: string;
  size_bytes: number;
  source: string;
  origin_task_id?: string | null;
  cad_reference_status: string;
  validation_status: ManufacturingValidationStatus;
  validation_errors: unknown[];
  created_at: number;
  updated_at: number;
};

export type RegisterManufacturingFileRequest = {
  file_path: string;
  source?: string;
  origin_task_id?: string;
  sldasm_references_verified?: boolean;
};

export type ManufacturingTask = {
  id: string;
  project_id: string;
  task_type: ManufacturingTaskType;
  status: ManufacturingTaskStatus;
  input: unknown;
  assistant_id?: string | null;
  skill_ids: string[];
  mcp_ids: string[];
  output_file_ids: string[];
  logs: unknown[];
  error?: unknown | null;
  evidence_ids: string[];
  gate_result?: unknown | null;
  created_at: number;
  updated_at: number;
};

export type CreateManufacturingTaskRequest = {
  task_type: ManufacturingTaskType;
  input?: unknown;
  assistant_id?: string;
  skill_ids?: string[];
  mcp_ids?: string[];
};

export type UpdateManufacturingTaskRequest = {
  status?: ManufacturingTaskStatus;
  output_file_ids?: string[];
  logs?: unknown[];
  error?: unknown | null;
  evidence_ids?: string[];
  gate_result?: unknown | null;
};

export type ManufacturingEvidence = {
  id: string;
  project_id: string;
  task_id?: string | null;
  type: string;
  source_tool?: string | null;
  source_skill?: string | null;
  file_path?: string | null;
  sha256?: string | null;
  size_bytes?: number | null;
  validation_status: ManufacturingValidationStatus;
  validation_errors: unknown[];
  created_at: number;
  updated_at: number;
};

export type ManufacturingBusinessObjectType =
  | 'inquiry'
  | 'solution'
  | 'quotation'
  | 'bom_line'
  | 'routing'
  | 'work_order'
  | 'schedule'
  | 'qa_record'
  | 'service_case'
  | 'management_summary';

export type ManufacturingBusinessObject = {
  id: string;
  project_id: string;
  object_type: ManufacturingBusinessObjectType;
  status: string;
  payload: Record<string, unknown>;
  assistant_id?: string | null;
  source_task_id?: string | null;
  evidence_ids: string[];
  blockers: unknown[];
  missing_data: unknown[];
  created_at: number;
  updated_at: number;
};

export type CreateManufacturingBusinessObjectRequest = {
  object_type: ManufacturingBusinessObjectType;
  status?: string;
  payload?: Record<string, unknown>;
  assistant_id?: string;
  source_task_id?: string;
  evidence_ids?: string[];
  blockers?: unknown[];
  missing_data?: unknown[];
};

export type UpdateManufacturingBusinessObjectRequest = {
  status?: string;
  payload?: Record<string, unknown>;
  assistant_id?: string | null;
  source_task_id?: string | null;
  evidence_ids?: string[];
  blockers?: unknown[];
  missing_data?: unknown[];
};

export type CreateManufacturingEvidenceRequest = {
  type: string;
  task_id?: string;
  source_tool?: string;
  source_skill?: string;
  file_path?: string;
  validation_status?: ManufacturingValidationStatus;
  validation_errors?: unknown[];
};

export type ManufacturingSearchRequest = {
  query: string;
  source_types?: string[];
  limit?: number;
};

export type ManufacturingSearchResult = {
  source_type: string;
  source_id: string;
  file_path?: string;
  title: string;
  snippet: string;
  score: number;
  sha256?: string;
  created_at: number;
};

export type ManufacturingSearchBlocker = {
  code: string;
  message: string;
  source_type?: string;
  source_id?: string;
  file_path?: string;
};

export type ManufacturingSearchResponse = {
  query: string;
  results: ManufacturingSearchResult[];
  blockers: ManufacturingSearchBlocker[];
};

export type CreateManufacturingDeliveryPackageRequest = {
  output_dir: string;
  include_project_files?: boolean;
  include_evidence_files?: boolean;
};

export type ManufacturingDeliveryPackageFile = {
  source_type: string;
  source_id: string;
  original_path: string;
  packaged_path: string;
  sha256: string;
  size_bytes: number;
};

export type ManufacturingDeliveryPackage = {
  project_id: string;
  package_dir: string;
  manifest_path: string;
  report_path: string;
  copied_files: ManufacturingDeliveryPackageFile[];
  created_at: number;
};

export type ManufacturingDependencyCheck = {
  id: string;
  label: string;
  status: 'passed' | 'blocked';
  required_for: string[];
  details: string;
  command?: string;
};

export type ManufacturingDiagnostics = {
  status: 'passed' | 'blocked';
  checked_at: number;
  platform: string;
  checks: ManufacturingDependencyCheck[];
};

export type RunManufacturingWorkflowRequest = {
  workflow_type: ManufacturingWorkflowType;
  input_file_ids?: string[];
  requirement_text?: string;
  parameters?: unknown;
};

export type ManufacturingWorkflowBlocker = {
  code: string;
  message: string;
  field?: string;
};

export type ManufacturingWorkflowRun = {
  workflow_type: string;
  status: ManufacturingTaskStatus;
  blockers: ManufacturingWorkflowBlocker[];
  task: ManufacturingTask;
  required_skill_ids: string[];
  required_mcp_ids: string[];
};
