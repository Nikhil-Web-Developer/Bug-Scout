import type { StaticAnalysisResult, StaticFinding, StaticSeverity } from "./types";

const MAX_SOURCE_LENGTH = 200_000;
const MAX_FINDINGS = 250;
const ANALYSIS_BUDGET_MS = 750;

type Context = { source: string; lines: string[]; findings: StaticFinding[]; deadline: number };

function locationAt(source: string, index: number) {
  const before = source.slice(0, index);
  const line = (before.match(/\n/g)?.length ?? 0) + 1;
  const lastBreak = before.lastIndexOf("\n");
  return { line, column: index - lastBreak };
}

function add(context: Context, ruleId: string, category: string, severity: StaticSeverity, index: number, message: string) {
  if (context.findings.length >= MAX_FINDINGS || Date.now() > context.deadline) return;
  const location = locationAt(context.source, Math.max(0, Math.min(index, context.source.length)));
  context.findings.push({ ruleId, category, severity, ...location, message });
}

function checkBudget(context: Context) {
  if (Date.now() > context.deadline) throw new Error("Static analysis time budget exceeded");
}

function commonChecks(context: Context) {
  let offset = 0;
  for (let index = 0; index < context.lines.length; index += 1) {
    checkBudget(context);
    const line = context.lines[index];
    if (/[\t ]+$/.test(line)) {
      add(context, "format/trailing-whitespace", "formatting", "info", offset + line.search(/[\t ]+$/), "Remove trailing whitespace.");
    }
    if (line.length > 120) {
      add(context, "format/max-line-length", "formatting", "info", offset + 120, "Line exceeds the 120 character style limit.");
    }
    offset += line.length + 1;
  }
  if (context.source.length > 0 && !context.source.endsWith("\n")) {
    add(context, "format/final-newline", "formatting", "info", context.source.length, "Add a final newline.");
  }
}

function scanDelimiters(context: Context, language: string) {
  const stack: Array<{ char: string; index: number }> = [];
  let quote = "";
  let quoteStart = -1;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  let triple = false;
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const jsLike = ["javascript", "typescript"].includes(language);
  const python = language === "python";
  const sql = language === "sql";
  let regexProbeBudget = 20_000;

  scan: for (let i = 0; i < context.source.length; i += 1) {
    if ((i & 2047) === 0) checkBudget(context);
    const char = context.source[i];
    const next = context.source[i + 1];
    if (lineComment) { if (char === "\n") lineComment = false; else continue; }
    if (blockComment) { if (char === "*" && next === "/") { blockComment = false; i += 1; } continue; }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === "\\") { escaped = true; continue; }
      if (triple && context.source.slice(i, i + 3) === quote.repeat(3)) { quote = ""; triple = false; i += 2; continue; }
      if (!triple && char === quote) { quote = ""; continue; }
      continue;
    }
    if ((jsLike || python) && char === "/" && next === "/" && jsLike) { lineComment = true; i += 1; continue; }
    if (python && char === "#") { lineComment = true; continue; }
    if ((python || sql) && char === "-" && next === "-") { lineComment = true; i += 1; continue; }
    if (char === "/" && next === "*") { blockComment = true; i += 1; continue; }
    if (jsLike && char === "/") {
      const before = context.source.slice(Math.max(0, i - 32), i).trimEnd();
      const priorChar = before.slice(-1);
      const regexStart = !before || /[([{,:;=!?&|+*%^~<>-]/.test(priorChar) || /\b(?:return|case|throw|delete|void|typeof|yield|await)$/.test(before);
      if (regexStart) {
        let inClass = false;
        let closed = false;
        let j = i + 1;
        for (; j < context.source.length && context.source[j] !== "\n" && regexProbeBudget > 0; j += 1, regexProbeBudget -= 1) {
          if (context.source[j] === "\\") { j += 1; continue; }
          if (context.source[j] === "[") inClass = true;
          else if (context.source[j] === "]") inClass = false;
          else if (context.source[j] === "/" && !inClass) { i = j; closed = true; break; }
        }
        if (regexProbeBudget <= 0) {
          add(context, "analysis/regex-scan-limit", "analysis", "info", i, "Regular expression syntax checks stopped at the scan limit.");
          break scan;
        }
        if (!closed) add(context, "syntax/unterminated-regex", "syntax", "critical", i, "Regular expression literal is not closed.");
        continue;
      }
    }
    if (python && (char === "'" || char === '"') && context.source.slice(i, i + 3) === char.repeat(3)) {
      quote = char; quoteStart = i; triple = true; i += 2; continue;
    }
    if (char === "'" || char === '"' || (jsLike && char === "`")) { quote = char; quoteStart = i; continue; }
    if (char === "(" || char === "[" || char === "{") { stack.push({ char, index: i }); continue; }
    if (char in pairs) {
      const last = stack.pop();
      if (!last || last.char !== pairs[char]) {
        add(context, "syntax/unmatched-delimiter", "syntax", "critical", i, `Unexpected closing delimiter '${char}'.`);
      }
    }
  }
  if (quote && !triple) add(context, "syntax/unterminated-string", "syntax", "critical", quoteStart, "String literal is not closed.");
  if (triple) add(context, "syntax/unterminated-string", "syntax", "critical", quoteStart, "Triple-quoted string is not closed.");
  if (blockComment) add(context, "syntax/unterminated-comment", "syntax", "critical", context.source.lastIndexOf("/*"), "Block comment is not closed.");
  for (const open of stack) add(context, "syntax/unclosed-delimiter", "syntax", "critical", open.index, `Opening delimiter '${open.char}' is not closed.`);
}

function maskCommentsAndStrings(source: string, language: string) {
  const chars = source.split("");
  const jsLike = language === "javascript" || language === "typescript";
  let quote = "";
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = 0; i < chars.length; i += 1) {
    const char = chars[i];
    const next = chars[i + 1];
    if (lineComment) { if (char === "\n") lineComment = false; else chars[i] = " "; continue; }
    if (blockComment) {
      if (char === "*" && next === "/") { chars[i] = chars[i + 1] = " "; i += 1; blockComment = false; }
      else if (char !== "\n") chars[i] = " ";
      continue;
    }
    if (quote) {
      if (char !== "\n") chars[i] = " ";
      if (escaped) { escaped = false; continue; }
      if (char === "\\") { escaped = true; continue; }
      if (char === quote) quote = "";
      continue;
    }
    if (jsLike && char === "/" && next === "/") { chars[i] = chars[i + 1] = " "; i += 1; lineComment = true; continue; }
    if (language === "python" && char === "#") { chars[i] = " "; lineComment = true; continue; }
    if ((language === "python" || language === "sql") && char === "-" && next === "-") { chars[i] = chars[i + 1] = " "; i += 1; lineComment = true; continue; }
    if (char === "/" && next === "*") { chars[i] = chars[i + 1] = " "; i += 1; blockComment = true; continue; }
    if (char === "'" || char === '"' || (jsLike && char === "`")) { quote = char; chars[i] = " "; }
  }
  return chars.join("");
}

