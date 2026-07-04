use aionui_db::DbError;

#[derive(Debug, thiserror::Error)]
pub enum ManufacturingError {
    #[error("Manufacturing project not found: {0}")]
    ProjectNotFound(String),

    #[error("Manufacturing task not found: {0}")]
    TaskNotFound(String),

    #[error("Invalid manufacturing request: {0}")]
    BadRequest(String),

    #[error("Unsupported manufacturing file extension: {0}")]
    UnsupportedFileExtension(String),

    #[error("Manufacturing file not found: {0}")]
    FileNotFound(String),

    #[error("Expected a file, got a directory: {0}")]
    FileIsDirectory(String),

    #[error("Cannot read file metadata for {path}: {source}")]
    FileMetadata { path: String, source: std::io::Error },

    #[error("Cannot read file bytes for {path}: {source}")]
    FileRead { path: String, source: std::io::Error },

    #[error("Cannot write manufacturing file for {path}: {source}")]
    FileWrite { path: String, source: std::io::Error },

    #[error("Invalid stored manufacturing JSON in {field}: {source}")]
    StoredJson {
        field: &'static str,
        source: serde_json::Error,
    },

    #[error(transparent)]
    Database(#[from] DbError),
}
