"""The reader must give back exactly what the manual says."""
import io
from pathlib import Path

import pytest
from PIL import Image, ImageDraw, ImageFont, ImageOps

from app import llm, photo
from app.parse import parse
from app.search import codes_in, looks_like_code
from manuals.build import ALL, build_all

CB = {"E12", "E17", "E21", "E28", "E31", "E35", "E42", "E47"}


def strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from strings(v)


@pytest.fixture(scope="session")
def pdfs(tmp_path_factory):
    return list(build_all(tmp_path_factory.mktemp("pdf")))


@pytest.mark.parametrize("i", range(len(ALL)))
def test_every_step_is_copied_word_for_word(pdfs, i):
    m, path = pdfs[i]
    source = {" ".join(s.split()) for s in strings(m)}
    result = parse(str(path), m["lang"])
    secs = result[0] if isinstance(result, tuple) else getattr(result, "sections", result)
    blocks = [b for s in secs for b in s.blocks]
    steps = [b for b in blocks if b.kind == "step"]
    assert len(steps) > 10
    wrong = [b.text for b in steps if " ".join(b.text.split()) not in source]
    assert wrong == []
    assert all(b.page >= 1 and b.bbox[2] > b.bbox[0] and b.bbox[3] > b.bbox[1] for b in blocks)


@pytest.mark.parametrize("text,code", [("E42", "E42"), ("e 42 ce matin", "E42"), ("erreur E-42!", "E42"), ("got e42 on line 3", "E42")])
def test_codes_as_people_type_them(text, code):
    assert codes_in(text, CB) == [code]


@pytest.mark.parametrize("text", ["serrer à 45 Nm", "roulement UC 207", "huile ISO VG 46", "CB-400"])
def test_values_are_not_codes(text):
    assert looks_like_code(text) is None


def panel(text, invert=False, angle=0):
    img = Image.new("L", (900, 600), 90)
    d = ImageDraw.Draw(img)
    d.rectangle((150, 180, 750, 420), fill=205)
    d.text((290, 215), text, fill=25, font=ImageFont.load_default(150))
    return (ImageOps.invert(img) if invert else img).rotate(angle, expand=True, fillcolor=90)


@pytest.mark.parametrize("kw", [{}, {"invert": True}, {"angle": 4}])
def test_photo_of_a_panel(kw):
    assert photo.read_codes(panel("E42", **kw), CB)["code"] == "E42"


def test_photo_without_a_code():
    assert photo.read_codes(panel("OK"), CB) == {"code": None, "candidates": []}


P = ["Serrer les deux vis M12 au couple de 45 Nm.", "Attendre 10 minutes."]


@pytest.mark.parametrize("text,why", [
    ("Serrez les deux vis à 45 Nm [1]. Attendez 10 minutes [2].", None),
    ("Serrez les deux vis à 54 Nm [1].", "new_number"),
    ("Attendez 45 minutes [2].", "new_number"),
    ("Serrez les vis.", "uncited"),
    ("Serrez les vis [7].", "bad_citation"),
    ("", "length"),
])
def test_summary_is_thrown_away_unless_it_is_backed(text, why):
    assert llm.check(text, P) == why
