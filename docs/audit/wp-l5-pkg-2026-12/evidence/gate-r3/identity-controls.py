import hashlib,pathlib,shutil,sys,tarfile
evidence=pathlib.Path(sys.argv[1]); repo=pathlib.Path.cwd()
work=evidence/'identity-fixture'; (work/'node_modules').mkdir(parents=True)
package=work/'node_modules/suntory-theme'
tarball=evidence/'suntory-theme-6.17.0.tgz'
with tarfile.open(tarball) as tar:
    expected=hashlib.sha256(tar.extractfile('package/index.mjs').read()).hexdigest()
def check(tested):
    root=tested.resolve()
    assert root.is_relative_to(work), 'source link points outside isolated consumer'
    assert hashlib.sha256((root/'index.mjs').read_bytes()).hexdigest()==expected, 'installed bytes differ from tarball'
def negative(label):
    try: check(package)
    except AssertionError as error: print(label,'rejected:',error)
    else: raise AssertionError(f'{label} accepted')
package.symlink_to(repo,target_is_directory=True)
negative('Source link')
package.unlink()
shutil.copytree(evidence/'extracted/package',package)
check(package)
with (package/'index.mjs').open('ab') as f: f.write(b'\n// mutation\n')
negative('node_modules edit')
