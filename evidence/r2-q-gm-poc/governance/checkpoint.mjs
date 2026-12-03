#!/usr/bin/env node
// suntory.checkpoint/v2 fenced checkpoint writer v2 — B2-W0-GM-POC Epoch 2 (F5 remediation).
// Strict (epoch, lease) exact match; strict numeric validation; secret / absolute-path rejection in
// payloads, fail closed BEFORE any write; exclusive lock + atomic rename (C5/C8/C10).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const STATE =
	process.env.CKPT_STATE || path.join(SCRIPT_DIR, "checkpoint-state.json");
const leaseId = process.env.LEASE_ID;
const wp = process.env.WP_ID || "B2-W0-GM-POC";
const event = process.argv[2];
const payloadArg = process.argv[3];

const SECRET_PATTERNS = [
	/ghp_[A-Za-z0-9]/,
	/github_pat_[A-Za-z0-9]/,
	/sk-[A-Za-z0-9]{8,}/,
	/gsk_[A-Za-z0-9]/,
	/xox[bap]-/,
	/-----BEGIN [A-Z ]*PRIVATE KEY-----/,
	/AKIA[0-9A-Z]{16}/,
	/Bearer\s+[A-Za-z0-9._-]{16,}/,
	/token=[A-Za-z0-9._-]{16,}/,
	/^\{\{(SECRET|TOKEN)_[a-z0-9]+\}\}$/,
];
const ABS_PATH = /(^|["\s:])\/(?:home|root|Users|tmp|var|etc|opt|proc)\//;

function reject(reason, extra = {}) {
	console.log(JSON.stringify({ decision: "REJECTED", reason, ...extra }));
	process.exit(2);
}
if (!event) reject("missing_event");
if (!leaseId)
	reject("missing_lease_id", {
		note: "every writer must carry an explicit lease; init without lease is forbidden (fail closed)",
	});
let payload = {};
if (payloadArg) {
	try {
		payload = JSON.parse(payloadArg);
	} catch {
		reject("invalid_payload_json");
	}
}
// hygiene gate: scan the payload tree for secrets / absolute local paths BEFORE any write (F5)
const scan = (node, at) => {
	if (typeof node === "string") {
		for (const p of SECRET_PATTERNS)
			if (p.test(node)) reject("payload_contains_secret_pattern", { at });
		if (ABS_PATH.test(node)) reject("payload_contains_absolute_path", { at });
	} else if (Array.isArray(node)) {
		node.forEach((v, i) => {
			scan(v, `${at}[${i}]`);
		});
	} else if (node && typeof node === "object") {
		Object.entries(node).forEach(([k, v]) => {
			scan(v, `${at}.${k}`);
		});
	}
};
scan(payload, "$");

// C5: exclusive writer lock so concurrent writers cannot interleave read-modify-write
const LOCK = `${STATE}.lock`;
fs.mkdirSync(LOCK); // throws EEXIST if another writer holds the lock — fail closed
process.on("exit", () => {
	try {
		fs.rmSync(LOCK, { recursive: true, force: true });
	} catch {}
});

const atomicWrite = (file, data) => {
	const tmp = `${file}.tmp.${process.pid}`;
	fs.writeFileSync(tmp, data);
	fs.renameSync(tmp, file); // C8: rename is atomic on POSIX — interrupted writes never corrupt state
};

const st = fs.existsSync(STATE)
	? JSON.parse(fs.readFileSync(STATE, "utf8"))
	: null;
if (!st) {
	// coordinator-only init: requires the explicit `mint` event
	if (event !== "mint")
		reject("no_active_checkpoint_state", {
			note: "initialize with the mint command",
		});
	const epoch = Number(process.env.FENCE_EPOCH);
	if (!Number.isInteger(epoch) || epoch < 1)
		reject("invalid_fence_epoch", { got: String(process.env.FENCE_EPOCH) });
	atomicWrite(
		STATE,
		JSON.stringify(
			{
				wp_id: wp,
				active_fence_epoch: epoch,
				active_lease_id: leaseId,
				max_recovery_attempts: 2,
				events: [
					{
						at: new Date().toISOString(),
						event: "mint",
						fence_epoch: epoch,
						lease_id: leaseId,
						payload,
					},
				],
			},
			null,
			2,
		),
	);
	console.log(
		JSON.stringify({
			decision: "ACCEPTED",
			action: "mint",
			fence_epoch: epoch,
			lease_id: leaseId,
		}),
	);
	process.exit(0);
}

// strict numeric + exact (epoch, lease) matching — a writer MUST match the ACTIVE (epoch, lease) pair;
// future epochs require an explicit coordinator mint (C3).
const epoch = Number(process.env.FENCE_EPOCH ?? st.active_fence_epoch);
if (!Number.isInteger(epoch))
	reject("invalid_fence_epoch", { got: String(process.env.FENCE_EPOCH) });
if (epoch !== st.active_fence_epoch)
	reject(
		epoch < st.active_fence_epoch
			? "stale_writer_epoch"
			: "future_epoch_not_minted",
		{ input_epoch: epoch, active_fence_epoch: st.active_fence_epoch },
	);
if (leaseId !== st.active_lease_id)
	reject("stale_writer_lease", {
		input_lease_id: leaseId,
		active_lease_id: st.active_lease_id,
	});

st.events.push({
	at: new Date().toISOString(),
	event,
	fence_epoch: st.active_fence_epoch,
	lease_id: st.active_lease_id,
	payload,
});
atomicWrite(STATE, JSON.stringify(st, null, 2));
console.log(
	JSON.stringify({
		decision: "ACCEPTED",
		fence_epoch: st.active_fence_epoch,
		lease_id: st.active_lease_id,
		event,
		events: st.events.length,
	}),
);
