export type ZoneId =
  | 'overview'
  | 'raw_warehouse'
  | 'dept_1'
  | 'dept_2'
  | 'wip_warehouse'
  | 'dept_3'
  | 'finished_warehouse';

export type FlowStageId =
  | 'all'
  | 'flow_receiving'
  | 'flow_issuance'
  | 'flow_transfer'
  | 'flow_completion'
  | 'flow_shipping';

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory';

export type InteractionMode = 'explore' | 'audit';

export interface ZoneInfo {
  id: Exclude<ZoneId, 'overview'>;
  code: string;
  title: string;
  subtitle: string;
  functionDesc: string;
  visualFeatures: string[];
  materialsHandled: string[];
  auditControls: string[];
  keyDocuments: string[];
  accentHex: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  zoom: number;
}

export interface FlowStage {
  id: Exclude<FlowStageId, 'all'>;
  stepNumber: number;
  title: string;
  routeLabel: string;
  sourceZone: string;
  targetZone: string;
  documents: string[];
  auditFocus: string;
  testType: 'Test of Controls' | 'Substantive Test' | 'Dual-Purpose Test';
  accentHex: string;
}

export interface DocumentRow {
  label: string;
  docValue: string;
  physicalOrRefValue: string;
  highlightMismatch?: boolean;
}

export interface AuditChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  explanation: string;
}

export interface AuditCase {
  id: string;
  caseNumber: number;
  zoneId: Exclude<ZoneId, 'overview'>;
  flowId: Exclude<FlowStageId, 'all'>;
  title: string;
  auditType: 'Test of Controls' | 'Substantive Test';
  scenario: string;
  visualClue3D: string;
  documentTitle: string;
  documentCode: string;
  rows: DocumentRow[];
  question: string;
  choices: AuditChoice[];
  points: number;
}

export interface AuditResultRecord {
  caseId: string;
  caseNumber: number;
  title: string;
  selectedChoiceId: string;
  isCorrect: boolean;
  pointsEarned: number;
}
