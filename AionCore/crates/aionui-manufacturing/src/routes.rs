#![allow(clippy::disallowed_types)]

use axum::Router;
use axum::extract::rejection::JsonRejection;
use axum::extract::{Extension, Json, Path, Query, State};
use axum::http::StatusCode;
use axum::routing::{get, post, put};

use aionui_api_types::{
    ApiResponse, CreateManufacturingBusinessObjectRequest, CreateManufacturingDeliveryPackageRequest,
    CreateManufacturingEvidenceRequest, CreateManufacturingProjectRequest, CreateManufacturingTaskRequest,
    ListManufacturingBusinessObjectsQuery, ManufacturingBusinessObjectResponse, ManufacturingDeliveryPackageResponse,
    ManufacturingDiagnosticsResponse, ManufacturingEvidenceResponse, ManufacturingProjectFileResponse,
    ManufacturingProjectResponse, ManufacturingSearchRequest, ManufacturingSearchResponse, ManufacturingTaskResponse,
    ManufacturingWorkflowRunResponse, RegisterManufacturingFileRequest, RunManufacturingWorkflowRequest,
    UpdateManufacturingBusinessObjectRequest, UpdateManufacturingProjectRequest, UpdateManufacturingTaskRequest,
};
use aionui_auth::CurrentUser;
use aionui_common::ApiError;
use aionui_db::DbError;

use crate::error::ManufacturingError;
use crate::state::ManufacturingRouterState;

pub fn manufacturing_routes(state: ManufacturingRouterState) -> Router {
    Router::new()
        .route("/api/manufacturing/diagnostics", get(run_diagnostics))
        .route("/api/manufacturing/projects", get(list_projects).post(create_project))
        .route(
            "/api/manufacturing/projects/{project_id}",
            get(get_project).put(update_project).delete(delete_project),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/files",
            get(list_files).post(register_file),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/tasks",
            get(list_tasks).post(create_task),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/tasks/{task_id}",
            put(update_task),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/evidence",
            get(list_evidence).post(create_evidence),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/business-objects",
            get(list_business_objects).post(create_business_object),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/business-objects/{object_id}",
            put(update_business_object),
        )
        .route(
            "/api/manufacturing/projects/{project_id}/delivery-package",
            post(create_delivery_package),
        )
        .route("/api/manufacturing/projects/{project_id}/search", post(search_project))
        .route("/api/manufacturing/projects/{project_id}/workflows", post(run_workflow))
        .with_state(state)
}

impl From<ManufacturingError> for ApiError {
    fn from(error: ManufacturingError) -> Self {
        match error {
            ManufacturingError::ProjectNotFound(message) => ApiError::NotFound(message),
            ManufacturingError::TaskNotFound(message) => ApiError::NotFound(message),
            ManufacturingError::BadRequest(message) => ApiError::BadRequest(message),
            ManufacturingError::UnsupportedFileExtension(extension) => {
                ApiError::BadRequest(format!("unsupported manufacturing file extension: {extension}"))
            }
            ManufacturingError::FileNotFound(path) => {
                ApiError::NotFound(format!("manufacturing file not found: {path}"))
            }
            ManufacturingError::FileIsDirectory(path) => {
                ApiError::BadRequest(format!("expected manufacturing file, got directory: {path}"))
            }
            ManufacturingError::FileMetadata { .. }
            | ManufacturingError::FileRead { .. }
            | ManufacturingError::FileWrite { .. } => ApiError::Internal("manufacturing file access failed".to_owned()),
            ManufacturingError::StoredJson { .. } => ApiError::Internal("manufacturing data is invalid".to_owned()),
            ManufacturingError::Database(error) => db_error_to_api_error(error),
        }
    }
}

fn db_error_to_api_error(error: DbError) -> ApiError {
    match error {
        DbError::NotFound(message) => ApiError::NotFound(message),
        DbError::Conflict(message) => ApiError::Conflict(message),
        DbError::Query(error) => ApiError::Internal(format!("Database error: {error}")),
        DbError::Migration(error) => ApiError::Internal(format!("Migration error: {error}")),
        DbError::Init(message) => ApiError::Internal(format!("Database init error: {message}")),
    }
}

async fn run_diagnostics(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
) -> Result<Json<ApiResponse<ManufacturingDiagnosticsResponse>>, ApiError> {
    let result = state.service.run_diagnostics().await?;
    Ok(Json(ApiResponse::ok(result)))
}

async fn list_projects(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
) -> Result<Json<ApiResponse<Vec<ManufacturingProjectResponse>>>, ApiError> {
    let projects = state.service.list_projects().await?;
    Ok(Json(ApiResponse::ok(projects)))
}

async fn create_project(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    body: Result<Json<CreateManufacturingProjectRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingProjectResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let project = state.service.create_project(req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(project))))
}

async fn get_project(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
) -> Result<Json<ApiResponse<ManufacturingProjectResponse>>, ApiError> {
    let project = state.service.get_project(&project_id).await?;
    Ok(Json(ApiResponse::ok(project)))
}

