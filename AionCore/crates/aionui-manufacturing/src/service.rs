use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;

use aionui_api_types::{
    CreateManufacturingBusinessObjectRequest, CreateManufacturingDeliveryPackageRequest,
    CreateManufacturingEvidenceRequest, CreateManufacturingProjectRequest, CreateManufacturingTaskRequest,
    ManufacturingBusinessObjectResponse, ManufacturingBusinessObjectType, ManufacturingDeliveryPackageFile,
    ManufacturingDeliveryPackageResponse, ManufacturingDependencyCheck, ManufacturingDiagnosticsResponse,
    ManufacturingEvidenceResponse, ManufacturingProjectFileResponse, ManufacturingProjectResponse,
    ManufacturingSearchBlocker, ManufacturingSearchRequest, ManufacturingSearchResponse, ManufacturingSearchResult,
    ManufacturingTaskResponse, ManufacturingTaskStatus, ManufacturingTaskType, ManufacturingValidationStatus,
    ManufacturingWorkflowBlocker, ManufacturingWorkflowRunResponse, ManufacturingWorkflowType,
    RegisterManufacturingFileRequest, RunManufacturingWorkflowRequest, UpdateManufacturingBusinessObjectRequest,
    UpdateManufacturingProjectRequest, UpdateManufacturingTaskRequest,
};
use aionui_db::{
    CreateManufacturingBusinessObjectParams, CreateManufacturingEvidenceParams, CreateManufacturingFileParams,
    CreateManufacturingProjectParams, CreateManufacturingTaskParams, IManufacturingRepository,
    ManufacturingBusinessObjectRow, ManufacturingProjectEvidenceRow, ManufacturingProjectFileRow,
    ManufacturingProjectRow, ManufacturingProjectTaskRow, UpdateManufacturingBusinessObjectParams,
    UpdateManufacturingProjectParams, UpdateManufacturingTaskParams,
};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

use crate::error::ManufacturingError;

const EMPTY_ARRAY_JSON: &str = "[]";
const DEFAULT_SOURCE: &str = "user";
const CAD_REFERENCE_NOT_APPLICABLE: &str = "not_applicable";
const CAD_REFERENCE_MISSING_VERIFICATION: &str = "missing_verification";
const VALIDATION_PENDING: &str = "pending";
const VALIDATION_BLOCKED: &str = "blocked";
const SLDASM_REFERENCES_UNVERIFIED: &str = "SLDASM_REFERENCES_UNVERIFIED";
const BUILTIN_SOLIDWORKS_MCP: &str = "builtin-solidworks-cad";
const BUILTIN_CAD_GENERATOR_MCP: &str = "builtin-cad-generator";
const DEFAULT_SEARCH_LIMIT: usize = 20;
const MAX_SEARCH_LIMIT: usize = 50;
const MAX_INDEXED_TEXT_BYTES: u64 = 2 * 1024 * 1024;
const DELIVERY_REPORT_FILE: &str = "manufacturing-audit-report.md";
const DELIVERY_MANIFEST_FILE: &str = "manufacturing-delivery-manifest.json";
const DIAGNOSTIC_PASSED: &str = "passed";
const DIAGNOSTIC_BLOCKED: &str = "blocked";

const ALLOWED_FILE_EXTENSIONS: &[&str] = &[
    ".sldprt", ".sldasm", ".slddrw", ".step", ".stp", ".iges", ".igs", ".stl", ".dxf", ".dwg", ".pdf", ".xlsx", ".xls",
    ".csv", ".tsv", ".md", ".json", ".png", ".jpg", ".jpeg",
];

#[derive(Debug, Clone, PartialEq, Eq)]
struct TaskDefaults {
    assistant_id: &'static str,
    skill_ids: Vec<&'static str>,
    mcp_ids: Vec<&'static str>,
}

pub struct ManufacturingService {
    repo: Arc<dyn IManufacturingRepository>,
}

impl ManufacturingService {
    pub fn new(repo: Arc<dyn IManufacturingRepository>) -> Self {
        Self { repo }
    }

    pub async fn list_projects(&self) -> Result<Vec<ManufacturingProjectResponse>, ManufacturingError> {
        let rows = self.repo.list_projects().await?;
        rows.into_iter().map(project_response).collect()
    }

    pub async fn get_project(&self, project_id: &str) -> Result<ManufacturingProjectResponse, ManufacturingError> {
        let row = self.require_project(project_id).await?;
        project_response(row)
    }

    pub async fn create_project(
        &self,
        req: CreateManufacturingProjectRequest,
    ) -> Result<ManufacturingProjectResponse, ManufacturingError> {
        let name = required_trimmed("project_name", &req.project_name)?;
        let row = self
            .repo
            .create_project(CreateManufacturingProjectParams {
                name: &name,
                customer: req.customer.as_deref().map(str::trim).filter(|value| !value.is_empty()),
                part_number: req
                    .part_number
                    .as_deref()
                    .map(str::trim)
                    .filter(|value| !value.is_empty()),
                drawing_number: req
                    .drawing_number
                    .as_deref()
                    .map(str::trim)
                    .filter(|value| !value.is_empty()),
                revision: req.revision.as_deref().map(str::trim).filter(|value| !value.is_empty()),
                material: req.material.as_deref().map(str::trim).filter(|value| !value.is_empty()),
                process_type: req
                    .process_type
                    .as_deref()
                    .map(str::trim)
                    .filter(|value| !value.is_empty()),
                status: "active",
                linked_conversations: EMPTY_ARRAY_JSON,
                linked_files: EMPTY_ARRAY_JSON,
                linked_outputs: EMPTY_ARRAY_JSON,
                linked_reports: EMPTY_ARRAY_JSON,
                active_agent_group: req
                    .active_agent_group
                    .as_deref()
                    .map(str::trim)
                    .filter(|value| !value.is_empty()),
            })
            .await?;
        project_response(row)
    }

    pub async fn update_project(
        &self,
        project_id: &str,
        req: UpdateManufacturingProjectRequest,
    ) -> Result<ManufacturingProjectResponse, ManufacturingError> {
        let name = req
            .project_name
            .as_deref()
            .map(|value| required_trimmed("project_name", value))
            .transpose()?;
        let row = self
            .repo
            .update_project(
                project_id,
                UpdateManufacturingProjectParams {
                    name: name.as_deref(),
                    customer: optional_nullable_trimmed(req.customer.as_ref()),
                    part_number: optional_nullable_trimmed(req.part_number.as_ref()),
                    drawing_number: optional_nullable_trimmed(req.drawing_number.as_ref()),
                    revision: optional_nullable_trimmed(req.revision.as_ref()),
                    material: optional_nullable_trimmed(req.material.as_ref()),
                    process_type: optional_nullable_trimmed(req.process_type.as_ref()),
                    status: req.status.as_ref().map(|status| status.as_str()),
                    linked_conversations: None,
                    linked_files: None,
                    linked_outputs: None,
                    linked_reports: None,
                    active_agent_group: optional_nullable_trimmed(req.active_agent_group.as_ref()),
                },
            )
            .await?;
        project_response(row)
    }

    pub async fn delete_project(&self, project_id: &str) -> Result<(), ManufacturingError> {
        self.repo.delete_project(project_id).await?;
        Ok(())
    }

    pub async fn register_file(
        &self,
        project_id: &str,
        req: RegisterManufacturingFileRequest,
    ) -> Result<ManufacturingProjectFileResponse, ManufacturingError> {
        self.require_project(project_id).await?;

        let file_path = required_trimmed("file_path", &req.file_path)?;
        let path = PathBuf::from(&file_path);
        let metadata = std::fs::metadata(&path).map_err(|source| {
            if source.kind() == std::io::ErrorKind::NotFound {
                ManufacturingError::FileNotFound(file_path.clone())
            } else {
                ManufacturingError::FileMetadata {
                    path: file_path.clone(),
                    source,
                }
            }
        })?;
        if metadata.is_dir() {
            return Err(ManufacturingError::FileIsDirectory(file_path));
        }

        let file_name = path
            .file_name()
            .map(|value| value.to_string_lossy().into_owned())
            .filter(|value| !value.is_empty())
            .ok_or_else(|| ManufacturingError::BadRequest("file_path must include a file name".to_owned()))?;
        let file_ext = normalized_extension(&path)?;
        let sha256 = sha256_file(&path)?;
        let validation = file_validation_for_extension(&file_ext);
        let validation_errors_json = serde_json::to_string(&validation.errors)?;
        let source = req
            .source
            .as_deref()
            .map(str::trim)
            .filter(|value| !value.is_empty())
            .unwrap_or(DEFAULT_SOURCE);
        let row = self
            .repo
            .create_file(CreateManufacturingFileParams {
                project_id,
                file_path: &path.to_string_lossy(),
                file_name: &file_name,
                file_ext: &file_ext,
                sha256: &sha256,
                size_bytes: metadata.len() as i64,
                source,
                origin_task_id: req.origin_task_id.as_deref(),
                cad_reference_status: validation.cad_reference_status,
                validation_status: validation.validation_status,
                validation_errors: &validation_errors_json,
            })
            .await?;

        file_response(row)
    }

    pub async fn list_files(
        &self,
        project_id: &str,
    ) -> Result<Vec<ManufacturingProjectFileResponse>, ManufacturingError> {
        self.require_project(project_id).await?;
        let rows = self.repo.list_files(project_id).await?;
        rows.into_iter().map(file_response).collect()
    }

    pub async fn create_task(
        &self,
        project_id: &str,
        req: CreateManufacturingTaskRequest,
    ) -> Result<ManufacturingTaskResponse, ManufacturingError> {
        self.require_project(project_id).await?;
        let defaults = task_defaults(&req.task_type);
        let assistant_id = req.assistant_id.as_deref().or(Some(defaults.assistant_id));
        let skill_ids: Vec<String> = if req.skill_ids.is_empty() {
            defaults.skill_ids.iter().map(|value| (*value).to_owned()).collect()
        } else {
            req.skill_ids
        };
        let mcp_ids: Vec<String> = if req.mcp_ids.is_empty() {
            defaults.mcp_ids.iter().map(|value| (*value).to_owned()).collect()
        } else {
            req.mcp_ids
        };
        let skill_ids_json = serde_json::to_string(&skill_ids)?;
        let mcp_ids_json = serde_json::to_string(&mcp_ids)?;
        let input_json = serde_json::to_string(&req.input)?;
        let row = self
            .repo
            .create_task(CreateManufacturingTaskParams {
                project_id,
                task_type: req.task_type.as_str(),
                status: "created",
                input_json: &input_json,
                assistant_id,
                skill_ids: &skill_ids_json,
                mcp_ids: &mcp_ids_json,
                output_file_ids: EMPTY_ARRAY_JSON,
                log_json: EMPTY_ARRAY_JSON,
                error_json: None,
                evidence_ids: EMPTY_ARRAY_JSON,
                gate_result_json: None,
            })
            .await?;
        task_response(row)
    }

