"""Turns the demo manual content into real PDF files, with drawings."""
from pathlib import Path

from reportlab.graphics.shapes import Circle, Drawing, Line, Polygon, Rect, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (BaseDocTemplate, Frame, KeepTogether, NextPageTemplate, PageBreak,
                                PageTemplate, Paragraph, Spacer, Table, TableStyle)

from manuals.content_cb400 import EN as CB_EN, FR as CB_FR
from manuals.content_others import BP_EN, BP_FR, CV_EN, CV_FR

INK = colors.HexColor("#1C2420")
GREEN = colors.HexColor("#5C6F4C")
PALE = colors.HexColor("#EEF1EC")
LINE = colors.HexColor("#B9C0B8")
MAKER = "Ostrane Machines"
ALL = [CB_FR, CB_EN, CV_FR, CV_EN, BP_FR, BP_EN]
LABEL = {"fr": {"danger": "DANGER", "warning": "ATTENTION", "notice": "AVIS", "rev": "Révision", "fict": "Document de démonstration. Fabricant et machine fictifs."},
         "en": {"danger": "DANGER", "warning": "WARNING", "notice": "NOTICE", "rev": "Revision", "fict": "Demonstration document. Fictional manufacturer and machine."}}
TONE = {"danger": ("#C1121C", "#FBEBEC"), "warning": ("#E0A100", "#FFF7E0"), "notice": ("#1B5583", "#E9F0F6")}

base = ParagraphStyle("b", fontName="Helvetica", fontSize=10, leading=14, textColor=INK, alignment=TA_LEFT, spaceAfter=7)
h1 = ParagraphStyle("h1", parent=base, fontName="Helvetica-Bold", fontSize=18, leading=22, spaceBefore=14, spaceAfter=8)
h2 = ParagraphStyle("h2", parent=base, fontName="Helvetica-Bold", fontSize=13, leading=17, spaceBefore=12, spaceAfter=6)
step = ParagraphStyle("s", parent=base, leftIndent=18, bulletIndent=0, spaceAfter=6)
cell = ParagraphStyle("c", parent=base, fontSize=9, leading=12, spaceAfter=0)
cellb = ParagraphStyle("cb", parent=cell, fontName="Helvetica-Bold")
cap = ParagraphStyle("cap", parent=base, fontSize=8.5, textColor=colors.HexColor("#59635C"))


def balloon(d, x, y, n, tx, ty):
    d.add(Line(x, y, tx, ty, strokeColor=INK, strokeWidth=0.6))
    d.add(Circle(tx, ty, 8, fillColor=colors.white, strokeColor=INK, strokeWidth=0.8))
    d.add(String(tx, ty - 3, str(n), fontSize=8, fontName="Helvetica-Bold", textAnchor="middle", fillColor=INK))


def fig_drive():
    d = Drawing(460, 190)
    s = dict(strokeColor=INK, strokeWidth=0.9)
    d.add(Line(8, 80, 452, 80, strokeColor=LINE, strokeWidth=0.6, strokeDashArray=[6, 3]))
    d.add(Rect(14, 52, 74, 56, fillColor=PALE, **s))
    for i in range(7):
        d.add(Line(20 + i * 10, 56, 20 + i * 10, 104, strokeColor=INK, strokeWidth=0.4))
    d.add(Rect(88, 74, 16, 12, fillColor=colors.white, **s))
    d.add(Polygon([122, 46, 176, 46, 184, 60, 184, 104, 172, 116, 126, 116, 118, 104, 118, 58], fillColor=PALE, **s))
    d.add(Circle(150, 80, 18, fillColor=colors.white, **s))
    d.add(Rect(204, 62, 14, 36, fillColor=PALE, **s))
    d.add(Rect(224, 62, 14, 36, fillColor=PALE, **s))
    d.add(Polygon([256, 50, 306, 50, 306, 60, 298, 60, 298, 96, 290, 108, 272, 108, 264, 96, 264, 60, 256, 60], fillColor=PALE, **s))
    d.add(Circle(281, 80, 15, fillColor=colors.white, **s))
    d.add(Circle(330, 80, 17, fillColor=PALE, **s))
    d.add(Circle(330, 80, 9, fillColor=colors.white, **s))
    d.add(Rect(360, 54, 84, 52, fillColor=PALE, **s))
    d.add(Rect(350, 74, 10, 12, fillColor=colors.white, **s))
    d.add(Rect(250, 128, 120, 22, fillColor=colors.white, strokeDashArray=[4, 2], **s))
    for n, x, y, tx, ty in [(1, 50, 108, 50, 142), (2, 150, 116, 150, 148), (3, 221, 98, 221, 132), (4, 270, 50, 256, 22),
                            (5, 330, 63, 330, 22), (6, 402, 54, 402, 22), (7, 370, 139, 400, 152)]:
        balloon(d, x, y, n, tx, ty)
    return d


