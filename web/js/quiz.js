// Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
// Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
// AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

// Taking a quiz: exam, practice and flashcards.
import { ApiError, key, post } from "./api.js";
import { backdrop } from "./backdrop.js";
import { buddy, setMood } from "./buddy.js";
import { board, bringUp, drag, given, glide, hasParts, hits, howTo, parts, partsBody, sentence, startOver, tap } from "./parts.js";
import { go, here, paint } from "./router.js";
import { play } from "./sound.js";
import { confirm, html, icon, minutes, raw, shape, showError, t, toast, tq, way } from "./ui.js";

let run, offset = 0, timers = [], justDid = null, waiting = "", marking = "", model = "", saving = null, onItsWay = null, sending = false;

const now = () => Date.now() / 1000 + offset;
const question = () => run.questions[run.idx];
// Whether the whole answer is there: every blank filled, every pair linked.
const answered = (q) => q.id in run.answers && !(hasParts(q) && given(run, q).includes(null));
const touched = (q) => q.shown || (run.mode === "cards" ? q.status !== "blank" : answered(q));
const draw = (how = "") => how ? paint(how) : glide(paint);

function take(next) {
  run = next;
  offset = run.now - Date.now() / 1000;
  if (saving) put(saving.q, saving.answer);            // changed while this was on its way
}

function put(q, answer) {
  if (answer === null) delete run.answers[q];
  else run.answers[q] = answer;
}

const choices = (q) => q.type === "tf" ? [[true, tq(run.lang, "true")], [false, tq(run.lang, "false")]] : q.options.map((o, i) => [i, o]);

// One answer after another: a double click must not send two.
async function send(path, body, how = "") {
  if (sending) return false;
  sending = true;
  try {
    const before = run.idx;
    take(await post(`run/${path}`, body));
    if (here() !== quiz) return false;
    if (run.finished) { toast(t("time_up")); go("result"); return false; }
    if (run.idx !== before) { marking = ""; justDid = null; startOver(); }
    draw(how);
    return true;
  } finally {
    sending = false;
  }
}

async function react(good) {
  const q = question();
  justDid = q.id;
  draw();
  justDid = null;
  play(good ? "correct" : "wrong");
  const spot = document.querySelector(good ? ".option.right, .slot.right, .btn.said" : ".option.wrong, .slot.wrong, .option.missed") || document.querySelector(".question");
  if (good) backdrop.cheer(spot);
  else backdrop.ripple(spot);
  setMood(document.querySelector(".question .buddy"), good ? "happy" : "sad", 2600);
}

function option(q, [value, label], i) {
  const mine = run.answers[q.id] === value, right = q.shown && q.correct === value;
  const look = q.shown ? (right ? "right" : mine ? "wrong" : "faded") : mine ? "picked" : "";
  const mark = right ? icon("check") : q.shown && mine ? icon("cross") : q.type === "tf" ? icon(value ? "check" : "cross") : shape(i);
  return html`<button class="option o${i + 1} ${look} ${justDid === q.id && "fresh"}" style="--i:${i}" data-do="pick" data-arg="${i}" data-sound="none"
    aria-pressed="${mine}" ${raw(q.shown ? "disabled" : "")}><span class="mark">${mark}</span><span dir="auto">${label}</span>
    ${q.shown && (right || mine) ? html`<em>${t(right ? "is_right" : "is_yours")}</em>` : html`<kbd>${i + 1}</kbd>`}</button>`;
}

export function verdict(r, q, where) {
  const look = { correct: "good", wrong: "bad" }[q.status] || "skipped", mark = r.evals[q.id];
  const some = look === "bad" && hasParts(q) && hits(r, q);
  return html`<div class="verdict ${look} ${justDid === q.id && "fresh"}" role="status"><h2>${t(look)}${mark && !mark.self && html` <small>${t("score", { n: mark.score })}</small>`}
      ${some > 0 && html` <small>${t("parts_right", { n: some, total: parts(q) })}</small>`}</h2>
    ${mark?.feedback && html`<p dir="auto">${mark.feedback}</p>`}
    ${q.type === "sa" ? html`<p dir="auto"><b>${t("model_answer")}</b> ${q.model_answer}</p>`
      : !hasParts(q) && (q.status !== "correct" || where === "result") && html`<p dir="auto"><b>${t("right_answer")}</b> ${q.correct_text}</p>`}
    ${q.explanation && html`<p dir="auto">${q.explanation}</p>`}
    ${r.notes[q.id] ? html`<p class="simple" dir="auto">${r.notes[q.id]}</p>`
      : (key.get() || key.fromServer) && html`<button class="btn link" data-do="explain" data-arg="${q.id}" ${raw(waiting === q.id ? "disabled" : "")}>${icon("bulb")}${t(waiting === q.id ? "explaining" : "explain")}</button>`}
    ${q.source && html`<blockquote dir="auto"><b>${t("source")}</b> ${q.source}</blockquote>`}</div>`;
}