function regexChecks(context: Context, source: string, rules: Array<{ pattern: RegExp; id: string; category: string; severity: StaticSeverity; message: string }>) {
  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(source)) !== null) {
      checkBudget(context);
      add(context, rule.id, rule.category, rule.severity, match.index, rule.message);
      if (!rule.pattern.global) break;
    }
  }
}

function countIdentifiers(context: Context, source: string, pattern: RegExp) {
  const counts = new Map<string, number>();
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source)) !== null) {
    checkBudget(context);
    counts.set(match[0], (counts.get(match[0]) ?? 0) + 1);
  }
  return counts;
}

function analyzeJs(context: Context) {
  const masked = maskCommentsAndStrings(context.source, "javascript");
  scanDelimiters(context, "javascript");
  regexChecks(context, masked, [
    { pattern: /\bdebugger\s*;?/g, id: "js/no-debugger", category: "standards", severity: "warning", message: "Remove the debugger statement before shipping." },
    { pattern: /\bvar\s+/g, id: "js/no-var", category: "standards", severity: "warning", message: "Prefer 'let' or 'const' over 'var'." },
    { pattern: /(^|[^=!])==(?!=)/g, id: "js/strict-equality", category: "standards", severity: "info", message: "Use strict equality ('===') unless coercion is intentional." },
    { pattern: /\bJSON\.parse\s*\(/g, id: "runtime/unvalidated-json-parse", category: "runtime", severity: "info", message: "JSON.parse throws on invalid input; validate the input or handle parse errors." },
    { pattern: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g, id: "runtime/empty-catch", category: "runtime", severity: "warning", message: "An empty catch block suppresses failures; handle or record the error." },
  ]);
  regexChecks(context, context.source, [
    { pattern: /\b(?:eval\s*\(|new\s+Function\s*\()/g, id: "security/dynamic-code", category: "security", severity: "critical", message: "Dynamic code execution can run untrusted input." },
    { pattern: /\b(?:innerHTML|outerHTML)\s*=/g, id: "security/dom-injection", category: "security", severity: "warning", message: "Assigning HTML directly can introduce script injection." },
    { pattern: /\bdocument\.write\s*\(/g, id: "security/document-write", category: "security", severity: "warning", message: "document.write can replace the document and create injection risks." },
    { pattern: /\b(?:api[_-]?key|secret|password)\s*[:=]\s*['"][^'"]{8,}['"]/gi, id: "security/hardcoded-secret", category: "security", severity: "critical", message: "Possible hard-coded credential; move secrets to a secure environment store." },
  ]);
  const declarations = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/g;
  const identifierCounts = countIdentifiers(context, masked, /[A-Za-z_$][\w$]*/g);
  let declaration: RegExpExecArray | null;
  while ((declaration = declarations.exec(masked)) !== null) {
    const name = declaration[1];
    const uses = identifierCounts.get(name) ?? 0;
    if (uses <= 1) add(context, "js/no-unused-vars", "unused-variable", "warning", declaration.index, ` '${name}' is declared but never used.`.trimStart());
  }
  regexChecks(context, masked, [
    { pattern: /\b(?:const|let|var)\s*(?:=|;|$)/gm, id: "syntax/missing-binding", category: "syntax", severity: "critical", message: "Variable declaration is missing a binding name." },
  ]);
}

function analyzePython(context: Context) {
  const masked = maskCommentsAndStrings(context.source, "python");
  scanDelimiters(context, "python");
  regexChecks(context, masked, [
    { pattern: /\bexcept\s*:/g, id: "python/bare-except", category: "standards", severity: "warning", message: "Catch a specific exception type instead of all exceptions." },
  ]);
  regexChecks(context, context.source, [
    { pattern: /\b(?:eval|exec)\s*\(/g, id: "security/dynamic-code", category: "security", severity: "critical", message: "Dynamic code execution can run untrusted input." },
    { pattern: /\bshell\s*=\s*True\b/g, id: "security/shell-true", category: "security", severity: "warning", message: "Avoid shell=True with input that may contain untrusted data." },
    { pattern: /\bpickle\.loads?\s*\(/g, id: "security/unsafe-pickle", category: "security", severity: "critical", message: "Unpickling untrusted data can execute arbitrary code." },
    { pattern: /\b(?:api[_-]?key|secret|password)\s*=\s*['"][^'"]{8,}['"]/gi, id: "security/hardcoded-secret", category: "security", severity: "critical", message: "Possible hard-coded credential; move secrets to a secure environment store." },
  ]);
  let offset = 0;
  const assignments = /^\s*([A-Za-z_]\w*)\s*=(?!=)/gm;
  const identifierCounts = countIdentifiers(context, masked, /[A-Za-z_]\w*/g);
  let assignment: RegExpExecArray | null;
  while ((assignment = assignments.exec(masked)) !== null) {
    const name = assignment[1];
    const occurrences = identifierCounts.get(name) ?? 0;
    if (occurrences <= 1) add(context, "python/no-unused-variable", "unused-variable", "warning", assignment.index, `'${name}' is assigned but never used.`);
  }
  regexChecks(context, masked, [
    { pattern: /^\s*(?:if|elif|else|for|while|def|class|try|except|finally|with)\b[^\n:]*$/gm, id: "python/missing-colon", category: "syntax", severity: "critical", message: "Python compound statement is missing a trailing colon." },
  ]);
  for (let i = 0; i < context.lines.length; i += 1) {
    checkBudget(context);
    const line = context.lines[i];
    if (/^\s*\S/.test(line) && /^\s{1,3}\S/.test(line)) {
      add(context, "python/indentation-width", "standards", "info", offset, "Use consistent four-space indentation.");
    }
    if (/\t/.test(line)) add(context, "python/tab-indentation", "formatting", "warning", offset, "Use spaces for Python indentation.");
    offset += line.length + 1;
  }
}

function analyzeSql(context: Context) {
  const masked = maskCommentsAndStrings(context.source, "sql");
  scanDelimiters(context, "sql");
  regexChecks(context, masked, [
    { pattern: /\bSELECT\s+\*/gi, id: "sql/select-star", category: "standards", severity: "info", message: "Select explicit columns to reduce coupling and unnecessary data transfer." },
  ]);
  regexChecks(context, context.source, [
    { pattern: /\bEXEC(?:UTE)?\s*\(\s*['"]?\s*\+/gi, id: "security/dynamic-sql", category: "security", severity: "critical", message: "Dynamic SQL concatenation may allow SQL injection; use parameters." },
    { pattern: /\b(?:api[_-]?key|secret|password)\s*[:=]\s*['"][^'"]{8,}['"]/gi, id: "security/hardcoded-secret", category: "security", severity: "critical", message: "Possible hard-coded credential; move secrets to a secure environment store." },
  ]);
}

function analyzeMarkup(context: Context, language: string) {
  const masked = maskCommentsAndStrings(context.source, "javascript");
  if (language === "html") {
    const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
    const stack: Array<{ tag: string; index: number }> = [];
    let cursor = 0;
    while (cursor < context.source.length) {
      checkBudget(context);
      const start = context.source.indexOf("<", cursor);
      if (start < 0) break;
      if (context.source.startsWith("<!--", start)) {
        const commentEnd = context.source.indexOf("-->", start + 4);
        cursor = commentEnd < 0 ? context.source.length : commentEnd + 3;
        continue;
      }
      let end = start + 1;
      let attributeQuote = "";
      while (end < context.source.length) {
        const char = context.source[end];
        if (attributeQuote) {
          if (char === attributeQuote) attributeQuote = "";
        } else if (char === "'" || char === '"') attributeQuote = char;
        else if (char === ">") break;
        else if (char === "<") break;
        end += 1;
      }
      if (context.source[end] !== ">") { cursor = Math.max(start + 1, end); continue; }
      const token = context.source.slice(start + 1, end).trim();
      const closing = token.startsWith("/");
      const tag = token.replace(/^\//, "").match(/^([a-z][\w:-]*)/i)?.[1]?.toLowerCase();
      if (!tag) { cursor = end + 1; continue; }
      if (closing) {
        const opened = stack.pop();
        if (!opened || opened.tag !== tag) add(context, "html/mismatched-tag", "syntax", "critical", start, `Closing tag </${tag}> does not match the most recent open tag.`);
      } else if (!voidTags.has(tag) && !/\/\s*$/.test(token)) {
        stack.push({ tag, index: start });
      }
      cursor = end + 1;
    }
    for (const open of stack) add(context, "html/unclosed-tag", "syntax", "warning", open.index, `Tag <${open.tag}> is not closed.`);
    regexChecks(context, context.source, [
      { pattern: /\bon[a-z]+\s*=\s*['"]/gi, id: "security/inline-handler", category: "security", severity: "warning", message: "Inline event handlers make script injection harder to control." },
    ]);
  } else {
    scanDelimiters(context, "css");
    regexChecks(context, masked, [
      { pattern: /\bexpression\s*\(/gi, id: "security/css-expression", category: "security", severity: "warning", message: "Legacy CSS expressions can execute script in older browsers." },
      { pattern: /!important\b/g, id: "css/important", category: "standards", severity: "info", message: "Review whether !important is needed; it can make styles harder to override." },
    ]);
  }
}

export function analyzeSource(languageInput: string, source: string): StaticAnalysisResult {
  if (typeof source !== "string" || source.length > MAX_SOURCE_LENGTH) {
    throw new Error("Source exceeds the static analysis size limit");
  }
  const language = languageInput.trim().toLowerCase();
  const context: Context = {
    source,
    lines: source.split("\n"),
    findings: [],
    deadline: Date.now() + ANALYSIS_BUDGET_MS,
  };
  try {
    commonChecks(context);
    if (language === "javascript" || language === "js") analyzeJs(context);
    else if (language === "typescript" || language === "ts") analyzeJs(context);
    else if (language === "python" || language === "py") analyzePython(context);
    else if (language === "sql") analyzeSql(context);
    else if (language.includes("html")) analyzeMarkup(context, "html");
    else if (language.includes("css")) analyzeMarkup(context, "css");
    else {
      add(context, "analysis/unsupported-language", "analysis", "info", 0, "Language is not recognized; only general formatting checks were applied.");
    }
  } catch {
    context.findings.length = 0;
    add(context, "analysis/safe-fallback", "analysis", "info", 0, "Analysis stopped safely on an unsupported or unusually complex input.");
  }

  const order: Record<StaticSeverity, number> = { critical: 0, warning: 1, info: 2 };
  context.findings.sort((a, b) => order[a.severity] - order[b.severity] || a.line - b.line || a.column - b.column);
  const count = context.findings.length;
  return {
    summary: count === 0 ? "No static findings detected." : `${count} static ${count === 1 ? "finding" : "findings"} detected.`,
    findings: context.findings,
  };
}
