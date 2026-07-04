use crate::error::DbError;
use crate::models::{
    ManufacturingBusinessObjectRow, ManufacturingProjectEvidenceRow, ManufacturingProjectFileRow,
    ManufacturingProjectRow, ManufacturingProjectTaskRow,
};

#[async_trait::async_trait]
pub trait IManufacturingRepository: Send + Sync {
    async fn list_projects(&self) -> Result<Vec<ManufacturingProjectRow>, DbError>;
    async fn get_project(&self, id: &str) -> Result<Option<ManufacturingProjectRow>, DbError>;
    async fn create_project(
        &self,
        params: CreateManufacturingProjectParams<'_>,
    ) -> Result<ManufacturingProjectRow, DbError>;
    async fn update_project(
        &self,
        id: &str,
        params: UpdateManufacturingProjectParams<'_>,
    ) -> Result<ManufacturingProjectRow, DbError>;
    async fn delete_project(&self, id: &str) -> Result<(), DbError>;

    async fn create_file(
        &self,
        params: CreateManufacturingFileParams<'_>,
    ) -> Result<ManufacturingProjectFileRow, DbError>;
    async fn list_files(&self, project_id: &str) -> Result<Vec<ManufacturingProjectFileRow>, DbError>;

    async fn create_task(
        &self,
        params: CreateManufacturingTaskParams<'_>,
    ) -> Result<ManufacturingProjectTaskRow, DbError>;
    async fn list_tasks(&self, project_id: &str) -> Result<Vec<ManufacturingProjectTaskRow>, DbError>;
    async fn update_task(
        &self,
        project_id: &str,
        task_id: &str,
        params: UpdateManufacturingTaskParams<'_>,
    ) -> Result<ManufacturingProjectTaskRow, DbError>;

    async fn create_evidence(
        &self,
        params: CreateManufacturingEvidenceParams<'_>,
    ) -> Result<ManufacturingProjectEvidenceRow, DbError>;
    async fn list_evidence(&self, project_id: &str) -> Result<Vec<ManufacturingProjectEvidenceRow>, DbError>;

    async fn create_business_object(
        &self,
        params: CreateManufacturingBusinessObjectParams<'_>,
    ) -> Result<ManufacturingBusinessObjectRow, DbError>;
    async fn list_business_objects(
        &self,
        project_id: &str,
        object_type: Option<&str>,
    ) -> Result<Vec<ManufacturingBusinessObjectRow>, DbError>;
    async fn get_business_object(
        &self,
        project_id: &str,
        object_id: &str,
    ) -> Result<Option<ManufacturingBusinessObjectRow>, DbError>;
    async fn update_business_object(
        &self,
        project_id: &str,
        object_id: &str,
        params: UpdateManufacturingBusinessObjectParams<'_>,
    ) -> Result<ManufacturingBusinessObjectRow, DbError>;
}

#[derive(Debug, Clone)]
pub struct CreateManufacturingProjectParams<'a> {
    pub name: &'a str,
    pub customer: Option<&'a str>,
    pub part_number: Option<&'a str>,
    pub drawing_number: Option<&'a str>,
    pub revision: Option<&'a str>,
    pub material: Option<&'a str>,
    pub process_type: Option<&'a str>,
    pub status: &'a str,
    pub linked_conversations: &'a str,
    pub linked_files: &'a str,
    pub linked_outputs: &'a str,
    pub linked_reports: &'a str,
    pub active_agent_group: Option<&'a str>,
}

#[derive(Debug, Clone, Default)]
pub struct UpdateManufacturingProjectParams<'a> {
    pub name: Option<&'a str>,
    pub customer: Option<Option<&'a str>>,
    pub part_number: Option<Option<&'a str>>,
    pub drawing_number: Option<Option<&'a str>>,
    pub revision: Option<Option<&'a str>>,
    pub material: Option<Option<&'a str>>,
    pub process_type: Option<Option<&'a str>>,
    pub status: Option<&'a str>,
    pub linked_conversations: Option<&'a str>,
    pub linked_files: Option<&'a str>,
    pub linked_outputs: Option<&'a str>,
    pub linked_reports: Option<&'a str>,
    pub active_agent_group: Option<Option<&'a str>>,
}

#[derive(Debug, Clone)]
pub struct CreateManufacturingFileParams<'a> {
    pub project_id: &'a str,
    pub file_path: &'a str,
    pub file_name: &'a str,
    pub file_ext: &'a str,
    pub sha256: &'a str,
    pub size_bytes: i64,
    pub source: &'a str,
    pub origin_task_id: Option<&'a str>,
    pub cad_reference_status: &'a str,
    pub validation_status: &'a str,
    pub validation_errors: &'a str,
}

#[derive(Debug, Clone)]
pub struct CreateManufacturingTaskParams<'a> {
    pub project_id: &'a str,
    pub task_type: &'a str,
    pub status: &'a str,
    pub input_json: &'a str,
    pub assistant_id: Option<&'a str>,
    pub skill_ids: &'a str,
    pub mcp_ids: &'a str,
    pub output_file_ids: &'a str,
    pub log_json: &'a str,
    pub error_json: Option<&'a str>,
    pub evidence_ids: &'a str,
    pub gate_result_json: Option<&'a str>,
}

#[derive(Debug, Clone, Default)]
pub struct UpdateManufacturingTaskParams<'a> {
    pub status: Option<&'a str>,
    pub output_file_ids: Option<&'a str>,
    pub log_json: Option<&'a str>,
    pub error_json: Option<Option<&'a str>>,
    pub evidence_ids: Option<&'a str>,
    pub gate_result_json: Option<Option<&'a str>>,
}

#[derive(Debug, Clone)]
pub struct CreateManufacturingEvidenceParams<'a> {
    pub project_id: &'a str,
    pub task_id: Option<&'a str>,
    pub r#type: &'a str,
    pub source_tool: Option<&'a str>,
    pub source_skill: Option<&'a str>,
    pub file_path: Option<&'a str>,
    pub sha256: Option<&'a str>,
    pub size_bytes: Option<i64>,
    pub validation_status: &'a str,
    pub validation_errors: &'a str,
}

#[derive(Debug, Clone)]
pub struct CreateManufacturingBusinessObjectParams<'a> {
    pub project_id: &'a str,
    pub object_type: &'a str,
    pub status: &'a str,
    pub payload_json: &'a str,
    pub assistant_id: Option<&'a str>,
    pub source_task_id: Option<&'a str>,
    pub evidence_ids: &'a str,
    pub blockers_json: &'a str,
    pub missing_data_json: &'a str,
}

#[derive(Debug, Clone, Default)]
pub struct UpdateManufacturingBusinessObjectParams<'a> {
    pub status: Option<&'a str>,
    pub payload_json: Option<&'a str>,
    pub assistant_id: Option<Option<&'a str>>,
    pub source_task_id: Option<Option<&'a str>>,
    pub evidence_ids: Option<&'a str>,
    pub blockers_json: Option<&'a str>,
    pub missing_data_json: Option<&'a str>,
}
