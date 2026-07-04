use aionui_common::TimestampMs;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ManufacturingProjectRow {
    pub id: String,
    pub name: String,
    pub customer: Option<String>,
    pub part_number: Option<String>,
    pub drawing_number: Option<String>,
    pub revision: Option<String>,
    pub material: Option<String>,
    pub process_type: Option<String>,
    pub status: String,
    pub linked_conversations: String,
    pub linked_files: String,
    pub linked_outputs: String,
    pub linked_reports: String,
    pub active_agent_group: Option<String>,
    pub created_at: TimestampMs,
    pub updated_at: TimestampMs,
    pub deleted_at: Option<TimestampMs>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ManufacturingProjectFileRow {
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
    pub validation_errors: String,
    pub created_at: TimestampMs,
    pub updated_at: TimestampMs,
    pub deleted_at: Option<TimestampMs>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ManufacturingProjectTaskRow {
    pub id: String,
    pub project_id: String,
    pub task_type: String,
    pub status: String,
    pub input_json: String,
    pub assistant_id: Option<String>,
    pub skill_ids: String,
    pub mcp_ids: String,
    pub output_file_ids: String,
    pub log_json: String,
    pub error_json: Option<String>,
    pub evidence_ids: String,
    pub gate_result_json: Option<String>,
    pub created_at: TimestampMs,
    pub updated_at: TimestampMs,
    pub deleted_at: Option<TimestampMs>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ManufacturingProjectEvidenceRow {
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
    pub validation_errors: String,
    pub created_at: TimestampMs,
    pub updated_at: TimestampMs,
    pub deleted_at: Option<TimestampMs>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ManufacturingBusinessObjectRow {
    pub id: String,
    pub project_id: String,
    pub object_type: String,
    pub status: String,
    pub payload_json: String,
    pub assistant_id: Option<String>,
    pub source_task_id: Option<String>,
    pub evidence_ids: String,
    pub blockers_json: String,
    pub missing_data_json: String,
    pub created_at: TimestampMs,
    pub updated_at: TimestampMs,
    pub deleted_at: Option<TimestampMs>,
}
