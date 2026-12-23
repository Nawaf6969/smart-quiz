# Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
# Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
# AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

import io

import pdfplumber
import pytest
from docx import Document
from pptx import Presentation
from pptx.util import Inches

from smart_quiz import export
from smart_quiz.demo import demo_quiz
from smart_quiz.extract import extract_files, split_content
from smart_quiz.quiz import new_run


class Upload(io.BytesIO):
    def __init__(self, name, data):
        super().__init__(data)
        self.name = name


def saved(document):
    out = io.BytesIO()
    document.save(out)
    return out.getvalue()


def test_docx_keeps_tables_in_place():
    doc = Document()
    doc.add_paragraph("before")
    doc.add_table(1, 2).cell(0, 1).text = "cell"
    doc.add_paragraph("after")
    text, problems = extract_files([Upload("a.docx", saved(doc))])
    assert text.index("before") < text.index("cell") < text.index("after") and not problems


def test_pptx_reads_groups_tables_and_notes():
    deck = Presentation()
    slide = deck.slides.add_slide(deck.slide_layouts[6])
    box = (Inches(1), Inches(1), Inches(3), Inches(1))
    slide.shapes.add_group_shape().shapes.add_textbox(*box).text_frame.text = "inside group"
    slide.shapes.add_table(1, 1, *box).table.cell(0, 0).text = "in table"
    slide.notes_slide.notes_text_frame.text = "speaker note"
    text, _ = extract_files([Upload("a.PPTX", saved(deck))])
    for part in ("Slide 1", "inside group", "in table", "speaker note"):
        assert part in text


def test_problem_files_are_reported_and_good_ones_kept():
    text, problems = extract_files([
        Upload("bad.pdf", b"nope"), Upload("empty.txt", b"  "), Upload("ok.txt", "مرحبا".encode("cp1256"))])
    assert "مرحبا" in text
    assert problems == [("bad.pdf", "unreadable"), ("empty.txt", "empty")]


@pytest.mark.parametrize("text", ["para\n\n" * 1000, "x" * 9000, "a\n\n" + "y" * 5000])
def test_split_loses_nothing(text):
    parts = split_content(text, 4)
    assert len(parts) <= 6
    assert "".join("".join(parts).split()) == "".join(text.split())


@pytest.mark.parametrize("lang", ["ar", "en"])
def test_pdfs_build_and_escape_markup(lang):
    quiz = demo_quiz(lang)
    quiz["questions"][0]["question"] += " <b>a & b < c</i>"
    run = new_run(quiz, "exam")
    run["finished"] = run["started"] + 5
    for data in (export.exam_paper_pdf(quiz), export.results_pdf(run)):
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            assert "a & b < c" in "".join(p.extract_text() for p in pdf.pages) or lang == "ar"
    assert "a &amp; b &lt; c" in export.anki_text(quiz["questions"], lang)
    assert quiz["title"] in export.results_text(run)


def test_paper_prints_blanks_and_pairs(parts):
    with pdfplumber.open(io.BytesIO(export.exam_paper_pdf(parts))) as pdf:
        questions, key = (page.extract_text() for page in pdf.pages)
    assert "Words: ATP | DNA | mitochondrion" in questions and "The ______________ makes" in questions
    assert "Nucleus" in questions and "C) Keeps DNA" in questions
    assert "1. mitochondrion, ATP" in key and "Nucleus: C) Keeps DNA" in key
