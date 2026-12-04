import './lib/load-env.ts';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { mcpUrlOf } from '../agent-harness/src/openlore-client.ts';
import { instructionsFor, readPromptBlock, taskPrompt } from '../agent-harness/src/prompts.ts';
import { CollectError, collectExternalRun } from './lib/collect-run.ts';
import { EXERCISES } from './lib/exercises.ts';
import { externalWorkspacePath, prepareExternalExercise, readMarker, writeOpenCodeConfig } from './lib/external.ts';
import { approvedNoteCount } from './lib/harness-runner.ts';
import { accessAs, accessFor, readRemote, serverRunning, type LoreAccess } from './lib/openlore.ts';
import { opencodeBinary, opencodeEnv, opencodeModel, opencodeVersion, runOpenCodeHeadless } from './lib/opencode.ts';
import { CORE_APP, EXERCISES_DIR, ROOT } from './lib/paths.ts';
import { diffSnapshots } from '../evaluation/snapshot.ts';
import { printRunSummary, printStaleVerdict } from './lib/run-summary.ts';
import { box, c, command, fail, heading, parseArgs } from './lib/ui.ts';

/**
 * Starts OpenCode for an exercise, with the right workspace, model and OpenLore token.
 *
 *   npm run opencode -- 01|02|03            open the OpenCode TUI in the exercise workspace (prepared if missing)
 *   npm run opencode -- 01|02|03 --headless run the workshop prompt with `opencode run`, stream it, then grade it
 *   npm run opencode -- 03 --headless --label stale-memory      Exercise 04: a shared-memory run against a stale note
 *   npm run opencode -- 05 [--headless]     Exercise 05: propose an update to approved knowledge from the 03 workspace
 *   npm run opencode -- notes --identity opencode-reader|opencode-payments [--headless]
 *                                           Exercise 05, step B: ask about private team notes as one identity
 *   --identity <name>   use another OpenLore identity (e.g. opencode-payments for the private-notes demo)
 *   --fresh             prepare a new workspace even if one exists (headless runs always start fresh)
 *
 * Tokens are passed in the environment (OPENLORE_TOKEN); opencode.json only references {env:OPENLORE_TOKEN}.
 */
const { positional, flags } = parseArgs(process.argv.slice(2));
const id = (positional[0] ?? '').padStart(2, '0');
if (!['01', '02', '03', '05', 'notes'].includes(id)) fail('Which exercise?', 'Usage: npm run opencode -- 01|02|03|05|notes [--headless] [--label stale-memory] [--identity <name>]');
/** `notes` and `05` run in the Exercise 03 workspace and are not graded. */
const question = id === 'notes';
const headless = Boolean(flags.headless);
const label = typeof flags.label === 'string' ? flags.label : undefined;
const version = opencodeVersion();
if (!version) fail('OpenCode is not installed (or not on PATH).', `${command('npm install -g opencode-ai')}, open a new terminal, then ${command('npm run doctor')}. Docs: integrations/opencode/README.md`);
if (!process.env.NEBIUS_API_KEY?.trim()) fail('NEBIUS_API_KEY is not set.', `Add it to .env (${command('npm run setup -- --path opencode')} asks for it).`);
const model = opencodeModel();

// Exercise 05 works in the Exercise 03 workspace, where refunds are now implemented, as a capture agent.
const exercise = (id === '05' || question ? '03' : id) as '01' | '02' | '03';
const condition = id === '05' ? 'capture' : EXERCISES[exercise].condition!;
let prompt: string;
if (question) {
  prompt = `${instructionsFor('shared-memory', 'external')}\n\n${readPromptBlock(join(EXERCISES_DIR, '05-access-and-review', 'private-notes.md'))}`;
} else if (id === '05') {
  prompt = `${instructionsFor('capture', 'external')}\n\n${readPromptBlock(join(EXERCISES_DIR, '05-access-and-review', 'task.md'))}`;
} else {
  prompt = `${instructionsFor(condition, 'external')}\n\n${taskPrompt(condition)}`;
}

let dir = externalWorkspacePath(exercise, EXERCISES[exercise].condition!);
let access: LoreAccess | undefined;
const identity = typeof flags.identity === 'string' ? flags.identity : undefined;

if (id === '05' || question) {
  if (!readMarker(dir)) fail('Exercise 05 builds on your Exercise 03 workspace, which does not exist yet.', `Run ${command('npm run opencode -- 03 --headless')} (or Exercise 03 by hand) first.`);
  if (!serverRunning() && !readRemote()) fail('OpenLore is not running.', command('npm run lore:start'));
  access = question ? accessAs(identity ?? 'opencode-payments') : identity ? accessAs(identity) : accessFor('opencode', 'capture');
  writeOpenCodeConfig(dir, mcpUrlOf(access.endpoint));
} else if (headless || flags.fresh || !readMarker(dir)) {
  try {
    const prepared = await prepareExternalExercise(exercise, 'opencode', {
      condition: EXERCISES[exercise].condition!,
      root: ROOT,
      serverRunning,
      remote: readRemote,
      access: accessFor,
      approvedCount: approvedNoteCount,
      prompt,
    });
    dir = prepared.dir;
    for (const warning of prepared.warnings) console.log(c.yellow(`! ${warning}`));
  } catch (error) {
    fail((error as Error).message);
  }
} else {
  // Reusing the workspace: a second session here starts from the first one's edits, which hides the memory loss.
  const changed = diffSnapshots(CORE_APP, dir).filter((f) => !f.path.startsWith('.') && f.path !== 'opencode.json' && f.path !== 'AGENTS.md');
  if (changed.length > 0) {
    console.log(c.yellow(`! Reusing ${dir}: an earlier session already changed ${changed.length} file(s) (${changed.slice(0, 3).map((f) => f.path).join(', ')}${changed.length > 3 ? ', …' : ''}).`));
    console.log(c.yellow(`  For a clean start, as in the memory-loss demo: ${command(`npm run opencode -- ${id} --fresh`)}`));
  }
}
if (condition !== 'baseline' && !access) {
  if (!serverRunning() && !readRemote()) fail('OpenLore is not running.', command('npm run lore:start'));
  access = identity ? accessAs(identity) : accessFor('opencode', condition === 'capture' ? 'capture' : 'read');
}
if (identity && id !== '05' && access) writeOpenCodeConfig(dir, mcpUrlOf(access.endpoint));
const env = opencodeEnv(access ? { OPENLORE_TOKEN: access.token } : {});
const otherIdentity = access?.identity === 'opencode-reader' ? 'opencode-payments' : 'opencode-reader';
const afterwards = question
  ? `ask the same question as the other identity: npm run opencode -- notes --identity ${otherIdentity}${headless ? ' --headless' : ''}`
  : id === '05' ? 'review the proposal: npm run lore:review'
  : `grade it: npm run collect -- ${exercise}${label ? ` --label ${label}` : ''}`;

