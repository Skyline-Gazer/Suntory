#!/usr/bin/env python3
"""devbox-install - one install entry point for every project on this DevBox.

Contract:
  * The project's own package manager is the default. Nothing is rewritten:
    no lockfile, no package.json, no CI config, no repo file at all.
  * Bun's Global Virtual Store is used only for projects an operator has
    explicitly enabled and fingerprinted in ~/.config/devbox-env/config.toml.
  * A failed install never silently switches backend.

Exit codes: 0 ok, 1 usage, 2 policy refusal, 3 install failed, 4 needs verify.
"""

from __future__ import annotations

import argparse
import json
import os
import shlex
import shutil
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from devbox import install_engine as IE  # noqa: E402
from devbox import policy as P  # noqa: E402

TOOL = "devbox-install"

DEFAULT_CONFIG = '''# DevBox shared-environment policy.  Read by devbox-install / devbox-clean.
version = 1

[install]
# "native" always wins unless a project below explicitly enables GVS.
default_backend = "native"
# Serialises every bun install so parallel agents cannot corrupt the store.
store_lock = "~/.cache/.bun/install/cache/.devbox-install.lock"
# Refuse a large install when the root filesystem is this full (percent).
space_warn_pct = 85
space_refuse_pct = 95

[install.projects."Skyline-Gazer/folixel"]
# GVS is a *local development* backend for this project only.  It is enabled
# after verification; see verified_* below.
gvs = "disabled"
lockfile = "package-lock.json"
lockfile_sha256 = ""
verified_bun = ""
verified_commit = ""
verified_at = ""
gvs_build = "not-run"
gvs_vitest = "not-run"
gvs_playwright = "not-run"
# Exactly the two paths folixel resolves from its own root without declaring
# them as dependencies; both are verified load-bearing, nothing else is hoisted.
public_hoist_pattern = ["tailwindcss", "@vitejs/plugin-react"]

[clean]
roots = ["~/workspace"]
agent_worktree_roots = ["~/.gemini/antigravity-cli/worktrees"]
# Files above this size are reported, never silently removed.
ignored_artifact_warn_bytes = 52428800
'''


def config_path(args) -> Path:
    return Path(args.config).expanduser() if getattr(args, "config", None) else P.CONFIG_PATH


def load(args) -> dict:
    return P.load_config(config_path(args))


def resolve_target(args) -> Path:
    target = Path(args.path).expanduser() if args.path else Path.cwd()
    if not target.exists():
        raise SystemExit(f"{TOOL}: no such path: {target}")
    return target


def print_verdict(project: P.Project, verdict: P.Verdict, verbose: bool) -> None:
    print(f"project      {project.path}")
    print(f"package      {project.name}")
    print(f"policy key   {project.key}")
    print(f"declared     {project.package_manager_field or '-'} ({project.backend_source})")
    print(f"lockfiles    {', '.join(sorted(project.lockfiles)) or 'none'}")
    print(f"node_modules {project.node_modules_backend or 'absent'}")
    print(f"backend      {verdict.backend or 'undecided'}")
    print(f"reason       {verdict.reason}")
    if verdict.command:
        print(f"command      {' '.join(shlex.quote(part) for part in verdict.command)}")
    if verbose:
        for note in verdict.notes:
            print(f"note         {note}")


def cmd_init(args) -> int:
    path = config_path(args)
    if path.exists() and not args.force:
        P.eprint(f"{TOOL}: {path} already exists (use --force to overwrite)")
        return 1
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(DEFAULT_CONFIG, encoding="utf-8")
    P.ensure_dirs()
    print(f"wrote {path}")
    return 0


def store_facts(policy: dict) -> dict:
    cache_dir = P.bun_cache_dir()
    links = cache_dir / "links"
    pnpm_store = P.pnpm_store_dir()
    info = {
        "bun": P.bun_version() or "missing",
        "bun_path": P.which("bun") or "missing",
        "bun_cache_dir": str(cache_dir),
        "store_links": str(links),
        "store_links_bytes": P.du_bytes(links) if links.exists() else 0,
        "store_links_entries": sum(1 for _ in links.iterdir()) if links.exists() else 0,
        "pnpm_store": str(pnpm_store),
        "pnpm_store_bytes": P.du_bytes(pnpm_store) if pnpm_store.exists() else 0,
    }
    return info


