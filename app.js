// Kana app: table, quiz with simple spaced repetition (Leitner boxes).
const STORE_KEY = "kana-progress-v1";
const SETTINGS_KEY = "kana-settings-v1";
const SESSION_LEN = 20;
const NEW_PER_SESSION = 5;
// Minutes until a card is due again, per box.
const BOX_MINUTES = [0, 10, 60 * 24, 60 * 24 * 3, 60 * 24 * 7, 60 * 24 * 21];
const MASTERED_BOX = 4;

const $app = document.getElementById("app");

// ---------- storage ----------
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
let progress = load(STORE_KEY, {});
let settings = load(SETTINGS_KEY, { script: "hiragana", groups: ["alap"], mode: "mix" });
const saveProgress = () => localStorage.setItem(STORE_KEY, JSON.stringify(progress));
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

// ---------- helpers ----------
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function activeCards() {
  return CARDS.filter(c =>
    (settings.script === "mind" || c.script === settings.script) && settings.groups.includes(c.group));
}

let jaVoice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  jaVoice = vs.find(v => v.lang === "ja-JP") || vs.find(v => v.lang.startsWith("ja")) || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP"; u.rate = 0.8;
  if (jaVoice) u.voice = jaVoice;
  speechSynthesis.speak(u);
}

function stats(cards) {
  let seen = 0, mastered = 0, due = 0;
  const now = Date.now();
  for (const c of cards) {
    const p = progress[c.id];
    if (!p) continue;
    seen++;
    if (p.box >= MASTERED_BOX) mastered++;
    if (p.due <= now) due++;
  }
  return { total: cards.length, seen, mastered, due };
}

// ---------- home ----------
function renderHome() {
  const cards = activeCards();
  const s = stats(cards);
  const scriptBtn = (val, label) =>
    `<button class="seg ${settings.script === val ? "on" : ""}" data-script="${val}">${label}</button>`;
  const groupBtn = g =>
    `<button class="chip ${settings.groups.includes(g) ? "on" : ""}" data-group="${g}">${GROUP_NAMES[g]}</button>`;
  const modeBtn = (val, label) =>
    `<button class="seg ${settings.mode === val ? "on" : ""}" data-mode="${val}">${label}</button>`;

  $app.innerHTML = `
    <header><h1>かな <span>Kana</span></h1></header>
    <section class="card">
      <div class="label">Írás</div>
      <div class="segs">${scriptBtn("hiragana", "ひらがな")}${scriptBtn("katakana", "カタカナ")}${scriptBtn("mind", "Mindkettő")}</div>
      <div class="label">Csoportok</div>
      <div class="chips">${Object.keys(GROUP_NAMES).map(groupBtn).join("")}</div>
      <div class="label">Kvíz iránya</div>
      <div class="segs">${modeBtn("k2r", "かな → a")}${modeBtn("r2k", "a → かな")}${modeBtn("mix", "Vegyes")}</div>
    </section>
    <section class="card stats">
      <div><b>${s.mastered}</b><small>megtanult</small></div>
      <div><b>${s.seen}</b><small>látott</small></div>
      <div><b>${s.total}</b><small>összes</small></div>
      <div><b>${s.due}</b><small>ismétlendő</small></div>
    </section>
    <button class="big primary" id="go-quiz" ${cards.length ? "" : "disabled"}>Gyakorlás ▶</button>
    <button class="big" id="go-table">Táblázat és kiejtés</button>
    <button class="link" id="reset">Haladás törlése</button>
  `;

  $app.querySelectorAll("[data-script]").forEach(b => b.onclick = () => { settings.script = b.dataset.script; saveSettings(); renderHome(); });
  $app.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => { settings.mode = b.dataset.mode; saveSettings(); renderHome(); });
  $app.querySelectorAll("[data-group]").forEach(b => b.onclick = () => {
    const g = b.dataset.group;
    settings.groups = settings.groups.includes(g) ? settings.groups.filter(x => x !== g) : [...settings.groups, g];
    saveSettings(); renderHome();
  });
  document.getElementById("go-quiz").onclick = startQuiz;
  document.getElementById("go-table").onclick = renderTable;
  document.getElementById("reset").onclick = () => {
    if (confirm("Biztosan törlöd az összes haladást?")) { progress = {}; saveProgress(); renderHome(); }
  };
}

