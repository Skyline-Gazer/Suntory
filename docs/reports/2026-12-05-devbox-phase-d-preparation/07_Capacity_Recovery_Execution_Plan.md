# Package A — historical capacity recovery

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

**Execution blocked.** The A1 observation is not a cleanup authorization and the approved Phase C entry point has no mutating implementation. No alternate deletion command is proposed. A later maintenance implementation must be independently qualified and explicitly authorized for the exact manifest. Until then the exact executable command is:

```sh
devbox-clean tmp-clean --dry-run
sha256sum "$PRIVATE_BATCH_MANIFEST"
df -B1 /tmp "$APPROVED_ARCHIVE_ROOT"
df -i /tmp "$APPROVED_ARCHIVE_ROOT"
```

1. Identify each tree's generating command and owner, repository/common-dir and task/session links, clean or dirty status, unique objects or evidence, and allowed retention. Enumerate candidate metadata using no-follow directory-relative traversal, pin mount ID and device/inode for every path, audit symlinks, special files and cross-tree hard links. Reconcile actual quota impact against allocated blocks and link counts. Preserve ambiguous content.
2. Obtain explicit approval for batch SHA, a dedicated window, identified writer quiescence, an archive destination and qualified executor release. The destination must be on independently checked disk-backed storage. Measure both archive and full restore staging upper bounds, including sparse extents, metadata and inode needs, while preserving reserve for concurrent production writes. Abort on filesystem/owner/path drift, insufficient space/inodes, scope ambiguity or any live writer/handle.
3. For an approved, link-safe batch, archive with GNU tar using `--acls --xattrs --numeric-owner --sparse --one-file-system` from a verified parent into a new private archive on that device. Hash and list it, then extract into a separate empty private directory. Compare file bytes, links and metadata against the manifest, and validate Git integrity if applicable. Do not extract into /tmp during rehearsal. If replay needs incompatible privileges or quota, retain the source and use an approved alternate restoration location.
4. Immediately recheck all identities, active refs and archive hash while the writers remain excluded. A changing snapshot cannot be made safe by a final scan alone. Run only the future approved manifest-bound executor. Abort the remaining queue on partial failure. Record result per object, measure user quota and inode deltas immediately and after a representative workload. Keep archive and original manifest through acceptance. Restore the exact lost batch from the checked archive in an approved window only if the original location is empty and capacity is sufficient. Preserve conflicting paths and use staged recovery when needed.

Residual risks are newly started writers, loss of unmapped task/session data, and overstated recovery from shared allocations. A1 is a small prospect. Larger capacity recovery requires provenance of the multi-GiB roots and substantially more verified scope.

A private disposable ext4 fixture passed GNU tar copy, extract, byte comparison, mode and hard-link identity checks. No historical target was archived. This rehearsal does not qualify restore for live target data or its ownership, xattrs or ACLs.