box(question ? `OpenCode · Exercise 05, private notes (as ${access!.identity})` : `OpenCode · Exercise ${id}${label ? ` (${label})` : ''}`, [
  `Workspace   ${dir}`,
  `Model       tokenfactory/${model}  (OpenCode ${version})`,
  `OpenLore    ${access ? `${access.identity} (${access.scope === 'read' ? 'read-only' : 'can publish into the review inbox'})` : 'not connected (baseline: no memory)'}`,
  `Mode        ${headless ? `headless: the workshop sends the prompt${question || id === '05' ? '' : ' and grades the result'}` : 'interactive: paste the prompt below into OpenCode'}`,
]);

if (!headless) {
  heading('Prompt (paste this as your first message)');
  console.log(c.dim('─'.repeat(72)));
  console.log(prompt);
  console.log(c.dim('─'.repeat(72)));
  console.log(c.dim(`Starting OpenCode… quit with ctrl+c (twice), then ${afterwards}\n`));
  // OpenCode resolves the project (and its opencode.json) from $PWD, so set it explicitly.
  const child = spawn(opencodeBinary(), [dir], { cwd: dir, env: { ...env, PWD: dir }, stdio: 'inherit', shell: process.platform === 'win32' });
  child.on('close', (code) => {
    console.log(`\nOpenCode exited${code ? ` (${code})` : ''}. Next: ${afterwards}`);
    process.exit(0);
  });
} else {
  heading('Live (OpenCode JSON events)');
  let answer = '';
  const started = Date.now();
  const timeoutMs = (Number(process.env.OPENCODE_TIMEOUT_SECONDS) || 900) * 1000;
  const result = await runOpenCodeHeadless({
    dir,
    prompt,
    model,
    env,
    timeoutMs,
    onEvent: (event) => {
      const part = (event.part ?? {}) as { tool?: string; state?: { input?: Record<string, unknown>; status?: string }; text?: string; tokens?: { input?: number; output?: number } };
      const t = `${((Date.now() - started) / 1000).toFixed(0).padStart(4)}s`;
      if (event.type === 'tool_use' && part.tool) {
        const input = part.state?.input ?? {};
        const detail = String(input.command ?? input.filePath ?? input.pattern ?? input.path ?? '').split('\n')[0]!.slice(0, 100);
        console.log(`${c.dim(t)}  ${/openlore/.test(part.tool) ? c.cyan(part.tool.padEnd(18)) : part.tool.padEnd(18)} ${c.dim(detail.replace(dir, '.'))}${part.state?.status === 'error' ? c.red(' ✖') : ''}`);
      } else if (event.type === 'text' && part.text) {
        answer = part.text;
        console.log(`${c.dim(t)}  ${c.bold('assistant')}          ${part.text.split('\n')[0]!.slice(0, 110)}`);
      } else if (event.type === 'error') {
        console.log(c.red(`${t}  error ${JSON.stringify(event).slice(0, 300)}`));
      }
    },
  });
  if (result.exitCode !== 0) {
    console.log(c.red(`OpenCode exited with ${result.exitCode}.`));
    console.log(c.dim(result.stderr.split('\n').slice(-12).join('\n')));
  }
  if (question) {
    heading(`Answer (as ${access!.identity})`);
    console.log(answer.trim() || c.dim('(no text answer)'));
    console.log(`\nNext: ${afterwards}`);
  } else if (id === '05') {
    console.log(`\nNext: review the proposed update as the maintainer: ${command('npm run lore:review')}`);
  } else {
    try {
      const outcome = await collectExternalRun({ exercise, agent: 'opencode', label, sessionId: result.sessionId });
      printRunSummary(outcome.metadata, outcome.result, outcome.runDir);
      if (condition === 'capture') console.log(`Next: ${command('npm run lore:review')} (or the Review tab in ${command('npm run ui')})`);
      else if (label === 'stale-memory') {
        printStaleVerdict(outcome.result);
        console.log(`\nBack to Exercise 04, step E: retire the note (${command('npm run exercise -- 04')} prints the command).`);
      }
      else if (id === '01') {
        console.log(`Memory loss: run it again (${command('npm run opencode -- 01 --headless')}) and compare the two runs: the second session re-reads the same files.`);
        console.log(`Next: ${command('npm run opencode -- 02')}`);
      } else console.log(`Next: ${command('npm run exercise -- 04')} · compare now: ${command('npm run exercise -- 06')}`);
    } catch (error) {
      if (error instanceof CollectError) fail(error.message, error.hint);
      fail((error as Error).message);
    }
  }
}
