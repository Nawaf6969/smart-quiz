// Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
// Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
// AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

// A new quiz, one question per page. The study buddy asks, the student picks.
import { key, post, stream } from "./api.js";
import { buddy } from "./buddy.js";
import { go, here, paint } from "./router.js";
import { prefs, setPrefs } from "./settings.js";
import { play } from "./sound.js";
import { startRun } from "./start.js";
import { copy, html, icon, raw, shape, showError, t, toast } from "./ui.js";

const STEPS = ["mode", "material", "level", "kinds", "key"];
const KINDS = ["mcq", "tf", "sa", "fill", "match"];
const COUNTS = [5, 10, 15, 20, 30, 40, 50];
const EXAM_TIMES = [0, 10, 20, 30, 45, 60, 90, 120], QUESTION_TIMES = [0, 30, 60, 90, 120];
const POSE = { mode: "think", material: "papers" };
const SAVED = ["mode", "count", "kinds", "level", "q_lang", "shuffle"];
let step = 0, reached = 0, pick, busy = "", making = null, prompt = "", helper = false, swap = false;

function fresh() {
  pick = { from: "files", files: [], pasted: "", code: "", title: "", focus: "", exam_minutes: null, per_question: 0, reply: "" };
  for (const name of SAVED) pick[name] = Array.isArray(prefs[name]) ? [...prefs[name]] : prefs[name];
  step = reached = 0;
  helper = false, swap = false;
}

const material = () => [...pick.files.map((f) => f.text), pick.pasted.trim()].filter(Boolean).join("\n\n");
const hasKey = () => Boolean(key.get() || key.fromServer);
const ready = () => ({
  mode: true, material: pick.from === "code" ? Boolean(pick.code.trim()) : Boolean(material()), level: true, kinds: pick.kinds.length > 0, key: true,
}[STEPS[step]]);

function suggested() {
  const minutes = Array.from({ length: pick.count }, (_, i) => ({ tf: 0.5, sa: 3, match: 2 }[pick.kinds[i % pick.kinds.length]] || 1)).reduce((a, b) => a + b, 0);
  return Math.max(5, 5 * Math.ceil(Math.floor(minutes) / 5));
}

const chip = (action, value, label, on) => html`<button class="chip" data-do="${action}" data-arg="${value}" data-sound="pick" aria-pressed="${on}">${label}</button>`;
const group = (label, chips) => html`<div class="set" role="group" aria-label="${label}"><span class="legend">${label}</span><div class="chips">${chips}</div></div>`;
const big = (action, value, i, title, note, on) => html`<button class="tile o${i + 1}" data-do="${action}" data-arg="${value}" data-sound="pick" aria-pressed="${on}" style="--i:${i}">
  <span class="tile-shape">${shape(i)}</span><b>${title}</b>${note && html`<span class="note">${note}</span>`}</button>`;

