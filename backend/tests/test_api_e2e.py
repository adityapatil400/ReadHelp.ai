import io
import os
import sys
import tempfile
from pathlib import Path

# Isolate test DB and storage directories before importing app
TMP_DIR = tempfile.mkdtemp(prefix="readhelp_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{TMP_DIR}/test_readhelp.db"
os.environ["UPLOAD_DIR"] = f"{TMP_DIR}/uploads"
os.environ["CHROMA_DIR"] = f"{TMP_DIR}/chroma"
os.environ["GROQ_API_KEY"] = ""

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

import pymupdf as fitz  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


def make_sample_pdf_bytes() -> bytes:
    doc = fitz.open()
    p1 = doc.new_page()
    p1.insert_text(
        (72, 72),
        "Chapter 1: Remarkable Progress\n\n"
        "She made remarkable progress when she began reading with patience and curiosity. "
        "Deep reading cultivates resilience of mind.",
    )
    p2 = doc.new_page()
    p2.insert_text(
        (72, 72),
        "Chapter 2: Lucid Thinking\n\n"
        "Context clues help learners understand ephemeral nuances in spoken and written prose.",
    )
    buf = io.BytesIO()
    doc.save(buf)
    doc.close()
    return buf.getvalue()


def run_e2e():
    client = TestClient(app)

    # 1. Health check
    health = client.get("/api/health")
    assert health.status_code == 200, health.text
    h_data = health.json()
    assert h_data["status"] == "ok"
    assert h_data["groq_configured"] is False
    print("1. Health check OK:", h_data)

    # 2. Upload PDF & PyMuPDF extraction (no authentication)
    pdf_bytes = make_sample_pdf_bytes()
    upload = client.post(
        "/api/books/upload",
        files={"file": ("remarkable_book.pdf", pdf_bytes, "application/pdf")},
        data={"title": "Remarkable Progress", "author": "Test Author"},
    )
    assert upload.status_code == 201, upload.text
    book = upload.json()
    assert book["totalPages"] == 2
    assert len(book["pages"]) == 2
    assert "remarkable progress" in book["pages"][0]["text"].lower()
    book_id = book["id"]
    print(f"2. PDF upload & PyMuPDF extraction OK (pages={book['totalPages']}, ragIndexed={book['ragIndexed']})")

    # 3. Update reading progress & bookmark
    prog = client.patch(
        f"/api/reader/{book_id}/progress",
        json={
            "current_page": 2,
            "bookmarks": [1, 2],
            "reading_seconds_delta": 45,
            "listening_seconds_delta": 30,
        },
    )
    assert prog.status_code == 200, prog.text
    assert prog.json()["currentPage"] == 2
    assert prog.json()["progressPercent"] == 100
    assert prog.json()["completed"] is True
    print("3. Reading progress & bookmark OK")

    # 4. Dictionary explain: explicit 503 when GROQ_API_KEY is unconfigured (no fake demo response)
    unconf = client.post(
        "/api/dictionary/explain",
        json={
            "word": "remarkable",
            "sentence": "She made remarkable progress.",
            "paragraph": "She made remarkable progress through consistent practice.",
            "target_language": "Marathi",
        },
    )
    assert unconf.status_code == 503, unconf.text
    assert "GROQ_API_KEY" in unconf.json()["detail"]

    # 4b. Test full Groq response validation, proper-noun handling, and caching for all 8 test terms
    import json as _json
    from unittest.mock import patch
    from app.config import settings as app_settings

    MOCK_GROQ_ENTRIES = {
        "remarkable": {
            "word": "Remarkable",
            "pronunciation": "/rɪˈmɑːrkəbəl/",
            "part_of_speech": "adjective",
            "english_meaning": "Worthy of attention; extraordinary.",
            "simple_explanation": "Something very special or impressive.",
            "marathi_meaning": "उल्लेखनीय / विलक्षण / विशेष",
            "hindi_meaning": "उल्लेखनीय / असाधारण",
            "example_sentence": "She made remarkable progress.",
            "synonyms": ["extraordinary", "exceptional", "impressive"],
            "antonyms": ["ordinary", "unremarkable"],
            "difficulty": "Intermediate",
            "contextual_meaning": "Describes impressive and noticeable progress.",
            "is_proper_noun_or_technical": False,
        },
        "opportunity": {
            "word": "Opportunity",
            "pronunciation": "/ˌɒpəˈtjuːnɪti/",
            "part_of_speech": "noun",
            "english_meaning": "A set of circumstances making it possible to do something.",
            "simple_explanation": "A good chance to do or achieve something.",
            "marathi_meaning": "संधी / सुयोग",
            "hindi_meaning": "अवसर / मौका",
            "example_sentence": "Reading every day creates a great opportunity to grow.",
            "synonyms": ["chance", "opening", "occasion"],
            "antonyms": ["obstacle", "disadvantage"],
            "difficulty": "Beginner",
            "contextual_meaning": "A helpful chance to improve skills.",
            "is_proper_noun_or_technical": False,
        },
        "extraordinary": {
            "word": "Extraordinary",
            "pronunciation": "/ɪkˈstrɔːdɪnəri/",
            "part_of_speech": "adjective",
            "english_meaning": "Very unusual or remarkable.",
            "simple_explanation": "Much better or more unusual than normal.",
            "marathi_meaning": "असाधारण / विलक्षण",
            "hindi_meaning": "असाधारण / अद्भुत",
            "example_sentence": "Her dedication produced extraordinary results.",
            "synonyms": ["remarkable", "exceptional", "amazing"],
            "antonyms": ["ordinary", "common"],
            "difficulty": "Intermediate",
            "contextual_meaning": "Highlights unusually strong achievement.",
            "is_proper_noun_or_technical": False,
        },
        "vocabulary": {
            "word": "Vocabulary",
            "pronunciation": "/vəˈkæbjʊləri/",
            "part_of_speech": "noun",
            "english_meaning": "The body of words used in a particular language or by a person.",
            "simple_explanation": "All the words a person knows and uses.",
            "marathi_meaning": "शब्दसंग्रह / शब्दसंपत्ती",
            "hindi_meaning": "शब्दावली / शब्दकोश",
            "example_sentence": "Reading books expands your English vocabulary.",
            "synonyms": ["lexicon", "terminology", "word stock"],
            "antonyms": [],
            "difficulty": "Beginner",
            "contextual_meaning": "Refers to the set of English words a learner builds.",
            "is_proper_noun_or_technical": False,
        },
        "amazon": {
            "word": "Amazon",
            "pronunciation": "/ˈæməzən/",
            "part_of_speech": "proper noun",
            "english_meaning": "A major American technology and cloud-computing company.",
            "simple_explanation": "A global tech company behind Amazon Web Services (AWS).",
            "marathi_meaning": "अॅमेझॉन (क्लाउड आणि तंत्रज्ञान क्षेत्रातील जागतिक कंपनी)",
            "hindi_meaning": "अमेज़न (एक प्रमुख तकनीक और क्लाउड कंपनी)",
            "example_sentence": "Amazon Web Services (AWS) is a cloud computing platform.",
            "synonyms": ["invented_synonym_should_be_stripped"],
            "antonyms": ["invented_antonym_should_be_stripped"],
            "difficulty": "Beginner",
            "contextual_meaning": "Refers to the technology company behind AWS, not the river or forest.",
            "is_proper_noun_or_technical": True,
        },
        "cloud computing": {
            "word": "Cloud Computing",
            "pronunciation": "/klaʊd kəmˈpjuːtɪŋ/",
            "part_of_speech": "noun phrase",
            "english_meaning": "Delivery of computing services over the internet.",
            "simple_explanation": "Using servers and software over the internet instead of a local PC.",
            "marathi_meaning": "क्लाउड कॉम्प्युटिंग (इंटरनेटद्वारे संगणकीय सेवा वापरण्याची पद्धत)",
            "hindi_meaning": "क्लाउड कंप्यूटिंग (इंटरनेट के माध्यम से कंप्यूटिंग सेवाएं)",
            "example_sentence": "Amazon Web Services (AWS) is a cloud computing platform.",
            "synonyms": [],
            "antonyms": [],
            "difficulty": "Intermediate",
            "contextual_meaning": "On-demand servers, databases, and tools accessed online.",
            "is_proper_noun_or_technical": True,
        },
        "infrastructure": {
            "word": "Infrastructure",
            "pronunciation": "/ˈɪnfrəstrʌktʃər/",
            "part_of_speech": "noun",
            "english_meaning": "The basic physical and organizational structures needed for operation.",
            "simple_explanation": "The core systems and hardware that keep a service running.",
            "marathi_meaning": "पायाभूत सुविधा / मूलभूत संरचना",
            "hindi_meaning": "बुनियादी ढांचा / आधारभूत संरचना",
            "example_sentence": "Cloud providers manage global server infrastructure.",
            "synonyms": ["foundation", "framework", "architecture"],
            "antonyms": [],
            "difficulty": "Advanced",
            "contextual_meaning": "Underlying hardware and network systems.",
            "is_proper_noun_or_technical": False,
        },
        "resilient": {
            "word": "Resilient",
            "pronunciation": "/rɪˈzɪliənt/",
            "part_of_speech": "adjective",
            "english_meaning": "Able to withstand or recover quickly from difficult conditions.",
            "simple_explanation": "Strong enough to recover fast after problems.",
            "marathi_meaning": "लवचिक / प्रतिकूलतेतून सावरण्यास सक्षम",
            "hindi_meaning": "लचीला / कठिनाइयों से उबरने में सक्षम",
            "example_sentence": "Distributed systems are designed to stay resilient.",
            "synonyms": ["adaptable", "tough", "durable"],
            "antonyms": ["fragile", "weak"],
            "difficulty": "Intermediate",
            "contextual_meaning": "Describes staying strong and recovering quickly.",
            "is_proper_noun_or_technical": False,
        },
    }

    class _FakeMsg:
        def __init__(self, content: str):
            self.content = content

    class _FakeChoice:
        def __init__(self, content: str):
            self.message = _FakeMsg(content)

    class _FakeResp:
        def __init__(self, content: str):
            self.choices = [_FakeChoice(content)]

    class _FakeCompletions:
        def create(self, **kwargs):
            user_content = kwargs["messages"][1]["content"].lower()
            for term, payload in MOCK_GROQ_ENTRIES.items():
                if f'"{term}"' in user_content:
                    return _FakeResp(_json.dumps(payload))
            raise RuntimeError(f"Unexpected term in test: {user_content}")

    class _FakeChat:
        completions = _FakeCompletions()

    class _FakeGroq:
        chat = _FakeChat()
        def with_options(self, **_kwargs):
            return self

    with (
        patch.object(app_settings, "GROQ_API_KEY", "gsk_test_dummy_key"),
        patch("app.services.translation_service.get_groq_client", return_value=_FakeGroq()),
    ):
        for test_word in [
            "Remarkable",
            "Opportunity",
            "Extraordinary",
            "Vocabulary",
            "Amazon",
            "Cloud Computing",
            "Infrastructure",
            "Resilient",
        ]:
            sentence = (
                "Amazon Web Services (AWS) is a cloud computing platform."
                if test_word in ("Amazon", "Cloud Computing")
                else f"Example context containing {test_word}."
            )
            r = client.post(
                "/api/dictionary/explain",
                json={
                    "word": test_word,
                    "sentence": sentence,
                    "paragraph": sentence,
                    "target_language": "Marathi",
                },
            )
            assert r.status_code == 200, r.text
            body = r.json()
            assert body["native_meaning"] == body["marathi_meaning"]
            assert body["hindi_meaning"]
            assert body["simple_explanation"]
            assert body["contextual_meaning"]
            if test_word == "Amazon":
                assert body["synonyms"] == [] and body["antonyms"] == []

        # Verify backend cache hit on repeated call
        cached_r = client.post(
            "/api/dictionary/explain",
            json={
                "word": "Remarkable",
                "sentence": "Example context containing Remarkable.",
                "paragraph": "Example context containing Remarkable.",
                "target_language": "Marathi",
            },
        )
        assert cached_r.status_code == 200 and cached_r.json()["cached"] is True

        d_res = client.post(
            "/api/dictionary/lookup",
            json={
                "word": "remarkable",
                "native_language": "Marathi",
                "context_sentence": "She made remarkable progress.",
                "book_id": book_id,
            },
        )
        assert d_res.status_code == 200, d_res.text
        d_data = d_res.json()
        assert "उल्लेखनीय" in d_data["nativeTranslation"]
        print("4. AI Dictionary (/explain, 8 terms, proper-noun guard, cache) OK")

    # 5. Vocabulary CRUD
    v_create = client.post(
        "/api/vocabulary",
        json={
            "word": d_data["word"],
            "phonetic": d_data["phonetic"],
            "part_of_speech": d_data["partOfSpeech"],
            "english_meaning": d_data["englishMeaning"],
            "native_language": "Marathi",
            "native_translation": d_data["nativeTranslation"],
            "example_sentence": d_data["exampleSentence"],
            "synonyms": d_data["synonyms"],
            "book_id": book_id,
            "book_title": book["title"],
            "page_number": 1,
        },
    )
    assert v_create.status_code == 201, v_create.text
    word_id = v_create.json()["id"]

    v_patch = client.patch(f"/api/vocabulary/{word_id}", json={"mastered": True})
    assert v_patch.status_code == 200 and v_patch.json()["mastered"] is True
    print("5. Vocabulary CRUD OK")

    # 6. Chatbot streaming SSE
    with client.stream(
        "POST",
        "/api/chatbot/stream",
        json={
            "book_id": book_id,
            "message": "What does Chapter 1 say about reading?",
            "native_language": "Marathi",
            "current_page": 1,
        },
    ) as stream_resp:
        assert stream_resp.status_code == 200
        body = "".join(stream_resp.iter_text())
        assert '"type": "meta"' in body
        assert '"type": "token"' in body
        assert "[DONE]" in body
    hist = client.get(f"/api/chatbot/history/{book_id}")
    assert hist.status_code == 200 and len(hist.json()) == 2
    print("6. Chatbot SSE stream & history OK")

    # 7. Analytics summary
    analytics = client.get("/api/analytics/summary")
    assert analytics.status_code == 200, analytics.text
    a_data = analytics.json()
    assert a_data["totalBooksRead"] == 1
    assert a_data["booksCompleted"] == 1
    assert a_data["totalReadingSeconds"] == 45
    assert a_data["totalListeningSeconds"] == 30
    assert a_data["wordsLearned"] == 1
    print("7. Analytics summary OK:", a_data["totalReadingSeconds"], "sec reading")

    # 8. Rename & delete book
    ren = client.patch(
        f"/api/books/{book_id}",
        json={"title": "Renamed Book", "author": "New Author"},
    )
    assert ren.status_code == 200 and ren.json()["title"] == "Renamed Book"
    dele = client.delete(f"/api/books/{book_id}")
    assert dele.status_code == 204
    print("8. Rename & Delete Book OK")
    print("\nALL E2E BACKEND CHECKS PASSED!")


if __name__ == "__main__":
    run_e2e()
