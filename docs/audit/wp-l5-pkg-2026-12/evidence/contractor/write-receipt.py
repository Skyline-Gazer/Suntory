import hashlib, json, pathlib, subprocess, sys

root=pathlib.Path(sys.argv[1])
destination=pathlib.Path('/home/ian/workspace/suntory-continuity/receipts')
pr=sys.argv[2]
archive=root/'suntory-theme-6.17.0.tgz'
sha=hashlib.sha256(archive.read_bytes()).hexdigest()
head,tree=(root/'revision.txt').read_text().splitlines()
git=lambda *args: subprocess.check_output(['git',*args],text=True).strip()
assert git('rev-parse','HEAD')==head
assert git('rev-parse','HEAD^{tree}')==tree
remote=git('ls-remote','canonical','refs/heads/l5-pkg').split()[0]
assert remote==head
assert sha==hashlib.sha256((root/'repro-pack'/archive.name).read_bytes()).hexdigest()
def log(name): return str(root/name)
def finding(what,command,output,code):
    for name in ([output] if isinstance(output,str) else output): assert (root/name).is_file(),name
    return dict(observation=what,command=command,output=[log(name) for name in ([output] if isinstance(output,str) else output)],exit_code=code)
def row(ident,fixture,positive,negative):
    return dict(id=ident,fixture=fixture,contractor_result='VERIFIED',positive=positive,negative=negative)