    pub async fn run_workflow(
        &self,
        project_id: &str,
        req: RunManufacturingWorkflowRequest,
    ) -> Result<ManufacturingWorkflowRunResponse, ManufacturingError> {
        self.require_project(project_id).await?;
        let blockers = self.workflow_blockers(project_id, &req).await?;
        let task_type = workflow_task_type(&req.workflow_type);
        let workflow_type = req.workflow_type.as_str().to_owned();
        let input = json!({
            "workflow_type": workflow_type,
            "input_file_ids": req.input_file_ids,
            "requirement_text": req.requirement_text,
            "parameters": req.parameters,
            "preflight": {
                "runner": "manufacturing-workflow-preflight",
                "version": 1,
                "no_fallback": true
            }
        });
        let created = self
            .create_task(
                project_id,
                CreateManufacturingTaskRequest {
                    task_type,
                    input,
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await?;

        let status = if blockers.is_empty() {
            ManufacturingTaskStatus::Ready
        } else {
            ManufacturingTaskStatus::Blocked
        };
        let gate_status = if blockers.is_empty() { "ready" } else { "blocked" };
        let gate_result = json!({
            "status": gate_status,
            "runner": "manufacturing-workflow-preflight",
            "message": if blockers.is_empty() {
                "Preflight passed. Real execution must still run through configured model and MCP tools."
            } else {
                "Workflow is blocked before execution. No CAD, LLM, or report artifact was generated."
            },
            "blockers": blockers,
            "no_fake_outputs": true
        });
        let error = if blockers.is_empty() {
            None
        } else {
            Some(json!({
                "code": "MANUFACTURING_WORKFLOW_BLOCKED",
                "blockers": blockers
            }))
        };
        let updated = self
            .update_task(
                project_id,
                &created.id,
                UpdateManufacturingTaskRequest {
                    status: Some(status),
                    output_file_ids: Some(Vec::new()),
                    logs: Some(vec![json!({
                        "phase": "preflight",
                        "status": gate_status,
                        "workflow_type": workflow_type
                    })]),
                    error: Some(error),
                    evidence_ids: Some(Vec::new()),
                    gate_result: Some(Some(gate_result)),
                },
            )
            .await?;
        self.create_workflow_business_object(project_id, &req.workflow_type, &updated, &blockers)
            .await?;

        Ok(ManufacturingWorkflowRunResponse {
            workflow_type,
            status: updated.status.clone(),
            blockers,
            required_skill_ids: updated.skill_ids.clone(),
            required_mcp_ids: updated.mcp_ids.clone(),
            task: updated,
        })
    }

    pub async fn list_tasks(&self, project_id: &str) -> Result<Vec<ManufacturingTaskResponse>, ManufacturingError> {
        self.require_project(project_id).await?;
        let rows = self.repo.list_tasks(project_id).await?;
        rows.into_iter().map(task_response).collect()
    }

    pub async fn update_task(
        &self,
        project_id: &str,
        task_id: &str,
        req: UpdateManufacturingTaskRequest,
    ) -> Result<ManufacturingTaskResponse, ManufacturingError> {
        self.require_project(project_id).await?;
        let output_file_ids_json = serialize_optional(&req.output_file_ids)?;
        let logs_json = serialize_optional(&req.logs)?;
        let evidence_ids_json = serialize_optional(&req.evidence_ids)?;
        let error_json = serialize_optional_nullable(&req.error)?;
        let gate_result_json = serialize_optional_nullable(&req.gate_result)?;
        let row = self
            .repo
            .update_task(
                project_id,
                task_id,
                UpdateManufacturingTaskParams {
                    status: req.status.as_ref().map(|status| status.as_str()),
                    output_file_ids: output_file_ids_json.as_deref(),
                    log_json: logs_json.as_deref(),
                    error_json: error_json.as_ref().map(|value| value.as_deref()),
                    evidence_ids: evidence_ids_json.as_deref(),
                    gate_result_json: gate_result_json.as_ref().map(|value| value.as_deref()),
                },
            )
            .await?;
        task_response(row)
    }

    pub async fn create_evidence(
        &self,
        project_id: &str,
        req: CreateManufacturingEvidenceRequest,
    ) -> Result<ManufacturingEvidenceResponse, ManufacturingError> {
        self.require_project(project_id).await?;
        let evidence_type = required_trimmed("type", &req.r#type)?;
        let file_facts = req
            .file_path
            .as_deref()
            .map(str::trim)
            .filter(|value| !value.is_empty())
            .map(file_facts)
            .transpose()?;
        let validation_errors_json = serde_json::to_string(&req.validation_errors)?;
        let validation_status = req
            .validation_status
            .as_ref()
            .unwrap_or(&ManufacturingValidationStatus::Pending)
            .as_str();
        let row = self
            .repo
            .create_evidence(CreateManufacturingEvidenceParams {
                project_id,
                task_id: req.task_id.as_deref(),
                r#type: &evidence_type,
                source_tool: req.source_tool.as_deref(),
                source_skill: req.source_skill.as_deref(),
                file_path: file_facts.as_ref().map(|facts| facts.path.as_str()),
                sha256: file_facts.as_ref().map(|facts| facts.sha256.as_str()),
                size_bytes: file_facts.as_ref().map(|facts| facts.size_bytes),
                validation_status,
                validation_errors: &validation_errors_json,
            })
            .await?;
        evidence_response(row)
    }

    pub async fn list_evidence(
        &self,
        project_id: &str,
    ) -> Result<Vec<ManufacturingEvidenceResponse>, ManufacturingError> {
        self.require_project(project_id).await?;
        let rows = self.repo.list_evidence(project_id).await?;
        rows.into_iter().map(evidence_response).collect()
    }

    pub async fn create_business_object(
        &self,
        project_id: &str,
        req: CreateManufacturingBusinessObjectRequest,
    ) -> Result<ManufacturingBusinessObjectResponse, ManufacturingError> {
        self.require_project(project_id).await?;
        let prepared = prepare_business_object(
            &req.object_type,
            req.status.as_deref(),
            req.payload,
            req.blockers,
            req.missing_data,
        )?;
        let evidence_ids_json = serde_json::to_string(&req.evidence_ids)?;
        let blockers_json = serde_json::to_string(&prepared.blockers)?;
        let missing_data_json = serde_json::to_string(&prepared.missing_data)?;
        let payload_json = serde_json::to_string(&prepared.payload)?;
        let row = self
            .repo
            .create_business_object(CreateManufacturingBusinessObjectParams {
                project_id,
                object_type: prepared.object_type.as_str(),
                status: &prepared.status,
                payload_json: &payload_json,
                assistant_id: req.assistant_id.as_deref(),
                source_task_id: req.source_task_id.as_deref(),
                evidence_ids: &evidence_ids_json,
                blockers_json: &blockers_json,
                missing_data_json: &missing_data_json,
            })
            .await?;
        business_object_response(row)
    }

    pub async fn list_business_objects(
        &self,
        project_id: &str,
        object_type: Option<ManufacturingBusinessObjectType>,
    ) -> Result<Vec<ManufacturingBusinessObjectResponse>, ManufacturingError> {
        self.require_project(project_id).await?;
        let rows = self
            .repo
            .list_business_objects(
                project_id,
                object_type.as_ref().map(ManufacturingBusinessObjectType::as_str),
            )
            .await?;
        rows.into_iter().map(business_object_response).collect()
    }

    pub async fn update_business_object(
        &self,
        project_id: &str,
        object_id: &str,
        req: UpdateManufacturingBusinessObjectRequest,
    ) -> Result<ManufacturingBusinessObjectResponse, ManufacturingError> {
        self.require_project(project_id).await?;
        let existing = self
            .repo
            .get_business_object(project_id, object_id)
            .await?
            .ok_or_else(|| {
                ManufacturingError::BadRequest(format!("manufacturing business object not found: {object_id}"))
            })?;
        let object_type = business_object_type_from_str(&existing.object_type)?;
        let payload = req
            .payload
            .unwrap_or_else(|| parse_json_or_default(&existing.payload_json, json!({})));
        let blockers = req
            .blockers
            .unwrap_or_else(|| parse_json_or_default(&existing.blockers_json, Vec::<Value>::new()));
        let missing_data = req
            .missing_data
            .unwrap_or_else(|| parse_json_or_default(&existing.missing_data_json, Vec::<Value>::new()));
        let prepared = prepare_business_object(&object_type, req.status.as_deref(), payload, blockers, missing_data)?;
        let payload_json = serde_json::to_string(&prepared.payload)?;
        let blockers_json = serde_json::to_string(&prepared.blockers)?;
        let missing_data_json = serde_json::to_string(&prepared.missing_data)?;
        let evidence_ids_json = req.evidence_ids.as_ref().map(serde_json::to_string).transpose()?;
        let row = self
            .repo
            .update_business_object(
                project_id,
                object_id,
                UpdateManufacturingBusinessObjectParams {
                    status: Some(&prepared.status),
                    payload_json: Some(&payload_json),
                    assistant_id: optional_nullable_trimmed(req.assistant_id.as_ref()),
                    source_task_id: optional_nullable_trimmed(req.source_task_id.as_ref()),
                    evidence_ids: evidence_ids_json.as_deref(),
                    blockers_json: Some(&blockers_json),
                    missing_data_json: Some(&missing_data_json),
                },
            )
            .await?;
        business_object_response(row)
    }

    pub async fn create_delivery_package(
        &self,
        project_id: &str,
        req: CreateManufacturingDeliveryPackageRequest,
    ) -> Result<ManufacturingDeliveryPackageResponse, ManufacturingError> {
        let project = self.get_project(project_id).await?;
        let output_dir = required_trimmed("output_dir", &req.output_dir)?;
        let output_root = PathBuf::from(&output_dir);
        if output_root.exists() && !output_root.is_dir() {
            return Err(ManufacturingError::BadRequest(
                "output_dir must be an existing directory or a directory path that can be created".to_owned(),
            ));
        }
        std::fs::create_dir_all(&output_root).map_err(|source| ManufacturingError::FileWrite {
            path: output_root.to_string_lossy().into_owned(),
            source,
        })?;

        let created_at = aionui_common::now_ms();
        let package_dir = output_root.join(format!("{}-{}", safe_path_component(&project.project_name), project.id));
        let files_dir = package_dir.join("files");
        let evidence_dir = package_dir.join("evidence");
        std::fs::create_dir_all(&files_dir).map_err(|source| ManufacturingError::FileWrite {
            path: files_dir.to_string_lossy().into_owned(),
            source,
        })?;
        std::fs::create_dir_all(&evidence_dir).map_err(|source| ManufacturingError::FileWrite {
            path: evidence_dir.to_string_lossy().into_owned(),
            source,
        })?;

        let files = self.list_files(project_id).await?;
        let tasks = self.list_tasks(project_id).await?;
        let evidence = self.list_evidence(project_id).await?;
        let business_objects = self.list_business_objects(project_id, None).await?;
        let mut copied_files = Vec::new();
        if req.include_project_files.unwrap_or(true) {
            for file in &files {
                copied_files.push(copy_delivery_file(
                    "project_file",
                    &file.id,
                    &file.file_path,
                    Some(&file.sha256),
                    Some(file.size_bytes),
                    &files_dir,
                )?);
            }
        }
        if req.include_evidence_files.unwrap_or(true) {
            for item in &evidence {
                let Some(file_path) = item.file_path.as_deref() else {
                    continue;
                };
                copied_files.push(copy_delivery_file(
                    "evidence",
                    &item.id,
                    file_path,
                    item.sha256.as_deref(),
                    item.size_bytes,
                    &evidence_dir,
                )?);
            }
        }

        let report_path = package_dir.join(DELIVERY_REPORT_FILE);
        let manifest_path = package_dir.join(DELIVERY_MANIFEST_FILE);
        let manifest = json!({
            "project": &project,
            "files": &files,
            "business_objects": &business_objects,
            "tasks": &tasks,
            "evidence": &evidence,
            "delivery": {
                "created_at": created_at,
                "package_dir": package_dir.to_string_lossy(),
                "report_path": report_path.to_string_lossy(),
                "copied_files": &copied_files,
                "no_fake_outputs": true,
                "status_note": "This package records project data and copies real registered files only; it does not imply CAD/CAM execution passed."
            }
        });
        write_text_file(&manifest_path, &serde_json::to_string_pretty(&manifest)?)?;
        write_text_file(
            &report_path,
            &delivery_report_markdown(
                manifest["project"].clone(),
                manifest["files"].as_array().map(Vec::as_slice).unwrap_or_default(),
                manifest["business_objects"]
                    .as_array()
                    .map(Vec::as_slice)
                    .unwrap_or_default(),
                manifest["tasks"].as_array().map(Vec::as_slice).unwrap_or_default(),
                manifest["evidence"].as_array().map(Vec::as_slice).unwrap_or_default(),
                &copied_files,
            ),
        )?;

        let mut linked_reports = project.linked_reports.clone();
        for path in [&report_path, &manifest_path] {
            let path_string = path.to_string_lossy().into_owned();
            if !linked_reports.contains(&path_string) {
                linked_reports.push(path_string);
            }
        }
        let linked_reports_json = serde_json::to_string(&linked_reports)?;
        self.repo
            .update_project(
                project_id,
                UpdateManufacturingProjectParams {
                    linked_reports: Some(&linked_reports_json),
                    ..Default::default()
                },
            )
            .await?;

        Ok(ManufacturingDeliveryPackageResponse {
            project_id: project_id.to_owned(),
            package_dir: package_dir.to_string_lossy().into_owned(),
            manifest_path: manifest_path.to_string_lossy().into_owned(),
            report_path: report_path.to_string_lossy().into_owned(),
            copied_files,
            created_at,
        })
    }

    pub async fn search_project(
        &self,
        project_id: &str,
        req: ManufacturingSearchRequest,
    ) -> Result<ManufacturingSearchResponse, ManufacturingError> {
        let project = self.get_project(project_id).await?;
        let query = required_trimmed("query", &req.query)?;
        let query_lower = query.to_lowercase();
        let limit = req.limit.unwrap_or(DEFAULT_SEARCH_LIMIT).clamp(1, MAX_SEARCH_LIMIT);
        let source_types: Vec<String> = req
            .source_types
            .iter()
            .map(|value| value.trim().to_lowercase())
            .filter(|value| !value.is_empty())
            .collect();
        let mut results = Vec::new();
        let mut blockers = Vec::new();

        if source_allowed(&source_types, "project") {
            let haystack = [
                project.project_name.as_str(),
                project.customer.as_deref().unwrap_or_default(),
                project.part_number.as_deref().unwrap_or_default(),
                project.drawing_number.as_deref().unwrap_or_default(),
                project.revision.as_deref().unwrap_or_default(),
                project.material.as_deref().unwrap_or_default(),
                project.process_type.as_deref().unwrap_or_default(),
                project.status.as_str(),
                project.active_agent_group.as_deref().unwrap_or_default(),
            ]
            .join("\n");
            push_search_result(
                &mut results,
                SearchCandidate {
                    source_type: "project",
                    source_id: &project.id,
                    file_path: None,
                    title: &project.project_name,
                    haystack: &haystack,
                    sha256: None,
                    created_at: project.created_at,
                },
                &query_lower,
            );
        }

        let files = self.list_files(project_id).await?;
        if source_allowed(&source_types, "file") {
            for file in &files {
                let metadata_haystack = [
                    file.file_name.as_str(),
                    file.file_path.as_str(),
                    file.file_ext.as_str(),
                    file.source.as_str(),
                    file.validation_status.as_str(),
                    file.cad_reference_status.as_str(),
                ]
                .join("\n");
                let metadata_matches = metadata_haystack.to_lowercase().contains(&query_lower);
                push_search_result(
                    &mut results,
                    SearchCandidate {
                        source_type: "file",
                        source_id: &file.id,
                        file_path: Some(file.file_path.as_str()),
                        title: &file.file_name,
                        haystack: &metadata_haystack,
                        sha256: Some(file.sha256.as_str()),
                        created_at: file.created_at,
                    },
                    &query_lower,
                );

                match searchable_file_text(file, metadata_matches) {
                    FileSearchContent::Text(text) => push_search_result(
                        &mut results,
                        SearchCandidate {
                            source_type: "file",
                            source_id: &file.id,
                            file_path: Some(file.file_path.as_str()),
                            title: &file.file_name,
                            haystack: &text,
                            sha256: Some(file.sha256.as_str()),
                            created_at: file.created_at,
                        },
                        &query_lower,
                    ),
                    FileSearchContent::Blocked(blocker) => blockers.push(blocker),
                    FileSearchContent::NotIndexed => {}
                }
            }
        }

        if source_allowed(&source_types, "task") {
            let tasks = self.list_tasks(project_id).await?;
            for task in &tasks {
                let haystack = serde_json::to_string(&json!({
                    "task_type": task.task_type,
                    "status": task.status,
                    "input": task.input,
                    "assistant_id": task.assistant_id,
                    "skill_ids": task.skill_ids,
                    "mcp_ids": task.mcp_ids,
                    "logs": task.logs,
                    "error": task.error,
                    "gate_result": task.gate_result
                }))?;
                let title = format!("{} {}", task.task_type, task.status);
                push_search_result(
                    &mut results,
                    SearchCandidate {
                        source_type: "task",
                        source_id: &task.id,
                        file_path: None,
                        title: &title,
                        haystack: &haystack,
                        sha256: None,
                        created_at: task.created_at,
                    },
                    &query_lower,
                );
            }
        }

        if source_allowed(&source_types, "business_object") {
            let business_objects = self.list_business_objects(project_id, None).await?;
            for object in &business_objects {
                let haystack = serde_json::to_string(&json!({
                    "object_type": object.object_type,
                    "status": object.status,
                    "payload": object.payload,
                    "assistant_id": object.assistant_id,
                    "source_task_id": object.source_task_id,
                    "evidence_ids": object.evidence_ids,
                    "blockers": object.blockers,
                    "missing_data": object.missing_data
                }))?;
                let title = format!("{} {}", object.object_type, object.status);
                push_search_result(
                    &mut results,
                    SearchCandidate {
                        source_type: "business_object",
                        source_id: &object.id,
                        file_path: None,
                        title: &title,
                        haystack: &haystack,
                        sha256: None,
                        created_at: object.created_at,
                    },
                    &query_lower,
                );
            }
        }

        if source_allowed(&source_types, "evidence") {
            let evidence = self.list_evidence(project_id).await?;
            for item in &evidence {
                let haystack = serde_json::to_string(&json!({
                    "type": item.r#type,
                    "task_id": item.task_id,
                    "source_tool": item.source_tool,
                    "source_skill": item.source_skill,
                    "file_path": item.file_path,
                    "sha256": item.sha256,
                    "validation_status": item.validation_status,
                    "validation_errors": item.validation_errors
                }))?;
                push_search_result(
                    &mut results,
                    SearchCandidate {
                        source_type: "evidence",
                        source_id: &item.id,
                        file_path: item.file_path.as_deref(),
                        title: &item.r#type,
                        haystack: &haystack,
                        sha256: item.sha256.as_deref(),
                        created_at: item.created_at,
                    },
                    &query_lower,
                );
            }
        }

        results.sort_by(|left, right| {
            right
                .score
                .partial_cmp(&left.score)
                .unwrap_or(std::cmp::Ordering::Equal)
                .then_with(|| right.created_at.cmp(&left.created_at))
        });
        results.truncate(limit);

        Ok(ManufacturingSearchResponse {
            query,
            results,
            blockers,
        })
    }

    pub async fn run_diagnostics(&self) -> Result<ManufacturingDiagnosticsResponse, ManufacturingError> {
        let checks = manufacturing_dependency_checks();
        Ok(ManufacturingDiagnosticsResponse {
            status: diagnostics_status(&checks).to_owned(),
            checked_at: aionui_common::now_ms(),
            platform: std::env::consts::OS.to_owned(),
            checks,
        })
    }

    async fn workflow_blockers(
        &self,
        project_id: &str,
        req: &RunManufacturingWorkflowRequest,
    ) -> Result<Vec<ManufacturingWorkflowBlocker>, ManufacturingError> {
        let mut blockers = Vec::new();
        match req.workflow_type {
            ManufacturingWorkflowType::CadReview
            | ManufacturingWorkflowType::Cad3dTo2d
            | ManufacturingWorkflowType::DrawingCadReview => {
                let files = self.list_files(project_id).await?;
                validate_cad_workflow_files(&files, &req.input_file_ids, &mut blockers);
            }
            ManufacturingWorkflowType::ParametricCadGeneration => {
                validate_parametric_generator_parameters(&req.parameters, &mut blockers);
            }
            ManufacturingWorkflowType::QualityPlan => {
                if missing_requirement_or_param(&req.requirement_text, &req.parameters, "product_description") {
                    blockers.push(blocker(
                        "QUALITY_INPUT_REQUIRED",
                        "Quality planning requires a product description or product_description parameter.",
                        Some("requirement_text"),
                    ));
                }
            }
            ManufacturingWorkflowType::MaintenanceRobotCell => {
                if missing_requirement_or_param(&req.requirement_text, &req.parameters, "equipment_type")
                    && missing_requirement_or_param(&req.requirement_text, &req.parameters, "cell_type")
                {
                    blockers.push(blocker(
                        "MAINTENANCE_OR_CELL_INPUT_REQUIRED",
                        "Maintenance and robot cell planning requires an equipment_type, cell_type, or requirement text.",
                        Some("parameters"),
                    ));
                }
            }
            ManufacturingWorkflowType::RfqToSolution => {
                if missing_requirement_or_param(&req.requirement_text, &req.parameters, "inquiry_text") {
                    blockers.push(blocker(
                        "RFQ_TEXT_REQUIRED",
                        "RFQ to solution requires customer inquiry text or inquiry_text parameter.",
                        Some("requirement_text"),
                    ));
                }
            }
            ManufacturingWorkflowType::SolutionToQuote => {
                for field in ["material_cost", "machining_cost", "tax"] {
                    if !req.parameters.get(field).is_some() {
                        blockers.push(blocker(
                            "QUOTE_COST_PARAMETER_REQUIRED",
                            "Formal quotation requires real cost parameters; otherwise the output must remain estimate_only.",
                            Some(field),
                        ));
                    }
                }
            }
            ManufacturingWorkflowType::QuoteToWorkOrder => {
                for field in ["customer_confirmation", "drawing_revision", "bom_id", "routing_id"] {
                    if !truthy_or_non_empty_param(&req.parameters, field) {
                        blockers.push(blocker(
                            "WORK_ORDER_RELEASE_INPUT_REQUIRED",
                            "Work order release requires customer confirmation, drawing revision, BOM, and routing references.",
                            Some(field),
                        ));
                    }
                }
            }
            ManufacturingWorkflowType::WorkOrderToSchedule => {
                for field in ["machine_list", "shift_calendar", "capacity_calendar"] {
                    if !req.parameters.get(field).is_some() {
                        blockers.push(blocker(
                            "SCHEDULE_CAPACITY_INPUT_REQUIRED",
                            "Scheduling requires real machine, shift, and capacity inputs; otherwise it stays estimate_only.",
                            Some(field),
                        ));
                    }
                }
            }
            ManufacturingWorkflowType::ProjectKnowledgeQa => {
                if missing_requirement_or_param(&req.requirement_text, &req.parameters, "question") {
                    blockers.push(blocker(
                        "KNOWLEDGE_QUESTION_REQUIRED",
                        "Project knowledge QA requires a question and must cite project files, evidence, business objects, or skills.",
                        Some("question"),
                    ));
                }
            }
            ManufacturingWorkflowType::AfterSalesService => {
                if missing_requirement_or_param(&req.requirement_text, &req.parameters, "service_issue") {
                    blockers.push(blocker(
                        "SERVICE_ISSUE_REQUIRED",
                        "After-sales workflow requires a service issue description.",
                        Some("service_issue"),
                    ));
                }
                for field in ["original_project", "product_info"] {
                    if !truthy_or_non_empty_param(&req.parameters, field) {
                        blockers.push(blocker(
                            "SERVICE_CONTEXT_REQUIRED",
                            "After-sales workflow cannot invent warranty, stock, or maintenance history without project context.",
                            Some(field),
                        ));
                    }
                }
            }
        }
        Ok(blockers)
    }

    async fn create_workflow_business_object(
        &self,
        project_id: &str,
        workflow_type: &ManufacturingWorkflowType,
        task: &ManufacturingTaskResponse,
        blockers: &[ManufacturingWorkflowBlocker],
    ) -> Result<(), ManufacturingError> {
        let Some(object_type) = workflow_business_object_type(workflow_type) else {
            return Ok(());
        };
        let status = workflow_business_object_status(workflow_type, blockers);
        let blocker_values: Vec<Value> = blockers
            .iter()
            .map(|item| {
                json!({
                    "code": item.code,
                    "message": item.message,
                    "field": item.field
                })
            })
            .collect();
        let missing_data: Vec<Value> = blockers
            .iter()
            .filter_map(|item| {
                item.field.as_ref().map(|field| {
                    json!({
                        "field": field,
                        "code": item.code
                    })
                })
            })
            .collect();
        let payload = json!({
            "workflow_type": workflow_type.as_str(),
            "source_task_id": task.id,
            "status_note": if blockers.is_empty() {
                "Preflight passed. Real agent execution and file generation still require the configured model and tools."
            } else {
                "Preflight blocked. No fake artifact was generated."
            },
            "task_input": task.input,
            "no_fake_outputs": true
        });
        self.create_business_object(
            project_id,
            CreateManufacturingBusinessObjectRequest {
                object_type,
                status: Some(status.to_owned()),
                payload,
                assistant_id: task.assistant_id.clone(),
                source_task_id: Some(task.id.clone()),
                evidence_ids: task.evidence_ids.clone(),
                blockers: blocker_values,
                missing_data,
            },
        )
        .await?;
        Ok(())
    }

    async fn require_project(&self, project_id: &str) -> Result<ManufacturingProjectRow, ManufacturingError> {
        let id = required_trimmed("project_id", project_id)?;
        self.repo
            .get_project(&id)
            .await?
            .ok_or(ManufacturingError::ProjectNotFound(id))
    }
}

fn required_trimmed(field: &'static str, value: &str) -> Result<String, ManufacturingError> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(ManufacturingError::BadRequest(format!("{field} is required")));
    }
    Ok(trimmed.to_owned())
}

fn workflow_task_type(workflow_type: &ManufacturingWorkflowType) -> ManufacturingTaskType {
    match workflow_type {
        ManufacturingWorkflowType::CadReview => ManufacturingTaskType::CadReview,
        ManufacturingWorkflowType::Cad3dTo2d => ManufacturingTaskType::Cad3dTo2d,
        ManufacturingWorkflowType::ParametricCadGeneration => ManufacturingTaskType::ParametricCadGeneration,
        ManufacturingWorkflowType::QualityPlan => ManufacturingTaskType::QualityPlan,
        ManufacturingWorkflowType::MaintenanceRobotCell => ManufacturingTaskType::RobotCellPlan,
        ManufacturingWorkflowType::RfqToSolution => ManufacturingTaskType::ReportGeneration,
        ManufacturingWorkflowType::SolutionToQuote => ManufacturingTaskType::BomExtraction,
        ManufacturingWorkflowType::QuoteToWorkOrder => ManufacturingTaskType::BomExtraction,
        ManufacturingWorkflowType::WorkOrderToSchedule => ManufacturingTaskType::ReportGeneration,
        ManufacturingWorkflowType::ProjectKnowledgeQa => ManufacturingTaskType::ReportGeneration,
        ManufacturingWorkflowType::AfterSalesService => ManufacturingTaskType::MaintenancePlan,
        ManufacturingWorkflowType::DrawingCadReview => ManufacturingTaskType::CadReview,
    }
}

fn workflow_business_object_type(workflow_type: &ManufacturingWorkflowType) -> Option<ManufacturingBusinessObjectType> {
    match workflow_type {
        ManufacturingWorkflowType::RfqToSolution => Some(ManufacturingBusinessObjectType::Inquiry),
        ManufacturingWorkflowType::SolutionToQuote => Some(ManufacturingBusinessObjectType::Quotation),
        ManufacturingWorkflowType::QuoteToWorkOrder => Some(ManufacturingBusinessObjectType::WorkOrder),
        ManufacturingWorkflowType::WorkOrderToSchedule => Some(ManufacturingBusinessObjectType::Schedule),
        ManufacturingWorkflowType::ProjectKnowledgeQa => Some(ManufacturingBusinessObjectType::QaRecord),
        ManufacturingWorkflowType::AfterSalesService => Some(ManufacturingBusinessObjectType::ServiceCase),
        ManufacturingWorkflowType::DrawingCadReview | ManufacturingWorkflowType::CadReview => {
            Some(ManufacturingBusinessObjectType::Solution)
        }
        ManufacturingWorkflowType::QualityPlan => Some(ManufacturingBusinessObjectType::QaRecord),
        ManufacturingWorkflowType::MaintenanceRobotCell => Some(ManufacturingBusinessObjectType::ManagementSummary),
        ManufacturingWorkflowType::Cad3dTo2d | ManufacturingWorkflowType::ParametricCadGeneration => None,
    }
}

fn workflow_business_object_status(
    workflow_type: &ManufacturingWorkflowType,
    blockers: &[ManufacturingWorkflowBlocker],
) -> &'static str {
    if !blockers.is_empty() {
        return match workflow_type {
            ManufacturingWorkflowType::SolutionToQuote | ManufacturingWorkflowType::WorkOrderToSchedule => {
                "estimate_only"
            }
            ManufacturingWorkflowType::RfqToSolution
            | ManufacturingWorkflowType::ProjectKnowledgeQa
            | ManufacturingWorkflowType::AfterSalesService => "missing_data",
            _ => "blocked",
        };
    }
    match workflow_type {
        ManufacturingWorkflowType::RfqToSolution => "ready_for_solution",
        ManufacturingWorkflowType::SolutionToQuote => "estimate_only",
        ManufacturingWorkflowType::QuoteToWorkOrder => "draft",
        ManufacturingWorkflowType::WorkOrderToSchedule => "proposed",
        ManufacturingWorkflowType::ProjectKnowledgeQa => "answered",
        ManufacturingWorkflowType::AfterSalesService => "draft",
        ManufacturingWorkflowType::DrawingCadReview | ManufacturingWorkflowType::CadReview => "ready",
        ManufacturingWorkflowType::QualityPlan => "draft",
        ManufacturingWorkflowType::MaintenanceRobotCell => "draft",
        ManufacturingWorkflowType::Cad3dTo2d | ManufacturingWorkflowType::ParametricCadGeneration => "ready",
    }
}

fn blocker(code: &str, message: &str, field: Option<&str>) -> ManufacturingWorkflowBlocker {
    ManufacturingWorkflowBlocker {
        code: code.to_owned(),
        message: message.to_owned(),
        field: field.map(str::to_owned),
    }
}

fn validate_cad_workflow_files(
    files: &[ManufacturingProjectFileResponse],
    input_file_ids: &[String],
    blockers: &mut Vec<ManufacturingWorkflowBlocker>,
) {
    if input_file_ids.is_empty() {
        blockers.push(blocker(
            "CAD_INPUT_FILE_REQUIRED",
            "CAD workflows require at least one registered project CAD file.",
            Some("input_file_ids"),
        ));
        return;
    }

    for file_id in input_file_ids {
        let Some(file) = files.iter().find(|item| item.id == *file_id) else {
            blockers.push(blocker(
                "INPUT_FILE_NOT_FOUND",
                "Workflow input_file_ids must reference files already registered in the manufacturing project.",
                Some("input_file_ids"),
            ));
            continue;
        };

        if !is_cad_workflow_file_extension(&file.file_ext) {
            blockers.push(blocker(
                "UNSUPPORTED_WORKFLOW_FILE",
                "This workflow requires SLDPRT, SLDASM, STEP/STP, or IGES/IGS input.",
                Some("input_file_ids"),
            ));
        }
        if file.validation_status == VALIDATION_BLOCKED || file.validation_status == "failed" {
            blockers.push(blocker(
                "INPUT_FILE_BLOCKED",
                "A registered input file is blocked or failed validation; no workflow execution can start.",
                Some("input_file_ids"),
            ));
        }
        if file.file_ext == ".sldasm" && file.cad_reference_status == CAD_REFERENCE_MISSING_VERIFICATION {
            blockers.push(blocker(
                "SLDASM_REFERENCES_UNVERIFIED",
                "SLDASM references are not verified; assembly workflows cannot start.",
                Some("input_file_ids"),
            ));
        }
    }
}

fn is_cad_workflow_file_extension(file_ext: &str) -> bool {
    matches!(file_ext, ".sldprt" | ".sldasm" | ".step" | ".stp" | ".iges" | ".igs")
}

fn validate_parametric_generator_parameters(parameters: &Value, blockers: &mut Vec<ManufacturingWorkflowBlocker>) {
    for name in [
        "length_mm",
        "width_mm",
        "height_mm",
        "tube_outer_diameter_mm",
        "wall_thickness_mm",
        "turns",
    ] {
        if !positive_number_param(parameters, name) {
            blockers.push(blocker(
                "PARAMETER_MISSING_OR_INVALID",
                "Parametric CAD generation requires positive numeric dimensions and turns.",
                Some(name),
            ));
        }
    }
    for name in ["basename", "workspace_dir"] {
        if !non_empty_string_param(parameters, name) {
            blockers.push(blocker(
                "PARAMETER_MISSING_OR_INVALID",
                "Parametric CAD generation requires basename and workspace_dir before real CAD generator execution.",
                Some(name),
            ));
        }
    }
}

fn positive_number_param(parameters: &Value, name: &str) -> bool {
    parameters
        .get(name)
        .and_then(Value::as_f64)
        .is_some_and(|value| value.is_finite() && value > 0.0)
}

fn non_empty_string_param(parameters: &Value, name: &str) -> bool {
    parameters
        .get(name)
        .and_then(Value::as_str)
        .is_some_and(|value| !value.trim().is_empty())
}

fn missing_requirement_or_param(requirement_text: &Option<String>, parameters: &Value, parameter_name: &str) -> bool {
    let has_text = requirement_text
        .as_deref()
        .map(str::trim)
        .is_some_and(|value| !value.is_empty());
    !has_text && !non_empty_string_param(parameters, parameter_name)
}

fn truthy_or_non_empty_param(parameters: &Value, parameter_name: &str) -> bool {
    let Some(value) = parameters.get(parameter_name) else {
        return false;
    };
    match value {
        Value::Bool(value) => *value,
        Value::String(value) => !value.trim().is_empty(),
        Value::Array(value) => !value.is_empty(),
        Value::Object(value) => !value.is_empty(),
        Value::Number(_) => true,
        Value::Null => false,
    }
}

fn optional_nullable_trimmed(value: Option<&Option<String>>) -> Option<Option<&str>> {
    value.map(|inner| inner.as_deref().map(str::trim).filter(|item| !item.is_empty()))
}

fn normalized_extension(path: &Path) -> Result<String, ManufacturingError> {
    let ext = path
        .extension()
        .map(|value| format!(".{}", value.to_string_lossy().to_lowercase()))
        .unwrap_or_default();
    if ALLOWED_FILE_EXTENSIONS.contains(&ext.as_str()) {
        Ok(ext)
    } else {
        Err(ManufacturingError::UnsupportedFileExtension(ext))
    }
}

struct FileValidation {
    cad_reference_status: &'static str,
    validation_status: &'static str,
    errors: Vec<Value>,
}

fn file_validation_for_extension(file_ext: &str) -> FileValidation {
    if file_ext.eq_ignore_ascii_case(".sldasm") {
        return FileValidation {
            cad_reference_status: CAD_REFERENCE_MISSING_VERIFICATION,
            validation_status: VALIDATION_BLOCKED,
            errors: vec![json!({
                "code": SLDASM_REFERENCES_UNVERIFIED,
                "message": "SLDASM references are not verified by the project file center yet."
            })],
        };
    }

    FileValidation {
        cad_reference_status: CAD_REFERENCE_NOT_APPLICABLE,
        validation_status: VALIDATION_PENDING,
        errors: Vec::new(),
    }
}

struct FileFacts {
    path: String,
    sha256: String,
    size_bytes: i64,
}

fn file_facts(path: &str) -> Result<FileFacts, ManufacturingError> {
    let path_buf = PathBuf::from(path);
    let metadata = std::fs::metadata(&path_buf).map_err(|source| {
        if source.kind() == std::io::ErrorKind::NotFound {
            ManufacturingError::FileNotFound(path.to_owned())
        } else {
            ManufacturingError::FileMetadata {
                path: path.to_owned(),
                source,
            }
        }
    })?;
    if metadata.is_dir() {
        return Err(ManufacturingError::FileIsDirectory(path.to_owned()));
    }
    Ok(FileFacts {
        path: path_buf.to_string_lossy().into_owned(),
        sha256: sha256_file(&path_buf)?,
        size_bytes: metadata.len() as i64,
    })
}

fn sha256_file(path: &Path) -> Result<String, ManufacturingError> {
    let bytes = std::fs::read(path).map_err(|source| ManufacturingError::FileRead {
        path: path.to_string_lossy().into_owned(),
        source,
    })?;
    Ok(format!("{:x}", Sha256::digest(bytes)))
}

fn manufacturing_dependency_checks() -> Vec<ManufacturingDependencyCheck> {
    vec![
        platform_windows_check(),
        command_dependency_check(
            "python",
            "Python",
            &["PARAMETRIC_CAD_GENERATION", "CAD_GENERATOR_PREVIEW"],
            "python",
            &["-c", "import sys; print(sys.executable); print(sys.version)"],
        ),
        command_dependency_check(
            "build123d",
            "build123d",
            &["PARAMETRIC_CAD_GENERATION"],
            "python",
            &[
                "-c",
                "import build123d; print(getattr(build123d, '__version__', 'build123d import ok'))",
            ],
        ),
        command_dependency_check(
            "opencascade_ocp",
            "OpenCascade OCP",
            &["PARAMETRIC_CAD_GENERATION", "CAD_GENERATOR_PREVIEW"],
            "python",
            &["-c", "import OCP; print('OCP import ok')"],
        ),
        solidworks_command_check(
            "solidworks_com_registered",
            "SolidWorks COM registration",
            &["SOLIDWORKS_AUTOMATION", "CAD_3D_TO_2D", "DFM_REVIEW"],
            "$ErrorActionPreference='Stop'; try { $type=[type]::GetTypeFromProgID('SldWorks.Application'); if ($null -eq $type) { Write-Output 'SldWorks.Application ProgID is not registered'; exit 2 }; Write-Output 'SldWorks.Application registered' } catch { Write-Output 'SldWorks.Application ProgID is not registered'; exit 2 }",
        ),
        command_dependency_check(
            "solidworks_running",
            "Active SolidWorks COM session",
            &["SOLIDWORKS_AUTOMATION", "CAD_3D_TO_2D", "MOTION_STUDY"],
            "python",
            &["-c", solidworks_running_python_script()],
        ),
        solidworks_motion_typelib_check(),
    ]
}

fn platform_windows_check() -> ManufacturingDependencyCheck {
    if cfg!(target_os = "windows") {
        dependency_check(
            "platform_windows",
            "Windows platform",
            DIAGNOSTIC_PASSED,
            &["SOLIDWORKS_AUTOMATION", "WINDOWS_PACKAGE"],
            "Running on Windows.",
            None,
        )
    } else {
        dependency_check(
            "platform_windows",
            "Windows platform",
            DIAGNOSTIC_BLOCKED,
            &["SOLIDWORKS_AUTOMATION", "WINDOWS_PACKAGE"],
            "SolidWorks COM automation requires Windows.",
            None,
        )
    }
}

fn solidworks_command_check(
    id: &str,
    label: &str,
    required_for: &[&str],
    script: &str,
) -> ManufacturingDependencyCheck {
    if !cfg!(target_os = "windows") {
        return dependency_check(
            id,
            label,
            DIAGNOSTIC_BLOCKED,
            required_for,
            "SolidWorks COM checks require Windows.",
            None,
        );
    }

    command_dependency_check(
        id,
        label,
        required_for,
        "powershell.exe",
        &["-NoProfile", "-STA", "-Command", script],
    )
}

fn solidworks_running_python_script() -> &'static str {
    r#"import sys
try:
    import win32com.client
    def com_member(obj, name):
        member = getattr(obj, name)
        if callable(member):
            try:
                return member()
            except TypeError:
                return member
        return member
    sw = win32com.client.GetActiveObject('SldWorks.Application')
    revision = com_member(sw, 'RevisionNumber')
    print(f'Active SolidWorks session: {revision}')
except Exception as exc:
    print('No active SolidWorks COM session. Start SolidWorks before running SolidWorks automation gates. ' + repr(exc))
    sys.exit(2)"#
}

