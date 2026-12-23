// Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
// Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
// AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

import { get, key } from "./api.js";
import { backdrop } from "./backdrop.js";
import { buddy } from "./buddy.js";
import { home } from "./home.js";
import { quiz } from "./quiz.js";
import { result } from "./result.js";
import { listen, open, paint, route, screens } from "./router.js";
import { library, mistakes, progress } from "./saved.js";
import { applyLook, models, prefs, setPrefs } from "./settings.js";
import { play } from "./sound.js";
import { html, icon, openDialog, raw, showError, t, text } from "./ui.js";
import { wizard } from "./wizard.js";

Object.assign(screens, { home, new: wizard, library, mistakes, progress, quiz, result });
const bar = document.getElementById("bar");

function drawBar() {
  document.title = t("app");
  bar.innerHTML = html`<a class="brand" href="#/home" aria-label="${t("home")}">
      <span class="brand-face">${raw(buddy("idle"))}</span><span><b>${t("app")}</b><small>made by Nawaf</small></span></a>
    <div class="row"><button class="round" data-bar="sound" data-sound="none" aria-pressed="${prefs.sound}" aria-label="${t("sound")}" title="${t("sound")}">${icon(prefs.sound ? "sound" : "mute")}</button>
    <button class="round" data-bar="settings" aria-label="${t("settings")}" title="${t("settings")}">${icon("gear")}</button></div>`;
}

const toggle = (name) => html`<label class="switch"><span>${t(name)}</span><input type="checkbox" role="switch" data-set="${name}" ${raw(prefs[name] ? "checked" : "")}><i></i></label>`;
const choice = (name, options) => html`<fieldset class="set"><legend>${t(name)}</legend><div class="chips">${options.map(([value, label]) =>
  html`<label class="chip"><input type="radio" name="${name}" value="${value}" data-set="${name}" ${raw(prefs[name] === value ? "checked" : "")}><span>${label}</span></label>`)}</div></fieldset>`;

function settings() {
  const box = openDialog(html`<h2>${t("settings")}</h2>
    ${toggle("sound")}
    <label class="slide"><span>${t("volume")}</span><input type="range" min="10" max="100" step="5" value="${prefs.volume}" data-set="volume"></label>
    ${toggle("motion")}
    ${choice("theme", [["dark", t("theme_dark")], ["light", t("theme_light")]])}
    ${choice("ui_lang", [["ar", "العربية"], ["en", "English"]])}
    <label class="field"><span>${t("model")}</span><select data-set="model">${Object.entries(models).map(([id, name]) =>
      html`<option value="${id}" ${raw(prefs.model === id ? "selected" : "")}>${name}</option>`)}</select></label>
    <div class="row end"><button class="btn main" data-say="ok">${t("done")}</button></div>`);
  box.onchange = (e) => {
    const { set } = e.target.dataset;
    if (!set) return;
    setPrefs({ [set]: e.target.type === "checkbox" ? e.target.checked : e.target.type === "range" ? Number(e.target.value) : e.target.value });
    drawBar();
    play("pick");
    if (set === "ui_lang") { paint(); box.close(); }
  };
}

bar.addEventListener("click", (e) => {
  const button = e.target.closest("[data-bar]");
  if (button?.dataset.bar === "sound") {
    setPrefs({ sound: !prefs.sound });
    drawBar();
    play("pick");
    bar.querySelector('[data-bar="sound"]').focus();
  } else if (button) settings();
});

// Says that this page is open: started from its icon, the program stops some time after the last page closes.
const page = crypto.randomUUID();
const report = (method) => fetch(`/api/page/${page}`, { method, headers: { "X-Quiz": "1" }, keepalive: true }).catch(() => {});
report("POST");
setInterval(report, 60000, "POST");
addEventListener("pagehide", () => report("DELETE"));
addEventListener("pageshow", (e) => { if (e.persisted) report("POST"); });

try {
  const boot = await get("boot");
  Object.assign(text, boot.text);
  Object.assign(prefs, boot.prefs);
  Object.assign(models, boot.models);
  key.fromServer = boot.env_key;
  applyLook();
  drawBar();
  backdrop.start();
  listen();
  if (!screens[route()]) history.replaceState(null, "", "#/home");
  await open();
} catch (error) {
  if (!Object.keys(text).length) document.getElementById("app").textContent = "تعذر تشغيل البرنامج. افتحه من جديد. / Could not start. Open it again.";
  else showError(error);
}
