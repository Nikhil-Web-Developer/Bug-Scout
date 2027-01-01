export type StaticSeverity = "critical" | "warning" | "info";

export type StaticFinding = {
  ruleId: string;
  category: string;
  severity: StaticSeverity;
  line: number;
  column: number;
  message: string;
};

export type StaticAnalysisResult = {
  summary: string;
  findings: StaticFinding[];
};
