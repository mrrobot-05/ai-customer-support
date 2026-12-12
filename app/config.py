from dotenv import load_dotenv
from pydantic_settings import BaseSettings

# Load .env into the environment, so Pydantic AI also finds ANTHROPIC_API_KEY.
load_dotenv()


class Settings(BaseSettings):
    google_client_id: str
    google_client_secret: str
    google_refresh_token: str
    database_url: str
    # Comma-separated names form a fallback chain (see app/ai/models.py).
    # Anthropic example: "anthropic:claude-haiku-5-5" / "anthropic:claude-sonnet-5-5"
    classifier_model: str = "google:gemini-3.5-flash-lite,openrouter:nvidia/nemotron-3.5-super-vl:free"
    agent_model: str = "google:gemini-3.8-flash,openrouter:meta/muse-ember-1.1:free"
    poll_interval_seconds: int = 60
    dashboard_username: str = "admin"
    dashboard_password: str = ""


settings = Settings()