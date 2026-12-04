import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deprecatedSymbols, driftReport, retireNote, setFrontmatter, supersededBy } from '../lib/lifecycle.ts';
import { approveProposal, restatedStandards, unifiedDiff, type Proposal } from '../lib/review.ts';
import { fakeLore } from './fake-lore.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const ADR_002 = '/standards/decisions/ADR-002-paygate-v2-adapter.md';
const STALE = '/knowledge/decisions/payment-provider.md';

function knowledgeBase(extra: Record<string, string> = {}) {
  return fakeLore({
    [ADR_002]: read('openlore/seed-knowledge/standards/decisions/ADR-002-paygate-v2-adapter.md'),
    ...extra,
  });
}

describe('memory lifecycle (Exercise 04)', () => {
  it('reads @deprecated exports from the application code', () => {
    const names = deprecatedSymbols().map((s) => s.name);
    expect(names).toContain('LegacyPayGateAdapter');
    expect(names).toContain('paiseToRupees');
  });

  it('parses "Supersedes:" lines in decision records', () => {
    const map = supersededBy([{ path: ADR_002, content: read('openlore/seed-knowledge/standards/decisions/ADR-002-paygate-v2-adapter.md') }]);
    expect(map.get('docs/runbooks/refunds-manual-2023.md')).toBe(ADR_002);
  });

  it('flags the stale note four ways and the corrected note not at all', async () => {
    const stale = await driftReport(knowledgeBase({ [STALE]: read('openlore/stale-demo/payment-provider.stale.md') }).client, { now: new Date('2026-12-09') });
    const kinds = stale.findings.filter((f) => f.path === STALE).map((f) => f.kind).sort();
    expect(kinds).toEqual(['conflict', 'deprecated-symbol', 'old-verification', 'superseded-source']);

    const corrected = await driftReport(knowledgeBase({ [STALE]: read('openlore/stale-demo/payment-provider.corrected.md') }).client, { now: new Date('2026-12-09') });
    expect(corrected.findings.filter((f) => f.level === 'error')).toEqual([]);
  });

  it('does not treat a cited symbol in the Source section, or a warned-about one, as a recommendation', async () => {
    const note = [
      '---',
      'title: Money',
      'status: current',
      'category: architecture',
      'source: [src/utils/money.ts]',
      'verified_at: 2026-12-04',
      'tags: [money]',
      '---',
      '# Money',
      '',
      '## Decision',
      'Amounts are integer paise. Only legacy v1 reports use rupees',
      '(`paiseToRupees`, deprecated). Never convert in domain code.',
      '',
      '## Source',
      '- src/utils/money.ts (`paiseToRupees`)',
    ].join('\n');
    const report = await driftReport(knowledgeBase({ '/knowledge/architecture/money.md': note }).client, { now: new Date('2026-12-09') });
    expect(report.findings).toEqual([]);
  });

  it('retires a note in one write and keeps the rest of it', async () => {
    const lore = knowledgeBase({ [STALE]: read('openlore/stale-demo/payment-provider.stale.md') });
    await retireNote(lore.client, STALE, { supersededBy: ADR_002, reason: "recommends the 'v1' adapter", by: 'maintainer' });
    expect(lore.commands.filter((c) => c.startsWith('cat <<'))).toHaveLength(1);
    const after = lore.files.get(STALE)!;
    expect(after).toContain('status: superseded');
    expect(after).toContain(`superseded_by: ${ADR_002}`);
    expect(after).toContain('retired_by: maintainer');
    expect(after).toContain('## Decision');
    const report = await driftReport(lore.client, { now: new Date('2026-12-09') });
    expect(report.findings.map((f) => f.kind)).toEqual(['retired']);
  });

  it('refuses to retire anything outside /knowledge', async () => {
    const lore = knowledgeBase();
    await expect(retireNote(lore.client, ADR_002)).rejects.toThrow('/knowledge');
    await expect(retireNote(lore.client, '/knowledge/../standards/x.md')).rejects.toThrow();
  });

  it('sets frontmatter fields in place, adds new ones and quotes unsafe values', () => {
    const before = '---\ntitle: A\nstatus: current\n---\n# Body\n';
    const after = setFrontmatter(before, { status: 'superseded', retired_reason: 'see: ADR-002 #2' });
    expect(after).toBe('---\ntitle: A\nstatus: superseded\nretired_reason: "see: ADR-002 #2"\n---\n# Body\n');
    expect(() => setFrontmatter('# no frontmatter', { a: 'b' })).toThrow();
  });
});

