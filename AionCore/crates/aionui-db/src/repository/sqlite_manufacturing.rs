use sqlx::SqlitePool;

use crate::error::DbError;
use crate::models::{
    ManufacturingBusinessObjectRow, ManufacturingProjectEvidenceRow, ManufacturingProjectFileRow,
    ManufacturingProjectRow, ManufacturingProjectTaskRow,
};
use crate::repository::manufacturing::{
    CreateManufacturingBusinessObjectParams, CreateManufacturingEvidenceParams, CreateManufacturingFileParams,
    CreateManufacturingProjectParams, CreateManufacturingTaskParams, IManufacturingRepository,
    UpdateManufacturingBusinessObjectParams, UpdateManufacturingProjectParams, UpdateManufacturingTaskParams,
};

#[derive(Clone, Debug)]
pub struct SqliteManufacturingRepository {
    pool: SqlitePool,
}

impl SqliteManufacturingRepository {
    pub fn new(pool: SqlitePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl IManufacturingRepository for SqliteManufacturingRepository {
    async fn list_projects(&self) -> Result<Vec<ManufacturingProjectRow>, DbError> {
        let rows = sqlx::query_as::<_, ManufacturingProjectRow>(
            "SELECT * FROM manufacturing_projects WHERE deleted_at IS NULL ORDER BY updated_at DESC, name ASC",
        )
        .fetch_all(&self.pool)
        .await?;
        Ok(rows)
    }

    async fn get_project(&self, id: &str) -> Result<Option<ManufacturingProjectRow>, DbError> {
        let row = sqlx::query_as::<_, ManufacturingProjectRow>(
            "SELECT * FROM manufacturing_projects WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row)
    }

    async fn create_project(
        &self,
        params: CreateManufacturingProjectParams<'_>,
    ) -> Result<ManufacturingProjectRow, DbError> {
        let id = aionui_common::generate_prefixed_id("mfg_proj");
        let now = aionui_common::now_ms();

        sqlx::query(
            "INSERT INTO manufacturing_projects \
                (id, name, customer, part_number, drawing_number, revision, material, process_type, status, \
                 linked_conversations, linked_files, linked_outputs, linked_reports, active_agent_group, \
                 created_at, updated_at, deleted_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
        )
        .bind(&id)
        .bind(params.name)
        .bind(params.customer)
        .bind(params.part_number)
        .bind(params.drawing_number)
        .bind(params.revision)
        .bind(params.material)
        .bind(params.process_type)
        .bind(params.status)
        .bind(params.linked_conversations)
        .bind(params.linked_files)
        .bind(params.linked_outputs)
        .bind(params.linked_reports)
        .bind(params.active_agent_group)
        .bind(now)
        .bind(now)
        .execute(&self.pool)
        .await?;

        self.get_project(&id)
            .await?
            .ok_or_else(|| DbError::NotFound(format!("manufacturing project '{id}'")))
    }

    async fn update_project(
        &self,
        id: &str,
        params: UpdateManufacturingProjectParams<'_>,
    ) -> Result<ManufacturingProjectRow, DbError> {
        let existing = self
            .get_project(id)
            .await?
            .ok_or_else(|| DbError::NotFound(format!("manufacturing project '{id}'")))?;
        let now = aionui_common::now_ms();

        sqlx::query(
            "UPDATE manufacturing_projects SET \
                name = ?, customer = ?, part_number = ?, drawing_number = ?, revision = ?, material = ?, \
                process_type = ?, status = ?, linked_conversations = ?, linked_files = ?, linked_outputs = ?, \
                linked_reports = ?, active_agent_group = ?, updated_at = ? \
             WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(params.name.unwrap_or(&existing.name))
        .bind(params.customer.unwrap_or(existing.customer.as_deref()))
        .bind(params.part_number.unwrap_or(existing.part_number.as_deref()))
        .bind(params.drawing_number.unwrap_or(existing.drawing_number.as_deref()))
        .bind(params.revision.unwrap_or(existing.revision.as_deref()))
        .bind(params.material.unwrap_or(existing.material.as_deref()))
        .bind(params.process_type.unwrap_or(existing.process_type.as_deref()))
        .bind(params.status.unwrap_or(&existing.status))
        .bind(params.linked_conversations.unwrap_or(&existing.linked_conversations))
        .bind(params.linked_files.unwrap_or(&existing.linked_files))
        .bind(params.linked_outputs.unwrap_or(&existing.linked_outputs))
        .bind(params.linked_reports.unwrap_or(&existing.linked_reports))
        .bind(
            params
                .active_agent_group
                .unwrap_or(existing.active_agent_group.as_deref()),
        )
        .bind(now)
        .bind(id)
        .execute(&self.pool)
        .await?;

        self.get_project(id)
            .await?
            .ok_or_else(|| DbError::NotFound(format!("manufacturing project '{id}'")))
    }

    async fn delete_project(&self, id: &str) -> Result<(), DbError> {
        let now = aionui_common::now_ms();
        let result = sqlx::query(
            "UPDATE manufacturing_projects SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(now)
        .bind(now)
        .bind(id)
        .execute(&self.pool)
        .await?;
        if result.rows_affected() == 0 {
            return Err(DbError::NotFound(format!("manufacturing project '{id}'")));
        }
        Ok(())
    }

    async fn create_file(
        &self,
        params: CreateManufacturingFileParams<'_>,
    ) -> Result<ManufacturingProjectFileRow, DbError> {
        if self.get_project(params.project_id).await?.is_none() {
            return Err(DbError::NotFound(format!(
                "manufacturing project '{}'",
                params.project_id
            )));
        }

        let id = aionui_common::generate_prefixed_id("mfg_file");
        let now = aionui_common::now_ms();
        sqlx::query(
            "INSERT INTO manufacturing_project_files \
                (id, project_id, file_path, file_name, file_ext, sha256, size_bytes, source, origin_task_id, \
                 cad_reference_status, validation_status, validation_errors, created_at, updated_at, deleted_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
        )
        .bind(&id)
        .bind(params.project_id)
        .bind(params.file_path)
        .bind(params.file_name)
        .bind(params.file_ext)
        .bind(params.sha256)
        .bind(params.size_bytes)
        .bind(params.source)
        .bind(params.origin_task_id)
        .bind(params.cad_reference_status)
        .bind(params.validation_status)
        .bind(params.validation_errors)
        .bind(now)
        .bind(now)
        .execute(&self.pool)
        .await?;

        let row = sqlx::query_as::<_, ManufacturingProjectFileRow>(
            "SELECT * FROM manufacturing_project_files WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(&id)
        .fetch_one(&self.pool)
        .await?;
        Ok(row)
    }

    async fn list_files(&self, project_id: &str) -> Result<Vec<ManufacturingProjectFileRow>, DbError> {
        let rows = sqlx::query_as::<_, ManufacturingProjectFileRow>(
            "SELECT * FROM manufacturing_project_files WHERE project_id = ? AND deleted_at IS NULL ORDER BY created_at DESC, id DESC",
        )
        .bind(project_id)
        .fetch_all(&self.pool)
        .await?;
        Ok(rows)
    }

    async fn create_task(
        &self,
        params: CreateManufacturingTaskParams<'_>,
    ) -> Result<ManufacturingProjectTaskRow, DbError> {
        if self.get_project(params.project_id).await?.is_none() {
            return Err(DbError::NotFound(format!(
                "manufacturing project '{}'",
                params.project_id
            )));
        }

        let id = aionui_common::generate_prefixed_id("mfg_task");
        let now = aionui_common::now_ms();
        sqlx::query(
            "INSERT INTO manufacturing_project_tasks \
                (id, project_id, task_type, status, input_json, assistant_id, skill_ids, mcp_ids, output_file_ids, \
                 log_json, error_json, evidence_ids, gate_result_json, created_at, updated_at, deleted_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
        )
        .bind(&id)
        .bind(params.project_id)
        .bind(params.task_type)
        .bind(params.status)
        .bind(params.input_json)
        .bind(params.assistant_id)
        .bind(params.skill_ids)
        .bind(params.mcp_ids)
        .bind(params.output_file_ids)
        .bind(params.log_json)
        .bind(params.error_json)
        .bind(params.evidence_ids)
        .bind(params.gate_result_json)
        .bind(now)
        .bind(now)
        .execute(&self.pool)
        .await?;

        let row = sqlx::query_as::<_, ManufacturingProjectTaskRow>(
            "SELECT * FROM manufacturing_project_tasks WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(&id)
        .fetch_one(&self.pool)
        .await?;
        Ok(row)
    }

    async fn list_tasks(&self, project_id: &str) -> Result<Vec<ManufacturingProjectTaskRow>, DbError> {
        let rows = sqlx::query_as::<_, ManufacturingProjectTaskRow>(
            "SELECT * FROM manufacturing_project_tasks WHERE project_id = ? AND deleted_at IS NULL ORDER BY created_at DESC, id DESC",
        )
        .bind(project_id)
        .fetch_all(&self.pool)
        .await?;
        Ok(rows)
    }

    async fn update_task(
        &self,
        project_id: &str,
        task_id: &str,
        params: UpdateManufacturingTaskParams<'_>,
    ) -> Result<ManufacturingProjectTaskRow, DbError> {
        let existing = sqlx::query_as::<_, ManufacturingProjectTaskRow>(
            "SELECT * FROM manufacturing_project_tasks WHERE project_id = ? AND id = ? AND deleted_at IS NULL",
        )
        .bind(project_id)
        .bind(task_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| DbError::NotFound(format!("manufacturing task '{task_id}'")))?;
        let now = aionui_common::now_ms();

        sqlx::query(
            "UPDATE manufacturing_project_tasks SET \
                status = ?, output_file_ids = ?, log_json = ?, error_json = ?, evidence_ids = ?, gate_result_json = ?, \
                updated_at = ? \
             WHERE project_id = ? AND id = ? AND deleted_at IS NULL",
        )
        .bind(params.status.unwrap_or(&existing.status))
        .bind(params.output_file_ids.unwrap_or(&existing.output_file_ids))
        .bind(params.log_json.unwrap_or(&existing.log_json))
        .bind(params.error_json.unwrap_or(existing.error_json.as_deref()))
        .bind(params.evidence_ids.unwrap_or(&existing.evidence_ids))
        .bind(params.gate_result_json.unwrap_or(existing.gate_result_json.as_deref()))
        .bind(now)
        .bind(project_id)
        .bind(task_id)
        .execute(&self.pool)
        .await?;

        let row = sqlx::query_as::<_, ManufacturingProjectTaskRow>(
            "SELECT * FROM manufacturing_project_tasks WHERE project_id = ? AND id = ? AND deleted_at IS NULL",
        )
        .bind(project_id)
        .bind(task_id)
        .fetch_one(&self.pool)
        .await?;
        Ok(row)
    }

    async fn create_evidence(
        &self,
        params: CreateManufacturingEvidenceParams<'_>,
    ) -> Result<ManufacturingProjectEvidenceRow, DbError> {
        if self.get_project(params.project_id).await?.is_none() {
            return Err(DbError::NotFound(format!(
                "manufacturing project '{}'",
                params.project_id
            )));
        }

        let id = aionui_common::generate_prefixed_id("mfg_ev");
        let now = aionui_common::now_ms();
        sqlx::query(
            "INSERT INTO manufacturing_project_evidence \
                (id, project_id, task_id, type, source_tool, source_skill, file_path, sha256, size_bytes, \
                 validation_status, validation_errors, created_at, updated_at, deleted_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
        )
        .bind(&id)
        .bind(params.project_id)
        .bind(params.task_id)
        .bind(params.r#type)
        .bind(params.source_tool)
        .bind(params.source_skill)
        .bind(params.file_path)
        .bind(params.sha256)
        .bind(params.size_bytes)
        .bind(params.validation_status)
        .bind(params.validation_errors)
        .bind(now)
        .bind(now)
        .execute(&self.pool)
        .await?;

        let row = sqlx::query_as::<_, ManufacturingProjectEvidenceRow>(
            "SELECT * FROM manufacturing_project_evidence WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(&id)
        .fetch_one(&self.pool)
        .await?;
        Ok(row)
    }

    async fn list_evidence(&self, project_id: &str) -> Result<Vec<ManufacturingProjectEvidenceRow>, DbError> {
        let rows = sqlx::query_as::<_, ManufacturingProjectEvidenceRow>(
            "SELECT * FROM manufacturing_project_evidence WHERE project_id = ? AND deleted_at IS NULL ORDER BY created_at DESC, id DESC",
        )
        .bind(project_id)
        .fetch_all(&self.pool)
        .await?;
        Ok(rows)
    }

    async fn create_business_object(
        &self,
        params: CreateManufacturingBusinessObjectParams<'_>,
    ) -> Result<ManufacturingBusinessObjectRow, DbError> {
        if self.get_project(params.project_id).await?.is_none() {
            return Err(DbError::NotFound(format!(
                "manufacturing project '{}'",
                params.project_id
            )));
        }

        let id = aionui_common::generate_prefixed_id("mfg_obj");
        let now = aionui_common::now_ms();
        sqlx::query(
            "INSERT INTO manufacturing_business_objects \
                (id, project_id, object_type, status, payload_json, assistant_id, source_task_id, evidence_ids, \
                 blockers_json, missing_data_json, created_at, updated_at, deleted_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
        )
        .bind(&id)
        .bind(params.project_id)
        .bind(params.object_type)
        .bind(params.status)
        .bind(params.payload_json)
        .bind(params.assistant_id)
        .bind(params.source_task_id)
        .bind(params.evidence_ids)
        .bind(params.blockers_json)
        .bind(params.missing_data_json)
        .bind(now)
        .bind(now)
        .execute(&self.pool)
        .await?;

        let row = sqlx::query_as::<_, ManufacturingBusinessObjectRow>(
            "SELECT * FROM manufacturing_business_objects WHERE id = ? AND deleted_at IS NULL",
        )
        .bind(&id)
        .fetch_one(&self.pool)
        .await?;
        Ok(row)
    }

    async fn list_business_objects(
        &self,
        project_id: &str,
        object_type: Option<&str>,
    ) -> Result<Vec<ManufacturingBusinessObjectRow>, DbError> {
        let rows = if let Some(object_type) = object_type {
            sqlx::query_as::<_, ManufacturingBusinessObjectRow>(
                "SELECT * FROM manufacturing_business_objects \
                 WHERE project_id = ? AND object_type = ? AND deleted_at IS NULL \
                 ORDER BY updated_at DESC, created_at DESC, id DESC",
            )
            .bind(project_id)
            .bind(object_type)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query_as::<_, ManufacturingBusinessObjectRow>(
                "SELECT * FROM manufacturing_business_objects \
                 WHERE project_id = ? AND deleted_at IS NULL \
                 ORDER BY updated_at DESC, created_at DESC, id DESC",
            )
            .bind(project_id)
            .fetch_all(&self.pool)
            .await?
        };
        Ok(rows)
    }

    async fn get_business_object(
        &self,
        project_id: &str,
        object_id: &str,
    ) -> Result<Option<ManufacturingBusinessObjectRow>, DbError> {
        let row = sqlx::query_as::<_, ManufacturingBusinessObjectRow>(
            "SELECT * FROM manufacturing_business_objects \
             WHERE project_id = ? AND id = ? AND deleted_at IS NULL",
        )
        .bind(project_id)
        .bind(object_id)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row)
    }

    async fn update_business_object(
        &self,
        project_id: &str,
        object_id: &str,
        params: UpdateManufacturingBusinessObjectParams<'_>,
    ) -> Result<ManufacturingBusinessObjectRow, DbError> {
        let existing = self
            .get_business_object(project_id, object_id)
            .await?
            .ok_or_else(|| DbError::NotFound(format!("manufacturing business object '{object_id}'")))?;
        let now = aionui_common::now_ms();

        sqlx::query(
            "UPDATE manufacturing_business_objects SET \
                status = ?, payload_json = ?, assistant_id = ?, source_task_id = ?, evidence_ids = ?, \
                blockers_json = ?, missing_data_json = ?, updated_at = ? \
             WHERE project_id = ? AND id = ? AND deleted_at IS NULL",
        )
        .bind(params.status.unwrap_or(&existing.status))
        .bind(params.payload_json.unwrap_or(&existing.payload_json))
        .bind(params.assistant_id.unwrap_or(existing.assistant_id.as_deref()))
        .bind(params.source_task_id.unwrap_or(existing.source_task_id.as_deref()))
        .bind(params.evidence_ids.unwrap_or(&existing.evidence_ids))
        .bind(params.blockers_json.unwrap_or(&existing.blockers_json))
        .bind(params.missing_data_json.unwrap_or(&existing.missing_data_json))
        .bind(now)
        .bind(project_id)
        .bind(object_id)
        .execute(&self.pool)
        .await?;

        self.get_business_object(project_id, object_id)
            .await?
            .ok_or_else(|| DbError::NotFound(format!("manufacturing business object '{object_id}'")))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::init_database_memory;

    async fn setup() -> (SqliteManufacturingRepository, crate::Database) {
        let db = init_database_memory().await.unwrap();
        let repo = SqliteManufacturingRepository::new(db.pool().clone());
        (repo, db)
    }

    async fn create_project(repo: &SqliteManufacturingRepository) -> ManufacturingProjectRow {
        repo.create_project(CreateManufacturingProjectParams {
            name: "Gearbox housing",
            customer: Some("ACME"),
            part_number: Some("GB-001"),
            drawing_number: None,
            revision: Some("A"),
            material: Some("6061-T6"),
            process_type: Some("cnc_machining"),
            status: "active",
            linked_conversations: "[]",
            linked_files: "[]",
            linked_outputs: "[]",
            linked_reports: "[]",
            active_agent_group: Some("manufacturing-cad-router"),
        })
        .await
        .unwrap()
    }

    #[tokio::test]
    async fn project_crud_uses_soft_delete() {
        let (repo, _db) = setup().await;
        let project = create_project(&repo).await;

        let updated = repo
            .update_project(
                &project.id,
                UpdateManufacturingProjectParams {
                    status: Some("completed"),
                    customer: Some(None),
                    ..Default::default()
                },
            )
            .await
            .unwrap();
        assert_eq!(updated.status, "completed");
        assert_eq!(updated.customer, None);

        repo.delete_project(&project.id).await.unwrap();
        assert!(repo.get_project(&project.id).await.unwrap().is_none());
        assert!(repo.list_projects().await.unwrap().is_empty());
    }

    #[tokio::test]
    async fn file_task_and_evidence_records_keep_gate_fields() {
        let (repo, _db) = setup().await;
        let project = create_project(&repo).await;
        let sha = "f".repeat(64);

        let file = repo
            .create_file(CreateManufacturingFileParams {
                project_id: &project.id,
                file_path: r"C:\tmp\fixture.SLDASM",
                file_name: "fixture.SLDASM",
                file_ext: ".sldasm",
                sha256: &sha,
                size_bytes: 128,
                source: "upload",
                origin_task_id: None,
                cad_reference_status: "missing_verification",
                validation_status: "blocked",
                validation_errors: r#"[{"code":"SLDASM_REFERENCES_UNVERIFIED"}]"#,
            })
            .await
            .unwrap();
        assert_eq!(file.validation_status, "blocked");
        assert_eq!(file.cad_reference_status, "missing_verification");

        let task = repo
            .create_task(CreateManufacturingTaskParams {
                project_id: &project.id,
                task_type: "CAD_REVIEW",
                status: "created",
                input_json: r#"{"file_ids":[]}"#,
                assistant_id: Some("manufacturing-cad-router"),
                skill_ids: r#"["cad-skills"]"#,
                mcp_ids: r#"["builtin-solidworks-cad"]"#,
                output_file_ids: "[]",
                log_json: "[]",
                error_json: None,
                evidence_ids: "[]",
                gate_result_json: None,
            })
            .await
            .unwrap();
        assert_eq!(task.task_type, "CAD_REVIEW");

        let evidence = repo
            .create_evidence(CreateManufacturingEvidenceParams {
                project_id: &project.id,
                task_id: Some(&task.id),
                r#type: "blocker",
                source_tool: Some("file-registration"),
                source_skill: None,
                file_path: Some(&file.file_path),
                sha256: Some(&file.sha256),
                size_bytes: Some(file.size_bytes),
                validation_status: "blocked",
                validation_errors: &file.validation_errors,
            })
            .await
            .unwrap();
        assert_eq!(evidence.task_id.as_deref(), Some(task.id.as_str()));
        assert_eq!(repo.list_files(&project.id).await.unwrap().len(), 1);
        assert_eq!(repo.list_tasks(&project.id).await.unwrap().len(), 1);
        assert_eq!(repo.list_evidence(&project.id).await.unwrap().len(), 1);
    }

    #[tokio::test]
    async fn business_objects_can_be_created_filtered_and_updated() {
        let (repo, _db) = setup().await;
        let project = create_project(&repo).await;

        let inquiry = repo
            .create_business_object(CreateManufacturingBusinessObjectParams {
                project_id: &project.id,
                object_type: "inquiry",
                status: "missing_info",
                payload_json: r#"{"customer_name":"ACME","quantity":20}"#,
                assistant_id: Some("inquiry-rfq-agent"),
                source_task_id: None,
                evidence_ids: "[]",
                blockers_json: r#"[{"code":"DRAWING_REQUIRED"}]"#,
                missing_data_json: r#"[{"field":"drawing_files"}]"#,
            })
            .await
            .unwrap();
        assert_eq!(inquiry.object_type, "inquiry");

        repo.create_business_object(CreateManufacturingBusinessObjectParams {
            project_id: &project.id,
            object_type: "quotation",
            status: "estimate_only",
            payload_json: r#"{"currency":"CNY"}"#,
            assistant_id: Some("quotation-agent"),
            source_task_id: None,
            evidence_ids: "[]",
            blockers_json: "[]",
            missing_data_json: r#"[{"field":"material_cost"}]"#,
        })
        .await
        .unwrap();

        assert_eq!(repo.list_business_objects(&project.id, None).await.unwrap().len(), 2);
        assert_eq!(
            repo.list_business_objects(&project.id, Some("inquiry"))
                .await
                .unwrap()
                .len(),
            1
        );

        let updated = repo
            .update_business_object(
                &project.id,
                &inquiry.id,
                UpdateManufacturingBusinessObjectParams {
                    status: Some("ready_for_solution"),
                    blockers_json: Some("[]"),
                    ..Default::default()
                },
            )
            .await
            .unwrap();
        assert_eq!(updated.status, "ready_for_solution");
        assert_eq!(updated.payload_json, inquiry.payload_json);
        assert_eq!(updated.blockers_json, "[]");
    }
}
