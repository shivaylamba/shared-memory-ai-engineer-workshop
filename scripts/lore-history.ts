import './lib/load-env.ts';
import { parseNote } from '../agent-harness/src/knowledge-format.ts';
import { maintainerClient, serverRunning } from './lib/openlore.ts';
import { historyOf } from './lib/review.ts';
import { c, command, fail, heading, parseArgs } from './lib/ui.ts';

/**
 * Provenance of one document: who wrote it (which agent identity, with which short-lived token),
 * who reviewed it, and every later change. Reads OpenLore's own journal (`lore history`).
 *   npm run lore:history -- /knowledge/decisions/payment-provider.md
 */
const { positional } = parseArgs(process.argv.slice(2));
const path = positional[0];
if (!path) fail('Which document?', 'Usage: npm run lore:history -- /knowledge/<category>/<note>.md');
if (!serverRunning()) fail('OpenLore is not running.', command('npm run lore:start'));
const lore = maintainerClient();
try {
  const content = await lore.exec(`cat '${path!.replace(/'/g, '')}'`);
  if (content.exitCode !== 0) fail(`${path} not found.`, command('npm run lore -- "lore meta /knowledge"'));
  const fm = parseNote(content.stdout)?.frontmatter ?? {};
  heading(path!);
  for (const key of ['title', 'status', 'verified_at', 'proposed_by', 'reviewed_by', 'reviewed_at', 'source_sha', 'superseded_by', 'retired_at', 'contributed_by']) {
    if (fm[key] !== undefined) console.log(`  ${key.padEnd(14)} ${Array.isArray(fm[key]) ? (fm[key] as string[]).join(', ') : fm[key]}`);
  }
  heading('Journal (lore history), oldest first');
  const entries = (await historyOf(lore, path!)).reverse();
  for (const h of entries) console.log(`  ${h.time.slice(0, 19).replace('T', ' ')}  ${h.attribution.padEnd(20)} ${h.action.padEnd(8)} ${h.from ? c.dim(`from ${h.from}`) : ''}${h.target && h.target !== path ? c.dim(` → ${h.target}`) : ''}`);
  if (entries.length === 0) console.log(c.dim('  (no journal entries: seeded before the server started)'));
  console.log(c.dim('\nEvery write is attributed to the identity whose token made it. Agent tokens are minted per identity and expire (12 h here).'));
} catch (error) {
  fail((error as Error).message);
} finally {
  await lore.close();
}
