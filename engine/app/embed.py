from functools import lru_cache
from threading import Lock

import numpy as np

_model = None
_lock = Lock()


def model():
    global _model
    with _lock:
        if _model is None:
            from fastembed import TextEmbedding
            _model = TextEmbedding("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2", threads=4)
    return _model


def embed(texts):
    v = np.array(list(model().embed(list(texts), batch_size=32)), dtype=np.float32)
    return v / np.clip(np.linalg.norm(v, axis=1, keepdims=True), 1e-9, None)


@lru_cache(2048)
def embed_one(text):
    return embed([text])[0]


_reader = None


def reader():
    global _reader
    with _lock:
        if _reader is None:
            from fastembed.rerank.cross_encoder import TextCrossEncoder
            _reader = TextCrossEncoder("BAAI/bge-reranker-v2-m3-int8", threads=4)
    return _reader


def rerank(question, passages):
    return [float(x) for x in reader().rerank(question, passages, batch_size=16)] if passages else []
