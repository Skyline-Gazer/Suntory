const SECRET_PATTERNS = [
  { id: "github_token", re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { id: "github_app_token", re: /\bghs_[A-Za-z0-9]{20,}\b/g },
  { id: "slack_token", re: /\bxoxb-[A-Za-z0-9-]{20,}\b/g },
  { id: "openai_key", re: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { id: "bearer_token", re: /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}/gi },
  { id: "aws_access_key", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: "private_key_block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  {
    id: "generic_credential_assignment",
    re: /(?:secret|token|password|passwd|api[_-]?key)\s*[:=]\s*["']?[A-Za-z0-9_\-]{12,}/gi,
  },
];

const LOCAL_PATH_PATTERNS = [
  { id: "posix_home_path", re: /(?:^|["'\s:=])\/(?:home|Users|root)\/[A-Za-z0-9._-]+\//g },
  { id: "posix_tmp_path", re: /(?:^|["'\s:=])\/tmp\/[A-Za-z0-9._-]+\//g },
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

export function redactText(text) {
  let out = text;
  for (const { re } of SECRET_PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, (match) => `[REDACTED:${match.length}]`);
  }
  for (const { re } of LOCAL_PATH_PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, "[REDACTED_PATH]");
  }
  return out;
}

export function scanText(text) {
  const secrets = collect(text, SECRET_PATTERNS);
  const local_paths = collect(text, LOCAL_PATH_PATTERNS);
  return {
    ok: secrets.length === 0 && local_paths.length === 0,
    secret_findings: secrets,
    local_path_findings: local_paths,
  };
}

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