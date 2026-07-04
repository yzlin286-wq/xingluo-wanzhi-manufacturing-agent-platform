import classNames from 'classnames';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import {
  Button,
  Checkbox,
  Descriptions,
  Empty,
  Form,
  Input,
  Message,
  Modal,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
} from '@arco-design/web-react';
import type { TableColumnProps } from '@arco-design/web-react';
import { CheckCorrect, Plus, Refresh, Search, Tool } from '@icon-park/react';
import { manufacturing } from '@/common/adapter/ipcBridge';
import type {
  CreateManufacturingBusinessObjectRequest,
  CreateManufacturingEvidenceRequest,
  CreateManufacturingProjectRequest,
  CreateManufacturingTaskRequest,
  ManufacturingBusinessObject,
  ManufacturingBusinessObjectType,
  ManufacturingDependencyCheck,
  ManufacturingDeliveryPackage,
  ManufacturingDiagnostics,
  ManufacturingEvidence,
  ManufacturingProject,
  ManufacturingProjectFile,
  ManufacturingSearchBlocker,
  ManufacturingSearchResult,
  ManufacturingTask,
  ManufacturingTaskType,
  ManufacturingValidationStatus,
  ManufacturingWorkflowType,
  RegisterManufacturingFileRequest,
  RunManufacturingWorkflowRequest,
} from '@/common/types/manufacturing';
import styles from './ManufacturingWorkspace.module.css';

const BASE_KEY = 'guid.manufacturingWorkspace';

const AGENT_GROUPS = [
  'manufacturing-cad-router',
  'parametric-cad-workbench',
  'dfm-cnc-reviewer',
  'commercial-cad-cam-advisor',
  'manufacturing-ops-planner',
  'quality-apqp-agent',
  'maintenance-reliability-agent',
  'machine-tending-cell-agent',
  'inquiry-rfq-agent',
  'solution-proposal-agent',
  'quotation-agent',
  'bom-routing-agent',
  'work-order-agent',
  'production-scheduling-agent',
  'drawing-document-agent',
  'knowledge-qa-agent',
  'after-sales-service-agent',
  'management-dashboard-agent',
] as const;

const AGENT_GROUP_KEY: Record<(typeof AGENT_GROUPS)[number], string> = {
  'manufacturing-cad-router': 'manufacturingCadRouter',
  'parametric-cad-workbench': 'parametricCadWorkbench',
  'dfm-cnc-reviewer': 'dfmCncReviewer',
  'commercial-cad-cam-advisor': 'commercialCadCamAdvisor',
  'manufacturing-ops-planner': 'manufacturingOpsPlanner',
  'quality-apqp-agent': 'qualityApqpAgent',
  'maintenance-reliability-agent': 'maintenanceReliabilityAgent',
  'machine-tending-cell-agent': 'machineTendingCellAgent',
  'inquiry-rfq-agent': 'inquiryRfqAgent',
  'solution-proposal-agent': 'solutionProposalAgent',
  'quotation-agent': 'quotationAgent',
  'bom-routing-agent': 'bomRoutingAgent',
  'work-order-agent': 'workOrderAgent',
  'production-scheduling-agent': 'productionSchedulingAgent',
  'drawing-document-agent': 'drawingDocumentAgent',
  'knowledge-qa-agent': 'knowledgeQaAgent',
  'after-sales-service-agent': 'afterSalesServiceAgent',
  'management-dashboard-agent': 'managementDashboardAgent',
};

const PROCESS_OPTIONS = ['cnc', 'sheetMetal', 'injection', 'assembly', 'inspection', 'other'] as const;

const TASK_TYPES: ManufacturingTaskType[] = [
  'CAD_REVIEW',
  'CAD_3D_TO_2D',
  'PARAMETRIC_CAD_GENERATION',
  'DFM_REVIEW',
  'CNC_REVIEW',
  'BOM_EXTRACTION',
  'QUALITY_PLAN',
  'MAINTENANCE_PLAN',
  'ROBOT_CELL_PLAN',
  'REPORT_GENERATION',
];

const WORKFLOW_TYPES: ManufacturingWorkflowType[] = [
  'CAD_REVIEW',
  'CAD_3D_TO_2D',
  'PARAMETRIC_CAD_GENERATION',
  'QUALITY_PLAN',
  'MAINTENANCE_ROBOT_CELL',
  'RFQ_TO_SOLUTION',
  'SOLUTION_TO_QUOTE',
  'QUOTE_TO_WORK_ORDER',
  'WORK_ORDER_TO_SCHEDULE',
  'PROJECT_KNOWLEDGE_QA',
  'AFTER_SALES_SERVICE',
  'DRAWING_CAD_REVIEW',
];

const VALIDATION_STATUSES: ManufacturingValidationStatus[] = ['pending', 'passed', 'blocked', 'failed'];

const BUSINESS_OBJECT_TYPES: ManufacturingBusinessObjectType[] = [
  'inquiry',
  'solution',
  'quotation',
  'bom_line',
  'routing',
  'work_order',
  'schedule',
  'qa_record',
  'service_case',
  'management_summary',
];

type ProjectFormValues = {
  project_name?: string;
  customer?: string;
  part_number?: string;
  drawing_number?: string;
  revision?: string;
  material?: string;
  process_type?: string;
  active_agent_group?: string;
};

type FileFormValues = {
  file_path?: string;
  source?: string;
  origin_task_id?: string;
};

type TaskFormValues = {
  task_type?: ManufacturingTaskType;
};

type EvidenceFormValues = {
  type?: string;
  task_id?: string;
  source_tool?: string;
  source_skill?: string;
  file_path?: string;
  validation_status?: ManufacturingValidationStatus;
};

type BusinessObjectFormValues = {
  object_type?: ManufacturingBusinessObjectType;
  status?: string;
  payload_json?: string;
  assistant_id?: string;
  source_task_id?: string;
};

type WorkflowFormValues = {
  workflow_type?: ManufacturingWorkflowType;
  input_file_ids?: string[];
  requirement_text?: string;
  parameters_json?: string;
};

type SearchFormValues = {
  query?: string;
  source_types?: string[];
  limit?: number;
};

type DeliveryFormValues = {
  output_dir?: string;
  include_project_files?: boolean;
  include_evidence_files?: boolean;
};

