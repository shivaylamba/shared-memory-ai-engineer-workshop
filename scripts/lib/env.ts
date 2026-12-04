import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, WORKSHOP_CONFIG } from './paths.ts';

let loaded = false;

/** Loads `.env` from the repository root (if present) without overriding real environment variables. */
export function loadDotEnv(): void {
  if (loaded) return;
  loaded = true;
  const file = join(ROOT, '.env');
  if (!existsSync(file)) return;
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

/** opencode (primary in Sydney) · harness (workshop agent, any key) · external (Claude Code, Codex, Antigravity, …) · replay. */
export const PARTICIPATION_PATHS = ['opencode', 'harness', 'external', 'replay'] as const;
export type ParticipationPath = (typeof PARTICIPATION_PATHS)[number];

export const EXTERNAL_AGENTS = ['opencode', 'claude-code', 'codex', 'antigravity', 'generic'] as const;
export type ExternalAgent = (typeof EXTERNAL_AGENTS)[number];

export interface WorkshopConfig {
  path: ParticipationPath;
  /** For the external path: which agent the participant uses. The opencode path implies 'opencode'. */
  agent?: ExternalAgent;
  createdAt?: string;
}

/** Participation path chosen in `npm run setup` (WORKSHOP_MODE overrides it). */
export function readWorkshopConfig(): WorkshopConfig {
  loadDotEnv();
  let config: WorkshopConfig = { path: 'opencode' };
  if (existsSync(WORKSHOP_CONFIG)) {
    try {
      config = { ...config, ...(JSON.parse(readFileSync(WORKSHOP_CONFIG, 'utf8')) as WorkshopConfig) };
    } catch {
      // fall through to defaults
    }
  }
  const override = process.env.WORKSHOP_MODE?.trim();
  if (override && (PARTICIPATION_PATHS as readonly string[]).includes(override)) config.path = override as ParticipationPath;
  // Configs written by the Gemini Day edition used an 'antigravity' path.
  if ((config.path as string) === 'antigravity') config = { ...config, path: 'external', agent: 'antigravity' };
  if (!(PARTICIPATION_PATHS as readonly string[]).includes(config.path)) config.path = 'opencode';
  if (config.path === 'opencode') config.agent = 'opencode';
  return config;
}

/**
 * The command that starts exercise `id` on the participant's path. OpenCode runs the
 * agent exercises (01–03) through `npm run opencode`; everything else uses `npm run exercise`.
 */
export function startCommand(id: string, config: WorkshopConfig = readWorkshopConfig()): string {
  if (config.path === 'opencode' && ['01', '02', '03'].includes(id)) return `npm run opencode -- ${id}`;
  return `npm run exercise -- ${id}`;
}