async fn update_project(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<UpdateManufacturingProjectRequest>, JsonRejection>,
) -> Result<Json<ApiResponse<ManufacturingProjectResponse>>, ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let project = state.service.update_project(&project_id, req).await?;
    Ok(Json(ApiResponse::ok(project)))
}

async fn delete_project(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
) -> Result<Json<ApiResponse<()>>, ApiError> {
    state.service.delete_project(&project_id).await?;
    Ok(Json(ApiResponse::success()))
}

async fn register_file(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<RegisterManufacturingFileRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingProjectFileResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let file = state.service.register_file(&project_id, req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(file))))
}

async fn list_files(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
) -> Result<Json<ApiResponse<Vec<ManufacturingProjectFileResponse>>>, ApiError> {
    let files = state.service.list_files(&project_id).await?;
    Ok(Json(ApiResponse::ok(files)))
}

async fn create_task(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<CreateManufacturingTaskRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingTaskResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let task = state.service.create_task(&project_id, req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(task))))
}

async fn list_tasks(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
) -> Result<Json<ApiResponse<Vec<ManufacturingTaskResponse>>>, ApiError> {
    let tasks = state.service.list_tasks(&project_id).await?;
    Ok(Json(ApiResponse::ok(tasks)))
}

async fn update_task(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path((project_id, task_id)): Path<(String, String)>,
    body: Result<Json<UpdateManufacturingTaskRequest>, JsonRejection>,
) -> Result<Json<ApiResponse<ManufacturingTaskResponse>>, ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let task = state.service.update_task(&project_id, &task_id, req).await?;
    Ok(Json(ApiResponse::ok(task)))
}

async fn create_evidence(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<CreateManufacturingEvidenceRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingEvidenceResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let evidence = state.service.create_evidence(&project_id, req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(evidence))))
}

async fn list_evidence(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
) -> Result<Json<ApiResponse<Vec<ManufacturingEvidenceResponse>>>, ApiError> {
    let evidence = state.service.list_evidence(&project_id).await?;
    Ok(Json(ApiResponse::ok(evidence)))
}

async fn create_business_object(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<CreateManufacturingBusinessObjectRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingBusinessObjectResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let object = state.service.create_business_object(&project_id, req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(object))))
}

async fn list_business_objects(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    Query(query): Query<ListManufacturingBusinessObjectsQuery>,
) -> Result<Json<ApiResponse<Vec<ManufacturingBusinessObjectResponse>>>, ApiError> {
    let objects = state
        .service
        .list_business_objects(&project_id, query.object_type)
        .await?;
    Ok(Json(ApiResponse::ok(objects)))
}

async fn update_business_object(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path((project_id, object_id)): Path<(String, String)>,
    body: Result<Json<UpdateManufacturingBusinessObjectRequest>, JsonRejection>,
) -> Result<Json<ApiResponse<ManufacturingBusinessObjectResponse>>, ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let object = state
        .service
        .update_business_object(&project_id, &object_id, req)
        .await?;
    Ok(Json(ApiResponse::ok(object)))
}

async fn search_project(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<ManufacturingSearchRequest>, JsonRejection>,
) -> Result<Json<ApiResponse<ManufacturingSearchResponse>>, ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let result = state.service.search_project(&project_id, req).await?;
    Ok(Json(ApiResponse::ok(result)))
}

async fn create_delivery_package(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<CreateManufacturingDeliveryPackageRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingDeliveryPackageResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let result = state.service.create_delivery_package(&project_id, req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(result))))
}

async fn run_workflow(
    State(state): State<ManufacturingRouterState>,
    Extension(_user): Extension<CurrentUser>,
    Path(project_id): Path<String>,
    body: Result<Json<RunManufacturingWorkflowRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<ApiResponse<ManufacturingWorkflowRunResponse>>), ApiError> {
    let Json(req) = body.map_err(ApiError::from)?;
    let result = state.service.run_workflow(&project_id, req).await?;
    Ok((StatusCode::CREATED, Json(ApiResponse::ok(result))))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn missing_file_maps_to_not_found_without_path_details() {
        let api_error: ApiError = ManufacturingError::FileNotFound("C:/private/model.step".into()).into();
        assert_eq!(api_error.status_code(), StatusCode::NOT_FOUND);
        assert_eq!(api_error.error_code(), "NOT_FOUND");
    }

    #[test]
    fn stored_json_maps_to_internal() {
        let json_error = serde_json::from_str::<serde_json::Value>("not json").unwrap_err();
        let api_error: ApiError = ManufacturingError::StoredJson {
            field: "linked_files",
            source: json_error,
        }
        .into();

        assert_eq!(api_error.status_code(), StatusCode::INTERNAL_SERVER_ERROR);
        assert_eq!(api_error.public_message(), "Internal server error.");
    }
}
