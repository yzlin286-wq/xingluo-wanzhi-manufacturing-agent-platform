use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ManufacturingProjectStatus {
    Active,
    Completed,
    Archived,
}

impl ManufacturingProjectStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Completed => "completed",
            Self::Archived => "archived",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum ManufacturingTaskType {
    #[serde(rename = "CAD_REVIEW")]
    CadReview,
    #[serde(rename = "CAD_3D_TO_2D")]
    Cad3dTo2d,
    #[serde(rename = "PARAMETRIC_CAD_GENERATION")]
    ParametricCadGeneration,
    #[serde(rename = "DFM_REVIEW")]
    DfmReview,
    #[serde(rename = "CNC_REVIEW")]
    CncReview,
    #[serde(rename = "BOM_EXTRACTION")]
    BomExtraction,
    #[serde(rename = "QUALITY_PLAN")]
    QualityPlan,
    #[serde(rename = "MAINTENANCE_PLAN")]
    MaintenancePlan,
    #[serde(rename = "ROBOT_CELL_PLAN")]
    RobotCellPlan,
    #[serde(rename = "REPORT_GENERATION")]
    ReportGeneration,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum ManufacturingWorkflowType {
    #[serde(rename = "CAD_REVIEW")]
    CadReview,
    #[serde(rename = "CAD_3D_TO_2D")]
    Cad3dTo2d,
    #[serde(rename = "PARAMETRIC_CAD_GENERATION")]
    ParametricCadGeneration,
    #[serde(rename = "QUALITY_PLAN")]
    QualityPlan,
    #[serde(rename = "MAINTENANCE_ROBOT_CELL")]
    MaintenanceRobotCell,
    #[serde(rename = "RFQ_TO_SOLUTION")]
    RfqToSolution,
    #[serde(rename = "SOLUTION_TO_QUOTE")]
    SolutionToQuote,
    #[serde(rename = "QUOTE_TO_WORK_ORDER")]
    QuoteToWorkOrder,
    #[serde(rename = "WORK_ORDER_TO_SCHEDULE")]
    WorkOrderToSchedule,
    #[serde(rename = "PROJECT_KNOWLEDGE_QA")]
    ProjectKnowledgeQa,
    #[serde(rename = "AFTER_SALES_SERVICE")]
    AfterSalesService,
    #[serde(rename = "DRAWING_CAD_REVIEW")]
    DrawingCadReview,
}

impl ManufacturingWorkflowType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::CadReview => "CAD_REVIEW",
            Self::Cad3dTo2d => "CAD_3D_TO_2D",
            Self::ParametricCadGeneration => "PARAMETRIC_CAD_GENERATION",
            Self::QualityPlan => "QUALITY_PLAN",
            Self::MaintenanceRobotCell => "MAINTENANCE_ROBOT_CELL",
            Self::RfqToSolution => "RFQ_TO_SOLUTION",
            Self::SolutionToQuote => "SOLUTION_TO_QUOTE",
            Self::QuoteToWorkOrder => "QUOTE_TO_WORK_ORDER",
            Self::WorkOrderToSchedule => "WORK_ORDER_TO_SCHEDULE",
            Self::ProjectKnowledgeQa => "PROJECT_KNOWLEDGE_QA",
            Self::AfterSalesService => "AFTER_SALES_SERVICE",
            Self::DrawingCadReview => "DRAWING_CAD_REVIEW",
        }
    }
}

impl ManufacturingTaskType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::CadReview => "CAD_REVIEW",
            Self::Cad3dTo2d => "CAD_3D_TO_2D",
            Self::ParametricCadGeneration => "PARAMETRIC_CAD_GENERATION",
            Self::DfmReview => "DFM_REVIEW",
            Self::CncReview => "CNC_REVIEW",
            Self::BomExtraction => "BOM_EXTRACTION",
            Self::QualityPlan => "QUALITY_PLAN",
            Self::MaintenancePlan => "MAINTENANCE_PLAN",
            Self::RobotCellPlan => "ROBOT_CELL_PLAN",
            Self::ReportGeneration => "REPORT_GENERATION",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ManufacturingTaskStatus {
    Created,
    Ready,
    Running,
    Blocked,
    Failed,
    Passed,
    Completed,
}

