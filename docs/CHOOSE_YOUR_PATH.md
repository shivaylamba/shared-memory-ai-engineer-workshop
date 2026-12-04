# Choose your path

```text
Can you install OpenCode and do you have a Nebius Token Factory key (handed out at the workshop)?
 ├─ yes → OpenCode (recommended)
 └─ no → Do you already use Claude Code, Codex or another MCP-capable agent?
          ├─ yes → Your agent
          └─ no → Do you have an API key with quota for any provider?
                   ├─ yes → Workshop harness
                   └─ no → Offline replay (or pair with someone)
```

| | OpenCode (primary) | Your agent | Workshop harness | Replay |
|---|---|---|---|---|
| Needs | OpenCode + `NEBIUS_API_KEY` | Claude Code / Codex / Antigravity / other | One provider key (Nebius by default) | Nothing |
| Runs the model | OpenCode, open-weight model on Nebius | Your agent | Workshop harness (Vercel AI SDK) | No (recorded) |
| OpenLore connection | MCP (`opencode.json`, token from the environment) | MCP (`.mcp.json`, `.codex/config.toml`, `.agents/mcp_config.json`) | MCP (built in) | Recorded snapshots |
| Same app, prompts, tests | ✔ | ✔ | ✔ | ✔ |
| Token and tool metrics | Measured (from the OpenCode session export) | Unavailable | Measured | Recorded |
| Knowledge reads measured | ✔ (session export) | ✔ (OpenLore event log) | ✔ (trace) | Recorded |
| Counts in Experiment A | Yes, when the workshop prompt was the session's only message | No (not controlled) | Yes | Yes (labelled replay) |
| Counts in Experiment B | ✔ | ✔ | ✔ | ✔ |
| Start Exercise 01 | `npm run opencode -- 01` | `npm run exercise -- 01 --mode external --agent <name>` | `npm run exercise -- 01 --mode harness` | `npm run exercise -- 01 --mode replay` |

**Why OpenCode is the primary path.** It has no built-in long-term memory, so the "amnesiac agent"
is easy to see. It runs open-weight models through an OpenAI-compatible provider. And it exports
each session, so the workshop can measure tokens, tool calls and knowledge reads exactly as it does
for the harness.

**Why other external agents cannot count in Experiment A.** A controlled comparison needs the same
tools, prompt, budget and model in both conditions. Claude Code, Codex and Antigravity bring their
own system prompts, tools and context management, and their token usage is not observable from
outside, so their runs are reported but labelled *not controlled*.

**Replay without the repository:** the instructor can hand out `workshop-replay.html`
(`npm run ui:static`). It plays the recorded runs and the comparison in any browser, offline.

**Prefer a browser to the terminal?** The workshop dashboard, `npm run ui`
([workshop-ui/README.md](../workshop-ui/README.md)), shows exercises, runs, review and comparisons.

**Switching paths:** run `npm run setup` again, or override one command with `--mode` (and `--agent`).
You can mix paths: for example, capture knowledge with OpenCode and consume it with Claude Code.
That is the [cross-agent demo](DEMO_SCRIPT.md).