// ---------- table ----------
function renderTable() {
  const scripts = settings.script === "mind" ? ["hiragana", "katakana"] : [settings.script];
  let html = `<header><button class="back" id="back">‹ Vissza</button><h2>Táblázat</h2></header>
    <p class="hint">Koppints egy karakterre a kiejtéshez.</p>`;
  for (const script of scripts) {
    html += `<h3>${script === "hiragana" ? "Hiragana ひらがな" : "Katakana カタカナ"}</h3>`;
    for (const group of Object.keys(GROUP_NAMES)) {
      html += `<h4>${GROUP_NAMES[group]}</h4><div class="grid">`;
      for (const c of CARDS.filter(x => x.script === script && x.group === group)) {
        const p = progress[c.id];
        const lvl = p ? Math.min(p.box, 5) : -1;
        html += `<button class="cell lvl${lvl}" data-say="${esc(c.kana)}"><span class="k">${esc(c.kana)}</span><span class="r">${esc(c.romaji)}</span></button>`;
      }
      html += `</div>`;
    }
  }
  $app.innerHTML = html;
  document.getElementById("back").onclick = renderHome;
  $app.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say));
  window.scrollTo(0, 0);
}

// ---------- quiz ----------
let quiz = null;

function buildQueue(cards) {
  const now = Date.now();
  const due = cards.filter(c => progress[c.id] && progress[c.id].due <= now)
    .sort((a, b) => progress[a.id].box - progress[b.id].box || progress[a.id].due - progress[b.id].due);
  // New cards in table order, so learning goes row by row.
  const fresh = cards.filter(c => !progress[c.id]).slice(0, NEW_PER_SESSION);
  const notDue = shuffle(cards.filter(c => progress[c.id] && progress[c.id].due > now))
    .sort((a, b) => progress[a.id].box - progress[b.id].box);
  const pool = [...due, ...fresh, ...notDue].slice(0, Math.min(SESSION_LEN, cards.length));
  // Cards appear twice if fewer than the session length, so the session is never too short.
  const queue = shuffle([...pool]);
  while (queue.length < SESSION_LEN && pool.length) queue.push(pool[queue.length % pool.length]);
  return queue;
}

function startQuiz() {
  const cards = activeCards();
  if (!cards.length) return;
  quiz = { cards, queue: buildQueue(cards), i: 0, right: 0, wrongIds: new Set() };
  nextQuestion();
}

function nextQuestion() {
  if (quiz.i >= quiz.queue.length) return renderSummary();
  const card = quiz.queue[quiz.i];
  const dir = settings.mode === "mix" ? (Math.random() < 0.5 ? "k2r" : "r2k") : settings.mode;
  const isNew = !progress[card.id];

  // Distractors: same script, prefer same group, unique answers.
  const answerOf = c => dir === "k2r" ? c.romaji : c.kana;
  const others = shuffle(CARDS.filter(c => c.script === card.script && answerOf(c) !== answerOf(card)));
  others.sort((a, b) => (b.group === card.group) - (a.group === card.group));
  const opts = [card];
  for (const c of others) { if (opts.length >= 4) break; if (!opts.some(o => answerOf(o) === answerOf(c))) opts.push(c); }
  shuffle(opts);

  const prompt = dir === "k2r" ? card.kana : card.romaji;
  $app.innerHTML = `
    <header><button class="back" id="back">‹ Kilépés</button>
      <div class="bar"><div style="width:${(quiz.i / quiz.queue.length) * 100}%"></div></div>
      <span class="count">${quiz.i + 1}/${quiz.queue.length}</span></header>
    ${isNew ? `<div class="new">Új karakter</div>` : ""}
    <div class="prompt ${dir === "k2r" ? "kana" : "roma"}">${esc(prompt)}</div>
    ${isNew ? `<div class="intro">${esc(card.kana)} = ${esc(card.romaji)}</div>` : ""}
    ${dir === "k2r" ? `<button class="say" id="say">🔊</button>` : ""}
    <div class="opts">${opts.map(o => `<button class="opt ${dir === "r2k" ? "kana" : ""}" data-id="${esc(o.id)}">${esc(answerOf(o))}</button>`).join("")}</div>
    <div id="feedback"></div>`;

  document.getElementById("back").onclick = renderHome;
  const sayBtn = document.getElementById("say");
  if (sayBtn) sayBtn.onclick = () => speak(card.kana);

  $app.querySelectorAll(".opt").forEach(b => b.onclick = () => answer(card, b, dir));
}

