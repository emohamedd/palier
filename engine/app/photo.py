"""Reads fault codes on a photo of a machine panel, on this server."""
import re
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pytesseract
from PIL import Image, ImageFilter, ImageOps

LOOK = {"O": "0", "I": "1", "L": "1", "S": "5", "B": "8", "Z": "2", "G": "6", "Q": "0"}
TOKEN = re.compile(r"[A-Z0-9]{2,6}")


def _candidates(text, known):
    hits = []
    for t in TOKEN.findall(text.upper().replace(" ", "").replace("-", "") + " " + text.upper()):
        for k in known:
            head, tail = re.match(r"([A-Z]+)(\d+)", k).groups()
            fixed = t[:len(head)] + "".join(LOOK.get(c, c) for c in t[len(head):])
            if fixed == k or (len(fixed) > len(k) and k in fixed):
                hits.append(k)
    return hits


def _local(img, radius, level):
    """Dark strokes on a lit screen, whatever the light in the room."""
    a = np.asarray(img, float)
    m = np.asarray(img.filter(ImageFilter.BoxBlur(radius)), float)
    return Image.fromarray(np.where(a < m * level, 0, 255).astype("uint8"))


def read_codes(img, known):
    """The technician always confirms the code, so a weak reading is only a proposal."""
    if not known:
        return {"code": None, "candidates": []}
    jobs = []
    for size in (500, 800, 1300):
        small = img.copy()
        small.thumbnail((size, size))
        if max(small.size) < size:
            small = small.resize((round(small.width * size / max(small.size)), round(small.height * size / max(small.size))))
        negative = ImageOps.invert(small)  # bright digits on a dark screen
        for v in (_local(small, 25, .8), _local(small, 50, .75), _local(negative, 25, .8), _local(negative, 50, .75), ImageOps.autocontrast(small)):
            jobs += [(v, 11), (v, 12)]

    def read(job):
        try:
            return set(_candidates(pytesseract.image_to_string(job[0], lang="eng", config=f"--psm {job[1]}", timeout=6), known))
        except RuntimeError:
            return set()

    score = {}
    with ThreadPoolExecutor(4) as pool:
        for found in pool.map(read, jobs):
            for k in found:
                score[k] = score.get(k, 0) + 1
    best = sorted(score, key=lambda k: -score[k])
    return {"code": best[0] if best and score[best[0]] >= 2 else None, "candidates": best[:3]}
