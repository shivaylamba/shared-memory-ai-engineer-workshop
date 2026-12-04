# Model providers

The Sydney edition runs on **open-weight models hosted on Nebius Token Factory**, used by OpenCode
(the primary path) and by the workshop harness. Other providers work in the harness for people who
bring their own key.

Keys live only in `.env` (gitignored). `npm run setup` asks for the key your path needs.

## Nebius Token Factory (primary)

Nebius Token Factory serves open-weight models behind an OpenAI-compatible API.

| Setting | Value |
|---|---|
| Base URL | `https://api.tokenfactory.nebius.com/v1` (`NEBIUS_BASE_URL` overrides it, for another OpenAI-compatible endpoint serving the same models) |
| Credential | `NEBIUS_API_KEY` in `.env` |
| Default model | `Qwen/Qwen3.8-27B` |
| Alternate | `moonshotai/Kimi-K3` |
| Also offered | `zai-org/GLM-5.4`, `deepseek-ai/DeepSeek-V4.1-Flash-1017` |

### Choosing the model in OpenCode

`npm run opencode` writes a project-scoped `opencode.json` into each exercise workspace with a
provider called `tokenfactory` and the four models above. (It is not called `nebius` because
OpenCode's bundled catalogue already has a `nebius` provider with an older model list.) The key and
the OpenLore token are referenced as `{env:…}`, so neither is written to disk.

```bash
# .env
OPENCODE_MODEL=moonshotai/Kimi-K3   # empty = Qwen/Qwen3.8-27B
```

`tokenfactory/moonshotai/Kimi-K3` also works. If `OPENCODE_MODEL` is empty and `MODEL_PROVIDER` is
`nebius`, `MODEL_ID` is used.

### Why Qwen3.8-27B is the default

The instructor ran the Exercise 01 baseline once per model (4 December 2026, OpenCode 1.19.6, the
workshop's restricted shell):

| Model | Time | Input tokens | Requests | Hidden checks |
|---|---|---|---|---|
| Qwen/Qwen3.8-27B | 30.8 s | 741,047 | 23 | 10/10 |
| moonshotai/Kimi-K3 | 87.2 s | 734,197 | 26 | 10/10 |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | 254.4 s | 782,334 | 20 | 10/10 |
| zai-org/GLM-5.4 (earlier run, unrestricted shell) | 405.8 s | 1,190,128 | 25 | 10/10 |

- **Qwen3.8-27B** was correct, by far the fastest, and cheap to run.
  In a room of 30, speed matters most.
- **Kimi-K3** was correct with similar token use, about three times slower. Use it as the stronger
  alternate if Qwen misbehaves on your task.
- All four passed. One run per model is not a benchmark; your times will vary with load.

The full OpenCode flow with Qwen3.8-27B in the same dry run: Exercise 02 capture in 35.6 s with 7
valid notes; Exercise 03 shared memory 10/10 in 24.2 s.

### Nebius in the harness

```bash
# .env
MODEL_PROVIDER=nebius        # the default
MODEL_ID=                    # empty = Qwen/Qwen3.8-27B
AGENT_TEMPERATURE=           # empty = 0.6 for Nebius; "default" sends no temperature
```

- The harness sends **temperature 0.6** for Nebius. With greedy decoding, Qwen looped in the
  harness (the same tool call again and again). Qwen and Kimi recommend 0.6 for agentic use.
  `AGENT_TEMPERATURE` overrides it; `AGENT_TEMPERATURE=default` sends none.
- A loop guard nudges the model when it makes the same tool call with the same input three times
  in a row.
- Measured with Qwen3.8-27B at 0.6: Exercise 01 10/10 (13.6–17.1 s), Exercise 02 two valid
  proposals (22.5 s), Exercise 03 10/10 (16.4 s).

## Other providers (harness)

The harness uses the [Vercel AI SDK](https://ai-sdk.dev) (`ai` 7.0.183) behind one small provider
registry (`agent-harness/src/providers/`). Every provider gets the same tools, prompts, budgets,
tracing and evaluation. **Only the selected provider needs a credential.**

```bash
# .env
MODEL_PROVIDER=nebius        # nebius | google | openai | anthropic | openrouter | openai-compatible | ollama
MODEL_ID=                    # empty = provider default
```

| Provider | Package | Credential | Default model | Status |
|---|---|---|---|---|
| `nebius` (default) | `@ai-sdk/openai-compatible` 3.0.96 | `NEBIUS_API_KEY` | `Qwen/Qwen3.8-27B` | **Live**, all three agent exercises (Dec 2026) |
| `google` | `@ai-sdk/google` 4.0.128 | `GOOGLE_GENERATIVE_AI_API_KEY` or `GEMINI_API_KEY` | `gemini-3.5-flash-lite` | Mock-API tests, and **live on a free-tier key** (Nov 2026) |
| `openai` | `@ai-sdk/openai` 4.0.125 (Responses API) | `OPENAI_API_KEY` | `gpt-5.4-mini` | Adapter tested against a mock; live: verify |
| `anthropic` | `@ai-sdk/anthropic` 4.0.110 | `ANTHROPIC_API_KEY` | `claude-haiku-5-5` | Adapter tested against a mock; live: verify |
| `openrouter` | `@openrouter/ai-sdk-provider` 3.1.0 | `OPENROUTER_API_KEY` | none: set `MODEL_ID` | Config tested; live not verified |
| `openai-compatible` | `@ai-sdk/openai-compatible` 3.0.96 | `OPENAI_COMPATIBLE_API_KEY` (optional) + `OPENAI_COMPATIBLE_BASE_URL` | none: set `MODEL_ID` | Config tested; live not verified |
| `ollama` | `@ai-sdk/openai-compatible` → `${OLLAMA_BASE_URL}/v1` | none | none: a pulled model with tool calling | Config tested; live not verified |

Notes on the others:

- **Gemini (verified live in an earlier edition):** `gemini-3.5-flash-lite` is the default because the free
  tier gives 3.x Flash only about 20 requests a day; one agent session needs 10 to 30 requests. With
  a paid key, set `MODEL_ID=gemini-3.6-flash`. On the free tier, also set
  `MODEL_REQUESTS_PER_MINUTE=5`. New AI Studio keys start with `AQ.`; older `AIza…` keys also work.
- **Rate limits:** the harness waits when a provider answers 429 or 503, up to 2 minutes for a
  per-minute limit. A daily-quota 429 stops the run with a hint. Waiting time is reported separately
  and does not count against `AGENT_MAX_RUNTIME_SECONDS`.
- **OpenAI, Anthropic:** small, tool-capable models. Paid keys required.
- **Local models:** `ollama` or `openai-compatible`. The refund task needs reliable multi-step tool
  calling; small local models may not manage it.
- No model IDs are hard-coded outside the provider files. `MODEL_ID` always wins.

## What "tested" means here

`agent-harness/tests/providers.test.ts` runs the **real** AI SDK provider packages against local
HTTP servers that imitate each API. Those tests check the endpoint path and auth header, that tools
are declared and tool results are sent back, that Gemini 3 thought signatures round-trip, that
usage is parsed, and that HTTP errors such as 429 produce a hint instead of a crash.

They do **not** prove that a model ID exists or that your key has quota. For that:

```bash
npm run smoke                       # one tiny live tool-calling round trip with your configured provider
MODEL_PROVIDER=anthropic npm run smoke
npm run doctor -- --live
```

## Usage metrics

Token counts come from the provider's usage metadata (harness) or the OpenCode session export
(`npm run collect`). If a value is missing for any request, the workshop reports it as
**unavailable**. It never estimates.

## Security

- Keys live only in `.env` (gitignored, mode 0600). They are never written to workspaces or run
  artifacts, and they never reach the browser.
- OpenCode reads the key and the OpenLore token from the environment (`{env:…}` in `opencode.json`).
- Traces are redacted: known secret values and key-shaped strings (`AQ.…`, `AIza…`, `sk-…`,
  `sk-ant-…`, JWTs, `Bearer …`).
- Agent-written code runs in a child process with a scrubbed environment, so no keys are visible to
  it.