export async function explain(r, qid, where) {
  waiting = qid;
  paint();
  try {
    r.notes[qid] = (await post("run/explain", { q: qid, of: where })).note;
  } finally {
    waiting = "";
    paint();
  }
}

const selfMark = (answer) => html`<div class="verdict skipped"><p dir="auto"><b>${t("model_answer")}</b> ${answer}</p><p>${t("self_grade")}</p>
  <div class="row"><button class="btn good" data-do="self" data-arg="1" data-sound="none">${t("self_yes")}</button><button class="btn bad" data-do="self" data-arg="" data-sound="none">${t("self_no")}</button></div></div>`;

const answering = (q) => q.type === "sa" ? writing(q) : hasParts(q) ? partsBody(run, q) : html`<div class="options">${choices(q).map((c, i) => option(q, c, i))}</div>`;
const oneTap = (q) => q.type === "fill" ? parts(q) === 1 : q.type !== "sa" && q.type !== "match";

const bodies = {
  exam: answering,
  study: (q) => html`${answering(q)}
    ${q.shown ? verdict(run, q, "active") : marking === q.id ? selfMark(model)
      : html`<div class="row center">${(!oneTap(q) || answered(q)) && html`<button class="btn main" data-do="check" data-sound="none" ${raw(waiting || !answered(q) ? "disabled" : "")}>${t(waiting ? "grading" : "check")}</button>`}
        <button class="btn link" data-do="reveal" data-sound="none">${t("reveal")}</button></div>`}`,
  cards: (q) => q.shown ? html`${q.type === "match" && board(run, q)}
      <div class="answer ${justDid === q.id && "fresh"}">${q.type !== "match" && html`<h2 dir="auto">${q.correct_text}</h2>`}${q.explanation && html`<p dir="auto">${q.explanation}</p>`}
      ${q.source && html`<blockquote dir="auto"><b>${t("source")}</b> ${q.source}</blockquote>`}</div>
      <div class="row center"><button class="btn bad ${run.cards[q.id] === false && "said"}" data-do="rate" data-arg="" data-sound="none">${t("missed")}</button>
        <button class="btn good ${run.cards[q.id] === true && "said"}" data-do="rate" data-arg="1" data-sound="none">${t("knew")}</button></div>`
    : html`${hasParts(q) && partsBody(run, q)}<div class="row center"><button class="btn main large" data-do="flip" data-sound="none">${t("flip")}</button></div>`,
};
const writing = (q) => html`<textarea class="paper" rows="5" dir="auto" data-do="write" placeholder="${t("write_answer")}" aria-label="${t("write_answer")}" ${raw(q.shown ? "disabled" : "")}>${run.answers[q.id] || ""}</textarea>`;

function dot(q, i) {
  const look = run.mode === "exam" || !q.shown && run.mode !== "cards" ? (touched(q) ? "done" : "")
    : { correct: "good", wrong: "bad" }[q.status] || (q.shown && run.mode === "study" ? "bad" : "");
  const flagged = run.flags.includes(q.id);
  return html`<button class="dot ${look} ${flagged && "flagged"}" data-do="goto" data-arg="${i}" data-sound="move" ${raw(i === run.idx ? 'aria-current="true"' : "")}
    aria-label="${t("position", { n: i + 1, total: run.questions.length })}${flagged ? `, ${t("flagged")}` : ""}">${i + 1}</button>`;
}

