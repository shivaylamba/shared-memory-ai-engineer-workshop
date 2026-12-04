import { describe, expect, it } from 'vitest';
import { computeMetrics } from '../../evaluation/metrics.ts';
import { classifyLoreCommand, OPENCODE_BASH_PERMISSIONS, OPENCODE_PROVIDER_ID, opencodeConfig, opencodeModel, traceFromOpenCode, type OpenCodeExport } from '../lib/opencode.ts';

describe('OpenCode configuration', () => {
  it('points the tokenfactory provider at Nebius and references the token only through the environment', () => {
    const config = opencodeConfig({ model: 'Qwen/Qwen3.8-27B', mcpUrl: 'http://localhost:7420/mcp' }) as Record<string, any>;
    const provider = config.provider[OPENCODE_PROVIDER_ID];
    expect(provider.options.baseURL).toBe('https://api.tokenfactory.nebius.com/v1');
    expect(provider.options.apiKey).toBe('{env:NEBIUS_API_KEY}');
    expect(Object.keys(provider.models)).toContain('Qwen/Qwen3.8-27B');
    expect(config.model).toBe(`${OPENCODE_PROVIDER_ID}/Qwen/Qwen3.8-27B`);
    expect(config.mcp.openlore).toMatchObject({ type: 'remote', url: 'http://localhost:7420/mcp', oauth: false, headers: { Authorization: 'Bearer {env:OPENLORE_TOKEN}' } });
    expect(config.instructions).toEqual([]);
  });

  it('has no MCP server for the baseline', () => {
    const config = opencodeConfig({ model: 'Qwen/Qwen3.8-27B' }) as Record<string, any>;
    expect(config.mcp).toEqual({});
  });

  it('keeps the agent inside its workspace: no web, no outside files, a shell for tests and git only', () => {
    const config = opencodeConfig({ model: 'm' }) as Record<string, any>;
    expect(config.permission).toMatchObject({ webfetch: 'deny', websearch: 'deny', external_directory: 'deny', edit: 'allow' });
    expect(config.permission.bash).toBe(OPENCODE_BASH_PERMISSIONS);
    expect(OPENCODE_BASH_PERMISSIONS['*']).toBe('deny');
    expect(OPENCODE_BASH_PERMISSIONS['node --test*']).toBe('allow');
    for (const risky of ['find *', 'cat *', 'grep *', 'curl *']) expect(OPENCODE_BASH_PERMISSIONS[risky]).toBeUndefined();
  });

  it('chooses the model from OPENCODE_MODEL, then a Nebius MODEL_ID, then the default', () => {
    expect(opencodeModel({ OPENCODE_MODEL: 'tokenfactory/moonshotai/Kimi-K3' })).toBe('moonshotai/Kimi-K3');
    expect(opencodeModel({ MODEL_PROVIDER: 'nebius', MODEL_ID: 'zai-org/GLM-5.4' })).toBe('zai-org/GLM-5.4');
    expect(opencodeModel({ MODEL_PROVIDER: 'google', MODEL_ID: 'gemini-x' })).toBe('Qwen/Qwen3.8-27B');
  });
});

describe('OpenLore shell commands in an OpenCode session', () => {
  it('classifies reads, multi-file reads, searches, listings and publishes', () => {
    expect(classifyLoreCommand('cat /knowledge/decisions/a.md')).toMatchObject({ type: 'knowledge.read', path: '/knowledge/decisions/a.md' });
    expect(classifyLoreCommand("cat '/standards/decisions/ADR-002.md' /knowledge/b.md").paths).toEqual(['/standards/decisions/ADR-002.md', '/knowledge/b.md']);
    expect(classifyLoreCommand('grep -rn refund /knowledge').type).toBe('knowledge.search');
    expect(classifyLoreCommand('ls -R /standards').type).toBe('knowledge.list');
    expect(classifyLoreCommand("cat <<'EOF' | publish /proposals/refund-flow.md\n---\n...\nEOF")).toMatchObject({ type: 'knowledge.publish', slug: 'refund-flow' });
  });
});

