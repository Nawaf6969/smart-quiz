// Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
// Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
// AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

// Questions answered in parts: blanks to fill from a few words, and pairs to match.
// The answer is a list with one place per blank or pair, holding a position in the options or
// in the second column. A place is null while it is empty.
import { motionOn } from "./settings.js";
import { html, icon, raw, shape, t, way } from "./ui.js";

const BLANK = "____";
let chosen = null;                                     // the blank or item to answer next, once the student picks one

export const hasParts = (q) => q.type === "fill" || q.type === "match";
export const parts = (q) => q.type === "fill" ? q.question.split(BLANK).length - 1 : q.left.length;
export const given = (run, q) => run.answers[q.id] || Array(parts(q)).fill(null);
export const hits = (run, q) => given(run, q).filter((a, i) => a === q.correct[i]).length;
export const startOver = () => { chosen = null; };
const next = (mine) => chosen ?? mine.indexOf(null);   // -1 when there is nothing left to answer

// ── Fill in the blank ────────────────────────────────────────────────────────

const wrongWord = (q, word, i) => q.shown && word !== null && word !== q.correct[i]
  && html`<span class="slot wrong" dir="auto" data-piece="${word}">${icon("cross")}${q.options[word]}</span> `;

function slot(run, q, mine, i) {
  const word = mine[i];
  if (q.shown) return html`<span class="slot right" dir="auto" data-piece="${q.correct[i]}">${icon("check")}${q.options[q.correct[i]]}</span>`;
  if (run.mode === "cards") return html`<span class="slot" dir="auto"></span>`;
  // As wide as the longest word needs, so that the sentence keeps still while it is filled.
  const width = Math.min(16, Math.max(6, ...q.options.map((o) => o.length))) * 0.55 + 1.2;
  return html`<button class="slot ${word !== null && `full o${word + 1}`} ${i === next(mine) && "here"}" style="min-width:${width}em" dir="auto" data-do="slot" data-arg="${i}" data-sound="none"
    ${raw(word === null ? "" : `data-piece="${word}"`)} aria-label="${t("slot", { n: i + 1 })}: ${word === null ? t("empty_slot") : q.options[word]}">${word !== null && q.options[word]}</button>`;
}

export function sentence(run, q) {
  const mine = given(run, q);
  let done = 0;
  return q.question.split(/(\S*____\S*)/).map((piece, n) => {
    if (n % 2 === 0) return piece;
    const texts = piece.split(BLANK), first = done;
    done += texts.length - 1;
    // What touches a blank, such as a comma or a bracket, stays on the same line.
    return [mine.slice(first, done).map((word, k) => wrongWord(q, word, first + k)),
      html`<span class="keep">${texts.map((text, k) => k ? [slot(run, q, mine, first + k - 1), text] : text)}</span>`];
  });
}

const words = (q, mine) => html`<div class="bank">${q.options.map((word, i) => {
  const used = mine.includes(i);
  return html`<button class="option word o${i + 1} ${used && "gone"}" style="--i:${i}" data-do="word" data-arg="${i}" data-sound="none" ${raw(used ? "" : `data-piece="${i}"`)}
    aria-pressed="${used}"><span class="mark">${shape(i)}</span><span dir="auto">${word}</span><kbd>${i + 1}</kbd></button>`;
})}</div>`;

// ── Match the pairs ──────────────────────────────────────────────────────────

// Rows are equally high, so a line can be drawn by counting rows instead of measuring the page.
const wire = (from, to) => html`<path class="o${from + 1}" d="M0 ${from + 0.5}C50 ${from + 0.5} 50 ${to + 0.5} 100 ${to + 0.5}"/>`;

