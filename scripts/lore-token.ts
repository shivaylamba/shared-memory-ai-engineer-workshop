import './lib/load-env.ts';
import { accessAs, accessFor } from './lib/openlore.ts';

/**
 * Prints ONLY a token, for use in shell substitution:
 *   OPENLORE_TOKEN="$(npm run -s lore:token -- claude-code read)" claude
 * capture → <agent>-capture identity, full scope (can publish into the inbox)
 * read    → <agent>-reader identity, read scope (/standards and approved /knowledge)
 *   npm run -s lore:token -- --identity opencode-payments     any identity in lore.json
 */
const args = process.argv.slice(2);
try {
  if (args[0] === '--identity') process.stdout.write(accessAs(args[1] ?? '').token);
  else {
    const [agent = 'generic', purpose = 'read'] = args;
    process.stdout.write(accessFor(agent, purpose === 'capture' ? 'capture' : 'read').token);
  }
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exit(1);
}