def cmd_doctor(args) -> int:
    policy = load(args)
    print(f"config        {config_path(args)}")
    print(f"state         {P.STATE_DIR}")
    facts = store_facts(policy)
    print(f"bun           {facts['bun']}  ({facts['bun_path']})")
    for manager in ("npm", "pnpm", "yarn", "node", "git", "flock"):
        found = P.which(manager) or "MISSING"
        version = ""
        if manager != "flock" and found != "MISSING":
            proc = P.run([manager, "--version"], timeout=30)
            version = (proc.stdout.splitlines() or [""])[0]
        print(f"{manager:<13} {found}  {version}")
    print(f"gvs store     {facts['store_links_entries']} entries, "
          f"{P.human_bytes(facts['store_links_bytes'])} at {facts['store_links']}")
    print(f"pnpm store    {P.human_bytes(facts['pnpm_store_bytes'])} at {facts['pnpm_store']}")
    disk = P.df_for(P.HOME)
    print(f"root fs       {disk.get('pcent', '?')}% used, "
          f"{P.human_bytes(disk.get('avail', 0))} available")
    projects = policy.get("install", {}).get("projects", {}) or {}
    verif_projects = policy.get("_verification", {}).get("projects", {}) or {}
    if not projects:
        print("projects      none configured (native backends only)")
    for key, entry in projects.items():
        verif = verif_projects.get(key, {})
        build = verif.get("build", entry.get("gvs_build", "not-run"))
        vitest = verif.get("vitest", entry.get("gvs_vitest", "not-run"))
        playwright = verif.get("playwright", entry.get("gvs_playwright", "not-run"))
        print(f"project       {key}: gvs={entry.get('gvs', 'disabled')} "
              f"build={build} vitest={vitest} playwright={playwright}")
    return 0


def iter_projects(policy: dict) -> list[Path]:
    roots = policy.get("clean", {}).get("roots", []) or []
    seen: list[Path] = []
    for raw in roots:
        root = Path(os.path.expandvars(os.path.expanduser(raw)))
        if not root.is_dir():
            continue
        for child in sorted(root.iterdir()):
            if (child / "package.json").is_file():
                seen.append(child)
    return seen


def cmd_status(args) -> int:
    policy = load(args)
    if args.all:
        targets = iter_projects(policy)
        if not targets:
            P.eprint(f"{TOOL}: no projects found under configured roots")
            return 1
    else:
        targets = [resolve_target(args)]
    rows = []
    for target in targets:
        if not (target / "package.json").is_file():
            P.eprint(f"{TOOL}: {target} has no package.json, skipped")
            continue
        project = P.detect_project(target)
        verdict = P.plan_install(project, policy)
        rows.append((project, verdict))
    if args.json:
        print(json.dumps([
            {
                "path": str(project.path),
                "key": project.key,
                "declared": project.package_manager_field,
                "backend_source": project.backend_source,
                "lockfiles": project.lockfiles,
                "node_modules": project.node_modules_backend,
                "backend": verdict.backend,
                "gvs": verdict.gvs,
                "reason": verdict.reason,
                "command": verdict.command,
                "notes": verdict.notes,
            }
            for project, verdict in rows
        ], indent=2))
        return 0
    for project, verdict in rows:
        print(f"{project.path.name:<28} {verdict.backend or 'undecided':<10} "
              f"{'GVS' if verdict.gvs else 'native':<7} {verdict.reason}")
    if not args.all and rows:
        print()
        print_verdict(rows[0][0], rows[0][1], verbose=True)
    return 0


def run_streaming(cmd: list[str], cwd: Path, log_path: Path, env: dict | None = None) -> int:
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("w", encoding="utf-8") as log:
        log.write(f"$ {shlex.join(cmd)}\n")
        log.flush()
        proc = subprocess.Popen(
            cmd, cwd=str(cwd), stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, text=True, bufsize=1, env=env,
        )
        assert proc.stdout is not None
        for line in proc.stdout:
            sys.stdout.write(line)
            log.write(line)
        proc.wait()
        log.write(f"\n[exit {proc.returncode}]\n")
    return proc.returncode


