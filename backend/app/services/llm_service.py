"""
Wraps the LLM call that turns retrieved context into a grounded answer.
Pluggable by design (spec section 24) — only this file needs to change
to swap providers.
"""
import os
from app.config import settings
from app.rag.prompt_templates import SYSTEM_PROMPT, build_user_prompt

def generate_answer(query: str, context_chunks: list[str], language: str | None) -> str:
    user_prompt = build_user_prompt(query, context_chunks, language)

    # .env मधील सेटिंग वापरण्यासाठी (डिफॉल्ट gemini ठेवूया)
    provider = os.getenv("LLM_PROVIDER", getattr(settings, "LLM_PROVIDER", "gemini"))

    if provider == "gemini":
        return _call_gemini(user_prompt)
    elif provider == "anthropic":
        return _call_anthropic(user_prompt)

    raise NotImplementedError(f"Unsupported LLM_PROVIDER: {provider}")

def _call_gemini(user_prompt: str) -> str:
    import google.generativeai as genai
    
    # थेट इथे आपली Key टाकत आहोत, त्यामुळे .env चा प्रॉब्लेमच येणार नाही
    api_key = ""
        
    genai.configure(api_key=api_key)
    
    # System Prompt आणि User Prompt एकत्र करणे
    full_prompt = f"{SYSTEM_PROMPT}\n\nUser: {user_prompt}"
    
    model = genai.GenerativeModel('gemini-3.6-flash')
    response = model.generate_content(full_prompt)
    
    return response.text.strip()

def _call_anthropic(user_prompt: str) -> str:
    import anthropic

    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=settings.LLM_MODEL,
        max_tokens=1000,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_prompt}],
    )
    return "".join(block.text for block in response.content if block.type == "text").strip()