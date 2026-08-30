"""
Shared generation helper for every "AI generates something structured"
feature: quizzes, assignments, viva questions, and lecture notes.

All of these follow the same shape: pull relevant chunks for a
subject/topic, ask the LLM to produce JSON matching a schema, and parse
it defensively (LLMs occasionally wrap JSON in prose or code fences).
Reusing one function keeps that parsing/retry logic in one place instead
of duplicated across four services.
"""
import json
import re

from app.config import settings


class GenerationError(Exception):
    """Raised when the LLM's output can't be parsed as the requested JSON shape."""


def generate_json(system_prompt: str, user_prompt: str, max_tokens: int = 2000) -> dict | list:
    raw = _call_llm(system_prompt, user_prompt, max_tokens)
    return _extract_json(raw)


def _call_llm(system_prompt: str, user_prompt: str, max_tokens: int) -> str:
    if settings.LLM_PROVIDER != "anthropic":
        raise NotImplementedError(f"Unsupported LLM_PROVIDER: {settings.LLM_PROVIDER}")

    import anthropic

    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=settings.LLM_MODEL,
        max_tokens=max_tokens,
        system=system_prompt,
        messages=[{"role": "user", "content": user_prompt}],
    )
    return "".join(block.text for block in response.content if block.type == "text").strip()


def _extract_json(raw: str) -> dict | list:
    # Strip ```json ... ``` or ``` ... ``` fences if the model added them
    fence_match = re.search(r"```(?:json)?\s*(.*?)```", raw, re.DOTALL)
    candidate = fence_match.group(1).strip() if fence_match else raw.strip()

    try:
        return json.loads(candidate)
    except json.JSONDecodeError as exc:
        raise GenerationError(f"Model did not return valid JSON: {exc}\nRaw output: {raw[:500]}") from exc


def context_block(chunks: list[str]) -> str:
    """
    Callers should check for an empty chunk list themselves and skip the
    LLM call entirely in that case (same anti-hallucination pattern as the
    chatbot in rag_service.py) rather than relying on the model to refuse.
    This is only used once chunks are known to be non-empty.
    """
    return "\n\n".join(f"[Source {i+1}]\n{c}" for i, c in enumerate(chunks))
