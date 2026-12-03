// Secret & runtime-local-path redaction gate for suntory.checkpoint/v2 artifacts.
// Fails closed: any finding blocks the pre-commit gate. Findings never echo the
// matched secret value; only the pattern id and match length are recorded.

const SECRET_PATTERNS = [
  { id: "github_token", re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { id: "openai_key", re: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { id: "aws_access_key", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: "private_key_block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  {
    id: "generic_credential_assignment",
    re: /(?:secret|token|password|passwd|api[_-]?key)\s*[:=]\s*["']?[A-Za-z0-9_\-]{12,}/gi,
  },
];

const LOCAL_PATH_PATTERNS = [
  { id: "posix_home_path", re: /(?:^|["'\s:=])\/(?:home|Users|root)\/[A-Za-z0-9._-]+\//g },
  { id: "windows_user_path", re: /[A-Za-z]:\\\\Users\\\\[^"'\s]+/g },
];

function collect(text, patterns) {
  const findings = [];
  for (const { id, re } of patterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      findings.push({ pattern: id, match_length: m[0].length, offset: m.index });
      if (m.index === re.lastIndex) re.lastIndex++;
    }
  }
  return findings;
}

/** Scan arbitrary text (checkpoint JSON, log, commit message). */
export function scanText(text) {
  const secrets = collect(text, SECRET_PATTERNS);
  const local_paths = collect(text, LOCAL_PATH_PATTERNS);
  return {
    ok: secrets.length === 0 && local_paths.length === 0,
    secret_findings: secrets,
    local_path_findings: local_paths,
    checked_patterns: [
      ...SECRET_PATTERNS.map((p) => p.id),
      ...LOCAL_PATH_PATTERNS.map((p) => p.id),
    ],
  };
}

/**
 * Pre-commit gate. Returns {allowed, reasons, scan}. When allowed is false the
 * caller MUST NOT create the commit.
 */
export function preCommitGate({ checkpointText, commitMessage = "" }) {
  const checkpoint = scanText(checkpointText);
  const message = scanText(commitMessage);
  const reasons = [];
  if (!checkpoint.ok) reasons.push("CHECKPOINT_SECRET_OR_LOCAL_PATH_DETECTED");
  if (!message.ok) reasons.push("COMMIT_MESSAGE_SECRET_OR_LOCAL_PATH_DETECTED");
  return {
    allowed: reasons.length === 0,
    reasons,
    checkpoint_scan: checkpoint,
    commit_message_scan: message,
  };
}
