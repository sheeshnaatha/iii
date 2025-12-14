export interface RiskRecord {
  id: string;
  data: Record<string, any>; // The raw row data from Excel/CSV
  riskScore: number | null; // 0-100
  riskReason: string | null;
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface AnalysisResult {
  recordId: string;
  score: number;
  reason: string;
}
