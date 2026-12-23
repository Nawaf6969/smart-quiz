// Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
// Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
// AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

// The study buddy. The face shows a mood, and a pose decides what the body does.
// Skin, hair and clothes are CSS variables, so other characters can reuse the rig.
import { motionOn } from "./settings.js";

let count = 0;

const sleeve = (d, width = 30) => `<path fill="none" stroke="var(--cloth-3)" stroke-width="${width + 3}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/><path fill="none" stroke="var(--cloth-1)" stroke-width="${width - 2}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const cuff = (d) => `<path fill="none" stroke="var(--cloth-2)" stroke-width="29" d="${d}"/>`;
const hand = (x, y, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path fill="var(--skin-2)" stroke="var(--skin-4)" stroke-width="1.600" d="M-13 2 Q-14 -11 0 -12 Q14 -11 13 2 Q12 12 0 12 Q-12 12 -13 2Z"/><path fill="none" stroke="var(--skin-4)" stroke-width="1.800" stroke-linecap="round" d="M-5 -10 V-2 M1 -11 V-2 M7 -9 V-1"/></g>`;
const sheet = (x, y, turn, marks) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path fill="#c5c9da" d="M-31 -40 H20 L33 -27 V44 H-31Z"/><path fill="#eceaf2" d="M-34 -43 H18 L31 -30 V41 H-34Z"/><path fill="#cdd0e0" d="M18 -43 V-30 H31Z"/><path fill="none" stroke="#8f96b8" stroke-width="4" stroke-linecap="round" d="M-24 -12 H20 M-24 1 H20 M-24 14 H8"/>${marks}</g>`;

// What the body does. `mid` sits between body and head, `front` over everything.
const POSES = {
  think: {
    mood: "think",
    front: `${sleeve("M52 246 Q100 264 168 252")}${sleeve("M196 252 Q186 226 150 196")}${cuff("M157 201 L150 195")}
      <g class="b-tap"><path fill="none" stroke="var(--skin-4)" stroke-width="12.500" stroke-linecap="round" d="M146 178 Q156 166 157 150"/><path fill="none" stroke="var(--skin-2)" stroke-width="9.500" stroke-linecap="round" d="M146 178 Q156 166 157 150"/>${hand(138, 180, -28)}</g>`,
  },
  papers: {
    mood: "read",
    front: `<g class="b-paper-l">${sheet(24, 186, -9, '<rect x="-24" y="-33" width="26" height="12" rx="3" fill="var(--o1, #4d6aa8)"/>')}</g><g class="b-paper-r">${sheet(216, 186, 9, '<circle cx="-15" cy="-26" r="8" fill="var(--o4, #9a583c)"/>')}</g>
      <g class="b-paper-l">${sleeve("M66 252 Q50 256 38 240")}${hand(34, 226, -14)}</g><g class="b-paper-r">${sleeve("M174 252 Q190 256 202 240")}${hand(206, 226, 14)}</g>`,
  },
  easy: { mood: "calm", mid: sleeve("M58 226 Q22 206 8 160 Q34 134 72 120") + sleeve("M182 226 Q218 206 232 160 Q206 134 168 120") },
  medium: {
    mood: "ready",
    front: `${sleeve("M50 238 Q44 258 70 258")}${sleeve("M190 238 Q196 258 170 258")}
      <path fill="#9a583c" d="M56 216 Q90 208 120 222 Q150 208 184 216 V270 Q150 262 120 274 Q90 262 56 270Z"/><path fill="#eceaf2" d="M62 212 Q92 204 120 218 V268 Q92 256 62 264Z M178 212 Q148 204 120 218 V268 Q148 256 178 264Z"/>
      <path fill="none" stroke="#a9aec8" stroke-width="3" stroke-linecap="round" d="M72 224 Q92 220 110 228 M72 235 Q92 231 110 239 M72 246 Q88 243 100 247 M168 224 Q148 220 130 228 M168 235 Q148 231 130 239"/><path stroke="#a9aec8" stroke-width="2.500" d="M120 218 V268"/>
      ${hand(56, 246, 70)}${hand(184, 246, -70)}`,
  },
  hard: {
    mood: "brave", armour: true,
    front: `<g class="b-sword"><g transform="translate(212 214) rotate(16)"><path fill="var(--pencil)" d="M-9 -100 h18 v122 h-18z"/><path fill="var(--pencil-2)" d="M3 -100 h6 v122 h-6z"/><path fill="#f0d9b8" d="M-9 -100 h18 l-9 -24z"/><path fill="var(--line)" d="M-3.400 -115 h6.800 l-3.400 -9z"/><path fill="#c9ccd8" d="M-10 20 h20 v8 h-20z"/><path fill="var(--blush)" d="M-9 28 h18 v6 q-9 9 -18 0z"/><rect x="-23" y="-12" width="46" height="9" rx="4.500" fill="var(--steel-3)"/></g>
      <path fill="none" stroke="var(--steel-3)" stroke-width="31" stroke-linecap="round" d="M182 244 L206 222"/><path fill="none" stroke="var(--steel-2)" stroke-width="26" stroke-linecap="round" d="M182 244 L206 222"/><circle cx="211" cy="214" r="16" fill="var(--steel-1)" stroke="var(--steel-3)" stroke-width="2.500"/><path stroke="var(--steel-3)" stroke-width="2.500" stroke-linecap="round" d="M203 208 l14 5 M201 215 l14 5"/></g>
      <g class="b-shield"><path fill="var(--steel-3)" d="M-10 178 Q22 182 38 166 Q54 182 86 178 Q90 238 38 268 Q-14 238 -10 178Z"/><path fill="var(--cloth-2)" d="M-2 186 Q22 188 38 176 Q54 188 78 186 Q80 232 38 258 Q-4 232 -2 186Z"/><path fill="var(--cloth-1)" d="M38 176 Q54 188 78 186 Q80 232 38 258Z"/><path fill="var(--pencil)" d="M38 194 l6.500 13.500 14.500 2 -10.500 10.300 2.500 14.700 -13 -7 -13 7 2.500 -14.700 -10.500 -10.300 14.500 -2z"/></g>`,
  },
  mixed: {
    mood: "play",
    front: `${sleeve("M58 236 Q30 262 14 232")}${sleeve("M182 236 Q210 262 226 232")}<g class="b-toss-l">${hand(10, 218, 180)}</g><g class="b-toss-r">${hand(230, 218, 180)}</g>
      <g class="b-juggle j1"><path d="M0 -13 L14 11 H-14Z" fill="var(--o1, #4d6aa8)"/></g><g class="b-juggle j2"><circle r="13" fill="var(--o2, #856729)"/></g><g class="b-juggle j3"><rect x="-12" y="-12" width="24" height="24" rx="4" fill="var(--o3, #7560a6)"/></g><g class="b-juggle j4"><path d="M0 -16 L15 0 L0 16 L-15 0Z" fill="var(--o4, #9a583c)"/></g>`,
  },
};

const hoodie = (id) => `<path fill="var(--cloth-3)" d="M74 186 Q80 166 104 169 L136 169 Q160 166 166 186 Q166 206 120 212 Q74 206 74 186Z"/>
    <path fill="url(#${id}s)" d="M102 154 L102 184 Q104 198 120 198 Q136 198 138 184 L138 154Z"/>
    <path fill="var(--skin-3)" opacity=".55" d="M102 165 Q120 180 138 165 L138 173 Q120 187 102 173Z"/>
    <path fill="url(#${id}c)" d="M28 262 Q28 212 66 200 Q84 195 90 188 Q98 211 120 212 Q142 211 150 188 Q156 195 174 200 Q212 212 212 262Z"/>
    <path fill="var(--cloth-1)" d="M90 187 Q96 214 120 215 Q144 214 150 187 L157 192 Q151 225 120 226 Q89 225 83 192Z"/>
    <path fill="none" stroke="var(--cloth-3)" stroke-width="2.500" stroke-linecap="round" opacity=".6" d="M62 262 Q64 244 57 232 M178 262 Q176 244 183 232 M120 227 L120 262"/>
    <g class="b-strings" fill="none" stroke="var(--string)" stroke-width="3.200" stroke-linecap="round"><path d="M106 222 Q103 235 106 247"/><path d="M134 222 Q138 233 134 243"/></g>`;

const armour = (id) => `<path fill="url(#${id}s)" d="M102 154 L102 184 H138 L138 154Z"/>
    <path fill="url(#${id}m)" stroke="var(--steel-3)" stroke-width="2.500" d="M54 262 Q50 218 78 204 L162 204 Q190 218 186 262Z"/>
    <path fill="none" stroke="var(--steel-3)" stroke-width="2.500" d="M120 208 V262 M62 246 Q90 258 120 250 Q150 258 178 246"/><path fill="none" stroke="#fff" opacity=".35" stroke-width="6" stroke-linecap="round" d="M78 218 Q70 228 70 240"/>
    <path fill="var(--steel-2)" stroke="var(--steel-3)" stroke-width="2.500" d="M88 180 Q120 194 152 180 L160 204 Q120 222 80 204Z"/><path fill="none" stroke="var(--steel-1)" stroke-width="3" stroke-linecap="round" d="M92 190 Q120 202 148 190"/>
    <path fill="url(#${id}m)" stroke="var(--steel-3)" stroke-width="2.500" d="M84 204 Q50 188 28 214 Q18 230 24 246 Q54 238 80 226Z M156 204 Q190 188 212 214 Q222 230 216 246 Q186 238 160 226Z"/><path fill="none" stroke="var(--steel-3)" stroke-width="2" d="M78 214 Q48 210 28 232 M162 214 Q192 210 212 232"/>
    <g fill="var(--pencil)"><circle cx="72" cy="212" r="3.500"/><circle cx="168" cy="212" r="3.500"/></g>`;

const helmet = (id) => `<g class="b-plume"><path fill="#b5594f" d="M122 26 C112 -10 146 -34 178 -22 C204 -12 212 14 200 36 C194 18 184 10 172 10 C178 20 176 28 172 34 C164 18 146 14 122 26Z"/><path fill="none" stroke="#d98a7d" stroke-width="3" stroke-linecap="round" d="M128 16 C132 -4 152 -14 174 -8"/></g>
    <path fill="url(#${id}m)" stroke="var(--steel-3)" stroke-width="2.500" stroke-linejoin="round" d="M54 146 C46 118 44 84 58 58 C72 32 96 20 120 20 C144 20 168 32 182 58 C196 84 194 118 186 146 C180 152 172 150 170 142 C174 122 172 102 166 88 C150 76 90 76 74 88 C68 102 66 122 70 142 C68 150 60 152 54 146Z"/>
    <path fill="none" stroke="#fff" opacity=".4" stroke-width="7" stroke-linecap="round" d="M72 58 Q82 40 100 34"/>
    <path fill="var(--steel-2)" stroke="var(--steel-3)" stroke-width="2.500" stroke-linejoin="round" d="M56 74 Q120 38 184 74 L180 90 Q120 60 60 90Z"/><path stroke="var(--steel-3)" stroke-width="3.500" stroke-linecap="round" d="M92 65 l-2 8 M106 61 l-1 8 M120 60 v8 M134 61 l1 8 M148 65 l2 8"/>
    <g fill="var(--pencil)"><circle cx="60" cy="84" r="5"/><circle cx="180" cy="84" r="5"/></g>`;

const hair = (id) => `<path fill="url(#${id}h)" d="M60 112 C52 96 50 78 57 62 C54 60 51 60 47 61 C51 50 60 45 66 43 C64 39 62 37 58 35 C70 28 82 29 90 30 C92 22 88 18 86 14 C104 14 114 20 119 26 C126 16 140 13 152 17 C148 20 147 24 148 28 C162 30 174 38 180 50 C184 49 188 50 192 53 C188 56 186 60 186 65 C190 82 188 98 180 112 C176 108 174 102 173 94 C170 86 166 82 161 79 C162 85 160 89 156 93 C152 84 146 78 138 75 C140 82 138 88 132 93 C126 82 116 77 106 77 C108 83 106 88 100 92 C96 87 92 85 88 85 C78 88 70 98 67 108 C65 112 62 114 60 112Z"/>
      <path fill="var(--hair-shine)" opacity=".5" d="M72 62 C80 46 96 38 114 38 C102 44 90 52 84 64 C80 72 68 70 72 62Z M132 36 C150 38 164 48 170 62 C160 54 148 48 134 46Z"/>
      <path fill="none" stroke="var(--hair-3)" stroke-width="2.400" stroke-linecap="round" opacity=".75" d="M138 75 C134 58 126 44 116 34 M106 77 C100 64 98 50 102 40 M161 79 C160 66 152 52 142 42 M88 85 C80 74 78 64 80 54"/>`;

export function buddy(mood = "idle", className = "", pose = mood === "think" ? "think" : "") {
  const id = `b${++count}`, body = POSES[pose] || {};
  return `<svg class="buddy ${className}" data-mood="${body.mood || mood}" ${pose ? `data-pose="${pose}"` : ""} viewBox="0 0 240 262" aria-hidden="true">
