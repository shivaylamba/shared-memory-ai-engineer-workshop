import './lib/load-env.ts';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readWorkshopConfig } from './lib/env.ts';
import { maintainerClient, serverRunning } from './lib/openlore.ts';
import { OPENLORE_DIR, OPENLORE_SRC } from './lib/paths.ts';
import { c, command, fail, heading, parseArgs } from './lib/ui.ts';

/**
 * Optional Exercise 04 demo: a stale note that recommends the deprecated adapter.
 *   npm run stale-demo -- on       replace /knowledge/decisions/payment-provider.md with the stale note
 *   npm run stale-demo -- off      restore the note that was there before, or remove the demo note if there was none
 *   npm run stale-demo -- status   show the note's frontmatter and OpenLore history
 * Every change goes through OpenLore as the maintainer, so `lore history` shows it.
 */
const TARGET = '/knowledge/decisions/payment-provider.md';
const BACKUP = join(OPENLORE_DIR, 'stale-demo-backup.md');
/** Written instead of a backup when there was no note before the demo, so `off` removes it. */
const NO_NOTE = '<!-- stale-demo: no note before -->\n';
const action = parseArgs(process.argv.slice(2)).positional[0] ?? 'status';
if (!serverRunning()) fail('OpenLore is not running.', command('npm run lore:start'));

const lore = maintainerClient();
async function write(content: string): Promise<void> {
  await lore.exec('mkdir -p /knowledge/decisions');
  if ((await lore.exec(`test -f '${TARGET}'`)).exitCode === 0) await lore.exec(`rm '${TARGET}'`);
  const result = await lore.exec(`cat <<'LORE_STALE_EOF' > '${TARGET}'\n${content.endsWith('\n') ? content : `${content}\n`}LORE_STALE_EOF`);
  if (result.exitCode !== 0) throw new Error(result.stderr);
}

try {
  if (action === 'on') {
    const current = await lore.exec(`cat '${TARGET}'`);
    if (!current.stdout.includes('stale-demo')) {
      mkdirSync(OPENLORE_DIR, { recursive: true });
      writeFileSync(BACKUP, current.exitCode === 0 ? current.stdout : NO_NOTE);
    }
    await write(readFileSync(join(OPENLORE_SRC, 'stale-demo', 'payment-provider.stale.md'), 'utf8'));
    console.log(c.yellow(`Stale note installed at ${TARGET}.`));
    const path = readWorkshopConfig().path;
    const run = path === 'opencode' ? 'npm run opencode -- 03 --headless --label stale-memory' : `npm run exercise -- 03${path === 'replay' ? ' --mode replay' : ''} --label stale-memory`;
    console.log(`Run a fresh shared-memory session: ${command(run)} (or replay: ${command('npm run exercise -- 03 --mode replay --label stale-memory')})`);
  } else if (action === 'off') {
    const before = existsSync(BACKUP) ? readFileSync(BACKUP, 'utf8') : undefined;
    const current = await lore.exec(`cat '${TARGET}'`);
    if (before !== undefined && before !== NO_NOTE) {
      await write(before);
      console.log(c.green(`Restored the note that was at ${TARGET} before the demo.`));
    } else if (current.exitCode === 0 && current.stdout.includes('stale-demo')) {
      // There was no note before (or no record of one): remove the demo note, retired or not.
      await lore.exec(`rm '${TARGET}'`);
      console.log(c.green(`Removed the demo note ${TARGET}; there was none before. lore history keeps its record.`));
    } else {
      console.log(c.dim(`Nothing to undo: ${TARGET} is not the demo note.`));
    }
    rmSync(BACKUP, { force: true });
  }
  heading(TARGET);
  const exists = (await lore.exec(`test -f '${TARGET}'`)).exitCode === 0;
  console.log(exists ? (await lore.exec(`head -n 12 '${TARGET}'`)).stdout : c.dim('(no note at this path now)\n'));
  heading('lore history (newest first)');
  for (const line of (await lore.exec(`lore history '${TARGET}'`)).stdout.split('\n').filter(Boolean).slice(0, 6)) {
    try {
      const h = JSON.parse(line) as { time: string; attribution: string; action: string; from?: string };
      console.log(`  ${h.time}  ${h.attribution.padEnd(20)} ${h.action}${h.from ? ` from ${h.from}` : ''}`);
    } catch {
      console.log(`  ${line}`);
    }
  }
  console.log(c.dim('\nDiscuss: which fields (status, verified_at, source) and which code checks would have exposed the stale note?'));
} catch (error) {
  fail((error as Error).message);
} finally {
  await lore.close();
}
