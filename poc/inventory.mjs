import { createHash } from 'node:crypto';
import { lstat, readdir, readFile, readlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [root, ...paths] = process.argv.slice(2);
const inventory = [];
async function collect(path) {
  const entry = join(root, path);
  const stat = await lstat(entry);
  const mode = stat.mode & 0o777;
  if (stat.isSymbolicLink()) {
    inventory.push({ path, mode, link: await readlink(entry) });
  } else if (stat.isDirectory()) {
    inventory.push({ path, mode, directory: true });
    for (const name of (await readdir(entry)).sort()) await collect(join(path, name));
  } else {
    const sha256 = createHash('sha256').update(await readFile(entry)).digest('hex');
    inventory.push({ path, mode, size: stat.size, sha256 });
  }
}
for (const path of paths.sort()) {
  const absolute = resolve(root, path);
  if (absolute !== resolve(root) && !absolute.startsWith(`${resolve(root)}/`)) throw new Error(`Outside inventory root: ${path}`);
  await collect(path);
}
console.log(JSON.stringify(inventory, null, 2));
