#!/usr/bin/env node
// suntory.checkpoint/v2 fenced checkpoint writer v3 — B2-W0-GM-POC Epoch 3 (F5 remediation).
// Strict exact (epoch, lease) match; coordinator `mint` rotates epochs on existing state; strict
// numeric validation; secret / absolute-path rejection in payload VALUES and KEYS before any write;
// explicit CKPT_STATE required (never touches a committed state file by default); exclusive lock with
// SIGTERM/SIGINT release + stale-lock steal; atomic temp-rename write.
import fs from "node:fs";
import path from "node:path";

const SECRET_PATTERNS = [
	/ghp_[A-Za-z0-9]/,
	/gho_[A-Za-z0-9]/,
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
const ABS_PATH = /\/(?:home|root|Users|tmp|var|etc|opt|proc)\//; // any /home/ etc. occurrence (fail-closed bias; URLs may false-positive and need rephrasing)

function reject(reason, extra = {}) {
	console.log(JSON.stringify({ decision: "REJECTED", reason, ...extra }));
	process.exit(2);
}
const event = process.argv[2];
const payloadArg = process.argv[3];
if (!event) reject("missing_event");
const STATE = process.env.CKPT_STATE;
if (!STATE)
	reject("missing_ckpt_state_env", {
		note: "CKPT_STATE is required — the writer never assumes a default path so it cannot overwrite a committed state file (Devin PR #37 BUG #4)",
	});
const leaseId = process.env.LEASE_ID;
if (!leaseId)
	reject("missing_lease_id", {
		note: "every writer must carry an explicit lease; init without lease is forbidden (fail closed)",
	});
const wp = process.env.WP_ID || "B2-W0-GM-POC";
let payload = {};
if (payloadArg) {
	try {
		payload = JSON.parse(payloadArg);
	} catch {
		reject("invalid_payload_json");
	}
}
// hygiene gate: scan payload KEYS as well as VALUES for secrets / absolute local paths BEFORE any write (F5)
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
		for (const [k, v] of Object.entries(node)) {
			for (const p of SECRET_PATTERNS)
				if (p.test(k))
					reject("payload_key_contains_secret_pattern", { at: `${at}.${k}` });
			if (ABS_PATH.test(k))
				reject("payload_key_contains_absolute_path", { at: `${at}.${k}` });
			scan(v, `${at}.${k}`);
		}
	}
};
scan(payload, "$");

// F5: exclusive writer lock; released on normal exit AND on SIGTERM/SIGINT (Devin PR #37 BUG #3);
// a stale lock whose owner pid is dead is stolen.
const LOCK = `${STATE}.lock`;
function acquireLock() {
	try {
		fs.mkdirSync(LOCK);
		fs.writeFileSync(path.join(LOCK, "pid"), String(process.pid));
	} catch (e) {
		if (e.code === "EEXIST") {
			const pidFile = path.join(LOCK, "pid");
			let owner = null;
			try {
				owner = Number(fs.readFileSync(pidFile, "utf8").trim());
			} catch {}
			const ownerAlive =
				owner !== null &&
				(() => {
					try {
						process.kill(owner, 0);
						return true;
					} catch {
						return false;
					}
				})();
			if (ownerAlive) reject("lock_held_by_live_writer", { owner_pid: owner });
			try {
				fs.rmSync(LOCK, { recursive: true, force: true });
				fs.mkdirSync(LOCK);
				fs.writeFileSync(path.join(LOCK, "pid"), String(process.pid));
			} catch {
				reject("lock_unstealable");
			}
		} else {
			throw e;
		}
	}
}
acquireLock();
const releaseLock = () => {
	try {
		fs.rmSync(LOCK, { recursive: true, force: true });
	} catch {}
};
process.on("exit", releaseLock);
process.on("SIGTERM", () => {
	releaseLock();
	process.exit(143);
});
process.on("SIGINT", () => {
	releaseLock();
	process.exit(130);
});

const atomicWrite = (file, data) => {
	const tmp = `${file}.tmp.${process.pid}`;
	fs.writeFileSync(tmp, data);
	fs.renameSync(tmp, file);
};

const st = fs.existsSync(STATE)
	? JSON.parse(fs.readFileSync(STATE, "utf8"))
	: null;
if (!st) {
	// coordinator-only init: requires the explicit `mint` event with FENCE_EPOCH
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
				superseded_epochs: [],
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

// F5: coordinator `mint` on an EXISTING state rotates the epoch: exactly active+1, new lease required.
if (event === "mint") {
	const epoch = Number(process.env.FENCE_EPOCH);
	if (!Number.isInteger(epoch))
		reject("invalid_fence_epoch", { got: String(process.env.FENCE_EPOCH) });
	if (epoch !== st.active_fence_epoch + 1)
		reject("mint_requires_next_epoch", {
			input_epoch: epoch,
			active_fence_epoch: st.active_fence_epoch,
			expected: st.active_fence_epoch + 1,
		});
	if (leaseId === st.active_lease_id) reject("mint_requires_new_lease");
	const prev = {
		epoch: st.active_fence_epoch,
		lease_id: st.active_lease_id,
		superseded_at: new Date().toISOString(),
	};
	st.superseded_epochs = [...(st.superseded_epochs || []), prev.epoch];
	st.active_fence_epoch = epoch;
	st.active_lease_id = leaseId;
	st.events.push({
		at: new Date().toISOString(),
		event: "mint",
		fence_epoch: epoch,
		lease_id: leaseId,
		payload: { rotated_from: prev },
	});
	atomicWrite(STATE, JSON.stringify(st, null, 2));
	console.log(
		JSON.stringify({
			decision: "ACCEPTED",
			action: "mint_rotation",
			fence_epoch: epoch,
			lease_id: leaseId,
			superseded_epochs: st.superseded_epochs,
		}),
	);
	process.exit(0);
}

// strict numeric + exact (epoch, lease) matching — a writer MUST match the ACTIVE (epoch, lease) pair;
// future epochs require an explicit coordinator mint (C3).
if (process.env.FENCE_EPOCH === undefined)
	reject("missing_fence_epoch_env", {
		note: "FENCE_EPOCH must be passed explicitly on every write; no implicit default to the active epoch",
	});
const epoch = Number(process.env.FENCE_EPOCH);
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
