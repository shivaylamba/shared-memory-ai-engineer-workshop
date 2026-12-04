import './lib/load-env.ts';
import { readLoreActivity } from '../evaluation/openlore-events.ts';
import { knownIdentities } from './lib/openlore.ts';
import { OPENLORE_ANALYTICS } from './lib/paths.ts';
import { c, heading, parseArgs } from './lib/ui.ts';

/**
 * Retrieval, as the server saw it: which identity read or searched what (OpenLore's analytics log).
 *   npm run lore:activity                 every identity, last 12 hours
 *   npm run lore:activity -- --identity opencode-reader --hours 2
 *   npm run lore:activity -- --all        also list the maintainer's (review and drift tools') reads
 */
const { flags } = parseArgs(process.argv.slice(2));
const hours = Number(flags.hours) > 0 ? Number(flags.hours) : 12;
const since = new Date(Date.now() - hours * 3_600_000);
const identities = typeof flags.identity === 'string' ? [flags.identity] : knownIdentities().map((i) => i.name);
heading(`Knowledge retrieval in the last ${hours} h (from OpenLore's own event log)`);
let any = false;
for (const identity of identities) {
  const a = readLoreActivity(OPENLORE_ANALYTICS, identity, since);
  if (!a.available) {
    console.log(c.yellow(`  ${a.reason}`));
    break;
  }
  if (a.reads.length + a.searches.length + a.writes.length === 0) continue;
  any = true;
  const docs = new Map<string, number>();
  for (const r of a.reads) docs.set(r.path, (docs.get(r.path) ?? 0) + 1);
  console.log(`\n  ${c.bold(identity)}  ${a.reads.length} reads · ${a.searches.length} searches · ${a.writes.length} writes · ${a.reads.reduce((s, r) => s + r.bytes, 0)} bytes read`);
  // The maintainer is you, through lore:review, lore:drift and the dashboard: their reads are bookkeeping, not retrieval.
  if (identity === 'maintainer' && !flags.identity && !flags.all) {
    console.log(c.dim('    (you, through lore:review, lore:drift and the dashboard; add --all to list its reads)'));
    continue;
  }
  for (const [path, n] of [...docs].sort((x, y) => y[1] - x[1]).slice(0, 8)) console.log(`    ${String(n).padStart(3)}×  ${path}`);
  for (const s of a.searches.slice(0, 4)) console.log(c.dim(`    search  ${s.pattern}`));
}
if (!any) console.log(c.dim('  No reads or searches yet. Run Exercise 02 or 03 first.'));
console.log(c.dim('\nDocuments nobody reads are candidates to merge or delete; documents read by every session should be short and correct.'));
