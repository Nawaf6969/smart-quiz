// Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
// Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
// AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

// Small helpers shared by every screen.
import { prefs } from "./settings.js";

export const text = {};

export function t(name, values = {}) {
  const entry = text[name][prefs.ui_lang === "ar" ? 0 : 1];
  return typeof entry === "string" ? entry.replace(/\{(\w+)\}/g, (_, k) => values[k]) : entry;
}
// Letters and true/false follow the language of the questions, not of the site.
export const tq = (lang, name) => text[name][lang === "ar" ? 0 : 1];
// An Arabic sentence can start with an English term, so its first letter does not tell its direction.
export const way = (words, lang) => lang === "ar" && /[\u0600-\u06ff]/.test(words) ? "rtl" : "auto";

class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const CODES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const clean = (v) => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(clean).join("")
  : v === false || v == null ? "" : String(v).replace(/[&<>"']/g, (ch) => CODES[ch]);
export const raw = (s) => new Safe(s);
// Everything placed in a template is escaped unless it is itself a template.
export const html = (parts, ...values) => new Safe(parts.reduce((out, p, i) => out + clean(values[i - 1]) + p));

const ICONS = {
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  back: '<path d="M9 5l7 7-7 7"/>', flag: '<path d="M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', cross: '<path d="M7 7l10 10M17 7L7 17"/>',
  upload: '<path d="M12 16V5M7.500 9L12 4.500 16.500 9M5 15v3.500h14V15"/>', download: '<path d="M12 5v11M7.500 12l4.500 4.500 4.500-4.500M5 19.500h14"/>',
  share: '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/>', trash: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>',
  clock: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>', key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3.500M15 12v2.500"/>',
  chat: '<path d="M4 5h16v11h-9l-4 3.500V16H4z"/>', bulb: '<path d="M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8zM10 20.500h4"/>',
  copy: '<path d="M8 8h11v12H8zM5 16V4h11"/>', file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', text: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  menu: '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>',
};
export const icon = (name) => raw(`<svg class="icon i-${name}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`);

const SHAPES = [
  '<path d="M12 3.500 21.500 20h-19z"/>', '<circle cx="12" cy="12" r="9"/>',
  '<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/>', '<path d="M12 1.800 22.200 12 12 22.200 1.800 12z"/>',
  '<path d="M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z"/>', '<path d="M7 3h10l5 9-5 9H7L2 12z"/>',
];
export const shape = (i) => raw(`<svg class="shape" viewBox="0 0 24 24" aria-hidden="true">${SHAPES[i % SHAPES.length]}</svg>`);

export const minutes = (seconds) => {
  const s = Math.max(0, Math.floor(seconds)), pad = (n) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
};

export function toast(message, look = "") {
  const box = document.createElement("div");
  box.className = `toast ${look}`;
  box.textContent = message;
  document.getElementById("toasts").append(box);
  setTimeout(() => { box.classList.add("gone"); setTimeout(() => box.remove(), 300); }, 4200);
}

export function showError(error) {
  if (!error.code) throw error;                        // a bug, not a message for the student
  toast(text[error.code] ? t(error.code) : t("bad_request"), "bad");
}

const box = document.getElementById("dialog");
let answerDialog = null;
box.addEventListener("click", (e) => {
  const button = e.target.closest("[data-say]");
  if (e.target === box) box.close();
  else if (button) { answerDialog?.(button.dataset.say); answerDialog = null; box.close(); }
});
box.addEventListener("close", () => { answerDialog?.(null); answerDialog = null; });

export function openDialog(content) {
  box.innerHTML = content;
  box.showModal();
  return box;
}

export function confirm({ title, body = [], yes, no = t("cancel") }) {
  openDialog(html`<h2>${title}</h2>${body.map((line) => html`<p dir="auto">${line}</p>`)}
    <div class="row end"><button class="btn quiet" data-say="no">${no}</button><button class="btn main" data-say="yes">${yes}</button></div>`);
  return new Promise((done) => { answerDialog = (said) => done(said === "yes"); });
}

export async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast(t("copied"), "good");
  } catch {
    toast(t("copy_failed"), "bad");
  }
}
