# Review API contract

`POST /api/review` accepts a single source unit per request. Upload clients send
the file contents as `source.code`; file parsing and multi-file orchestration can
be added without changing the review result shape.

## Request

```json
{
  "source": {
    "type": "paste",
    "language": "typescript",
    "code": "const value = 1;"
  },
  "options": { "includeDocumentation": true }
}
```

`source.type` is `paste` or `upload`. `language` is a short language identifier
(`JavaScript`, `TypeScript`, `Python`, `SQL`, `HTML`, or `CSS`). For uploads,
the filename is optional and lets the analyzer distinguish HTML from CSS when
older clients send the combined `HTML/CSS` label.
`code` is non-empty and capped at 200,000 characters. `filePath` is optional.
The endpoint requires a Clerk-authenticated session.

## Successful response

```json
{
  "reviewId": "uuid",
  "status": "completed",
  "stage1": {
    "summary": "Static analysis summary",
    "findings": [
      {
        "ruleId": "js/no-unused-vars",
        "category": "unused-variable",
        "severity": "warning",
        "line": 1,
        "column": 7,
        "message": "'value' is declared but never used."
      }
    ],
    "issues": [
      {
        "severity": "warning",
        "category": "unused-variable",
        "title": "Unused variable",
        "description": "The declared value is never read.",
        "location": { "filePath": null, "lineStart": 1, "lineEnd": 1 },
        "suggestion": "Remove the declaration or use the value."
      }
    ]
  },
  "stage2": {
    "status": "completed",
    "error": null,
    "summary": "AI review summary",
    "complexity": {
      "level": "low",
      "time": "O(n)",
      "space": "O(1) auxiliary",
      "cyclomatic": "Low"
    },
    "explanation": "A concise explanation of the code.",
    "documentation": "Generated documentation, or an empty string.",
    "issues": [
      {
        "category": "bug",
        "severity": "warning",
        "line": 1,
        "title": "Potential edge case",
        "description": "The input is not checked before use.",
        "suggestion": "Validate the input before continuing.",
        "refactoredSnippet": "if (!input) return;"
      }
    ],
    "refactoredCode": "const value = 1;"
  }
}
```

Stage 1 `findings` use normalized `ruleId`, `category`, `severity`, `line`,
`column`, and `message` fields. The `issues` field remains for compatibility with
the original review contract. Stage 2 returns a status, optional error,
complexity notes, explanation, recommendations, documentation, and a complete
refactored source. If Gemini is unavailable, `stage2.status` and `stage2.error`
describe the failure while Stage 1 is still returned. Both stages return an
`issues` array. Severity is `critical`, `warning`,
or `info`; line numbers are one-based and nullable. Stage 1 covers static
analysis. Stage 2 covers bugs, maintainability, complexity, naming, performance,
explanation, documentation, and refactoring recommendations. The Gemini adapter
must validate model output against this schema before returning it.

## Errors

```json
{ "error": { "code": "INVALID_REQUEST", "message": "Provide source type, language, and non-empty code." } }
```

Use `400` for invalid input, `401` for missing authentication, `413` for request
limits, and `500` for review processing failures. The route caps the JSON request
at 1 MB and source code at 200,000 characters.

Stage 2 calls Gemini's `v1beta/models/{model}:generateContent` endpoint with
`generationConfig.responseMimeType: "application/json"` and
`generationConfig.responseJsonSchema`. The server validates the returned
candidate text with the same Zod schema before returning it. Provider errors,
request timeouts, and schema failures are logged with their error message;
submitted code and API keys are not logged.