const pages = {
  mode: () => html`<div class="tiles three">${["exam", "study", "cards"].map((m, i) => big("mode", m, i, t(`mode_${m}`), t(`about_${m}`), pick.mode === m && reached > 0))}</div>`,

  material: () => html`<div class="chips center">${[["files", "tab_files"], ["text", "tab_text"], ["code", "tab_code"]].map(([v, name]) => chip("from", v, t(name), pick.from === v))}</div>
    ${{
      files: () => html`<label class="drop ${busy && "busy"}">${icon("upload")}<b>${busy ? t("reading") : t("drop_here")}</b><span>${t("files_hint")}</span>
          <input type="file" data-do="files" multiple accept=".pdf,.docx,.pptx,.txt,.md" ${raw(busy ? "disabled" : "")}></label>
        <ul class="files">${pick.files.map((f, i) => html`<li>${icon("file")}<span dir="auto">${f.name}</span><small>${t("chars", { n: f.text.length.toLocaleString("en") })}</small>
          <button class="round small" data-do="drop_file" data-arg="${i}" aria-label="${t("delete")}">${icon("cross")}</button></li>`)}</ul>`,
      text: () => html`<textarea class="paper" rows="9" dir="auto" data-do="pasted" placeholder="${t("text_hint")}" aria-label="${t("tab_text")}">${pick.pasted}</textarea>`,
      code: () => html`<textarea class="paper" rows="6" dir="ltr" data-do="code" placeholder="${t("code_hint")}" aria-label="${t("tab_code")}">${pick.code}</textarea>`,
    }[pick.from]()}
    <button class="btn link" data-do="demo" data-sound="move">${t("demo")}</button>`,

  level: () => html`<div class="tiles four">${["easy", "medium", "hard", "mixed"].map((l, i) => big("level", l, i, t(l), t(`about_${l}`), pick.level === l))}</div>
    ${group(t("count"), COUNTS.map((n) => chip("count", n, n, pick.count === n)))}`,

  kinds: () => html`<div class="tiles five">${KINDS.map((k, i) => big("kind", k, i, t(k), t(`about_${k}`), pick.kinds.includes(k)))}</div>
    <p class="hint">${pick.kinds.length ? t("kinds_hint") : t("need_kind")} ${t("suited_hint")}</p>
    ${pick.mode === "exam" && group(t("exam_time"), [chip("minutes", "auto", t("auto_time", { n: suggested() }), pick.exam_minutes === null),
      ...EXAM_TIMES.map((n) => chip("minutes", n, n ? t("minutes", { n }) : t("no_limit"), pick.exam_minutes === n))])}
    ${pick.mode === "study" && group(t("q_time"), QUESTION_TIMES.map((n) => chip("seconds", n, n ? t("seconds", { n }) : t("no_limit"), pick.per_question === n)))}
    <details class="more"><summary>${t("more_options")}</summary>
      ${group(t("q_lang"), ["ar", "en"].map((l) => chip("q_lang", l, t(l), pick.q_lang === l)))}
      <label class="field"><span>${t("quiz_title")}</span><input type="text" dir="auto" maxlength="80" data-do="title" value="${pick.title}" placeholder="${t("quiz_title_hint")}"></label>
      <label class="field"><span>${t("focus")}</span><input type="text" dir="auto" maxlength="300" data-do="focus" value="${pick.focus}" placeholder="${t("focus_hint")}"></label>
      <label class="switch"><span>${t("shuffle")}</span><input type="checkbox" role="switch" data-do="shuffle" ${raw(pick.shuffle ? "checked" : "")}><i></i></label></details>`,

  key: () => html`<p class="recap">${[t(`mode_${pick.mode}`), t("questions_n", { n: pick.count }), t(pick.level), ...pick.kinds.map((k) => t(k))].map((x) => html`<span>${x}</span>`)}</p>
    ${helper ? html`<div class="card"><h2>${t("no_key")}</h2><p>${t("no_key_1")}</p>
        <button class="btn main" data-do="copy_prompt" ${raw(prompt ? "" : "disabled")}>${icon("copy")}${t("copy_request")}</button>
        <p>${t("no_key_2")}</p><textarea class="paper" rows="5" dir="ltr" data-do="reply" aria-label="${t("no_key_2")}">${pick.reply}</textarea>
        <div class="row"><button class="btn main" data-do="use_reply" ${raw(pick.reply.trim() ? "" : "disabled")}>${t("no_key_go")}</button><button class="btn quiet" data-do="helper">${t("with_key")}</button></div></div>`
      : html`<div class="card">${key.fromServer && !key.get() ? html`<p>${t("key_found")}</p>` : html`<label class="field"><span>${icon("key")} ${t("key")}</span>
          <input type="password" dir="ltr" autocomplete="off" spellcheck="false" data-do="key" value="${key.get()}" placeholder="sk-ant-..."></label><p class="hint">${t("key_help")}</p>`}
        <button class="btn main large" data-do="create" data-sound="move" ${raw(hasKey() ? "" : "disabled")}>${t("create")}</button></div>
        <button class="btn link" data-do="helper">${icon("chat")}${t("no_key")}</button>`}`,
};