function compactString(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function parseJsonObject(value: string | undefined): unknown {
  const trimmed = value?.trim();
  if (!trimmed) return {};
  const parsed = JSON.parse(trimmed) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_PARAMETERS_JSON');
  }
  return parsed;
}

function normalizeTimestamp(value: number): number {
  return value > 10_000_000_000 ? value : value * 1000;
}

function statusColor(status: string): 'arcoblue' | 'green' | 'orange' | 'red' | 'gray' {
  if (status === 'passed' || status === 'completed') return 'green';
  if (status === 'blocked' || status === 'running' || status === 'estimate_only' || status === 'missing_data') {
    return 'orange';
  }
  if (status === 'failed') return 'red';
  if (status === 'active' || status === 'ready' || status === 'ready_for_solution' || status === 'proposed') {
    return 'arcoblue';
  }
  return 'gray';
}

const ManufacturingWorkspace: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [projectForm] = Form.useForm();
  const [fileForm] = Form.useForm();
  const [taskForm] = Form.useForm();
  const [evidenceForm] = Form.useForm();
  const [businessObjectForm] = Form.useForm();
  const [workflowForm] = Form.useForm();
  const [searchForm] = Form.useForm();
  const [deliveryForm] = Form.useForm();
  const [selectedProjectId, setSelectedProjectId] = useState<string>();
  const [projectModalVisible, setProjectModalVisible] = useState(false);
  const [fileModalVisible, setFileModalVisible] = useState(false);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [evidenceModalVisible, setEvidenceModalVisible] = useState(false);
  const [businessObjectModalVisible, setBusinessObjectModalVisible] = useState(false);
  const [workflowModalVisible, setWorkflowModalVisible] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [deliveryModalVisible, setDeliveryModalVisible] = useState(false);
  const [diagnosticsModalVisible, setDiagnosticsModalVisible] = useState(false);
  const [submittingProject, setSubmittingProject] = useState(false);
  const [submittingFile, setSubmittingFile] = useState(false);
  const [submittingTask, setSubmittingTask] = useState(false);
  const [submittingEvidence, setSubmittingEvidence] = useState(false);
  const [submittingBusinessObject, setSubmittingBusinessObject] = useState(false);
  const [submittingWorkflow, setSubmittingWorkflow] = useState(false);
  const [submittingSearch, setSubmittingSearch] = useState(false);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);
  const [submittingDiagnostics, setSubmittingDiagnostics] = useState(false);
  const [searchResults, setSearchResults] = useState<ManufacturingSearchResult[]>([]);
  const [searchBlockers, setSearchBlockers] = useState<ManufacturingSearchBlocker[]>([]);
  const [lastDeliveryPackage, setLastDeliveryPackage] = useState<ManufacturingDeliveryPackage>();
  const [diagnostics, setDiagnostics] = useState<ManufacturingDiagnostics>();

  const {
    data: projects = [],
    error: projectsError,
    isLoading: projectsLoading,
    mutate: mutateProjects,
  } = useSWR('manufacturing.projects', () => manufacturing.listProjects.invoke());

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId),
    [projects, selectedProjectId]
  );

  const {
    data: files = [],
    isLoading: filesLoading,
    mutate: mutateFiles,
  } = useSWR(selectedProjectId ? `manufacturing.files.${selectedProjectId}` : null, () =>
    manufacturing.listFiles.invoke({ project_id: selectedProjectId! })
  );

  const {
    data: tasks = [],
    isLoading: tasksLoading,
    mutate: mutateTasks,
  } = useSWR(selectedProjectId ? `manufacturing.tasks.${selectedProjectId}` : null, () =>
    manufacturing.listTasks.invoke({ project_id: selectedProjectId! })
  );

  const {
    data: evidence = [],
    isLoading: evidenceLoading,
    mutate: mutateEvidence,
  } = useSWR(selectedProjectId ? `manufacturing.evidence.${selectedProjectId}` : null, () =>
    manufacturing.listEvidence.invoke({ project_id: selectedProjectId! })
  );

  const {
    data: businessObjects = [],
    isLoading: businessObjectsLoading,
    mutate: mutateBusinessObjects,
  } = useSWR(selectedProjectId ? `manufacturing.businessObjects.${selectedProjectId}` : null, () =>
    manufacturing.listBusinessObjects.invoke({ project_id: selectedProjectId! })
  );

  useEffect(() => {
    if (projects.length === 0) {
      setSelectedProjectId(undefined);
      return;
    }
    if (!selectedProjectId || !projects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  useEffect(() => {
    if (projectsError) {
      Message.error(t(`${BASE_KEY}.loadFailed`));
    }
  }, [projectsError, t]);

  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [i18n.language]
  );

  const formatTime = useCallback((value: number) => formatter.format(new Date(normalizeTimestamp(value))), [formatter]);
  const valueOrNone = useCallback(
    (value: string | null | undefined) => compactString(value ?? undefined) ?? t(`${BASE_KEY}.none`),
    [t]
  );
  const formatAgentGroup = useCallback(
    (value: string | null | undefined) => {
      if (!value) return t(`${BASE_KEY}.none`);
      if (AGENT_GROUPS.includes(value as (typeof AGENT_GROUPS)[number])) {
        return t(`${BASE_KEY}.agentGroups.${AGENT_GROUP_KEY[value as (typeof AGENT_GROUPS)[number]]}`);
      }
      return value;
    },
    [t]
  );

  const projectColumns = useMemo<TableColumnProps<ManufacturingProject>[]>(
    () => [
      {
        title: t(`${BASE_KEY}.projectName`),
        dataIndex: 'project_name',
        render: (_value, project) => (
          <div className={styles.projectNameCell}>
            <span className={styles.primaryText}>{project.project_name}</span>
            <span className={styles.secondaryText}>{valueOrNone(project.part_number)}</span>
          </div>
        ),
      },
      {
        title: t(`${BASE_KEY}.status`),
        dataIndex: 'status',
        width: 112,
        render: (_value, project) => (
          <Tag color={statusColor(project.status)}>{t(`${BASE_KEY}.statusValues.${project.status}`)}</Tag>
        ),
      },
      {
        title: t(`${BASE_KEY}.updatedAt`),
        dataIndex: 'updated_at',
        width: 170,
        render: (_value, project) => <span className={styles.secondaryText}>{formatTime(project.updated_at)}</span>,
      },
    ],
    [formatTime, t, valueOrNone]
  );

  const fileColumns = useMemo<TableColumnProps<ManufacturingProjectFile>[]>(
    () => [
      { title: t(`${BASE_KEY}.fileName`), dataIndex: 'file_name' },
      { title: t(`${BASE_KEY}.fileExt`), dataIndex: 'file_ext', width: 90 },
      {
        title: t(`${BASE_KEY}.fileValidation`),
        dataIndex: 'validation_status',
        width: 130,
        render: (_value, file) => (
          <Tag color={statusColor(file.validation_status)}>
            {t(`${BASE_KEY}.validationStatus.${file.validation_status}`)}
          </Tag>
        ),
      },
      {
        title: t(`${BASE_KEY}.fileSha`),
        dataIndex: 'sha256',
        render: (_value, file) => <span className={styles.monoText}>{file.sha256.slice(0, 12)}</span>,
      },
    ],
    [t]
  );

  const taskColumns = useMemo<TableColumnProps<ManufacturingTask>[]>(
    () => [
      { title: t(`${BASE_KEY}.taskType`), dataIndex: 'task_type' },
      {
        title: t(`${BASE_KEY}.status`),
        dataIndex: 'status',
        width: 130,
        render: (_value, task) => (
          <Tag color={statusColor(task.status)}>{t(`${BASE_KEY}.taskStatus.${task.status}`)}</Tag>
        ),
      },
      {
        title: t(`${BASE_KEY}.taskAssistant`),
        dataIndex: 'assistant_id',
        render: (_value, task) => <span>{formatAgentGroup(task.assistant_id)}</span>,
      },
      {
        title: t(`${BASE_KEY}.taskMcp`),
        dataIndex: 'mcp_ids',
        render: (_value, task) => (
          <span className={styles.secondaryText}>
            {task.mcp_ids.length ? task.mcp_ids.join(', ') : t(`${BASE_KEY}.none`)}
          </span>
        ),
      },
    ],
    [formatAgentGroup, t]
  );

  const evidenceColumns = useMemo<TableColumnProps<ManufacturingEvidence>[]>(
    () => [
      { title: t(`${BASE_KEY}.evidenceType`), dataIndex: 'type' },
      {
        title: t(`${BASE_KEY}.fileValidation`),
        dataIndex: 'validation_status',
        width: 130,
        render: (_value, item) => (
          <Tag color={statusColor(item.validation_status)}>
            {t(`${BASE_KEY}.validationStatus.${item.validation_status}`)}
          </Tag>
        ),
      },
      {
        title: t(`${BASE_KEY}.evidenceSource`),
        dataIndex: 'source_tool',
        render: (_value, item) => <span>{valueOrNone(item.source_tool ?? item.source_skill)}</span>,
      },
      {
        title: t(`${BASE_KEY}.evidenceFile`),
        dataIndex: 'file_path',
        render: (_value, item) => <span className={styles.secondaryText}>{valueOrNone(item.file_path)}</span>,
      },
    ],
    [t, valueOrNone]
  );

  const businessObjectColumns = useMemo<TableColumnProps<ManufacturingBusinessObject>[]>(
    () => [
      {
        title: t(`${BASE_KEY}.businessObjectType`),
        dataIndex: 'object_type',
        width: 170,
        render: (_value, object) => t(`${BASE_KEY}.businessObjectTypes.${object.object_type}`),
      },
      {
        title: t(`${BASE_KEY}.businessObjectStatus`),
        dataIndex: 'status',
        width: 140,
        render: (_value, object) => <Tag color={statusColor(object.status)}>{object.status}</Tag>,
      },
      {
        title: t(`${BASE_KEY}.taskAssistant`),
        dataIndex: 'assistant_id',
        render: (_value, object) => <span>{formatAgentGroup(object.assistant_id)}</span>,
      },
      {
        title: t(`${BASE_KEY}.sourceTaskId`),
        dataIndex: 'source_task_id',
        render: (_value, object) => <span className={styles.monoText}>{valueOrNone(object.source_task_id)}</span>,
      },
      {
        title: t(`${BASE_KEY}.businessObjectMissing`),
        dataIndex: 'missing_data',
        width: 120,
        render: (_value, object) => (
          <Tag color={object.missing_data.length ? 'orange' : 'green'}>{object.missing_data.length}</Tag>
        ),
      },
      {
        title: t(`${BASE_KEY}.businessObjectBlockers`),
        dataIndex: 'blockers',
        width: 120,
        render: (_value, object) => (
          <Tag color={object.blockers.length ? 'orange' : 'green'}>{object.blockers.length}</Tag>
        ),
      },
    ],
    [formatAgentGroup, t, valueOrNone]
  );

  const searchResultColumns = useMemo<TableColumnProps<ManufacturingSearchResult>[]>(
    () => [
      {
        title: t(`${BASE_KEY}.searchSourceType`),
        dataIndex: 'source_type',
        width: 110,
        render: (_value, result) => <Tag>{t(`${BASE_KEY}.searchSources.${result.source_type}`)}</Tag>,
      },
      { title: t(`${BASE_KEY}.searchTitle`), dataIndex: 'title', width: 190 },
      {
        title: t(`${BASE_KEY}.searchSnippet`),
        dataIndex: 'snippet',
        render: (_value, result) => <span className={styles.secondaryText}>{result.snippet}</span>,
      },
      {
        title: t(`${BASE_KEY}.fileSha`),
        dataIndex: 'sha256',
        width: 120,
        render: (_value, result) => (
          <span className={styles.monoText}>{result.sha256 ? result.sha256.slice(0, 12) : t(`${BASE_KEY}.none`)}</span>
        ),
      },
    ],
    [t]
  );

  const diagnosticsColumns = useMemo<TableColumnProps<ManufacturingDependencyCheck>[]>(
    () => [
      { title: t(`${BASE_KEY}.diagnosticsDependency`), dataIndex: 'label', width: 190 },
      {
        title: t(`${BASE_KEY}.status`),
        width: 110,
        render: (_value, check) => (
          <Tag color={statusColor(check.status)}>{t(`${BASE_KEY}.diagnosticsStatus.${check.status}`)}</Tag>
        ),
      },
      {
        title: t(`${BASE_KEY}.diagnosticsRequiredFor`),
        width: 220,
        render: (_value, check) => (
          <div className={styles.agentTags}>
            {check.required_for.map((item) => (
              <Tag key={`${check.id}-${item}`}>{item}</Tag>
            ))}
          </div>
        ),
      },
      {
        title: t(`${BASE_KEY}.diagnosticsDetails`),
        render: (_value, check) => (
          <div className={styles.diagnosticDetails}>
            <span>{check.details}</span>
            {check.command ? <span className={styles.monoText}>{check.command}</span> : null}
          </div>
        ),
      },
    ],
    [t]
  );

  const detailData = useMemo(
    () =>
      selectedProject
        ? [
            { label: t(`${BASE_KEY}.customer`), value: valueOrNone(selectedProject.customer) },
            { label: t(`${BASE_KEY}.partNumber`), value: valueOrNone(selectedProject.part_number) },
            { label: t(`${BASE_KEY}.drawingNumber`), value: valueOrNone(selectedProject.drawing_number) },
            { label: t(`${BASE_KEY}.revision`), value: valueOrNone(selectedProject.revision) },
            { label: t(`${BASE_KEY}.material`), value: valueOrNone(selectedProject.material) },
            { label: t(`${BASE_KEY}.processType`), value: valueOrNone(selectedProject.process_type) },
            { label: t(`${BASE_KEY}.activeAgentGroup`), value: formatAgentGroup(selectedProject.active_agent_group) },
            { label: t(`${BASE_KEY}.createdAt`), value: formatTime(selectedProject.created_at) },
          ]
        : [],
    [formatAgentGroup, formatTime, selectedProject, t, valueOrNone]
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([mutateProjects(), mutateFiles(), mutateTasks(), mutateEvidence(), mutateBusinessObjects()]);
    Message.success(t('common.refreshSuccess'));
  }, [mutateBusinessObjects, mutateEvidence, mutateFiles, mutateProjects, mutateTasks, t]);

  const handleCreateProject = useCallback(async () => {
    try {
      const values = (await projectForm.validate()) as ProjectFormValues;
      setSubmittingProject(true);
      const payload: CreateManufacturingProjectRequest = {
        project_name: values.project_name!.trim(),
        customer: compactString(values.customer),
        part_number: compactString(values.part_number),
        drawing_number: compactString(values.drawing_number),
        revision: compactString(values.revision),
        material: compactString(values.material),
        process_type: compactString(values.process_type),
        active_agent_group: compactString(values.active_agent_group),
      };
      const project = await manufacturing.createProject.invoke(payload);
      await mutateProjects();
      setSelectedProjectId(project.id);
      setProjectModalVisible(false);
      projectForm.resetFields();
      Message.success(t(`${BASE_KEY}.createSuccess`));
    } catch (error) {
      if (error instanceof Error) {
        Message.error(error.message);
      } else {
        Message.error(t(`${BASE_KEY}.createFailed`));
      }
    } finally {
      setSubmittingProject(false);
    }
  }, [mutateProjects, projectForm, t]);

  const handleRegisterFile = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await fileForm.validate()) as FileFormValues;
      setSubmittingFile(true);
      const file: RegisterManufacturingFileRequest = {
        file_path: values.file_path!.trim(),
        source: compactString(values.source),
        origin_task_id: compactString(values.origin_task_id),
      };
      await manufacturing.registerFile.invoke({ project_id: selectedProjectId, file });
      await mutateFiles();
      setFileModalVisible(false);
      fileForm.resetFields();
      Message.success(t(`${BASE_KEY}.fileRegisterSuccess`));
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.fileRegisterFailed`));
    } finally {
      setSubmittingFile(false);
    }
  }, [fileForm, mutateFiles, selectedProjectId, t]);

  const handleCreateTask = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await taskForm.validate()) as TaskFormValues;
      setSubmittingTask(true);
      const task: CreateManufacturingTaskRequest = {
        task_type: values.task_type!,
        input: {},
      };
      await manufacturing.createTask.invoke({ project_id: selectedProjectId, task });
      await mutateTasks();
      setTaskModalVisible(false);
      taskForm.resetFields();
      Message.success(t(`${BASE_KEY}.taskCreateSuccess`));
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.taskCreateFailed`));
    } finally {
      setSubmittingTask(false);
    }
  }, [mutateTasks, selectedProjectId, t, taskForm]);

  const handleCreateEvidence = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await evidenceForm.validate()) as EvidenceFormValues;
      setSubmittingEvidence(true);
      const evidencePayload: CreateManufacturingEvidenceRequest = {
        type: values.type!.trim(),
        task_id: compactString(values.task_id),
        source_tool: compactString(values.source_tool),
        source_skill: compactString(values.source_skill),
        file_path: compactString(values.file_path),
        validation_status: values.validation_status,
        validation_errors: [],
      };
      await manufacturing.createEvidence.invoke({ project_id: selectedProjectId, evidence: evidencePayload });
      await mutateEvidence();
      setEvidenceModalVisible(false);
      evidenceForm.resetFields();
      Message.success(t(`${BASE_KEY}.evidenceCreateSuccess`));
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.evidenceCreateFailed`));
    } finally {
      setSubmittingEvidence(false);
    }
  }, [evidenceForm, mutateEvidence, selectedProjectId, t]);

  const handleCreateBusinessObject = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await businessObjectForm.validate()) as BusinessObjectFormValues;
      setSubmittingBusinessObject(true);
      const object: CreateManufacturingBusinessObjectRequest = {
        object_type: values.object_type!,
        status: compactString(values.status),
        payload: parseJsonObject(values.payload_json) as Record<string, unknown>,
        assistant_id: compactString(values.assistant_id),
        source_task_id: compactString(values.source_task_id),
        evidence_ids: [],
        blockers: [],
        missing_data: [],
      };
      await manufacturing.createBusinessObject.invoke({ project_id: selectedProjectId, object });
      await mutateBusinessObjects();
      setBusinessObjectModalVisible(false);
      businessObjectForm.resetFields();
      Message.success(t(`${BASE_KEY}.businessObjectCreateSuccess`));
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_PARAMETERS_JSON') {
        Message.error(t(`${BASE_KEY}.parametersJsonInvalid`));
      } else {
        Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.businessObjectCreateFailed`));
      }
    } finally {
      setSubmittingBusinessObject(false);
    }
  }, [businessObjectForm, mutateBusinessObjects, selectedProjectId, t]);

  const handleRunWorkflow = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await workflowForm.validate()) as WorkflowFormValues;
      setSubmittingWorkflow(true);
      const workflow: RunManufacturingWorkflowRequest = {
        workflow_type: values.workflow_type!,
        input_file_ids: values.input_file_ids ?? [],
        requirement_text: compactString(values.requirement_text),
        parameters: parseJsonObject(values.parameters_json),
      };
      const result = await manufacturing.runWorkflow.invoke({ project_id: selectedProjectId, workflow });
      await mutateTasks();
      await mutateBusinessObjects();
      setWorkflowModalVisible(false);
      workflowForm.resetFields();
      if (result.status === 'blocked') {
        Message.warning(t(`${BASE_KEY}.workflowBlocked`));
      } else {
        Message.success(t(`${BASE_KEY}.workflowReady`));
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_PARAMETERS_JSON') {
        Message.error(t(`${BASE_KEY}.parametersJsonInvalid`));
      } else {
        Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.workflowRunFailed`));
      }
    } finally {
      setSubmittingWorkflow(false);
    }
  }, [mutateBusinessObjects, mutateTasks, selectedProjectId, t, workflowForm]);

  const handleSearchProject = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await searchForm.validate()) as SearchFormValues;
      setSubmittingSearch(true);
      const result = await manufacturing.searchProject.invoke({
        project_id: selectedProjectId,
        search: {
          query: values.query!.trim(),
          source_types: values.source_types ?? [],
          limit: values.limit,
        },
      });
      setSearchResults(result.results);
      setSearchBlockers(result.blockers);
      if (result.blockers.length > 0) {
        Message.warning(t(`${BASE_KEY}.searchBlocked`));
      } else {
        Message.success(t(`${BASE_KEY}.searchSuccess`));
      }
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.searchFailed`));
    } finally {
      setSubmittingSearch(false);
    }
  }, [searchForm, selectedProjectId, t]);

  const handleCreateDeliveryPackage = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const values = (await deliveryForm.validate()) as DeliveryFormValues;
      setSubmittingDelivery(true);
      const delivery = await manufacturing.createDeliveryPackage.invoke({
        project_id: selectedProjectId,
        delivery: {
          output_dir: values.output_dir!.trim(),
          include_project_files: values.include_project_files ?? true,
          include_evidence_files: values.include_evidence_files ?? true,
        },
      });
      setLastDeliveryPackage(delivery);
      await mutateProjects();
      Message.success(t(`${BASE_KEY}.deliveryCreateSuccess`));
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.deliveryCreateFailed`));
    } finally {
      setSubmittingDelivery(false);
    }
  }, [deliveryForm, mutateProjects, selectedProjectId, t]);

  const handleRunDiagnostics = useCallback(async () => {
    setSubmittingDiagnostics(true);
    try {
      const result = await manufacturing.runDiagnostics.invoke();
      setDiagnostics(result);
      setDiagnosticsModalVisible(true);
      if (result.status === 'blocked') {
        Message.warning(t(`${BASE_KEY}.diagnosticsBlocked`));
      } else {
        Message.success(t(`${BASE_KEY}.diagnosticsPassed`));
      }
    } catch (error) {
      Message.error(error instanceof Error ? error.message : t(`${BASE_KEY}.diagnosticsFailed`));
    } finally {
      setSubmittingDiagnostics(false);
    }
  }, [t]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <h1>{t(`${BASE_KEY}.title`)}</h1>
          <p>{t(`${BASE_KEY}.subtitle`)}</p>
        </div>
        <div className={styles.headerActions}>
          <Button
            icon={<Tool theme='outline' />}
            loading={submittingDiagnostics}
            onClick={() => void handleRunDiagnostics()}
          >
            {t(`${BASE_KEY}.runDiagnostics`)}
          </Button>
          <Button icon={<Refresh theme='outline' />} onClick={() => void refreshAll()}>
            {t('common.refresh')}
          </Button>
          <Button type='primary' icon={<Plus theme='outline' />} onClick={() => setProjectModalVisible(true)}>
            {t(`${BASE_KEY}.newProject`)}
          </Button>
        </div>
      </div>

      <div className={styles.workspaceGrid}>
        <section className={styles.projectPanel}>
          <div className={styles.sectionHeader}>
            <h2>{t(`${BASE_KEY}.projectList`)}</h2>
            <Tag color='arcoblue'>{projects.length}</Tag>
          </div>
          {projectsLoading ? (
            <div className={styles.loadingState}>
              <Spin />
            </div>
          ) : projects.length === 0 ? (
            <div className={styles.emptyState}>
              <Empty description={t(`${BASE_KEY}.emptyTitle`)} />
              <p>{t(`${BASE_KEY}.emptyDescription`)}</p>
            </div>
          ) : (
            <Table
              rowKey='id'
              size='small'
              border={false}
              pagination={false}
              columns={projectColumns}
              data={projects}
              rowClassName={(project) =>
                classNames(styles.projectRow, project.id === selectedProjectId && styles.activeRow)
              }
              onRow={(project) => ({
                onClick: () => setSelectedProjectId(project.id),
              })}
            />
          )}
        </section>

        <section className={styles.detailPanel}>
          {selectedProject ? (
            <>
              <div className={styles.sectionHeader}>
                <div>
                  <h2>{selectedProject.project_name}</h2>
                  <p>{formatAgentGroup(selectedProject.active_agent_group)}</p>
                </div>
                <div className={styles.toolbarActions}>
                  <Button size='small' icon={<Search theme='outline' />} onClick={() => setSearchModalVisible(true)}>
                    {t(`${BASE_KEY}.searchProject`)}
                  </Button>
                  <Tag color={statusColor(selectedProject.status)}>
                    {t(`${BASE_KEY}.statusValues.${selectedProject.status}`)}
                  </Tag>
                </div>
              </div>

              <Descriptions
                className={styles.descriptions}
                data={detailData}
                column={{ xs: 1, sm: 2, md: 2, lg: 3 }}
                size='small'
                border
              />

              <div className={styles.agentStrip}>
                <span>{t(`${BASE_KEY}.recommendedAgents`)}</span>
                <div className={styles.agentTags}>
                  {AGENT_GROUPS.map((agentId) => (
                    <Tag key={agentId}>{formatAgentGroup(agentId)}</Tag>
                  ))}
                </div>
              </div>

              <Tabs defaultActiveTab='files' className={styles.tabs}>
                <Tabs.TabPane key='files' title={`${t(`${BASE_KEY}.files`)} (${files.length})`}>
                  <div className={styles.tabToolbar}>
                    <span>{t(`${BASE_KEY}.blockedSldasmHint`)}</span>
                    <Button size='small' icon={<Plus theme='outline' />} onClick={() => setFileModalVisible(true)}>
                      {t(`${BASE_KEY}.registerFile`)}
                    </Button>
                  </div>
                  <Table
                    rowKey='id'
                    size='small'
                    border={false}
                    pagination={false}
                    loading={filesLoading}
                    columns={fileColumns}
                    data={files}
                    scroll={{ x: true }}
                  />
                </Tabs.TabPane>
                <Tabs.TabPane key='tasks' title={`${t(`${BASE_KEY}.tasks`)} (${tasks.length})`}>
                  <div className={styles.tabToolbar}>
                    <span>{t(`${BASE_KEY}.taskStateHint`)}</span>
                    <div className={styles.toolbarActions}>
                      <Button size='small' onClick={() => setWorkflowModalVisible(true)}>
                        {t(`${BASE_KEY}.runWorkflow`)}
                      </Button>
                      <Button size='small' icon={<Plus theme='outline' />} onClick={() => setTaskModalVisible(true)}>
                        {t(`${BASE_KEY}.createTask`)}
                      </Button>
                    </div>
                  </div>
                  <Table
                    rowKey='id'
                    size='small'
                    border={false}
                    pagination={false}
                    loading={tasksLoading}
                    columns={taskColumns}
                    data={tasks}
                    scroll={{ x: true }}
                  />
                </Tabs.TabPane>
                <Tabs.TabPane
                  key='businessObjects'
                  title={`${t(`${BASE_KEY}.businessObjects`)} (${businessObjects.length})`}
                >
                  <div className={styles.tabToolbar}>
                    <span>{t(`${BASE_KEY}.businessObjectHint`)}</span>
                    <Button
                      size='small'
                      icon={<Plus theme='outline' />}
                      onClick={() => setBusinessObjectModalVisible(true)}
                    >
                      {t(`${BASE_KEY}.createBusinessObject`)}
                    </Button>
                  </div>
                  <Table
                    rowKey='id'
                    size='small'
                    border={false}
                    pagination={false}
                    loading={businessObjectsLoading}
                    columns={businessObjectColumns}
                    data={businessObjects}
                    scroll={{ x: true }}
                  />
                </Tabs.TabPane>
                <Tabs.TabPane
                  key='reports'
                  title={`${t(`${BASE_KEY}.reports`)} (${selectedProject.linked_reports.length})`}
                >
                  <div className={styles.tabToolbar}>
                    <span>{t(`${BASE_KEY}.deliveryHint`)}</span>
                    <Button
                      size='small'
                      icon={<Plus theme='outline' />}
                      onClick={() => {
                        setLastDeliveryPackage(undefined);
                        setDeliveryModalVisible(true);
                      }}
                    >
                      {t(`${BASE_KEY}.exportDeliveryPackage`)}
                    </Button>
                  </div>
                  {selectedProject.linked_reports.length === 0 ? (
                    <div className={styles.emptyState}>
                      <Empty description={t(`${BASE_KEY}.reportsEmpty`)} />
                    </div>
                  ) : (
                    <div className={styles.reportList}>
                      {selectedProject.linked_reports.map((reportPath) => (
                        <div key={reportPath} className={styles.reportItem}>
                          <span className={styles.secondaryText}>{reportPath}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Tabs.TabPane>
                <Tabs.TabPane key='evidence' title={`${t(`${BASE_KEY}.evidence`)} (${evidence.length})`}>
                  <div className={styles.tabToolbar}>
                    <span>{t(`${BASE_KEY}.evidenceHint`)}</span>
                    <Button size='small' icon={<Plus theme='outline' />} onClick={() => setEvidenceModalVisible(true)}>
                      {t(`${BASE_KEY}.addEvidence`)}
                    </Button>
                  </div>
                  <Table
                    rowKey='id'
                    size='small'
                    border={false}
                    pagination={false}
                    loading={evidenceLoading}
                    columns={evidenceColumns}
                    data={evidence}
                    scroll={{ x: true }}
                  />
                </Tabs.TabPane>
              </Tabs>
            </>
          ) : (
            <div className={styles.noSelection}>
              <Empty description={t(`${BASE_KEY}.noSelection`)} />
            </div>
          )}
        </section>
      </div>

      <Modal
        visible={projectModalVisible}
        title={t(`${BASE_KEY}.createProjectTitle`)}
        okText={t('common.create')}
        cancelText={t('common.cancel')}
        confirmLoading={submittingProject}
        onOk={() => void handleCreateProject()}
        onCancel={() => setProjectModalVisible(false)}
        unmountOnExit
      >
        <Form form={projectForm} layout='vertical' initialValues={{ active_agent_group: AGENT_GROUPS[0] }}>
          <Form.Item
            field='project_name'
            label={t(`${BASE_KEY}.projectName`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.projectNameRequired`) }]}
          >
            <Input placeholder={t(`${BASE_KEY}.projectNamePlaceholder`)} />
          </Form.Item>
          <div className={styles.formGrid}>
            <Form.Item field='customer' label={t(`${BASE_KEY}.customer`)}>
              <Input />
            </Form.Item>
            <Form.Item field='part_number' label={t(`${BASE_KEY}.partNumber`)}>
              <Input />
            </Form.Item>
            <Form.Item field='drawing_number' label={t(`${BASE_KEY}.drawingNumber`)}>
              <Input />
            </Form.Item>
            <Form.Item field='revision' label={t(`${BASE_KEY}.revision`)}>
              <Input />
            </Form.Item>
            <Form.Item field='material' label={t(`${BASE_KEY}.material`)}>
              <Input />
            </Form.Item>
            <Form.Item field='process_type' label={t(`${BASE_KEY}.processType`)}>
              <Select allowClear>
                {PROCESS_OPTIONS.map((option) => (
                  <Select.Option key={option} value={t(`${BASE_KEY}.processOptions.${option}`)}>
                    {t(`${BASE_KEY}.processOptions.${option}`)}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </div>
          <Form.Item field='active_agent_group' label={t(`${BASE_KEY}.activeAgentGroup`)}>
            <Select>
              {AGENT_GROUPS.map((agentId) => (
                <Select.Option key={agentId} value={agentId}>
                  {formatAgentGroup(agentId)}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        visible={fileModalVisible}
        title={t(`${BASE_KEY}.registerFile`)}
        okText={t('common.add')}
        cancelText={t('common.cancel')}
        confirmLoading={submittingFile}
        onOk={() => void handleRegisterFile()}
        onCancel={() => setFileModalVisible(false)}
        unmountOnExit
      >
        <Form form={fileForm} layout='vertical' initialValues={{ source: 'user' }}>
          <Form.Item
            field='file_path'
            label={t(`${BASE_KEY}.filePath`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.filePathRequired`) }]}
          >
            <Input placeholder={t(`${BASE_KEY}.filePathPlaceholder`)} />
          </Form.Item>
          <Form.Item field='source' label={t(`${BASE_KEY}.fileSource`)}>
            <Input />
          </Form.Item>
          <Form.Item field='origin_task_id' label={t(`${BASE_KEY}.originTaskId`)}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        visible={taskModalVisible}
        title={t(`${BASE_KEY}.createTask`)}
        okText={t('common.create')}
        cancelText={t('common.cancel')}
        confirmLoading={submittingTask}
        onOk={() => void handleCreateTask()}
        onCancel={() => setTaskModalVisible(false)}
        unmountOnExit
      >
        <Form form={taskForm} layout='vertical'>
          <Form.Item
            field='task_type'
            label={t(`${BASE_KEY}.taskType`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.taskTypeRequired`) }]}
          >
            <Select>
              {TASK_TYPES.map((taskType) => (
                <Select.Option key={taskType} value={taskType}>
                  {taskType}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        visible={businessObjectModalVisible}
        title={t(`${BASE_KEY}.createBusinessObject`)}
        okText={t('common.create')}
        cancelText={t('common.cancel')}
        confirmLoading={submittingBusinessObject}
        onOk={() => void handleCreateBusinessObject()}
        onCancel={() => setBusinessObjectModalVisible(false)}
        unmountOnExit
        style={{ width: 760 }}
      >
        <Form
          form={businessObjectForm}
          layout='vertical'
          initialValues={{ object_type: 'inquiry', payload_json: '{}' }}
        >
          <div className={styles.formGrid}>
            <Form.Item
              field='object_type'
              label={t(`${BASE_KEY}.businessObjectType`)}
              rules={[{ required: true, message: t(`${BASE_KEY}.objectTypeRequired`) }]}
            >
              <Select>
                {BUSINESS_OBJECT_TYPES.map((objectType) => (
                  <Select.Option key={objectType} value={objectType}>
                    {t(`${BASE_KEY}.businessObjectTypes.${objectType}`)}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item field='status' label={t(`${BASE_KEY}.businessObjectStatus`)}>
              <Input placeholder={t(`${BASE_KEY}.businessObjectStatusPlaceholder`)} />
            </Form.Item>
          </div>
          <div className={styles.formGrid}>
            <Form.Item field='assistant_id' label={t(`${BASE_KEY}.businessObjectAssistant`)}>
              <Select allowClear>
                {AGENT_GROUPS.map((agentId) => (
                  <Select.Option key={agentId} value={agentId}>
                    {formatAgentGroup(agentId)}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item field='source_task_id' label={t(`${BASE_KEY}.sourceTaskId`)}>
              <Select allowClear>
                {tasks.map((task) => (
                  <Select.Option key={task.id} value={task.id}>
                    {task.task_type}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </div>
          <Form.Item
            field='payload_json'
            label={t(`${BASE_KEY}.businessObjectPayload`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.businessObjectPayloadRequired`) }]}
          >
            <Input.TextArea
              autoSize={{ minRows: 8, maxRows: 12 }}
              placeholder={t(`${BASE_KEY}.businessObjectPayloadPlaceholder`)}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        visible={workflowModalVisible}
        title={t(`${BASE_KEY}.runWorkflow`)}
        okText={t(`${BASE_KEY}.runPreflight`)}
        cancelText={t('common.cancel')}
        confirmLoading={submittingWorkflow}
        onOk={() => void handleRunWorkflow()}
        onCancel={() => setWorkflowModalVisible(false)}
        unmountOnExit
      >
        <Form
          form={workflowForm}
          layout='vertical'
          initialValues={{ workflow_type: 'CAD_REVIEW', parameters_json: '{}' }}
        >
          <Form.Item
            field='workflow_type'
            label={t(`${BASE_KEY}.workflowType`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.workflowTypeRequired`) }]}
          >
            <Select>
              {WORKFLOW_TYPES.map((workflowType) => (
                <Select.Option key={workflowType} value={workflowType}>
                  {t(`${BASE_KEY}.workflowTypes.${workflowType}`)}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item field='input_file_ids' label={t(`${BASE_KEY}.workflowInputFiles`)}>
            <Select mode='multiple' allowClear placeholder={t(`${BASE_KEY}.workflowInputFilesPlaceholder`)}>
              {files.map((file) => (
                <Select.Option key={file.id} value={file.id}>
                  {file.file_name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item field='requirement_text' label={t(`${BASE_KEY}.workflowRequirement`)}>
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 5 }} />
          </Form.Item>
          <Form.Item field='parameters_json' label={t(`${BASE_KEY}.workflowParameters`)}>
            <Input.TextArea
              autoSize={{ minRows: 5, maxRows: 8 }}
              placeholder={t(`${BASE_KEY}.workflowParametersPlaceholder`)}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        visible={searchModalVisible}
        title={t(`${BASE_KEY}.searchProject`)}
        okText={t(`${BASE_KEY}.runSearch`)}
        cancelText={t('common.cancel')}
        confirmLoading={submittingSearch}
        onOk={() => void handleSearchProject()}
        onCancel={() => setSearchModalVisible(false)}
        unmountOnExit
        style={{ width: 860 }}
      >
        <Form
          form={searchForm}
          layout='vertical'
          initialValues={{ source_types: ['file', 'task', 'evidence', 'business_object'], limit: 20 }}
        >
          <Form.Item
            field='query'
            label={t(`${BASE_KEY}.searchQuery`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.searchQueryRequired`) }]}
          >
            <Input placeholder={t(`${BASE_KEY}.searchQueryPlaceholder`)} />
          </Form.Item>
          <div className={styles.formGrid}>
            <Form.Item field='source_types' label={t(`${BASE_KEY}.searchSourceType`)}>
              <Select mode='multiple' allowClear>
                {['project', 'file', 'task', 'evidence', 'business_object'].map((sourceType) => (
                  <Select.Option key={sourceType} value={sourceType}>
                    {t(`${BASE_KEY}.searchSources.${sourceType}`)}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item field='limit' label={t(`${BASE_KEY}.searchLimit`)}>
              <Input type='number' />
            </Form.Item>
          </div>
        </Form>
        {searchBlockers.length > 0 ? (
          <div className={styles.searchBlockers}>
            {searchBlockers.map((blocker) => (
              <Tag key={`${blocker.code}-${blocker.source_id ?? blocker.file_path ?? blocker.message}`} color='orange'>
                {blocker.code}
              </Tag>
            ))}
          </div>
        ) : null}
        <Table
          rowKey={(result) => `${result.source_type}-${result.source_id}-${result.title}-${result.snippet}`}
          size='small'
          border={false}
          pagination={false}
          columns={searchResultColumns}
          data={searchResults}
          scroll={{ x: true, y: 320 }}
        />
      </Modal>

      <Modal
        visible={deliveryModalVisible}
        title={t(`${BASE_KEY}.exportDeliveryPackage`)}
        okText={t(`${BASE_KEY}.createDeliveryPackage`)}
        cancelText={t('common.cancel')}
        confirmLoading={submittingDelivery}
        onOk={() => void handleCreateDeliveryPackage()}
        onCancel={() => setDeliveryModalVisible(false)}
        unmountOnExit
        style={{ width: 720 }}
      >
        <Form
          form={deliveryForm}
          layout='vertical'
          initialValues={{ include_project_files: true, include_evidence_files: true }}
        >
          <Form.Item
            field='output_dir'
            label={t(`${BASE_KEY}.deliveryOutputDir`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.deliveryOutputDirRequired`) }]}
          >
            <Input placeholder={t(`${BASE_KEY}.deliveryOutputDirPlaceholder`)} />
          </Form.Item>
          <div className={styles.formGrid}>
            <Form.Item field='include_project_files' triggerPropName='checked'>
              <Checkbox>{t(`${BASE_KEY}.includeProjectFiles`)}</Checkbox>
            </Form.Item>
            <Form.Item field='include_evidence_files' triggerPropName='checked'>
              <Checkbox>{t(`${BASE_KEY}.includeEvidenceFiles`)}</Checkbox>
            </Form.Item>
          </div>
        </Form>
        {lastDeliveryPackage ? (
          <div className={styles.deliveryResult}>
            <span>{t(`${BASE_KEY}.deliveryPackageDir`)}</span>
            <span className={styles.secondaryText}>{lastDeliveryPackage.package_dir}</span>
            <span>{t(`${BASE_KEY}.deliveryCopiedFiles`)}</span>
            <Tag color='arcoblue'>{lastDeliveryPackage.copied_files.length}</Tag>
          </div>
        ) : null}
      </Modal>

      <Modal
        visible={diagnosticsModalVisible}
        title={t(`${BASE_KEY}.diagnosticsTitle`)}
        footer={
          <Button
            type='primary'
            icon={<CheckCorrect theme='outline' />}
            onClick={() => setDiagnosticsModalVisible(false)}
          >
            {t('common.confirm')}
          </Button>
        }
        onCancel={() => setDiagnosticsModalVisible(false)}
        unmountOnExit
        style={{ width: 900 }}
      >
        {diagnostics ? (
          <>
            <div className={styles.diagnosticsSummary}>
              <span>{t(`${BASE_KEY}.diagnosticsPlatform`)}</span>
              <Tag>{diagnostics.platform}</Tag>
              <span>{t(`${BASE_KEY}.status`)}</span>
              <Tag color={statusColor(diagnostics.status)}>
                {t(`${BASE_KEY}.diagnosticsStatus.${diagnostics.status}`)}
              </Tag>
              <span>{t(`${BASE_KEY}.updatedAt`)}</span>
              <span className={styles.secondaryText}>{formatTime(diagnostics.checked_at)}</span>
            </div>
            <Table
              rowKey='id'
              size='small'
              border={false}
              pagination={false}
              columns={diagnosticsColumns}
              data={diagnostics.checks}
              scroll={{ x: true, y: 360 }}
            />
          </>
        ) : (
          <div className={styles.emptyState}>
            <Empty description={t(`${BASE_KEY}.diagnosticsEmpty`)} />
          </div>
        )}
      </Modal>

      <Modal
        visible={evidenceModalVisible}
        title={t(`${BASE_KEY}.addEvidence`)}
        okText={t('common.add')}
        cancelText={t('common.cancel')}
        confirmLoading={submittingEvidence}
        onOk={() => void handleCreateEvidence()}
        onCancel={() => setEvidenceModalVisible(false)}
        unmountOnExit
      >
        <Form form={evidenceForm} layout='vertical' initialValues={{ validation_status: 'pending' }}>
          <Form.Item
            field='type'
            label={t(`${BASE_KEY}.evidenceType`)}
            rules={[{ required: true, message: t(`${BASE_KEY}.evidenceTypeRequired`) }]}
          >
            <Input />
          </Form.Item>
          <Form.Item field='task_id' label={t(`${BASE_KEY}.taskId`)}>
            <Select allowClear>
              {tasks.map((task) => (
                <Select.Option key={task.id} value={task.id}>
                  {task.task_type}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <div className={styles.formGrid}>
            <Form.Item field='source_tool' label={t(`${BASE_KEY}.sourceTool`)}>
              <Input />
            </Form.Item>
            <Form.Item field='source_skill' label={t(`${BASE_KEY}.sourceSkill`)}>
              <Input />
            </Form.Item>
          </div>
          <Form.Item field='file_path' label={t(`${BASE_KEY}.filePath`)}>
            <Input placeholder={t(`${BASE_KEY}.evidenceFilePathPlaceholder`)} />
          </Form.Item>
          <Form.Item field='validation_status' label={t(`${BASE_KEY}.fileValidation`)}>
            <Select>
              {VALIDATION_STATUSES.map((status) => (
                <Select.Option key={status} value={status}>
                  {t(`${BASE_KEY}.validationStatus.${status}`)}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ManufacturingWorkspace;
