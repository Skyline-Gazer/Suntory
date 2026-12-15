## Why

[#153](https://github.com/Skyline-Gazer/Suntory/pull/153) moved CI to Node 24, yet active R8 acceptance still requires a retired runtime, main waits for obsolete contexts and consumers see conflicting support claims. This first Pre-Alpha WP aligns those boundaries under [#21](https://github.com/Skyline-Gazer/Suntory/issues/21).

## What Changes

- Qualify and officially support only Node 24. Align package and starter engines on the evidenced minimum without an unsupported ceiling. Keep minimum-runtime and npm/pnpm qualification outside routine CI.
- Prepare the prospective R8.3 runtime amendment approved in principle and reuse only applicable evidence under existing gate identities.
- During authorized Apply only, remove the two retired Node 22 contexts from main ruleset 28763396 after prerequisite checks and verify the result by readback. Preserve dev and all other protections.
- Record the measured starting point for mandatory immediate successor `simplify-decouple-ci` ([#154](https://github.com/Skyline-Gazer/Suntory/issues/154) with [#53](https://github.com/Skyline-Gazer/Suntory/issues/53)).

## Capabilities

### New Capabilities

- `node-runtime-compatibility` — consistent runtime declarations, execution, protected checks and candidate evidence.

### Modified Capabilities

None. The local OpenSpec capability inventory is empty. Existing WP contracts retain their own authority.

## Impact

One WP and one independent acceptance gate. Affects manifests, localized guidance, runtime checks and the prospective R8 clause. One independent Gate Owner and a separate reviewer must be designated before dispatch. Neither may implement the candidate. No workflow split, diagnostics ([#16](https://github.com/Skyline-Gazer/Suntory/issues/16)), broader compatibility matrix, onboarding, historical replay, distribution, deployment, version change, release or lifecycle decision. Other Alpha obligations remain with their Issues.
