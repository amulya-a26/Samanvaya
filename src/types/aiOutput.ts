// Shared TypeScript data contract for BriefReady.
// AIOutput = what Ankitha's AI module returns (agreed contract, section 3 of the plan).
// AnalyzeResponse = what Amulya's API route returns to Shailendra's frontend.
// Any change here must be discussed by all three members before merging.

export interface ConfirmedFinding {
  requirement: string;
  evidence: string; // exact quotation from the original request
}

export interface UnclearFinding {
  requirement: string;
  evidence: string; // exact quotation from the original request
  reason: string; // why it needs clarification
}

export interface ProjectRecommendation {
  title: string;
  description: string;
  priority: Priority;
  category: string;
}

export interface ProjectRisk {
  title: string;
  description: string;
  impact: Priority;
  likelihood: Priority;
  mitigation: string;
}

export interface ProjectTask {
  title: string;
  description: string;
  phase: string;
  priority: Priority;
  dependsOn: string[];
}

export interface IndustryConsideration {
  title: string;
  description: string;
}

export interface AIOutput {
  confirmed: ConfirmedFinding[];
  unclear: UnclearFinding[];
  missing: string[];
  questions: string[];
  projectSummary?: string;
  projectCategory?: string;
  recommendations?: ProjectRecommendation[];
  risks?: ProjectRisk[];
  tasks?: ProjectTask[];
  industryConsiderations?: IndustryConsideration[];
}

// ---------- Backend output (proposed field names, to be agreed) ----------

export type Priority = "high" | "medium" | "low";

export interface PrioritizedQuestion {
  question: string;
  priority: Priority;
  relatedTo: string; // the missing field or unclear requirement it resolves
}

export interface BriefField {
  label: string;
  value: string; // confirmed value, or "To be confirmed"
  confirmed: boolean;
  evidence?: string;
}

export interface ProjectBrief {
  title: string;
  fields: BriefField[];
  deliverables: string[]; // confirmed deliverables only
  openItems: string[]; // unclear + missing, shown as "To be confirmed"
  text: string; // plain-text version for the editable box / copy button
}

export interface ChecklistItem {
  id: string;
  deliverable: string;
  evidence: string;
  done: boolean;
}

export interface RemovedFinding {
  requirement: string;
  evidence: string;
  originalCategory: "confirmed" | "unclear";
  action: "removed" | "downgraded_to_unclear" | "moved_to_missing";
  reason: string;
}

export interface ValidationReport {
  checkedFindings: number;
  verifiedFindings: number;
  changes: RemovedFinding[];
}

export interface AnalyzeSuccessResponse {
  success: true;
  source: "ai";
  notice: string | null;
  originalRequest: string;
  analysis: AIOutput; // validated + gap-checked analysis
  prioritizedQuestions: PrioritizedQuestion[];
  brief: ProjectBrief;
  checklist: ChecklistItem[];
  validation: ValidationReport;
  generatedAt: string;
}

export type ErrorCode =
  | "INVALID_JSON"
  | "INVALID_INPUT"
  | "TOO_SHORT"
  | "TOO_LONG"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "INTERNAL_ERROR"
  | "AI_UNAVAILABLE"
  | "RATE_LIMITED";

export interface AnalyzeErrorResponse {
  success: false;
  error: { code: ErrorCode; message: string };
}

export type AnalyzeResponse = AnalyzeSuccessResponse | AnalyzeErrorResponse;

export const TO_BE_CONFIRMED = "To be confirmed";