artifacts='python3 "$evidence/artifacts.py" "$evidence"'
controls='python3 "$evidence/controls.py" "$evidence"'
identity='python3 "$evidence/identity-controls.py" "$evidence"'
harness='bash "$scratch/verify-candidate.sh" "$evidence"'
rows=[
 row('P-01','Actual candidate tarball and inventory mutations',
     finding('301 package members, required built entries, schema, declarations, metadata and authored runtime sources present',
         [harness,artifacts],['pack.json','boundary.log','artifacts.log'],0),
     finding('npm pack omitted an injected starter, docs, scripts, environment file, gallery asset and source test',artifacts,'artifacts.log',0)),
 row('P-02','Installed Astro starter and an export matrix route',
     finding('Integration, layout, Footer, CSS, built collections, schema, projection, CLI and metadata were evaluated from the installed artifact',
         [controls,'node --input-type=module -e \'await import("suntory-theme/bin/cli.mjs")\'','node --input-type=module -e \'await import("suntory-theme/package.json",{with:{type:"json"}})\''],
         ['controls.log','packed-positive.log','cli-export.log','metadata-export.log'],0),
     finding('Internal schema path and both legacy exports were refused with ERR_PACKAGE_PATH_NOT_EXPORTED',controls,'controls.log',1)),
 row('P-03','Packed manifest, installer logs, bad lifecycle manifest',
     finding('No theme install-phase script executed or was declared. Prepack ran for tarball creation.',harness,['pack.log','boundary.log','npm.log','pnpm.log'],0),
     finding('Postinstall added to a fixture manifest was rejected by the actual audit', 'pnpm test:package-boundary','boundary.log',0)),
 row('P-04','Tarball manifest and inventory, repository lockfile, optional tool and consumer adapter builds',
     finding('Identical frozen resolutions in both lockfile documents. Core peers came from the starter and no adapter came from the theme. A consumer-owned Cloudflare adapter built separately.',
         ['node "$evidence/lock-audit.mjs"','npm install --prefer-offline --no-audit --registry https://registry.npmjs.org "$evidence/suntory-theme-6.17.0.tgz"','npm run build'],
         ['lock-audit.log','adapter-install.log','adapter-build.log','sharp-tree.log','typescript-tree.log'],0),
     [finding('Adapter in dependencies, optionalDependencies, bundling fields or vendored paths was rejected','pnpm test:package-boundary','boundary.log',0),
      finding('With the optional checker absent, declining its installation produced Astro’s actionable diagnostic instead of a crash','printf \'n\\n\' | ./node_modules/.bin/astro check','optional-check.log',1)]),
 row('P-05','Clean npm starter outside the workspace and without a deployment adapter',
     finding('Official-registry install and base-path build succeeded. Installed bytes matched the tarball.',[harness,artifacts],['npm.log','artifacts.log'],0),
     finding('Source-link substitution was rejected by the installed-artifact check',identity,'identity-controls.log',0)),
 row('P-06','Clean pnpm starter outside the workspace and without a deployment adapter',
     finding('Official-registry install and base-path build succeeded. The pnpm store path was inside the isolated site and the package bytes matched.',[harness,artifacts],['pnpm.log','artifacts.log'],0),
     finding('Source-link substitution was rejected by the installed-artifact check',identity,'identity-controls.log',0)),
 row('P-07','In-repository starter copied into both clean sites',
     finding('Starter built through the exports and documents consumer adapter configuration. The independent adapter build succeeded.',[harness,controls],['npm.log','pnpm.log','packed-positive.log','adapter-build.log'],0),
     [finding('Undeclared deep import was refused',controls,'controls.log',1),
      finding('An edit under the installed node_modules package was detected',identity,'identity-controls.log',0)]),
 row('P-08','User-owned content, config, data and public paths plus a bundle collision',
     finding('Upgrade left author files and git status identical with both managers. Positive bundle copied one attachment.',
         ['python3 "$evidence/upgrade.py" "$evidence" npm','python3 "$evidence/upgrade.py" "$evidence" pnpm',controls],
         ['npm-upgrade.log','pnpm-upgrade.log','npm-user-tree-upgrade.json','pnpm-user-tree-upgrade.status','packed-positive.log'],0),
     finding('Attachment collision failed with ATTACHMENT_OUTPUT_COLLISION and the rendered file kept its generated contents',controls,'packed-attachment-collision.log',1)),
 row('P-09','Isolated npm and pnpm sites, synthetic predecessor version 6.16.99, actual 6.17.0 candidate',
     finding('Version transitions and file inventories matched at predecessor, upgrade and rollback with both managers',
         ['python3 "$evidence/upgrade.py" "$evidence" npm','python3 "$evidence/upgrade.py" "$evidence" pnpm'],
         [f'{m}-user-tree-{s}.{ext}' for m in ['npm','pnpm'] for s in ['previous','upgrade','rollback'] for ext in ['json','status']],0),
     finding('Both managers’ user-tree hash comparisons rejected an intentional data-file modification',
         ['python3 "$evidence/upgrade.py" "$evidence" npm','python3 "$evidence/upgrade.py" "$evidence" pnpm'],['npm-upgrade.log','pnpm-upgrade.log'],0)),
 row('P-10','Unrelated working directory with a deliberately invalid decoy YAML file',
     finding('Both builds used Astro’s --root, loaded starter config and emitted the configured locale in the Atom feed',[harness,controls],['npm.log','pnpm.log','packed-positive.log'],0),
     finding('An unknown field in the actual site config failed setup, while the unrelated invalid decoy did not affect the build',controls,'packed-config-unknown.log',1)),
 row('P-11','Both consumers built at /blog/, plus live browser search',
     finding('Robots, feeds, sitemap and discovery links used /blog/. Real Pagefind search for Welcome returned /blog/posts/hello/.',
         [artifacts,'BASE_URL=/blog/ npm run preview -- --host 127.0.0.1 --port 4367','node "$evidence/search-check.mjs"'],['artifacts.log','browser-search-final.log'],0),
     finding('Root-locked sitemap URLs were rejected in each consumer',artifacts,'artifacts.log',0)),
 row('P-12','Installed fixtures for every publication flag, public projection, legacy gallery and bundle containment',
     finding('Draft and private routes were absent. Noindex and unlisted routes remained direct-only for discovery. Visible control and bundle shipped, with exact en feed identity. Secret and private preview fields stayed out of the projection.',
         controls,['controls.log','packed-positive.log'],0),
     finding('Legacy password, gallery and escaping or missing attachment controls stopped packed builds',
         [controls,'bash "$evidence/containment-schema.sh" "$evidence"'],['packed-gallery.log','packed-legacy-password.log','packed-attachment-missing.log','packed-attachment-escape.log','packed-attachment-collision.log'],1)),
 row('P-13','Installed diagnostics fixtures and exact frozen configuration baseline',
     finding('Recognized legacyComments warned with OUT-0488 and removal guidance while build completed. Explicit empty-content mode warned and built.',
         [controls,'bash "$evidence/content-root.sh" "$evidence"','node "$evidence/config-tdd.mjs" "$evidence"'],
         ['packed-config-removed.log','content-root-allowed.log','config-tdd.log'],0),
     finding('Unknown config or frontmatter, duplicate route or identity, missing feed ID, missing config, missing cached schema, content root or attachment all stopped the packed build',
         [controls,'bash "$evidence/content-root.sh" "$evidence"','bash "$evidence/containment-schema.sh" "$evidence"'],
         ['packed-config-unknown.log','packed-unknown-frontmatter.log','packed-duplicate-route.log','packed-duplicate-feed-id.log','packed-declared-id-missing.log','packed-config-missing.log','packed-schema-missing.log','content-root-missing.log','packed-attachment-missing.log'],1)),
 row('P-14','Exact tarball asset inventory and a derived ledger view containing the original matching rows',
     finding('The repository provenance checker accepted all shipped source assets. A clean exact-commit archive repacked to the identical tarball.',artifacts,['artifacts.log','reproducibility.log'],0),
     finding('An added asset without a ledger row failed the same provenance checker',artifacts,'artifacts.log',1))]