fn command_dependency_check(
    id: &str,
    label: &str,
    required_for: &[&str],
    program: &str,
    args: &[&str],
) -> ManufacturingDependencyCheck {
    let command = format_command(program, args);
    match Command::new(program).args(args).output() {
        Ok(output) if output.status.success() => dependency_check(
            id,
            label,
            DIAGNOSTIC_PASSED,
            required_for,
            &command_success_details(&output),
            Some(command),
        ),
        Ok(output) => dependency_check(
            id,
            label,
            DIAGNOSTIC_BLOCKED,
            required_for,
            &command_failure_details(&output),
            Some(command),
        ),
        Err(source) => dependency_check(
            id,
            label,
            DIAGNOSTIC_BLOCKED,
            required_for,
            &format!("Failed to run command: {source}"),
            Some(command),
        ),
    }
}

fn solidworks_motion_typelib_check() -> ManufacturingDependencyCheck {
    if !cfg!(target_os = "windows") {
        return dependency_check(
            "solidworks_motion_typelib",
            "SolidWorks Motion typelib",
            DIAGNOSTIC_BLOCKED,
            &["MOTION_STUDY"],
            "SolidWorks Motion typelib lookup requires Windows.",
            None,
        );
    }

    match find_solidworks_motion_typelib() {
        Some(path) => dependency_check(
            "solidworks_motion_typelib",
            "SolidWorks Motion typelib",
            DIAGNOSTIC_PASSED,
            &["MOTION_STUDY"],
            &format!("Found {}", path.to_string_lossy()),
            Some("search Program Files for swmotionstudy.tlb".to_owned()),
        ),
        None => dependency_check(
            "solidworks_motion_typelib",
            "SolidWorks Motion typelib",
            DIAGNOSTIC_BLOCKED,
            &["MOTION_STUDY"],
            "swmotionstudy.tlb was not found under the standard SolidWorks Program Files locations.",
            Some("search Program Files for swmotionstudy.tlb".to_owned()),
        ),
    }
}