impl ManufacturingTaskStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Created => "created",
            Self::Ready => "ready",
            Self::Running => "running",
            Self::Blocked => "blocked",
            Self::Failed => "failed",
            Self::Passed => "passed",
            Self::Completed => "completed",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ManufacturingValidationStatus {
    Pending,
    Passed,
    Blocked,
    Failed,
}

impl ManufacturingValidationStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Passed => "passed",
            Self::Blocked => "blocked",
            Self::Failed => "failed",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingProjectResponse {
    pub id: String,
    pub project_name: String,
    pub customer: Option<String>,
    pub part_number: Option<String>,
    pub drawing_number: Option<String>,
    pub revision: Option<String>,
    pub material: Option<String>,
    pub process_type: Option<String>,
    pub status: String,
    pub linked_conversations: Vec<String>,
    pub linked_files: Vec<String>,
    pub linked_outputs: Vec<String>,
    pub linked_reports: Vec<String>,
    pub active_agent_group: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct CreateManufacturingProjectRequest {
    pub project_name: String,
    #[serde(default)]
    pub customer: Option<String>,
    #[serde(default)]
    pub part_number: Option<String>,
    #[serde(default)]
    pub drawing_number: Option<String>,
    #[serde(default)]
    pub revision: Option<String>,
    #[serde(default)]
    pub material: Option<String>,
    #[serde(default)]
    pub process_type: Option<String>,
    #[serde(default)]
    pub active_agent_group: Option<String>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Default)]
