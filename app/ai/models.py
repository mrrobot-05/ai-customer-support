from pydantic_ai.models.fallback import FallbackModel


def build_model(value: str) -> str | FallbackModel:
    """Build a model from a setting value.

    A single model name is returned as-is. Comma-separated names form a
    fallback chain: on a model API error (rate limit, quota, unavailable)
    the next model in the chain takes over the same run.
    """
    names = [name.strip() for name in value.split(",") if name.strip()]
    if not names:
        raise ValueError("Model setting is empty")
    if len(names) == 1:
        return names[0]
    return FallbackModel(names[0], *names[1:])