fn dependency_check(
    id: &str,
    label: &str,
    status: &str,
    required_for: &[&str],
    details: &str,
    command: Option<String>,
) -> ManufacturingDependencyCheck {
    ManufacturingDependencyCheck {
        id: id.to_owned(),
        label: label.to_owned(),
        status: status.to_owned(),
        required_for: required_for.iter().map(|value| (*value).to_owned()).collect(),
        details: truncate_diagnostic_detail(details),
        command,
    }
}

fn diagnostics_status(checks: &[ManufacturingDependencyCheck]) -> &'static str {
    if checks.iter().all(|check| check.status == DIAGNOSTIC_PASSED) {
        DIAGNOSTIC_PASSED
    } else {
        DIAGNOSTIC_BLOCKED
    }
}

fn format_command(program: &str, args: &[&str]) -> String {
    std::iter::once(program)
        .chain(args.iter().copied())
        .map(|part| {
            if part.contains(' ') {
                format!("\"{part}\"")
            } else {
                part.to_owned()
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn command_success_details(output: &std::process::Output) -> String {
    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_owned();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_owned();
    if stdout.is_empty() && stderr.is_empty() {
        "Command exited successfully.".to_owned()
    } else if stderr.is_empty() {
        stdout
    } else if stdout.is_empty() {
        stderr
    } else {
        format!("{stdout}\n{stderr}")
    }
}

fn command_failure_details(output: &std::process::Output) -> String {
    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_owned();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_owned();
    let code = output
        .status
        .code()
        .map(|value| value.to_string())
        .unwrap_or_else(|| "terminated by signal".to_owned());
    let detail = if stdout.is_empty() && stderr.is_empty() {
        "No stdout or stderr was produced.".to_owned()
    } else if stderr.is_empty() {
        stdout
    } else if stdout.is_empty() {
        stderr
    } else {
        format!("{stdout}\n{stderr}")
    };
    format!("Command exited with code {code}: {detail}")
}

fn truncate_diagnostic_detail(value: &str) -> String {
    const MAX_DETAIL_LEN: usize = 900;
    let normalized = value.trim();
    if normalized.chars().count() <= MAX_DETAIL_LEN {
        return normalized.to_owned();
    }
    let truncated: String = normalized.chars().take(MAX_DETAIL_LEN).collect();
    format!("{truncated}...")
}

fn find_solidworks_motion_typelib() -> Option<PathBuf> {
    for root in solidworks_program_roots() {
        let Ok(entries) = std::fs::read_dir(&root) else {
            continue;
        };
        for entry in entries.flatten() {
            let Ok(file_type) = entry.file_type() else {
                continue;
            };
            if !file_type.is_dir() {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_lowercase();
            if !name.starts_with("solidworks corp") {
                continue;
            }
            for relative in [
                "SOLIDWORKS\\swmotionstudy.tlb",
                "SOLIDWORKS\\api\\redist\\swmotionstudy.tlb",
            ] {
                let candidate = entry.path().join(relative);
                if candidate.is_file() {
                    return Some(candidate);
                }
            }
        }
    }
    None
}

fn solidworks_program_roots() -> Vec<PathBuf> {
    let mut roots = Vec::new();
    for key in ["ProgramFiles", "ProgramFiles(x86)"] {
        if let Some(value) = std::env::var_os(key) {
            let path = PathBuf::from(value);
            if !roots.contains(&path) {
                roots.push(path);
            }
        }
    }
    for path in [
        PathBuf::from("C:\\Program Files"),
        PathBuf::from("C:\\Program Files (x86)"),
    ] {
        if !roots.contains(&path) {
            roots.push(path);
        }
    }
    roots
}

fn task_defaults(task_type: &ManufacturingTaskType) -> TaskDefaults {
    match task_type {
        ManufacturingTaskType::CadReview => TaskDefaults {
            assistant_id: "manufacturing-cad-router",
            skill_ids: vec![
                "cad-skills",
                "dfm-manufacturing-checks",
                "solidworks-skill-matrix",
                "solidworks-api-safety",
                "solidworks-export-review",
                "solidworks-vibecad-planner",
            ],
            mcp_ids: vec![BUILTIN_SOLIDWORKS_MCP, BUILTIN_CAD_GENERATOR_MCP],
        },
        ManufacturingTaskType::Cad3dTo2d => TaskDefaults {
            assistant_id: "manufacturing-cad-router",
            skill_ids: vec![
                "solidworks-drawing-3d-to-2d",
                "solidworks-3d-to-2d",
                "solidworks-api-safety",
            ],
            mcp_ids: vec![BUILTIN_SOLIDWORKS_MCP],
        },
        ManufacturingTaskType::ParametricCadGeneration => TaskDefaults {
            assistant_id: "parametric-cad-workbench",
            skill_ids: vec![
                "parametric-cad",
                "cadquery",
                "freecad",
                "openscad",
                "occt",
                "solvespace",
                "solidworks-parametric-parts",
            ],
            mcp_ids: vec![BUILTIN_CAD_GENERATOR_MCP],
        },
        ManufacturingTaskType::DfmReview => TaskDefaults {
            assistant_id: "dfm-cnc-reviewer",
            skill_ids: vec![
                "dfm-manufacturing-checks",
                "cnc-machining-checks",
                "solidworks-export-review",
                "solidworks-cnc-fillet-chamfer",
            ],
            mcp_ids: vec![BUILTIN_SOLIDWORKS_MCP],
        },
        ManufacturingTaskType::CncReview => TaskDefaults {
            assistant_id: "dfm-cnc-reviewer",
            skill_ids: vec!["cnc-machining-checks", "cnc-operator", "solidworks-cnc-fillet-chamfer"],
            mcp_ids: vec![BUILTIN_SOLIDWORKS_MCP],
        },
        ManufacturingTaskType::BomExtraction => TaskDefaults {
            assistant_id: "manufacturing-ops-planner",
            skill_ids: vec![
                "manufacturing-expert",
                "odoo-manufacturing-advisor-v2",
                "solidworks-assembly-mates",
            ],
            mcp_ids: vec![BUILTIN_SOLIDWORKS_MCP],
        },
        ManufacturingTaskType::QualityPlan => TaskDefaults {
            assistant_id: "quality-apqp-agent",
            skill_ids: vec!["automotivemanufacturing", "pfmea", "controlplan", "msa", "spc"],
            mcp_ids: vec![],
        },
        ManufacturingTaskType::MaintenancePlan => TaskDefaults {
            assistant_id: "maintenance-reliability-agent",
            skill_ids: vec!["maintenance-engineer", "manufacturing-expert"],
            mcp_ids: vec![],
        },
        ManufacturingTaskType::RobotCellPlan => TaskDefaults {
            assistant_id: "machine-tending-cell-agent",
            skill_ids: vec![
                "os-09-manufacturing-and-industrial-production",
                "robot-09-machine-tending-robot",
                "cnc-operator",
            ],
            mcp_ids: vec![],
        },
        ManufacturingTaskType::ReportGeneration => TaskDefaults {
            assistant_id: "manufacturing-ops-planner",
            skill_ids: vec!["manufacturing-expert", "cad-cam-assistant", "automotivemanufacturing"],
            mcp_ids: vec![],
        },
    }
}

fn serialize_optional<T: serde::Serialize>(value: &Option<T>) -> Result<Option<String>, ManufacturingError> {
    value
        .as_ref()
        .map(serde_json::to_string)
        .transpose()
        .map_err(ManufacturingError::from)
}

fn serialize_optional_nullable<T: serde::Serialize>(
    value: &Option<Option<T>>,
) -> Result<Option<Option<String>>, ManufacturingError> {
    value
        .as_ref()
        .map(|inner| inner.as_ref().map(serde_json::to_string).transpose())
        .transpose()
        .map_err(ManufacturingError::from)
}

impl From<serde_json::Error> for ManufacturingError {
    fn from(source: serde_json::Error) -> Self {
        ManufacturingError::StoredJson {
            field: "request",
            source,
        }
    }
}

fn parse_vec_string(raw: &str, field: &'static str) -> Result<Vec<String>, ManufacturingError> {
    serde_json::from_str(raw).map_err(|source| ManufacturingError::StoredJson { field, source })
}

fn parse_vec_value(raw: &str, field: &'static str) -> Result<Vec<Value>, ManufacturingError> {
    serde_json::from_str(raw).map_err(|source| ManufacturingError::StoredJson { field, source })
}

fn parse_value(raw: &str, field: &'static str) -> Result<Value, ManufacturingError> {
    serde_json::from_str(raw).map_err(|source| ManufacturingError::StoredJson { field, source })
}

fn parse_optional_value(raw: Option<&str>, field: &'static str) -> Result<Option<Value>, ManufacturingError> {
    raw.map(|value| parse_value(value, field)).transpose()
}

fn parse_json_or_default<T>(raw: &str, fallback: T) -> T
where
    T: serde::de::DeserializeOwned,
{
    serde_json::from_str(raw).unwrap_or(fallback)
}

struct PreparedBusinessObject {
    object_type: ManufacturingBusinessObjectType,
    status: String,
    payload: Value,
    blockers: Vec<Value>,
    missing_data: Vec<Value>,
}

fn prepare_business_object(
    object_type: &ManufacturingBusinessObjectType,
    requested_status: Option<&str>,
    payload: Value,
    blockers: Vec<Value>,
    missing_data: Vec<Value>,
) -> Result<PreparedBusinessObject, ManufacturingError> {
    let payload = if payload.is_null() { json!({}) } else { payload };
    if !payload.is_object() {
        return Err(ManufacturingError::BadRequest(
            "manufacturing business object payload must be a JSON object".to_owned(),
        ));
    }

    let mut status = requested_status
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_owned)
        .unwrap_or_else(|| default_business_object_status(object_type).to_owned());
    let mut blockers = blockers;
    let mut missing_data = missing_data;

    match object_type {
        ManufacturingBusinessObjectType::Inquiry => {
            add_missing_fields(&payload, &mut missing_data, &["customer_name", "part_name", "quantity"]);
            if !missing_data.is_empty() && status == "received" {
                status = "missing_info".to_owned();
            }
        }
        ManufacturingBusinessObjectType::Solution => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &["manufacturing_method", "quality_requirements"],
            );
            if !missing_data.is_empty() && status == "ready" {
                status = "draft".to_owned();
            }
        }
        ManufacturingBusinessObjectType::Quotation => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &[
                    "material_cost",
                    "machining_cost",
                    "setup_cost",
                    "outsourcing_cost",
                    "tax",
                ],
            );
            if is_formal_quote_status(&status) && !missing_data.is_empty() {
                return Err(ManufacturingError::BadRequest(
                    "formal quotation requires real cost parameters; use estimate_only or blocked when data is missing"
                        .to_owned(),
                ));
            }
            if !missing_data.is_empty() && status == "draft" {
                status = "estimate_only".to_owned();
            }
            if status == "final_quote_success" {
                return Err(ManufacturingError::BadRequest(
                    "final_quote_success is not a valid manufacturing quotation status".to_owned(),
                ));
            }
        }
        ManufacturingBusinessObjectType::BomLine => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &["item_code", "item_name", "quantity", "unit"],
            );
            if !missing_data.is_empty() && status == "ready" {
                status = "draft".to_owned();
            }
        }
        ManufacturingBusinessObjectType::Routing => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &["operation_no", "operation_name", "machine_type"],
            );
            if !missing_data.is_empty() && status == "ready" {
                status = "draft".to_owned();
            }
        }
        ManufacturingBusinessObjectType::WorkOrder => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &["customer_confirmation", "order_no", "bom_id", "routing_id", "revision"],
            );
            if is_released_status(&status) && !missing_data.is_empty() {
                return Err(ManufacturingError::BadRequest(
                    "released work order requires customer confirmation, order info, BOM, routing, and drawing revision"
                        .to_owned(),
                ));
            }
            if !missing_data.is_empty() {
                status = "draft".to_owned();
            }
        }
        ManufacturingBusinessObjectType::Schedule => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &["machine_list", "shift_calendar", "capacity_calendar", "work_order_id"],
            );
            if is_committed_schedule_status(&status) && !missing_data.is_empty() {
                return Err(ManufacturingError::BadRequest(
                    "committed schedule requires real machine, shift, capacity, and work order data".to_owned(),
                ));
            }
            if !missing_data.is_empty() && status == "proposed" {
                status = "estimate_only".to_owned();
            }
        }
        ManufacturingBusinessObjectType::QaRecord => {
            if !has_any_payload_field(&payload, &["cited_files", "cited_evidence", "cited_skills"]) {
                add_missing_field(&mut missing_data, "citations", "source citations are required");
                if status == "answered" {
                    return Err(ManufacturingError::BadRequest(
                        "knowledge QA answers require project file, evidence, business object, or skill citations"
                            .to_owned(),
                    ));
                }
                status = "blocked".to_owned();
            }
        }
        ManufacturingBusinessObjectType::ServiceCase => {
            add_missing_fields(
                &payload,
                &mut missing_data,
                &["issue_description", "original_project", "product", "warranty_status"],
            );
            if !missing_data.is_empty() && status == "open" {
                status = "missing_data".to_owned();
            }
        }
        ManufacturingBusinessObjectType::ManagementSummary => {
            if payload.get("fabricated_metrics").is_some() {
                blockers.push(json!({
                    "code": "FABRICATED_MANAGEMENT_METRICS_FORBIDDEN",
                    "message": "Management summaries may only aggregate existing system data."
                }));
                status = "blocked".to_owned();
            }
        }
    }

    Ok(PreparedBusinessObject {
        object_type: object_type.clone(),
        status,
        payload,
        blockers,
        missing_data,
    })
}