function clock() {
  const el = document.querySelector(".clock"), q = question();
  if (!el) return;
  const perQuestion = !run.deadline, end = run.deadline || run.q_deadlines[q.id], left = end - now();
  const total = perQuestion ? run.per_question : run.exam_minutes * 60;
  el.lastElementChild.textContent = minutes(left + 0.99);
  el.classList.toggle("low", left < total * 0.2);
  if (left > 0 || sending) return;
  if (!perQuestion) { toast(t("time_up")); finish().catch(showError); }
  else if (!q.shown) { toast(t("q_time_up")); quiz.on.reveal().catch(showError); }
}

// Typing and linking go on without waiting: the answer is sent a moment later, or before the next step.
function remember(q, answer, wait) {
  clearTimeout(saving?.timer);
  put(q, answer);
  saving = { q, answer, timer: setTimeout(() => save().catch(showError), wait) };
}

async function save() {
  while (onItsWay) await onItsWay.catch(() => {});     // one at a time, so an old reply never replaces a newer one
  if (!saving) return;
  const { q, answer, timer } = saving;
  clearTimeout(timer);
  saving = null;
  onItsWay = post("run/answer", { q, answer }).finally(() => { onItsWay = null; });
  const next = await onItsWay;
  if (next.finished) {                                 // it came after the end of the exam
    if (here() === quiz) go("result");
    throw new ApiError("time_up");
  }
  take(next);
}

function change(mine) {
  const q = question();
  play("pick");
  remember(q.id, mine.every((x) => x === null) ? null : mine, 200);
  if (run.mode === "study" && oneTap(q) && answered(q)) return quiz.on.check().catch(showError);
  draw();
  bringUp("check");
}

const tapped = (what) => (i) => change(tap(given(run, question()), what, Number(i)));
const grab = (e) => hasParts(question()) && drag(e, given(run, question()), change);

async function finish() {
  if (sending) return;
  sending = true;
  timers.forEach(clearInterval);
  try {
    await save();
    document.querySelector("#app")?.classList.add("waiting");
    await post("run/finish");
    go("result");
  } finally {
    sending = false;
  }
}

async function goTo(index) {
  if (index < 0 || index >= run.questions.length || index === run.idx) return;
  await save();
  await send("goto", { index }, index > run.idx ? "next" : "back");
}

