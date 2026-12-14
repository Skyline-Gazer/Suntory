// ICR-OD-05=A: locale-qualified identities, page-relative destinations.
// A physical collision fails closed even across different locales.

// This module is pure Node (no Astro imports), mirroring the realpath
// containment style of scripts/lib/safe-path.ts, and is exercised directly by
// scripts/attachment-containment.test.mjs under tsx.

import { lstatSync, readdirSync, realpathSync, type Stats } from "node:fs";
import path from "node:path";
import { canonicalLocale } from "./content-identity";
import {
	collectUnloadedBundleBoundaryDirs,
	isBundleIndexBoundaryFileName,
	isLoadedBundleIndexFileName,
	isLoadedPostFileName,
	isUnloadedBundleIndexFileName,
} from "./content-loader";

const MARKDOWN_EXTENSION = /\.(md|mdx|markdown)$/i;
const MAX_DECODE_PASSES = 3;

export type AttachmentErrorCode =
	| "ATTACHMENT_EMPTY"
	| "ATTACHMENT_NUL"
	| "ATTACHMENT_BACKSLASH"
	| "ATTACHMENT_ABSOLUTE"
	| "ATTACHMENT_TRAVERSAL"
	| "ATTACHMENT_ENCODED_ESCAPE"
	| "ATTACHMENT_COLLISION"
	| "ATTACHMENT_SYMLINK_ESCAPE"
	| "ATTACHMENT_PROTECTED_SOURCE"
	| "ATTACHMENT_MISSING"
	| "ATTACHMENT_NOT_FILE"
	| "ATTACHMENT_BUNDLE_ROOT";

export class AttachmentError extends Error {
	override name = "AttachmentError";
	code: AttachmentErrorCode;
	sourcePaths: string[];

	constructor(
		code: AttachmentErrorCode,
		message: string,
		sourcePaths: readonly string[] = [],
	) {
		super(message);
		this.code = code;
		this.sourcePaths = [...sourcePaths];
	}
}

function isWithin(root: string, target: string): boolean {
	const relative = path.relative(root, target);
	return (
		relative === "" ||
		(!relative.startsWith(`..${path.sep}`) &&
			relative !== ".." &&
			!path.isAbsolute(relative))
	);
}

function lstatOrNull(candidate: string): Stats | null {
	try {
		return lstatSync(candidate);
	} catch (error) {
		const code = (error as NodeJS.ErrnoException).code;
		if (code === "ENOENT" || code === "ENOTDIR") return null;
		throw error;
	}
}

function compareCodeUnits(a: string, b: string): number {
	return a < b ? -1 : a > b ? 1 : 0;
}

function normalizeRelative(value: string): string {
	return value
		.split("/")
		.filter((segment) => segment !== "" && segment !== ".")
		.join("/");
}

/**
 * Reject percent-encoded escape attempts: repeated decoding must never reveal
 * traversal, absolute paths, backslashes or NUL. A literal `%` that is not a
 * valid encoding is not an escape; resolution uses the raw string.
 */
function encodedEscapeCodeOf(value: string): AttachmentErrorCode | null {
	let decoded = value;
	for (let pass = 0; pass < MAX_DECODE_PASSES; pass += 1) {
		let next: string;
		try {
			next = decodeURIComponent(decoded);
		} catch {
			break;
		}
		if (next === decoded) break;
		decoded = next;
		if (decoded.includes("\0") || decoded.includes("\\")) {
			return "ATTACHMENT_ENCODED_ESCAPE";
		}
		if (
			path.posix.isAbsolute(decoded) ||
			/^[A-Za-z]:/.test(decoded) ||
			decoded.startsWith("//")
		) {
			return "ATTACHMENT_ENCODED_ESCAPE";
		}
		if (decoded.split("/").some((segment) => segment === "..")) {
			return "ATTACHMENT_ENCODED_ESCAPE";
		}
	}
	return null;
}