function makingPage() {
  const part = making.done / making.total;
  return html`<div class="making"><h1 tabindex="-1">${making.done ? t("writing", { n: making.done, total: making.total }) : t("reading")}</h1>
    ${raw(buddy("think", "hero"))}
    <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="${making.total}" aria-valuenow="${making.done}" aria-label="${t("create")}"><i style="transform:scaleX(${part || 0.03})"></i></div>
    <p class="hint">${t("making_note")}</p></div>`;
}

function move(to) {
  const how = to > step ? "next" : "back";
  step = to;
  reached = Math.max(reached, step);
  if (STEPS[step] === "key" && helper) loadPrompt();
  paint(how);
  scrollTo({ top: 0 });
}

function forward() {
  if (!ready()) return toast(t(STEPS[step] === "kinds" ? "need_kind" : "need_material"), "bad");
  if (STEPS[step] === "material" && pick.from === "code") return openCode();
  play("move");
  move(step + 1);
}

const choices = () => ({ text: material(), title: pick.title || pick.files[0]?.name.replace(/\.[^.]+$/, "") || "", count: pick.count, kinds: pick.kinds,
  level: pick.level, q_lang: pick.q_lang, focus: pick.focus });

async function begin(quiz) {
  setPrefs(Object.fromEntries(SAVED.map((name) => [name, pick[name]])));
  const started = await startRun({ quiz: quiz.id, mode: pick.mode, shuffle: pick.shuffle, per_question: pick.per_question, exam_minutes: pick.exam_minutes });
  if (!started) go("library");
  fresh();
}

const openCode = async () => begin(await post("open", { kind: "code", code: pick.code }));

async function loadPrompt() {
  prompt = "";
  prompt = (await post("prompt", choices())).prompt;
  if (here() === wizard && STEPS[step] === "key") paint();
}

// Shared with the results page, which asks for more questions from the same material.
export async function create(body, onProgress) {
  for await (const event of stream("generate", body)) {
    if (event.error) throw Object.assign(new Error(event.error), { code: event.error, detail: event.detail });
    if (event.quiz) return event.quiz;
    onProgress(event);
  }
  throw Object.assign(new Error("server_gone"), { code: "server_gone" });
}

function showProgress() {
  const page = document.querySelector(".making");
  if (!page) return;
  page.querySelector("h1").textContent = making.done ? t("writing", { n: making.done, total: making.total }) : t("reading");
  page.querySelector(".track i").style.transform = `scaleX(${making.done / making.total || 0.03})`;
  page.querySelector(".track").setAttribute("aria-valuenow", making.done);
}

async function readFiles(list) {
  if (!list.length) return;
  busy = "files";
  paint();
  try {
    for (const file of list) {
      const form = new FormData();
      form.append("files", file);
      const { text, problems } = await post("read", form);
      for (const [name, reason] of problems) toast(t(`file_${reason}`, { name }), "bad");
      if (text) { pick.files.push({ name: file.name, text }); play("pick"); }
    }
  } finally {
    busy = "";
    if (here() === wizard) paint();
  }
}