describe('OpenCode session → workshop trace', () => {
  const exported: OpenCodeExport = {
    info: { id: 'ses_1', directory: '/ws' },
    messages: [
      { info: { role: 'user', time: { created: 1000 } }, parts: [{ type: 'text', text: 'Implement refunds' }] },
      {
        info: { role: 'assistant', modelID: 'Qwen/Qwen3.8-27B', providerID: 'tokenfactory', time: { created: 1100, completed: 9000 } },
        parts: [
          { type: 'tool', tool: 'openlore_lore_bash', state: { status: 'completed', input: { command: 'cat /standards/a.md /knowledge/b.md' }, output: 'x'.repeat(200), time: { start: 1200, end: 1300 } } },
          { type: 'tool', tool: 'read', state: { status: 'completed', input: { filePath: '/ws/src/app.ts' }, output: 'code', time: { start: 1400, end: 1500 } } },
          { type: 'tool', tool: 'read', state: { status: 'error', input: { filePath: '/etc/passwd' }, output: '', time: { start: 1500, end: 1510 } } },
          { type: 'tool', tool: 'grep', state: { status: 'completed', input: { pattern: 'refund' }, output: 'hits', time: { start: 1600, end: 1700 } } },
          { type: 'tool', tool: 'edit', state: { status: 'completed', input: { filePath: '/ws/src/refunds/refund-service.ts' }, output: '', time: { start: 2000, end: 2100 } } },
          { type: 'tool', tool: 'bash', state: { status: 'completed', input: { command: 'node --test "tests/**/*.test.ts" 2>&1 | tail -5' }, output: 'pass 14', time: { start: 3000, end: 4000 } } },
          { type: 'step-finish', tokens: { input: 100, output: 50, reasoning: 0, cache: { read: 900, write: 0 }, total: 1050 }, time: { end: 5000 } },
          { type: 'text', text: 'Done: refunds implemented.' },
        ],
      },
    ],
  } as unknown as OpenCodeExport;

  it('maps tools, tokens and knowledge reads onto the harness event types', () => {
    const session = traceFromOpenCode(exported, '/ws');
    expect(session.model).toBe('Qwen/Qwen3.8-27B');
    expect(session.userMessages).toEqual(['Implement refunds']);
    expect(session.finalText).toBe('Done: refunds implemented.');
    const types = session.events.map((e) => e.type);
    expect(types.filter((t) => t === 'knowledge.read')).toHaveLength(2);
    expect(session.events.find((e) => e.type === 'file.read')).toMatchObject({ path: 'src/app.ts' });
    expect(types.filter((t) => t === 'file.read')).toHaveLength(1);
    expect(session.events.find((e) => e.type === 'file.write')).toMatchObject({ path: 'src/refunds/refund-service.ts' });
    expect(types).toContain('tests.run');
    expect(session.events.find((e) => e.type === 'model.step')).toMatchObject({ usage: { inputTokens: 1000, outputTokens: 50, cachedInputTokens: 900 } });

    const metrics = computeMetrics(session.events as never);
    expect(metrics.values.inputTokens).toBe(1000);
    expect(metrics.values.uniqueKnowledgeDocsRead).toBe(2);
    expect(metrics.values.localFileReads).toBe(1);
    expect(metrics.values.testRuns).toBe(1);
  });
});

describe('start commands per path', () => {
  it('sends OpenCode participants to npm run opencode for the agent exercises only', async () => {
    const { startCommand } = await import('../lib/env.ts');
    expect(startCommand('01', { path: 'opencode', agent: 'opencode' })).toBe('npm run opencode -- 01');
    expect(startCommand('03', { path: 'opencode', agent: 'opencode' })).toBe('npm run opencode -- 03');
    expect(startCommand('04', { path: 'opencode', agent: 'opencode' })).toBe('npm run exercise -- 04');
    expect(startCommand('01', { path: 'harness' })).toBe('npm run exercise -- 01');
    expect(startCommand('01', { path: 'external', agent: 'claude-code' })).toBe('npm run exercise -- 01');
  });
});