def node_modules_matches(project: P.Project, backend: str) -> bool:
    present = project.node_modules_backend
    if not present:
        return True
    if backend == "bun-gvs":
        return present == "bun"
    return present == backend


def cmd_install(args) -> int:
    if getattr(args, "reinstall", False):
        P.eprint(
            f"{TOOL}: PHASE_C_REINSTALL_DELETE_DISABLED: --reinstall (shutil.rmtree(node_modules)) "
            f"is fail-closed disabled in Phase C limited release"
        )
        return 2
    policy = load(args)
    target = resolve_target(args)
    fs_check = IE.check_install_target_fs(target)
    if not fs_check["allowed"]:
        P.eprint(f"{TOOL}: refusing {fs_check['fstype']} install target: {fs_check['target']} ({fs_check['reason']})")
        return 2
    if not (target / "package.json").is_file():
        P.eprint(f"{TOOL}: {target} has no package.json")
        return 2

    project = P.detect_project(target)
    verdict = P.plan_install(project, policy)

    if args.backend:
        if args.backend == "bun-gvs":
            entry = P.policy_project_entry(policy, project)
            if str(entry.get("gvs", "disabled")).lower() != "enabled":
                P.eprint(f"{TOOL}: --backend bun-gvs refused: "
                         f"{project.key} is not enabled in {config_path(args)}")
                return 2
            bunfig = (P.BUNFIG_DIR / f"{project.key.replace('/', '__')}.bunfig.toml"
                      if args.dry_run else P.write_bunfig(project, policy))
            verdict = P.Verdict("bun-gvs", "backend forced on the command line",
                                command=["bun", f"--config={bunfig}", "install",
                                         "--frozen-lockfile", "--linker=isolated"],
                                gvs=True)
            verdict.notes.append(f"bunfig from {bunfig}")
        else:
            chosen = args.backend
            cmd = P.native_command(chosen)
            if not cmd:
                P.eprint(f"{TOOL}: no install command known for requested backend {chosen}")
                return 2
            verdict = P.Verdict(chosen, "native backend forced on the command line",
                                command=cmd, notes=verdict.notes)

    if not verdict.backend:
        P.eprint(f"{TOOL}: refusing to install: {verdict.reason}")
        for note in verdict.notes:
            P.eprint(f"  note: {note}")
        return 2

    if not verdict.command:
        verdict.command = P.native_command(verdict.backend)
    if not verdict.command:
        P.eprint(f"{TOOL}: no install command known for backend {verdict.backend}")
        return 2

    if not args.backend:
        pm_align = IE.check_package_manager_alignment(target, verdict.backend)
        if not pm_align["ok"]:
            P.eprint(f"{TOOL}: refusing install: {pm_align['reason']}")
            return 2

    disk = P.df_for(P.HOME)
    install_cfg = policy.get("install", {})
    warn_pct = int(install_cfg.get("space_warn_pct", 85))
    refuse_pct = int(install_cfg.get("space_refuse_pct", 95))
    if disk.get("pcent", 0) >= refuse_pct:
        P.eprint(f"{TOOL}: root filesystem is {disk['pcent']}% full "
                 f"({P.human_bytes(disk['avail'])} free) — above the {refuse_pct}% "
                 f"refusal threshold in {config_path(args)}. Run devbox-clean report.")
        return 2
    if disk.get("pcent", 0) >= warn_pct:
        P.eprint(f"{TOOL}: warning: root filesystem {disk['pcent']}% full, "
                 f"{P.human_bytes(disk['avail'])} free")

    mismatch = not node_modules_matches(project, verdict.backend)
    if mismatch:
        P.eprint(f"{TOOL}: node_modules was built by {project.node_modules_backend}, "
                 f"the chosen backend is {verdict.backend}. "
                 f"PHASE_C_REINSTALL_DELETE_DISABLED: automatic node_modules deletion is forbidden.")
        return 2

    print_verdict(project, verdict, verbose=True)
    if args.dry_run:
        print(f"dry-run      would run: {' '.join(shlex.quote(p) for p in verdict.command)}")
        return 0

    if verdict.gvs:
        bunfig = P.write_bunfig(project, policy)
        print(f"bunfig       {bunfig}")

    P.ensure_dirs()
    stamp = time.strftime("%Y%m%d-%H%M%S")
    log_path = P.LOG_DIR / f"install-{project.path.name}-{stamp}.log"
    install_env = os.environ.copy()
    if getattr(args, "isolated_cache", False):
        iso_root = P.STATE_DIR / "isolated-cache" / f"{project.path.name}-{stamp}"
        iso_root.mkdir(parents=True, exist_ok=True)
        install_env["npm_config_store_dir"] = str(iso_root / "pnpm-store")
        install_env["npm_config_cache"] = str(iso_root / "npm-cache")
        install_env["BUN_INSTALL_CACHE_DIR"] = str(iso_root / "bun-cache")
        print(f"isolated     ext4 cache root = {iso_root}")

    lock_path = P.store_lock(policy) if verdict.backend in ("bun", "bun-gvs") else (P.STATE_DIR / f"store-{verdict.backend}.lock")
    started = time.time()
    try:
        with IE.store_flock(lock_path, timeout_sec=60.0):
            code = run_streaming(verdict.command, project.path, log_path, env=install_env)
    except TimeoutError as exc:
        P.eprint(f"{TOOL}: {exc}")
        return 2
    elapsed = time.time() - started
    print(f"install      exit {code} in {elapsed:.1f}s, log {log_path}")

    if code != 0:
        P.eprint(f"{TOOL}: {verdict.backend} install failed (exit {code}).")
        P.eprint(f"       The backend was NOT switched automatically.")
        P.eprint(f"       native fallback: devbox-install install {target} --backend "
                 f"{project.backend or 'npm'}")
        if args.fallback_on_error and verdict.backend == "bun-gvs":
            fb_backend = project.backend or "npm"
            P.eprint(f"{TOOL}: --fallback-on-error given, retrying with native "
                     f"{fb_backend}")
            native = P.native_command(fb_backend)
            fb_lock = P.STATE_DIR / f"store-{fb_backend}.lock"
            with IE.store_flock(fb_lock, timeout_sec=60.0):
                return run_streaming(native, project.path,
                                     log_path.with_name(log_path.stem + "-fallback.log"),
                                     env=install_env)
        return 3

    after = P.detect_project(target)
    if not node_modules_matches(after, verdict.backend):
        P.eprint(f"{TOOL}: install exited 0 but node_modules looks like "
                 f"{after.node_modules_backend}, expected {verdict.backend}")
        return 3
    print(f"verified     node_modules backend = {after.node_modules_backend or 'absent'}")
    return 0


