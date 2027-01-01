import { z } from "zod";

export const aiIssueSchema = z.object({
  category: z.enum(["bug", "code-smell", "naming", "performance", "security", "documentation", "complexity", "style", "other"]),
  severity: z.enum(["critical", "warning", "info"]),
  line: z.number().int().min(1).nullable(),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(1200),
  suggestion: z.string().min(1).max(1200),
  refactoredSnippet: z.string().max(8000),
}).strict();

export const aiReviewSchema = z.object({
  summary: z.string().min(1).max(500).refine((value) => value.split(/\r?\n/).length <= 2, "Summary must fit in one or two lines."),
  complexity: z.object({
    level: z.enum(["low", "moderate", "high"]),
    time: z.string().min(1).max(160),
    space: z.string().min(1).max(160),
    cyclomatic: z.string().min(1).max(160),
  }).strict(),
  explanation: z.string().min(1).max(1600),
  documentation: z.string().max(3000),
  issues: z.array(aiIssueSchema).max(40),
  refactoredCode: z.string().max(200_000),
}).strict();

export type AIReview = z.infer<typeof aiReviewSchema>;
export type AIReviewIssue = z.infer<typeof aiIssueSchema>;

export const geminiResponseSchema = {
  type: "object",
  properties: {
    summary: { type: "string", description: "A concise one or two line technical overview." },
    complexity: {
      type: "object",
      properties: {
        level: { type: "string", enum: ["low", "moderate", "high"] },
        time: { type: "string", description: "Estimated time complexity, or not applicable." },
        space: { type: "string", description: "Estimated auxiliary space complexity, or not applicable." },
        cyclomatic: { type: "string", description: "Brief cyclomatic complexity note, or not applicable." },
      },
      required: ["level", "time", "space", "cyclomatic"],
    },
    explanation: { type: "string", description: "A brief, clear explanation of the code." },
    documentation: { type: "string", description: "Concise generated documentation for the main public behavior; empty when not useful." },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string", enum: ["bug", "code-smell", "naming", "performance", "security", "documentation", "complexity", "style", "other"] },
          severity: { type: "string", enum: ["critical", "warning", "info"] },
          line: { anyOf: [{ type: "integer", minimum: 1 }, { type: "null" }] },
          title: { type: "string" },
          description: { type: "string" },
          suggestion: { type: "string" },
          refactoredSnippet: { type: "string", description: "A focused replacement snippet, or empty when no direct code change applies." },
        },
        required: ["category", "severity", "line", "title", "description", "suggestion", "refactoredSnippet"],
      },
    },
    refactoredCode: { type: "string", description: "A complete improved version of the submitted source, preserving its intended behavior." },
  },
  required: ["summary", "complexity", "explanation", "documentation", "issues", "refactoredCode"],
} as const;
