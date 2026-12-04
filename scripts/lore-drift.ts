import './lib/load-env.ts';
import { driftReport, retireNote } from './lib/lifecycle.ts';
import { maintainerClient, serverRunning } from './lib/openlore.ts';
import { c, command, fail, heading, parseArgs } from './lib/ui.ts';

/**
 * Exercise 04: is shared memory still true?
 *   npm run lore:drift                                   check every approved note against code and /standards
 *   npm run lore:drift -- --retire <path> [--superseded-by <path>] [--reason "..."]
 *   npm run lore:drift -- --json
 * Retiring sets `status: superseded` with `lore meta set` as the maintainer; `lore history` records it.
 */
const { flags } = parseArgs(process.argv.slice(2));
if (!serverRunning()) fail('OpenLore is not running.', command('npm run lore:start'));
const lore = maintainerClient();
try {
  if (typeof flags.retire === 'string') {
    await retireNote(lore, flags.retire, {
      supersededBy: typeof flags['superseded-by'] === 'string' ? flags['superseded-by'] : undefined,
      reason: typeof flags.reason === 'string' ? flags.reason : undefined,
    });
    console.log(c.green(`✔ ${flags.retire} is now status: superseded. Agents still find it, but lore meta shows it is retired.`));
    console.log(`  Provenance: ${command(`npm run lore:history -- ${flags.retire}`)}`);
  } else {
    const report = await driftReport(lore);
    if (flags.json) console.log(JSON.stringify(report, null, 2));
    else {
      heading(`Drift check: ${report.checked} approved note(s) against the code and /standards`);
      if (report.findings.length === 0) console.log(c.green('  ✔ No drift found. Every source exists, nothing recommends deprecated code, and no notes conflict.'));
      const byPath = new Map<string, typeof report.findings>();
      for (const f of report.findings) byPath.set(f.path, [...(byPath.get(f.path) ?? []), f]);
      for (const [path, findings] of byPath) {
        console.log(`\n  ${c.bold(path)}`);
        for (const f of findings) console.log(`    ${f.level === 'error' ? c.red('✖') : f.level === 'warning' ? c.yellow('!') : c.dim('·')} ${c.dim(f.kind.padEnd(18))} ${f.message}`);
      }
      const bad = [...byPath].filter(([, fs]) => fs.some((f) => f.level === 'error')).map(([p]) => p);
      if (bad.length) {
        console.log(`\n  Trace who wrote it:   ${command(`npm run lore:history -- ${bad[0]}`)}`);
        console.log(`  Retire it:            ${command(`npm run lore:drift -- --retire ${bad[0]} --superseded-by /standards/decisions/ADR-002-paygate-v2-adapter.md`)}`);
      }
    }
    process.exitCode = report.findings.some((f) => f.level === 'error') ? 2 : 0;
  }
} catch (error) {
  fail((error as Error).message);
} finally {
  await lore.close();
}
