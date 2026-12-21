import {
	changedRecordsForRanges,
	rangesForPullRequest,
	rangesForPush,
	verifyTarget,
} from "./ci-git-union.mjs";
import {
	aggregateScopeClasses,
	classifyEntry,
	classifyPath,
} from "./ci-path-class.mjs";
import { buildRoutingReceipt } from "./ci-producers.mjs";

function workCountsForScope(scopeClass) {
	switch (scopeClass) {
		case "documentation":
			return {
				site_builds: 0,
				frozen_batches: 0,
				browser_runs: 0,
				package_qualification: 0,
			};
		case "routine_product":
			return {
				site_builds: 1,
				frozen_batches: 0,
				browser_runs: 1,
				package_qualification: 0,
			};
		case "qualifying":
		case "release_candidate":
			return {
				site_builds: 2,
				frozen_batches: 0,
				browser_runs: 1,
				package_qualification: 1,
			};
		default:
			return {
				site_builds: 1,
				frozen_batches: 0,
				browser_runs: 1,
				package_qualification: 1,
			};
	}
}

export function classifyRecords(records, cwd) {
	const byPath = new Map();
	for (let index = 0; index < records.length; index += 1) {
		const record = records[index];
		const klass = classifyEntry(record, {
			cwd,
			oldCommit: record.oldCommit,
			newCommit: record.newCommit,
		});
		const prev = byPath.get(record.path) ?? {
			classes: [],
			status: record.status,
			lastIndex: index,
		};
		prev.classes.push(klass);
		if (record.status !== "D" || index >= prev.lastIndex) {
			prev.status = record.status;
			prev.lastIndex = index;
		}
		byPath.set(record.path, prev);
	}
	const paths = [];
	const classes = [];
	for (const [path, value] of byPath) {
		const pathClass = aggregateScopeClasses(value.classes);
		paths.push(path);
		classes.push(pathClass);
	}
	const scopeClass = aggregateScopeClasses(classes);
	return {
		scopeClass,
		classes,
		paths,
		workCounts: workCountsForScope(scopeClass),
		qualification_required:
			scopeClass === "qualifying" || scopeClass === "release_candidate",
		build_install_required: scopeClass !== "documentation",
	};
}

export function classifyEntries(entries, gitContext = null) {
	const classes = entries.map((entry) => {
		if (gitContext?.cwd && gitContext?.newCommit) {
			return classifyEntry(entry, gitContext);
		}
		return classifyPath(
			entry.path,
			entry.status === "D" ? "deleted" : "regular",
		);
	});
	const scopeClass = aggregateScopeClasses(classes);
	return {
		scopeClass,
		classes,
		paths: entries.map((entry) => entry.path),
		workCounts: workCountsForScope(scopeClass),
		qualification_required:
			scopeClass === "qualifying" || scopeClass === "release_candidate",
		build_install_required: scopeClass !== "documentation",
	};
}

export function resolveScopeFromGit(cwd, eventContext) {
	const {
		eventName,
		baseSha,
		headSha,
		mergeSha,
		beforeSha,
		afterSha,
		releaseCandidate = false,
	} = eventContext;
	const targetSha = afterSha ?? headSha ?? mergeSha;
	const target = verifyTarget(cwd, targetSha);
	let ranges = [];
	if (eventName === "pull_request") {
		ranges = rangesForPullRequest(cwd, {
			base: baseSha,
			head: headSha,
			merge: mergeSha,
		});
	} else if (eventName === "push") {
		ranges = rangesForPush(cwd, { before: beforeSha, after: afterSha });
	} else if (eventName === "workflow_dispatch") {
		ranges = [`${targetSha}^..${targetSha}`];
	} else {
		throw new Error(`unsupported event ${eventName}`);
	}
	const records = changedRecordsForRanges(cwd, ranges);
	const classified = classifyRecords(records, cwd);
	if (releaseCandidate) {
		classified.scopeClass = "release_candidate";
		classified.workCounts = workCountsForScope("release_candidate");
		classified.qualification_required = true;
		classified.build_install_required = true;
	}
	if (classified.scopeClass === "unknown") {
		classified.qualification_required = true;
		classified.build_install_required = true;
		classified.workCounts = workCountsForScope("qualifying");
	}
	const receipt = buildRoutingReceipt({
		scopeClass: classified.scopeClass,
		targetSha: target.sha,
		targetTree: target.tree,
		event: eventName,
		paths: classified.paths,
		workCounts: classified.workCounts,
	});
	return { ...classified, target, receipt, ranges };
}