def fig_oil():
    d = Drawing(460, 170)
    s = dict(strokeColor=INK, strokeWidth=0.9)
    boxes = [(10, 60, 80, 50, "Vis / Screw"), (130, 60, 90, 50, "Sep."), (260, 96, 80, 40, "Cooler"), (260, 24, 80, 40, "Filter"), (380, 60, 70, 50, "V1")]
    for x, y, w, h, t in boxes:
        d.add(Rect(x, y, w, h, fillColor=PALE, **s))
        d.add(String(x + w / 2, y + h / 2 - 3, t, fontSize=8.5, textAnchor="middle", fillColor=INK))
    for p in [(90, 85, 130, 85), (220, 95, 260, 112), (220, 75, 260, 46), (340, 112, 380, 92), (340, 46, 360, 46), (360, 46, 360, 12), (360, 12, 50, 12), (50, 12, 50, 60)]:
        d.add(Line(*p, strokeColor=GREEN, strokeWidth=1.6))
    return d


FIG = {"drive": fig_drive, "oil": fig_oil}


def table(head, rows, width):
    n = len(head)
    w = {2: [.5, .5], 3: [.2, .5, .3], 4: [.1, .25, .3, .35]}[n]
    if n == 3 and len(rows[0][0]) > 3:
        w = [.26, .4, .34]
    t = Table([[Paragraph(h, cellb) for h in head]] + [[Paragraph(str(c), cellb if n == 4 and i == 0 else cell) for i, c in enumerate(r)] for r in rows],
              colWidths=[x * width for x in w], repeatRows=1)
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), .5, LINE), ("BACKGROUND", (0, 0), (-1, 0), PALE), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                           ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
    return t


def build(m, out: Path):
    L = LABEL[m["lang"]]
    W, H = A4

    def cover(c, _):
        c.setTitle(m["title"]); c.setAuthor(MAKER); c.setSubject(m["model"])
        c.setFillColor(GREEN); c.rect(0, H - 120 * mm, W, 120 * mm, stroke=0, fill=1)
        c.setFillColor(colors.white); c.setFont("Helvetica-Bold", 34)
        c.drawString(22 * mm, H - 88 * mm, m["model"])
        c.setFont("Helvetica", 18); c.drawString(22 * mm, H - 100 * mm, m["title"].replace(m["model"], "").strip().capitalize())
        c.setFillColor(INK); c.setFont("Helvetica", 12)
        c.drawString(22 * mm, H - 140 * mm, m["subtitle"])
        c.drawString(22 * mm, H - 148 * mm, f"{L['rev']} {m['revision']}, {m['date']}")
        c.setFont("Helvetica", 9); c.drawString(22 * mm, 30 * mm, MAKER); c.drawString(22 * mm, 24 * mm, L["fict"])

    def page(c, doc):
        c.setFont("Helvetica", 8); c.setFillColor(colors.HexColor("#59635C"))
        c.drawString(22 * mm, H - 12 * mm, f"{MAKER} {m['model']}"); c.drawRightString(W - 22 * mm, H - 12 * mm, f"{L['rev']} {m['revision']}")
        c.drawCentredString(W / 2, 10 * mm, str(doc.page))

    doc = BaseDocTemplate(str(out), pagesize=A4, leftMargin=22 * mm, rightMargin=22 * mm, topMargin=20 * mm, bottomMargin=20 * mm)
    f = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f", leftPadding=0, rightPadding=0)
    doc.addPageTemplates([PageTemplate("cover", [f], onPage=cover), PageTemplate("page", [f], onPage=page)])
    flow = [NextPageTemplate("page"), PageBreak()]
    for no, title, blocks in m["sections"]:
        head = Paragraph(f"{no} {title}", h1 if "." not in no else h2)
        items = [head]
        for b in blocks:
            k = b[0]
            if k == "p":
                items.append(Paragraph(b[1], base))
            elif k in TONE:
                edge, bg = TONE[k]
                t = Table([[Paragraph(f"<b>{L[k]}</b> {b[1]}", base.clone("w", spaceAfter=0))]], colWidths=[doc.width])
                t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(bg)), ("LINEBEFORE", (0, 0), (0, -1), 4, colors.HexColor(edge)),
                                       ("LEFTPADDING", (0, 0), (-1, -1), 10), ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
                items += [t, Spacer(1, 8)]
            elif k == "steps":
                items += [Paragraph(s, step, bulletText=f"{i}.") for i, s in enumerate(b[1], 1)]
            elif k == "table":
                items += [table(b[1], b[2], doc.width), Spacer(1, 10)]
            elif k == "fig":
                items += [FIG[b[1]](), Paragraph(b[2], cap)]
        flow += [KeepTogether(items[:3]), *items[3:]] if len(items) > 3 else [KeepTogether(items)]
    doc.build(flow)


def build_all(folder: Path):
    folder.mkdir(parents=True, exist_ok=True)
    done = []
    for m in ALL:
        p = folder / f"{m['model']}_{m['lang']}_rev{m['revision']}.pdf"
        build(m, p)
        done.append((m, p))
    return done


if __name__ == "__main__":
    for m, p in build_all(Path("/tmp/manuals")):
        print(p, p.stat().st_size)
