import './lib/load-env.ts';
import { spawn } from 'node:child_process';
import { localEndpoint, maintainerClient, serverRunning } from './lib/openlore.ts';
import { box, c, command, fail, parseArgs } from './lib/ui.ts';

/**
 * Setup checkpoint: open OpenLore's own web UI (Files, Analytics) on localhost.
 * The dashboard signs people in with a passkey (Touch ID, Windows Hello, a security key).
 * Registration normally happens in an SSH shell; the workshop closes SSH, so this command
 * runs `passkey register` through MCP as the maintainer and opens the one-time link for you.
 *
 *   npm run lore:ui              register this laptop's passkey (if needed) and open the dashboard
 *   npm run lore:ui -- --status  only show whether a passkey is registered
 */
const { flags } = parseArgs(process.argv.slice(2));
if (!serverRunning()) fail('OpenLore is not running.', command('npm run lore:start'));
const base = localEndpoint();
const dashboard = `${base}/dashboard/`;

function open(url: string): void {
  if (flags['no-open']) return;
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]] : ['xdg-open', [url]];
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => undefined).unref();
  } catch {
    // no browser launcher: the URL is printed anyway
  }
}

const lore = maintainerClient();
try {
  const list = await lore.exec('passkey list');
  const registered = list.stdout.split('\n').filter((l) => /\bmaintainer\b/.test(l)).length;
  if (flags.status) {
    console.log(registered ? c.green(`✔ ${registered} passkey(s) registered for maintainer. Dashboard: ${dashboard}`) : c.yellow(`No passkey yet: ${command('npm run lore:ui')}`));
  } else if (registered && !flags.new) {
    box('OpenLore dashboard', [`Open      ${dashboard}`, 'Sign in   "Login with Passkey" (this laptop is already registered)', 'Check     Files → standards → decisions → ADR-002: in which year is PayGate v1 switched off?', `Another device or browser? ${'npm run lore:ui -- --new'}`]);
    open(dashboard);
  } else {
    const device = `laptop-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}`;
    const result = await lore.exec(`passkey register --identity maintainer --name ${device}`);
    const link = /(https?:\/\/\S+\/passkey\/r\/[a-f0-9]+)/.exec(result.stdout)?.[1];
    if (!link) fail('Could not start passkey registration.', (result.stderr || result.stdout).trim());
    box('OpenLore dashboard: two clicks', [
      `1. Register  ${link}`,
      '             click "Register Passkey" and confirm with Touch ID, Windows Hello or a security key',
      '             (the link expires in 5 minutes; run this command again for a new one)',
      `2. Sign in   ${dashboard}   then "Login with Passkey"`,
      '',
      'You are signed in as "maintainer": you see /standards, /knowledge and /proposals, not /teams/payments.',
      'The dashboard is read-only. Files shows every note; Analytics shows what agents read;',
      'Sources lists Git data sources (repositories OpenLore pulls from); none are set up today.',
      '',
      '3. Check     Files → standards → decisions → ADR-002: in which year is PayGate v1 switched off?',
      '             Tell your neighbour (or the instructor) the year. That is the setup checkpoint.',
    ]);
    open(link!);
  }
  console.log(c.dim(`The workshop dashboard (exercises, review, comparisons) is separate: ${command('npm run ui')} → http://localhost:7430`));
} catch (error) {
  fail((error as Error).message);
} finally {
  await lore.close();
}
