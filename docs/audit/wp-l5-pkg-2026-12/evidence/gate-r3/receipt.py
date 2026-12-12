from pathlib import Path as P
import json,os,datetime,hashlib,re,tarfile,subprocess
S=P.cwd(); C=P(os.environ['C']); R=P(os.environ['R']); H=os.environ['H']; O=os.environ['O']; B=os.environ['L5_BASELINE']
def read(p):return P(p).read_text().strip()
def sha(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
def data(p):return json.loads(read(p))
contract=sha(C/'dispatch/wp-l5-pkg-cbe-contract.md')
assert contract=='9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418'
h,t=read('id').split()
assert h==H and t=='6e4b2d32eba89433e0127ed5e5bb0ea739f0d07f'
assert subprocess.check_output(['git','-C',R,'rev-parse','HEAD','HEAD^{tree}']).decode().strip()==read('id')
assert not subprocess.check_output(['git','-C',R,'status','--porcelain'])
assert data('runtime.json')==dict(model='gpt-6.3-astra',effort='high')
tar='suntory-theme-6.17.0.tgz'
with tarfile.open(tar) as f:members={m.name:hashlib.sha256(f.extractfile(m).read()).hexdigest() for m in f}
assert len(members)==301
integration=members['package/dist/integration/index.js']
ci=[]
for x in data('latest/rules.json')[0]['parameters']['required_status_checks']:
 m=[a for a in data('latest/checks.json') if a['name']==x['context'] and a['app']==x['integration_id'] and a['head_sha']==H]
 assert len(m)==1 and m[0]['status']=='completed' and m[0]['conclusion']=='success'
 ci+=m
pr=data('latest/pr.json')
assert pr['head']==H and pr['base_commit']==B and len(ci)==5
checks={}
def record(n,cmd,rc,cwd=S):
 p=S/(n+'.log')
 checks[n]=dict(command=cmd,cwd=str(cwd),exit_code=int(rc),output=str(p),sha256=sha(p))
for p in S.glob('*.command'):
 n=p.stem
 record(n,read(p),read(n+'.exit'),read(n+'.cwd'))
for n in ['controls','more','final-controls']:
 for k,rc in re.findall(r'^(\S+) exit (\d+)$',read(n+'.log'),re.M):record(k,'BASE_URL=/blog/ pnpm/node_modules/.bin/astro build --root "$S/pnpm" via '+n+'.py',rc)
for n in ['packed-attachment-escape','packed-schema-missing']:record(n,'BASE_URL=/blog/ pnpm/node_modules/.bin/astro build --root "$S/pnpm" via containment-schema.sh',read(n+'.exit'))
matrix={m:data(m+'-matrix.json') for m in ['npm','pnpm','oldsite']}
for m,rows in matrix.items():
 for row in rows:
  assert row['ok']
  record(row['tag'],'BASE_URL=/blog/ '+' '.join(row['cmd']),row['exit'])
for row in data('new-results.json'):
 assert row['passed']
 record(row['fixture'],'BASE_URL=/blog/ '+' '.join(row['command']),row['exit'])
for m in ['npm','pnpm']:record(m+'-same','BASE_URL=/blog/ '+m+'/node_modules/.bin/astro build --root "$S/'+m+'" --force',0)
for n in 'artifacts audit green lock verify strict direct bad-fixtures npm pnpm adapterRegistry adapter-server oldsite previous npm-upgrade pnpm-cycle schema close controls more final-controls matrix-npm matrix-pnpm matrix-oldsite same containment security browser packed-unit build links frozen code-groups rebuilt'.split():assert checks[n]['exit_code']==0,n
assert '31 passed' in read('code-groups.log')
assert checks['red']['exit_code']==checks['optional']['exit_code']==1
assert len(set(sha(p) for p in S.glob('*-user-tree-*.json')))==len(set(sha(p) for p in S.glob('*-user-tree-*.status')))==1
assert len(list(S.glob('*-user-tree-*.json')))==6
digest=sha('npm-user-tree-upgrade.json')
pred=[]
def row(name,fixture,actual,neg,keys):
 id='P-%02d'%(len(pred)+1)
 pred.append(dict(id=id,name=name,source='Frozen contract §5 '+id,fixture=fixture,observation=actual,negative_control=neg,gate_result='PASS',executions=[dict(check=k,**checks[k]) for k in keys.split()]))
row('Membership','Clean candidate archive and npm pack with prepack','301 files match dry run and both installs. Built entries, declarations, schema, components, CSS and metadata present.','Injected starter, gallery, docs, scripts, .env, spec and development README excluded. Missing integration and forbidden paths refused.','artifacts audit green verify')
row('Exports','Installed ESM imports, CLI and Astro page','Exact nine keys. Both managers resolve all. Starter evaluates integration and collections. Page uses config, projection, layout, footer and CSS.','Deep and both legacy imports failed with ERR_PACKAGE_PATH_NOT_EXPORTED.','audit controls packed-positive starter-deny')
row('Install scripts','Packed manifest and observable installs','No theme preinstall, install, postinstall or prepare hook. Only producer prepack generates the package.','Postinstall marker rejected in disposable manifest.','npm pnpm audit bad-fixtures')
row('Dependencies and adapter','§3.3, isolated pnpm, optional checker and consumer Cloudflare','Only direct icon utility edge removed. Selective hoisting exclusion prevents theme resolution while astro-icon resolves it. YAML used. Peers correct. Adapter absent. Consumer static and server builds passed.','All six fields refused. Bundled and vendored inventories rejected. Absent checker reported required packages on declining installation, exit 1.','lock audit strict verify optional bad-fixtures adapterRegistry adapter-server red green pnpm')
for m in ['npm','pnpm']:
 row(m+' consumer','Fresh starter with local tarball via devbox-install '+m,'No adapter or prior output. Built 20 pages from all 301 verified files.','External source link and modified installed bytes refused. ',m+' audit verify')
row('Starter','In-repo starter copied to isolated sites','Uses declared exports only. README covers consumer installation and configuration of Cloudflare. Static default and server control built.','Deep config import failed. Edited installed entry failed identity check.','npm pnpm adapterRegistry adapter-server starter-deny audit')
row('Author data','§3.5 six author paths','Nine files and Git status preserved in both consumers.','ATTACHMENT_OUTPUT_COLLISION rejected index.html overwrite and retained generated page.','npm-upgrade pnpm-cycle close controls packed-attachment-collision')
row('Upgrade and rollback','Synthetic 6.16.99 to 6.17.0 and back','Six equal SHA-256 snapshots. '+digest,'Both detected a deliberate data file mutation.','previous npm-upgrade pnpm-cycle close')
row('Root resolution','Unrelated cwd with invalid decoy and explicit --root','Real title rendered. Decoy absent across output.','Unknown key in actual site config failed.','npm pnpm final-controls decoy-real packed-config-unknown')
row('Base path','BASE_URL=/blog/','Robots, RSS, Atom, sitemap, discovery and Pagefind passed. Chromium returned /blog/posts/hello/ for Welcome.','Root-locked sitemap mutation rejected twice.','audit rebuilt browser')
row('Visibility and containment','E3–E5 packed posts, routes, client graph and attachment markers','Quoted flags suppressed both pages and attachments in both managers. Boolean false, aliases, tags, flow and regular posts published. Exact public and nested byte paths verified.','Parent leaked both markers. Candidate denied protected links and nested sources, external escapes, collisions, legacy password, gallery and client config. Invalid string and duplicate keys failed with no bytes.','red green direct security controls packed-positive packed-gallery packed-legacy-password client-config matrix-oldsite oldsite-qd matrix-npm matrix-pnpm npm-qd pnpm-qd npm-space pnpm-space npm-string pnpm-string npm-dupe pnpm-dupe containment new-link new-nested new-valid new-external new-lexical new-collision new-missing new-draftlink same npm-same pnpm-same packed-attachment-escape audit')
row('Diagnostics','§3.6 and OD-PKG-05 through installed builds','Existing empty root warns and succeeds. Missing with opt-in succeeds. Nonempty builds unchanged. Aliases warn. legacyComments warns with removal step and no config change for three values.','Missing root without opt-in, unknown config or frontmatter, absent schema, missing asset, duplicate slug and feed conflicts rejected. Both source paths named. Identity codes 2 and 5, Astro process exit 1.','packed-unit controls packed-unknown-frontmatter packed-duplicate-route packed-duplicate-feed-id decoded packed-declared-id-missing packed-attachment-missing packed-schema-missing packed-config-missing default-config packed-config-unknown packed-config-removed audit alias oldsite-empty npm-empty pnpm-empty npm-missing pnpm-missing npm-allowed pnpm-allowed')
row('Provenance','Extracted src/assets and applicable ledger rows','Repository provenance script verified 15 assets. Other inventory checked for media.','Unlicensed SVG rejected with missing provenance entry, exit 1.','audit')
session='orca_session_id:416b464b-025e-4605-9d80-4b493de987f4'
findings=[
'P-04 FIXED. The only parent lock delta is the direct @iconify/utils importer deletion. Baseline package resolutions and snapshots match. The strict consumer has no direct theme resolution and astro-icon resolves 3.1.8 transitively. Repository resolution stays 3.1.7.',
'P-12 FIXED. Parent d50d7d1 copied posts/qd/clip.bin and posts/qp/clip.bin while hiding their pages. Candidate scanned 196 files per consumer with no marker. The broader valid matrix published only the five public controls. F-29 and F-30 remain fixed. Protected sources gave ATTACHMENT_PROTECTED_SOURCE and an outside link gave ATTACHMENT_SYMLINK_ESCAPE with zero matching bytes.',
'P-13 FIXED. The parent warned then failed rendering About. Both new installs emitted CONTENT_ROOT_EMPTY and completed. Missing roots gave CONTENT_ROOT_MISSING unless explicitly allowed.'
]
limits=[
'Linux with Node 24.22.3, npm 11.19.1, consumer pnpm 10.34.9 and repository pnpm 12.23.0. Existing build tools were linked into scratch exports and copied for repository regression. The consumer installs were isolated. No disk-blocked checks.',
'devbox-install used npm ci and pnpm install --frozen-lockfile with local file dependencies and lock inputs adapted from the prior scratch fixtures. No dependency trees or outputs were reused for consumers. The npm @astrojs/mdx 8.2.0 peer warning for Astro 7.4.14 occurred on both revisions. No peer override flag. Both built.',
'The first Cloudflare fixture lacked four optional platform records under Wrangler. The successful retry used fresh official registry metadata for the same versions. A failed metadata lookup during diagnosis used the environment default mirror. No successful install relied on that retry. The first bundled-copy control retained the adapter as a development dependency and npm omitted the copy. The corrected negative fixture put it in runtime and bundled fields only, and the audit rejected both 381-file bad inventories.',
'The predecessor is the candidate repacked as 6.16.99. A stale synthetic lock version caused pnpm to reject the first rollback. After matching the version to the predecessor, the full cycle passed with strict store checks. No real published predecessor, deployment or integrated revision was tested.',
'The preliminary Contractor red.final also failed on absent dist. Checked log digests, prepack and red.confirm. The preliminary green lock incorrectly included a direct 3.1.8 edge. Verified its removal in strict and independently ran selective hoisting exclusion. Neither preliminary run was counted as passing evidence.'
]
prior=data(C/'reports/wp-l5-pkg-independent-review-verification-2026-12-12.json')
evidence={str(p.relative_to(S)):sha(p) for p in [*S.glob('*.py'),*S.glob('*.sh'),*S.glob('*.mjs'),*S.glob('*.status'),*S.glob('*.json'),*S.glob('latest/*'),S/'run',S/'env',S/'npm/config.test.mjs',S/'original/pack.json',S/'suntory.config.yaml',S/'adapter/astro.config.mjs',S/'adapter/package-lock.json',S/'npm/package-lock.json',S/'pnpm/pnpm-lock.yaml',S/'pnpm/.npmrc'] if p.is_file()}
assert len(pred)==14
regression='45 focused tests, 112 frozen workflow tests, 27 security tests, 21 installed config and identity tests, 5 link fixtures and 31 Playwright tests passed. Repository build and link check passed. Pagefind returned the expected result in the packed site.'
assert sum(map(int,re.findall('ℹ pass (\\d+)',read('frozen.log'))))==112
tdd='Applied the three final test files to a prepacked parent export. Only YAML visibility, empty root and dependency classification failed, 42 of 45 passed. Candidate 45 of 45 passed, zero skipped. Packed comparisons and negative controls independently establish the observed behaviors.'
out=dict(work_package='WP-L5-PKG',gate='GATE-L5-PKG',verdict='PASS',issued_at_utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),role='Independent Gate Owner',orchestration_session=session,dispatch='ctx_d55b72438641',task='task_aa629d8d07fe',runtime=data('runtime.json'),contract_sha256=contract,approval='External Owner record verified, see close.log',baseline=dict(commit=B,tree='f48fefab99fc55d182f12afed500eda28428445d'),candidate=dict(commit=H,tree=t),pull_request=dict(number=127,**pr,disposition='HOLD',merge_authority=False),artifact=dict(path=str(S/tar),sha256=sha(tar),verified_member_count=len(members),integration_sha256=integration,members_sha256=members,inventory=str(S/'pack.json'),dry_run=str(S/'dry.json')),parent=dict(commit=O,tree='6e85cd8666fa1ba4ea75960aeec17cebe3bfba7a',tarball_sha256=sha('original/'+tar)),visibility_and_roots=matrix,containment=data('new-results.json'),findings=findings,limitations=limits,predicates=pred,unexecuted_mandatory_predicates=[],required_ci=ci,ci_evidence=['latest/rules.json','latest/pr.json','latest/checks.json','latest/required.log','close.log'],prior_review=dict(provenance='Historical records unchanged, no prior verdict inherited. F-18 alias and tag cases now publish correctly.',dispositions={f['id']:f['verdict'] if f['id'] not in ['F-29','F-30'] else 'FIXED' for f in prior['findings']}),tdd=tdd,evidence_root=str(S),supporting_files_sha256=evidence,checks=checks,regression=regression,user_hashes=data('npm-user-tree-upgrade.json'),replay='Use a fresh scratch folder and redirect S and temp paths in env and run. Keep gate-r2 npm, pnpm and adapter lock inputs next to it. Create detached old at O. Run artifacts, copy source/starter to npm, pnpm, oldsite and adapter and create the invalid decoy. Use install.sh per site and platform.mjs for the adapter before devbox-install. Run audit before mutations. Execute the matrix for each site before direct. Run controls, more, final-controls and schema in order on pnpm. Run containment on npm. Run previous, npm-upgrade and pnpm-cycle before rebuilt, browser and same. Use the final lock.py and negative.mjs. Initial failed setup attempts are diagnostic only. Regression uses a disposable clone at H, build before frozen and code-groups. Commands, cwd, full logs and exits are in checks. The source and original directories are disposable git archives. Only the original archive receives the final test files after packing.')
path=C/'receipts/wp-l5-pkg-gate-receipt-2026-12-12-r3.json'
summary=path.with_name('wp-l5-pkg-gate-summary-2026-12-12-r3.md')
lines=['# GATE-L5-PKG independent revalidation · 12 December 2026 · round 3','','**PASS for WP-L5-PKG. All 14 predicates executed and passed. PR #127 remains on HOLD.** No merge, publication or deployment is authorized.','','Independent Gate Owner '+session+' · Codex gpt-6.3-astra, High effort','','- Contract SHA-256 '+contract,'- Baseline '+B,'- Candidate '+H,'- Tree '+t,'- Tarball SHA-256 '+sha(tar)+' · 301 members verified byte for byte under npm and pnpm','- Packed integration SHA-256 '+integration,'','## Remediation findings','',*['- '+x for x in findings],'','## Contract results','','| Predicate | Result | Observed | Negative control |','|---|---|---|---|']
for p in pred:lines.append(f"| {p['id']} {p['name']} | {p['gate_result']} | {p['observation']} | {p['negative_control']} |")
lines.extend(['','## Required checks on the exact candidate','','The dev ruleset requires GitHub Actions app 15368 for all five checks.','','| Check | Status | Conclusion |','|---|---|---|',*[f"| [{c['name']}]({c['html_url']}) | {c['status']} | {c['conclusion']} |" for c in ci],'',regression,'',tdd,'','## Execution notes','',*['- '+x for x in limits],'','Earlier nonblocking dispositions are preserved. The JSON receipt contains per-fixture commands, exit codes, output paths, digests and the complete inventory.','','- Receipt '+str(path),'- Evidence '+str(S)])
assert not path.exists() and not summary.exists()
with path.open('x') as f:json.dump(out,f,indent=2,ensure_ascii=False);f.write('\n')
with summary.open('x') as f:f.write('\n'.join(lines)+'\n')
assert data(path)==out and read(summary)=='\n'.join(lines)
print(path,sha(path),summary,sha(summary))
