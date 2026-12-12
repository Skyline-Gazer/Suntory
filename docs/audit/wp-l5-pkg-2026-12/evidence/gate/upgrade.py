import hashlib,json,pathlib,subprocess,sys
root=pathlib.Path(sys.argv[1]); manager=sys.argv[2]; site=root/manager
paths=['content','suntory.config.yaml','data','public','astro.config.mjs','src/content.config.ts']
def snapshot():
    files=set()
    for name in paths:
        p=site/name
        if p.is_file(): files.add(p)
        elif p.is_dir(): files.update(p for p in p.rglob('*') if p.is_file())
    return {str(p.relative_to(site)): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(files)}
def install(tar,version):
    command=[manager,*(['install','--no-audit'] if manager=='npm' else ['add']),'--prefer-offline','--registry','https://registry.npmjs.org',str(tar)]
    print(command, flush=True)
    subprocess.run(command,cwd=site,check=True)
    assert json.loads((site/'node_modules/suntory-theme/package.json').read_text())['version']==version
for folder in ['data','public']:
    p=site/folder
    p.mkdir(exist_ok=True)
    (p/'preserve.txt').write_text(f'user-owned {folder}\n')
subprocess.run(["git","init","--quiet"], cwd=site, check=True)
subprocess.run(["git","add","--",*paths], cwd=site, check=True)
status=lambda: subprocess.check_output(["git","status","--short","--",*paths],cwd=site,text=True)
expected_status=status()
expected=snapshot()
for step,tar,version in [
    ('previous',root/'suntory-theme-6.16.99.tgz','6.16.99'),
    ('upgrade',root/'suntory-theme-6.17.0.tgz','6.17.0'),
    ('rollback',root/'suntory-theme-6.16.99.tgz','6.16.99'),
]:
    install(tar,version)
    got=snapshot()
    (root/f'{manager}-user-tree-{step}.json').write_text(json.dumps(got,indent=2)+'\n')
    assert got==expected, step
    assert status()==expected_status, step
    (root/f'{manager}-user-tree-{step}.status').write_text(status())
probe=site/'data/preserve.txt'
original=probe.read_bytes()
try:
    probe.write_bytes(b'changed by negative control\n')
    try: assert snapshot()==expected
    except AssertionError: print(manager,'hash comparison rejected intentional modification',flush=True)
    else: raise AssertionError('modified user file accepted')
finally:
    probe.write_bytes(original)
install(root/'suntory-theme-6.17.0.tgz','6.17.0')
