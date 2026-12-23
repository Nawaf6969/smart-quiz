# Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
# Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
# AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

"""The API as the browser uses it."""

import json
import time

import pytest
from fake_claude import wire
from fastapi.testclient import TestClient

from smart_quiz import quiz as rules
from smart_quiz.server import create_app
from smart_quiz.storage import Store

SETTINGS = {"count": 5, "kinds": ["mcq", "tf"], "level": "easy", "q_lang": "en"}


@pytest.fixture
def web(tmp_path, monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    client = TestClient(create_app(Store(tmp_path)), headers={"X-Quiz": "1"})
    client.store = client.app.state.desk.store
    return client


def ok(response):
    assert response.status_code == 200, response.text
    return response.json()


def start(web, quiz, mode, **options):
    web.store.save("library/q1", {**quiz, "id": "q1"})
    return ok(web.post("/api/run/start", json={"quiz": "q1", "mode": mode, "shuffle": False, **options}))


def answer(web, q, value):
    return ok(web.post("/api/run/answer", json={"q": q["id"], "answer": value}))


def hidden(run):
    return not any(k in q for q in run["questions"] for k in ("correct", "explanation", "source", "model_answer", "correct_text"))


def test_exam_gives_nothing_away_until_it_is_handed_in(web, quiz):
    run = start(web, quiz, "exam")
    mcq, tf, sa = run["questions"]
    run = answer(web, mcq, 1)
    assert hidden(run) and not any("topic" in q for q in run["questions"])
    assert [q["status"] for q in run["questions"]] == ["answered", "blank", "blank"]
    assert web.post("/api/run/reveal", json={"q": mcq["id"]}).status_code == 400
    run = answer(web, tf, False)
    run = answer(web, tf, None)                                    # a choice can be cleared
    assert tf["id"] not in run["answers"]
    answer(web, sa, " water ")
    assert web.post("/api/run/model-answer", json={"q": sa["id"]}).status_code == 400
    done = ok(web.post("/api/run/finish"))
    assert [q["status"] for q in done["questions"]] == ["correct", "blank", "pending"]
    assert web.get("/api/home").json()["active"] is None
    done = ok(web.post("/api/run/self-grade", json={"of": "result", "q": sa["id"], "good": True}))
    assert done["summary"]["correct"] == 2
    assert len(web.store.load("history", [])) == 1
    assert ok(web.get("/api/mistakes"))["due"] == {"ar": 0, "en": 1}


def test_practice_shows_only_the_answered_question(web, quiz):
    run = start(web, quiz, "study")
    assert hidden(run)
    run = answer(web, run["questions"][0], 0)
    assert run["questions"][0]["status"] == "wrong" and run["questions"][0]["correct"] == 1
    assert "correct" not in run["questions"][1]
    # The first answer stands.
    assert web.post("/api/run/answer", json={"q": run["questions"][0]["id"], "answer": 1}).status_code == 400
    run = answer(web, run["questions"][1], True)
    assert run["streak"] == 1


def test_blanks_and_pairs_in_practice(web, parts):
    run = start(web, parts, "study")
    fill, match = run["questions"]
    assert hidden(run) and match["right"] == ["Builds proteins", "Stores water", "Keeps DNA"]
    run = answer(web, fill, [2, None])                             # kept, but there is nothing to mark yet
    assert run["questions"][0]["status"] == "blank" and hidden(run)
    assert web.post("/api/run/check", json={"q": fill["id"]}).status_code == 400
    answer(web, fill, [2, 0])
    run = ok(web.post("/api/run/check", json={"q": fill["id"]}))   # no key needed
    assert run["questions"][0]["status"] == "correct" and run["questions"][0]["correct_text"] == "mitochondrion, ATP"
    assert "correct" not in run["questions"][1] and run["streak"] == 1
    assert web.post("/api/run/answer", json={"q": fill["id"], "answer": [0, 2]}).status_code == 400
    answer(web, match, [2, None, None])
    run = ok(web.post("/api/run/reveal", json={"q": match["id"]}))
    assert run["questions"][1]["status"] == "wrong" and "Nucleus: Keeps DNA" in run["questions"][1]["correct_text"]


def test_blanks_and_pairs_in_an_exam(web, parts):
    fill, match = start(web, parts, "exam")["questions"]
    answer(web, fill, [2, 0])
    run = answer(web, match, [2, 0, None])
    assert [q["status"] for q in run["questions"]] == ["answered", "blank"] and hidden(run)
    assert web.get("/api/home").json()["active"]["done"] == 1
    run = answer(web, match, None)
    assert match["id"] not in run["answers"]
    answer(web, match, [2, 0, 1])
    assert ok(web.post("/api/run/finish"))["summary"]["pct"] == 100
    for kind in ("pdf", "txt", "paper", "anki"):
        assert len(web.get(f"/api/export/{kind}").content) > 50


@pytest.mark.parametrize("bad", [2, "ATP", [], [2], [2, 0, 1], [2, 2], [2, 3], [2, -1], [2, True], [None, None], {"0": 2}])
def test_answers_that_do_not_fit_are_refused(web, parts, bad):
    fill = start(web, parts, "exam")["questions"][0]
    assert web.post("/api/run/answer", json={"q": fill["id"], "answer": bad}).status_code == 400


def test_short_answers_with_and_without_a_key(web, quiz, claude):
    run = start(web, quiz, "study")
    sa = run["questions"][2]
    answer(web, sa, "water")
    assert web.post("/api/run/check", json={"q": sa["id"]}).json()["code"] == "need_key"
    assert "membrane" in ok(web.post("/api/run/model-answer", json={"q": sa["id"]}))["text"]
    run = ok(web.post("/api/run/check", json={"q": sa["id"]}, headers={"X-Key": "k"}))
    assert run["questions"][2]["status"] == "correct" and run["evals"][sa["id"]]["score"] == 85
    assert ok(web.post("/api/run/explain", json={"q": sa["id"]}, headers={"X-Key": "k"}))["note"]
    assert ok(web.post("/api/run/resume"))["notes"][sa["id"]]


def test_flashcards(web, quiz):
    run = start(web, quiz, "cards")
    first = run["questions"][0]
    assert hidden(run)
    assert web.post("/api/run/rate", json={"q": first["id"], "knew": True}).status_code == 400
    run = ok(web.post("/api/run/reveal", json={"q": first["id"]}))
    assert run["questions"][0]["correct_text"] == "4"
    run = ok(web.post("/api/run/rate", json={"q": first["id"], "knew": False}))
    assert run["questions"][0]["status"] == "wrong"


def test_late_answers_do_not_count_but_time_away_does_not_either(web, quiz):
    run = start(web, quiz, "exam", exam_minutes=10)
    saved = web.store.load("active", {})
    web.store.save("active", {**saved, "saved_at": saved["saved_at"] - 3600, "deadline": saved["deadline"] - 3600})
    assert ok(web.post("/api/run/resume"))["deadline"] == pytest.approx(time.time() + 600, abs=5)
    saved = web.store.load("active", {})
    web.store.save("active", {**saved, "deadline": time.time() - 10})
    late = answer(web, run["questions"][0], 1)
    assert late["finished"] and late["summary"]["correct"] == 0


def test_question_clock_survives_moving_away(web, quiz):
    run = start(web, quiz, "study", per_question=30)
    first = run["questions"][0]["id"]
    before = run["q_deadlines"][first]
    ok(web.post("/api/run/goto", json={"index": 1}))
    assert ok(web.post("/api/run/goto", json={"index": 0}))["q_deadlines"][first] == before


def test_generate_streams_progress_and_saves(web, claude):
    body = {"text": "material", "title": "T", **SETTINGS}
    assert web.post("/api/generate", json=body).json()["code"] == "need_key"
    claude.replies = [(json.dumps({"questions": wire(5)}), "end_turn")]
    events = [json.loads(x) for x in web.post("/api/generate", json=body, headers={"X-Key": "k"}).text.splitlines()]
    assert events[0] == {"total": 5} and {"done": 5} in events and events[-1]["quiz"]["count"] == 5
    more = web.post("/api/generate", json={"more": events[-1]["quiz"]["id"]}, headers={"X-Key": "k"}).text.splitlines()
    assert "quiz" in json.loads(more[-1])
    assert "Question 0?" in claude.requests[-1]["system"]          # it is told what was already asked
    assert "- tf:" in claude.requests[-1]["system"]                # and which types were chosen, used or not
    claude.replies = [(401, "bad")]
    assert json.loads(web.post("/api/generate", json=body, headers={"X-Key": "k"}).text.splitlines()[-1])["error"] == "ai_key"


def test_key_is_never_written(web, claude, tmp_path):
    web.post("/api/generate", json={"text": "m", **SETTINGS}, headers={"X-Key": "sk-secret"})
    assert not any("sk-secret" in p.read_text() for p in tmp_path.rglob("*.json"))


def test_opening_without_ai(web, quiz):
    assert ok(web.post("/api/open", json={"kind": "demo", "lang": "ar"}))["count"] == 7
    code = rules.encode_share(quiz)
    assert ok(web.post("/api/open", json={"kind": "code", "code": code}))["count"] == 3
    assert web.post("/api/open", json={"kind": "code", "code": "zzz"}).json()["code"] == "code_bad"
    reply = "Sure!\n```json\n" + json.dumps({"questions": wire(2)}) + "\n```"
    assert ok(web.post("/api/open", json={"kind": "reply", "reply": reply, **SETTINGS}))["count"] == 2
    assert "material" in ok(web.post("/api/prompt", json={"text": "my material", **SETTINGS}))["prompt"]


def test_reading_files(web):
    out = ok(web.post("/api/read", files=[("files", ("a.txt", "مرحبا".encode())), ("files", ("b.pdf", b"nope"))]))
    assert "مرحبا" in out["text"] and out["problems"] == [["b.pdf", "unreadable"]]


def test_retry_missed_and_exports(web, quiz):
    run = start(web, quiz, "study")
    assert web.get("/api/export/pdf").status_code == 404
    answer(web, run["questions"][0], 0)
    answer(web, run["questions"][1], True)
    ok(web.post("/api/run/finish"))
    assert ok(web.get("/api/result"))["can_more"] is True
    for kind in ("pdf", "txt", "paper", "anki"):
        assert len(web.get(f"/api/export/{kind}").content) > 50
    assert web.get("/api/export/paper?quiz=q1").content.startswith(b"%PDF")
    again = ok(web.post("/api/run/start", json={"again": "missed", "mode": "study"}))
    assert len(again["questions"]) == 2                            # the wrong one and the blank one


def test_mistakes_review(web, quiz):
    run = start(web, quiz, "study")
    answer(web, run["questions"][0], 0)
    ok(web.post("/api/run/finish"))
    run = ok(web.post("/api/run/start", json={"mistakes": "en", "mode": "study"}))
    assert run["source"] == "mistakes" and len(run["questions"]) == 1
    correct = web.store.load("active", {})["questions"][0]["correct"]
    answer(web, run["questions"][0], correct)
    ok(web.post("/api/run/finish"))
    assert ok(web.get("/api/mistakes"))["due"]["en"] == 0


def test_settings_keep_only_known_values(web):
    saved = ok(web.post("/api/prefs", json={"theme": "light", "volume": "loud", "other": 1}))
    assert saved["theme"] == "light" and saved["volume"] == 80 and "other" not in saved


def test_new_question_types_start_on_for_settings_saved_before_them(web):
    web.store.save("settings", {"kinds": ["mcq", "sa"], "theme": "light"})
    assert ok(web.get("/api/boot"))["prefs"]["kinds"] == ["mcq", "sa", "fill", "match"]
    ok(web.post("/api/prefs", json={"kinds": ["mcq"]}))            # from then on, the choice stands
    assert ok(web.get("/api/boot"))["prefs"]["kinds"] == ["mcq"]


def test_other_sites_and_odd_paths_are_refused(web):
    assert TestClient(web.app).post("/api/run/discard").status_code == 403
    assert web.get("/api/home", headers={"host": "evil.example"}).status_code == 400
    assert web.delete("/api/library/..%2Fsettings").status_code in (404, 405)
    assert web.get("/api/export/paper?quiz=../settings").status_code == 404
    page = web.get("/")
    assert "script" in page.text and "default-src 'self'" in page.headers["content-security-policy"]
    assert web.get("/js/main.js").headers["content-type"].startswith("text/javascript")