fn default_business_object_status(object_type: &ManufacturingBusinessObjectType) -> &'static str {
    match object_type {
        ManufacturingBusinessObjectType::Inquiry => "received",
        ManufacturingBusinessObjectType::Solution => "draft",
        ManufacturingBusinessObjectType::Quotation => "draft",
        ManufacturingBusinessObjectType::BomLine => "draft",
        ManufacturingBusinessObjectType::Routing => "draft",
        ManufacturingBusinessObjectType::WorkOrder => "draft",
        ManufacturingBusinessObjectType::Schedule => "proposed",
        ManufacturingBusinessObjectType::QaRecord => "draft",
        ManufacturingBusinessObjectType::ServiceCase => "open",
        ManufacturingBusinessObjectType::ManagementSummary => "draft",
    }
}

fn business_object_type_from_str(value: &str) -> Result<ManufacturingBusinessObjectType, ManufacturingError> {
    match value {
        "inquiry" => Ok(ManufacturingBusinessObjectType::Inquiry),
        "solution" => Ok(ManufacturingBusinessObjectType::Solution),
        "quotation" => Ok(ManufacturingBusinessObjectType::Quotation),
        "bom_line" => Ok(ManufacturingBusinessObjectType::BomLine),
        "routing" => Ok(ManufacturingBusinessObjectType::Routing),
        "work_order" => Ok(ManufacturingBusinessObjectType::WorkOrder),
        "schedule" => Ok(ManufacturingBusinessObjectType::Schedule),
        "qa_record" => Ok(ManufacturingBusinessObjectType::QaRecord),
        "service_case" => Ok(ManufacturingBusinessObjectType::ServiceCase),
        "management_summary" => Ok(ManufacturingBusinessObjectType::ManagementSummary),
        _ => Err(ManufacturingError::BadRequest(format!(
            "unsupported manufacturing business object type: {value}"
        ))),
    }
}

