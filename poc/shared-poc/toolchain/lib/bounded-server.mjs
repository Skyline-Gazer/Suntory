import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function sleepMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * PID/PGID-tracked bounded dev server runner (MC-07: cleanup via pgid, not pattern scan).
 */
export class BoundedServerRun {
  constructor() {
    this.pid = null;
    this.pgid = null;
    this.logFd = null;
    this.logPath = null;
  }

  async start({ cwd, command, args, logPath, env = process.env }) {
    this.logPath = logPath;
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    this.logFd = fs.openSync(logPath, "w");
    const child = spawn(command, args, {
      cwd,
      env,
      detached: true,
      stdio: ["ignore", this.logFd, this.logFd],
    });
    child.unref();
    this.pid = child.pid;
    try {
      this.pgid = execFileSync("ps", ["-o", "pgid=", "-p", String(this.pid)], { encoding: "utf8" }).trim();
    } catch {
      this.pgid = String(this.pid);
    }
    return { pid: this.pid, pgid: this.pgid };
  }

  async waitReady(probeUrl, { attempts = 60, intervalMs = 500, timeoutMs = 3000 } = {}) {
    for (let i = 0; i < attempts; i += 1) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), timeoutMs);
        const res = await fetch(probeUrl, { signal: ctrl.signal });
        clearTimeout(t);
        if (res.status === 200) return { ready: true, status: res.status };
      } catch {
        // retry
      }
      await sleepMs(intervalMs);
    }
    return { ready: false, status: null };
  }

  listPgidPids() {
    if (!this.pgid) return [];
    try {
      const out = execFileSync("ps", ["-o", "pid=", "-g", String(this.pgid)], { encoding: "utf8" });
      return out
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => Number(s));
    } catch {
      return [];
    }
  }

  /** Terminate full process group; escalate to SIGKILL when needed. */
  async stop({ graceMs = 500 } = {}) {
    if (!this.pid) return { stopped: true, orphans: [] };
    const pgid = Number(this.pgid);
    try {
      process.kill(-pgid, "SIGTERM");
    } catch {
      try {
        process.kill(this.pid, "SIGTERM");
      } catch {
        /* */
      }
    }
    await sleepMs(graceMs);
    let survivors = this.listPgidPids();
    if (survivors.length > 0) {
      try {
        process.kill(-pgid, "SIGKILL");
      } catch {
        for (const p of survivors) {
          try {
            process.kill(p, "SIGKILL");
          } catch {
            /* */
          }
        }
      }
      await sleepMs(100);
      survivors = this.listPgidPids();
    }
    if (this.logFd != null) {
      try {
        fs.closeSync(this.logFd);
      } catch {
        /* */
      }
      this.logFd = null;
    }
    this.pid = null;
    return { stopped: survivors.length === 0, orphans: survivors };
  }
}

/** Spawn a detached orphan for negative-control tests. */
export function spawnTrackedOrphan() {
  const child = spawn(process.execPath, ["-e", "setInterval(()=>{}, 1e9)"], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  const pid = child.pid;
  let pgid = String(pid);
  try {
    pgid = execFileSync("ps", ["-o", "pgid=", "-p", String(pid)], { encoding: "utf8" }).trim();
  } catch {
    /* */
  }
  return {
    pid,
    pgid,
    isAlive() {
      try {
        process.kill(pid, 0);
        return true;
      } catch {
        return false;
      }
    },
    async cleanup() {
      const pg = Number(pgid);
      try {
        process.kill(-pg, "SIGTERM");
      } catch {
        try {
          process.kill(pid, "SIGTERM");
        } catch {
          /* */
        }
      }
      await sleepMs(200);
      if (this.isAlive()) {
        try {
          process.kill(-pg, "SIGKILL");
        } catch {
          try {
            process.kill(pid, "SIGKILL");
          } catch {
            /* */
          }
        }
      }
    },
  };
}