<defs>
  <linearGradient id="${id}h" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="var(--hair-1)"/><stop offset=".55" stop-color="var(--hair-2)"/><stop offset="1" stop-color="var(--hair-3)"/></linearGradient>
  <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--skin-1)"/><stop offset="1" stop-color="var(--skin-2)"/></linearGradient>
  <linearGradient id="${id}c" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="var(--cloth-1)"/><stop offset="1" stop-color="var(--cloth-2)"/></linearGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--steel-1)"/><stop offset="1" stop-color="var(--steel-2)"/></linearGradient>
  <radialGradient id="${id}i" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="var(--iris-1)"/><stop offset="1" stop-color="var(--iris-2)"/></radialGradient>
  <clipPath id="${id}f"><path d="${FACE}"/></clipPath>
  <clipPath id="${id}l"><path d="${EYES.l}"/></clipPath>
  <clipPath id="${id}r"><path d="${EYES.r}"/></clipPath>
</defs>
<g class="b-all">
  <path fill="var(--hair-3)" d="M58 104 C52 58 80 32 120 32 C160 32 188 58 182 104 L176 126 H64Z"/>
  <g class="b-body">${body.armour ? armour(id) : hoodie(id)}</g>
  ${body.mid || ""}
  <g class="b-head">
    <path fill="url(#${id}s)" d="M68 112 Q55 105 55 119 Q57 135 71 134Z M172 112 Q185 105 185 119 Q183 135 169 134Z"/><path fill="none" stroke="var(--skin-3)" stroke-width="2.200" stroke-linecap="round" d="M60 116 Q63 119 63 125 M180 116 Q177 119 177 125"/>
    <path fill="url(#${id}s)" d="${FACE}"/>
    <g clip-path="url(#${id}f)"><path fill="var(--skin-3)" opacity=".5" d="M58 50 H182 V100 Q172 94 164 86 Q158 98 150 86 Q136 100 124 88 Q106 100 96 90 Q78 96 72 110 L60 114Z"/></g>
    <g class="b-blush" fill="var(--blush)"><ellipse cx="82" cy="139" rx="9" ry="4.500"/><ellipse cx="158" cy="139" rx="9" ry="4.500"/></g>
    <path fill="none" stroke="var(--skin-4)" stroke-width="2.800" stroke-linecap="round" d="M116 137 Q121 141 125 137"/>
    <g class="b-eyes">
      ${eye(id, "l", 95)}${eye(id, "r", 145)}
      <g fill="none" stroke="var(--line)" stroke-width="3.800" stroke-linecap="round"><path d="M80 111 Q84 100 97 100 Q107 100 110 108"/><path d="M160 111 Q156 100 143 100 Q133 100 130 108"/></g>
    </g>
    <g class="b-joy" fill="none" stroke="var(--line)" stroke-width="4.500" stroke-linecap="round"><path d="M81 120 Q95 101 109 120"/><path d="M131 120 Q145 101 159 120"/></g>
    <g class="b-rest" fill="none" stroke="var(--line)" stroke-width="4.500" stroke-linecap="round"><path d="M81 113 Q95 126 109 113"/><path d="M131 113 Q145 126 159 113"/></g>
    <g class="b-brows" fill="none" stroke="var(--hair-3)" stroke-width="6.500" stroke-linecap="round"><path class="b-brow-l" d="M79 93 Q92 86 106 91"/><path class="b-brow-r" d="M134 91 Q148 86 161 93"/></g>
    <path class="m-idle" fill="none" stroke="var(--line)" stroke-width="3.600" stroke-linecap="round" d="M106 150 Q121 159 135 148"/>
    <g class="m-happy"><path fill="#7c3440" stroke="var(--line)" stroke-width="3" stroke-linejoin="round" d="M102 146 Q120 152 138 146 Q136 164 120 164 Q104 164 102 146Z"/><path fill="#fbf7f4" d="M106 149 Q120 153 134 149 L133 153 Q120 157 107 153Z"/></g>
    <path class="m-sad" fill="none" stroke="var(--line)" stroke-width="3.600" stroke-linecap="round" d="M109 155 Q120 147 131 155"/>
    <path class="m-flat" fill="none" stroke="var(--line)" stroke-width="3.600" stroke-linecap="round" d="M110 152 Q120 154 130 150"/>
    ${pose === "medium" || pose === "" || pose === "think" ? `<g class="b-pencil" transform="translate(24 7) rotate(-58 184 108)"><path fill="var(--pencil)" d="M180 76 h8 v46 h-8z"/><path fill="var(--pencil-2)" d="M185 76 h3 v46 h-3z"/><path fill="#f0d9b8" d="M180 122 h8 l-4 10z"/><path fill="var(--line)" d="M182.700 128.700 h2.600 l-1.300 3.300z"/><path fill="#c9ccd8" d="M180 71 h8 v6 h-8z"/><path fill="var(--blush)" d="M180 71 v-3 q4 -5 8 0 v3z"/></g>` : ""}
    <g class="b-front">${body.armour ? helmet(id) : hair(id)}</g>
    <path class="b-tear" fill="#8fc0e8" d="M92 134 q-6 9 0 12 q6 -3 0 -12z"/>
  </g>
  ${body.front || ""}
  <g class="b-dots" fill="var(--string)"><circle cx="196" cy="52" r="4"/><circle cx="209" cy="36" r="5.500"/><circle cx="224" cy="15" r="7.500"/></g>