fn add_missing_fields(payload: &Value, missing_data: &mut Vec<Value>, fields: &[&str]) {
    for field in fields {
        if payload_field_missing(payload, field) {
            add_missing_field(missing_data, field, "required field is missing");
        }
    }
}

fn add_missing_field(missing_data: &mut Vec<Value>, field: &str, reason: &str) {
    if missing_data
        .iter()
        .any(|item| item.get("field").and_then(Value::as_str) == Some(field))
    {
        return;
    }
    missing_data.push(json!({
        "field": field,
        "reason": reason
    }));
}

fn payload_field_missing(payload: &Value, field: &str) -> bool {
    match payload.get(field) {
        Some(Value::Null) | None => true,
        Some(Value::String(value)) => value.trim().is_empty(),
        Some(Value::Array(value)) => value.is_empty(),
        Some(Value::Object(value)) => value.is_empty(),
        Some(_) => false,
    }
}

fn has_any_payload_field(payload: &Value, fields: &[&str]) -> bool {
    fields.iter().any(|field| !payload_field_missing(payload, field))
}

fn is_formal_quote_status(status: &str) -> bool {
    matches!(status, "formal" | "formal_quote" | "final" | "quoted")
}

fn is_released_status(status: &str) -> bool {
    matches!(status, "ready" | "released" | "in_progress" | "completed")
}

fn is_committed_schedule_status(status: &str) -> bool {
    matches!(status, "scheduled" | "released" | "committed" | "confirmed")
}