export const wizard = {
  load() { if (!making && !(step && pick)) fresh(); },
  html() {
    if (making) return makingPage();
    const name = STEPS[step];
    return html`<div class="wizard">
      <ol class="path" style="--part:${step / (STEPS.length - 1)}">${STEPS.map((s, i) => html`<li><button data-do="jump" data-arg="${i}" class="o${(i % 4) + 1}" ${raw(i > reached ? "disabled" : "")}
        ${raw(i === step ? 'aria-current="step"' : "")} aria-label="${t(`step_${s}`)}" title="${t(`step_${s}`)}">${shape(i)}</button></li>`)}</ol>
      <div class="ask">${raw(buddy("idle", swap ? "swap" : "", name === "level" ? pick.level : POSE[name]))}<div class="bubble"><h1 tabindex="-1">${t(`ask_${name}`)}</h1></div></div>
      <section class="page">${pages[name]()}</section>
      <div class="row between"><button class="btn quiet" data-do="back" data-sound="move">${t(step ? "back" : "home")}</button>
        ${name !== "key" && (name !== "mode" || reached > 0) && html`<button class="btn main" data-do="forward" data-sound="none" ${raw(ready() ? "" : "disabled")}>${t(name === "material" && pick.from === "code" ? "code_open" : "continue")}</button>`}</div>
    </div>`;
  },
  enter() {
    addEventListener("dragover", stopDrag);
    addEventListener("drop", dropped);
  },
  leave() {
    removeEventListener("dragover", stopDrag);
    removeEventListener("drop", dropped);
  },
  on: {
    jump: (i) => Number(i) !== step && move(Number(i)),
    back: () => step ? move(step - 1) : go("home"),
    forward,
    mode(m) { pick.mode = m; move(1); },
    from(v) { pick.from = v; paint(); },
    files: (_, input) => readFiles([...input.files]),
    drop_file(i) { pick.files.splice(i, 1); paint(); },
    pasted(_, el) { pick.pasted = el.value; unlock(ready()); },
    code(_, el) { pick.code = el.value; unlock(ready()); },
    demo: async () => begin(await post("open", { kind: "demo", lang: prefs.ui_lang })),
    level(l) { swap = pick.level !== l; pick.level = l; paint(); swap = false; },
    count(n) { pick.count = Number(n); paint(); },
    kind(k) {
      const on = new Set(pick.kinds);
      if (!on.delete(k)) on.add(k);
      pick.kinds = KINDS.filter((x) => on.has(x));
      repaintOpen();
    },
    minutes(n) { pick.exam_minutes = n === "auto" ? null : Number(n); repaintOpen(); },
    seconds(n) { pick.per_question = Number(n); repaintOpen(); },
    q_lang(l) { pick.q_lang = l; repaintOpen(); },
    title(_, el) { pick.title = el.value; },
    focus(_, el) { pick.focus = el.value; },
    shuffle(_, el) { pick.shuffle = el.checked; play("pick"); },
    key(_, el) { key.set(el.value); document.querySelector('[data-do="create"]').disabled = !hasKey(); },
    helper() { helper = !helper; if (helper) loadPrompt(); paint("in"); },
    copy_prompt: () => copy(prompt),
    reply(_, el) { pick.reply = el.value; document.querySelector('[data-do="use_reply"]').disabled = !el.value.trim(); },
    use_reply: async () => begin(await post("open", { kind: "reply", reply: pick.reply, ...choices() })),
    async create() {
      making = { done: 0, total: pick.count };
      paint("next");
      try {
        const quiz = await create(choices(), (event) => { Object.assign(making, event); showProgress(); });
        making = null;
        if (quiz.count < pick.count) toast(t("fewer", { n: quiz.count, total: pick.count }));
        if (here() === wizard) await begin(quiz);
        else { fresh(); toast(t("quiz_ready", { title: quiz.title }), "good"); }
      } catch (error) {
        making = null;
        if (here() === wizard) paint("back");
        showError(error);
        if (error.detail) console.info(error.detail);
      }
    },
  },
  keys(e) { if (e.key === "Enter" && e.target === document.querySelector("#app h1") && ready() && STEPS[step] !== "key") forward(); },
};

function unlock(on) { const button = document.querySelector('[data-do="forward"]'); if (button) button.disabled = !on; }
function repaintOpen() {
  const open = document.querySelector("details.more")?.open;
  paint();
  if (open) document.querySelector("details.more").open = true;
}
function stopDrag(e) { e.preventDefault(); }
function dropped(e) {
  e.preventDefault();
  if (STEPS[step] === "material" && pick.from === "files" && !busy && !making) readFiles([...e.dataTransfer.files]).catch(showError);
}
