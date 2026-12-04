import koffi from "koffi";

const LOCK_EX = 2;
const LOCK_NB = 4;
const LOCK_UN = 8;

let flockBinding;

function flockCall() {
  if (flockBinding) return flockBinding;
  const libName = process.platform === "darwin" ? "libSystem.B.dylib" : "libc.so.6";
  const lib = koffi.load(libName);
  flockBinding = lib.func("int flock(int fd, int op)");
  return flockBinding;
}

/** @returns {{ ok: true } | { ok: false, wouldBlock: boolean, errno: number }} */
export function tryFlockExclusive(fd) {
  const flock = flockCall();
  const r = flock(fd, LOCK_EX | LOCK_NB);
  if (r === 0) return { ok: true };
  const errno = koffi.errno();
  return { ok: false, wouldBlock: errno === 11 || errno === 35, errno };
}

/** @returns {{ ok: true } | { ok: false, errno: number }} */
export function flockUnlockExclusive(fd) {
  const flock = flockCall();
  const r = flock(fd, LOCK_UN);
  if (r === 0) return { ok: true };
  const errno = koffi.errno();
  return { ok: false, errno };
}