assert len(rows)==14
assert (root/'packed-schema-missing.exit').read_text().strip()=='1'
assert (root/'packed-attachment-escape.exit').read_text().strip()=='1'
assert 'CONTENT_SCHEMA_MISSING' in (root/'packed-schema-missing.log').read_text()
assert 'Pagefind search Welcome' in (root/'browser-search-final.log').read_text()

required=['repo-build','frozen-workflow','code-groups','check','type-check','biome','links','link-fixtures','security','controls','npm-upgrade','pnpm-upgrade','content-root','adapter-build']
assert all((root/(name+'.exit')).read_text().strip()=='0' for name in required)
record=dict(
    work_package='WP-L5-PKG',gate='GATE-L5-PKG',contract_sha256='9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418',
    baseline=dict(commit='9c37b6258ca350638e06474e722e28f36b4157af',tree='f48fefab99fc55d182f12afed500eda28428445d'),
    candidate=dict(commit=head,tree=tree,remote='canonical',ref='refs/heads/l5-pkg',remote_commit=remote,pull_request=pr,base='dev'),
    artifact=dict(path=str(archive),sha256=sha,inventory=log('pack.json'),installed_byte_identity=log('artifacts.log'),metadata_images=log('metadata-images.log'),verified_member_count=301),
    evidence_root=str(root),evidence_shell={'scratch':str(root.parent),'evidence':str(root),'repo':str(pathlib.Path.cwd())},
    checks={name:dict(exit=0,log=log(name+'.log')) for name in required},predicates=rows,
    tdd=dict(
        red_replayed=dict(baseline='9c37b6258ca350638e06474e722e28f36b4157af',outputs=[
            str(root.parent/'manifest-red.log'),str(root.parent/'candidate-a6860c9aa'/'inventory-red.log'),log('config-tdd.log'),str(root.parent/'candidate-ef668b04f'/'packed-schema-missing.log')],
            note='The baseline rejected package identity and membership and lacked the required removed-key diagnostic. Pre-edit chronology for changes inherited from the interrupted session was unavailable.'),
        green=[log('boundary.log'),log('config-tdd.log'),log('controls.log')],
        retrospective_regression='Install-phase scripts were already absent at baseline. The synthetic postinstall declaration was rejected by the audit.',
        documentation_checks=[log('links.log'),log('link-fixtures.log')]),
    findings=[
        'The clean consumers resolve Sharp via Astro and TypeScript via the Svelte toolchain. The theme declares these as optional peers and includes neither as a runtime dependency. The direct Astro and Svelte dependencies are starter-owned.',
        'The rollback fixture uses a synthetic previous-version tarball, with candidate payload and a predecessor manifest version. There is no previous published Suntory tarball.',
        'The clean npm install reported an upstream MDX peer-range warning while resolving dependencies. Both clean builds and the consumer-owned adapter build completed with their installed versions.',
        'Local tests ran with Node v24.22.3. The GitHub runner, independent Gate Owner and integrated revision remain separate verification steps.',
        'The two-build determinism and feed clock counters are telemetry under the existing Pre-Alpha budget check. Consult the measured output rather than treating these counters as verified determinism.',
    ],independent_acceptance='PENDING')
destination.mkdir(exist_ok=True)
base='wp-l5-pkg-contractor-receipt'
(destination/(base+'-2026-12-12.json')).write_text(json.dumps(record,indent=2)+'\n')
(destination/('wp-l5-pkg-contractor-summary-2026-12-12.md')).write_text(f'''# WP-L5-PKG contractor delivery

PR {pr} targets `dev` under `GATE-L5-PKG`.
Commit `{head}` and tree `{tree}` were verified against `canonical/l5-pkg`.

The npm tarball at `{archive}` has SHA-256 `{sha}`.
All 301 packed files matched both clean consumer installations. The same
candidate packed from an exact Git archive produced identical bytes.
The receipt records P-01 through P-14, the fixture commands, and their
positive and negative results.

The lockfile retained every baseline resolution and snapshot. A separately
configured Cloudflare adapter built locally. The upgrade and rollback hash
test uses a synthetic predecessor because no earlier public package exists.

Repository build, security, type, Astro, link, Biome, frozen package and
browser checks completed successfully. Independent acceptance and GitHub
checks are pending. The JSON receipt records the provenance of
the replayed baseline test results.
''')
print(destination/(base+'-2026-12-12.json'))
