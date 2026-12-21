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

#### Scenario: Distinct revision identities
- **WHEN** a provisional candidate head is tested through a verified merge with the current base
- **THEN** bind the head and base to the tested merge SHA, parents and tree and require separate actual integrated dev SHA, tree, event, attempt, packed assertions and both controls even for equal trees

#### Scenario: Interrupted or broader qualification
- **WHEN** consecutive pushes cancel one attempt or integrated scope grows beyond candidate scope
- **THEN** preserve each revision obligation, require complete same-event recovery on its original identity and withhold PASS for any missing side without crediting a later push or simulated merge

#### Scenario: Manual release qualification
- **WHEN** dispatch policy and the selected immutable RC differ
- **THEN** require every producing job to verify the same RC SHA and tree, record policy separately and preserve linked candidate and integrated evidence without substitution

#### Scenario: Fresh dev lineage
- **WHEN** the rewrite branch lacks a matching prospective activation
- **THEN** enforce the existing runtime and packed obligations without inheriting exclusions or receipts from #175
