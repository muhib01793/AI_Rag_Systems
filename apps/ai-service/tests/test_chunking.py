from app.main import _chunks


def test_chunks_are_bounded_and_overlap_without_losing_text():
    text = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu"

    chunks = _chunks(text, size=24, overlap=6)

    assert len(chunks) > 1
    assert all(len(chunk) <= 24 for chunk in chunks)
    combined = " ".join(chunks)
    assert all(word in combined for word in text.split())
    assert all(
        any(left[-size:] == right[:size] for size in range(1, min(len(left), len(right)) + 1))
        for left, right in zip(chunks, chunks[1:])
    )


def test_chunks_returns_no_empty_fragments():
    assert _chunks(" \n\t ") == []
