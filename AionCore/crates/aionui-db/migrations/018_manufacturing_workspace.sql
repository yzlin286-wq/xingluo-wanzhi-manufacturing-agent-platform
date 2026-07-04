CREATE TABLE IF NOT EXISTS manufacturing_projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    customer TEXT,
    part_number TEXT,
    drawing_number TEXT,
    revision TEXT,
    material TEXT,
    process_type TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    linked_conversations TEXT NOT NULL DEFAULT '[]',
    linked_files TEXT NOT NULL DEFAULT '[]',
    linked_outputs TEXT NOT NULL DEFAULT '[]',
    linked_reports TEXT NOT NULL DEFAULT '[]',
    active_agent_group TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_manufacturing_projects_deleted_updated
    ON manufacturing_projects(deleted_at, updated_at DESC);

CREATE TABLE IF NOT EXISTS manufacturing_project_files (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_ext TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    source TEXT NOT NULL,
    origin_task_id TEXT,
    cad_reference_status TEXT NOT NULL DEFAULT 'not_applicable',
    validation_status TEXT NOT NULL DEFAULT 'pending',
    validation_errors TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER,
    FOREIGN KEY(project_id) REFERENCES manufacturing_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(origin_task_id) REFERENCES manufacturing_project_tasks(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_manufacturing_project_files_project
    ON manufacturing_project_files(project_id, deleted_at, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_manufacturing_project_files_project_path_active
    ON manufacturing_project_files(project_id, file_path)
    WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS manufacturing_project_tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    task_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'created',
    input_json TEXT NOT NULL DEFAULT '{}',
    assistant_id TEXT,
    skill_ids TEXT NOT NULL DEFAULT '[]',
    mcp_ids TEXT NOT NULL DEFAULT '[]',
    output_file_ids TEXT NOT NULL DEFAULT '[]',
    log_json TEXT NOT NULL DEFAULT '[]',
    error_json TEXT,
    evidence_ids TEXT NOT NULL DEFAULT '[]',
    gate_result_json TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER,
    FOREIGN KEY(project_id) REFERENCES manufacturing_projects(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_manufacturing_project_tasks_project
    ON manufacturing_project_tasks(project_id, deleted_at, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_manufacturing_project_tasks_status
    ON manufacturing_project_tasks(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS manufacturing_project_evidence (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    task_id TEXT,
    type TEXT NOT NULL,
    source_tool TEXT,
    source_skill TEXT,
    file_path TEXT,
    sha256 TEXT,
    size_bytes INTEGER,
    validation_status TEXT NOT NULL,
    validation_errors TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER,
    FOREIGN KEY(project_id) REFERENCES manufacturing_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(task_id) REFERENCES manufacturing_project_tasks(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_manufacturing_project_evidence_project
    ON manufacturing_project_evidence(project_id, deleted_at, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_manufacturing_project_evidence_task
    ON manufacturing_project_evidence(task_id, deleted_at, created_at DESC);

CREATE TABLE IF NOT EXISTS manufacturing_business_objects (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    object_type TEXT NOT NULL,
    status TEXT NOT NULL,
    payload_json TEXT NOT NULL DEFAULT '{}',
    assistant_id TEXT,
    source_task_id TEXT,
    evidence_ids TEXT NOT NULL DEFAULT '[]',
    blockers_json TEXT NOT NULL DEFAULT '[]',
    missing_data_json TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER,
    FOREIGN KEY(project_id) REFERENCES manufacturing_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(source_task_id) REFERENCES manufacturing_project_tasks(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_manufacturing_business_objects_project
    ON manufacturing_business_objects(project_id, deleted_at, object_type, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_manufacturing_business_objects_task
    ON manufacturing_business_objects(source_task_id, deleted_at, updated_at DESC);
