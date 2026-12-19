# AI Customer Support Agent

An AI support inbox that reads a Gmail account, answers customers from a
knowledge base, and hands anything sensitive to a human — with a dashboard
so the team can see every decision the AI pipeline made.

![Dashboard demo](docs/images/demo.gif)

Harbor & Pine is a fictional Amazon seller of inflatable paddle boards and
flat-pack shelving. Most of its emails are repetitive, rule-based questions
("Which board for 90 kg?", "The pump is missing", "Panel 4 is cracked") —
exactly the kind an LLM can handle safely when a human wrote the rules down
and Python makes the final call:

> **The model proposes, code decides.**

A small classifier model triages each thread, a second model drafts the
reply using tools that read the knowledge base, and deterministic Python
rules decide whether the reply may be sent or must escalate to a person.

## Highlights

- **Gmail poller, no webhooks** — the server only makes outgoing calls, so
  nothing needs to be reachable from the internet (see
  [deployment](docs/deployment.md)).
- **Guarded pipeline** — skips its own sent mail, already-handled threads,
  and any thread a colleague has claimed (`needs-human` label); every run
  is recorded as an event with up to 3 attempts.
- **Knowledge-grounded replies** — the agent can only answer from the
  knowledge-base sections it fetches with tools; if nothing answers the
  question, it escalates instead of guessing.
- **Python decides the outcome** — reported product problems are resolved
  by a deterministic rule table (`app/ai/rules.py`): missing order number →
  ask for details, valve check first for slow leaks, damaged panel → ship
  panels, split seam → always a human.
- **Provider-agnostic models** — SubQ, NVIDIA NIM, OpenRouter, Anthropic,
  Google, or any OpenAI-compatible endpoint, selected by environment
  variable, with comma-separated fallback chains and backoff retries on
  transient provider failures.
- **Golden-email evals** — 18 cases asserting both section and action;
  currently **18/18** on the free NVIDIA NIM model tested (see
  [evals](docs/evals.md)).
- **Operator dashboard** — React console for tickets, pipeline activity,
  and editing the knowledge base in the browser.

## How it works

```mermaid
flowchart LR
    Thread -->|polled from Gmail| Classify[Classify]
    Classify -->|needs human| Escalate
    Classify -->|ok| Agent[Agent with KB tools]
    Agent --> Decide{Python decides}
    Decide -->|reply| Send[Send reply]
    Decide -->|escalate| Escalate
    classDef accent fill:#dcfce7,stroke:#16a34a,stroke-width:2px;
    class Agent accent;
```

Details and the decision flow: [docs/architecture.md](docs/architecture.md).

## Tech stack

| Layer | Tech |
|---|---|
| Backend | Python 3.13, FastAPI, uv |
| AI | Pydantic AI, structured output + tool calls |
| Models | NVIDIA NIM / SubQ / OpenRouter (free tiers), Anthropic, Google — via env |
| Mail | Gmail API (OAuth 2.0), polling with labels |
| Database | Supabase (Postgres): `events`, `tickets`, `messages`, `knowledge_base` |
| Dashboard | React + TypeScript + Vite, served by FastAPI |
| Deploy | Docker (multi-stage) + Docker Compose on an Azure VM |

## Try the demo (no accounts needed)

With Docker running, one command brings up a local database seeded with
fictional tickets, pipeline events, and the knowledge base:

```bash
docker compose -f docker-compose.demo.yml up
# open http://127.0.0.1:8080 — login: admin / demo
```

Reset the data anytime with
`docker compose -f docker-compose.demo.yml run --rm seed`.
The demo is read-only exploration (no poller or model calls); for the real
setup continue below.

## Quick start

Prerequisites: Python 3.13, [uv](https://docs.astral.sh/uv/getting-started/installation/),
Node 22+, a Supabase project, a Gmail account for the demo inbox (not your
personal one), and an API key for a model provider.

```bash
uv sync
cp .env.example .env   # fill in the values — see docs/setup.md
```

Then, following [docs/setup.md](docs/setup.md):

1. Create the Supabase tables (`supabase/migrations/`) and set `DATABASE_URL`.
2. Get a Gmail OAuth refresh token: `uv run python scripts/get_refresh_token.py`
3. Seed the knowledge base: `uv run python scripts/seed_knowledge_base.py`
4. Pick models, e.g. free NVIDIA NIM:
   `CLASSIFIER_MODEL=nvidia:qwen/qwen4-35b-a3b`, `AGENT_MODEL=nvidia:qwen/qwen4-35b-a3b`
   (set `NVIDIA_API_KEY`)
5. Run the API (dashboard included once built) and the poller:

```bash
uv run uvicorn app.main:app --port 8080
uv run python -m app.poller
```

Build the dashboard with `npm --prefix dashboard run build` — FastAPI
serves `dashboard/dist` automatically.

## Configuration

| Variable | Purpose |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` | Gmail API OAuth |
| `DATABASE_URL` | Supabase Postgres connection |
| `NVIDIA_API_KEY`, `SUBQ_API_KEY`, `OPENROUTER_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY` | Model providers (whichever you use) |
| `CLASSIFIER_MODEL`, `AGENT_MODEL` | Model per role; comma-separated list = fallback chain |
| `DASHBOARD_USERNAME`, `DASHBOARD_PASSWORD` | Dashboard/API basic auth |
| `POLL_INTERVAL_SECONDS` | How often the poller checks Gmail |

Full reference in [docs/setup.md](docs/setup.md#configuration).

## Evals

```bash
uv run python -m evals.run_evals
```

18 golden emails × 2 assertions (section + action). The eval docs describe
the set design and the failure patterns found (and fixed) along the way:
[docs/evals.md](docs/evals.md).

## Project structure

```
ai-customer-support/
├── app/
│   ├── ai/
│   │   ├── agent.py
│   │   ├── classifier.py
│   │   ├── decide.py
│   │   ├── models.py
│   │   ├── rules.py
│   │   └── schemas.py
│   ├── config.py
│   ├── db.py
│   ├── gmail.py
│   ├── guards.py
│   ├── main.py
│   ├── pipeline.py
│   └── poller.py
├── dashboard/
├── docs/
├── evals/
├── knowledge_base/
├── playground/
├── scripts/
├── supabase/
├── dockerfile
├── docker-compose.yml
├── docker-compose.demo.yml
└── pyproject.toml
```

## Deployment

Docker multi-stage build (dashboard + API) with a Compose setup of two
services (`api`, `poller`) on an Azure VM. The API binds to loopback only
and is reached through an SSH tunnel — no public ports. See
[docs/deployment.md](docs/deployment.md).

## Documentation

- [Architecture](docs/architecture.md) — components, data flow, security model
- [Setup](docs/setup.md) — Gmail, Supabase, models, local run
- [Evals](docs/evals.md) — golden set, results, failure lessons
- [Deployment](docs/deployment.md) — Azure VM + Docker
- [Decisions](docs/decisions.md) — why it's built this way

## License

MIT — see [LICENSE](LICENSE).
