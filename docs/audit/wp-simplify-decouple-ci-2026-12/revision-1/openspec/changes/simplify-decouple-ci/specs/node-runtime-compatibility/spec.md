## MODIFIED Requirements

### Requirement: Prospective packed-theme evidence
After prospective applicability amendment activation, the R8.3 runtime predicate for changes affecting packed publication, its inputs or its verification, unknown scope and release candidates SHALL require genuine Node 24 packed-step success separately at the candidate and integrated dev revisions. The existing R8 gate retains adjudication and all unrelated predicates.

#### Scenario: Reusable execution
- **WHEN** retained evidence binds the exact revision, run attempt, runtime, packed inputs, assertions and successful step to each applicable required revision
- **THEN** the verifier accepts applicable observations once and confirms canonical URL and locale isolation violations each fail for the intended reason

#### Scenario: Ineligible execution
- **WHEN** only a green job, a skipped step, ordinary site output, an unrelated SHA, a Node 22 result or incomplete evidence is available
- **THEN** no prospective PASS is issued and historical verdicts remain unchanged

#### Scenario: Proven exclusion
- **WHEN** the amendment is active and a complete comparison proves the change cannot affect the packed consumer, its publication behavior, inputs or verification
- **THEN** record the comparison and NOT APPLICABLE reason without claiming a packed PASS

#### Scenario: Applicable or uncertain change
- **WHEN** either revision affects packed behavior or its controls, or applicability cannot be excluded
- **THEN** require the named Node 24 packed step and both meaningful controls separately on the candidate and integrated dev revision, retaining the existing unconditional rule until activation
