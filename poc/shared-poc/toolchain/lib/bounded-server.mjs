import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * PID/PGID-tracked bounded dev server runner (MC-07: cleanup via pgid, not pattern scan).
 */
export class BoundedServerRun {
  constructor() {
    this.pid = null;
    this.pgid = null;
    this.logPath = null;
  }

  async start({ cwd, command, args, logPath, env = process.env }) {
    this.logPath = logPath;
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    const out = fs.openSync(logPath, "w");
    const child = spawn(command, args, {
      cwd,
      env,
      detached: true,
      stdio: ["ignore", out, out],
    });
    child.unref();
    this.pid = child.pid;
    // process group id for setsid-style cleanup
    try {
      this.pgid = execFileSync("ps", ["-o", "pgid=", "-p", String(this.pid)], { encoding: "utf8" }).trim();
    } catch {
      this.pgid = String(this.pid);
    }
    return { pid: this.pid, pgid: this.pgid };
  }

  async waitReady(probeUrl, { attempts = 60, intervalMs = 500 } = {}) {
    for (let i = 0; i < attempts; i += 1) {
      try {
        const res = await fetch(probeUrl);
        if (res.status === 200) return { ready: true, status: res.status };
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, intervalMs));
    }
    return { ready: false, status: null };
  }

  /** Terminate process group; verify no children remain for this pgid. */
  stop() {
    if (!this.pid) return { stopped: true, orphans: [] };
    try {
      process.kill(-Number(this.pgid), "SIGTERM");
    } catch {
      try {
        process.kill(this.pid, "SIGTERM");
      } catch {
        // already dead
      }
    }
    const orphans = this.listPgidPids().filter((p) => p !== this.pid);
    for (const opid of orphans) {
      try {
        process.kill(opid, "SIGKILL");
      } catch {
        // ignore
      }
    }
    const after = this.listPgidPids();
    this.pid = null;
    return { stopped: after.length === 0, orphans: after };
  }

  listPgidPids() {
    if (!this.pgid) return [];
    try {
      const out = execFileSync("ps", ["-o", "pid=", "--pgid", String(this.pgid)], { encoding: "utf8" });
      return out
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => Number(s));
    } catch {
      return [];
    }
  }
}

/** Negative control: orphan child must be detected and terminated by exact PID. */
export function spawnTrackedOrphan() {
  const child = spawn(process.execPath, ["-e", "setInterval(()=>{}, 1e9)"], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  const pid = child.pid;
  return {
    pid,
    cleanup: () => {
      let pgid = String(pid);
      try {
        pgid = execFileSync("ps", ["-o", "pgid=", "-p", String(pid)], { encoding: "utf8" }).trim();
      } catch {
        /* use pid */
      }
      try {
        process.kill(-Number(pgid), "SIGKILL");
      } catch {
        try {
          process.kill(pid, "SIGKILL");
        } catch {
          /* already dead */
        }
      }
    },
    isAlive() {
      try {
        process.kill(pid, 0);
        return true;
      } catch {
        return false;
      }
    },
  };
}