import type { OpenLoreClient } from '../../agent-harness/src/openlore-client.ts';

/**
 * An in-memory stand-in for OpenLore's restricted shell, covering only the commands the
 * review and lifecycle modules send. Not a shell emulator: unknown commands fail loudly.
 */
export function fakeLore(initial: Record<string, string>): { client: OpenLoreClient; files: Map<string, string>; commands: string[] } {
  const files = new Map(Object.entries(initial));
  const commands: string[] = [];
  const unquote = (s: string) => s.replace(/^'(.*)'$/s, '$1').replace(/'\\''/g, "'");
  const ok = (stdout = '') => ({ stdout, stderr: '', exitCode: 0 });
  const missing = (path: string) => ({ stdout: '', stderr: `${path}: file does not exist`, exitCode: 1 });

  const exec = async (command: string) => {
    commands.push(command);
    let m: RegExpExecArray | null;
    if ((m = /^cat <<'(\w+)' > ('[^']+')\n([\s\S]*)\n?\1$/.exec(command))) {
      files.set(unquote(m[2]!), m[3]!);
      return ok();
    }
    if ((m = /^cat ('[^']+'|\S+)$/.exec(command))) {
      const path = unquote(m[1]!);
      return files.has(path) ? ok(files.get(path)) : missing(path);
    }
    if ((m = /^test -f ('[^']+'|\S+)$/.exec(command))) return files.has(unquote(m[1]!)) ? ok() : missing(m[1]!);
    if ((m = /^find (\/\S+) -name '\*\.md'$/.exec(command))) {
      return ok([...files.keys()].filter((p) => p.startsWith(`${m![1]}/`) && p.endsWith('.md')).join('\n'));
    }
    if (/^mkdir -p \/\S+$/.test(command)) return ok();
    if ((m = /^rm ('[^']+'|\S+)$/.exec(command))) {
      const path = unquote(m[1]!);
      return files.delete(path) ? ok() : missing(path);
    }
    if ((m = /^mv ('[^']+'|\S+) ('[^']+'|\S+)$/.exec(command))) {
      const from = unquote(m[1]!);
      if (!files.has(from)) return missing(from);
      files.set(unquote(m[2]!), files.get(from)!);
      files.delete(from);
      return ok();
    }
    if (command === 'lore meta /knowledge') {
      const lines = [...files.entries()]
        .filter(([p]) => p.startsWith('/knowledge/') && !p.endsWith('README.md'))
        .map(([p, content]) => {
          const meta: Record<string, string> = { path: p.slice('/knowledge/'.length) };
          const fm = /^---\n([\s\S]*?)\n---/.exec(content)?.[1] ?? '';
          for (const line of fm.split('\n')) {
            const kv = /^(\w+):\s*(.*)$/.exec(line);
            if (kv && !kv[2]!.startsWith('[')) meta[kv[1]!] = kv[2]!.replace(/^"(.*)"$/, '$1');
          }
          return JSON.stringify(meta);
        });
      return ok(lines.join('\n'));
    }
    throw new Error(`fake OpenLore does not handle: ${command}`);
  };
  return { client: { exec, close: async () => {} } as unknown as OpenLoreClient, files, commands };
}
