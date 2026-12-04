import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { asList, parseNote } from '../../agent-harness/src/knowledge-format.ts';
import { shellQuote, type OpenLoreClient } from '../../agent-harness/src/openlore-client.ts';
import { listApprovedKnowledge } from './review.ts';
import { CORE_APP } from './paths.ts';

/**
 * Memory lifecycle checks (Exercise 04), implemented in the workshop harness on top of
 * OpenLore 0.8.0 primitives (`cat`, `lore meta`, `lore meta set`, `lore history`).
 *
 * OpenLore 0.8.0 has no built-in staleness or review states. If a release with a native review
 * system is used (a 0.10 release candidate was under discussion for Sydney), these checks still
 * work: they only read notes and write frontmatter. See docs/OPENLORE_VERSIONS.md.
 */

export type FindingKind = 'missing-source' | 'changed-source' | 'deprecated-symbol' | 'superseded-source' | 'conflict' | 'old-verification' | 'retired';

export interface DriftFinding {
  path: string;
  kind: FindingKind;
  level: 'error' | 'warning' | 'info';
  message: string;
}

export interface DriftReport {
  checked: number;
  findings: DriftFinding[];
}

/** Exported names marked `@deprecated` in the application (code is the ground truth). */
export function deprecatedSymbols(appRoot = CORE_APP): { name: string; file: string }[] {
  const out: { name: string; file: string }[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry.endsWith('.ts')) {
        const text = readFileSync(full, 'utf8');
        const re = /@deprecated[\s\S]*?\*\/\s*export\s+(?:abstract\s+)?(?:class|function|const|interface|type)\s+([A-Za-z0-9_]+)/g;
        for (const m of text.matchAll(re)) out.push({ name: m[1]!, file: relative(appRoot, full).replace(/\\/g, '/') });
      }
    }
  };
  walk(join(appRoot, 'src'));
  return out;
}