fn project_response(row: ManufacturingProjectRow) -> Result<ManufacturingProjectResponse, ManufacturingError> {
    Ok(ManufacturingProjectResponse {
        id: row.id,
        project_name: row.name,
        customer: row.customer,
        part_number: row.part_number,
        drawing_number: row.drawing_number,
        revision: row.revision,
        material: row.material,
        process_type: row.process_type,
        status: row.status,
        linked_conversations: parse_vec_string(&row.linked_conversations, "linked_conversations")?,
        linked_files: parse_vec_string(&row.linked_files, "linked_files")?,
        linked_outputs: parse_vec_string(&row.linked_outputs, "linked_outputs")?,
        linked_reports: parse_vec_string(&row.linked_reports, "linked_reports")?,
        active_agent_group: row.active_agent_group,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

fn file_response(row: ManufacturingProjectFileRow) -> Result<ManufacturingProjectFileResponse, ManufacturingError> {
    Ok(ManufacturingProjectFileResponse {
        id: row.id,
        project_id: row.project_id,
        file_path: row.file_path,
        file_name: row.file_name,
        file_ext: row.file_ext,
        sha256: row.sha256,
        size_bytes: row.size_bytes,
        source: row.source,
        origin_task_id: row.origin_task_id,
        cad_reference_status: row.cad_reference_status,
        validation_status: row.validation_status,
        validation_errors: parse_vec_value(&row.validation_errors, "validation_errors")?,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

fn task_response(row: ManufacturingProjectTaskRow) -> Result<ManufacturingTaskResponse, ManufacturingError> {
    Ok(ManufacturingTaskResponse {
        id: row.id,
        project_id: row.project_id,
        task_type: row.task_type,
        status: row.status,
        input: parse_value(&row.input_json, "input_json")?,
        assistant_id: row.assistant_id,
        skill_ids: parse_vec_string(&row.skill_ids, "skill_ids")?,
        mcp_ids: parse_vec_string(&row.mcp_ids, "mcp_ids")?,
        output_file_ids: parse_vec_string(&row.output_file_ids, "output_file_ids")?,
        logs: parse_vec_value(&row.log_json, "log_json")?,
        error: parse_optional_value(row.error_json.as_deref(), "error_json")?,
        evidence_ids: parse_vec_string(&row.evidence_ids, "evidence_ids")?,
        gate_result: parse_optional_value(row.gate_result_json.as_deref(), "gate_result_json")?,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

fn evidence_response(
    row: ManufacturingProjectEvidenceRow,
) -> Result<ManufacturingEvidenceResponse, ManufacturingError> {
    Ok(ManufacturingEvidenceResponse {
        id: row.id,
        project_id: row.project_id,
        task_id: row.task_id,
        r#type: row.r#type,
        source_tool: row.source_tool,
        source_skill: row.source_skill,
        file_path: row.file_path,
        sha256: row.sha256,
        size_bytes: row.size_bytes,
        validation_status: row.validation_status,
        validation_errors: parse_vec_value(&row.validation_errors, "validation_errors")?,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

fn business_object_response(
    row: ManufacturingBusinessObjectRow,
) -> Result<ManufacturingBusinessObjectResponse, ManufacturingError> {
    Ok(ManufacturingBusinessObjectResponse {
        id: row.id,
        project_id: row.project_id,
        object_type: row.object_type,
        status: row.status,
        payload: parse_value(&row.payload_json, "payload_json")?,
        assistant_id: row.assistant_id,
        source_task_id: row.source_task_id,
        evidence_ids: parse_vec_string(&row.evidence_ids, "evidence_ids")?,
        blockers: parse_vec_value(&row.blockers_json, "blockers_json")?,
        missing_data: parse_vec_value(&row.missing_data_json, "missing_data_json")?,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

fn copy_delivery_file(
    source_type: &str,
    source_id: &str,
    original_path: &str,
    expected_sha256: Option<&str>,
    expected_size_bytes: Option<i64>,
    target_dir: &Path,
) -> Result<ManufacturingDeliveryPackageFile, ManufacturingError> {
    let original = PathBuf::from(original_path);
    let metadata = std::fs::metadata(&original).map_err(|source| {
        if source.kind() == std::io::ErrorKind::NotFound {
            ManufacturingError::FileNotFound(original_path.to_owned())
        } else {
            ManufacturingError::FileMetadata {
                path: original_path.to_owned(),
                source,
            }
        }
    })?;
    if metadata.is_dir() {
        return Err(ManufacturingError::FileIsDirectory(original_path.to_owned()));
    }
    let actual_sha256 = sha256_file(&original)?;
    let actual_size_bytes = metadata.len() as i64;
    if expected_sha256.is_some_and(|expected| expected != actual_sha256) {
        return Err(ManufacturingError::BadRequest(format!(
            "{source_type} {source_id} sha256 no longer matches the registered project record"
        )));
    }
    if expected_size_bytes.is_some_and(|expected| expected != actual_size_bytes) {
        return Err(ManufacturingError::BadRequest(format!(
            "{source_type} {source_id} size no longer matches the registered project record"
        )));
    }

    let original_name = original
        .file_name()
        .map(|value| value.to_string_lossy().into_owned())
        .unwrap_or_else(|| "file".to_owned());
    let packaged_path = target_dir.join(safe_path_component(&format!(
        "{source_type}-{source_id}-{original_name}"
    )));
    std::fs::copy(&original, &packaged_path).map_err(|source| ManufacturingError::FileWrite {
        path: packaged_path.to_string_lossy().into_owned(),
        source,
    })?;
    let packaged_sha256 = sha256_file(&packaged_path)?;
    if packaged_sha256 != actual_sha256 {
        return Err(ManufacturingError::BadRequest(format!(
            "{source_type} {source_id} copy verification failed"
        )));
    }

    Ok(ManufacturingDeliveryPackageFile {
        source_type: source_type.to_owned(),
        source_id: source_id.to_owned(),
        original_path: original.to_string_lossy().into_owned(),
        packaged_path: packaged_path.to_string_lossy().into_owned(),
        sha256: actual_sha256,
        size_bytes: actual_size_bytes,
    })
}

fn safe_path_component(value: &str) -> String {
    let mut output = String::with_capacity(value.len().min(96));
    for character in value.chars().take(96) {
        if character.is_ascii_alphanumeric() || matches!(character, '-' | '_' | '.') {
            output.push(character);
        } else {
            output.push('_');
        }
    }
    let trimmed = output.trim_matches('_');
    if trimmed.is_empty() {
        "manufacturing-project".to_owned()
    } else {
        trimmed.to_owned()
    }
}

fn write_text_file(path: &Path, content: &str) -> Result<(), ManufacturingError> {
    std::fs::write(path, content).map_err(|source| ManufacturingError::FileWrite {
        path: path.to_string_lossy().into_owned(),
        source,
    })
}

fn delivery_report_markdown(
    project: Value,
    files: &[Value],
    business_objects: &[Value],
    tasks: &[Value],
    evidence: &[Value],
    copied_files: &[ManufacturingDeliveryPackageFile],
) -> String {
    let project_name = project
        .get("project_name")
        .and_then(Value::as_str)
        .unwrap_or("Manufacturing project");
    let project_id = project.get("id").and_then(Value::as_str).unwrap_or("unknown");
    let blocked_tasks = tasks
        .iter()
        .filter(|task| task.get("status").and_then(Value::as_str) == Some("blocked"))
        .count();
    let failed_tasks = tasks
        .iter()
        .filter(|task| task.get("status").and_then(Value::as_str) == Some("failed"))
        .count();
    let blocked_evidence = evidence
        .iter()
        .filter(|item| item.get("validation_status").and_then(Value::as_str) == Some("blocked"))
        .count();
    let failed_evidence = evidence
        .iter()
        .filter(|item| item.get("validation_status").and_then(Value::as_str) == Some("failed"))
        .count();
    let mut markdown = String::new();
    markdown.push_str(&format!(
        "# Manufacturing Delivery Package\n\nProject: `{project_name}`\n\nProject ID: `{project_id}`\n\n"
    ));
    markdown.push_str("This report is generated from registered project records and copied real files only. It does not mark CAD/CAM execution as passed unless the referenced task or evidence record says so.\n\n");
    markdown.push_str("## Summary\n\n");
    markdown.push_str(&format!("- Files: {}\n", files.len()));
    markdown.push_str(&format!("- Business objects: {}\n", business_objects.len()));
    markdown.push_str(&format!("- Tasks: {}\n", tasks.len()));
    markdown.push_str(&format!("- Evidence records: {}\n", evidence.len()));
    markdown.push_str(&format!("- Copied real files: {}\n", copied_files.len()));
    markdown.push_str(&format!("- Blocked tasks: {blocked_tasks}\n"));
    markdown.push_str(&format!("- Failed tasks: {failed_tasks}\n"));
    markdown.push_str(&format!("- Blocked evidence: {blocked_evidence}\n"));
    markdown.push_str(&format!("- Failed evidence: {failed_evidence}\n\n"));
    markdown.push_str("## Business Objects\n\n");
    if business_objects.is_empty() {
        markdown.push_str("No V0.4 manufacturing business objects are registered for this project.\n\n");
    } else {
        markdown
            .push_str("| Object | Status | Assistant | Missing data | Blockers |\n| --- | --- | --- | --- | --- |\n");
        for item in business_objects {
            markdown.push_str(&format!(
                "| {} | {} | {} | {} | {} |\n",
                md_cell(item.get("object_type").and_then(Value::as_str).unwrap_or("")),
                md_cell(item.get("status").and_then(Value::as_str).unwrap_or("")),
                md_cell(item.get("assistant_id").and_then(Value::as_str).unwrap_or("")),
                item.get("missing_data")
                    .and_then(Value::as_array)
                    .map(Vec::len)
                    .unwrap_or(0),
                item.get("blockers")
                    .and_then(Value::as_array)
                    .map(Vec::len)
                    .unwrap_or(0),
            ));
        }
        markdown.push('\n');
    }
    markdown.push_str("## Task Gate State\n\n");
    if tasks.is_empty() {
        markdown.push_str("No manufacturing tasks are registered for this project.\n\n");
    } else {
        markdown.push_str("| Task | Status | Assistant | Skills | MCP |\n| --- | --- | --- | --- | --- |\n");
        for task in tasks {
            markdown.push_str(&format!(
                "| {} | {} | {} | {} | {} |\n",
                md_cell(task.get("task_type").and_then(Value::as_str).unwrap_or("")),
                md_cell(task.get("status").and_then(Value::as_str).unwrap_or("")),
                md_cell(task.get("assistant_id").and_then(Value::as_str).unwrap_or("")),
                md_cell(&json_array_join(task.get("skill_ids"))),
                md_cell(&json_array_join(task.get("mcp_ids"))),
            ));
        }
        markdown.push('\n');
    }
    markdown.push_str("## Evidence\n\n");
    if evidence.is_empty() {
        markdown.push_str("No evidence records are registered for this project.\n\n");
    } else {
        markdown.push_str("| Evidence | Status | Tool | Skill | File |\n| --- | --- | --- | --- | --- |\n");
        for item in evidence {
            markdown.push_str(&format!(
                "| {} | {} | {} | {} | {} |\n",
                md_cell(item.get("type").and_then(Value::as_str).unwrap_or("")),
                md_cell(item.get("validation_status").and_then(Value::as_str).unwrap_or("")),
                md_cell(item.get("source_tool").and_then(Value::as_str).unwrap_or("")),
                md_cell(item.get("source_skill").and_then(Value::as_str).unwrap_or("")),
                md_cell(item.get("file_path").and_then(Value::as_str).unwrap_or("")),
            ));
        }
        markdown.push('\n');
    }
    markdown.push_str("## Copied Files\n\n");
    if copied_files.is_empty() {
        markdown.push_str("No source files were copied into this package.\n");
    } else {
        markdown.push_str("| Source | Size | SHA-256 | Packaged path |\n| --- | ---: | --- | --- |\n");
        for item in copied_files {
            markdown.push_str(&format!(
                "| {}:{} | {} | `{}` | {} |\n",
                md_cell(&item.source_type),
                md_cell(&item.source_id),
                item.size_bytes,
                item.sha256,
                md_cell(&item.packaged_path),
            ));
        }
    }
    markdown
}

fn json_array_join(value: Option<&Value>) -> String {
    value
        .and_then(Value::as_array)
        .map(|items| items.iter().filter_map(Value::as_str).collect::<Vec<_>>().join(", "))
        .unwrap_or_default()
}

fn md_cell(value: &str) -> String {
    value.replace('|', "\\|").replace('\n', " ")
}

struct SearchCandidate<'a> {
    source_type: &'a str,
    source_id: &'a str,
    file_path: Option<&'a str>,
    title: &'a str,
    haystack: &'a str,
    sha256: Option<&'a str>,
    created_at: i64,
}

enum FileSearchContent {
    Text(String),
    Blocked(ManufacturingSearchBlocker),
    NotIndexed,
}

fn source_allowed(source_types: &[String], source_type: &str) -> bool {
    source_types.is_empty() || source_types.iter().any(|item| item == source_type || item == "all")
}

fn push_search_result(results: &mut Vec<ManufacturingSearchResult>, candidate: SearchCandidate<'_>, query_lower: &str) {
    let haystack_lower = candidate.haystack.to_lowercase();
    let title_lower = candidate.title.to_lowercase();
    if !haystack_lower.contains(query_lower) && !title_lower.contains(query_lower) {
        return;
    }

    let occurrence_count = haystack_lower.matches(query_lower).count().max(1);
    let title_bonus = if title_lower.contains(query_lower) { 5.0 } else { 0.0 };
    let snippet = search_snippet(candidate.haystack, query_lower);
    results.push(ManufacturingSearchResult {
        source_type: candidate.source_type.to_owned(),
        source_id: candidate.source_id.to_owned(),
        file_path: candidate.file_path.map(str::to_owned),
        title: candidate.title.to_owned(),
        snippet,
        score: occurrence_count as f64 + title_bonus,
        sha256: candidate.sha256.map(str::to_owned),
        created_at: candidate.created_at,
    });
}

fn search_snippet(haystack: &str, query_lower: &str) -> String {
    let matching_line = haystack
        .lines()
        .find(|line| line.to_lowercase().contains(query_lower))
        .unwrap_or(haystack);
    truncate_chars(matching_line.trim(), 240)
}

fn truncate_chars(value: &str, max_chars: usize) -> String {
    let mut chars = value.chars();
    let truncated: String = chars.by_ref().take(max_chars).collect();
    if chars.next().is_some() {
        format!("{truncated}...")
    } else {
        truncated
    }
}

fn searchable_file_text(
    file: &ManufacturingProjectFileResponse,
    report_unsupported_extraction: bool,
) -> FileSearchContent {
    if searchable_text_extension(&file.file_ext) {
        return read_search_file_text(file);
    }
    if report_unsupported_extraction && external_text_extraction_required(&file.file_ext) {
        return FileSearchContent::Blocked(ManufacturingSearchBlocker {
            code: "FILE_TEXT_EXTRACTION_UNSUPPORTED".to_owned(),
            message: "This file type requires an explicit text extractor before project knowledge search can read its contents.".to_owned(),
            source_type: Some("file".to_owned()),
            source_id: Some(file.id.clone()),
            file_path: Some(file.file_path.clone()),
        });
    }
    FileSearchContent::NotIndexed
}

fn searchable_text_extension(file_ext: &str) -> bool {
    matches!(
        file_ext,
        ".md" | ".json" | ".csv" | ".tsv" | ".step" | ".stp" | ".iges" | ".igs" | ".dxf"
    )
}

fn external_text_extraction_required(file_ext: &str) -> bool {
    matches!(file_ext, ".pdf" | ".xlsx" | ".xls")
}

fn read_search_file_text(file: &ManufacturingProjectFileResponse) -> FileSearchContent {
    let path = PathBuf::from(&file.file_path);
    let metadata = match std::fs::metadata(&path) {
        Ok(metadata) => metadata,
        Err(_) => {
            return FileSearchContent::Blocked(ManufacturingSearchBlocker {
                code: "FILE_CONTENT_UNREADABLE".to_owned(),
                message: "The registered project file is no longer readable, so retrieval cannot index its contents."
                    .to_owned(),
                source_type: Some("file".to_owned()),
                source_id: Some(file.id.clone()),
                file_path: Some(file.file_path.clone()),
            });
        }
    };
    if metadata.len() > MAX_INDEXED_TEXT_BYTES {
        return FileSearchContent::Blocked(ManufacturingSearchBlocker {
            code: "FILE_CONTENT_TOO_LARGE".to_owned(),
            message: "The registered project file exceeds the current safe text indexing limit.".to_owned(),
            source_type: Some("file".to_owned()),
            source_id: Some(file.id.clone()),
            file_path: Some(file.file_path.clone()),
        });
    }
    match std::fs::read_to_string(&path) {
        Ok(text) => FileSearchContent::Text(text),
        Err(_) => FileSearchContent::Blocked(ManufacturingSearchBlocker {
            code: "FILE_CONTENT_UNREADABLE".to_owned(),
            message: "The registered project file content is not valid readable text for the current retrieval path."
                .to_owned(),
            source_type: Some("file".to_owned()),
            source_id: Some(file.id.clone()),
            file_path: Some(file.file_path.clone()),
        }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use aionui_api_types::{ManufacturingTaskStatus, ManufacturingValidationStatus, ManufacturingWorkflowType};
    use aionui_db::{SqliteManufacturingRepository, init_database_memory};
    use serde_json::json;

    const EMPTY_OBJECT_JSON: &str = "{}";

    #[test]
    fn diagnostics_status_blocks_when_any_dependency_blocks() {
        let checks = vec![
            dependency_check("python", "Python", DIAGNOSTIC_PASSED, &["CAD"], "ok", None),
            dependency_check(
                "solidworks_running",
                "SolidWorks",
                DIAGNOSTIC_BLOCKED,
                &["SOLIDWORKS_AUTOMATION"],
                "No running SolidWorks COM session",
                None,
            ),
        ];

        assert_eq!(diagnostics_status(&checks), DIAGNOSTIC_BLOCKED);
    }

    #[test]
    fn diagnostics_status_passes_only_when_all_dependencies_pass() {
        let checks = vec![
            dependency_check("python", "Python", DIAGNOSTIC_PASSED, &["CAD"], "ok", None),
            dependency_check("build123d", "build123d", DIAGNOSTIC_PASSED, &["CAD"], "ok", None),
        ];

        assert_eq!(diagnostics_status(&checks), DIAGNOSTIC_PASSED);
    }

    async fn service() -> (ManufacturingService, aionui_db::Database) {
        let db = init_database_memory().await.unwrap();
        let repo = Arc::new(SqliteManufacturingRepository::new(db.pool().clone()));
        (ManufacturingService::new(repo), db)
    }

    async fn create_project(service: &ManufacturingService) -> ManufacturingProjectResponse {
        service
            .create_project(CreateManufacturingProjectRequest {
                project_name: "Demo Fixture".to_owned(),
                customer: Some("Acme".to_owned()),
                part_number: Some("PN-1".to_owned()),
                drawing_number: None,
                revision: None,
                material: None,
                process_type: Some("CNC".to_owned()),
                active_agent_group: Some("manufacturing-cad-router".to_owned()),
            })
            .await
            .unwrap()
    }

    #[tokio::test]
    async fn registers_existing_sldasm_as_blocked_until_references_are_verified() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let asm = dir.path().join("assy.SLDASM");
        std::fs::write(&asm, b"real assembly bytes").unwrap();

        let file = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: asm.to_string_lossy().into_owned(),
                    source: None,
                    origin_task_id: None,
                    sldasm_references_verified: Some(true),
                },
            )
            .await
            .unwrap();

        assert_eq!(file.file_ext, ".sldasm");
        assert_eq!(file.validation_status, "blocked");
        assert_eq!(file.cad_reference_status, "missing_verification");
        assert_eq!(file.validation_errors[0]["code"], SLDASM_REFERENCES_UNVERIFIED);
        assert_eq!(file.size_bytes, 19);
        assert_eq!(file.sha256.len(), 64);

        db.close().await;
    }

    #[tokio::test]
    async fn rejects_missing_files_without_registering_fake_artifacts() {
        let (service, db) = service().await;
        let project = create_project(&service).await;

        let result = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: "C:/definitely/missing/model.step".to_owned(),
                    source: None,
                    origin_task_id: None,
                    sldasm_references_verified: None,
                },
            )
            .await;

        assert!(matches!(result, Err(ManufacturingError::FileNotFound(_))));

        db.close().await;
    }

    #[tokio::test]
    async fn task_creation_uses_manufacturing_defaults_but_does_not_mark_success() {
        let (service, db) = service().await;
        let project = create_project(&service).await;

        let task = service
            .create_task(
                &project.id,
                CreateManufacturingTaskRequest {
                    task_type: ManufacturingTaskType::Cad3dTo2d,
                    input: json!({ "file_id": "mfgfile_1" }),
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await
            .unwrap();

        assert_eq!(task.status, "created");
        assert_eq!(task.assistant_id.as_deref(), Some("manufacturing-cad-router"));
        assert!(task.skill_ids.contains(&"solidworks-drawing-3d-to-2d".to_owned()));
        assert_eq!(task.mcp_ids, vec![BUILTIN_SOLIDWORKS_MCP.to_owned()]);
        assert!(task.gate_result.is_none());

        db.close().await;
    }

    #[tokio::test]
    async fn task_defaults_reference_imported_manufacturing_skill_ids() {
        let (service, db) = service().await;
        let project = create_project(&service).await;

        let parametric = service
            .create_task(
                &project.id,
                CreateManufacturingTaskRequest {
                    task_type: ManufacturingTaskType::ParametricCadGeneration,
                    input: json!({}),
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await
            .unwrap();
        assert!(parametric.skill_ids.contains(&"cadquery".to_owned()));
        assert!(!parametric.skill_ids.contains(&"cad-generator".to_owned()));

        let quality = service
            .create_task(
                &project.id,
                CreateManufacturingTaskRequest {
                    task_type: ManufacturingTaskType::QualityPlan,
                    input: json!({}),
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await
            .unwrap();
        assert!(quality.skill_ids.contains(&"pfmea".to_owned()));
        assert!(quality.skill_ids.contains(&"controlplan".to_owned()));
        assert!(!quality.skill_ids.contains(&"quality-apqp".to_owned()));

        db.close().await;
    }

    #[tokio::test]
    async fn workflow_blocks_unverified_sldasm_without_generating_outputs() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let asm = dir.path().join("fixture.SLDASM");
        std::fs::write(&asm, b"real assembly bytes").unwrap();
        let file = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: asm.to_string_lossy().into_owned(),
                    source: None,
                    origin_task_id: None,
                    sldasm_references_verified: Some(true),
                },
            )
            .await
            .unwrap();

        let result = service
            .run_workflow(
                &project.id,
                RunManufacturingWorkflowRequest {
                    workflow_type: ManufacturingWorkflowType::Cad3dTo2d,
                    input_file_ids: vec![file.id],
                    requirement_text: None,
                    parameters: json!({}),
                },
            )
            .await
            .unwrap();

        assert_eq!(result.status, "blocked");
        assert!(
            result
                .blockers
                .iter()
                .any(|item| item.code == "SLDASM_REFERENCES_UNVERIFIED")
        );
        assert!(result.task.output_file_ids.is_empty());
        assert_eq!(result.task.gate_result.unwrap()["status"], "blocked");

        db.close().await;
    }

    #[tokio::test]
    async fn workflow_ready_state_is_not_a_fake_success() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let step = dir.path().join("fixture.step");
        std::fs::write(&step, b"ISO-10303-21; real smoke bytes").unwrap();
        let file = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: step.to_string_lossy().into_owned(),
                    source: None,
                    origin_task_id: None,
                    sldasm_references_verified: None,
                },
            )
            .await
            .unwrap();

        let result = service
            .run_workflow(
                &project.id,
                RunManufacturingWorkflowRequest {
                    workflow_type: ManufacturingWorkflowType::CadReview,
                    input_file_ids: vec![file.id],
                    requirement_text: None,
                    parameters: json!({}),
                },
            )
            .await
            .unwrap();

        assert_eq!(result.status, "ready");
        assert!(result.blockers.is_empty());
        assert!(result.task.output_file_ids.is_empty());
        assert_eq!(result.task.gate_result.unwrap()["status"], "ready");

        db.close().await;
    }

    #[tokio::test]
    async fn parametric_workflow_requires_generator_parameters() {
        let (service, db) = service().await;
        let project = create_project(&service).await;

        let result = service
            .run_workflow(
                &project.id,
                RunManufacturingWorkflowRequest {
                    workflow_type: ManufacturingWorkflowType::ParametricCadGeneration,
                    input_file_ids: Vec::new(),
                    requirement_text: None,
                    parameters: json!({
                        "length_mm": 100,
                        "width_mm": 50
                    }),
                },
            )
            .await
            .unwrap();

        assert_eq!(result.status, "blocked");
        assert!(
            result
                .blockers
                .iter()
                .any(|item| item.field.as_deref() == Some("workspace_dir"))
        );
        assert!(result.task.output_file_ids.is_empty());

        db.close().await;
    }

    #[tokio::test]
    async fn quotation_business_object_requires_real_costs_for_formal_status() {
        let (service, db) = service().await;
        let project = create_project(&service).await;

        let formal = service
            .create_business_object(
                &project.id,
                CreateManufacturingBusinessObjectRequest {
                    object_type: ManufacturingBusinessObjectType::Quotation,
                    status: Some("formal".to_owned()),
                    payload: json!({
                        "quote_number": "Q-1001",
                        "currency": "CNY"
                    }),
                    assistant_id: Some("quotation-agent".to_owned()),
                    source_task_id: None,
                    evidence_ids: Vec::new(),
                    blockers: Vec::new(),
                    missing_data: Vec::new(),
                },
            )
            .await;

        assert!(matches!(formal, Err(ManufacturingError::BadRequest(_))));

        let estimate = service
            .create_business_object(
                &project.id,
                CreateManufacturingBusinessObjectRequest {
                    object_type: ManufacturingBusinessObjectType::Quotation,
                    status: None,
                    payload: json!({
                        "quote_number": "Q-1001",
                        "currency": "CNY"
                    }),
                    assistant_id: Some("quotation-agent".to_owned()),
                    source_task_id: None,
                    evidence_ids: Vec::new(),
                    blockers: Vec::new(),
                    missing_data: Vec::new(),
                },
            )
            .await
            .unwrap();

        assert_eq!(estimate.status, "estimate_only");
        assert!(
            estimate
                .missing_data
                .iter()
                .any(|item| item["field"] == "material_cost")
        );

        db.close().await;
    }

    #[tokio::test]
    async fn solution_to_quote_workflow_creates_estimate_only_object_when_costs_are_missing() {
        let (service, db) = service().await;
        let project = create_project(&service).await;

        let result = service
            .run_workflow(
                &project.id,
                RunManufacturingWorkflowRequest {
                    workflow_type: ManufacturingWorkflowType::SolutionToQuote,
                    input_file_ids: Vec::new(),
                    requirement_text: Some("Quote an aluminum fixture from existing solution.".to_owned()),
                    parameters: json!({ "quantity": 20 }),
                },
            )
            .await
            .unwrap();

        assert_eq!(result.status, "blocked");
        assert!(
            result
                .blockers
                .iter()
                .all(|item| item.code == "QUOTE_COST_PARAMETER_REQUIRED")
        );

        let objects = service
            .list_business_objects(&project.id, Some(ManufacturingBusinessObjectType::Quotation))
            .await
            .unwrap();
        assert_eq!(objects.len(), 1);
        assert_eq!(objects[0].status, "estimate_only");
        assert_eq!(objects[0].source_task_id.as_deref(), Some(result.task.id.as_str()));
        assert_eq!(objects[0].blockers.len(), 3);
        assert_eq!(objects[0].payload["no_fake_outputs"], true);

        db.close().await;
    }

    #[tokio::test]
    async fn search_project_returns_business_object_matches() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let object = service
            .create_business_object(
                &project.id,
                CreateManufacturingBusinessObjectRequest {
                    object_type: ManufacturingBusinessObjectType::Inquiry,
                    status: Some("received".to_owned()),
                    payload: json!({
                        "customer_name": "Acme",
                        "part_name": "PFMEA datum bracket",
                        "quantity": 40
                    }),
                    assistant_id: Some("inquiry-rfq-agent".to_owned()),
                    source_task_id: None,
                    evidence_ids: Vec::new(),
                    blockers: Vec::new(),
                    missing_data: Vec::new(),
                },
            )
            .await
            .unwrap();

        let result = service
            .search_project(
                &project.id,
                ManufacturingSearchRequest {
                    query: "PFMEA datum".to_owned(),
                    source_types: vec!["business_object".to_owned()],
                    limit: Some(10),
                },
            )
            .await
            .unwrap();

        assert!(
            result
                .results
                .iter()
                .any(|item| item.source_type == "business_object" && item.source_id == object.id)
        );

        db.close().await;
    }

    #[tokio::test]
    async fn evidence_requires_real_file_when_file_path_is_present() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let report = dir.path().join("gate.json");
        std::fs::write(&report, br#"{"status":"blocked"}"#).unwrap();

        let evidence = service
            .create_evidence(
                &project.id,
                CreateManufacturingEvidenceRequest {
                    r#type: "gate_report".to_owned(),
                    task_id: None,
                    source_tool: Some("solidworks_matrix_gate".to_owned()),
                    source_skill: Some("solidworks-skill-matrix".to_owned()),
                    file_path: Some(report.to_string_lossy().into_owned()),
                    validation_status: Some(ManufacturingValidationStatus::Blocked),
                    validation_errors: vec![json!({ "code": "REAL_GATE_BLOCKED" })],
                },
            )
            .await
            .unwrap();

        assert_eq!(evidence.validation_status, "blocked");
        assert_eq!(evidence.validation_errors[0]["code"], "REAL_GATE_BLOCKED");
        assert_eq!(evidence.sha256.as_ref().unwrap().len(), 64);
        assert_eq!(evidence.size_bytes, Some(20));

        let missing = service
            .create_evidence(
                &project.id,
                CreateManufacturingEvidenceRequest {
                    r#type: "gate_report".to_owned(),
                    task_id: None,
                    source_tool: None,
                    source_skill: None,
                    file_path: Some(dir.path().join("missing.json").to_string_lossy().into_owned()),
                    validation_status: None,
                    validation_errors: Vec::new(),
                },
            )
            .await;
        assert!(matches!(missing, Err(ManufacturingError::FileNotFound(_))));

        db.close().await;
    }

    #[tokio::test]
    async fn search_project_returns_real_project_file_task_and_evidence_matches() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let facts = dir.path().join("cad-review-facts.json");
        std::fs::write(
            &facts,
            br#"{"bbox_mm":[100,50,25],"volume_mm3":125000,"finding":"PFMEA datum risk"}"#,
        )
        .unwrap();
        let file = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: facts.to_string_lossy().into_owned(),
                    source: Some("cad-generator".to_owned()),
                    origin_task_id: None,
                    sldasm_references_verified: None,
                },
            )
            .await
            .unwrap();
        let task = service
            .create_task(
                &project.id,
                CreateManufacturingTaskRequest {
                    task_type: ManufacturingTaskType::QualityPlan,
                    input: json!({ "focus": "PFMEA datum risk from CAD facts" }),
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await
            .unwrap();
        let evidence = service
            .create_evidence(
                &project.id,
                CreateManufacturingEvidenceRequest {
                    r#type: "PFMEA datum quality-evidence".to_owned(),
                    task_id: Some(task.id.clone()),
                    source_tool: Some("manufacturing-retrieval-gate".to_owned()),
                    source_skill: Some("pfmea".to_owned()),
                    file_path: Some(facts.to_string_lossy().into_owned()),
                    validation_status: Some(ManufacturingValidationStatus::Passed),
                    validation_errors: Vec::new(),
                },
            )
            .await
            .unwrap();

        let result = service
            .search_project(
                &project.id,
                ManufacturingSearchRequest {
                    query: "PFMEA datum".to_owned(),
                    source_types: Vec::new(),
                    limit: Some(20),
                },
            )
            .await
            .unwrap();

        assert!(result.blockers.is_empty());
        assert!(
            result
                .results
                .iter()
                .any(|item| item.source_type == "file" && item.source_id == file.id)
        );
        assert!(
            result
                .results
                .iter()
                .any(|item| item.source_type == "task" && item.source_id == task.id)
        );
        assert!(
            result
                .results
                .iter()
                .any(|item| item.source_type == "evidence" && item.source_id == evidence.id)
        );
        assert!(
            result
                .results
                .iter()
                .any(|item| item.sha256.as_deref() == Some(file.sha256.as_str()))
        );

        db.close().await;
    }

    #[tokio::test]
    async fn search_project_marks_pdf_text_extraction_as_blocked() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let pdf = dir.path().join("drawing-review.pdf");
        std::fs::write(&pdf, b"%PDF-1.4\nreal but not parsed by current retrieval path\n%%EOF").unwrap();
        let file = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: pdf.to_string_lossy().into_owned(),
                    source: Some("drawing-export".to_owned()),
                    origin_task_id: None,
                    sldasm_references_verified: None,
                },
            )
            .await
            .unwrap();

        let result = service
            .search_project(
                &project.id,
                ManufacturingSearchRequest {
                    query: "drawing-review".to_owned(),
                    source_types: vec!["file".to_owned()],
                    limit: Some(10),
                },
            )
            .await
            .unwrap();

        assert!(result.results.iter().any(|item| item.source_id == file.id));
        assert!(
            result
                .blockers
                .iter()
                .any(|item| item.code == "FILE_TEXT_EXTRACTION_UNSUPPORTED"
                    && item.source_id.as_deref() == Some(&file.id))
        );

        db.close().await;
    }

    #[tokio::test]
    async fn delivery_package_copies_real_files_and_links_reports() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let output_dir = dir.path().join("delivery");
        let facts = dir.path().join("cad-review-facts.json");
        let evidence_file = dir.path().join("quality-evidence.json");
        std::fs::write(&facts, br#"{"volume_mm3":1200,"status":"ready"}"#).unwrap();
        std::fs::write(&evidence_file, br#"{"status":"passed","source_skill":"pfmea"}"#).unwrap();
        let registered_file = service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: facts.to_string_lossy().into_owned(),
                    source: Some("cad-review".to_owned()),
                    origin_task_id: None,
                    sldasm_references_verified: None,
                },
            )
            .await
            .unwrap();
        let task = service
            .create_task(
                &project.id,
                CreateManufacturingTaskRequest {
                    task_type: ManufacturingTaskType::QualityPlan,
                    input: json!({ "source_file_id": registered_file.id }),
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await
            .unwrap();
        service
            .create_evidence(
                &project.id,
                CreateManufacturingEvidenceRequest {
                    r#type: "quality-evidence".to_owned(),
                    task_id: Some(task.id),
                    source_tool: Some("manufacturing-delivery-test".to_owned()),
                    source_skill: Some("pfmea".to_owned()),
                    file_path: Some(evidence_file.to_string_lossy().into_owned()),
                    validation_status: Some(ManufacturingValidationStatus::Passed),
                    validation_errors: Vec::new(),
                },
            )
            .await
            .unwrap();

        let delivery = service
            .create_delivery_package(
                &project.id,
                CreateManufacturingDeliveryPackageRequest {
                    output_dir: output_dir.to_string_lossy().into_owned(),
                    include_project_files: Some(true),
                    include_evidence_files: Some(true),
                },
            )
            .await
            .unwrap();

        assert!(Path::new(&delivery.manifest_path).is_file());
        assert!(Path::new(&delivery.report_path).is_file());
        assert_eq!(delivery.copied_files.len(), 2);
        assert!(
            delivery
                .copied_files
                .iter()
                .all(|item| Path::new(&item.packaged_path).is_file() && item.sha256.len() == 64)
        );
        let manifest = std::fs::read_to_string(&delivery.manifest_path).unwrap();
        assert!(manifest.contains("no_fake_outputs"));
        let updated_project = service.get_project(&project.id).await.unwrap();
        assert!(updated_project.linked_reports.contains(&delivery.report_path));
        assert!(updated_project.linked_reports.contains(&delivery.manifest_path));

        db.close().await;
    }

    #[tokio::test]
    async fn delivery_package_fails_when_registered_source_file_is_missing() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let dir = tempfile::tempdir().unwrap();
        let output_dir = dir.path().join("delivery");
        let facts = dir.path().join("cad-review-facts.json");
        std::fs::write(&facts, br#"{"volume_mm3":1200}"#).unwrap();
        service
            .register_file(
                &project.id,
                RegisterManufacturingFileRequest {
                    file_path: facts.to_string_lossy().into_owned(),
                    source: Some("cad-review".to_owned()),
                    origin_task_id: None,
                    sldasm_references_verified: None,
                },
            )
            .await
            .unwrap();
        std::fs::remove_file(&facts).unwrap();

        let result = service
            .create_delivery_package(
                &project.id,
                CreateManufacturingDeliveryPackageRequest {
                    output_dir: output_dir.to_string_lossy().into_owned(),
                    include_project_files: Some(true),
                    include_evidence_files: Some(true),
                },
            )
            .await;

        assert!(matches!(result, Err(ManufacturingError::FileNotFound(_))));

        db.close().await;
    }

    #[tokio::test]
    async fn task_update_keeps_real_gate_result_separate_from_status() {
        let (service, db) = service().await;
        let project = create_project(&service).await;
        let task = service
            .create_task(
                &project.id,
                CreateManufacturingTaskRequest {
                    task_type: ManufacturingTaskType::ParametricCadGeneration,
                    input: EMPTY_OBJECT_JSON.parse().unwrap(),
                    assistant_id: None,
                    skill_ids: Vec::new(),
                    mcp_ids: Vec::new(),
                },
            )
            .await
            .unwrap();

        let updated = service
            .update_task(
                &project.id,
                &task.id,
                UpdateManufacturingTaskRequest {
                    status: Some(ManufacturingTaskStatus::Blocked),
                    output_file_ids: Some(Vec::new()),
                    logs: Some(vec![json!({ "phase": "cad_generator", "status": "blocked" })]),
                    error: Some(Some(json!({ "code": "BUILD123D_MISSING" }))),
                    evidence_ids: Some(Vec::new()),
                    gate_result: Some(Some(json!({ "status": "blocked" }))),
                },
            )
            .await
            .unwrap();

        assert_eq!(updated.status, "blocked");
        assert_eq!(updated.error.unwrap()["code"], "BUILD123D_MISSING");
        assert_eq!(updated.gate_result.unwrap()["status"], "blocked");

        db.close().await;
    }
}
