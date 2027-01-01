export type Severity = "critical" | "warning" | "info";

export type ReviewIssue = {
  severity: Severity;
  category: string;
  title: string;
  description: string;
  location: { filePath: string | null; lineStart: number | null; lineEnd: number | null };
  suggestion: string | null;
};

export type ReviewRequest = {
  source: { type: "paste" | "upload"; language: string; code: string; filePath?: string };
  options?: { includeDocumentation?: boolean };
};

export type ReviewResponse = {
  reviewId: string;
  status: "completed";
  stage1: {
    summary: string;
    findings: Array<{
      ruleId: string;
      category: string;
      severity: Severity;
      line: number;
      column: number;
      message: string;
    }>;
    issues: ReviewIssue[];
  };
  stage2: {
    status: "completed" | "not_configured" | "timeout" | "provider_error" | "invalid_output";
    error: string | null;
    summary: string;
    complexity: {
      level: "low" | "moderate" | "high" | "unknown";
      time: string;
      space: string;
      cyclomatic: string;
    };
    explanation: string;
    documentation: string;
    issues: Array<{
      category: string;
      severity: Severity;
      line: number | null;
      title: string;
      description: string;
      suggestion: string;
      refactoredSnippet: string;
    }>;
    refactoredCode: string;
  };
};
