from app.rag.chunking import chunk_text


def test_empty_text_returns_no_chunks():
    assert chunk_text("", chunk_size=500, overlap=50) == []


def test_short_text_returns_single_chunk():
    text = "This is a short paragraph about DBMS normalization."
    chunks = chunk_text(text, chunk_size=500, overlap=50)
    assert len(chunks) == 1
    assert "normalization" in chunks[0]


def test_long_text_is_split_into_multiple_chunks():
    paragraph = "DBMS normalization reduces redundancy. " * 50  # long paragraph
    text = "\n\n".join([paragraph] * 3)
    chunks = chunk_text(text, chunk_size=200, overlap=20)
    assert len(chunks) > 1
    for c in chunks:
        assert len(c) <= 200 + 20 + 5  # allow small slack from overlap stitching


def test_consecutive_chunks_share_overlap_text():
    paragraph = "Sentence number %d about normalization theory. "
    text = "\n\n".join(paragraph % i for i in range(30))
    chunks = chunk_text(text, chunk_size=150, overlap=30)
    assert len(chunks) > 1
    # tail of chunk[i-1] should reappear at the head of chunk[i]
    tail = chunks[0][-30:]
    assert tail[:10] in chunks[1]