/**
 * Validate one caller-supplied attachment reference without touching the
 * filesystem. Traversal (`../`), absolute paths, backslashes, NUL, and
 * percent-encoded escapes of any of those fail closed. The returned
 * `normalized` value is the raw (not percent-decoded) relative path used for
 * resolution, so a literal `%` filename still resolves.
 */
export function isSafeAttachmentReference(
	reference: string,
): { ok: true; normalized: string } | { ok: false; code: AttachmentErrorCode } {
	if (typeof reference !== "string" || reference.length === 0) {
		return { ok: false, code: "ATTACHMENT_EMPTY" };
	}
	if (reference.includes("\0")) return { ok: false, code: "ATTACHMENT_NUL" };
	if (reference.includes("\\")) {
		return { ok: false, code: "ATTACHMENT_BACKSLASH" };
	}
	if (
		path.posix.isAbsolute(reference) ||
		/^[A-Za-z]:/.test(reference) ||
		reference.startsWith("//")
	) {
		return { ok: false, code: "ATTACHMENT_ABSOLUTE" };
	}
	if (reference.split("/").some((segment) => segment === "..")) {
		return { ok: false, code: "ATTACHMENT_TRAVERSAL" };
	}
	const encoded = encodedEscapeCodeOf(reference);
	if (encoded) return { ok: false, code: encoded };
	const normalized = normalizeRelative(reference);
	if (normalized === "") return { ok: false, code: "ATTACHMENT_EMPTY" };
	return { ok: true, normalized };
}

export function isLeafBundleFile(filePath: string | undefined): boolean {
	return (
		typeof filePath === "string" &&
		filePath.length > 0 &&
		isLoadedBundleIndexFileName(path.basename(filePath))
	);
}

export type BundleAttachmentEntry = {
	/** Page route without a locale prefix. */
	routeSlug: string;
	/** Locale-qualified route for collision diagnostics. */
	qualifiedId: string;
	/** Source markdown file path of the bundle (index.md for leaf bundles). */
	filePath: string;
	/** True when the post is draft/legacy-protected (copies 0 bytes). */
	protectedPost: boolean;
};

export type PlannedAttachment = {
	/** Locale-qualified post id. */
	qualifiedId: string;
	/** Raw attachment reference as written by the author. */
	reference: string;
	/** Absolute realpath of the source file. */
	sourceReal: string;
	/** Output-relative destination under the post's locale-aware route. */
	destination: string;
};

function attachmentRoutePrefix(
	qualifiedId: string,
	routeSlug: string,
	defaultLocale: string,
): string {
	const defaultNorm = canonicalLocale(defaultLocale);
	if (!defaultNorm.ok) {
		throw new AttachmentError(
			"ATTACHMENT_BUNDLE_ROOT",
			`[ATTACHMENT_DEFAULT_LOCALE] locale=${defaultLocale} expected=canonical BCP-47 site language actual=${defaultNorm.error} fix=configure a canonical default locale; no output is written`,
		);
	}
	let localePart: string;
	if (qualifiedId === routeSlug) {
		localePart = defaultNorm.normalized;
	} else if (qualifiedId.endsWith(`/${routeSlug}`)) {
		localePart = qualifiedId.slice(
			0,
			qualifiedId.length - routeSlug.length - 1,
		);
	} else {
		const slash = qualifiedId.indexOf("/");
		localePart = slash >= 0 ? qualifiedId.slice(0, slash) : qualifiedId;
	}
	if (localePart === defaultNorm.normalized) return "";
	return `${localePart}/`;
}

export type AttachmentPlan = {
	files: PlannedAttachment[];
	/** Same-realpath duplicates that resolve to an already-planned destination. */
	deduplicated: PlannedAttachment[];
};

/**
 * Build a deterministic, validated copy plan for leaf-bundle attachments
 * without writing anything. Every reference passes the lexical check and a
 * realpath containment check (source must resolve inside the content root)
 * before being planned. Destinations follow the rendered route.
 */
