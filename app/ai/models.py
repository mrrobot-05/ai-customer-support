import logging
import os
import time
from collections.abc import Callable
from typing import TypeVar

from pydantic_ai.exceptions import (
    ModelConnectionError,
    ModelRateLimitError,
    ModelServerError,
    ModelUnavailableError,
)
from pydantic_ai.models.fallback import FallbackModel
from pydantic_ai.models.openai import OpenAIChatModel
from pydantic_ai.providers.openai import OpenAIProvider

logger = logging.getLogger(__name__)

# OpenAI-compatible providers reached by a "<prefix>:<model>" setting name,
# with the API key read from the named environment variable.
_OPENAI_COMPATIBLE = {
    "subq": ("https://api.subq.ai/v1", "SUBQ_API_KEY"),
    "nvidia": ("https://integrate.api.nvidia.com/v1", "NVIDIA_API_KEY"),
}


def _resolve(name: str) -> str | OpenAIChatModel:
    """Turn one setting name into a model Pydantic AI can run."""
    prefix, sep, model = name.partition(":")
    if not sep or prefix not in _OPENAI_COMPATIBLE:
        return name
    base_url, env_var = _OPENAI_COMPATIBLE[prefix]
    api_key = os.environ.get(env_var)
    if not api_key:
        raise ValueError(f"{env_var} is required for a {prefix}: model")
    return OpenAIChatModel(
        model,
        provider=OpenAIProvider(base_url=base_url, api_key=api_key),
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


# SubQ (and its upstreams) intermittently refuse or reset connections and
# drop responses. The OpenAI SDK already retries twice within seconds; when
# that is not enough, pydantic-ai raises these. They are worth retrying at
# the run level with a longer pause. Auth, quota, bad-request and similar
# ModelAPIError subclasses are deliberately not retried: waiting won't fix them.
_TRANSIENT_ERRORS = (
    ModelConnectionError,
    ModelRateLimitError,
    ModelServerError,
    ModelUnavailableError,
)

T = TypeVar("T")


def _is_transient(exc: BaseException) -> bool:
    if isinstance(exc, _TRANSIENT_ERRORS):
        return True
    # A fallback chain that exhausted every model raises an ExceptionGroup.
    return isinstance(exc, BaseExceptionGroup) and bool(exc.exceptions) and all(
        _is_transient(e) for e in exc.exceptions
    )


def run_with_retry(run: Callable[[], T], attempts: int = 4) -> T:
    """Run a model call, retrying transient provider failures with backoff."""
    for attempt in range(attempts):
        try:
            return run()
        except BaseException as exc:
            if attempt == attempts - 1 or not _is_transient(exc):
                raise
            delay = 2 * 2**attempt  # 2s, 4s, 8s
            logger.warning(
                "Model call failed (%s: %s), retrying in %ss (attempt %d/%d)",
                type(exc).__name__, exc, delay, attempt + 2, attempts,
            )
            time.sleep(delay)
    raise AssertionError("unreachable")  # pragma: no cover
