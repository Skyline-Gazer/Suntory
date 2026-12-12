import hashlib, json, pathlib, re, shutil, subprocess, sys, tarfile

root = pathlib.Path(sys.argv[1])
repo = pathlib.Path.cwd()
archive = root / 'suntory-theme-6.17.0.tgz'
with tarfile.open(archive) as tar:
    files = {m.name.removeprefix('package/'): tar.extractfile(m).read() for m in tar.getmembers() if m.isfile()}
    tar.extractall(root / 'extracted', filter='data')
inventory = json.loads((root / 'pack.json').read_text())[0]
assert {item['path'] for item in inventory['files']} == files.keys()
for manager in ('npm', 'pnpm'):
    fixture = root / manager
    install = (fixture / 'node_modules/suntory-theme').resolve()
    assert install.is_relative_to(fixture), install
    assert len(files) == len([p for p in install.rglob('*') if p.is_file() and p.relative_to(install).parts[0] != 'node_modules'])
    for path, data in files.items():
        assert (install / path).read_bytes() == data, (manager, path)
    print(manager, len(files), 'tarball members match installed bytes', install)
    assert not (fixture / 'node_modules/@astrojs/cloudflare').exists()
    data = json.loads((fixture / 'package.json').read_text())
    assert set(['astro','@astrojs/svelte','svelte']).issubset(data['dependencies'])
    for name in ['@astrojs/check', 'typescript']:
        assert not (install / 'node_modules' / name).exists()
    dist = fixture / 'dist'
    def check_base(read):
        for name in ['rss.xml','atom.xml','sitemap-0.xml','sitemap-index.xml']:
            xml = read(name)
            links = re.findall(r'https://example\.test[^<"\s]*', xml)
            assert links and all(url.startswith('https://example.test/blog/') for url in links), (name, links)
        assert 'https://example.test/blog/sitemap-index.xml' in read('robots.txt')
        assert '/blog/pagefind/pagefind.js' in read('index.html')
        for name in ['rss.xml','atom.xml']:
            assert re.search(r'<link[^>]+href="(?:https://example\.test)?/blog/'+name+r'"',read('index.html'))
    read = lambda name: (dist/name).read_text()
    check_base(read)
    assert (dist/'pagefind/pagefind-entry.json').is_file()
    try:
        check_base(lambda name: read(name).replace('https://example.test/blog/', 'https://example.test/', 1) if name == 'sitemap-0.xml' else read(name))
    except AssertionError as e:
        print(manager, 'root-locked control rejected:', e.args[0][0])
    else:
        raise AssertionError('root-locked sitemap accepted')
    print(manager, 'base path surfaces and discovery passed')

staging = root/'inventory-fixture'
shutil.copytree(root/'extracted/package', staging)
for path in ('starter/blocked.txt', 'scripts/blocked.js', 'docs/blocked.md', '.env.test', 'public/gallery/blocked.txt', 'src/components/blocked.spec.ts', 'src/components/README.md'):
    f = staging/path
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text('fixture\n')
output = subprocess.check_output(['npm','pack','--dry-run','--json','--ignore-scripts'], cwd=staging, text=True)
mutated = json.loads(output)[0]
assert {p['path'] for p in mutated['files']} == files.keys()
print('npm pack excludes injected prohibited paths')

audit_root = root/'provenance-fixture'
shutil.copytree(root/'extracted/package/src/assets', audit_root/'src/assets')
for folder in ('scripts','docs','public'):
    (audit_root/folder).mkdir()
shutil.copy(repo/'scripts/check-asset-provenance.mjs',audit_root/'scripts')
ledger = (repo/'docs/asset-provenance.md').read_text()
(audit_root/'docs/asset-provenance.md').write_text('\n'.join(
    line for line in ledger.splitlines() if not line.startswith('| `public/')
))
for name in files:
    if re.search(r'\.(png|jpe?g|webp|avif|gif|woff2?|ttf|otf|svg)$',name,re.I):
        assert name.startswith('src/assets/'), name
command = ['node','scripts/check-asset-provenance.mjs']
subprocess.run(command, cwd=audit_root, check=True)
(audit_root/'src/assets/unlicensed.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
bad = subprocess.run(command, cwd=audit_root, text=True, capture_output=True)
assert bad.returncode == 1 and 'Missing provenance entry: src/assets/unlicensed.svg' in bad.stderr
print('provenance negative rejected', bad.returncode, bad.stderr.strip())
