import { spawn, spawnSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import { NEBIUS_BASE_URL, NEBIUS_DEFAULT_MODEL } from '../../agent-harness/src/providers/nebius.ts';
import type { TraceEventLike } from '../../evaluation/metrics.ts';
import { loadDotEnv } from './env.ts';

/**
 * OpenCode (https://opencode.ai) is the primary coding agent for AI Engineer Sydney.
 * It has no built-in long-term memory, which is what makes the "amnesiac agent" easy to see,
 * and it talks to open-weight models on Nebius Token Factory through an OpenAI-compatible
 * provider entry in the workspace's opencode.json.
 *
 * Everything here uses OpenCode's documented CLI: `opencode run --format json`,
 * `opencode session list --format json` and `opencode export <id>`.
 */

/**
 * Provider id in opencode.json. Not "nebius": OpenCode's bundled models.dev catalogue already has a
 * "nebius" provider with an older model list, and a custom provider with the same id is filtered
 * against it ("Model not found"). A distinct id avoids the collision.
 */
export const OPENCODE_PROVIDER_ID = 'tokenfactory';

/** Open-weight models offered in the generated opencode.json (all verified with tool calling). */
export const OPENCODE_MODELS: Record<string, string> = {
  'Qwen/Qwen3.8-27B': 'Qwen3.8-27B',
  'moonshotai/Kimi-K3': 'Kimi-K3',
  'zai-org/GLM-5.4': 'GLM-5.4',
  'deepseek-ai/DeepSeek-V4.1-Flash-1017': 'DeepSeek-V4.1-Flash',
};

export function opencodeModel(env: Record<string, string | undefined> = process.env): string {
  loadDotEnv();
  const explicit = env.OPENCODE_MODEL?.trim();
  if (explicit) return explicit.startsWith(`${OPENCODE_PROVIDER_ID}/`) ? explicit.slice(OPENCODE_PROVIDER_ID.length + 1) : explicit;
  if ((env.MODEL_PROVIDER ?? 'nebius') === 'nebius' && env.MODEL_ID?.trim()) return env.MODEL_ID.trim();
  return NEBIUS_DEFAULT_MODEL;
}

export interface OpenCodeConfigOptions {
  model: string;
  /** Streamable HTTP MCP endpoint for OpenLore; omitted for baseline workspaces. */
  mcpUrl?: string;
  /** Override for a proxy or another OpenAI-compatible endpoint (NEBIUS_BASE_URL). */
  baseURL?: string;
}

/**
 * Project-scoped opencode.json. The OpenLore token and the Nebius key are referenced with
 * OpenCode's `{env:NAME}` substitution, so neither is written to disk.
 */
/** Shell commands an exercise agent may run; everything else is refused (last matching rule wins). */
export const OPENCODE_BASH_PERMISSIONS: Record<string, 'allow' | 'deny' | 'ask'> = {
  '*': 'deny',
  'npm test': 'allow',
  'npm test *': 'allow',
  'npm run test*': 'allow',
  'node --test*': 'allow',
  'git status*': 'allow',
  'git diff*': 'allow',
  // Output filters for the commands above (OpenCode checks each command of a pipeline) and listings.
  'tail *': 'allow',
  'head *': 'allow',
  'ls': 'allow',
  'ls *': 'allow',
};

export function opencodeConfig(options: OpenCodeConfigOptions): Record<string, unknown> {
  const models: Record<string, { name: string }> = {};
  for (const [id, name] of Object.entries({ ...OPENCODE_MODELS, [options.model]: OPENCODE_MODELS[options.model] ?? options.model })) models[id] = { name };
  const config: Record<string, unknown> = {
    $schema: 'https://opencode.ai/config.json',
    provider: {
      [OPENCODE_PROVIDER_ID]: {
        npm: '@ai-sdk/openai-compatible',
        name: 'Nebius Token Factory',
        options: { baseURL: options.baseURL ?? NEBIUS_BASE_URL, apiKey: '{env:NEBIUS_API_KEY}' },
        models,
      },
    },
    model: `${OPENCODE_PROVIDER_ID}/${options.model}`,
    small_model: `${OPENCODE_PROVIDER_ID}/${options.model}`,
    // The workspace is a disposable copy. Agents may edit it and run its tests, but must not
    // look up answers on the web or leave the workspace.
    permission: {
      edit: 'allow',
      // The shell only runs the tests and inspects git: OpenCode's read/grep/glob/list tools cover
      // exploration and stay inside the workspace, while a free shell can wander the machine
      // (and find the workshop solutions), which would contaminate the baseline.
      bash: OPENCODE_BASH_PERMISSIONS,
      webfetch: 'deny',
      websearch: 'deny',
      external_directory: 'deny',
    },
    // Keep the comparison about shared memory: no project AGENTS.md or extra instructions.
    instructions: [],
    mcp: options.mcpUrl
      ? { openlore: { type: 'remote', url: options.mcpUrl, enabled: true, oauth: false, headers: { Authorization: 'Bearer {env:OPENLORE_TOKEN}' } } }
      : {},
  };
  return config;
}

/** Environment for an OpenCode process: the caller's environment (with .env loaded) plus extras such as OPENLORE_TOKEN. */
export function opencodeEnv(extra: Record<string, string> = {}): Record<string, string> {
  loadDotEnv();
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (typeof v === 'string') env[k] = v;
  return { ...env, ...extra };
}

// ---------------------------------------------------------------- binary

export function opencodeBinary(): string {
  return process.env.OPENCODE_BIN?.trim() || 'opencode';
}

export function opencodeVersion(): string | undefined {
  const result = spawnSync(opencodeBinary(), ['--version'], { encoding: 'utf8', timeout: 20_000, shell: process.platform === 'win32' });
  if (result.status !== 0) return undefined;
  return result.stdout.trim().split('\n').pop()?.trim() || undefined;
}

// ---------------------------------------------------------------- sessions

export interface OpenCodeSessionSummary {
  id: string;
  title?: string;
  directory: string;
  created: number;
  updated: number;
}

/** OpenCode scopes sessions to the project of $PWD, so list and export from the workspace itself. */
function inDir(dir: string): { cwd: string; env: NodeJS.ProcessEnv } {
  return { cwd: dir, env: { ...process.env, PWD: dir } };
}

export function listOpenCodeSessions(dir: string): OpenCodeSessionSummary[] {
  const result = spawnSync(opencodeBinary(), ['session', 'list', '--format', 'json'], { ...inDir(dir), encoding: 'utf8', timeout: 30_000, maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' });
  if (result.status !== 0) return [];
  try {
    const parsed = JSON.parse(result.stdout) as OpenCodeSessionSummary[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** The newest OpenCode session started in `dir` at or after `since`. */
export function findOpenCodeSession(dir: string, since: Date): OpenCodeSessionSummary | undefined {
  const norm = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  return listOpenCodeSessions(dir)
    .filter((s) => norm(s.directory) === norm(dir) && s.created >= since.getTime() - 5_000)
    .sort((a, b) => b.created - a.created)[0];
}

export interface OpenCodePart {
  type: string;
  text?: string;
  tool?: string;
  callID?: string;
  state?: { status?: string; input?: Record<string, unknown>; output?: string; error?: string; time?: { start?: number; end?: number } };
  tokens?: { total?: number; input?: number; output?: number; reasoning?: number; cache?: { read?: number; write?: number } };
  time?: { start?: number; end?: number };
}

export interface OpenCodeMessage {
  info: { role: 'user' | 'assistant'; modelID?: string; providerID?: string; time?: { created?: number; completed?: number } };
  parts: OpenCodePart[];
}

export interface OpenCodeExport {
  info: { id: string; directory: string; version?: string; model?: { id?: string; providerID?: string }; time?: { created?: number; updated?: number } };
  messages: OpenCodeMessage[];
}

export function exportOpenCodeSession(id: string, dir: string): OpenCodeExport {
  // Write to a file, not a pipe: OpenCode can exit before a large export is flushed into a pipe.
  const tmp = mkdtempSync(join(tmpdir(), 'opencode-export-'));
  const file = join(tmp, 'session.json');
  const fd = openSync(file, 'w');
  try {
    const result = spawnSync(opencodeBinary(), ['export', id], { ...inDir(dir), stdio: ['ignore', fd, 'pipe'], encoding: 'utf8', timeout: 120_000, shell: process.platform === 'win32' });
    closeSync(fd);
    if (result.status !== 0) throw new Error(`opencode export ${id} failed: ${String(result.stderr).trim().slice(0, 300)}`);
    const text = readFileSync(file, 'utf8');
    return JSON.parse(text.slice(text.indexOf('{'))) as OpenCodeExport;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- trace conversion

const READ_TOOLS = new Set(['read']);
const SEARCH_TOOLS = new Set(['grep', 'glob', 'list', 'codesearch']);
const WRITE_TOOLS = new Set(['edit', 'write', 'patch', 'multiedit', 'apply_patch']);

function relPath(dir: string, path: unknown): string {
  const p = String(path ?? '');
  if (!p) return p;
  return isAbsolute(p) ? relative(dir, p).replace(/\\/g, '/') : p.replace(/\\/g, '/');
}

/** Classifies an OpenLore `lore_bash` command the way the harness's knowledge tools are classified. */
export function classifyLoreCommand(command: string): { type: 'knowledge.read' | 'knowledge.search' | 'knowledge.list' | 'knowledge.publish'; path?: string; paths?: string[]; slug?: string } {
  const cmd = command.trim();
  const publish = /\|\s*publish\s+(\S+)/.exec(cmd);
  if (publish) return { type: 'knowledge.publish', slug: publish[1]!.split('/').pop()!.replace(/\.md$/, '') };
  if (/^\s*(grep|rg|find)\b/.test(cmd) || /\|\s*grep\b/.test(cmd)) return { type: 'knowledge.search' };
  // `cat a.md b.md` (or several reads chained with ; or &&) reads every file it names.
  if (/^\s*(?:cat|head|tail|sed\s+-n\s+\S+)\s/.test(cmd)) {
    const paths = [...new Set([...cmd.matchAll(/(?:^|[\s'"])(\/(?:knowledge|standards|teams|proposals)\/[^\s'"|;&]+\.md)/g)].map((m) => m[1]!))];
    if (paths.length) return { type: 'knowledge.read', path: paths[0], paths };
  }
  return { type: 'knowledge.list' };
}

function isLoreTool(name: string): boolean {
  return /openlore/i.test(name) || name === 'lore_bash';
}

export interface ConvertedSession {
  events: TraceEventLike[];
  finalText: string;
  model?: string;
  provider?: string;
  userMessages: string[];
  startedAt?: number;
  finishedAt?: number;
}

/**
 * Turns an OpenCode session export into workshop trace events, so `computeMetrics`
 * produces the same metrics as for harness runs. Token counts are OpenCode's own,
 * as reported by the provider. Input tokens include cache reads and writes, as in the AI SDK.
 */
export function traceFromOpenCode(exported: OpenCodeExport, workspaceDir: string): ConvertedSession {
  const events: TraceEventLike[] = [];
  const userMessages: string[] = [];
  let finalText = '';
  let model: string | undefined;
  let provider: string | undefined;
  const times = exported.messages.flatMap((m) => [m.info.time?.created, m.info.time?.completed]).filter((t): t is number => typeof t === 'number');
  const startedAt = times.length ? Math.min(...times) : undefined;
  const finishedAt = times.length ? Math.max(...times) : undefined;
  const at = (t?: number) => (startedAt && t ? t - startedAt : undefined);
  let seq = 0;
  const push = (type: string, data: Record<string, unknown>, t?: number) =>
    events.push({ seq: seq++, ts: new Date(t ?? startedAt ?? 0).toISOString(), type, elapsedMs: at(t), ...data });

  push('run.started', { agent: 'opencode', sessionId: exported.info.id }, startedAt);
  for (const message of exported.messages) {
    if (message.info.role === 'user') {
      userMessages.push(message.parts.filter((p) => p.type === 'text').map((p) => p.text ?? '').join('\n'));
      continue;
    }
    model = message.info.modelID ?? model;
    provider = message.info.providerID ?? provider;
    const text = message.parts.filter((p) => p.type === 'text').map((p) => p.text ?? '').join('\n').trim();
    if (text) finalText = text;
    for (const part of message.parts) {
      if (part.type === 'step-finish' && part.tokens) {
        const cacheRead = part.tokens.cache?.read ?? 0;
        const cacheWrite = part.tokens.cache?.write ?? 0;
        const input = typeof part.tokens.input === 'number' ? part.tokens.input + cacheRead + cacheWrite : null;
        push('model.step', {
          usage: {
            inputTokens: input,
            outputTokens: part.tokens.output ?? null,
            reasoningTokens: part.tokens.reasoning ?? null,
            cachedInputTokens: cacheRead,
            totalTokens: part.tokens.total ?? null,
          },
        }, part.time?.end ?? message.info.time?.completed);
      }
      if (part.type !== 'tool' || !part.tool) continue;
      const name = part.tool;
      const input = part.state?.input ?? {};
      const output = part.state?.output ?? '';
      const ok = part.state?.status === 'completed';
      const t = part.state?.time?.end;
      push('tool.call', { tool: name, input }, part.state?.time?.start);
      push('tool.result', { tool: name, ok, bytes: Buffer.byteLength(output) }, t);
      if (!ok) continue;
      if (READ_TOOLS.has(name)) push('file.read', { path: relPath(workspaceDir, input.filePath ?? input.path), bytes: Buffer.byteLength(output) }, t);
      else if (SEARCH_TOOLS.has(name)) push('file.search', { query: input.pattern ?? input.path ?? '' }, t);
      else if (WRITE_TOOLS.has(name)) push('file.write', { path: relPath(workspaceDir, input.filePath ?? input.path) }, t);
      else if (name === 'bash') {
        const cmd = String(input.command ?? '');
        if (/node\s+--test|npm\s+(run\s+)?test/.test(cmd)) push('tests.run', { command: cmd }, t);
      } else if (isLoreTool(name)) {
        const c = classifyLoreCommand(String(input.command ?? ''));
        if (c.paths && c.paths.length > 1) {
          // One event per document; the output is shared between them for the byte count.
          const share = Math.round(Buffer.byteLength(output) / c.paths.length);
          for (const path of c.paths) push(c.type, { path, command: input.command, bytes: share }, t);
        } else push(c.type, { path: c.path, slug: c.slug, command: input.command, bytes: Buffer.byteLength(output) }, t);
      }
    }
  }
  push('run.completed', {}, finishedAt);
  return { events, finalText, model, provider, userMessages, startedAt, finishedAt };
}

// ---------------------------------------------------------------- headless driver

export interface HeadlessOptions {
  dir: string;
  prompt: string;
  model: string;
  env: Record<string, string>;
  timeoutMs: number;
  onEvent?: (event: Record<string, unknown>) => void;
}

/**
 * Runs one OpenCode session non-interactively (`opencode run --format json`) in `dir`.
 * Used by `npm run opencode -- NN --headless`, the instructor demo and recordings.
 * Permissions come from the workspace's opencode.json (edits and bash allowed, web denied).
 */
export function runOpenCodeHeadless(options: HeadlessOptions): Promise<{ exitCode: number | null; sessionId?: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(opencodeBinary(), ['run', '--format', 'json', '--dir', options.dir, '--model', `${OPENCODE_PROVIDER_ID}/${options.model}`, '--title', 'workshop run', options.prompt], {
      cwd: options.dir,
      // OpenCode resolves the project (and its opencode.json) from $PWD, not from the process cwd.
      env: { ...options.env, PWD: options.dir },
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
    let sessionId: string | undefined;
    let buffer = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), options.timeoutMs);
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith('{')) continue;
        try {
          const event = JSON.parse(line) as Record<string, unknown>;
          if (typeof event.sessionID === 'string') sessionId = event.sessionID;
          options.onEvent?.(event);
        } catch {
          // ignore partial lines
        }
      }
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr = (stderr + chunk.toString('utf8')).slice(-20_000);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: code, sessionId, stderr });
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({ exitCode: null, sessionId, stderr: String(error) });
    });
  });
}
