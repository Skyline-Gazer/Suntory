python3 - "$S" <<'PY'
import json, pathlib, shutil, subprocess, sys, tarfile
root = pathlib.Path(sys.argv[1])
archive = root / "suntory-theme-6.17.0.tgz"
work = root / "predecessor-staging"
if work.exists(): shutil.rmtree(work)
work.mkdir()
with tarfile.open(archive) as tar:
    tar.extractall(work, filter="data")
pkg = work / "package"
manifest = json.loads((pkg / "package.json").read_text())
manifest["version"] = "6.16.99"
(pkg / "package.json").write_text(json.dumps(manifest, indent=2) + "\n")
subprocess.run(
    ["npm", "pack", "--ignore-scripts", "--pack-destination", str(root)],
    cwd=pkg,
    check=True,
)
assert (root / "suntory-theme-6.16.99.tgz").is_file()
print("synthetic predecessor", root / "suntory-theme-6.16.99.tgz")
PY
