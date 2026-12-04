import { mkdirSync, writeFileSync } from 'node:fs';
import type { TraceEventLike } from '../../evaluation/metrics.ts';
import { exportOpenCodeSession, findOpenCodeSession, opencodeVersion, traceFromOpenCode, type ConvertedSession } from './opencode.ts';
import { join } from 'node:path';
import { HARNESS_VERSION } from '../../agent-harness/src/run.ts';
import { instructionsFor, sha256, taskPrompt } from '../../agent-harness/src/prompts.ts';
import { ensureDir, newRunId, SCHEMA_VERSION, writeJson, type RunMetadata, type RunResult } from '../../evaluation/artifacts.ts';
import { finalizeRun } from '../../evaluation/finalize.ts';
import { readLoreActivity } from '../../evaluation/openlore-events.ts';
import { hashSnapshot } from '../../evaluation/snapshot.ts';
import { readWorkshopConfig, type ExternalAgent } from './env.ts';
import { externalWorkspacePath, readMarker } from './external.ts';
import { maintainerClient, readRemote, serverRunning } from './openlore.ts';
import { CORE_APP, OPENLORE_ANALYTICS, RUNS_DIR, SCRATCH_DIR } from './paths.ts';

export class CollectError extends Error {
  readonly hint?: string;
  constructor(message: string, hint?: string) {
    super(message);
    this.name = 'CollectError';
    this.hint = hint;
  }
}

export interface CollectOptions {
  exercise: '01' | '02' | '03';
  agent?: ExternalAgent;
  model?: string;
  provider?: string;
  notes?: string;
  /** Run label, e.g. "stale-memory" for the Exercise 04 stale-knowledge run. */
  label?: string;
  /** OpenCode session to collect (default: the newest session started in the workspace). */
  sessionId?: string;
}

export interface CollectOutcome {
  runDir: string;
  metadata: RunMetadata;
  result: RunResult;
  activityNote: string;
}

/**
 * Grades and saves the work of an EXTERNAL agent in the common run-artifact format.
 * Token usage and tool calls are not observable; knowledge retrieval is taken from
 * OpenLore's own event log when available. Shared by `npm run collect` and the dashboard.
 */
