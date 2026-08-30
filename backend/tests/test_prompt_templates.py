from app.rag.prompt_templates import build_user_prompt, NO_ANSWER_MESSAGE, SYSTEM_PROMPT


def test_no_answer_message_is_stable():
    # This exact string is what the RAG service checks for to decide
    # "grounded" vs "not grounded" — changing it would silently break
    # that check, so pin the literal text here.
    assert NO_ANSWER_MESSAGE == "I couldn't find this information in the college knowledge base."


def test_system_prompt_forbids_outside_knowledge():
    assert "ONLY" in SYSTEM_PROMPT
    assert NO_ANSWER_MESSAGE in SYSTEM_PROMPT


def test_prompt_includes_all_context_chunks():
    chunks = ["Chunk about DBMS.", "Chunk about normalization."]
    prompt = build_user_prompt("Explain normalization", chunks, language="en")
    assert "Chunk about DBMS." in prompt
    assert "Chunk about normalization." in prompt
    assert "Explain normalization" in prompt


def test_prompt_handles_empty_context():
    prompt = build_user_prompt("Explain normalization", [], language="en")
    assert "no relevant context" in prompt
