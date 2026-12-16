# Averroes · initial 5.3 independent observations before evidence publication

**Limited local checkpoint only. Task 5.3 remains open. No Gate verdict.**

**Verified from disk**

- Candidate `300b08f1…`, tree `cbc117c6…`, archive SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.
- Baseline `352e4388…`, tree `4048854e…`, archive SHA-256 `6df08c7315220ab50c208e203ff334ac822bbc7540d735b63b6d6bf0fa36adde`.
- Active I4E contract `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`.
- Probe `2adc07dc…`, comparator `2cc00b5b…`, candidate JSON `d78148f2…`, baseline JSON `99e1c216…`, verification JSON `286318de…`.

**Counts and controls**

- 18 scenarios for candidate and baseline, comprising 8 expected successes, 8 expected failures and 2 record-only scenarios checked by the comparator. All comparator checks passed 20/20.
- 11 lexical controls passed on each side.
- Candidate artifacts 15/15 and baseline artifacts 11/11 matched recorded sizes and SHA-256 values independently. No missing, mismatched or unrecorded artifacts.
- Default-locale outputs matched byte-for-byte at all five S2 paths. S1, S3, S4 and S5 produced the recorded locale-qualified destinations. Collision, containment, cleanup and symlink-escape controls failed closed as expected.

**Limitations**

- The missing §1 originals and stale contractor receipt still block literal A3/§8 and predicate 10. Historical PASS was not inherited.
- Captures are not committed, and the report’s cited `manifest.sha256` does not exist. Committed-capture A3 evidence remains unmet.
- Proof is at real-publisher fixture level. Real builds, HTML link resolution, base-path deployment, full B6/security suites and predicate 11 were not executed. Packed-consumer proof remains separate.
- Logs contain result JSON without independent shell exit-status records. No rerun was performed.
