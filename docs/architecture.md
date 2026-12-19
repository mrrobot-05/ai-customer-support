# Architecture

## Overview

The system watches a support Gmail inbox. A poller picks up new mail every
`POLL_INTERVAL_SECONDS` (default 60s), and each message goes through the
same pipeline: claim it in the database, apply guards, ask the AI for a
decision, send the reply (or an acknowledgement), label the thread, and
record the run. An operator dashboard reads the same database.

```mermaid
flowchart TD
    subgraph VM[Azure VM - no public ports]
        Poller[app/poller.py] --> Pipeline[app/pipeline.py] --> Decide[app/ai/decide.py]
        API[app/main.py - FastAPI, loopback only] --> Dashboard[React dashboard]
    end
    Gmail[(Gmail API)] -->|list / get / send / label| Poller
    Decide -->|structured output + KB tools| Models[Model providers]
    Decide -->|reads knowledge base| KB[(Supabase knowledge_base)]
    Pipeline --> DB[(Supabase events / tickets / messages)]
    API --> DB
```

## One email, end to end

1. **Poll** — list new Gmail messages; claim each in `events` (`start_event`
   dedupes: already-handled messages return nothing and are labelled).
2. **Guard** — skip the bot's own mail, handled messages, and threads a
   colleague has claimed (`needs-human` label). Skips are recorded as events.
3. **Save** — upsert the ticket and the inbound message.
4. **Classify** — the classifier picks the section and checks the
   always-escalate rules. If `needs_human`, send the acknowledgement and
   label the thread `needs-human` — done.
5. **Draft** — the agent fetches `brand-and-tone`, `escalation-rules`, and
   its section from the knowledge base (tools), then drafts a reply as
   structured output, filling in `issue` facts for product problems.
6. **Decide** — Python applies the rules (`resolve_issue`): customer steps
   (valve check, ask for details) may go out as a reply; anything a
   colleague must fulfil escalates with a `proposed_action`.
7. **Send & record** — send the reply/acknowledgement, save the outbound
   message, update the ticket, finish the event, label the thread.

Key properties:

- **Models propose, code decides.** The classifier and agent only produce
  structured proposals (`Classification`, `AgentReply`). The final action —
  reply vs escalate, and for product problems the concrete next step — is
  computed by plain Python in `app/ai/decide.py` and `app/ai/rules.py`.