pub struct UpdateManufacturingProjectRequest {
    #[serde(default)]
    pub project_name: Option<String>,
    #[serde(default)]
    pub customer: Option<Option<String>>,
    #[serde(default)]
    pub part_number: Option<Option<String>>,
    #[serde(default)]
    pub drawing_number: Option<Option<String>>,
    #[serde(default)]
    pub revision: Option<Option<String>>,
    #[serde(default)]
    pub material: Option<Option<String>>,
    #[serde(default)]
    pub process_type: Option<Option<String>>,
    #[serde(default)]
    pub status: Option<ManufacturingProjectStatus>,
    #[serde(default)]
    pub active_agent_group: Option<Option<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingProjectFileResponse {
    pub id: String,
    pub project_id: String,
    pub file_path: String,
    pub file_name: String,
    pub file_ext: String,
    pub sha256: String,
    pub size_bytes: i64,
    pub source: String,
    pub origin_task_id: Option<String>,
    pub cad_reference_status: String,
    pub validation_status: String,
    pub validation_errors: Vec<Value>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct RegisterManufacturingFileRequest {
    pub file_path: String,
    #[serde(default)]
    pub source: Option<String>,
    #[serde(default)]
    pub origin_task_id: Option<String>,
    #[serde(default)]
    pub sldasm_references_verified: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingTaskResponse {
    pub id: String,
    pub project_id: String,
    pub task_type: String,
    pub status: String,
    pub input: Value,
    pub assistant_id: Option<String>,
    pub skill_ids: Vec<String>,
    pub mcp_ids: Vec<String>,
    pub output_file_ids: Vec<String>,
    pub logs: Vec<Value>,
    pub error: Option<Value>,
    pub evidence_ids: Vec<String>,
    pub gate_result: Option<Value>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct CreateManufacturingTaskRequest {
    pub task_type: ManufacturingTaskType,
    #[serde(default)]
    pub input: Value,
    #[serde(default)]
    pub assistant_id: Option<String>,
    #[serde(default)]
    pub skill_ids: Vec<String>,
    #[serde(default)]
    pub mcp_ids: Vec<String>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Default)]
pub struct UpdateManufacturingTaskRequest {
    #[serde(default)]
    pub status: Option<ManufacturingTaskStatus>,
    #[serde(default)]
    pub output_file_ids: Option<Vec<String>>,
    #[serde(default)]
    pub logs: Option<Vec<Value>>,
    #[serde(default)]
    pub error: Option<Option<Value>>,
    #[serde(default)]
    pub evidence_ids: Option<Vec<String>>,
    #[serde(default)]
    pub gate_result: Option<Option<Value>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingEvidenceResponse {
    pub id: String,
    pub project_id: String,
    pub task_id: Option<String>,
    pub r#type: String,
    pub source_tool: Option<String>,
    pub source_skill: Option<String>,
    pub file_path: Option<String>,
    pub sha256: Option<String>,
    pub size_bytes: Option<i64>,
    pub validation_status: String,
    pub validation_errors: Vec<Value>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ManufacturingBusinessObjectType {
    Inquiry,
    Solution,
    Quotation,
    BomLine,
    Routing,
    WorkOrder,
    Schedule,
    QaRecord,
    ServiceCase,
    ManagementSummary,
}

impl ManufacturingBusinessObjectType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Inquiry => "inquiry",
            Self::Solution => "solution",
            Self::Quotation => "quotation",
            Self::BomLine => "bom_line",
            Self::Routing => "routing",
            Self::WorkOrder => "work_order",
            Self::Schedule => "schedule",
            Self::QaRecord => "qa_record",
            Self::ServiceCase => "service_case",
            Self::ManagementSummary => "management_summary",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingBusinessObjectResponse {
    pub id: String,
    pub project_id: String,
    pub object_type: String,
    pub status: String,
    pub payload: Value,
    pub assistant_id: Option<String>,
    pub source_task_id: Option<String>,
    pub evidence_ids: Vec<String>,
    pub blockers: Vec<Value>,
    pub missing_data: Vec<Value>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct CreateManufacturingBusinessObjectRequest {
    pub object_type: ManufacturingBusinessObjectType,
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub payload: Value,
    #[serde(default)]
    pub assistant_id: Option<String>,
    #[serde(default)]
    pub source_task_id: Option<String>,
    #[serde(default)]
    pub evidence_ids: Vec<String>,
    #[serde(default)]
    pub blockers: Vec<Value>,
    #[serde(default)]
    pub missing_data: Vec<Value>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Default)]
pub struct UpdateManufacturingBusinessObjectRequest {
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub payload: Option<Value>,
    #[serde(default)]
    pub assistant_id: Option<Option<String>>,
    #[serde(default)]
    pub source_task_id: Option<Option<String>>,
    #[serde(default)]
    pub evidence_ids: Option<Vec<String>>,
    #[serde(default)]
    pub blockers: Option<Vec<Value>>,
    #[serde(default)]
    pub missing_data: Option<Vec<Value>>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Default)]
pub struct ListManufacturingBusinessObjectsQuery {
    #[serde(default)]
    pub object_type: Option<ManufacturingBusinessObjectType>,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct CreateManufacturingEvidenceRequest {
    pub r#type: String,
    #[serde(default)]
    pub task_id: Option<String>,
    #[serde(default)]
    pub source_tool: Option<String>,
    #[serde(default)]
    pub source_skill: Option<String>,
    #[serde(default)]
    pub file_path: Option<String>,
    #[serde(default)]
    pub validation_status: Option<ManufacturingValidationStatus>,
    #[serde(default)]
    pub validation_errors: Vec<Value>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Default)]
pub struct ManufacturingSearchRequest {
    pub query: String,
    #[serde(default)]
    pub source_types: Vec<String>,
    #[serde(default)]
    pub limit: Option<usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingSearchResult {
    pub source_type: String,
    pub source_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub file_path: Option<String>,
    pub title: String,
    pub snippet: String,
    pub score: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sha256: Option<String>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ManufacturingSearchBlocker {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_type: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub file_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingSearchResponse {
    pub query: String,
    pub results: Vec<ManufacturingSearchResult>,
    pub blockers: Vec<ManufacturingSearchBlocker>,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct CreateManufacturingDeliveryPackageRequest {
    pub output_dir: String,
    #[serde(default)]
    pub include_project_files: Option<bool>,
    #[serde(default)]
    pub include_evidence_files: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingDeliveryPackageFile {
    pub source_type: String,
    pub source_id: String,
    pub original_path: String,
    pub packaged_path: String,
    pub sha256: String,
    pub size_bytes: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingDeliveryPackageResponse {
    pub project_id: String,
    pub package_dir: String,
    pub manifest_path: String,
    pub report_path: String,
    pub copied_files: Vec<ManufacturingDeliveryPackageFile>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ManufacturingDependencyCheck {
    pub id: String,
    pub label: String,
    pub status: String,
    pub required_for: Vec<String>,
    pub details: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub command: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingDiagnosticsResponse {
    pub status: String,
    pub checked_at: i64,
    pub platform: String,
    pub checks: Vec<ManufacturingDependencyCheck>,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct RunManufacturingWorkflowRequest {
    pub workflow_type: ManufacturingWorkflowType,
    #[serde(default)]
    pub input_file_ids: Vec<String>,
    #[serde(default)]
    pub requirement_text: Option<String>,
    #[serde(default)]
    pub parameters: Value,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ManufacturingWorkflowBlocker {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub field: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ManufacturingWorkflowRunResponse {
    pub workflow_type: String,
    pub status: String,
    pub blockers: Vec<ManufacturingWorkflowBlocker>,
    pub task: ManufacturingTaskResponse,
    pub required_skill_ids: Vec<String>,
    pub required_mcp_ids: Vec<String>,
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn task_type_uses_plan_contract_names() {
        assert_eq!(
            serde_json::to_value(ManufacturingTaskType::Cad3dTo2d).unwrap(),
            json!("CAD_3D_TO_2D")
        );
        assert_eq!(
            serde_json::from_value::<ManufacturingTaskType>(json!("PARAMETRIC_CAD_GENERATION")).unwrap(),
            ManufacturingTaskType::ParametricCadGeneration
        );
    }

    #[test]
    fn workflow_type_uses_plan_contract_names() {
        assert_eq!(
            serde_json::to_value(ManufacturingWorkflowType::MaintenanceRobotCell).unwrap(),
            json!("MAINTENANCE_ROBOT_CELL")
        );
        assert_eq!(
            serde_json::from_value::<ManufacturingWorkflowType>(json!("CAD_REVIEW")).unwrap(),
            ManufacturingWorkflowType::CadReview
        );
        assert_eq!(
            serde_json::to_value(ManufacturingWorkflowType::RfqToSolution).unwrap(),
            json!("RFQ_TO_SOLUTION")
        );
    }

    #[test]
    fn file_register_request_uses_snake_case() {
        let raw = json!({
            "file_path": "C:/tmp/asm.SLDASM",
            "sldasm_references_verified": false
        });

        let req: RegisterManufacturingFileRequest = serde_json::from_value(raw).unwrap();
        assert_eq!(req.file_path, "C:/tmp/asm.SLDASM");
        assert_eq!(req.sldasm_references_verified, Some(false));
    }

    #[test]
    fn business_object_type_uses_stable_contract_names() {
        assert_eq!(
            serde_json::to_value(ManufacturingBusinessObjectType::WorkOrder).unwrap(),
            json!("work_order")
        );
        assert_eq!(
            serde_json::from_value::<ManufacturingBusinessObjectType>(json!("qa_record")).unwrap(),
            ManufacturingBusinessObjectType::QaRecord
        );
    }
}
