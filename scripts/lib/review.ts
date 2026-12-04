import { asList, CATEGORIES, parseNote, validateNote, type NoteIssue } from '../../agent-harness/src/knowledge-format.ts';
import { setFrontmatter, sourceFingerprint, writeLoreFile } from './lifecycle.ts';
import { shellQuote, type OpenLoreClient } from '../../agent-harness/src/openlore-client.ts';
import { CORE_APP } from './paths.ts';

/**
 * Knowledge review, shared by `npm run lore:review` and the dashboard. Every
 * operation runs through OpenLore as the `maintainer` identity, so promotions and
 * rejections are governed writes recorded in `lore history`.
 */
export const INBOX = '/proposals/inbox';

export interface Proposal {
  slug: string;
  path: string;
  content: string;
  issues: NoteIssue[];
  proposedBy: string;
  category: string;
  target: string;
  targetExists: boolean;
}

export interface HistoryEntry {
  time: string;
  attribution: string;
  action: string;
  target?: string;
  from?: string;
}

export interface KnowledgeDoc {
  path: string;
  category: string;
  title?: string;
  status?: string;
  verifiedAt?: string;
  proposedBy?: string;
  contributedBy?: string;
  reviewedBy?: string;
}

async function run(lore: OpenLoreClient, cmd: string): Promise<string> {
  const result = await lore.exec(cmd);
  if (result.exitCode !== 0) throw new Error(`${cmd.split('\n')[0]}: ${(result.stderr || result.stdout).trim()}`);
  return result.stdout;
}

export async function historyOf(lore: OpenLoreClient, path: string): Promise<HistoryEntry[]> {
  const result = await lore.exec(`lore history ${shellQuote(path)}`);
  return result.stdout
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as HistoryEntry];
      } catch {
        return [];
      }
    });
}

export async function loadProposals(lore: OpenLoreClient): Promise<Proposal[]> {
  // Recursive: an agent that publishes to /proposals/inbox/<name>.md lands in /proposals/inbox/inbox/.
  const listing = await lore.exec(`find ${INBOX} -name '*.md'`);
  const paths = listing.stdout.split('\n').map((l) => l.trim()).filter((p) => p.startsWith(`${INBOX}/`) && p.endsWith('.md') && !p.endsWith('/README.md'));
  const proposals: Proposal[] = [];
  for (const path of paths.sort()) {
    const file = path.split('/').pop()!;
    const content = (await lore.exec(`cat ${shellQuote(path)}`)).stdout;
    const authors = [...new Set((await historyOf(lore, path)).map((h) => h.attribution).filter(Boolean))];
    const parsed = parseNote(content);
    const rawCategory = typeof parsed?.frontmatter.category === 'string' ? parsed.frontmatter.category : 'decisions';
    const category = (CATEGORIES as readonly string[]).includes(rawCategory) ? rawCategory : 'decisions';
    const target = `/knowledge/${category}/${file}`;
    proposals.push({
      slug: file.replace(/\.md$/, ''),
      path,
      content,
      issues: [...validateNote(content, { appRoot: CORE_APP }), ...(await restatedStandards(lore, content))],
      proposedBy: authors.join(', ') || 'unknown',
      category,
      target,
      targetExists: (await lore.exec(`test -f ${shellQuote(target)}`)).exitCode === 0,
    });
  }
  return proposals;
}

/** Notes above this share of a cited standard's word 5-grams mostly repeat it (measured: 52-71% for restatements, at most 21% for notes that add repo guidance). */
export const RESTATEMENT_THRESHOLD = 0.4;

