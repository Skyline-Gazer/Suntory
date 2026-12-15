# WP-L5-I4D contract delta v1.1 — D2 restated as a boundary guarantee, and the percent-decoding removed (2026-12-14)

Amends `docs/wp-l5-i4d-contract.md` (`a2432562…`). Issued after the Contractor reported, correctly and
against its own interest, that D2's predicted RED does not fire: the baseline build **succeeds** with a
percent-encoded payload instead of throwing. GC reproduced the measurement before writing this.

## 1. What was measured

At `ce93f7085`, with the base plugin and the real markdown pipeline:

| Input form | Result |
| --- | --- |
| `[mail](mailto:测试@例え.jp)` | protected anchor; payload is base64 of `%E6%B5%8B…` |
| `<mailto:测试@例え.jp>` (autolink) | same — percent-encoded before the plugin sees it |
| `[mail][m]` with `[m]: mailto:测试@例え.jp` | same |
| `[mail](mailto:测试@例え.jp "x")` | same |
| `<a href="mailto:测试@例え.jp">` as raw HTML | untouched — raw HTML is not an element node, so the plugin never visits it |

So no markdown authoring form reaches `btoa` with non-Latin-1 input, and raw HTML bypasses the plugin
entirely. **D2's premise — "a post containing a non-ASCII mailto link fails the build" — is false.**

What *is* true, measured at the plugin's own boundary: feeding the base transformer an element whose
`href` is `mailto:测试@例え.jp` throws `InvalidCharacterError: Invalid character`. The plugin's contract
is "encode the href you are given"; the base violates it for any caller that does not pre-escape. That
is a real structural defect, and it is where D2 belongs.

## 2. D2 restated

**D2 — the plugin encodes any href it is given.** `base64Encode` must accept arbitrary UTF-8 and
produce base64 of its UTF-8 bytes; the generated decoder must restore the original text. It must not
depend on the caller having percent-encoded the href first.

Observables:

- **Unit, at the plugin boundary — this is D2's RED.** Transform an element with
  `href="mailto:测试@例え.jp"`. At `ce93f7085` this throws `InvalidCharacterError`. After the change it
  produces a protected anchor whose payload decodes to the original address.
- **Build, retained obligation.** A fixture post with a markdown non-ASCII mailto link builds, yields
  a protected anchor, and the decoded href is a valid `mailto:` that resolves to the same address.
  Either the raw address or its percent-encoding is acceptable. **The base also passes this**; it is
  not a RED and must not be presented as one.

**Classification: `NOT_VERIFIED_ORDER`** for the end-to-end path, with the measurement in §1 recorded
as the reason. The unit RED in this section is the evidence that binds.

## 3. The percent-decoding is removed

Commits `cd548a97f` and `2eedbca3e` added logic that decodes `%8x/%9x/%Ax/%Fx` runs in the recipient
before `?`. It is **not required** and must be removed:

- it is not part of upstream PR #745, which changed only the encoder and the decoder;
- it changes the payload of every markdown-authored non-ASCII link, which the base already handles
  correctly;
- its heuristic can rewrite a literal escape in a recipient, and no requirement asks for it.

After removal, a markdown-authored link keeps the base payload (the percent-encoded form) and still
works. `src/plugins/rehype-email-protection.mjs` may change only in `base64Encode` and in the
generated decoder's text. The recipient handling returns to `href.replace("mailto:", "")`.

## 4. Unchanged

D1, D3 and D4 stand exactly as written, including their observables and their REDs. The rest of the
contract's bytes are untouched. This delta is committed with the code and is part of the basis.

## 5. One open question the Contractor must answer, not fix

The Contractor reported that seven packed ML1 assertions could not be run because their fixture build
failed on **both** revisions. Report the exact command, the failure text and whether the failure is
environmental (disk, missing packed artifact, network) or caused by this work package. Do not weaken or
delete those assertions, and do not treat an unrunnable check as a pass.
