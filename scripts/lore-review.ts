import './lib/load-env.ts';
import { asList, parseNote } from '../agent-harness/src/knowledge-format.ts';
import { maintainerClient, serverRunning } from './lib/openlore.ts';
import { approveProposal, diffAgainstTarget, INBOX, loadProposals, rejectProposal, type Proposal } from './lib/review.ts';
import { ask, c, closePrompts, command, fail, heading, interactive, parseArgs } from './lib/ui.ts';

/**
 * Human review step. Agents can only publish into /proposals/inbox; this command,
 * running as the `maintainer` identity, promotes a proposal into /knowledge with a
 * governed OpenLore `mv` (recorded in `lore history`) or deletes it.
 *
 *   npm run lore:review                      interactive
 *   npm run lore:review -- --list
 *   npm run lore:review -- --show <slug|all>   print a proposal (an update is shown as a diff)
 *   npm run lore:review -- --approve <slug[,slug…]|all> [--force]
 *   npm run lore:review -- --reject <slug[,slug…]>
 * The dashboard (npm run ui) offers the same review in the browser.
 */
const { flags } = parseArgs(process.argv.slice(2));
if (!serverRunning()) fail('OpenLore is not running.', 'Start it with `npm run lore:start`.');

const lore = maintainerClient();

async function show(p: Proposal): Promise<void> {
  heading(`${p.slug}  ${c.dim(`proposed by ${p.proposedBy}`)}`);
  const parsed = parseNote(p.content);
  console.log(`  title     ${parsed?.frontmatter.title ?? c.red('(missing)')}`);
  console.log(`  category  ${p.category}  →  ${p.target}${p.targetExists ? c.yellow(' (replaces the approved note)') : ''}`);
  console.log(`  sources   ${asList(parsed?.frontmatter.source).join(', ') || c.red('(none)')}`);
  if (p.issues.length === 0) console.log(`  checks    ${c.green('format OK, every source path exists, no credential-shaped text')}`);
  for (const issue of p.issues) console.log(`  ${issue.level === 'error' ? c.red('error  ') : c.yellow('warning')}   ${issue.message}`);
  // An update to approved knowledge is reviewed as a diff, so the reviewer sees exactly what changed.
  if (p.targetExists) {
    console.log(`\n  ${c.bold('Changes against the approved note')}`);
    console.log((await diffAgainstTarget(lore, p)).split('\n').map((l) => `    ${l.startsWith('+') ? c.green(l) : l.startsWith('-') ? c.red(l) : c.dim(l)}`).join('\n'));
  } else console.log(c.dim('\n' + p.content.split('\n').map((l) => `    ${l}`).join('\n')));
}

async function approve(p: Proposal, force: boolean): Promise<void> {
  const result = await approveProposal(lore, p, { force });
  if (result.promoted) console.log(c.green(`  ✔ Promoted to ${result.target}${result.replaced ? ' (replaced the previous note)' : ''}`));
  else console.log(c.red(`  ✖ Not promoted: ${result.reason}. Fix the note, or use --force after reading it carefully.`));
}

async function reject(p: Proposal): Promise<void> {
  await rejectProposal(lore, p);
  console.log(c.yellow(`  ✖ Rejected and removed ${p.path}`));
}

try {
  const proposals = await loadProposals(lore);
  /** `all`, one name, or several separated by commas. */
  function pick(spec: string): typeof proposals {
    if (spec === 'all') return proposals;
    const names = spec.split(',').map((n) => n.trim()).filter(Boolean);
    const unknown = names.filter((n) => !proposals.some((p) => p.slug === n));
    if (unknown.length > 0) fail(`No proposal named ${unknown.map((n) => `"${n}"`).join(', ')}.`);
    return proposals.filter((p) => names.includes(p.slug));
  }
  if (proposals.length === 0) {
    console.log(`No proposals in ${INBOX}.`);
    console.log(c.dim(`Agents publish there in Exercise 02. Behind? ${command('npm run checkpoint -- 02')} seeds reviewed knowledge.`));
  } else if (flags.list) {
    const width = Math.max(...proposals.map((p) => p.slug.length)) + 2;
    for (const p of proposals) console.log(`${p.slug.padEnd(width)} ${p.issues.some((i) => i.level === 'error') ? c.red('invalid') : p.issues.length > 0 ? c.yellow('check  ') : c.green('valid  ')}  ${p.targetExists ? c.yellow('update') : 'new   '}  by ${p.proposedBy}  → ${p.target}`);
    if (proposals.some((p) => p.issues.length > 0 && !p.issues.some((i) => i.level === 'error'))) {
      console.log(c.dim(`\n"check" means a warning, often a note that repeats a /standards document. Read it before you approve.`));
    }
    console.log(c.dim(`\nRead one (updates are shown as a diff): ${command('npm run lore:review -- --show <name>')}`));
    console.log(c.dim(`Decide: ${command('npm run lore:review -- --approve <name,name…>')} / ${command('--reject <name,name…>')}`));
  } else if (typeof flags.show === 'string') {
    for (const p of pick(flags.show)) await show(p);
  } else if (typeof flags.approve === 'string' || typeof flags.reject === 'string') {
    const force = Boolean(flags.force);
    if (typeof flags.approve === 'string') {
      for (const p of pick(flags.approve)) {
        await show(p);
        await approve(p, force);
      }
    }
    if (typeof flags.reject === 'string') {
      for (const p of pick(flags.reject)) await reject(p);
    }
  } else {
    if (!interactive()) fail('Interactive review needs a terminal.', 'Use --list, --show <slug|all>, --approve <slug|all> or --reject <slug>.');
    for (const p of proposals) {
      await show(p);
      const answer = (await ask(`\n${c.bold('[a]')}pprove, ${c.bold('[r]')}eject or ${c.bold('[s]')}kip?`, 's')).toLowerCase();
      if (answer.startsWith('a')) await approve(p, false);
      else if (answer.startsWith('r')) await reject(p);
      else console.log(c.dim('  skipped'));
    }
  }
  console.log(`\nApproved knowledge: ${command('npm run lore -- "lore meta /knowledge"')}`);
} catch (error) {
  fail((error as Error).message);
} finally {
  await lore.close();
}
closePrompts();