export const quiz = {
  async load() { take(await post("run/resume")); marking = ""; justDid = null; sending = false; startOver(); },
  html() {
    const q = question(), total = run.questions.length, last = run.idx === total - 1, flagged = run.flags.includes(q.id);
    const done = run.questions.filter(touched).length;
    const timed = Boolean(run.deadline || run.per_question && run.q_deadlines[q.id] && !q.shown);
    return html`<div class="quiz ${run.mode} is-${q.type}">
      <div class="top"><button class="btn quiet" data-do="leave" title="${t("exit_note")}">${t("exit")}</button>
        <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${t("nav_progress")}"><i style="transform:scaleX(${done / total})"></i></div>
        ${timed && html`<span class="clock" role="timer">${icon("clock")}<span></span></span>`}</div>
      <div class="question"><div><p class="meta"><span>${t("position", { n: run.idx + 1, total })}</span>${q.topic && html`<span dir="auto">${q.topic}</span>`}
          ${run.streak >= 3 && html`<span class="streak">${t("streak", { n: run.streak })}</span>`}</p>
          <h1 tabindex="-1" dir="${way(q.question, run.lang)}" class="${q.question.length > 110 && "long"} ${q.type === "fill" && "gaps"}">${q.type === "fill" ? sentence(run, q) : q.question}</h1>${howTo(run, q)}</div>${raw(buddy("idle"))}</div>
      <div class="body">${bodies[run.mode](q)}</div>
      <div class="row between foot"><button class="btn quiet" data-do="step" data-arg="-1" data-sound="move" ${raw(run.idx ? "" : "disabled")}>${t("prev")}</button>
        <button class="btn quiet flag" data-do="flag" data-sound="pick" aria-pressed="${flagged}" aria-label="${t("flag")}">${icon("flag")}<span>${t(flagged ? "unflag" : "flag")}</span></button>
        ${last ? html`<button class="btn main" data-do="end">${t(run.mode === "exam" ? "submit" : "finish")}</button>`
          : html`<button class="btn main" data-do="step" data-arg="1" data-sound="move">${t("next")}</button>`}</div>
      <div class="sheet"><div class="dots">${run.questions.map(dot)}</div>
        ${!last && html`<button class="btn link" data-do="end">${t(run.mode === "exam" ? "submit" : "finish")}</button>`}</div></div>`;
  },
  enter() {
    timers = [setInterval(clock, 250), setInterval(() => post("run/tick").catch(() => {}), 10000)];
    addEventListener("pointerdown", grab);
    clock();
  },
  leave() { timers.forEach(clearInterval); removeEventListener("pointerdown", grab); save().catch(() => {}); },
  on: {
    async leave() { await save(); toast(t("exit_note")); go("home"); },
    step: (by) => goTo(run.idx + Number(by)),
    goto: (i) => goTo(Number(i)),
    async flag() { await save(); await send("flag", { q: question().id }); },
    async pick(i) {
      const q = question(), value = choices(q)[i][0], exam = run.mode === "exam";
      if (exam) play("pick");
      const again = exam && run.answers[q.id] === value;   // a second click clears the choice
      if (await send("answer", { q: q.id, answer: again ? null : value }) && !exam) react(question().status === "correct");
    },
    word: tapped("word"), slot: tapped("slot"), prompt: tapped("prompt"), reply: tapped("reply"),
    async reveal() { await save(); if (await send("reveal", { q: question().id })) react(false); },
    async flip() { if (await send("reveal", { q: question().id })) { justDid = question().id; draw(); justDid = null; play("flip"); bringUp("rate"); } },
    async rate(knew) {
      if (!await send("rate", { q: question().id, knew: Boolean(knew) })) return;
      react(Boolean(knew));
      const from = run.idx;
      setTimeout(() => { if (here() === quiz && run.idx === from) goTo(from + 1).catch(showError); }, 750);
    },
    write(_, el) {
      remember(question().id, el.value.trim() || null, 700);
      const check = document.querySelector('[data-do="check"]');
      if (check) check.disabled = !el.value.trim();
    },
    async check() {
      await save();
      const q = question();
      if (hasParts(q)) {
        if (await send("check", { q: q.id })) react(question().status === "correct");
        return;
      }
      if (key.get() || key.fromServer) {
        waiting = "check";
        paint();
        try {
          if (await send("check", { q: q.id })) { waiting = ""; return react(question().status === "correct"); }
        } catch (error) {
          showError(error);                            // fall through to marking it yourself
        } finally {
          waiting = "";
        }
      }
      if (here() !== quiz || question().id !== q.id) return;
      model = (await post("run/model-answer", { q: q.id })).text;
      marking = q.id;
      paint();
    },
    async self(good) { marking = ""; if (await send("self-grade", { q: question().id, good: Boolean(good) })) react(Boolean(good)); },
    explain: (qid) => explain(run, qid, "active"),
    async end() {
      await save();
      const blank = run.questions.filter((q) => !touched(q)).length;
      if (run.mode === "exam" || blank) {
        const body = [blank ? t("submit_left", { n: blank }) : t("submit_ready")];
        if (run.flags.length) body.push(t("submit_flags", { n: run.flags.length }));
        if (!await confirm({ title: t(run.mode === "exam" ? "submit_ask" : "finish_ask"), body, yes: t(run.mode === "exam" ? "submit" : "finish"), no: t("keep_going") })) return;
      }
      await finish();
    },
  },
  keys(e) {
    const press = (selector) => { const b = document.querySelector(`#app ${selector}`); if (b && !b.disabled) { e.preventDefault(); b.click(); } };
    const forward = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const q = question();
    if (/^[1-6]$/.test(e.key)) {
      if (run.mode !== "cards") press(`:is([data-do="pick"], [data-do="word"], [data-do="reply"])[data-arg="${e.key - 1}"]`);
      else if (q.shown && e.key < 3) press(`[data-do="rate"][data-arg="${e.key === "2" ? "1" : ""}"]`);
    } else if (e.key === " " && run.mode === "cards" && !q.shown && !e.target.matches("button")) press('[data-do="flip"]');
    else if (e.key === forward) press('[data-do="step"][data-arg="1"]');
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") press('[data-do="step"][data-arg="-1"]');
    else if (e.key === "Enter" && !e.target.matches("button")) press(q.shown ? ".foot .btn.main" : '[data-do="check"]');
  },
};
