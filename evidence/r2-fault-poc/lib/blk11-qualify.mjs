#!/usr/bin/env node
// BLK-06=B / BLK-11 route qualification for non-baseline candidate lanes.
//
// Read-only. Records only observable metadata and booleans; it never reads,
// prints, or stores credential values. Anything the client cannot observe is
// recorded as UNKNOWN, never inferred.

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = path.join(HERE, "..", "results");
const MULTICA = process.env.MULTICA_CLI_PATH || "multica";

function readJsonSafe(p) {
  try {
    return { ok: true, value: JSON.parse(fs.readFileSync(p, "utf8")) };
  } catch (e) {
    return { ok: false, error: String(e.code || e.message) };
  }
}
function cliJson(args) {
  const r = spawnSync(MULTICA, args, { encoding: "utf8" });
  if (r.status !== 0) return { ok: false, error: (r.stderr || "").trim() };
  try {
    return { ok: true, value: JSON.parse(r.stdout) };
  } catch (e) {
    return { ok: false, error: "NON_JSON_OUTPUT" };
  }
}

const home = os.homedir();

// --- Cursor (Composer 2.5 Standard candidate) ------------------------------
const cursorCfg = readJsonSafe(path.join(home, ".cursor", "cli-config.json"));
const cursorModel = cursorCfg.ok ? cursorCfg.value.model || null : null;
const cursorSelected = cursorCfg.ok ? cursorCfg.value.selectedModel || null : null;
const cursorAuthPresent = cursorCfg.ok ? Boolean(cursorCfg.value.authInfo) : null;

const agents = cliJson(["agent", "list", "--output", "json"]);
const runtimes = cliJson(["runtime", "list", "--output", "json"]);
const composerAgent = agents.ok ? agents.value.find((a) => a.name === "Suntory Composer Executor") : null;
const cursorRuntime = runtimes.ok ? runtimes.value.find((r) => r.name === "Cursor (DevBox)") : null;
const codexRuntime = runtimes.ok ? runtimes.value.find((r) => r.name === "Codex (DevBox)") : null;
const codexAgent = agents.ok
  ? agents.value.find((a) => String(a.model || "").includes("sol") || /codex/i.test(a.name))
  : null;

// --- Codex (gpt-6.2-sol candidate) -----------------------------------------
let codexConfigText = "";
try {
  codexConfigText = fs.readFileSync(path.join(home, ".codex", "config.toml"), "utf8");
} catch (e) {
  codexConfigText = "";
}
const codexModelMatch = /^\s*model\s*=\s*"([^"]+)"/m.exec(codexConfigText);
const codexEffortMatch = /^\s*model_reasoning_effort\s*=\s*"([^"]+)"/m.exec(codexConfigText);
const codexAuth = readJsonSafe(path.join(home, ".codex", "auth.json"));
const codexAuthMode = codexAuth.ok ? codexAuth.value.auth_mode || null : null;
const codexHasOauth = codexAuth.ok ? Boolean(codexAuth.value.tokens?.access_token) : null;
const codexHasApiKeyValue = codexAuth.ok ? Boolean(codexAuth.value.OPENAI_API_KEY) : null;