describe('review diff', () => {
  it('shows only the changed hunks, removals before additions', () => {
    const a = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
    const b = ['one', 'two', 'three', 'FOUR', 'five', 'six', 'seven', 'eight', 'nine'];
    expect(unifiedDiff(a, b, ['old', 'new'], 1)).toBe(['--- old', '+++ new', '@@ -3,3 +3,3 @@', ' three', '-four', '+FOUR', ' five', '@@ -8,1 +8,2 @@', ' eight', '+nine'].join('\n'));
    expect(unifiedDiff(a, a, ['old', 'new'])).toBe('');
  });
});

describe('review warnings', () => {
  const ADR_001 = '/standards/decisions/ADR-001-integer-paise.md';
  const lore = () =>
    fakeLore({
      [ADR_001]: read('openlore/seed-knowledge/standards/decisions/ADR-001-integer-paise.md'),
      [ADR_002]: read('openlore/seed-knowledge/standards/decisions/ADR-002-paygate-v2-adapter.md'),
    }).client;

  it('warns when a captured note repeats the standard it cites', async () => {
    const issues = await restatedStandards(lore(), read('scripts/tests/fixtures/restating-note.md'));
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ level: 'warning' });
    expect(issues[0]!.message).toContain(ADR_001);
  });

  it('accepts a note that links the standard and adds repository guidance', async () => {
    expect(await restatedStandards(lore(), read('scripts/tests/fixtures/applying-note.md'))).toEqual([]);
  });
});

describe('Exercise 05 checkpoint', () => {
  it('ships a valid update of the approved refund workflow note', async () => {
    const { validateNote } = await import('../../agent-harness/src/knowledge-format.ts');
    const { CORE_APP } = await import('../lib/paths.ts');
    const update = read('exercises/05-access-and-review/checkpoint/refund-workflow.md');
    expect(validateNote(update, { appRoot: CORE_APP }).filter((i) => i.level === 'error')).toEqual([]);
    const original = read('exercises/02-capture-knowledge/checkpoints/knowledge/runbooks/refund-workflow.md');
    expect(unifiedDiff(original.split('\n'), update.split('\n'), ['approved', 'proposed'])).toContain('+  refund twice.');
  });
});

describe('approving proposals', () => {
  const note = (line: string) => ['---', 'title: Retry', 'status: current', 'category: runbooks', 'source: [src/utils/retry.ts]', 'verified_at: 2026-12-04', 'tags: [retry]', '---', '# Retry', '', '## Decision', line, ''].join('\n');
  const proposal = (content: string, targetExists: boolean): Proposal => ({
    slug: 'retry', path: '/proposals/inbox/retry.md', content, issues: [], proposedBy: 'opencode-capture', category: 'runbooks', target: '/knowledge/runbooks/retry.md', targetExists,
  });

  it('moves a new note into /knowledge, then records the review', async () => {
    const lore = fakeLore({ '/proposals/inbox/retry.md': note('Use withRetry.') });
    const result = await approveProposal(lore.client, proposal(note('Use withRetry.'), false));
    expect(result).toMatchObject({ promoted: true, replaced: false });
    expect(lore.commands.some((c) => c.startsWith('mv '))).toBe(true);
    expect(lore.files.get('/knowledge/runbooks/retry.md')).toContain('proposed_by: opencode-capture');
    expect(lore.files.has('/proposals/inbox/retry.md')).toBe(false);
  });

  it('writes an update over the approved note, so its history continues, and removes the proposal', async () => {
    const lore = fakeLore({ '/knowledge/runbooks/retry.md': note('Use withRetry.'), '/proposals/inbox/retry.md': note('Use withRetry for refunds too.') });
    const result = await approveProposal(lore.client, proposal(note('Use withRetry for refunds too.'), true));
    expect(result).toMatchObject({ promoted: true, replaced: true });
    expect(lore.commands.some((c) => c.startsWith('mv ') || c === "rm '/knowledge/runbooks/retry.md'")).toBe(false);
    const after = lore.files.get('/knowledge/runbooks/retry.md')!;
    expect(after).toContain('Use withRetry for refunds too.');
    expect(after).toContain('reviewed_by: maintainer');
    expect(lore.files.has('/proposals/inbox/retry.md')).toBe(false);
  });
});
