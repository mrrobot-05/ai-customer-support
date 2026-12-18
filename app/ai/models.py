import os

from pydantic_ai.models.fallback import FallbackModel
from pydantic_ai.models.openai import OpenAIChatModel
from pydantic_ai.providers.openai import OpenAIProvider

SUBQ_BASE_URL = "https://api.subq.ai/v1"


def _resolve(name: str) -> str | OpenAIChatModel:
    """Turn one setting name into a model Pydantic AI can run."""
    if not name.startswith("subq:"):
        return name
    api_key = os.environ.get("SUBQ_API_KEY")
    if not api_key:
        raise ValueError("SUBQ_API_KEY is required for a subq: model")
    return OpenAIChatModel(
        name.removeprefix("subq:"),
        provider=OpenAIProvider(base_url=SUBQ_BASE_URL, api_key=api_key),
    )


def build_model(value: str) -> str | FallbackModel:
    """Build a model from a setting value.

    A single model name is returned as-is. Comma-separated names form a
    fallback chain: on a model API error (rate limit, quota, unavailable)
    the next model in the chain takes over the same run.
    """
    names = [name.strip() for name in value.split(",") if name.strip()]
    if not names:
        raise ValueError("Model setting is empty")
    models = [_resolve(name) for name in names]
    if len(models) == 1:
        return models[0]
    return FallbackModel(models[0], *models[1:])
