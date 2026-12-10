import importlib
from typing import List, Optional
from app.config import settings

_model = None
_model_failed = False


def get_embedding_model():
    global _model, _model_failed
    if _model is not None:
        return _model
    if _model_failed:
        return None
    try:
        st_module = importlib.import_module("sentence_transformers")
        _model = st_module.SentenceTransformer(settings.EMBEDDING_MODEL)
        return _model
    except Exception:
        _model_failed = True
        return None


def embed_texts(texts: List[str]) -> Optional[List[List[float]]]:
    model = get_embedding_model()
    if model is None or not texts:
        return None
    vectors = model.encode(texts, normalize_embeddings=True)
    return [v.tolist() for v in vectors]


def embed_query(query: str) -> Optional[List[float]]:
    model = get_embedding_model()
    if model is None:
        return None
    vector = model.encode([query], normalize_embeddings=True)[0]
    return vector.tolist()