def toml_value(value) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, list):
        return "[" + ", ".join(json.dumps(str(item)) for item in value) + "]"
    return json.dumps(str(value))


def write_verification(records: dict) -> Path:
    path = P.CONFIG_PATH.with_name("verification.toml")
    lines = ["# Written by `devbox-install verify`. Do not edit by hand;",
             "# re-run verify after a lockfile, bun or dependency change.",
             ""]
    for key in sorted(records):
        record = records[key]
        lines.append(f'[projects."{key}"]')
        for field, value in sorted(record.items()):
            lines.append(f"{field} = {toml_value(value)}")
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


def cmd_verify(args) -> int:
    policy = load(args)
    target = resolve_target(args)
    project = P.detect_project(target)
    entry = P.policy_project_entry(policy, project)
    if str(entry.get("gvs", "disabled")).lower() != "enabled":
        P.eprint(f"{TOOL}: {project.key} is not enabled for GVS in {config_path(args)}; "
                 f"set install.projects.\"{project.key}\".gvs = \"enabled\" first")
        return 2
    lockfile = entry.get("lockfile", "package-lock.json")
    if lockfile not in project.lockfiles:
        P.eprint(f"{TOOL}: {target} has no {lockfile}; cannot fingerprint")
        return 2
    if not P.which("bun"):
        P.eprint(f"{TOOL}: bun is not on PATH")
        return 2

    records = {
        key: dict(value)
        for key, value in (policy.get("_verification", {}).get("projects", {}) or {}).items()
    }
    head = project.git.head if project.git else ""
    record = {
        "lockfile": lockfile,
        "lockfile_sha256": project.lockfiles[lockfile],
        "bun": P.bun_version(),
        "commit": head,
        "verified_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "build": args.build,
        "vitest": args.vitest,
        "playwright": args.playwright,
    }
    if args.note:
        record["note"] = args.note
    records[project.key] = record
    if args.dry_run:
        print(f"dry-run      would record for {project.key}:")
        print(json.dumps(record, indent=2))
        return 0
    path = write_verification(records)
    print(f"recorded     {project.key} -> {path}")
    print(f"             lockfile {lockfile} sha256 {record['lockfile_sha256'][:16]}..., "
          f"bun {record['bun']}, commit {head[:12] or 'unknown'}")
    if "fail" in (args.build, args.vitest, args.playwright):
        P.eprint(f"{TOOL}: a recorded check failed; the project stays NOT READY even "
                 f"though the fingerprint is stored")
        return 4
    return 0