function answer(card, btn, dir) {
  const ok = btn.dataset.id === card.id ||
    CARDS.find(c => c.id === btn.dataset.id)[dir === "k2r" ? "romaji" : "kana"] === (dir === "k2r" ? card.romaji : card.kana);
  $app.querySelectorAll(".opt").forEach(b => {
    b.disabled = true;
    const c = CARDS.find(x => x.id === b.dataset.id);
    if ((dir === "k2r" ? c.romaji : c.kana) === (dir === "k2r" ? card.romaji : card.kana)) b.classList.add("right");
  });
  if (!ok) btn.classList.add("wrong");
  speak(card.kana);

  const p = progress[card.id] || { box: 0, due: 0, right: 0, wrong: 0 };
  if (ok) { p.box = Math.min(p.box + 1, BOX_MINUTES.length - 1); p.right++; quiz.right++; }
  else {
    p.box = 0; p.wrong++; quiz.wrongIds.add(card.id);
    // Ask a missed card again later in this session (max 10 extra questions).
    if (quiz.queue.length < SESSION_LEN + 10) quiz.queue.splice(Math.min(quiz.i + 3, quiz.queue.length), 0, card);
  }
  p.due = Date.now() + BOX_MINUTES[p.box] * 60000;
  progress[card.id] = p; saveProgress();

  const fb = document.getElementById("feedback");
  fb.innerHTML = `<div class="fb ${ok ? "ok" : "bad"}">${ok ? "Helyes!" : `Hibás. <b>${esc(card.kana)}</b> = <b>${esc(card.romaji)}</b>`}</div>
    <button class="big primary" id="next">Tovább ▶</button>`;
  document.getElementById("next").onclick = () => { quiz.i++; nextQuestion(); };
  const step = quiz.i;
  if (ok) setTimeout(() => { if (quiz && quiz.i === step && document.getElementById("next")) { quiz.i++; nextQuestion(); } }, 900);
}

function renderSummary() {
  const total = quiz.queue.length;
  const missed = CARDS.filter(c => quiz.wrongIds.has(c.id));
  $app.innerHTML = `
    <header><h2>Kész!</h2></header>
    <section class="card result"><b>${quiz.right}</b> / ${total} helyes</section>
    ${missed.length ? `<h4>Ezeket gyakorold még:</h4><div class="grid">${missed.map(c =>
      `<button class="cell" data-say="${esc(c.kana)}"><span class="k">${esc(c.kana)}</span><span class="r">${esc(c.romaji)}</span></button>`).join("")}</div>` : `<p class="hint">Nem hibáztál. Szép munka!</p>`}
    <button class="big primary" id="again">Újra ▶</button>
    <button class="big" id="home">Főoldal</button>`;
  $app.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say));
  document.getElementById("again").onclick = startQuiz;
  document.getElementById("home").onclick = renderHome;
}

// ---------- start ----------
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
renderHome();
