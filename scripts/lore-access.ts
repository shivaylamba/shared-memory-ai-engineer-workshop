import './lib/load-env.ts';
import { clientAs, serverRunning } from './lib/openlore.ts';
import { c, command, fail, heading } from './lib/ui.ts';

/**
 * Exercise 05: what each identity can see and do, measured by asking OpenLore as that identity.
 *   npm run lore:access
 */
if (!serverRunning()) fail('OpenLore is not running.', command('npm run lore:start'));
const IDENTITIES = ['opencode-reader', 'opencode-capture', 'opencode-payments', 'payments-dev', 'maintainer'];
const PROBES: { label: string; cmd: string }[] = [
  { label: 'read /standards', cmd: 'cat /standards/decisions/ADR-002-paygate-v2-adapter.md' },
  { label: 'read /knowledge', cmd: 'lore meta /knowledge' },
  { label: 'see the inbox', cmd: 'ls /proposals/inbox' },
  { label: 'read team notes', cmd: 'cat /teams/payments/paygate-v1-shutdown.md' },
  { label: 'write team notes', cmd: "echo probe > /teams/payments/access-probe.md && rm /teams/payments/access-probe.md" },
  { label: 'write /knowledge', cmd: "echo probe > /knowledge/access-probe.md && rm /knowledge/access-probe.md" },
  { label: 'publish proposal', cmd: "echo '# probe' | publish /proposals/access-probe.md" },
];
heading('Doc sets per identity (lore docsets)');
const rows: string[][] = [];
for (const identity of IDENTITIES) {
  const lore = clientAs(identity, 'workshop-access');
  try {
    const docsets = await lore.exec('lore docsets');
    console.log(`\n  ${c.bold(identity)}`);
    for (const line of docsets.stdout.split('\n').filter((l) => l.trim())) console.log(`    ${line}`);
    const row = [identity];
    for (const probe of PROBES) {
      const r = await lore.exec(probe.cmd);
      row.push(r.exitCode === 0 ? c.green('yes') : c.red('no '));
    }
    rows.push(row);
  } finally {
    await lore.close();
  }
}
// Remove probe proposals that capture identities were allowed to publish.
const maintainer = clientAs('maintainer', 'workshop-access');
await maintainer.exec('rm -f /proposals/inbox/access-probe.md');
await maintainer.close();
heading('What each identity can actually do (every cell is a real request)');
console.log(`  ${'identity'.padEnd(20)}${PROBES.map((p) => p.label.padEnd(18)).join('')}`);
for (const row of rows) console.log(`  ${row[0]!.padEnd(20)}${row.slice(1).map((v) => v + ' '.repeat(15)).join('')}`);
console.log(c.dim('\nAgents get least-privilege identities: readers cannot write; capture agents can only publish into the inbox; team notes are invisible outside the team.'));