// Linked items share a colour, a shape and a line. Once shown, each answer moves beside its own item.
export function board(run, q) {
  const mine = given(run, q), now = q.shown ? -1 : next(mine), off = raw(q.shown ? "disabled" : "");
  return html`<div class="match ${q.shown && "solved"}">${!q.shown && html`<svg class="wires" viewBox="0 0 100 ${mine.length}" preserveAspectRatio="none" aria-hidden="true">
      ${mine.map((j, i) => j !== null && wire(i, j))}</svg>`}
    ${q.left.map((item, i) => html`<button class="option prompt o${i + 1} ${i === now && "picked"}" style="--i:${i};grid-row:${i + 1}" data-do="prompt" data-arg="${i}" data-sound="none"
      aria-pressed="${i === now}" aria-label="${item}: ${!q.shown && mine[i] !== null ? q.right[mine[i]] : t("empty_slot")}" ${off}><span class="mark">${shape(i)}</span><span dir="${way(item, run.lang)}">${item}</span></button>`)}
    ${q.right.map((item, j) => reply(run, q, mine, item, j, off))}</div>`;
}

function reply(run, q, mine, item, j, off) {
  const owner = (q.shown ? q.correct : mine).indexOf(j), said = q.shown ? mine[owner] : null, dir = way(item, run.lang);
  const marked = q.shown && run.mode !== "cards";
  const look = marked ? (said === j ? "right" : "missed") : owner < 0 ? "free" : `o${owner + 1}`;
  return html`<button class="option reply ${look}" style="--i:${j};grid-row:${(q.shown ? owner : j) + 1}" data-do="reply" data-arg="${j}" data-sound="none" data-piece="${j}"
    aria-pressed="${!q.shown && owner >= 0}" ${off}>${look === "missed" ? html`<span class="both">${said !== null && html`<span class="mark no">${icon("cross")}</span><s class="no" dir="${dir}">${q.right[said]}</s>`}
      <span class="mark yes">${icon("check")}</span><span class="yes" dir="${dir}">${item}</span></span>`
      : html`<span class="mark">${marked ? icon("check") : owner >= 0 && shape(owner)}</span><span dir="${dir}">${item}</span>${!q.shown && html`<kbd>${j + 1}</kbd>`}`}</button>`;
}

// A card asks to recall the answers, so it shows the first column alone.
const recall = (run, q) => html`<div class="bank">${q.left.map((item, i) =>
  html`<span class="option word still o${i + 1}" style="--i:${i}"><span class="mark">${shape(i)}</span><span dir="${way(item, run.lang)}">${item}</span></span>`)}</div>`;

export function partsBody(run, q) {
  if (q.type === "match") return run.mode === "cards" && !q.shown ? recall(run, q) : board(run, q);
  return q.shown || run.mode === "cards" ? "" : words(q, given(run, q));
}

export const howTo = (run, q) => hasParts(q) && !q.shown && (run.mode !== "cards" || q.type === "match")
  && html`<p class="hint">${t(run.mode === "cards" ? "how_match_card" : `how_${q.type}`)}</p>`;

// ── Answering ────────────────────────────────────────────────────────────────

// What was in that place goes to where this one came from.
function put(mine, thing, place) {
  const out = [...mine], from = out.indexOf(thing);
  if (from >= 0) out[from] = out[place];
  out[place] = thing;
  chosen = null;
  return out;
}

const without = (mine, thing) => { chosen = mine.indexOf(thing); return mine.map((x) => x === thing ? null : x); };

// The answer after a tap on a word, a blank, or an item in either column.
export function tap(mine, what, i) {
  const from = mine.indexOf(i), place = next(mine);
  if (what === "slot") { chosen = i; return mine.map((word, k) => k === i ? null : word); }
  if (what === "prompt") { chosen = i; return mine; }
  if (what === "word") {
    if (from >= 0) return without(mine, i);
    if (place >= 0) return put(mine, i, place);
    return mine.length === 1 ? put(mine, i, 0) : mine;     // with several full blanks, one has to be emptied first
  }
  if (place < 0) { chosen = from; return mine; }       // all linked: this pair can now be changed
  return place === from ? without(mine, i) : put(mine, i, place);
}