</g></svg>`;
}

const FACE = "M66 104 Q64 58 120 56 Q176 58 174 104 Q175 137 156 156 Q138 171 120 171 Q102 171 84 156 Q65 137 66 104Z";
const EYES = {
  l: "M80 116 Q82 101 96 101 Q109 101 110 116 Q109 130 95.500 130 Q82 130 80 116Z",
  r: "M160 116 Q158 101 144 101 Q131 101 130 116 Q131 130 144.500 130 Q158 130 160 116Z",
};

function eye(id, side, x) {
  return `<path fill="#fbf7f4" d="${EYES[side]}"/><g clip-path="url(#${id}${side})"><g class="b-look">
    <ellipse cx="${x}" cy="117" rx="11" ry="13.500" fill="url(#${id}i)"/><ellipse cx="${x}" cy="116" rx="5" ry="6.500" fill="#1d1626"/>
    <circle cx="${x - 4}" cy="110" r="4" fill="#fff"/><circle cx="${x + 4}" cy="123" r="2" fill="#fff" opacity=".8"/></g>
    <path fill="var(--line)" opacity=".16" d="M76 96 h90 v9 h-90z"/></g>`;
}

export function setMood(svg, mood, forMs = 0) {
  if (!svg) return;
  clearTimeout(svg.moodTimer);
  svg.dataset.mood = mood;
  if (forMs) svg.moodTimer = setTimeout(() => { svg.dataset.mood = "idle"; }, forMs);
}

// Eyes follow the pointer.
let pointer = null;
addEventListener("pointermove", (e) => {
  if (pointer || !motionOn()) { if (pointer) pointer = e; return; }
  pointer = e;
  requestAnimationFrame(() => {
    for (const svg of document.querySelectorAll(".buddy")) {
      const box = svg.getBoundingClientRect();
      const dx = pointer.clientX - (box.left + box.width / 2), dy = pointer.clientY - (box.top + box.height * 0.45);
      const far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 220);
      svg.style.setProperty("--look-x", `${(dx / far) * pull * 5}px`);
      svg.style.setProperty("--look-y", `${(dy / far) * pull * 4}px`);
    }
    pointer = null;
  });
}, { passive: true });