def cmd_plan(args) -> int:
    target = Path(args.path).expanduser() if getattr(args, "path", None) else Path.cwd()
    fs_check = IE.check_install_target_fs(target)
    if not fs_check["allowed"]:
        raise P.PolicyError(f"refusing {fs_check['fstype']} install target: {fs_check['target']} ({fs_check['reason']})")
    print(json.dumps({"fs_check": fs_check, "telemetry": IE.collect_toolchain_telemetry()}, indent=2))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog=TOOL,
        description="Single install entry point; keeps each project's native "
                    "package manager as the default backend.",
    )
    parser.add_argument("--config", help="policy file (default ~/.config/devbox-env/config.toml)")
    sub = parser.add_subparsers(dest="command", required=True)

    init = sub.add_parser("init", help="write the default policy file")
    init.add_argument("--force", action="store_true")
    init.set_defaults(func=cmd_init)

    status = sub.add_parser("status", help="show the backend decision for one or all projects")
    status.add_argument("path", nargs="?")
    status.add_argument("--all", action="store_true")
    status.add_argument("--json", action="store_true")
    status.set_defaults(func=cmd_status)

    doctor = sub.add_parser("doctor", help="environment, policy and store health")
    doctor.set_defaults(func=cmd_doctor)

    install = sub.add_parser("install", help="install dependencies")
    install.add_argument("path", nargs="?")
    install.add_argument("--dry-run", action="store_true")
    install.add_argument("--reinstall", action="store_true",
                         help="replace a node_modules built by another backend")
    install.add_argument("--backend", choices=["bun-gvs", "npm", "pnpm", "yarn", "bun"])
    install.add_argument("--fallback-on-error", action="store_true",
                         help="explicitly retry with the native backend when GVS fails")
    install.add_argument("--isolated-cache", action="store_true",
                         help="use an isolated ext4 cache directory")
    install.set_defaults(func=cmd_install)

    plan = sub.add_parser("plan", help="validate target filesystem and toolchain telemetry")
    plan.add_argument("--path", default=".")
    plan.set_defaults(func=cmd_plan)

    verify = sub.add_parser("verify", help="record a passing acceptance run")
    verify.add_argument("path", nargs="?")
    verify.add_argument("--build", choices=["pass", "fail", "not-run"], default="not-run")
    verify.add_argument("--vitest", choices=["pass", "fail", "not-run"], default="not-run")
    verify.add_argument("--playwright", choices=["pass", "fail", "not-run"], default="not-run")
    verify.add_argument("--note")
    verify.add_argument("--dry-run", action="store_true")
    verify.set_defaults(func=cmd_verify)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        return args.func(args)
    except P.PolicyError as error:
        P.eprint(f"{TOOL}: {error}")
        return 2
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.exit(main())
