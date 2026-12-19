# Deployment (Azure VM + Docker)

The system runs on a single **Azure VM (Ubuntu)** with Docker Compose.
There is no public HTTP surface: the network security group allows **SSH
only**, the API binds to loopback, and the dashboard is reached through an
SSH tunnel. Gmail and the model providers are outbound-only calls.

```mermaid
flowchart LR
    subgraph VM[Azure VM - Ubuntu, SSH only]
        API[api - FastAPI + dashboard<br/>127.0.0.1:8080 only]
        Poller[poller - Gmail polling]
    end
    Laptop[Operator laptop] -->|SSH tunnel<br/>-L 8080:127.0.0.1:8080| VM
    Poller -->|outbound only| Gmail[(Gmail)]
    Poller -->|outbound only| Models[Model providers]
    Poller --> DB[(Supabase)]
    API --> DB
```

## What runs

`docker-compose.yml` defines two services from one image (`dockerfile`):

| Service | Command | Notes |
|---|---|---|
| `api` | `uvicorn app.main:app --host 0.0.0.0 --port 8080` (image default) | Published as `127.0.0.1:8080` on the VM only |
| `poller` | `python -m app.poller` | Polls Gmail on `POLL_INTERVAL_SECONDS`; restarts unless stopped |

The image is multi-stage: Node builds `dashboard/` to static files, then
Python (`uv sync --locked --no-dev`) installs the backend and copies the
built dashboard in, so FastAPI serves everything from one container.

Both services read the same `.env` file (`env_file: .env`) and restart
automatically (`restart: unless-stopped`, capped logs).

## Deploy steps (summary)

1. **Create the VM** — Ubuntu LTS on Azure, SSH key authentication, and an
   NSG with a single inbound rule for SSH (from your IP if possible).
   No HTTP/HTTPS rules; port 8080 stays closed to the internet.
2. **Install Docker** (with the Compose plugin) on the VM.
3. **Clone the repo** and place a production `.env` on the VM
   (gitignored; never commit it) — Gmail OAuth vars, `DATABASE_URL`,
   model provider keys, `CLASSIFIER_MODEL`/`AGENT_MODEL`, a strong
   `DASHBOARD_PASSWORD`.
4. **Seed once** if the database is fresh (scripts/KB are bind-mounted;
   they are not baked into the image):
   `docker compose run --rm -v ./scripts:/app/scripts -v ./knowledge_base:/app/knowledge_base poller python scripts/seed_knowledge_base.py`
5. **Build and start:** `docker compose up -d --build`.
   Verify with `curl http://127.0.0.1:8080/health` **on the VM**.
6. **Access:** from your laptop,
   `ssh -L 8080:127.0.0.1:8080 <user>@<vm>` and open
   http://127.0.0.1:8080 — sign in with the dashboard credentials.

## Operating notes

- **Updates:** `git pull` on the VM, then `docker compose up -d --build`.
  Nothing in this repo auto-deploys; there is no CI/CD workflow.
- **Logs:** `docker compose logs -f poller` / `api` (log rotation is
  configured: 10 MB × 3 files).
- **Health:** `GET /health` returns `{"status": "ok"}` without auth.
- **Secrets:** `.env` stays on the VM; `credentials.json`, `.env` and
  `.azure/` are gitignored. Rotate `DASHBOARD_PASSWORD` like any credential.
- **Data:** Postgres is Supabase (managed, outside the VM); losing the VM
  loses only compute — redeploy from the repo + `.env` backup.
- **Scaling:** one poller instance per inbox. Running two pollers against
  the same Gmail account would double-process mail; event claiming
  dedupes within a single deployment's database, so keep it to one.

## Why no reverse proxy / domain

With loopback-only binding + SSH tunnel, there is nothing for the internet
to talk to: no TLS to manage, no open ports to scan, and the dashboard is
only ever reachable by someone holding the SSH key *and* the dashboard
password. If the team ever needs browser access without a tunnel, put the
API behind a reverse proxy with TLS on the VM and open 443 in the NSG —
the app itself needs no changes.
