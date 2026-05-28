import fs from "node:fs";
import path from "node:path";

export const defaultSafetyTargets = [
  "db/migrations",
  "db/queries",
  "db/seeds",
  "src/api/appsettings.json",
  "src/api/appsettings.Development.json",
];

export const forbiddenRules = [
  {
    id: "raw-steam-id",
    description: "Raw 17-digit Steam identifiers must not be public fixtures.",
    pattern: /\b7656119\d{10}\b/gi,
  },
  {
    id: "supabase-url",
    description: "Supabase project URLs must stay out of public fixtures.",
    pattern: /https?:\/\/[a-z0-9-]+\.supabase\.co\b/gi,
  },
  {
    id: "service-role",
    description:
      "Service-role labels are a secret-management smell in fixtures.",
    pattern: /\bservice[_-]?role\b/gi,
  },
  {
    id: "jwt",
    description: "JWT-looking tokens must not be committed as sample data.",
    pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    id: "api-key",
    description: "API key and bearer token labels must stay out of fixtures.",
    pattern:
      /\b(api[_-]?key|apikey|access[_-]?token|bearer\s+[A-Za-z0-9._~-]+)\b/gi,
  },
  {
    id: "password-assignment",
    description: "Password assignments must not appear in public fixtures.",
    pattern: /\bpassword\s*[:=]\s*['"]?[^'",\s)]+/gi,
  },
  {
    id: "email-address",
    description: "Email addresses can identify private testers.",
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    id: "local-user-path",
    description: "Local user paths can identify private machines.",
    pattern: /(?:\/Users\/[A-Za-z0-9._-]+|[A-Z]:\\Users\\[A-Za-z0-9._-]+)/g,
  },
];

export function collectSafetyFiles(
  rootDirectory,
  targets = defaultSafetyTargets,
) {
  return targets
    .flatMap((target) => collectTarget(rootDirectory, target))
    .sort();
}

export function scanText(text, filePath, rules = forbiddenRules) {
  const findings = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((line, index) => {
    for (const rule of rules) {
      const pattern = resettablePattern(rule.pattern);
      let match = pattern.exec(line);

      while (match) {
        findings.push({
          ruleId: rule.id,
          description: rule.description,
          filePath,
          line: index + 1,
          column: match.index + 1,
          match: match[0],
        });
        match = pattern.exec(line);
      }
    }
  });

  return findings;
}

export function scanSafetyFiles(rootDirectory, targets = defaultSafetyTargets) {
  return collectSafetyFiles(rootDirectory, targets).flatMap((filePath) => {
    const relativePath = path.relative(rootDirectory, filePath);
    return scanText(fs.readFileSync(filePath, "utf8"), relativePath);
  });
}

export function formatSafetyFindings(findings) {
  if (findings.length === 0) {
    return "Sample-data safety check passed.";
  }

  const details = findings.map(
    (finding) =>
      `- ${finding.filePath}:${finding.line}:${finding.column} ${finding.ruleId}: ${finding.description}`,
  );
  return ["Sample-data safety check failed:", ...details].join("\n");
}

function collectTarget(rootDirectory, target) {
  const fullPath = path.join(rootDirectory, target);

  if (!fs.existsSync(fullPath)) {
    return [];
  }

  const stat = fs.statSync(fullPath);

  if (stat.isDirectory()) {
    return fs
      .readdirSync(fullPath)
      .flatMap((entry) =>
        collectTarget(rootDirectory, path.join(target, entry)),
      );
  }

  return [fullPath];
}

function resettablePattern(pattern) {
  return new RegExp(
    pattern.source,
    pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`,
  );
}
