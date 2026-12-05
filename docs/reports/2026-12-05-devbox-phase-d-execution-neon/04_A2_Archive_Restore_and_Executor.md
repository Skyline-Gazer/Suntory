# A2 archive, restore and executor

Status: REVIEW · Created/Updated: 2026-12-05 · Project: Suntory #28 · Baseline: [Frozen dispatch](https://github.com/Skyline-Gazer/Suntory/tree/5079d9a51510e7d4e6ac30c2c068afaad1725659/docs/reports/2026-12-05-devbox-phase-d-execution)

| Inherited archive | File bytes | SHA-256 matched its receipt |
|---|---:|---|
| A-01 | 395,280,256 | `30f3b1a3e1d2fa3ef5756f3e6f16cfe334c312555f5747a12932d2fbf73dd3fa` |
| A-02 | 228,284,842 | `e29878c44f52df9b03d6af2d5086333edc42c67309fd4982a6060605861f725d` |
| A-03 | 112,714,037 | `1a961f2022cd549300cfefb596a110fb30f54134568752a7446c985185fa6980` |
| A-04 | 823,938,405 | `fffc8c08fa666fbf2362aa9222a1040b68c44df966b0ae0fd9b7b464c2476599` |

Archive directory mode 0700. Receipt weights total 1,560,217,540 file bytes. Retained restore directories and executor test directories were empty at inspection. Inherited receipts report matching restore counts and an A-02 fsck result. Count equality does not establish content, hard-link topology, xattrs, ACLs, sparse layout or Git access equivalence. This execution did not copy a historical source or extract an inherited archive. Retain the sources and all four archives.

A disposable ext4 GNU tar rehearsal exited 0. It compared content, hard-link identity, symlink target, mode, ownership, user xattr, sparse allocation and restored Git object bytes, then ran Git fsck. Output archive SHA-256 `8a4c2f4c54c37c0b7b532510e3484aafe82c8a91342f71d889e03138e3b0cd11`, 40,960 B. No nontrivial ACL or archived historical project was exercised in that fixture.

Inherited future executor file SHA-256 `9651ff8e68284a23f80050a922c384f3fac44d1ded02db635201b4d00e480791` is **rejected**. In a sealed Bubblewrap fixture, incorrect manifest digest returned 3 and preserved the fixture. With matching hashes, the executor returned 0 and removed a disposable root despite `execution_authorized=false`, `restore_verified=false` and unrelated archive bytes. A two-entry fixture returned 7 on the second root only after removing the first. Source corroborates a root device/inode check and path-based walk with no per-object manifest binding. No qualified replacement SHA exists. No historical path was writable in the test namespace. The deployed Phase C Clean remains the existing dry-run tool.
