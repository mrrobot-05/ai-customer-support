# Setup

## Prerequisites

- Python 3.13 and [uv](https://docs.astral.sh/uv/getting-started/installation/)
- Node 22+ (dashboard build)
- A Supabase project (free tier is enough)
- A Gmail account used as the support inbox — use a dedicated demo account,
  not a personal inbox
- An API key for at least one model provider (several have free tiers)

## Try the demo first (optional)

No accounts needed to look around: with Docker running,

```bash
docker compose -f docker-compose.demo.yml up
# http://127.0.0.1:8080 — login: admin / demo
```

This starts a local Postgres, applies the migration, and runs
`scripts/seed_demo.py` (fictional tickets/events + the knowledge base).
The poller and model calls are not started in demo mode. Reset data with
`docker compose -f docker-compose.demo.yml run --rm seed`; remove
everything (including the demo database volume) with
`docker compose -f docker-compose.demo.yml down -v`.

## 1. Install and configure

```bash
uv sync
cp .env.example .env
```

Fill in `.env` (see [Configuration](#configuration)). Never commit `.env`.

## 2. Supabase database

Create a project, then apply `supabase/migrations/20261212160703_create_tables.sql`
(SQL editor or `supabase db push` for a linked local project). This creates
`events`, `tickets`, `messages`, and `knowledge_base`. Copy the project's
connection string into `DATABASE_URL`.

## 3. Gmail API access

1. In Google Cloud Console, enable the **Gmail API** for a project.
2. Configure the OAuth consent screen (external, with your demo account as
   test user) and create an **OAuth client ID** (Desktop app type).
3. Run the helper, which completes the OAuth flow in the browser and prints
   a refresh token:

```bash
uv run python scripts/get_refresh_token.py
```

4. Put client ID/secret/refresh token into `.env`
   (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`).

`uv run python scripts/gmail_check.py` verifies access. The poller creates
the `ai-processed` and `needs-human` labels automatically on first use.

## 4. Seed the knowledge base

```bash
uv run python scripts/seed_knowledge_base.py
```

This loads `knowledge_base/*.md` into the `knowledge_base` table (20 entries
across 6 sections). Afterwards entries can be edited from the dashboard —
the agent reads the database, not the files.

## 5. Choose models

Models are provider-prefixed names resolved in `app/ai/models.py`:

| Setting example | Provider | Key env var |
|---|---|---|
| `nvidia:qwen/qwen4-35b-a3b` | NVIDIA NIM (hosted, free tier) | `NVIDIA_API_KEY` |
| `subq:subq-savant-1.4` | SubQ (OpenAI-compatible) | `SUBQ_API_KEY` |
| `openrouter:z-ai/glm-5.3:free` | OpenRouter (`:free` models) | `OPENROUTER_API_KEY` |
| `anthropic:<model>` | Anthropic (native) | `ANTHROPIC_API_KEY` |
| `google:<model>` | Google Gemini (native) | `GOOGLE_API_KEY` |

Notes:

- The classifier needs structured output; the agent needs structured
  output **and** tool calling. Not every free model offers both — verify
  against the provider's catalog, then let the evals judge (see
  [evals.md](evals.md)).
- **Fallback chains:** comma-separate models to fail over on provider
  errors, e.g.
  `AGENT_MODEL=nvidia:qwen/qwen4-35b-a3b,openrouter:z-ai/glm-5.3:free`.
- Both agent runs retry transient provider failures (connection drops,
  rate limits, 5xx) with backoff, and output-validation retries are set to
  3 — free models occasionally return malformed structured output.

```bash
# Example: free NVIDIA NIM for both roles
CLASSIFIER_MODEL=nvidia:qwen/qwen4-35b-a3b
AGENT_MODEL=nvidia:qwen/qwen4-35b-a3b
NVIDIA_API_KEY=...
```

## 6. Run locally

```bash
# Terminal 1 - API + dashboard
npm --prefix dashboard ci && npm --prefix dashboard run build   # once
uv run uvicorn app.main:app --port 8080

# Terminal 2 - Gmail poller
uv run python -m app.poller
```

Open http://127.0.0.1:8080 and sign in with `DASHBOARD_USERNAME` /
`DASHBOARD_PASSWORD`. Send a test email to the demo inbox and watch the
ticket appear. For a quick AI-only check without Gmail:

```bash
uv run python playground/try_pipeline.py
uv run python -m evals.run_evals
```

## Configuration

| Variable | Required | Purpose |
|---|---|---|
| `GOOGLE_CLIENT_ID` | yes | Gmail OAuth client |
| `GOOGLE_CLIENT_SECRET` | yes | Gmail OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | yes | Long-lived Gmail access (from `scripts/get_refresh_token.py`) |
| `DATABASE_URL` | yes | Supabase Postgres connection string |
| `CLASSIFIER_MODEL` | no (default `subq:subq-savant-1.4`) | Triage model; comma list = fallback chain |
| `AGENT_MODEL` | no (default `subq:subq-savant-1.4`) | Reply model; comma list = fallback chain |
| `NVIDIA_API_KEY` / `SUBQ_API_KEY` / `OPENROUTER_API_KEY` / `ANTHROPIC_API_KEY` / `GOOGLE_API_KEY` | per provider | Model API keys |
| `DASHBOARD_USERNAME` | no (default `admin`) | Dashboard/API basic-auth user |
| `DASHBOARD_PASSWORD` | set it | Dashboard/API basic-auth password (empty = API locked) |
| `POLL_INTERVAL_SECONDS` | no (default 60) | Poller interval |

## Production deployment

See [deployment.md](deployment.md) (Azure VM + Docker Compose).
