# McClintock · historical identity preflight

## Preflight scope

Owner-approved disposition at `079d410b2a2490d67d0b6174ba64cc4eeff396b0`, `apply-4/i4/gate-owner.md` SHA-256 `59cb46db89591f86b4ae8bef4d4bb83d6a8831e044b6fa3c6cefc99b310d6899`, governs task 5.3. Historical verdicts and records remain unchanged. Historical evidence cannot be inherited. Fresh evidence must be bound to the exact baseline and candidate identities, independently checked from disk, and cover every predicate.

## Authenticated historical anchors

| Identity | Git object | Verified digest |
|---|---|---|
| Product baseline commit | `352e4388e5ee061baf090021f2416002f0d04023` | Reachable from `dev` and assigned worktree |
| Original baseline tree | `4048854eab0fed325cc4780b0ee11f4472f36459` | Tree of `352e4388e…` |
| Baseline `attachment-containment.ts` | blob `01e1aed2432c596911d13890afe883398e738e05` | SHA-256 `b9c9876091c304406eee65d8cb171fa663277988d71ee22a8a69aeb48477135a` |
| Baseline `attachment-publisher.ts` | blob `c625905abf6d03be22725fa658da6c5717820fee` | SHA-256 `33546051c580acd53cffa9b215b413990db602dbad0c74a9c97a254cd6b90828` |
| Baseline `attachment-containment.test.mjs` | blob `c22d7884da901ae2ae145b918308ea0aa9f10599` | SHA-256 `b2e8cb31e53b888d6aab20464732e4bddb42dfc640d58274b58324758c04818f` |
| Active I4E contract | blob `25bbb4c3ec29585de1c95182e672456a91bf2b52` | SHA-256 `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968` |

The active I4E implementation, tests, and contract blobs are identical at last code commit `23629b83…`, round-3 tip `df107ea0…`, canonical `dev` `b6eec480…`, and assigned HEAD `300b08f1…`.

The assigned HEAD tree is `cbc117c6250d320cbdde3a002b1afd57be467c36`. The worktree is dirty in three unrelated dependency-compatibility files, so it is not yet a clean candidate identity for fresh capture binding.

## Historical RED/GREEN references

| Reference | Authentication result |
|---|---|
| Round-3 clean RED `wp-l5-i4e-clean-red-352e4388e.txt` | Blob `12f882269696c500e250c380eba79c9fd325d2d2`, SHA-256 `2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b`. Committed and binds baseline `352e4388e…` with exit 1. Usable as a historical reference only. |
| Round-3 candidate GREEN `wp-l5-i4e-candidate-green.txt` | Blob `5e70386552d0929c75401613cb9ed083ae8781e2`, SHA-256 `d2e286c3454cd323d301018dfd481482e6b0d041545e0ceb367bf8c41c7f3804`. Committed and binds code commit `23629b83…` with exit 0. Usable as a historical reference only. |
| Round-3 predicate-1 captures | Matrix SHA-256 `070e4f71b62ca15b9df2b5239d8785aaedb5e960d02efe2b33a0cbf097db45dd`, Astro build SHA-256 `4547c42bd9f12c2b1355075aa7b99a57fdc82513e364e0069b2dbade28179b58`. Committed and bind `352e4388e…` and `23629b83…`. |
| Round-2 overlay RED `wp-l5-i4e-red.txt` | SHA-256 `11b3d707bd7707e1ffc0befc2bea2b6d59625cf78565695ae34fbf2776ec8464`. Bytes authenticate, but the capture itself says baseline source files were overlaid on a candidate worktree. Cannot establish a clean-baseline run. |
| Round-2 GREEN `wp-l5-i4e-green.txt` | SHA-256 `3b86e0180151111ec99faf9badf4ef410dc2ea6b3779cd27c21fd23fd950336b`. Header binds earlier candidate `654ab0e7…`, tree `98cbd226…`. Cannot establish GREEN for `58143c5b…` or a fresh candidate. |
| Packed consumer capture | SHA-256 `ed95760e0e126a2ddcdc0259bd25c66e312f331bf89e93b0c5a996f7e1a88090`. Header binds earlier candidate `654ab0e7…`. Cannot serve as current-candidate packed proof. |

The historical Gate PASS exists at unreachable local commit `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84`. Its verdict and receipt authenticate as bytes, SHA-256 `61f02591…` and `e266e617…`. The object is absent from all refs. A4 and the Owner disposition prohibit inheritance.

The round-3 captures do not explicitly embed the regression-test blob or its SHA-256. Their association with test blob `b657d55b47133390dde001ca97768904b599beb9` (file SHA-256 `6ebc6eddaf6e9f554e59eec37669701c6988f9a68977eb8bd5005bc4ffe7949d`) is supported by the candidate commit and capture header, yet fresh captures should bind source blobs directly.

## Unauthenticated or invalid identities

- The §1 original capture SHA-256 `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7` is absent from all **27,192 current local Git blobs**, including unreachable objects.
- The §1 original probe SHA-256 `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700` is also absent.
- The retained contractor JSON is blob `139189ee…`, SHA-256 `170e3899…`, and still contains three mismatched recorded digests for the contract, RED, and GREEN captures. It cannot be used as evidence and triggers fail-closed under A3 and §8 when relied upon.
- Historical execution state, scratch worktree cleanliness, and original runtime events cannot be reconstructed from Git objects alone.

## Fresh task 5.3 requirements

Fresh captures must bind the authenticated baseline commit and tree, the final clean candidate commit and tree, the exact implementation and test blobs, the contract digest, and the packed consumer artifact or source identity. They must include SHA-256 values recomputed from committed files on disk. The missing §1 originals and historical Gate PASS must remain referenced only as defective historical facts and must not supply current proof.

No fresh candidate-bound capture set exists yet, and the assigned worktree is dirty. This preflight establishes which historical identities remain usable as anchors and which fail closed. It makes no task 5.3 or final gate verdict.
