import './lib/load-env.ts';
import { clientAs, knownIdentities, serverRunning, readRemote } from './lib/openlore.ts';
import { c, fail, parseArgs } from './lib/ui.ts';

/**
 * Runs one command in OpenLore's restricted shell through MCP (`lore_bash`), as a
 * chosen identity. Examples:
 *   npm run lore -- "ls -R /knowledge"
 *   npm run lore -- --as maintainer "lore history /knowledge/decisions/refund-idempotency.md"
 *   npm run lore -- --as opencode-capture "ls /proposals/inbox"
 *   npm run lore -- --as payments-dev "ls /teams/payments"
 */
const { positional, flags } = parseArgs(process.argv.slice(2));
const command = positional.join(' ').trim();
if (!command) {
  console.log(`Usage: npm run lore -- [--as <identity>] (or --identity) "<command>"\n
Identities: ${knownIdentities().map((i) => i.name).join(', ')}
Default identity: opencode-reader (read-only).`);
  process.exit(0);
}
if (!serverRunning() && !readRemote()) fail('OpenLore is not running.', 'Start it with `npm run lore:start`.');

const as = typeof flags.as === 'string' ? flags.as : typeof flags.identity === 'string' ? flags.identity : 'opencode-reader';
let client;
try {
  client = clientAs(as);
} catch (error) {
  fail((error as Error).message);
}

try {
  console.log(c.dim(`openlore (${as})$ ${command}`));
  const result = await client!.exec(command);
  if (result.stdout) process.stdout.write(result.stdout.endsWith('\n') ? result.stdout : `${result.stdout}\n`);
  if (result.stderr) process.stderr.write(c.yellow(result.stderr));
  process.exitCode = result.exitCode;
} catch (error) {
  fail((error as Error).message);
} finally {
  await client!.close();
}
