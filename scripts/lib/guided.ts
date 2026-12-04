import type { ExternalAgent } from './env.ts';
import { EXERCISES } from './exercises.ts';
import { driftReport } from './lifecycle.ts';
import { listApprovedKnowledge } from './review.ts';
import { maintainerClient, readRemote, serverRunning } from './openlore.ts';
import { EXERCISE_SLUGS } from './paths.ts';
import { box, c, command, fail, heading } from './ui.ts';

/**
 * Exercises 04 and 05 are guided: each step is one command with a visible result, so the room
 * can follow on the projector and anyone can catch up from the README.
 */
export async function runGuidedExercise(id: string, options: { mode: string; agent: ExternalAgent; flags: Record<string, string | boolean> }): Promise<void> {
  const info = EXERCISES[id as '04' | '05'];
  box(`Exercise ${id} — ${info.title}  (${info.minutes} min)`, [`Objective   ${info.objective}`, `Start       ${info.startingState}`, `Guide       exercises/${EXERCISE_SLUGS[id as '04' | '05']}/README.md`]);
  const live = serverRunning() || Boolean(readRemote());
  if (!live && options.mode !== 'replay') fail('OpenLore is not running.', `${command('npm run lore:start')} (or follow along with the recordings: ${command(`npm run exercise -- ${id} --mode replay`)})`);
  const run =
    options.mode === 'harness' ? 'npm run exercise -- 03 --mode harness'
    : options.mode === 'replay' ? 'npm run exercise -- 03 --mode replay'
    : options.agent === 'opencode' ? 'npm run opencode -- 03 --headless'
    : `npm run exercise -- 03 --mode external --agent ${options.agent}`;

  // Name a real approved note in the commands when there is one (live runs choose their own file names).
  let example = '/knowledge/<category>/<note>.md';
  if (live) {
    const lore = maintainerClient();
    try {
      const notes = (await listApprovedKnowledge(lore)).map((d) => d.path).filter((p) => !p.endsWith('/README.md') && !p.endsWith('/payment-provider.md'));
      if (notes[0]) example = notes[0];
      if (id === '04') {
        const report = await driftReport(lore);
        const errors = report.findings.filter((f) => f.level === 'error').length;
        console.log(`\n  Right now: ${report.checked} approved note(s), ${errors ? c.red(`${errors} drift error(s)`) : c.green('no drift errors')}.`);
      }
    } finally {
      await lore.close();
    }
  }

  if (id === '04') {
    steps([
      ['A. Retrieval: what did agents actually read?', ['npm run lore:activity', 'npm run inspect -- latest']],
      ['B. Provenance: who wrote a note, who approved it?', ['npm run lore -- "lore meta /knowledge"', `npm run lore:history -- ${example}`]],
      ['C. Inject stale, conflicting knowledge (a 2023 note recommending the deprecated v1 adapter)', ['npm run stale-demo -- on', 'npm run lore:drift']],
      ['D. Does a fresh agent trust it, or verify it against the code?', [`${run} --label stale-memory`, 'npm run inspect -- latest']],
      ['E. Retire it, with an audit trail', ['npm run lore:drift -- --retire /knowledge/decisions/payment-provider.md --superseded-by /standards/decisions/ADR-002-paygate-v2-adapter.md', 'npm run lore:history -- /knowledge/decisions/payment-provider.md', 'npm run stale-demo -- off']],
    ]);
    console.log(c.dim('Behind or offline? The recorded stale-memory run: npm run exercise -- 03 --mode replay --label stale-memory'));
  } else {
    steps([
      ['A. One server, several doc sets: what each identity can see and do', ['npm run lore:access']],
      ['B. Private engineering notes', ['npm run lore -- --as payments-dev "cat /teams/payments/paygate-v1-shutdown.md"', 'npm run lore -- --as opencode-reader "grep -rn -i paygate /teams"', ...privateNotesCommands(options)]],
      ['C. Agents propose, people approve: an update to approved knowledge', [...proposeUpdateCommands(options), 'npm run lore:review -- --list', 'npm run lore:review -- --show <name>', 'npm run lore:review -- --approve <name>   (or --reject <name>)']],
      ['D. Refused writes and the audit trail', [`npm run lore -- --as opencode-capture "echo hacked > ${example}"`, `npm run lore:history -- ${example}`]],
    ]);
    console.log(c.dim('Optional instructor demo: a shared team server (npm run lore:pair -- invite), see docs/DEMO_SCRIPT.md.'));
  }
}

/** Step B's agent question needs OpenCode; the other paths read the same notes with the shell. */
function privateNotesCommands(options: { mode: string; agent: ExternalAgent }): string[] {
  if (options.mode !== 'replay' && options.agent === 'opencode' && options.mode !== 'harness') {
    return ['npm run opencode -- notes --identity opencode-reader --headless', 'npm run opencode -- notes --identity opencode-payments --headless'];
  }
  return ['npm run lore -- --as payments-dev "lore docsets"', 'npm run lore -- --as opencode-reader "lore docsets"'];
}

/** Step C: OpenCode runs the update session; every other path publishes the prepared update. */
function proposeUpdateCommands(options: { mode: string; agent: ExternalAgent }): string[] {
  if (options.mode !== 'replay' && options.mode !== 'harness' && options.agent === 'opencode') {
    return ['npm run opencode -- 05 --headless   (behind? npm run checkpoint -- 05)'];
  }
  return ['npm run checkpoint -- 05   (publishes the update an agent proposed in the instructor\'s run)'];
}

function steps(list: [string, string[]][]): void {
  for (const [title, commands] of list) {
    heading(title);
    for (const cmd of commands) console.log(`  ${command(cmd)}`);
  }
  console.log('');
}