/** Repository paths that a /standards decision record says it supersedes. */
export function supersededBy(standards: { path: string; content: string }[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const doc of standards) {
    for (const line of doc.content.split('\n')) {
      if (!/^\s*-?\s*Supersedes:/i.test(line)) continue;
      for (const m of line.matchAll(/`([^`]+\.md)`/g)) map.set(m[1]!.replace(/^\.?\//, ''), doc.path);
    }
  }
  return map;
}

async function readLore(lore: OpenLoreClient, path: string): Promise<string | undefined> {
  const result = await lore.exec(`cat ${shellQuote(path)}`);
  return result.exitCode === 0 ? result.stdout : undefined;
}

/** Short fingerprint of a note's sources: repository files from core-app, /standards documents from OpenLore. */
export async function sourceFingerprint(lore: OpenLoreClient, sources: string[], appRoot = CORE_APP): Promise<string | undefined> {
  const hash = createHash('sha256');
  for (const raw of [...sources].sort()) {
    const path = raw.replace(/^`|`$/g, '').split('#')[0]!.trim();
    if (!path || /^https?:/.test(path)) continue;
    const content = path.startsWith('/') ? await readLore(lore, path) : existsSync(join(appRoot, path)) ? readFileSync(join(appRoot, path), 'utf8') : undefined;
    if (content === undefined) return undefined;
    hash.update(`${path}\n${content}\n`);
  }
  return hash.digest('hex').slice(0, 12);
}

export async function listStandards(lore: OpenLoreClient): Promise<{ path: string; content: string }[]> {
  const listing = await lore.exec("find /standards -name '*.md'");
  const out: { path: string; content: string }[] = [];
  for (const path of listing.stdout.split('\n').map((l) => l.trim()).filter((l) => l.endsWith('.md'))) {
    const content = await readLore(lore, path);
    if (content !== undefined) out.push({ path, content });
  }
  return out;
}

/**
 * Checks every approved note against the code and the standards:
 *  - missing-source      a `source` path no longer exists
 *  - changed-source      the sources changed since the note was reviewed (source_sha set at review)
 *  - deprecated-symbol   the note recommends something the code marks @deprecated
 *  - superseded-source   the note relies on a document a /standards decision supersedes
 *  - conflict            two current notes claim the same topic, or a note contradicts a standard
 *  - old-verification    verified_at is more than a year old
 */
export async function driftReport(lore: OpenLoreClient, options: { appRoot?: string; now?: Date } = {}): Promise<DriftReport> {
  const appRoot = options.appRoot ?? CORE_APP;
  const now = options.now ?? new Date();
  const docs = await listApprovedKnowledge(lore);
  const standards = await listStandards(lore);
  const superseded = supersededBy(standards);
  const deprecated = deprecatedSymbols(appRoot);
  const findings: DriftFinding[] = [];
  const byTopic = new Map<string, string[]>();
  let checked = 0;

  for (const doc of docs) {
    if (doc.path.endsWith('/README.md')) continue;
    const content = await readLore(lore, doc.path);
    const parsed = content ? parseNote(content) : undefined;
    if (!content || !parsed) continue;
    checked++;
    const fm = parsed.frontmatter;
    const status = typeof fm.status === 'string' ? fm.status : 'current';
    if (status !== 'current') {
      findings.push({ path: doc.path, kind: 'retired', level: 'info', message: `status: ${status}${typeof fm.superseded_by === 'string' ? ` → ${fm.superseded_by}` : ''} (agents see this in lore meta)` });
      continue;
    }
    const sources = asList(fm.source).map((s) => s.replace(/^`|`$/g, '').split('#')[0]!.trim()).filter(Boolean);
    for (const source of sources) {
      if (/^https?:/.test(source)) continue;
      const exists = source.startsWith('/') ? (await lore.exec(`test -f ${shellQuote(source)}`)).exitCode === 0 : existsSync(join(appRoot, source));
      if (!exists) findings.push({ path: doc.path, kind: 'missing-source', level: 'error', message: `source ${source} no longer exists` });
      const by = superseded.get(source);
      if (by) findings.push({ path: doc.path, kind: 'superseded-source', level: 'error', message: `relies on ${source}, which ${by} supersedes` });
    }
    if (typeof fm.source_sha === 'string') {
      const current = await sourceFingerprint(lore, sources, appRoot);
      if (current && current !== fm.source_sha) findings.push({ path: doc.path, kind: 'changed-source', level: 'warning', message: `sources changed since review (source_sha ${fm.source_sha} → ${current}); re-verify the note` });
    }
    // A note "recommends" a deprecated symbol when it names it outside a sentence that calls it
    // deprecated. The Source section only cites files and symbols, so it is not a recommendation.
    const guidance = parsed.body.split(/^##\s+Sources?\b.*$/im)[0]!.split('\n');
    const warned = /deprecat|\bdo not\b|\bdon't\b|\bnever\b|\bavoid\b|\bmust not\b|instead of|no longer|legacy only|read-only|superseded/i;
    for (const symbol of deprecated) {
      const recommends = guidance.some((l, i) => l.includes(symbol.name) && !warned.test(l) && !warned.test(guidance[i - 1] ?? ''));
      if (recommends) findings.push({ path: doc.path, kind: 'deprecated-symbol', level: 'error', message: `recommends ${symbol.name}, which ${symbol.file} marks @deprecated` });
    }
    const verified = typeof fm.verified_at === 'string' ? Date.parse(fm.verified_at) : NaN;
    if (Number.isFinite(verified) && now.getTime() - verified > 365 * 86_400_000) {
      findings.push({ path: doc.path, kind: 'old-verification', level: 'warning', message: `verified_at ${fm.verified_at} is more than a year old` });
    }
    const topic = (typeof fm.topic === 'string' ? fm.topic : doc.path.split('/').pop()!.replace(/\.md$/, '')).toLowerCase();
    byTopic.set(topic, [...(byTopic.get(topic) ?? []), doc.path]);
  }
  for (const [topic, paths] of byTopic) {
    if (paths.length > 1) for (const path of paths) findings.push({ path, kind: 'conflict', level: 'warning', message: `${paths.length} current notes cover "${topic}": ${paths.join(', ')}` });
  }
  // A note that recommends deprecated code AND cites a superseded source contradicts a standard.
  for (const path of new Set(findings.filter((f) => f.kind === 'superseded-source').map((f) => f.path))) {
    if (findings.some((f) => f.path === path && f.kind === 'deprecated-symbol')) {
      const by = findings.find((f) => f.path === path && f.kind === 'superseded-source')!.message.split(', which ')[1]?.replace(' supersedes', '');
      findings.push({ path, kind: 'conflict', level: 'error', message: `contradicts ${by ?? 'a /standards decision'}: retire it or correct it` });
    }
  }
  return { checked, findings };
}

/** Sets top-level scalar fields in a note's YAML frontmatter, keeping everything else as written. */
export function setFrontmatter(markdown: string, entries: Record<string, string>): string {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(markdown);
  if (!match) throw new Error('The note has no frontmatter.');
  const lines = match[1]!.split(/\r?\n/);
  for (const [key, raw] of Object.entries(entries)) {
    const value = /^[\w./@-][\w ./@,()-]*$/.test(raw) ? raw : JSON.stringify(raw);
    const i = lines.findIndex((l) => l.startsWith(`${key}:`));
    if (i >= 0) lines[i] = `${key}: ${value}`;
    else lines.push(`${key}: ${value}`);
  }
  return `---\n${lines.join('\n')}\n---${match[2]}${markdown.slice(match[0].length)}`;
}

/**
 * Marks a note superseded in one attributed write (one `lore history` entry). The file stays
 * readable, so an agent that finds it sees `status: superseded` and where to look instead.
 */
export async function retireNote(lore: OpenLoreClient, path: string, options: { supersededBy?: string; reason?: string; by?: string } = {}): Promise<void> {
  if (!/^\/knowledge\/[A-Za-z0-9/._-]+\.md$/.test(path) || path.includes('..')) throw new Error('Only notes under /knowledge can be retired.');
  const content = await readLore(lore, path);
  if (content === undefined) throw new Error(`${path} does not exist`);
  const entries: Record<string, string> = { status: 'superseded', retired_at: new Date().toISOString().slice(0, 10), retired_by: options.by ?? 'maintainer' };
  if (options.supersededBy) entries.superseded_by = options.supersededBy;
  if (options.reason) entries.retired_reason = options.reason.replace(/[\n'"]/g, ' ').slice(0, 160);
  await writeLoreFile(lore, path, setFrontmatter(content, entries));
}

/** Writes a whole document in one OpenLore write (one `lore history` entry, attributed to the caller). */
export async function writeLoreFile(lore: OpenLoreClient, path: string, content: string): Promise<void> {
  const marker = 'LORE_WRITE_EOF';
  if (content.includes(marker)) throw new Error(`${path} contains the write marker; edit it by hand.`);
  const result = await lore.exec(`cat <<'${marker}' > ${shellQuote(path)}\n${content.endsWith('\n') ? content : `${content}\n`}${marker}`);
  if (result.exitCode !== 0) throw new Error(`Could not write ${path}: ${(result.stderr || result.stdout).trim()}`);
}