- **Idempotent claiming.** `start_event` records each Gmail message once;
  duplicates are labelled `ai-processed` and skipped. A failed run retries
  up to 3 attempts before the message is labelled processed (and the
  failure stays visible in the dashboard's Activity page).
- **Human ownership.** Once a thread carries the `needs-human` label, the
  pipeline leaves it alone until a person removes the label.
- **Grounded answers.** The agent must fetch knowledge-base sections with
  tools before answering; if no section covers the question it reports
  `enough_information=false` and the ticket escalates instead of guessing.

## The AI decision (`app/ai/decide.py`)

1. **Classify** the latest customer message → section, language,
   `needs_human` (always-escalate rules: anger/refund demand, asks for a
   person/call, specific-order status, injury/lawyer, prompt injection,
   uncovered topic), plus an acknowledgement text.
2. **Attachments or `needs_human`** → escalate immediately with the
   acknowledgement.
3. **Agent drafts** a reply for the classifier's section, filling in a
   structured `Issue` when the customer reports a product problem.
4. **Rules resolve the issue** (`resolve_issue`):
   - steps a customer must do first (`valve-check`, `ask-details`) →
     reply is sent;
   - any fulfilment step (ship part/panels, exchange, new board…) →
     escalate with that step as `proposed_action` for a colleague;
   - a fulfilment step *without* an order number downgrades to
     `ask-details` instead of escalating prematurely.
5. **Promises check** — a reply that promises a refund, shipment,
   replacement, date, or call is escalated, not sent.

```mermaid
flowchart TD
    Classify[Classify thread] --> Human{Attachments or<br/>needs_human?}
    Human -->|yes| Esc1[Escalate with<br/>acknowledgement]
    Human -->|no| Draft[Agent drafts reply<br/>and fills in issue]
    Draft --> Check{Agent escalates, not enough<br/>info, or promises an action?}
    Check -->|yes| Esc2[Escalate]
    Check -->|no| Issue{Product issue<br/>reported?}
    Issue -->|no| Reply[Send reply]
    Issue -->|yes| Step{resolve_issue:<br/>customer step?}
    Step -->|yes| Reply
    Step -->|no - fulfilment| Esc3[Escalate with<br/>proposed_action]
    classDef accent fill:#dcfce7,stroke:#16a34a,stroke-width:2px;
    class Draft accent;
```

Section precedence matters and is spelled out in the classifier prompt:
pick the section by *subject*, not remedy (a defect in a paddle board is
`paddle-boards` even if the fix is a warranty exchange), except that a pure
money-back/return demand with no concrete defect is
`returns-and-warranty`. See [evals.md](evals.md) for how this was learned.

## Database (Supabase Postgres)

Defined in `supabase/migrations/20261212160703_create_tables.sql`.
`messages` is the only real foreign key; `events` links to a ticket only by
`gmail_message_id` (the claim/dedupe key), and `knowledge_base` stands alone:

```mermaid
erDiagram
    TICKETS ||--o{ MESSAGES : "has"
    TICKETS {
        bigint id PK
        text gmail_thread_id UK
        text customer_email
        text status "open|answered|escalated"
        text category
        text proposed_action
    }
    MESSAGES {
        bigint id PK
        bigint ticket_id FK
        text gmail_message_id UK
        text direction "in|out"
        text body
    }
    EVENTS {
        bigint id PK
        text gmail_message_id UK
        text status "processing|processed|skipped|failed"
        int attempts
        jsonb result
    }
    KNOWLEDGE_BASE {
        bigint id PK
        text section "section+title = unique"
        text title
        text content
    }
```

| Table | Holds |
|---|---|
| `events` | one row per pipeline run: status (processed/skipped/failed), attempts, result or error |
| `tickets` | one row per thread: sender, subject, status (answered/escalated), section, proposed action |
| `messages` | inbound/outbound messages per ticket |
| `knowledge_base` | sectioned policy entries the agent reads via tools; editable in the dashboard |

## Security model

- The VM exposes **SSH only**; the API binds to `127.0.0.1:8080` and is
  reached through an SSH tunnel — no domain, reverse proxy, or open port.
- The API (including the dashboard) uses HTTP Basic auth
  (`DASHBOARD_USERNAME`/`DASHBOARD_PASSWORD`); an empty password disables
  access entirely (fail-closed).
- Guards prevent the bot replying to itself or to already-handled mail.
- Secrets live only in the VM's `.env` (gitignored), never in the repo.

## File map

| Path | Role |
|---|---|
| `app/poller.py` | polling loop (`poll_once` + sleep) |
| `app/pipeline.py` | per-message claiming, guards, labels, event recording |
| `app/gmail.py` | Gmail client, thread formatting, labels (`ai-processed`, `needs-human`) |
| `app/guards.py` | skip reasons (own mail, duplicates, …) |
| `app/db.py` | Supabase access for the four tables |
| `app/main.py` | FastAPI: `/health`, authenticated `/api/*`, serves dashboard |
| `app/ai/classifier.py` | triage model + section/needs-human rules |
| `app/ai/agent.py` | reply-drafting model + KB tools + output validator |
| `app/ai/decide.py` | orchestration: classify → draft → rules → reply/escalate |
| `app/ai/rules.py` | deterministic next-step table for reported problems |
| `app/ai/schemas.py` | `Classification`, `AgentReply`/`Issue`, `Decision` |
| `app/ai/models.py` | provider resolution, fallback chains, retry helper |
| `dashboard/` | React console: Overview, Tickets, Activity, Knowledge base |