function drop(mine, piece, spot) {
  const { do: what, arg } = piece.dataset, i = Number(arg), at = spot && Number(spot.dataset.arg);
  if (what === "prompt") return spot ? put(mine, at, i) : mine;
  if (what === "reply") return spot ? put(mine, i, at) : mine;
  const word = what === "word" ? i : mine[i];
  return spot ? put(mine, word, at) : without(mine, word);
}

// With a mouse, things can also be dragged. A finger only taps, so that a swipe still scrolls the page.
export function drag(e, answer, done) {
  const piece = e.target.closest?.(".word:not(.gone, .still), .slot.full, .prompt, .reply");
  if (!piece || piece.disabled || e.button || e.pointerType === "touch") return;
  const target = { word: ".slot", slot: ".slot", prompt: ".reply", reply: ".prompt" }[piece.dataset.do];
  const draws = piece.closest(".match"), from = { x: e.clientX, y: e.clientY };
  let line = null, moving = false, over = null;

  const move = ({ clientX: x, clientY: y }) => {
    if (!moving && Math.hypot(x - from.x, y - from.y) < 6) return;
    if (!moving) {
      moving = true;
      piece.classList.add("dragged");
      if (draws) line = pull(draws, piece);
    }
    if (line) line(x, y);
    else piece.style.translate = `${x - from.x}px ${y - from.y}px`;
    const found = document.elementFromPoint(x, y)?.closest(target);
    if (found === over) return;
    over?.classList.remove("over");
    found?.classList.add("over");
    over = found;
  };
  const end = (e) => {
    removeEventListener("pointermove", move);
    for (const name of ["pointerup", "pointercancel"]) removeEventListener(name, end);
    if (moving && piece.isConnected) done(e.type === "pointerup" ? drop(answer, piece, over) : answer);
  };
  addEventListener("pointermove", move);
  for (const name of ["pointerup", "pointercancel"]) addEventListener(name, end);
}

// The line that follows the mouse from an item to its answer.
function pull(draws, piece) {
  const box = draws.getBoundingClientRect(), own = piece.getBoundingClientRect(), middle = draws.querySelector(".wires").getBoundingClientRect();
  const x0 = (own.left > middle.left ? own.left : own.right) - box.left, y0 = own.top + own.height / 2 - box.top;
  draws.insertAdjacentHTML("beforeend", html`<svg class="pull ${piece.className.match(/\bo\d\b/)}" aria-hidden="true"><path/></svg>`);
  const path = draws.lastElementChild.firstElementChild;
  return (x, y) => {
    const x1 = x - box.left, y1 = y - box.top, half = (x0 + x1) / 2;
    path.setAttribute("d", `M${x0} ${y0}C${half} ${y0} ${half} ${y1} ${x1} ${y1}`);
  };
}

// A tall question can leave the button that comes next below the edge of the screen.
export function bringUp(name) {
  document.querySelector(`#app [data-do="${name}"]:not(:disabled)`)?.scrollIntoView({ block: "nearest", behavior: motionOn() ? "smooth" : "auto" });
}

// Paints, then lets every word and answer travel from where it was to where it is now.
export function glide(paint) {
  const pieces = () => document.querySelectorAll("#app [data-piece]");
  const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const before = new Map([...pieces()].map((el) => [el.dataset.piece, middle(el)]));
  paint();
  if (!motionOn()) return;
  for (const el of pieces()) {
    const was = before.get(el.dataset.piece), is = middle(el);
    if (!was || Math.hypot(was[0] - is[0], was[1] - is[1]) < 1) continue;
    el.animate({ translate: [`${was[0] - is[0]}px ${was[1] - is[1]}px`, "0 0"] }, { duration: 340, easing: "cubic-bezier(.2, .8, .3, 1)" });
  }
}