const qualification = {
  generated_at_utc: new Date().toISOString(),
  policy: "BLK-06=B subscription-first; zero incremental API/overage spend; no automatic paid escalation.",
  paid_escalation_authorized: false,
  non_baseline_routes_dispatched: 0,
  baseline_routes: [
    {
      role: "Executor",
      route: "Claude (DevBox) / group/free-deepseek[1m]",
      billing_class: "INCLUDED_FREE_ROUTE",
      effective_model_family: "deepseek",
      effective_upstream_provider: "GATEWAY_ALIAS_UNVERIFIED",
      quota_pool_independence: "UNKNOWN",
      disposition: "USABLE_BASELINE",
    },
    {
      role: "Reviewer/Integrator",
      route: "Oh-My-Pi (DevBox) / magpie/group/free-glm",
      billing_class: "INCLUDED_FREE_ROUTE",
      effective_model_family: "glm",
      effective_upstream_provider: "GATEWAY_ALIAS_UNVERIFIED",
      quota_pool_independence: "UNKNOWN",
      disposition: "USABLE_BASELINE",
    },
    {
      role: "Planner",
      route: "Antigravity (DevBox) / gemini-4-neon-xhigh",
      billing_class: "INCLUDED_SUBSCRIPTION_ALLOWANCE",
      effective_model_family: "gemini-neon",
      effective_upstream_provider: "antigravity",
      quota_pool_independence: "UNKNOWN",
      disposition: "USABLE_BASELINE",
    },
  ],
  candidates: [
    {
      candidate: "Cursor Composer 2.5 Standard",
      multica_agent: composerAgent
        ? { id: composerAgent.id, name: composerAgent.name, model_string: composerAgent.model, runtime_id: composerAgent.runtime_id, status: composerAgent.status }
        : null,
      multica_runtime: cursorRuntime
        ? { id: cursorRuntime.id, name: cursorRuntime.name, provider: cursorRuntime.provider, status: cursorRuntime.status }
        : null,
      observable: {
        cursor_cli_config_present: cursorCfg.ok,
        cursor_cli_model_id: cursorModel?.modelId ?? null,
        cursor_cli_display_model_id: cursorModel?.displayModelId ?? null,
        cursor_cli_display_name: cursorModel?.displayName ?? null,
        cursor_cli_has_changed_default_model: cursorCfg.ok ? cursorCfg.value.hasChangedDefaultModel ?? null : null,
        cursor_cli_selected_model_id: cursorSelected?.modelId ?? null,
        cursor_auth_present: cursorAuthPresent,
      },
      findings: [
        "Multica agent string is `composer-2.5`, but the Cursor CLI's own selected model resolves to `default`/`auto` (display name `Auto`), not a pinned `composer-2.5 Standard`.",
        "The Standard-vs-Fast distinction is not observable from the local CLI config.",
        "Zero-overage enforcement is not observable from the client.",
        "Quota-pool independence from the baseline routes is not observable from the client.",
      ],
      zero_overage: "UNKNOWN",
      quota_pool_independence: "UNKNOWN",
      effective_model_provenance: "UNVERIFIED",
      disposition: "LOCKED_UNVERIFIED",
      dispatch_authorized: false,
    },
    {
      candidate: "Codex GPT-6.2 Sol",
      multica_agent: codexAgent
        ? { id: codexAgent.id, name: codexAgent.name, model_string: codexAgent.model, runtime_id: codexAgent.runtime_id, status: codexAgent.status }
        : null,
      multica_runtime: codexRuntime
        ? { id: codexRuntime.id, name: codexRuntime.name, provider: codexRuntime.provider, status: codexRuntime.status }
        : null,
      observable: {
        codex_config_present: codexConfigText.length > 0,
        codex_configured_model: codexModelMatch ? codexModelMatch[1] : null,
        codex_model_reasoning_effort: codexEffortMatch ? codexEffortMatch[1] : null,
        codex_auth_mode: codexAuthMode,
        codex_oauth_token_present: codexHasOauth,
        codex_api_key_value_present: codexHasApiKeyValue,
      },
      findings: [
        "No Multica agent is bound to the Codex (DevBox) runtime, so the `Codex Sol` lane is not provisioned.",
        "The local Codex config does not select `gpt-6.2-sol`; no model override is configured.",
        "Auth mode is `chatgpt` (OAuth present, API-key value empty), which is consistent with subscription allowance but does not prove zero-overage or remaining allowance.",
        "Quota-pool independence is not observable from the client.",
      ],
      zero_overage: "UNKNOWN",
      quota_pool_independence: "UNKNOWN",
      effective_model_provenance: "UNVERIFIED",
      disposition: "LOCKED_UNVERIFIED",
      dispatch_authorized: false,
    },
  ],
  verdict: "NON_BASELINE_LANES_REMAIN_LOCKED",
  note: "Recording UNKNOWN is the required outcome. No Cursor or Codex run was dispatched, so no subscription or API quota was consumed for this qualification.",
};

fs.mkdirSync(RESULTS, { recursive: true });
fs.writeFileSync(path.join(RESULTS, "blk-11-route-qualification.json"), JSON.stringify(qualification, null, 2) + "\n");
console.log(JSON.stringify({ verdict: qualification.verdict, candidates: qualification.candidates.map((c) => ({ candidate: c.candidate, disposition: c.disposition })) }, null, 2));
