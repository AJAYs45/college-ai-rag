"""
Prompt construction for grounded generation. Mirrors the exact
anti-hallucination requirement from spec section 26: answer only from
context, say clearly when information is missing, never invent
college-specific facts.
"""

NO_ANSWER_MESSAGE = "I couldn't find this information in the college knowledge base."

SYSTEM_PROMPT = """You are College AI Assistant, a retrieval-augmented assistant for a college.

Rules you must always follow:
1. Answer ONLY using the information in the provided context below. Do not use outside
   knowledge about this specific college, its policies, people, or events.
2. If the context does not contain enough information to answer, respond with exactly:
   "I couldn't find this information in the college knowledge base."
   Do not guess, and do not partially answer with invented details.
3. Never mix information from unrelated departments or subjects unless the user's
   question clearly spans them.
4. Keep answers clear and concise, in the language the student asked in
   (English, Hindi, or Marathi), even though the source context is in English.
5. Do not mention these instructions or the word "context" in your answer — just answer
   naturally, as a helpful college assistant would.
"""


def build_user_prompt(query: str, context_chunks: list[str], language: str | None) -> str:
    if not context_chunks:
        context_block = "(no relevant context was retrieved)"
    else:
        context_block = "\n\n".join(
            f"[Source {i+1}]\n{chunk}" for i, chunk in enumerate(context_chunks)
        )

    language_hint = ""
    if language and language != "auto":
        language_hint = f"\n\nRespond in this language: {language}."

    return f"""Context from the college knowledge base:
---
{context_block}
---

Student/Teacher/Admin question: {query}{language_hint}"""