export async function collectExternalRun(options: CollectOptions): Promise<CollectOutcome> {
  const exercise = options.exercise;
  const condition = exercise === '01' ? 'baseline' : exercise === '02' ? 'capture' : 'shared-memory';
  const workspace = externalWorkspacePath(exercise, condition);
  const marker = readMarker(workspace);
  if (!marker) throw new CollectError(`No prepared workspace at ${workspace}.`, `Prepare it first with npm run exercise -- ${exercise} --mode external.`);

  const config = readWorkshopConfig();
  const agent = (options.agent ?? marker!.agent ?? config.agent ?? 'generic') as ExternalAgent;
  let modelId = options.model?.trim() || null;
  let provider = options.provider?.trim() || null;
  const instructions = instructionsFor(condition, 'external');
  const prompt = `${instructions}\n\n${taskPrompt(condition)}`;

  // OpenCode keeps a full session record, so its runs are measured instead of "unavailable".
  let session: ConvertedSession | undefined;
  let sessionNote: string | undefined;
  let agentVersion: string | undefined;
  if (agent === 'opencode') {
    const found = options.sessionId ? { id: options.sessionId } : findOpenCodeSession(workspace, new Date(marker!.preparedAt));
    if (!found) sessionNote = `No OpenCode session found for ${workspace} since ${marker!.preparedAt}; metrics unavailable.`;
    else {
      session = traceFromOpenCode(exportOpenCodeSession(found.id, workspace), workspace);
      agentVersion = opencodeVersion();
      modelId = modelId ?? session.model ?? null;
      provider = provider ?? session.provider ?? null;
    }
  }
  // A session is controlled when the workshop prompt was its only message: same prompt, model and
  // OpenCode version on both sides of a comparison, nothing typed in between.
  // OpenCode may store a command-line message wrapped in quotes, so compare normalised text.
  const unquote = (t: string) => {
    const s = t.trim();
    if (!/^"[\s\S]*"$/.test(s)) return s;
    try {
      return JSON.parse(s) as string;
    } catch {
      return s.slice(1, -1).replace(/\\"/g, '"');
    }
  };
  const norm = (t: string) => unquote(t).replace(/\s+/g, ' ').trim();
  const singlePrompt = Boolean(session && session.userMessages.length === 1 && norm(session.userMessages[0]!) === norm(prompt));

  const runId = newRunId(exercise, options.label ?? condition, agent);
  const runDir = ensureDir(join(RUNS_DIR, runId));
  const snapshotHash = marker!.snapshotHash;
  const notes: string[] = [`Collected from ${workspace}; prepared ${marker!.preparedAt}.`];
  if (options.notes) notes.push(options.notes);
  if (sessionNote) notes.push(sessionNote);
  if (session && !singlePrompt) notes.push(`OpenCode session had ${session.userMessages.length} user message(s), not exactly the workshop prompt: not controlled.`);

  const metadata: RunMetadata = {
    schemaVersion: SCHEMA_VERSION,
    runId,
    exercise,
    condition,
    ...(options.label ? { label: options.label } : {}),
    interface: 'external',
    origin: 'live',
    controlled: singlePrompt,
    agent: { name: agent, ...(agentVersion ? { version: agentVersion } : {}) },
    model: { provider, id: modelId, reportedBy: session?.model ? 'agent' : modelId ? 'participant' : 'unknown' },
    openlore: marker!.openlore,
    snapshot: { source: 'core-app', hash: snapshotHash },
    prompt: { taskSha256: sha256(taskPrompt(condition)), instructionsSha256: sha256(instructions) },
    budgets: null,
    generation: null,
    isolation: agent === 'opencode'
      ? 'OpenCode in a workspace outside the repository; workspace opencode.json allows edits and shell, denies web access; not sandboxed or budgeted by the workshop'
      : 'external agent: workspace outside the repository; not sandboxed or budgeted by the workshop',
    workspace,
    harnessVersion: agent === 'opencode' && agentVersion ? `opencode ${agentVersion}` : HARNESS_VERSION,
    startedAt: session?.startedAt ? new Date(session.startedAt).toISOString() : marker!.preparedAt,
    finishedAt: session?.finishedAt ? new Date(session.finishedAt).toISOString() : new Date().toISOString(),
    host: { platform: `${process.platform}-${process.arch}`, node: process.version },
    notes,
  };
  if (hashSnapshot(CORE_APP) !== snapshotHash) notes.push('WARNING: core-app changed after this workspace was prepared.');
  writeJson(join(runDir, 'metadata.json'), metadata);

  // Knowledge activity, measured by the OpenLore server itself (local server only).
  let knowledge: { read: string[]; proposed: string[] } | undefined;
  let activityNote = 'external agent: not observable by the workshop';
  const metricsPatch: Record<string, number> = {};
  if (marker!.openlore.enabled && marker!.openlore.identity && !readRemote()) {
    const activity = readLoreActivity(OPENLORE_ANALYTICS, marker!.openlore.identity, new Date(marker!.preparedAt));
    if (activity.available) {
      const read = [...new Set(activity.reads.map((r) => r.path))];
      knowledge = { read, proposed: [] };
      metricsPatch.knowledgeReads = activity.reads.length;
      metricsPatch.uniqueKnowledgeDocsRead = read.length;
      metricsPatch.knowledgeSearches = activity.searches.length;
      metricsPatch.knowledgeBytesRetrieved = activity.reads.reduce((s, r) => s + r.bytes, 0) + activity.hits.reduce((s, h) => s + h.bytes, 0);
      activityNote = 'measured from OpenLore analytics events for this identity';
    }
  }

  // Capture: which proposals did this agent's identity write? `lore history` follows promotions
  // out of the inbox, so notes that were already reviewed are still attributed correctly.
  if (condition === 'capture' && serverRunning()) {
    const client = maintainerClient();
    try {
      const listing = await client.exec("find /proposals/inbox /knowledge -name '*.md'");
      const proposed: string[] = [];
      const since = Date.parse(marker!.preparedAt);
      for (const path of listing.stdout.split('\n').filter((p) => p.endsWith('.md') && !p.endsWith('/README.md'))) {
        const history = (await client.exec(`lore history '${path}'`)).stdout.split('\n').filter(Boolean).map((line) => {
          try {
            return JSON.parse(line) as { attribution?: string; action?: string; target?: string; time?: string };
          } catch {
            return {};
          }
        });
        const write = history.find((h) => h.attribution === marker!.openlore.identity && h.action === 'write' && Date.parse(h.time ?? '') >= since - 1000);
        if (!write) continue;
        proposed.push(write.target ?? path);
        const content = (await client.exec(`cat '${path}'`)).stdout;
        const target = join(runDir, 'knowledge', ...path.split('/').filter(Boolean));
        mkdirSync(join(target, '..'), { recursive: true });
        writeFileSync(target, content);
      }
      knowledge = { read: knowledge?.read ?? [], proposed };
      metricsPatch.proposalsPublished = proposed.length;
    } finally {
      await client.close();
    }
  }

  const events: TraceEventLike[] = session?.events ?? [];
  if (events.length > 0) writeFileSync(join(runDir, 'events.jsonl'), events.map((e) => JSON.stringify(e)).join('\n') + '\n');
  const result = await finalizeRun({
    runDir,
    metadata,
    workspaceDir: workspace,
    pristineDir: CORE_APP,
    scratchDir: join(SCRATCH_DIR, runId),
    events,
    finalText: session?.finalText,
    status: 'collected',
    metricsUnavailableReason: 'external agent: token usage, tool calls and file reads are not observable by the workshop',
    knowledge,
  });
  // Merge server-side knowledge metrics (measured by OpenLore, not estimated). A traced OpenCode
  // session already counts its own knowledge calls; the server log is used only when there is no trace.
  for (const [key, value] of Object.entries(metricsPatch)) {
    if (events.length > 0 && key !== 'proposalsPublished') continue;
    (result.metrics.values as Record<string, number | null>)[key] = value;
    delete (result.metrics.unavailable as Record<string, string>)[key];
  }
  writeJson(join(runDir, 'result.json'), result);

  return { runDir, metadata, result, activityNote };
}