export function planBundleAttachments(opts: {
	entries: readonly BundleAttachmentEntry[];
	contentRoot: string;
	defaultLocale: string;
}): AttachmentPlan {
	const { entries, contentRoot, defaultLocale } = opts;
	const contentRootResolved = path.resolve(contentRoot);
	const contentRootStat = lstatOrNull(contentRootResolved);
	if (
		!contentRootStat ||
		contentRootStat.isSymbolicLink() ||
		!contentRootStat.isDirectory()
	) {
		throw new AttachmentError(
			"ATTACHMENT_BUNDLE_ROOT",
			`[ATTACHMENT_CONTENT_ROOT] path=${contentRoot} expected=real content root directory actual=${!contentRootStat ? "absent" : contentRootStat.isSymbolicLink() ? "symlink" : "not a directory"} fix=provide the real src/content/posts directory; no output is written`,
		);
	}
	const contentRootReal = realpathSync(contentRootResolved);
	const unloadedBoundaryDirs =
		collectUnloadedBundleBoundaryDirs(contentRootResolved);

	// Index every bundle before planning public entries. The nearest bundle
	// owns a resolved file, regardless of slugs and enumeration order.
	const bundles = new Map<string, BundleAttachmentEntry>();
	for (const entry of entries) {
		if (!isLeafBundleFile(entry.filePath)) continue;
		const dir = path.dirname(path.resolve(entry.filePath));
		if (!lstatOrNull(dir)?.isDirectory()) continue;
		const real = realpathSync(dir);
		if (!bundles.get(real)?.protectedPost) bundles.set(real, entry);
	}

	function sourceBlocked(
		sourceReal: string,
	): BundleAttachmentEntry | undefined {
		let dir = path.dirname(sourceReal);
		while (isWithin(contentRootReal, dir)) {
			if (unloadedBoundaryDirs.has(dir)) {
				return {
					qualifiedId: "",
					routeSlug: "",
					filePath: dir,
					protectedPost: true,
				};
			}
			const owner = bundles.get(dir);
			if (owner?.protectedPost) return owner;
			if (dir === contentRootReal) return undefined;
			dir = path.dirname(dir);
		}
		return undefined;
	}

	const files: PlannedAttachment[] = [];
	const deduplicated: PlannedAttachment[] = [];
	const outputMap = new Map<string, PlannedAttachment>();
	const identities = new Map<string, PlannedAttachment>();

	for (const entry of [...entries].sort((a, b) =>
		compareCodeUnits(a.qualifiedId, b.qualifiedId),
	)) {
		if (entry.protectedPost) continue;
		if (!isLeafBundleFile(entry.filePath)) continue; // flat posts: no bundle
		const { qualifiedId, routeSlug } = entry;
		if (
			!isSafeAttachmentReference(routeSlug).ok ||
			routeSlug.split("/").some((part) => !part || part === ".") ||
			qualifiedId.includes("\0") ||
			qualifiedId.includes("\\") ||
			path.posix.isAbsolute(qualifiedId) ||
			qualifiedId
				.split("/")
				.some(
					(segment) => segment === "" || segment === "." || segment === "..",
				)
		) {
			throw new AttachmentError(
				"ATTACHMENT_BUNDLE_ROOT",
				`[ATTACHMENT_QUALIFIED_ID] id=${qualifiedId} expected=normalized relative locale-qualified id fix=use "<locale>/<post-id>" or "<post-id>"; no output is written`,
				[entry.filePath],
			);
		}

		const bundleDir = path.dirname(path.resolve(entry.filePath));
		const bundleStat = lstatOrNull(bundleDir);
		if (
			!bundleStat ||
			bundleStat.isSymbolicLink() ||
			!bundleStat.isDirectory()
		) {
			throw new AttachmentError(
				"ATTACHMENT_BUNDLE_ROOT",
				`[ATTACHMENT_BUNDLE_ROOT] path=${bundleDir} expected=real leaf bundle directory actual=${!bundleStat ? "absent" : bundleStat.isSymbolicLink() ? "symlink" : "not a directory"} fix=keep bundle directories real; symlinked bundle roots fail closed`,
				[entry.filePath],
			);
		}
		const bundleReal = realpathSync(bundleDir);
		if (bundles.get(bundleReal)?.protectedPost) continue;
		if (!isWithin(contentRootReal, bundleReal)) {
			throw new AttachmentError(
				"ATTACHMENT_BUNDLE_ROOT",
				`[ATTACHMENT_BUNDLE_ESCAPE] path=${bundleReal} expected=bundle inside the content root actual=outside fix=move the bundle under ${contentRootReal}`,
				[entry.filePath],
			);
		}

		// Preserve subdirectory paths but stop at another bundle's index.
		const bundleEntries: string[] = [];
		const walkBundle = (dirReal: string): void => {
			const dirents = readdirSync(dirReal, { withFileTypes: true }).sort(
				(a, b) => compareCodeUnits(a.name, b.name),
			);
			if (dirReal !== bundleReal) {
				const nestedIndex = dirents.find(
					(item) => item.isFile() && isBundleIndexBoundaryFileName(item.name),
				);
				if (nestedIndex) {
					if (isLoadedBundleIndexFileName(nestedIndex.name)) {
						const child = bundles.get(dirReal);
						if (child?.protectedPost) {
							throw new AttachmentError(
								"ATTACHMENT_PROTECTED_SOURCE",
								`[ATTACHMENT_PROTECTED_SOURCE] source=${entry.filePath} actual=${child.filePath} fix=move the protected bundle outside the public bundle`,
								[entry.filePath, child.filePath],
							);
						}
					}
					return;
				}
			}
			for (const dirent of dirents) {
				if (isLoadedPostFileName(dirent.name)) continue;
				if (isUnloadedBundleIndexFileName(dirent.name)) continue;
				if (dirent.isDirectory()) {
					walkBundle(path.resolve(dirReal, dirent.name));
					continue;
				}
				bundleEntries.push(
					path.relative(bundleReal, path.resolve(dirReal, dirent.name)),
				);
			}
		};
		walkBundle(bundleReal);
		bundleEntries.sort(compareCodeUnits);

		for (const reference of bundleEntries) {
			const safety = isSafeAttachmentReference(reference);
			if (!safety.ok) {
				throw new AttachmentError(
					safety.code,
					`[${safety.code}] source=${entry.filePath} path=${qualifiedId}/${reference} expected=contained relative attachment path actual=escaping reference fix=keep attachments inside the bundle; traversal, absolute paths and percent-encoded escapes fail closed`,
					[entry.filePath, `${qualifiedId}/${reference}`],
				);
			}
			const lexical = path.resolve(bundleReal, ...safety.normalized.split("/"));
			if (!isWithin(bundleReal, lexical)) {
				throw new AttachmentError(
					"ATTACHMENT_TRAVERSAL",
					`[ATTACHMENT_TRAVERSAL] source=${entry.filePath} path=${qualifiedId}/${reference} expected=inside the bundle directory actual=outside fix=keep attachments inside the bundle`,
					[entry.filePath, `${qualifiedId}/${reference}`],
				);
			}
			const targetStat = lstatOrNull(lexical);
			if (!targetStat) {
				throw new AttachmentError(
					"ATTACHMENT_MISSING",
					`[ATTACHMENT_MISSING] source=${entry.filePath} path=${qualifiedId}/${reference} expected=existing attachment file actual=absent fix=commit the attachment or remove the reference`,
					[entry.filePath, `${qualifiedId}/${reference}`],
				);
			}
			let sourceReal: string;
			try {
				sourceReal = realpathSync(lexical);
			} catch {
				throw new AttachmentError(
					"ATTACHMENT_MISSING",
					`[ATTACHMENT_MISSING] source=${entry.filePath} path=${qualifiedId}/${reference} expected=resolvable attachment file actual=dangling symlink fix=commit the attachment or remove the reference`,
					[entry.filePath, `${qualifiedId}/${reference}`],
				);
			}
			if (!isWithin(contentRootReal, sourceReal)) {
				throw new AttachmentError(
					"ATTACHMENT_SYMLINK_ESCAPE",
					`[ATTACHMENT_SYMLINK_ESCAPE] source=${entry.filePath} path=${qualifiedId}/${reference} expected=realpath inside the content root actual=${sourceReal} fix=remove the escaping symlink; external data is never copied`,
					[entry.filePath, `${qualifiedId}/${reference}`],
				);
			}
			if (sourceBlocked(sourceReal)?.protectedPost) {
				throw new AttachmentError(
					"ATTACHMENT_PROTECTED_SOURCE",
					`[ATTACHMENT_PROTECTED_SOURCE] source=${entry.filePath} path=${qualifiedId}/${reference} actual=${sourceReal} fix=remove the reference to the protected bundle`,
					[lexical, sourceReal],
				);
			}
			const sourceStat = lstatOrNull(sourceReal);
			if (!sourceStat?.isFile()) {
				throw new AttachmentError(
					"ATTACHMENT_NOT_FILE",
					`[ATTACHMENT_NOT_FILE] source=${entry.filePath} path=${qualifiedId}/${reference} expected=regular file actual=${sourceStat?.isDirectory() ? "directory" : "not a regular file"} fix=attach files, not directories`,
					[entry.filePath, `${qualifiedId}/${reference}`],
				);
			}

			if (MARKDOWN_EXTENSION.test(sourceReal)) continue;
			const routePrefix = attachmentRoutePrefix(
				qualifiedId,
				routeSlug,
				defaultLocale,
			);
			const destination = `${routePrefix}posts/${routeSlug}/${safety.normalized}`;
			// NFC-normalize before the case-insensitive collision key (Sourcery
			// review finding, PR #112): canonically equivalent names (composed vs
			// decomposed accents) and case variants must land on the same key on
			// normalization-insensitive filesystems.
			const outputKey = destination.normalize("NFC").toLowerCase();
			// File-vs-directory destinations (CodeRabbit review finding, PR #112):
			// `posts/<id>/photo.png` (file) and `posts/<id>/photo.png/x` (directory
			// prefix) cannot coexist in a static output tree; any planned
			// destination that is a strict prefix of another (at a `/` boundary)
			// collides with it and fails closed.
			for (const [priorKey, prior] of outputMap) {
				const isDirFileCollision =
					priorKey.startsWith(`${outputKey}/`) ||
					outputKey.startsWith(`${priorKey}/`);
				if (isDirFileCollision && prior.destination !== destination) {
					throw new AttachmentError(
						"ATTACHMENT_COLLISION",
						`[ATTACHMENT_COLLISION] destination=${destination} conflicts=${prior.destination} ids=${prior.qualifiedId},${qualifiedId} expected=one output entry per destination actual=file and directory destinations collide fix=rename one of the colliding attachments; both source paths are named (ICR-OD-05=A, exit 5 family)`,
						[prior.sourceReal, sourceReal],
					);
				}
			}
			// Keep locale identity separate from the shared physical output path.
			const identity = `${qualifiedId}/${safety.normalized}`
				.normalize("NFC")
				.toLowerCase();
			const existing = outputMap.get(outputKey) ?? identities.get(identity);
			if (existing) {
				if (
					existing.qualifiedId !== qualifiedId ||
					existing.sourceReal !== sourceReal ||
					existing.destination !== destination
				) {
					throw new AttachmentError(
						"ATTACHMENT_COLLISION",
						`[ATTACHMENT_COLLISION] destination=${destination} ids=${existing.qualifiedId},${qualifiedId} sources=${existing.sourceReal}, ${sourceReal} expected=unique case-insensitive destination per locale fix=rename one of the colliding attachments; both source paths are named (ICR-OD-05=A, exit 5 family)`,
						[existing.sourceReal, sourceReal],
					);
				}
				deduplicated.push(existing);
				continue;
			}
			const record: PlannedAttachment = {
				qualifiedId,
				reference,
				sourceReal,
				destination,
			};
			outputMap.set(outputKey, record);
			identities.set(identity, record);
			files.push(record);
		}
	}

	files.sort((a, b) => compareCodeUnits(a.destination, b.destination));
	deduplicated.sort((a, b) => compareCodeUnits(a.destination, b.destination));
	return { files, deduplicated };
}
