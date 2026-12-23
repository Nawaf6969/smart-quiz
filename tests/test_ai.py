# Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
# Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
# AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

import json

import pytest
from fake_claude import wire

from smart_quiz import ai

OPTIONS = dict(kinds=["mcq", "tf"], level="mixed", lang="en")


def generate(count=5, text="material", **extra):
    return ai.generate(text, count=count, api_key="k", **{**OPTIONS, **extra})


def reply(items, reason="end_turn"):
    return json.dumps({"questions": items}), reason


def test_generate_reports_progress_and_sends_schema(claude):
    claude.replies = [reply(wire(3) + wire(2, "tf", 3))]
    seen = []
    questions = generate(on_progress=seen.append)
    assert [q["type"] for q in questions] == ["mcq"] * 3 + ["tf"] * 2
    assert questions[0]["correct"] == 2 and questions[3]["correct"] is True
    assert seen == sorted(seen) and seen[-1] == 5
    assert claude.requests[0]["output_config"]["format"]["type"] == "json_schema"


def test_blanks_and_pairs_come_out_ready_to_ask(claude):
    claude.replies = [reply(wire(1) + wire(1, "fill", 1) + wire(1, "match", 2))]
    mcq, fill, match = generate(3, kinds=["mcq", "fill", "match"])
    assert [fill["options"][i] for i in fill["correct"]] == ["one1", "two1"] and len(fill["options"]) == 4
    assert [match["right"][i] for i in match["correct"]] == [f"answer {x}" for x in match["left"]]
    sent = claude.requests[0]["output_config"]["format"]["schema"]["properties"]["questions"]["items"]
    assert sent["properties"]["type"]["enum"] == ["mcq", "fill", "match"]
    assert set(sent["required"]) == set(sent["properties"]) >= {"blanks", "pairs"}


def test_blanks_and_pairs_are_never_forced():
    def prompt(*kinds):
        return ai.build_prompt(9, kinds, "easy", "en")

    assert "Never force one" in prompt("mcq", "fill", "match") and "exactly 9" in prompt("mcq", "fill", "match")
    assert "fewer questions" in prompt("fill", "match") and "up to 9" in prompt("fill", "match")
    assert "fill" not in prompt("mcq", "tf") and "blanks" not in str(ai.questions_schema(["mcq", "tf"]))


@pytest.mark.parametrize("change", [
    {"blanks": ["one"]}, {"blanks": None}, {"blanks": ["same", "same"]}, {"options": []},
])
def test_unusable_blanks_are_dropped(change):
    assert ai.parse_reply(json.dumps(wire(1, "fill")[0] | change), "en") == []


def test_a_right_word_repeated_among_the_wrong_ones_is_kept_once():
    item = wire(1, "fill")[0]
    fill = ai.parse_reply(json.dumps(item | {"options": [*item["blanks"], "a", "b", "c", "d", "e"]}), "en")[0]
    assert len(fill["options"]) == 6 and {fill["options"][i] for i in fill["correct"]} == set(item["blanks"])


def test_long_material_is_covered_to_the_end(claude):
    text = "start " + "word\n\n" * 60_000 + "THE-END"
    questions = generate(10, text)
    assert len(claude.requests) == 4 and len(questions) == 10
    assert "THE-END" in claude.requests[-1]["messages"][0]["content"]


def test_cut_off_reply_keeps_complete_questions(claude):
    text, _ = reply(wire(5))
    claude.replies = [(text[:-40], "max_tokens")]
    assert len(generate()) == 4


@pytest.mark.parametrize("answer, code", [
    ((401, "bad key"), "ai_key"), ((403, "no"), "ai_key"), ((429, "slow"), "ai_busy"),
    ((400, "Your credit balance is too low"), "ai_credit"), ((400, "other"), "ai_server"),
    (("", "refusal"), "ai_refused"), (("{}", "end_turn"), "ai_empty"),
    (("{}", "schema_enforcement_failed"), "ai_empty"),
])
def test_failures_have_clear_codes(claude, answer, code):
    claude.replies = [answer]
    with pytest.raises(ai.AIError) as error:
        generate()
    assert error.value.code == code


def test_grading_and_explaining(claude, quiz):
    q = quiz["questions"][2]
    claude.replies = [(json.dumps({"score": 140, "feedback": "ok"}), "end_turn")]
    assert ai.grade_short_answer(q, "x", lang="en", api_key="k")["score"] == 100
    claude.replies = [("oops", "end_turn")]
    with pytest.raises(ai.AIError):
        ai.grade_short_answer(q, "x", lang="en", api_key="k")
    assert ai.explain(q, "y", lang="ar", api_key="k") == "A simpler explanation."


def test_chatbot_round_trip():
    prompt = ai.chatbot_prompt("MATERIAL", count=5, **OPTIONS)
    assert "MATERIAL" in prompt and "exactly 5" in prompt
    text, _ = reply(wire(2) + wire(1, "tf", 2) + wire(1, "fill", 3) + wire(1, "match", 4))
    assert len(ai.parse_reply(f"Sure!\n```json\n{text}\n```\nGood luck", "en")) == 5
    assert '"pairs"' not in prompt and '"pairs"' in ai.chatbot_prompt("M", count=5, kinds=["tf", "match"], level="easy", lang="en")
