import './lib/load-env.ts';
import { findBinary, installBinary, LOCK, platformKey, writeServerConfig } from './lib/openlore.ts';
import { c, command, fail } from './lib/ui.ts';

/**
 * Downloads the pinned OpenLore server for this machine (macOS, Linux or Windows; x64 or arm64),
 * verifies its SHA-256 against openlore/openlore.lock.json and installs it into .workshop/bin.
 *   npm run lore:install
 *   OPENLORE_ARCHIVE=/path/to/openlore_<os>_<arch>.tar.gz npm run lore:install   (offline, e.g. from a USB stick)
 * `npm run setup` calls the same code. Standalone scripts: scripts/install-openlore.sh / .ps1.
 */
const existing = findBinary();
if (existing?.version === LOCK.version && !process.argv.includes('--force')) {
  console.log(c.green(`✔ OpenLore ${existing.version} already installed (${existing.source}: ${existing.path})`));
} else {
  console.log(`Installing OpenLore ${LOCK.version} for ${platformKey()}…`);
  try {
    const info = await installBinary((line) => console.log(c.dim(`  ${line}`)));
    console.log(c.green(`✔ Installed OpenLore ${info.version} to ${info.path}`));
  } catch (error) {
    fail((error as Error).message, `Download ${LOCK.downloadBase}/<asset> by hand and run OPENLORE_ARCHIVE=<file> npm run lore:install`);
  }
}
writeServerConfig();
console.log(`Next: ${command('npm run lore:start')}`);