function wordGrams(text: string, n = 5): Set<string> {
  const words = text.toLowerCase().replace(/[`*_#>\[\]()|-]/g, ' ').split(/\s+/).filter(Boolean);
  const grams = new Set<string>();
  for (let i = 0; i + n <= words.length; i++) grams.add(words.slice(i, i + n).join(' '));
  return grams;
}

/** The share of the standard's word 5-grams that also appear in the note (0 to 1). */
export function restatementShare(note: string, standard: string): number {
  const fromStandard = wordGrams(standard);
  if (fromStandard.size === 0) return 0;
  const inNote = wordGrams(note);
  let shared = 0;
  for (const gram of fromStandard) if (inNote.has(gram)) shared++;
  return shared / fromStandard.size;
}

/**
 * Warnings for notes that repeat a /standards document they cite. The drift rule keeps
 * architecture and standards in one place; a copy in /knowledge goes stale on its own.
 */
export async function restatedStandards(lore: OpenLoreClient, content: string): Promise<NoteIssue[]> {
  const cited = [...new Set([...content.matchAll(/\/standards\/[\w./-]+\.md/g)].map((m) => m[0]))];
  const issues: NoteIssue[] = [];
  for (const path of cited) {
    if (path.includes('..')) continue;
    const standard = await lore.exec(`cat ${shellQuote(path)}`);
    if (standard.exitCode !== 0) continue;
    const share = restatementShare(content, standard.stdout);
    if (share > RESTATEMENT_THRESHOLD) {
      issues.push({ level: 'warning', message: `repeats much of ${path} (${Math.round(share * 100)}%); link to it and keep only what it does not say` });
    }
  }
  return issues;
}

export async function listApprovedKnowledge(lore: OpenLoreClient): Promise<KnowledgeDoc[]> {
  const result = await lore.exec('lore meta /knowledge');
  const docs: KnowledgeDoc[] = [];
  for (const line of result.stdout.split('\n')) {
    if (!line.startsWith('{')) continue;
    try {
      const meta = JSON.parse(line) as Record<string, unknown>;
      const rel = String(meta.path);
      const str = (key: string) => (typeof meta[key] === 'string' ? (meta[key] as string) : undefined);
      docs.push({
        path: `/knowledge/${rel}`,
        category: rel.includes('/') ? rel.split('/')[0]! : 'general',
        title: str('title'),
        status: str('status'),
        verifiedAt: str('verified_at')?.slice(0, 10),
        proposedBy: str('proposed_by'),
        contributedBy: str('contributed_by'),
        reviewedBy: str('reviewed_by'),
      });
    } catch {
      // skip malformed lines
    }
  }
  return docs.sort((a, b) => a.path.localeCompare(b.path));
}

export async function readDocument(lore: OpenLoreClient, path: string): Promise<{ content: string; history: HistoryEntry[] }> {
  if (!/^\/(knowledge|proposals\/inbox)(\/[A-Za-z0-9][A-Za-z0-9._-]*)+\.md$/.test(path) || path.includes('..')) {
    throw new Error('Only Markdown documents under /knowledge or /proposals/inbox can be opened.');
  }
  const content = await run(lore, `cat ${shellQuote(path)}`);
  return { content, history: await historyOf(lore, path) };
}

export interface ApproveResult {
  promoted: boolean;
  target: string;
  replaced: boolean;
  reason?: string;
}

export async function approveProposal(lore: OpenLoreClient, p: Proposal, options: { force?: boolean } = {}): Promise<ApproveResult> {
  const errors = p.issues.filter((i) => i.level === 'error');
  if (errors.length > 0 && !options.force) {
    return { promoted: false, target: p.target, replaced: false, reason: `${errors.length} validation error(s): ${errors.map((e) => e.message).join('; ')}` };
  }
  await run(lore, `mkdir -p /knowledge/${p.category}`);
  const exists = (await lore.exec(`test -f ${shellQuote(p.target)}`)).exitCode === 0;
  const today = new Date().toISOString().slice(0, 10);
  // Fingerprint of the sources at review time: `npm run lore:drift` reports notes whose sources changed since.
  const sha = await sourceFingerprint(lore, asList(parseNote(p.content)?.frontmatter.source));
  // Record the review in the note itself, in one write (`lore meta set` would take one write per field).
  const review: Record<string, string> = { proposed_by: p.proposedBy.replace(/['"\n]/g, ''), reviewed_by: 'maintainer', reviewed_at: today, ...(sha ? { source_sha: sha } : {}) };
  if (exists) {
    // An update: write over the approved note so `lore history` keeps its earlier versions
    // (a move onto the path would start a new lineage), then remove the proposal.
    await writeLoreFile(lore, p.target, setFrontmatter(p.content, review));
    await run(lore, `rm ${shellQuote(p.path)}`);
  } else {
    // A new note: move it, so `lore history` shows the agent's original write.
    await run(lore, `mv ${shellQuote(p.path)} ${shellQuote(p.target)}`);
    const moved = await lore.exec(`cat ${shellQuote(p.target)}`);
    if (moved.exitCode !== 0) throw new Error(`Could not read ${p.target} after the move`);
    await writeLoreFile(lore, p.target, setFrontmatter(moved.stdout, review));
  }
  return { promoted: true, target: p.target, replaced: exists };
}

export async function rejectProposal(lore: OpenLoreClient, p: Proposal): Promise<void> {
  await run(lore, `rm ${shellQuote(p.path)}`);
}

/** Frontmatter fields the review step itself writes; they are not part of what an agent proposes. */
export const REVIEW_FIELDS = ['proposed_by', 'reviewed_by', 'reviewed_at', 'source_sha'];

function withoutReviewFields(markdown: string): string[] {
  const lines = markdown.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  return lines.filter((line, i) => !(i > 0 && i < end && REVIEW_FIELDS.some((f) => line.startsWith(`${f}:`))));
}

/** A unified diff of two texts (line LCS), with `context` unchanged lines around each change. */
export function unifiedDiff(a: string[], b: string[], labels: [string, string], context = 2): string {
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const ops: { op: ' ' | '-' | '+'; line: string; ai: number; bi: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) ops.push({ op: ' ', line: a[i]!, ai: i++, bi: j++ });
    else if (i < n && (j >= m || lcs[i + 1]![j]! >= lcs[i]![j + 1]!)) ops.push({ op: '-', line: a[i]!, ai: i++, bi: j });
    else ops.push({ op: '+', line: b[j]!, ai: i, bi: j++ });
  }
  const changed = ops.map((o, k) => (o.op !== ' ' ? k : -1)).filter((k) => k >= 0);
  if (changed.length === 0) return '';
  const out = [`--- ${labels[0]}`, `+++ ${labels[1]}`];
  let k = 0;
  while (k < changed.length) {
    const start = Math.max(0, changed[k]! - context);
    let stop = Math.min(ops.length - 1, changed[k]! + context);
    while (k + 1 < changed.length && changed[k + 1]! - context <= stop + 1) stop = Math.min(ops.length - 1, changed[++k]! + context);
    k++;
    const hunk = ops.slice(start, stop + 1);
    const aCount = hunk.filter((o) => o.op !== '+').length;
    const bCount = hunk.filter((o) => o.op !== '-').length;
    out.push(`@@ -${hunk[0]!.ai + 1},${aCount} +${hunk[0]!.bi + 1},${bCount} @@`);
    for (const o of hunk) out.push(`${o.op}${o.line}`);
  }
  return out.join('\n');
}

/** What an update proposal changes in the approved note (review-managed fields left out). */
export async function diffAgainstTarget(lore: OpenLoreClient, p: Proposal): Promise<string> {
  if (!p.targetExists) return '';
  const current = await lore.exec(`cat ${shellQuote(p.target)}`);
  if (current.exitCode !== 0) return '';
  return unifiedDiff(withoutReviewFields(current.stdout), withoutReviewFields(p.content), [p.target, p.path]) || '(no changes besides review metadata)';
}

export function titleOf(content: string): string | undefined {
  const title = parseNote(content)?.frontmatter.title;
  return typeof title === 'string' ? title : undefined;
}
