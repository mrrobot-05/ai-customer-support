# Decisions

Short ADRs for the choices that shape this system. Newest last within each
theme; each entry is *context → decision → consequence*.

## 1. Poll Gmail instead of webhooks

- **Context:** Gmail push notifications need a public HTTPS endpoint and a
  Pub/Sub subscription.
- **Decision:** Poll `users.messages.list` on an interval
  (`POLL_INTERVAL_SECONDS`, default 60s).
- **Consequence:** The server makes only outgoing calls — no domain, no
  reverse proxy, no open HTTP port. Replies can be up to a poll interval
  late, which is fine for email support. A duplicate-delivery race is
  handled by claiming messages in the database (see architecture).

## 2. The model proposes, Python decides

- **Context:** An LLM that both drafts replies and decides outcomes will
  eventually promise shipments, refunds, or replacements it cannot fulfil.
- **Decision:** Models return structured proposals; `app/ai/decide.py` and
  the rule table in `app/ai/rules.py` compute the final action and, for
  reported problems, the concrete next step.
- **Consequence:** Fulfilment steps (ship part, exchange, new board)
  always escalate to a colleague with a `proposed_action`; the customer
  only ever receives safe replies (advice, questions, valve checks) or a
  human acknowledgement. Rule changes are code changes — reviewable and
  eval-covered.

## 3. Section = subject, not remedy

- **Context:** First eval run: a split paddle-board seam and a wrong
  shelving finish were classified `returns-and-warranty` because the
  remedy involved warranty/exchange.
- **Decision:** Classifier precedence — a concrete problem with a specific
  product stays in that product's section regardless of remedy or
  escalation triggers; `returns-and-warranty` is only for when the
  return/refund itself is the subject (including anger + money-back demand
  with no concrete defect).
- **Consequence:** Golden set pins both sides of the boundary (defect vs
  complaint). See [evals.md](evals.md).

## 4. Provider-agnostic models with fallback chains

- **Context:** Started on a single paid provider; connection drops and
  rate limits on free/aggregator endpoints were failing runs, and cost
  mattered for a portfolio-scale system.
- **Decision:** Models are addressed by env (`nvidia:…`, `subq:…`,
  `openrouter:…`, native `anthropic:`/`google:`), resolved in
  `app/ai/models.py`. Comma-separated lists form a `FallbackModel` chain.
- **Consequence:** Swapping providers is a `.env` change; free NIM/OpenRouter
  models carry the evals at 18/18 in testing. The classifier/agent can use
  different providers.

## 5. Retry transient failures, fast-fail the rest

- **Context:** Observed `ModelConnectionError` (dropped/reset connections)
  and occasional malformed structured output from smaller models killed
  entire pipeline runs.
- **Decision:** Two layers: (a) bounded backoff retries (2s/4s/8s) around
  each model run for transient error classes only — connection, rate-limit,
  server, unavailable — never auth/quota/bad-request; (b) pydantic-ai
  output-validation retries raised to 3, plus a schema validator that
  accepts a double-encoded JSON-string `issue` object.
- **Consequence:** Blips self-heal (in production and in evals); real
  configuration errors still surface immediately. Failed pipeline runs
  retry up to 3 attempts and remain visible in the dashboard.

## 6. Loopback-only deployment on an Azure VM

- **Context:** The dashboard shows real inbox contents; it does not need
  to be internet-facing.
- **Decision:** Docker Compose `api` port bound to `127.0.0.1:8080` on an
  Azure VM; NSG allows SSH only; operators connect via SSH tunnel.
- **Consequence:** No TLS/domain/proxy to operate and no public attack
  surface. Trade-off: every operator needs SSH access; sharing a live
  dashboard link is not possible (screenshots/GIFs cover demos instead).

## 7. Knowledge base in the database, editable in the dashboard

- **Context:** Policy answers change more often than code deploys.
- **Decision:** `knowledge_base/*.md` seeds the `knowledge_base` table;
  the agent reads sections from the database via tools; staff edit entries
  in the dashboard without a deploy.
- **Consequence:** Fixes to tone/rules are instant and auditable per entry,
  but the files and the database can drift — re-seeding overwrites edits,
  so treat the dashboard copy as the live source after first seed.

## 8. Multi-stage Docker image including the dashboard

- **Context:** The API serves the built React app; deploys should be one
  artifact.
- **Decision:** `dockerfile` builds the dashboard with Node, then copies
  `dist/` into the Python image; Compose runs `api` + `poller` from it.
- **Consequence:** `docker compose up -d --build` is the whole deploy.
  Image builds need Node + npm registry access at build time.
