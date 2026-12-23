(function () {
"use strict";
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const params = new URLSearchParams(location.search);
const BROKERS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt", "wss://test.mosquitto.org:8081"];
const OVERRIDE = params.get("broker");
const PREFIX = "kigericht-rg7/";
const C = window.CONTENT;
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function toast(t, ms) { const el = document.getElementById("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), ms || 2500); }
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

function connect(idx) {
  return new Promise((res, rej) => {
    const url = OVERRIDE || BROKERS[idx];
    const c = mqtt.connect(url, { clientId: "kg_" + Math.random().toString(16).slice(2, 12), clean: true, connectTimeout: 7000, reconnectPeriod: 2000, keepalive: 30 });
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; c.end(true); rej(new Error("timeout")); } }, 9000);
    c.once("connect", () => { if (!done) { done = true; clearTimeout(t); res(c); } });
    c.on("error", () => {});
  });
}

// Stimmen pro Spieler: verstellte Browserstimmen
const VOICES = [
  { id: "normal", label: "Ganz normal", pitch: 1, rate: 1, v: 0 },
  { id: "bass", label: "Bass-Boss", pitch: 0.3, rate: 0.85, v: 1 },
  { id: "maus", label: "Mickymaus", pitch: 2, rate: 1.3, v: 0 },
  { id: "opa", label: "Opa Hans", pitch: 0.6, rate: 0.7, v: 2 },
  { id: "hektik", label: "Hektiker auf Koffein", pitch: 1.4, rate: 1.7, v: 1 },
  { id: "schnarch", label: "Schnarchnase", pitch: 0.8, rate: 0.6, v: 0 },
  { id: "diva", label: "Drama-Diva", pitch: 1.7, rate: 0.9, v: 2 },
  { id: "roboter", label: "Roboter", pitch: 0.1, rate: 1.1, v: 3 }
];
const voiceOf = id => VOICES.find(x => x.id === id) || VOICES[0];
// Figur im Gerichtssaal: Selfie als Kopf auf gezeichnetem Körper
function figHTML(p, role, extra) {
  const ph = p && p.photo ? `<img src="${esc(p.photo)}" alt="">` : `<span>${esc((p && p.name || "?").slice(0, 1).toUpperCase())}</span>`;
  const body = role === "def"
    ? `<path d="M10 90 Q12 40 50 34 Q88 40 90 90Z" fill="#f07a1a"/><path d="M14 58h72M12 72h76M12 86h76" stroke="#1c0306" stroke-width="5" opacity=".75"/><path d="M38 36 L50 52 L62 36" fill="#e06810" stroke="#1c0306" stroke-width="2"/>`
    : `<path d="M10 90 Q12 40 50 34 Q88 40 90 90Z" fill="#1d1a24"/><path d="M38 36 L50 62 L62 36Z" fill="#fff"/><path d="M47 42 L53 42 L55 64 L50 70 L45 64Z" fill="${["#c8102e", "#ffd400", "#1f6feb", "#2ea043"][(p && p.name || "").length % 4]}"/><path d="M38 36 L30 90 M62 36 L70 90" stroke="#0c0a10" stroke-width="3"/>`;
  return `<div class="fig ${role || ""} ${extra || ""}" data-pid="${esc(p && p.pid)}"><div class="bub"></div><div class="fhead">${ph}</div><svg class="fbody" viewBox="0 30 100 60" aria-hidden="true">${body}</svg><div class="fnm">${esc(p && p.name)}</div></div>`;
}
window.figHTML = figHTML;
function mugHTML(p, cls) {
  const ph = p && p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc((p && p.name || "?").slice(0, 1).toUpperCase());
  return `<div class="mug ${cls || ""}" data-pid="${esc(p && p.pid)}"><div class="ph">${ph}</div><div class="nm">${esc(p && p.name)}</div>${p && p.score != null && cls !== "big" ? `<div class="sc">${p.score} Pkt</div>` : ""}</div>`;
}

if (params.has("r")) phoneMain(); else hostMain();

/* =====================================================================
   HOST (Fernseher / Laptop)
   ===================================================================== */
function hostMain() {
  let S = load("kig_host2", null);
  let client = null, skipFn = null, live = null, liveTimer = null, voice = null;
  const persist = () => { if (!hostDead) save("kig_host2", S); };

  function newState() {
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    let code = ""; for (let i = 0; i < 4; i++) code += L[Math.floor(Math.random() * L.length)];
    return { code, b: 0, phase: "lobby", round: 0, total: 2, qrounds: 2, players: {}, order: [], rd: null, usedCases: [], defOrder: [], hate: null, love: null, charges: [], history: [], voice: true, voiceName: "", lastPts: {}, final: null, mode: "witz" };
  }
  if (!S || !S.code) S = newState();
  if (!S.mode) S.mode = "witz";
  AI.setStyle(S.mode);
  // Modus wird beim Spielstart festgeschrieben und gilt bis zum Finale
  const K = () => (S.round > 0 && S.gameMode ? S.gameMode : S.mode) === "krimi";
  const HOST_ID = Math.random().toString(36).slice(2, 10);
  let hostDead = false;
  function killHost(why) {
    if (hostDead) return; hostDead = true;
    try { if (client) client.end(true); } catch (e) {}
    try { speechSynthesis.cancel(); } catch (e) {}
    document.body.innerHTML = `<div class="setup" style="margin-top:12vh;text-align:center"><h1>Dieses Fenster ist pausiert</h1><p>${esc(why)}</p><p class="small">Damit sich zwei Fenster nicht gegenseitig das Spiel zerschießen, läuft der Gerichtssaal nur in einem Fenster.</p><button onclick="location.reload()">Hier weiterspielen</button></div>`;
  }
  // Nur ein Gerichtssaal pro Browser: neues Fenster pausiert alte
  let bc = null;
  try { bc = new BroadcastChannel("kig-host"); bc.onmessage = e => { if (e.data && e.data.t === "claim" && e.data.id !== HOST_ID) killHost("Der Gerichtssaal wurde in einem anderen Fenster oder Tab geöffnet."); }; } catch (e) {}

  /* ---------- Ton & Stimme ---------- */
  let ac = null;
  const actx = () => { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; };
  function noise(c, sec) { const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function gavel(n) {
    try {
      const c = actx(); n = n || 3;
      for (let i = 0; i < n; i++) {
        const t = c.currentTime + i * 0.32;
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
        g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.3);
        const s = c.createBufferSource(); s.buffer = noise(c, 0.06);
        const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2200;
        const g2 = c.createGain(); g2.gain.setValueAtTime(0.9, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        s.connect(f).connect(g2).connect(c.destination); s.start(t);
      }
      const j = document.querySelector(".judge"); if (j) { j.classList.remove("bang"); void j.offsetWidth; j.classList.add("bang"); }
    } catch (e) {}
  }
  function chord(freqs, dur, type, vol) {
    try {
      const c = actx(), t = c.currentTime;
      const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2500, t + dur * 0.4);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      f.connect(g).connect(c.destination);
      freqs.forEach(fr => { const o = c.createOscillator(); o.type = type || "sawtooth"; o.frequency.value = fr; o.detune.value = Math.random() * 12 - 6; o.connect(f); o.start(t); o.stop(t + dur); });
    } catch (e) {}
  }
  const sting = () => chord([110, 130.8, 155.6, 220], 2.2, "sawtooth", 0.22);
  function seq(notes, step, type) { try { const c = actx(); notes.forEach((fr, i) => { const t = c.currentTime + i * step; const o = c.createOscillator(), g = c.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(fr, t); if (type === "sawtooth") o.frequency.linearRampToValueAtTime(fr * 0.94, t + step); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + step * 0.95); o.connect(g).connect(c.destination); o.start(t); o.stop(t + step); }); } catch (e) {} }
  const fanfare = () => seq([523, 659, 784, 1047, 784, 1047], 0.13, "square");
  const wahwah = () => seq([392, 370, 349, 262], 0.45, "sawtooth");
  const blip = () => seq([880], 0.08, "sine");
  let roll = null;
  // Leiser Herzschlag während der Richter nachdenkt (ersetzt den Trommelwirbel)
  function drumroll(on) {
    if (!on) { clearInterval(roll); roll = null; return; }
    if (roll) return;
    const beat = () => { try { const c = actx(); [0, 0.22].forEach((d, i) => { const t = c.currentTime + d; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(i ? 55 : 65, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.18); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i ? 0.25 : 0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.3); }); } catch (e) {} };
    beat(); roll = setInterval(beat, 1100);
  }

  function pickVoice() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang));
    voice = vs.find(v => v.name === S.voiceName) || vs.find(v => /Markus|Yannick|Viktor|Martin|Conrad|Killian|Reed|Eddy/i.test(v.name)) || vs.find(v => /Google/i.test(v.name)) || vs[0] || null;
  }
  if (window.speechSynthesis) { speechSynthesis.onvoiceschanged = () => { pickVoice(); const vs = document.getElementById("voicesel"); if (vs && vs.options.length < 3) setupScreen(); }; pickVoice(); }
  const readMs = t => Math.max(2500, String(t).length * 62);
  function setTalking(on) { const j = document.querySelector(".judge"); if (j) j.classList.toggle("talking", on); }
  function setAngry(on) { const j = document.querySelector(".judge"); if (j) j.classList.toggle("angry", on); }

  function wait(ms) {
    return new Promise(r => { let t; const done = () => { clearTimeout(t); if (skipFn === done) skipFn = null; r(); }; t = setTimeout(done, ms); skipFn = done; });
  }
  function speak(text, who) {
    text = String(text || "").replace(/[*_#"„“]/g, "");
    const pv = who ? voiceOf(P(who).voice) : null;
    const talk = on => { if (who) { document.querySelectorAll(`.fig[data-pid="${CSS.escape(who)}"]`).forEach(f => { f.classList.toggle("talk", on); const b = f.querySelector(".bub"); if (b) { b.textContent = on ? text : ""; b.classList.toggle("on", on); } }); } else setTalking(on); };
    if (!S.voice || !window.speechSynthesis) { talk(true); return wait(readMs(text)).then(() => talk(false)); }
    return new Promise(res => {
      speechSynthesis.cancel();
      const parts = chunkText(text);
      const ka = setInterval(() => { try { if (speechSynthesis.speaking && !speechSynthesis.paused) { speechSynthesis.pause(); speechSynthesis.resume(); } } catch (e) {} }, 9000);
      let i = 0, finished = false, safety;
      const fin = () => { if (finished) return; finished = true; clearTimeout(safety); clearInterval(ka); try { speechSynthesis.cancel(); } catch (e) {} talk(false); if (skipFn === fin) skipFn = null; res(); };
      skipFn = fin;
      safety = setTimeout(fin, readMs(text) * 2.2 + 10000);
      talk(true);
      const dv = window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)) : [];
      const pvoice = pv ? (dv[pv.v % Math.max(1, dv.length)] || voice) : voice;
      const next = () => {
        if (finished) return;
        if (i >= parts.length) return fin();
        const p = parts[i++].trim(); if (!p) return next();
        const u = new SpeechSynthesisUtterance(p);
        u.lang = "de-DE"; if (pvoice) u.voice = pvoice; u.rate = pv ? pv.rate : 1.02; u.pitch = pv ? pv.pitch : 0.8;
        u.onend = () => setTimeout(next, 120); u.onerror = () => setTimeout(next, 50);
        speechSynthesis.speak(u);
      };
      next();
    });
  }
  function skip() { if (skipFn) skipFn(); }
  // Lange Texte (v. a. diktierte ohne Punkt) in kurze Stücke teilen, sonst bricht Chrome die Sprachausgabe ab
  function chunkText(text) {
    const out = [];
    (text.match(/[^.!?]+[.!?]*/g) || [text]).forEach(sen => {
      sen = sen.trim(); if (!sen) return;
      while (sen.length > 160) {
        let cut = Math.max(sen.lastIndexOf(",", 160), sen.lastIndexOf(" ", 160));
        if (cut < 60) cut = 160;
        out.push(sen.slice(0, cut + 1)); sen = sen.slice(cut + 1).trim();
      }
      if (sen) out.push(sen);
    });
    return out.length ? out : [text];
  }

  /* ---------- Netzwerk ---------- */
  const T = () => PREFIX + S.code;
  function publicState() {
    const rd = S.rd || {};
    const c = rd.c || {};
    const o = {
      v: 2, phase: S.phase, round: S.round, total: S.total, code: S.code,
      players: S.order.map(pid => ({ pid, name: S.players[pid].name, score: S.players[pid].score })),
      defs: rd.def ? [rd.def] : [], fall: c.fall || "", para: c.para || "", indizien: c.indizien || [], neu: rd.newClue || "",
      qopts: rd.qopts || [], qround: rd.qround || 0, qsent: Object.keys(rd.qs || {}), qlist: (rd.qlist || []).map(x => ({ name: x.name, text: x.text })), qidx: rd.qidx || 0,
      stmtDone: !!rd.stmt, replyDone: !!rd.reply, polled: Object.keys(rd.polls || {}), jurors: rd.def ? S.order.filter(p => p !== rd.def) : [],
      voted: Object.keys(rd.votes || {}),
      left: live && live.end ? Math.max(0, live.end - Date.now()) : 0,
      lastPts: S.lastPts || {}, step: stepOf(S.phase), turn: turnInfo(), kicked: S.kicked || [],
      objs: Object.keys(rd.objs || {}), bribes: Object.keys(rd.bribes || {}),
      krimi: K(), titel: c.titel || "", jahr: c.jahr || "", ort: c.ort || "",
      kopts: []
    };
    if (rd.result && ["verdict", "truth", "scores"].includes(S.phase)) o.result = { convicted: rd.result.convicted, strafe: rd.result.strafe };
    if (rd.result && ["truth", "scores"].includes(S.phase)) { o.result.truth = rd.guilty; o.result.insider = rd.insider; o.result.punished = rd.result.punished; if (rd.krimi) { o.result.urteil = c.urteil; } }
    if (S.phase === "final" && S.final) o.final = S.final;
    return o;
  }
  let pubT = null;
  function broadcast() { if (hostDead) return; renderBoard(); clearTimeout(pubT); pubT = setTimeout(() => { if (hostDead) return; if (client) client.publish(T() + "/state", JSON.stringify(publicState()), { qos: 1, retain: true }); persist(); }, 60); }
  function sendPrivate(pid, data) { if (client) client.publish(T() + "/p/" + pid, JSON.stringify(data), { qos: 1, retain: true }); }

  function onMsg(topic, buf) {
    let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
    if (!m || typeof m.pid !== "string") return;
    const pid = m.pid.slice(0, 40);
    const rd = S.rd;
    if (m.t === "join") {
      const name = String(m.name || "").trim().slice(0, 16) || "Namenlos";
      const photo = typeof m.photo === "string" && m.photo.startsWith("data:image/") && m.photo.length < 120000 ? m.photo : "";
      const p = S.players[pid];
      if ((S.kicked || []).includes(pid)) { if (!m.fresh) return; S.kicked = S.kicked.filter(x => x !== pid); }
      const vid = VOICES.some(x => x.id === m.voice) ? m.voice : "normal";
      if (p) { p.name = name; if (photo) p.photo = photo; p.voice = vid; }
      else { if (S.order.length >= 12) return; S.players[pid] = { pid, name, photo, score: 0, voice: vid }; S.order.push(pid); blip(); }
      refreshStage(); broadcast();
      if (rd && rd.roles && rd.roles[pid]) sendPrivate(pid, rd.roles[pid]);
    } else if (m.t === "stmt" && S.phase === "statement" && rd && m.round === S.round && rd.def === pid && !rd.stmt) {
      rd.stmt = String(m.text || "").trim().slice(0, 600) || "...";
      blip(); broadcast();
    } else if (m.t === "q" && S.phase === "questions" && rd && m.round === S.round && rd.def !== pid && S.players[pid] && m.qround === rd.qround) {
      rd.qs[pid] = String(m.text || "").trim().slice(0, 240) || "...";
      blip(); updateLive(); broadcast();
    } else if (m.t === "reply" && S.phase === "reply" && rd && m.round === S.round && rd.def === pid && !rd.reply && m.qround === rd.qround && m.qidx === rd.qidx) {
      rd.reply = String(m.text || "").trim().slice(0, 600) || "...";
      blip(); broadcast();
    } else if (m.t === "poll" && S.phase === "poll" && rd && m.round === S.round && rd.def !== pid && ["g", "f", "w"].includes(m.c) && m.qround === rd.qround) {
      rd.polls[pid] = m.c; blip(); updateLive(); broadcast();
    } else if (m.t === "vote" && S.phase === "vote" && rd && m.round === S.round && S.players[pid]) {
      rd.votes[pid] = { g: typeof m.g === "boolean" ? m.g : null, ins: typeof m.ins === "string" ? m.ins : null, o: Number.isInteger(m.o) && m.o >= 0 && m.o < 4 ? m.o : null, why: String(m.why || "").trim().slice(0, 140) };
      blip(); updateLive(); broadcast();
    } else if (m.t === "obj" && rd && m.round === S.round && S.players[pid] && ["statement", "questions", "reply", "poll"].includes(S.phase) && !(rd.objs || {})[pid]) {
      rd.objs = rd.objs || {}; rd.objs[pid] = 1; objection(pid); broadcast();
    } else if (m.t === "bribe" && rd && m.round === S.round && S.players[pid] && S.phase === "vote" && !(rd.bribes || {})[pid]) {
      rd.bribes = rd.bribes || {}; rd.bribes[pid] = 1; blip(); broadcast();
    } else if (m.t === "hello") {
      broadcast();
      if (rd && rd.roles && rd.roles[pid]) sendPrivate(pid, rd.roles[pid]);
    }
  }

  async function connectAny() {
    for (let i = 0; i < BROKERS.length; i++) {
      const idx = (S.b + i) % BROKERS.length;
      try { const c = await connect(idx); S.b = idx; return c; } catch (e) { if (OVERRIDE) break; }
    }
    throw new Error("Kein Server erreichbar");
  }

  /* ---------- Setup-Bildschirm ---------- */
  function setupScreen() {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)) : [];
    const running = S.phase !== "lobby" && S.order.length;
    document.body.style.backgroundImage = `linear-gradient(rgba(25,2,8,.55),rgba(25,2,8,.85)), url("img/intro.jpg"), radial-gradient(ellipse at 50% -10%,#a3172b 0%,#6b0f1c 35%,#3d0710 70%,#1c0306 100%)`;
    document.body.style.backgroundSize = "cover";
    app.innerHTML = `<div class="setup">
      <h1 style="font-size:56px">Richter Gnadenlos</h1>
      <div class="small">Die KI-Gerichtsshow. Diese Seite gehört auf den Fernseher. Die Handys scannen gleich den QR-Code.</div>
      <div class="row"><b>Was wollt ihr spielen?</b>
        <div class="modepick" role="radiogroup" aria-label="Spielmodus">
          <button class="mcard" data-mode="witz" role="radio"><b>Witz-Modus</b><span>Erfundene, derbe Fälle. Einer ist heimlich schuldig oder unschuldig, ein Insider weiß es. Schwarzer Humor.</span></button>
          <button class="mcard" data-mode="krimi" role="radio"><b>Krimi-Modus</b><span>Echte, skurrile Fälle. Einer spielt den echten Angeklagten. Am Ende tippt ihr das echte Urteil. Ernster Ton.</span></button>
        </div>
        <div class="small" id="modehint"></div></div>
      <div class="row"><label for="aimode">KI-Richter</label>
        <select id="aimode">
          <option value="puter">Claude über Puter (kostenlos, einmal anmelden)</option>
          <option value="key">Claude mit eigenem Anthropic-API-Key</option>
          <option value="off">Ohne KI (eingebauter Notfall-Richter)</option>
        </select></div>
      <div class="row" id="keyrow"><label for="apikey">Anthropic-API-Key</label><input id="apikey" type="password" autocomplete="off" placeholder="sk-ant-..."></div>
      <div class="row"><button id="aitest" class="ghost">KI testen</button><div id="aires" class="small"></div></div>
      <div class="row"><label for="voicesel">Stimme des Richters</label>
        <select id="voicesel"><option value="">Automatisch</option>${vs.map(v => `<option ${v.name === S.voiceName ? "selected" : ""}>${esc(v.name)}</option>`).join("")}<option value="__off">Stumm (nur Text)</option></select>
        <button id="voicetest" class="ghost">Stimme anhören</button></div>
      <div class="row"><label for="rounds">Runden</label><select id="rounds">${[1, 2, 3, 4, 5].map(n => `<option ${n === S.total ? "selected" : ""}>${n}</option>`).join("")}</select><div class="small">Jede Runde hat einen neuen Angeklagten. Ein Fall dauert etwa 8 bis 10 Minuten.</div></div>
      <div class="row"><label for="qr">Fragerunden pro Fall (maximal)</label><select id="qr">${[1, 2, 3].map(n => `<option ${n === (S.qrounds || 2) ? "selected" : ""}>${n}</option>`).join("")}</select><div class="small">Sind sich die Geschworenen früher einig, geht es direkt zum Urteil.</div></div>
      <button id="open" style="font-size:22px;min-height:64px">${running ? "Spiel fortsetzen" : "Gerichtssaal öffnen"}</button>
      ${running ? `<button id="reset" class="ghost">Neues Spiel (alles löschen)</button>` : ""}
      ${Object.keys(load("kig_liga", {})).length ? `<button id="ligareset" class="ghost">Weihnachts-Liga zurücksetzen</button>` : ""}
    </div>`;
    if (AI.mode === "puter") AI.loadPuter().catch(() => {});
    const mode = document.getElementById("aimode"), keyrow = document.getElementById("keyrow");
    mode.value = AI.mode; document.getElementById("apikey").value = AI.key;
    const sync = () => { keyrow.style.display = mode.value === "key" ? "" : "none"; };
    sync();
    mode.onchange = () => { AI.setMode(mode.value); sync(); if (mode.value === "puter") AI.loadPuter().catch(() => {}); };
    document.getElementById("apikey").oninput = e => AI.setKey(e.target.value);
    document.getElementById("aitest").onclick = async () => {
      const r = document.getElementById("aires"); r.textContent = "Frage den Richter…";
      try { const s = await AI.test(); r.textContent = "Läuft: " + s; } catch (e) { r.textContent = "Fehler: " + e.message + ". Das Spiel läuft trotzdem mit dem Notfall-Richter."; }
    };
    const vsel = document.getElementById("voicesel");
    if (!S.voice) vsel.value = "__off";
    vsel.onchange = () => { if (vsel.value === "__off") S.voice = false; else { S.voice = true; S.voiceName = vsel.value; pickVoice(); } persist(); };
    document.getElementById("voicetest").onclick = () => { actx(); gavel(2); speak("Ruhe im Saal! Ihr seid alle schuldig."); };
    document.getElementById("rounds").onchange = e => { S.total = +e.target.value; persist(); };
    document.getElementById("qr").onchange = e => { S.qrounds = +e.target.value; persist(); };
    const syncMode = () => {
      document.querySelectorAll(".mcard").forEach(b => { const on = b.dataset.mode === S.mode; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      const h = document.getElementById("modehint");
      if (h) h.textContent = running && S.gameMode && S.gameMode !== S.mode ? "Achtung: Das laufende Spiel war im anderen Modus. Mit diesem Modus startet ein neues Spiel, die Spieler bleiben." : "Der Modus gilt für das ganze Spiel bis zum Finale.";
    };
    document.querySelectorAll(".mcard").forEach(b => b.onclick = () => { S.mode = b.dataset.mode; AI.setStyle(S.mode); persist(); syncMode(); });
    syncMode();
    const lr = document.getElementById("ligareset");
    if (lr) lr.onclick = () => { if (lr.dataset.sure) { save("kig_liga", {}); lr.remove(); toast("Liga gelöscht."); } else { lr.dataset.sure = "1"; lr.textContent = "Wirklich? Nochmal klicken."; } };
    const rs = document.getElementById("reset");
    if (rs) rs.onclick = () => { const m = S.mode; S = newState(); S.mode = m; persist(); setupScreen(); };
    document.getElementById("open").onclick = async () => {
      actx();
      if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }
      if (AI.mode === "puter") AI.loadPuter().catch(() => {});
      const btn = document.getElementById("open"); btn.disabled = true; btn.textContent = "Verbinde…";
      if (running && S.gameMode && S.gameMode !== S.mode) { S.round = 0; S.rd = null; S.final = null; S.lastPts = {}; S.gameMode = null; S.order.forEach(p => S.players[p].score = 0); }
      if (bc) bc.postMessage({ t: "claim", id: HOST_ID });
      try {
        client = await connectAny();
      } catch (e) { btn.disabled = false; btn.textContent = "Nochmal versuchen"; toast("Keine Verbindung zum Nachrichtendienst. Internet prüfen.", 5000); return; }
      client.subscribe([T() + "/in", T() + "/host"], { qos: 1 });
      client.on("message", (topic, buf) => {
        if (topic.endsWith("/host")) { try { const m = JSON.parse(buf.toString()); if (m.id && m.id !== HOST_ID && m.at > hostAt) killHost("Ein anderes Gerät hat diesen Gerichtssaal übernommen."); } catch (e) {} return; }
        onMsg(topic, buf);
      });
      const hostAt = Date.now();
      client.publish(T() + "/host", JSON.stringify({ id: HOST_ID, at: hostAt }), { qos: 1, retain: true });
      client.on("connect", () => { client.subscribe([T() + "/in", T() + "/host"], { qos: 1 }); broadcast(); });
      buildTV(); ["saal", "anklage", "anklagebank", "geschworene", "beweis", "beratung", "schuldig", "freispruch", "wahrheit", "finale"].forEach(n => { const im = new Image(); im.onload = () => imgOk[n] = true; im.onerror = () => imgOk[n] = false; im.src = `img/${n}.jpg`; });
      if (running) { S.round = Math.max(0, (S.rd ? S.rd.r : S.round) - 1); S.phase = "lobby"; }
      S.phase = "lobby"; refreshStage(); broadcast();
    };
  }

  /* ---------- TV-Gerüst ---------- */
  const JUDGE = `<svg viewBox="0 0 400 520" aria-label="Richter Gnadenlos">
    <defs><radialGradient id="sk" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffdcbf"/><stop offset="1" stop-color="#e09a70"/></radialGradient></defs>
    <path d="M60 520 L92 335 Q200 292 308 335 L340 520 Z" fill="#141014"/>
    <path d="M200 330 L200 520" stroke="#2a2228" stroke-width="3"/>
    <g fill="#f4f0e6" stroke="#cfc6b4" stroke-width="3">${[150, 185, 220, 255, 290, 325].map((y, i) => `<circle cx="${100 - (i % 2) * 8}" cy="${y}" r="24"/><circle cx="${300 + (i % 2) * 8}" cy="${y}" r="24"/>`).join("")}</g>
    <path d="M168 312 L200 372 L232 312 Z" fill="#fff"/><rect x="186" y="330" width="28" height="62" rx="4" fill="#fff"/><path d="M186 362 h28" stroke="#ddd" stroke-width="3"/>
    <ellipse class="face" cx="200" cy="205" rx="88" ry="102" fill="url(#sk)"/>
    <g fill="#f4f0e6" stroke="#cfc6b4" stroke-width="3">${[118, 146, 174, 200, 226, 254, 282].map((x, i) => `<circle cx="${x}" cy="${118 - Math.sin(i / 6 * Math.PI) * 22}" r="26"/>`).join("")}<circle cx="114" cy="150" r="22"/><circle cx="286" cy="150" r="22"/></g>
    <circle cx="150" cy="238" r="16" fill="#ff5a6a" opacity=".35"/><circle cx="250" cy="238" r="16" fill="#ff5a6a" opacity=".35"/>
    <g class="eye"><ellipse cx="166" cy="198" rx="17" ry="13" fill="#fff"/><circle class="pupil" cx="169" cy="200" r="7.5" fill="#1c0306"/></g>
    <g class="eye"><ellipse cx="234" cy="198" rx="17" ry="13" fill="#fff"/><circle class="pupil" cx="231" cy="200" r="7.5" fill="#1c0306"/></g>
    <path d="M146 206 q20 14 40 0 M214 206 q20 14 40 0" fill="none" stroke="#222" stroke-width="3"/>
    <path d="M186 206 h28" stroke="#222" stroke-width="3"/>
    <rect class="brow l" x="146" y="170" width="42" height="10" rx="5" fill="#6b5a48"/>
    <rect class="brow r" x="212" y="170" width="42" height="10" rx="5" fill="#6b5a48"/>
    <path d="M200 205 q-14 30 -4 36 q6 4 14 0" fill="none" stroke="#b86a48" stroke-width="4" stroke-linecap="round"/>
    <path d="M246 168 l18 52 M250 182 l10 -4 M254 196 l10 -4 M258 210 l10 -4" stroke="#8a2a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M140 262 q60 50 120 0 q-10 40 -60 44 q-50 -4 -60 -44z" fill="#3a2a22" opacity=".18"/>
    <ellipse class="mouth" cx="200" cy="268" rx="28" ry="11" fill="#5a0a14"/>
    <g class="cigar"><rect x="214" y="262" width="58" height="11" rx="4" fill="#6b3a1a" transform="rotate(12 214 268)"/><rect x="266" y="272" width="8" height="11" rx="2" fill="#ff5a1a" transform="rotate(12 214 268)"/>
      <circle class="smoke" cx="276" cy="270" r="7" fill="#ddd"/><circle class="smoke s2" cx="276" cy="270" r="7" fill="#ddd"/><circle class="smoke s3" cx="276" cy="270" r="7" fill="#ddd"/></g>
    <g class="gavel"><rect x="318" y="300" width="14" height="120" rx="6" fill="#8a5326" transform="rotate(-25 325 400)"/>
      <rect x="282" y="270" width="96" height="44" rx="10" fill="#5a3010" stroke="#3a1c08" stroke-width="3" transform="rotate(-25 325 400)"/>
      <circle cx="330" cy="405" r="22" fill="#ffd2b0"/></g>
  </svg>`;
  function buildTV() {
    document.body.style.backgroundImage = ""; document.body.style.backgroundSize = "";
    app.innerHTML = `<div class="tv">
      <div class="topbar"><span id="rnum">Richter Gnadenlos</span><span id="rinfo"></span><span>Code <span class="code">${esc(S.code)}</span></span></div>
      <div class="bench"><div class="liveboard" id="lb"></div><div class="judge">${JUDGE}</div><div class="desk"><div class="plate">RICHTER GNADENLOS</div></div></div>
      <div class="stage" id="stage"></div>
    </div>
    <div class="ctrl"><button id="bskip">Weiter</button><button id="bsnd">${S.voice ? "Stimme an" : "Stimme aus"}</button><button id="bfs">Vollbild</button></div>`;
    document.getElementById("bskip").onclick = skip;
    fitObs = null; watchStage();
    document.getElementById("bsnd").onclick = e => { S.voice = !S.voice; e.target.textContent = S.voice ? "Stimme an" : "Stimme aus"; if (!S.voice) speechSynthesis.cancel(); persist(); };
    document.getElementById("bfs").onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
  }
  document.addEventListener("keydown", e => { if (!document.getElementById("stage")) return; if (["Space", "Enter", "ArrowRight"].includes(e.code)) { if (document.activeElement && document.activeElement.tagName === "BUTTON" && e.code !== "ArrowRight") return; e.preventDefault(); skip(); } });

  const stage = () => document.getElementById("stage");
  // Inhalt automatisch verkleinern, bis alles auf den Bildschirm passt
  function fitStage() {
    const st = stage(); if (!st) return;
    st.style.zoom = 1;
    let z = 1;
    while (st.scrollHeight > st.clientHeight + 2 && z > 0.5) { z -= 0.05; st.style.zoom = z; }
  }
  let fitObs = null;
  function watchStage() {
    const st = stage(); if (!st || fitObs) return;
    let fitT = null;
    fitObs = new MutationObserver(() => { requestAnimationFrame(fitStage); clearTimeout(fitT); fitT = setTimeout(fitStage, 1400); });
    fitObs.observe(st, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", fitStage);
  }
  const P = pid => S.players[pid] || { pid, name: "?", score: 0 };
  // Punktetabelle, immer sichtbar links oben
  function renderBoard() {
    const el = document.getElementById("lb"); if (!el) return;
    if (!S.round || S.phase === "lobby") {
      const liga = Object.entries(load("kig_liga", {})).sort((a, b) => b[1].pts - a[1].pts).slice(0, 8);
      el.innerHTML = liga.length ? `<div class="lbh">Weihnachts-Liga</div>${liga.map(([n, x], i) => `<div class="lbr"><span>${i + 1}. ${esc(n)}</span><b>${x.pts}</b></div>`).join("")}` : "";
      el.style.display = liga.length ? "" : "none"; return;
    }
    el.style.display = "";
    const sorted = S.order.slice().sort((a, b) => P(b).score - P(a).score);
    el.innerHTML = `<div class="lbh">Punkte · Fall ${S.round}/${S.total}</div>` + sorted.map((p, i) => `<div class="lbr${i === 0 && P(p).score > 0 ? " top" : ""}"><span>${i + 1}. ${esc(P(p).name)}</span><b>${P(p).score}${S.lastPts && S.lastPts[p] && ["truth", "scores"].includes(S.phase) ? `<small> +${S.lastPts[p]}</small>` : ""}</b></div>`).join("");
  }
  const names = pids => pids.map(p => P(p).name).join(" und ");
  function joinURL() { return location.origin + location.pathname + "?r=" + S.code + "&b=" + S.b + (OVERRIDE ? "&broker=" + encodeURIComponent(OVERRIDE) : ""); }

  function refreshStage() {
    const st = stage(); if (!st) return;
    renderSteps();
    if (S.phase === "lobby") {
      document.body.classList.add("host", "inlobby");
      setBg("saal");
      let qr = "";
      try { const q = qrcode(0, "M"); q.addData(joinURL()); q.make(); qr = `<img src="${q.createDataURL(8, 0)}" alt="QR-Code">`; } catch (e) { qr = "QR fehlt"; }
      const n = S.order.length;
      const shortUrl = (location.host + location.pathname).replace(/\/$/, "");
      st.innerHTML = `<div class="lobby2">
        <div class="qrcard"><div class="qrlabel">Scannen &amp; einchecken</div><div class="qr">${qr}</div>
          <div class="qrfoot"><span>${esc(shortUrl)}</span><span>Raum <b>${esc(S.code)}</b></span></div></div>
        <div class="lobbyside">
          <div class="modebadge">${K() ? "Krimi-Modus · echte Fälle" : "Witz-Modus · erfundene Fälle"}</div>
          <h1 class="lobbyh">Handy raus.<br><span>QR scannen.</span></h1>
          <div class="lobbycount">${n ? `${n} ${n === 1 ? "Person" : "Personen"} im Saal` : "Noch niemand da. Feiglinge."}</div>
          <div class="lineup">${S.order.map(pid => `<div class="kick">${mugHTML(P(pid))}<button class="kx" title="Entfernen" aria-label="${esc(P(pid).name)} entfernen" data-kick="${esc(pid)}">×</button></div>`).join("")}</div>
          <div class="lobbyact"><button id="bstart" ${n < 3 ? "disabled" : ""}>Verhandlung starten</button>
            <span class="small">${n < 3 ? `Noch ${3 - n} ${3 - n === 1 ? "Person" : "Personen"} bis zum Start` : "Alle da? Dann los."}</span>
            <button id="bbot" class="linkbtn">+ Testspieler</button></div>
        </div></div>`;
      document.getElementById("bstart").onclick = () => runGame();
      const old = document.getElementById("bstart2"); if (old) old.remove();
      document.getElementById("bbot").onclick = addBot;
      st.querySelectorAll("[data-kick]").forEach(b => b.onclick = () => { const pid = b.dataset.kick; delete S.players[pid]; S.order = S.order.filter(p => p !== pid); S.kicked = (S.kicked || []).concat(pid); refreshStage(); broadcast(); });
    }
  }


  function addBot() {
    const nm = rnd(["Kevin", "Dennis", "Marco", "Sascha", "Timo", "Jens", "Basti", "Olli"]) + " (Bot)";
    const pid = "bot" + Math.random().toString(36).slice(2, 7);
    S.players[pid] = { pid, name: nm, photo: "", score: 0, bot: true, voice: rnd(VOICES).id }; S.order.push(pid); refreshStage(); broadcast();
  }
  function botAct() {
    const rd = S.rd; if (!rd) return;
    const bots = S.order.filter(pid => S.players[pid].bot);
    const defBot = S.players[rd.def] && S.players[rd.def].bot;
    const later = (f) => setTimeout(() => { if (S.rd === rd) { f(); updateLive(); broadcast(); } }, 2000 + Math.random() * 4000);
    if (S.phase === "statement" && defBot) later(() => { if (!rd.stmt && S.phase === "statement") rd.stmt = "Ich war den ganzen Abend in der Küche und habe Kartoffelsalat bewacht. Fragt meine Mutter."; });
    if (S.phase === "reply" && defBot) later(() => { if (!rd.reply && S.phase === "reply") rd.reply = rnd(["Ich war zu der Zeit bei deiner Mutter.", "Euer Ehren, das war mein böser Zwilling.", "Kein Kommentar ohne meinen Anwalt."]); });
    bots.filter(p => p !== rd.def).forEach(pid => later(() => {
      if (S.phase === "questions" && !rd.qs[pid]) rd.qs[pid] = rnd(rd.qopts.length ? rd.qopts : ["Warum lügst du?"]);
      if (S.phase === "poll" && !rd.polls[pid]) rd.polls[pid] = rnd(rd.krimi ? ["g", "w"] : ["g", "f", "w"]);
      if (S.phase === "vote" && !rd.votes[pid]) rd.votes[pid] = { g: pid === rd.insider ? rd.guilty : Math.random() < 0.5, ins: null, o: Math.floor(Math.random() * 4), why: rnd(["", "Der lügt doch.", "Zu viele Details."]) };
    }));
    if (S.phase === "vote" && defBot) later(() => { if (!rd.votes[rd.def]) rd.votes[rd.def] = { g: null, ins: rd.krimi ? null : rnd(S.order.filter(p => p !== rd.def)), o: Math.floor(Math.random() * 4), why: "" }; });
  }

  const BG = { lobby: "saal", intro: "saal", call: "anklage", charge: "anklage", roles: "anklage", statement: "anklagebank", reply: "anklagebank", judge: "anklagebank",
    questions: "geschworene", hearing: "geschworene", poll: "geschworene", vote: "geschworene", evidence: "beweis", deliberate: "beratung", truth: "wahrheit", scores: "finale", final: "finale" };
  const imgOk = {};
  function setBg(name) {
    const tv = document.querySelector(".tv"); if (!tv || !name) return;
    const apply = n => tv.style.setProperty("--bgimg", `url("img/${n}.jpg")`);
    if (imgOk[name] === true) return apply(name);
    if (imgOk[name] === false) { if (name !== "saal" && imgOk.saal) apply("saal"); return; }
    const im = new Image();
    im.onload = () => { imgOk[name] = true; if (S.phase && (BG[S.phase] === name || name === S.bgNow)) apply(name); };
    im.onerror = () => { imgOk[name] = false; if (name !== "saal") setBg("saal"); };
    im.src = `img/${name}.jpg`;
  }
  const STEPS = ["Anklage", "Aussage", "Fragen", "Urteil", "Wahrheit"];
  function stepOf(ph) {
    if (["call", "charge", "roles"].includes(ph)) return 0;
    if (ph === "statement" || (ph === "judge" && !(S.rd && S.rd.qround))) return 1;
    if (["questions", "reply", "hearing", "poll", "evidence", "judge"].includes(ph)) return 2;
    if (["vote", "deliberate", "verdict"].includes(ph)) return 3;
    if (["truth", "scores"].includes(ph)) return 4;
    return -1;
  }
  function turnInfo() {
    const rd = S.rd || {}; const ph = S.phase;
    const jur = rd.def ? S.order.filter(p => p !== rd.def) : [];
    if (ph === "statement" || ph === "reply") return { pids: [rd.def], text: `${P(rd.def).name} ist am Handy dran` };
    if (ph === "questions") return { pids: jur, text: "Alle Geschworenen schreiben am Handy" };
    if (ph === "poll") return { pids: jur, text: "Geschworene stimmen am Handy ab" };
    if (ph === "vote") return { pids: S.order.slice(), text: "Alle stimmen am Handy ab" };
    if (ph === "roles") return { pids: S.order.slice(), text: "Alle: heimlich aufs Handy schauen" };
    if (ph === "lobby") return { pids: [], text: "QR-Code scannen" };
    return { pids: [], text: "Alle: auf den Fernseher schauen" };
  }
  function renderSteps() {
    const el = document.getElementById("rinfo"); if (!el) return;
    const st = stepOf(S.phase), t = turnInfo();
    el.innerHTML = S.round && st >= 0 ? `<span class="steps">${STEPS.map((x, i) => `<span class="${i === st ? "on" : i < st ? "past" : ""}">${x}</span>`).join("")}</span><span class="turn">${esc(t.text)}</span>` : (S.phase === "final" ? "Finale" : "");
  }
  function setPhase(ph) { document.body.classList.toggle("inlobby", ph === "lobby"); S.phase = ph; S.bgNow = BG[ph]; setBg(BG[ph]); renderSteps(); broadcast(); }
  function startLive(sec) { live = { end: Date.now() + sec * 1000 }; }
  function updateLive() {
    const tm = document.getElementById("tmr");
    if (tm && live) { const s = Math.ceil(Math.max(0, live.end - Date.now()) / 1000); tm.textContent = s; tm.classList.toggle("low", s <= 5); }
    const rd = S.rd; if (!rd) return;
    document.querySelectorAll("#stage .jury .mug, #stage .lineup .mug, #stage .jury2 .fig").forEach(el => {
      const pid = el.dataset.pid;
      const ok = S.phase === "vote" ? !!rd.votes[pid] : S.phase === "questions" ? !!(rd.qs && rd.qs[pid]) : S.phase === "poll" ? !!(rd.polls && rd.polls[pid]) : true;
      el.classList.toggle("done", ok); el.classList.toggle("wait", !ok);
    });
  }
  function waitPhase(sec, allDone, beep) {
    allDone = allDone || (() => false);
    startLive(sec);
    return new Promise(res => {
      let fin = false;
      const done = () => { if (fin) return; fin = true; clearInterval(liveTimer); if (skipFn === done) skipFn = null; live = null; res(); };
      skipFn = done;
      let lastTick = -1;
      liveTimer = setInterval(() => {
        updateLive();
        const left = live ? live.end - Date.now() : 0;
        const s = Math.ceil(left / 1000);
        if (beep !== false && s <= 5 && s !== lastTick && s > 0) { lastTick = s; blip(); }
        if (left <= 0 || allDone()) setTimeout(done, allDone() ? 700 : 0);
      }, 250);
    });
  }
  function flash() { document.body.insertAdjacentHTML("beforeend", `<div class="flash"></div>`); setTimeout(() => { const f = document.querySelector(".flash"); if (f) f.remove(); }, 600); }

  /* ---------- Fälle (KI mit Notfall-Fallback) ---------- */
  function fillC(t, def) {
    const others = S.order.filter(p => p !== def);
    return String(t || "").replace(/\{A\}/g, P(def).name).replace(/\{B\}/g, () => others.length ? P(rnd(others)).name : "der Nachbar");
  }
  function fallbackCase(def) {
    const unused = C.faelle.filter(f => !S.usedCases.includes(f.fall));
    const f = rnd(unused.length ? unused : C.faelle);
    S.usedCases.push(f.fall);
    const o = {};
    Object.keys(f).forEach(k => o[k] = Array.isArray(f[k]) ? f[k].map(x => fillC(x, def)) : fillC(f[k], def));
    o.para = rnd(C.paragraphen); o.ai = false;
    return o;
  }
  function krimiCase(def) {
    const all = window.KRIMI || [];
    const unused = all.filter(f => !S.usedCases.includes(f.id));
    const f = rnd(unused.length ? unused : all);
    S.usedCases.push(f.id);
    const nm = P(def).name, fill = t => String(t).replace(/\{A\}/g, nm);
    const order = shuffle([0, 1, 2, 3]);
    return { krimi: true, id: f.id, titel: f.titel, jahr: f.jahr, ort: f.ort, rolle: f.rolle, fall: fill(f.vorwurf), para: f.para,
      indizien: f.indizien.slice(), fragen: f.fragen.slice(), story: f.story, schnipsel: f.schnipsel.slice(), wendung: f.wendung,
      optionen: order.map(i => f.optionen[i]), richtig: order.indexOf(0), urteil: f.urteil, nachsatz: f.nachsatz, quelle: f.quelle, ai: false,
      schuldig: f.story, unschuldig: f.unschuldig, alibi: f.alibi, beweis_schuldig: f.beweis_schuldig, beweis_unschuldig: f.beweis_unschuldig };
  }
  async function makeCase(def) {
    if (K()) return krimiCase(def);
    const ex = Object.assign({}, C.faelle[0]); ex.fragen = ex.fragen.slice(0, 3);
    try {
      const j = await AI.askJSON(`Spieler im Raum: ${S.order.map(p => P(p).name).join(", ")}.
Angeklagt ist: ${P(def).name}.
Erfinde einen NEUEN, völlig absurden Kriminalfall gegen ${P(def).name} für ein Gerichts-Partyspiel: schwarzer Humor, versaut, unter der Gürtellinie. Ob er schuldig ist, wird danach zufällig entschieden. Beide Versionen müssen also plausibel und lustig sein. Du darfst andere Spieler aus dem Raum einbauen.${mood()}
Beispiel nur für das Format, nicht kopieren: ${JSON.stringify(ex)}
Bisherige Fälle heute, nicht wiederholen: ${S.charges.join(" | ") || "keine"}
Felder:
fall: die Anklage, 1 bis 2 Sätze, max 40 Wörter
paragraph: erfundener Paragraph, z.B. § 69 Partystrafgesetzbuch
indizien: genau 3 kurze, witzige Indizien vom Tatort, je max 14 Wörter
fragen: genau 8 fiese, konkrete Fragen, die Geschworene dem Angeklagten laut stellen, je max 14 Wörter, die auf Details zielen, bei denen ein Lügner ins Schwimmen kommt
schuldig: was wirklich geschah, falls er schuldig ist, 2 bis 3 Sätze mit konkreten geheimen Details
unschuldig: was wirklich geschah, falls er unschuldig ist, wer oder was es wirklich war, 2 bis 3 Sätze
alibi: ein wahres Detail für den unschuldigen Angeklagten, 1 Satz in Du-Form
beweis_schuldig: ein neues Beweisstück, das auf Schuld deutet, 1 Satz
beweis_unschuldig: ein neues Beweisstück, das entlastet, 1 Satz`, 30000);
      const ok = j && j.fall && Array.isArray(j.indizien) && j.indizien.length >= 2 && Array.isArray(j.fragen) && j.fragen.length >= 4 && j.schuldig && j.unschuldig;
      if (!ok) throw new Error("Fall unvollständig");
      const s = (x, n) => String(x || "").slice(0, n);
      return {
        fall: s(j.fall, 320), para: s(j.paragraph || rnd(C.paragraphen), 80),
        indizien: j.indizien.slice(0, 3).map(x => s(x, 140)), fragen: j.fragen.slice(0, 10).map(x => s(x, 160)),
        schuldig: s(j.schuldig, 500), unschuldig: s(j.unschuldig, 500), alibi: s(j.alibi, 200),
        beweis_schuldig: s(j.beweis_schuldig || "Ein Zeuge hat den Angeklagten am Tatort gesehen. Nackt.", 220),
        beweis_unschuldig: s(j.beweis_unschuldig || "Eine Überwachungskamera zeigt den Angeklagten zur Tatzeit woanders.", 220), ai: true
      };
    } catch (e) { console.warn("Fall-KI:", e); }
    return fallbackCase(def);
  }
  function prefetch(r) {
    const def = S.defOrder[(r - 1) % S.defOrder.length];
    if (!prefetchCache[r]) prefetchCache[r] = { def, p: makeCase(def) };
    return prefetchCache[r];
  }
  let prefetchCache = {};

  async function makeVerdict(rd, gv, fv, jurors) {
    const prot = rd.log.join("\n");
    const why = jurors.filter(p => rd.votes[p]).map(p => `${P(p).name}: ${rd.votes[p].g === true ? "schuldig" : rd.votes[p].g === false ? "unschuldig" : "enthalten"}${rd.votes[p].why ? " (" + rd.votes[p].why + ")" : ""}`).join("; ");
    const askerNames = S.order.filter(p => p !== rd.def).map(p => P(p).name);
    try {
      const j = await AI.askJSON(`Fall: ${rd.c.fall}
Indizien: ${rd.c.indizien.join("; ")}${rd.newClue ? "; neues Beweisstück: " + rd.newClue + " (könnte gefälscht sein)" : ""}
Angeklagt: ${P(rd.def).name}. Spieler im Raum: ${S.order.map(p => P(p).name).join(", ")}.
Protokoll der Verhandlung:
${prot || "(kein Verhör)"}
Deine Glaubwürdigkeits-Noten im Verlauf: ${rd.cred.join(", ") || "keine"}
Abstimmung der Geschworenen: ${gv} schuldig, ${fv} unschuldig. Stimmen: ${why || "keine"}
Du bist der Richter und entscheidest selbst, ob der Angeklagte verurteilt wird. Du weißt NICHT, ob er es wirklich war. Bewerte: Wie überzeugend und konsistent hat er sich rausgeredet? Haben die Verhörer ihn in Widersprüche gebracht? Die Jury ist ein starker Hinweis, aber du darfst abweichen, wenn das Verhör eindeutig ist.${mood()} Deine persönlichen Vorlieben dürfen dein Urteil und den besten Verhörer ruhig ein bisschen beeinflussen.
Format: {"schuldig":true,"begruendung":"2 bis 3 kurze, gnadenlos fiese Sätze, die sich auf konkrete Antworten beziehen","luegen_note":7,"bester_verhoerer":"Name des Geschworenen mit der besten Frage oder null","verhoer_kommentar":"warum, max 12 Wörter","strafe":"absurde, peinliche Strafe, sofort im Wohnzimmer umsetzbar, max 25 Wörter, beginnt exakt mit {X}, Trinken höchstens als Option"}
luegen_note: 1 bis 10, wie gut der Angeklagte gelogen oder sich verteidigt hat.`, 30000);
      if (typeof j.schuldig !== "boolean" || !j.begruendung) throw new Error("unvollständig");
      const bestPid = S.order.find(p => P(p).name === j.bester_verhoerer && askerNames.includes(P(p).name)) || null;
      return {
        convicted: j.schuldig, reason: String(j.begruendung).slice(0, 500), lie: Math.max(1, Math.min(10, parseInt(j.luegen_note, 10) || 0)) || null,
        best: bestPid, bestWhy: String(j.verhoer_kommentar || "").slice(0, 160),
        strafe: String(j.strafe && String(j.strafe).includes("{X}") ? j.strafe : rnd(C.strafen)).slice(0, 240), ai: true
      };
    } catch (e) { console.warn("Urteil-KI:", e); }
    const convicted = gv === fv ? Math.random() < 0.5 : gv > fv;
    return { convicted, reason: rnd(convicted ? C.urteile_schuldig : C.urteile_frei), lie: null, best: null, bestWhy: "", strafe: rnd(C.strafen), ai: false };
  }

  function mood() {
    let t = "";
    if (K()) return "";
    if (S.hate && S.players[S.hate]) t += ` Du kannst ${P(S.hate).name} persönlich nicht ausstehen, ohne Grund. Stichel gegen ihn, wann immer er vorkommt, auch wenn er nicht angeklagt ist.`;
    if (S.love && S.players[S.love]) t += ` ${P(S.love).name} ist dein absoluter Liebling, du schleimst peinlich bei ihm, egal wie schlecht er ist.`;
    return t;
  }

  function banner(t, sub) { return `<div class="banner"><h1>${esc(t)}</h1>${sub ? `<div class="kicker">${esc(sub)}</div>` : ""}</div>`; }
  function dock(def) { return `<div class="witness">${figHTML(P(def), "def", S.phase === "statement" ? "walkin" : "")}<div class="wbox">${esc(P(def).name)}<small>Zeugenstand</small></div></div>`; }
  function jurybox(jur, status) { return `<div class="jury2"><div class="jrow">${jur.map(p => figHTML(P(p), "jury", status ? "wait" : "")).join("")}</div><div class="jbench">GESCHWORENE</div></div>`; }
  function courtroom(def, jur, status) { return `<div class="court">${dock(def)}${jurybox(jur, status)}</div>`; }
  // Einspruch vom Handy
  const OBJ_LINES = ["Einspruch zur Kenntnis genommen. Und abgelehnt.", "Stattgegeben. Weil ich gerade gute Laune habe.", "Einspruch? Setzen Sie sich, bevor ich Sie einsperre.", "Abgelehnt. Aber hübsch geschrien.", "Stattgegeben. Der Angeklagte möge sich schämen."];
  async function objection(pid) {
    gavel(2); flash();
    const el = document.createElement("div"); el.className = "objbanner"; el.innerHTML = `<b>EINSPRUCH!</b><span>${esc(P(pid).name)}</span>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 3200);
    try { if (S.voice && window.speechSynthesis && !speechSynthesis.speaking) { const u = new SpeechSynthesisUtterance(rnd(OBJ_LINES)); u.lang = "de-DE"; if (voice) u.voice = voice; u.pitch = 0.8; speechSynthesis.speak(u); } } catch (e) {}
  }
  function rmTimer() { const t = document.getElementById("tmr"); if (t) t.remove(); }
  function meter(n) { const col = n >= 7 ? "var(--green)" : n >= 4 ? "var(--gold)" : "var(--red)"; return `<div class="meter"><span>Glaubwürdigkeit</span><div class="track"><div class="mfill" data-w="${n * 10}" style="width:0;background:${col}"></div></div><b style="color:${col}">${n}/10</b></div>`; }
  async function judgeComment(rd, when) {
    let note = null, txt = "";
    setPhase("judge");
    drumroll(true);
    try {
      const j = await AI.askJSON(`Fall: ${rd.c.fall}
Indizien: ${rd.c.indizien.join("; ")}${rd.newClue ? "; neues Beweisstück: " + rd.newClue : ""}
Angeklagt: ${P(rd.def).name}. Spieler im Raum: ${S.order.map(p => P(p).name).join(", ")}.
Protokoll bisher:
${rd.log.join("\n")}
Du bist der Richter. Es ist der Moment ${when}. Bewerte, wie glaubwürdig der Angeklagte gerade wirkt. Du weißt NICHT, ob er es war. Achte auf Widersprüche, Ausflüchte und verdächtig viele Details.${mood()}
Format: {"note":5,"kommentar":"2 bis 3 kurze, gnadenlos fiese Sätze, direkt an den Angeklagten oder die Geschworenen, mit Bezug auf das Gesagte"}`, 16000);
      note = Math.max(1, Math.min(10, parseInt(j.note, 10) || 5)); txt = String(j.kommentar || "").slice(0, 300);
    } catch (e) { console.warn("Kommentar-KI:", e); }
    drumroll(false);
    if (!txt) { note = 2 + Math.floor(Math.random() * 7); txt = rnd(["Das Gericht hat schon überzeugendere Ausreden von Dreijährigen gehört.", "Interessant. Gelogen, aber interessant.", "Ich glaube Ihnen kein Wort. Aber ich glaube auch den Geschworenen nichts.", "Hmm. Das klingt fast plausibel. Fast."]); }
    rd.cred.push(note);
    stage().innerHTML = banner("Der Richter meint", "") + courtroom(rd.def, S.order.filter(p => p !== rd.def)) + meter(note) + `<div class="panel"><div class="say">${esc(txt)}</div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll(".mfill").forEach(f => f.style.width = f.dataset.w + "%")));
    gavel(1); setAngry(note <= 4);
    await speak(`Glaubwürdigkeit: ${note} von 10. ${txt}`);
    setAngry(false);
    await wait(1200);
  }

  /* ---------- Spielablauf ---------- */
  let running = false;
  async function runGame() {
    if (running) return; running = true;
    const fb = document.getElementById("bstart2"); if (fb) fb.remove();
    if (S.round === 0) {
      S.order.forEach(p => S.players[p].score = 0); S.charges = []; S.history = []; S.usedCases = [];
      S.gameMode = S.mode; AI.setStyle(S.gameMode);
      S.defOrder = shuffle(S.order); prefetchCache = {};
      const sh = shuffle(S.order); S.hate = K() ? null : sh[0]; S.love = !K() && S.order.length >= 3 ? sh[1] : null;
      prefetch(1);
      setPhase("intro");
      if (K()) {
        stage().innerHTML = banner("Krimi-Modus", "Echte Fälle. Echte Urteile.") + `<div class="howto">
        <div><b>1 · Anklage</b>Ein echter, skurriler Fall. Einer von euch ist angeklagt und erfährt geheim: echter Täter oder unschuldig verwechselt.</div>
        <div><b>2 · Aussage</b>Er verteidigt sich. Lügen oder Wahrheit, der Richter sagt, wie glaubwürdig das klingt.</div>
        <div><b>3 · Verhör</b>Jeder Geschworene hat ein echtes Aktendetail, einer ist Insider. Grillt ihn mit Fragen.</div>
        <div><b>4 · Urteil</b>Schuldig oder unschuldig? Danach die Wahrheit, und wie der echte Fall ausging.</div></div>
        <div class="say" style="font-size:clamp(16px,1.4vw,22px)">Die Fallakte könnt ihr jederzeit am Handy aufklappen.</div>`;
        gavel(3); sting();
        await wait(900);
        await speak("Ruhe im Saal. Heute verhandeln wir echte Fälle. Die Taten sind wirklich passiert. Aber ob der Angeklagte vor euch der echte Täter ist oder nur verwechselt wurde, weiß nur er selbst. Verhört ihn und findet es heraus. Am Ende erfahrt ihr, wie der echte Fall ausging.");
      } else {
      stage().innerHTML = banner("So läuft ein Fall", "Ruhe im Saal!") + `<div class="howto">
        <div><b>1 · Anklage</b>Einer wird angeklagt. Nur er sieht am Handy, ob er es war. Ein Geschworener ist heimlich Insider.</div>
        <div><b>2 · Aussage</b>Der Angeklagte erzählt am Handy seine Version. Der Richter sagt, ob er ihm glaubt.</div>
        <div><b>3 · Fragen</b>Alle anderen schicken Fragen. Der Angeklagte beantwortet jede einzeln.</div>
        <div><b>4 · Urteil</b>Ihr stimmt ab, der Richter urteilt. Dann kommt die Wahrheit ans Licht.</div></div>
        <div class="say" style="font-size:clamp(16px,1.4vw,22px)">Oben am Handy steht immer, wer gerade dran ist. Gelb blinkend heißt: DU.</div>`;
      gavel(3); sting(); setAngry(true);
      await wait(900);
      await speak(C.intro);
      setAngry(false);
      }
    }
    if (!S.defOrder || !S.defOrder.length) S.defOrder = shuffle(S.order);
    S.order.forEach(p => { if (!S.defOrder.includes(p)) S.defOrder.push(p); });
    while (S.round < S.total) { await playRound(); }
    await finale();
    running = false;
  }

  async function playRound() {
    S.round++;
    const pf = prefetch(S.round);
    const def = S.order.includes(pf.def) ? pf.def : rnd(S.order);
    const jurors = S.order.filter(p => p !== def);
    const insider = jurors.length >= 3 ? rnd(jurors) : null;
    const guilty = Math.random() < 0.55;
    const rd = S.rd = { r: S.round, def, insider, guilty, krimi: K(), c: null, votes: {}, asker: null, qopts: [], question: "", newClue: "", result: null, roles: {} };

    // Aufruf
    const rn = document.getElementById("rnum"); if (rn) rn.textContent = `Fall ${S.round} von ${S.total}`;
    setPhase("call");
    stage().innerHTML = `<div class="kicker">Runde ${S.round} von ${S.total}</div><h1>Der nächste Fall<br>wird aufgerufen<span class="dots"></span></h1>`;
    drumroll(true);
    let [c] = await Promise.all([pf.def === def ? pf.p : makeCase(def), sleep(2500)]);
    if (!!c.krimi !== K()) c = await makeCase(def);
    drumroll(false);
    rd.c = c; S.charges.push(c.fall);
    if (S.round < S.total) prefetch(S.round + 1);

    // Rollen verschicken
    const defName = P(def).name;
    const snip = c.krimi ? shuffle(c.schnipsel) : [];
    S.order.forEach((p, i) => {
      if (c.krimi) {
        const role = p === def ? { round: S.round, role: "def", krimi: true, guilty, rolle: c.rolle, story: guilty ? c.schuldig : c.unschuldig, alibi: guilty ? "" : c.alibi, defName }
          : p === insider ? { round: S.round, role: "insider", krimi: true, guilty, story: guilty ? c.schuldig : c.unschuldig, defName }
          : { round: S.round, role: "jury", krimi: true, schnipsel: [snip[jurors.indexOf(p) % snip.length]], defName };
        rd.roles[p] = role; sendPrivate(p, role); return;
      }
      let role = { round: S.round, role: "jury", defName };
      if (p === def) role = { round: S.round, role: "def", guilty, story: guilty ? c.schuldig : "", alibi: guilty ? "" : c.alibi, defName };
      else if (p === insider) role = { round: S.round, role: "insider", guilty, story: guilty ? c.schuldig : c.unschuldig, defName };
      rd.roles[p] = role; sendPrivate(p, role);
    });

    // Anklage
    setPhase("charge");
    flash(); gavel(2); sting();
    stage().innerHTML = c.krimi ? `<div class="kicker">Echter Fall · ${esc(c.jahr)} · ${esc(c.ort)} · ${esc(c.para)}</div>
      <h2 style="color:var(--gold)">${esc(c.titel)}</h2>
      <div class="defs"><div class="bigfig">${figHTML(P(def), "def")}</div><div class="say" style="font-size:clamp(18px,1.6vw,28px)">${esc(defName)} spielt ${esc(c.rolle)}.</div></div>
      <div class="panel"><div class="say">${esc(c.fall)}</div></div>
      <div class="indiz">${c.indizien.map((x, i) => `<div><b>Indiz ${i + 1}</b>${esc(x)}</div>`).join("")}</div>` : `<div class="kicker">Anklage gemäß ${esc(c.para)}</div>
      <div class="defs"><div class="bigfig">${figHTML(P(def), "def")}</div><h1 style="color:var(--gold)">ANGE&shy;KLAGT</h1></div>
      <div class="panel"><div class="say">${esc(c.fall)}</div></div>
      <div class="indiz">${c.indizien.map((x, i) => `<div><b>Indiz ${i + 1}</b>${esc(x)}</div>`).join("")}</div>`;
    await speak(c.krimi ? `Ein echter Fall aus dem Jahr ${c.jahr}. ${c.titel}. ${defName} spielt ${c.rolle}. ${c.fall} Die Indizien. ${c.indizien.join(" ")}` : `Angeklagt ist ${defName}. ${c.fall} Die Indizien. ${c.indizien.join(". ")}.`);

    // Rollen ansehen
    setPhase("roles");
    stage().innerHTML = `<div class="kicker">Geheime Rollen</div><h1>Schaut heimlich<br>auf eure Handys.</h1>
      ${c.krimi ? `<div class="roles"><div><b>${esc(defName)}</b> weiß, ob er der echte Täter ist.</div><div><b>Ein Insider</b> unter euch kennt die Wahrheit.</div><div><b>Alle anderen</b> haben ein echtes Aktendetail und müssen es herausfinden.</div></div>` : `<div class="roles"><div><b>${esc(defName)}</b> weiß, ob er es war.</div><div><b>Ein Insider</b> unter euch kennt die Wahrheit.</div><div><b>Alle anderen</b> müssen es herausfinden.</div></div>`}
      <div style="display:flex;gap:30px;align-items:center"><div class="timer" id="tmr">20</div></div>`;
    speak("Schaut jetzt heimlich auf eure Handys. Und lasst euch nicht in die Karten gucken.");
    await waitPhase(20, null, false);

    // Aussage des Angeklagten
    rd.log = []; rd.cred = []; rd.stmt = ""; rd.qs = {}; rd.qlist = []; rd.reply = ""; rd.polls = {};
    rd.qopts = shuffle(c.fragen).slice(0, 4);
    setPhase("statement");
    stage().innerHTML = banner("Die Aussage", "Der Angeklagte tritt in den Zeugenstand") + courtroom(def, jurors) +
      `<div class="panel"><div class="say" id="st">${esc(defName)} ${c.krimi ? "schildert am Handy seine Sicht der Dinge" : "erzählt am Handy, was an diesem Abend wirklich passiert ist"}<span class="dots"></span></div></div><div class="timer" id="tmr">120</div>`;
    speak(c.krimi ? `${defName}, treten Sie in den Zeugenstand. Schildern Sie dem Gericht Ihre Sicht der Dinge.` : `${defName}, treten Sie vor. Erzählen Sie dem Gericht, was an diesem Abend wirklich passiert ist. Und lügen Sie gut.`);
    botAct();
    await waitPhase(120, () => !!rd.stmt, false);
    if (skipFn) skip();
    rd.log.push(`Aussage von ${defName}: ${rd.stmt || "(schweigt)"}`);
    const stEl = document.getElementById("st"); if (stEl) stEl.textContent = rd.stmt || "Der Angeklagte schweigt.";
    rmTimer();
    if (rd.stmt) { await speak(`${defName} sagt:`); await speak(rd.stmt, def); } else await speak("Der Angeklagte schweigt. Das Gericht ist nicht amüsiert.");
    await judgeComment(rd, "direkt nach der ersten Aussage des Angeklagten");

    // Fragerunden
    const maxQ = S.qrounds || 2;
    for (let q = 1; q <= maxQ; q++) {
      if ((q === 2) || (maxQ === 1)) await newEvidence(rd);
      rd.qs = {}; rd.qlist = []; rd.reply = ""; rd.polls = {}; rd.qround = q;
      if (q > 1) rd.qopts = shuffle(c.fragen).slice(0, 4);
      setPhase("questions");
      stage().innerHTML = banner(`Fragerunde ${q} von ${maxQ}`, "Die Geschworenen haben das Wort") + courtroom(def, jurors, true) +
        `<div class="say">Schickt eure Frage oder euren Senf an ${esc(defName)}. Tippen oder einsprechen. Danach muss er jede Frage einzeln beantworten.</div><div class="timer" id="tmr">90</div>`;
      speak(q === 1 ? "Die Geschworenen haben das Wort. Schickt eure Fragen. Jetzt." : "Nächste Fragerunde. Bohrt nach, er windet sich.");
      botAct();
      await waitPhase(90, () => jurors.every(p => rd.qs[p]));
      if (skipFn) skip();
      rd.qlist = shuffle(jurors.filter(p => rd.qs[p])).map(p => ({ pid: p, name: P(p).name, text: rd.qs[p] })).slice(0, 4);
      if (!rd.qlist.length) { setPhase("hearing"); stage().innerHTML = banner("Stille im Saal", "Keine Fragen") + jurybox(jurors); await speak("Keine einzige Frage? Ihr seid die schlechtesten Geschworenen der Rechtsgeschichte."); }
      for (let i = 0; i < rd.qlist.length; i++) {
        const x = rd.qlist[i];
        rd.qidx = i + 1; rd.reply = "";
        setPhase("reply");
        stage().innerHTML = banner(`Frage ${i + 1} von ${rd.qlist.length}`, `${x.name} fragt · ${defName} antwortet am Handy`) +
          courtroom(def, jurors) +
          `<div class="panel"><div class="ev">Frage von ${esc(x.name)}</div><div class="say">${esc(x.text)}</div></div>
          <div class="say" id="st" style="color:var(--gold)">${esc(defName)} antwortet<span class="dots"></span></div><div class="timer" id="tmr">75</div>`;
        setAngry(x.pid === S.hate);
        document.querySelectorAll(`.jury2 .fig[data-pid="${CSS.escape(x.pid)}"]`).forEach(f => f.classList.add("asker"));
        await speak(x.pid === S.hate ? `Ausgerechnet ${x.name}. Seufz.` : x.pid === S.love ? `Mein Liebling ${x.name} fragt.` : `${x.name} fragt.`);
        await speak(x.text, x.pid);
        await speak(`${defName}, antworten Sie.`);
        setAngry(false);
        botAct();
        await waitPhase(75, () => !!rd.reply, false);
        if (skipFn) skip();
        rd.log.push(`Frage von ${x.name}: ${x.text}`);
        rd.log.push(`Antwort von ${defName}: ${rd.reply || "(schweigt)"}`);
        const e2 = document.getElementById("st"); if (e2) { e2.textContent = rd.reply ? `${defName}: ${rd.reply}` : `${defName} schweigt.`; e2.style.color = "var(--ink)"; }
        rmTimer();
        if (rd.reply) await speak(rd.reply, def); else await speak("Schweigen. Sehr verdächtig.");
        await wait(800);
      }
      rd.qidx = 0;
      if (rd.qlist.length) await judgeComment(rd, `nach Fragerunde ${q}. Fasse in einem Satz zusammen, wie er sich rausreden will, und sag dann klar, ob du ihm glaubst`);
      if (q < maxQ) {
        setPhase("poll");
        stage().innerHTML = banner("Zwischenabstimmung", "Reicht euch das?") + courtroom(def, jurors, true) +
          `<div class="say">${false ? "" : "Schuldig, unschuldig oder weiter verhören? Seid ihr euch nicht einig, geht es in die nächste Runde."}</div><div class="timer" id="tmr">30</div>`;
        speak(false ? "" : "Reicht euch das? Schuldig, unschuldig, oder weiter verhören?");
        botAct();
        await waitPhase(30, () => jurors.every(p => rd.polls[p]));
        const cnt = { g: 0, f: 0, w: 0 }; Object.values(rd.polls).forEach(x => cnt[x] = (cnt[x] || 0) + 1);
        const tot = cnt.g + cnt.f + cnt.w;
        const decided = tot > 0 && Math.max(cnt.g, cnt.f) >= Math.ceil(tot * 2 / 3) && cnt.w < Math.max(cnt.g, cnt.f);
        stage().innerHTML = banner("Zwischenabstimmung", false ? "" : `${cnt.g} schuldig · ${cnt.f} unschuldig · ${cnt.w} weiter`) + jurybox(jurors);
        await speak(decided ? "Die Geschworenen sind sich einig genug. Wir kommen zum Urteil." : "Ihr seid euch nicht einig. Weiter geht's mit dem Verhör.");
        if (decided) break;
      }
    }

    // Abstimmung
    setPhase("vote");
    if (false) {
      stage().innerHTML = banner("Wie ging der echte Fall aus?", "Alle tippen am Handy, auch der Angeklagte") + jurybox(S.order, true) +
        `<div class="indiz">${c.optionen.map((x, i) => `<div><b>${"ABCD"[i]}</b>${esc(x)}</div>`).join("")}</div><div class="timer" id="tmr">60</div>`;
      broadcast(); botAct();
      speak("Jetzt wird es ernst. Wie hat das echte Gericht entschieden? Tippt am Handy. " + c.optionen.map((x, i) => "ABCD"[i] + ": " + x).join(". "));
      await waitPhase(60, () => S.order.every(p => rd.votes[p]));
      return krimiEnd(rd, c, def, defName, jurors);
    }
    stage().innerHTML = banner("Die Schlussabstimmung", `War es ${defName}?`) + jurybox(jurors, true) +
      `<div class="say" style="font-size:clamp(16px,1.4vw,22px)">${esc(defName)} tippt währenddessen, wer der Insider ist.</div><div class="timer" id="tmr">45</div>`;
    broadcast(); botAct();
    speak("Die Schlussabstimmung. Schuldig oder unschuldig. Wer will, schreibt eine Begründung für mich dazu.");
    await waitPhase(45, () => S.order.every(p => rd.votes[p]));

    const gv = jurors.filter(p => rd.votes[p] && rd.votes[p].g === true).length;
    const fv = jurors.filter(p => rd.votes[p] && rd.votes[p].g === false).length;

    // Beratung: KI bewertet das Verhör und entscheidet
    setPhase("deliberate");
    stage().innerHTML = `<div class="kicker">Jury: ${gv} schuldig, ${fv} unschuldig</div><h1>Der Richter<br>liest das Protokoll<span class="dots"></span></h1><div class="say">Er bewertet jede Frage und jede Ausrede. Gnadenlos.</div>`;
    drumroll(true);
    const [v] = await Promise.all([makeVerdict(rd, gv, fv, jurors), sleep(3500)]);
    drumroll(false);
    const convicted = v.convicted;

    // Punkte
    const pts = {}; S.order.forEach(p => pts[p] = 0);
    jurors.forEach(p => { if (rd.votes[p] && rd.votes[p].g === guilty) pts[p] += 1; });
    if (v.best && pts[v.best] != null && v.best !== def) pts[v.best] += 2;
    if (!convicted) pts[def] += guilty ? 5 : 3;
    const guess = rd.votes[def] ? rd.votes[def].ins : null;
    const unmasked = insider && guess === insider;
    if (insider && convicted === guilty && !unmasked) pts[insider] += 2;
    if (unmasked) pts[def] += 2;
    const punished = convicted ? (guilty ? [def] : jurors.filter(p => rd.votes[p] && rd.votes[p].g === true)) : [];
    if (convicted && !guilty && !punished.length) punished.push(def);
    const strafe = punished.length && !c.krimi ? v.strafe.replace(/\{X\}/g, names(punished)) : "";
    const bribeLine = applyBribes(rd, pts);
    Object.keys(pts).forEach(p => { if (S.players[p]) S.players[p].score += pts[p]; });
    S.lastPts = pts;
    rd.result = { convicted, strafe, punished };
    S.history.push({ def, fall: c.krimi ? c.titel : c.fall, guilty, convicted });

    // Urteil
    setPhase("verdict"); S.bgNow = convicted ? "schuldig" : "freispruch"; setBg(S.bgNow);
    gavel(3); flash();
    setTimeout(() => (convicted ? wahwah : fanfare)(), 500);
    stage().innerHTML = `<div class="kicker">Im Namen des Volkes${v.ai ? "" : " (Notfall-Richter)"} · Jury ${gv} zu ${fv}</div>
      <div class="defs"><div class="bigfig">${figHTML(P(def), "def")}</div><div class="stamp ${convicted ? "g" : "f"}">${convicted ? "VERUR&shy;TEILT" : "FREI&shy;SPRUCH"}</div></div>
      <div class="say">${esc(v.reason)}</div>
      ${v.lie ? `<div class="kicker">Lügen-Note für ${esc(defName)}: ${v.lie} von 10</div>` : ""}
      ${v.best ? `<div class="say" style="font-size:clamp(16px,1.4vw,24px)"><b style="color:var(--gold)">Bester Verhörer: ${esc(P(v.best).name)}</b> ${esc(v.bestWhy || "")} +2</div>` : ""}`;
    if (convicted) setAngry(true);
    await wait(1200);
    await speak(`${defName}. Das Gericht befindet dich ${convicted ? "für schuldig" : "für nicht schuldig"}. ${v.reason}${v.best ? ` Bester Verhörer: ${P(v.best).name}. ${v.bestWhy || ""}` : ""}`);
    setAngry(false);
    await wait(1500);

    // Die Wahrheit
    setPhase("truth");
    stage().innerHTML = `<div class="kicker">Aber war er es wirklich?</div><h1>Die Wahrheit<span class="dots"></span></h1>`;
    drumroll(true); await sleep(2600); drumroll(false);
    gavel(2); flash();
    const story = guilty ? c.schuldig : c.unschuldig;
    let verdictLine = "";
    if (convicted && guilty) verdictLine = "Richtig verurteilt. Die Justiz funktioniert.";
    else if (!convicted && !guilty) verdictLine = "Richtig freigesprochen. Glück gehabt.";
    else if (!convicted && guilty) verdictLine = "Das perfekte Verbrechen! Er hat euch alle verarscht. Plus 5 Punkte.";
    else verdictLine = c.krimi ? "Justizirrtum! Ein Unschuldiger wurde verurteilt." : "Justizirrtum! Ein Unschuldiger wurde verurteilt. Wer schuldig gestimmt hat, kassiert die Strafe.";
    const insLine = insider ? (unmasked ? `${P(insider).name} war der Insider. ${defName} hat ihn enttarnt.` : `${P(insider).name} war der Insider.${guess ? " " + defName + " hat auf " + P(guess).name + " getippt. Daneben." : ""}`) : "";
    stage().innerHTML = `<div class="kicker">Die Wahrheit</div>
      <div class="defs"><div class="stamp ${guilty ? "g" : "f"}" style="font-size:clamp(50px,6vw,110px)">${guilty ? "SCHUL&shy;DIG" : "UNSCHUL&shy;DIG"}</div></div>
      <div class="panel"><div class="ev">${c.krimi ? (guilty ? "Was wirklich geschah · echt" : "Unsere Spielversion · erfunden") : "Was wirklich geschah"}</div><div class="say" style="font-size:clamp(18px,1.7vw,28px)">${esc(story)}</div></div>
      ${c.krimi ? `<div class="strafe"><div class="kicker">Der echte Fall · ${esc(c.titel)}, ${esc(c.jahr)}</div><div class="say" style="font-size:clamp(16px,1.4vw,24px)">${esc(c.urteil)} ${esc(c.nachsatz)}</div><div class="small">Quelle: ${esc(c.quelle.name)}</div></div>` : ""}
      <div class="say" style="color:var(--gold)">${esc(verdictLine)}</div>
      ${insLine ? `<div class="say" style="font-size:clamp(16px,1.4vw,24px)">${esc(insLine)}</div>` : ""}
      ${strafe ? `<div class="strafe"><div class="kicker">Die Strafe</div><div class="say">${esc(strafe)}</div></div>` : ""}
      ${bribeLine ? `<div class="say" style="font-size:clamp(15px,1.3vw,22px)">${esc(bribeLine)}</div>` : ""}`;
    await speak(c.krimi
      ? `${defName} war ${guilty ? "der echte Täter" : "in unserer Version unschuldig"}. ${guilty ? "" : story + " "}${verdictLine} ${insLine} Und so ging der echte Fall aus: ${c.urteil} ${bribeLine}`
      : `${defName} war ${guilty ? "schuldig" : "unschuldig"}. ${story} ${verdictLine} ${insLine}${strafe ? " Die Strafe: " + strafe : ""} ${bribeLine}`);
    await wait(4000);

    // Tabelle
    setPhase("scores");
    scoreboard(`Zwischenstand nach Runde ${S.round}`, pts);
    await wait(8000);
    persist();
  }

  async function krimiEnd(rd, c, def, defName, jurors) {
    // Beratung: Richter bewertet Verteidigung und Verhör
    setPhase("deliberate");
    stage().innerHTML = `<h1>Der Richter<br>liest das Protokoll<span class="dots"></span></h1><div class="say">Er bewertet die Verteidigung und jede Frage.</div>`;
    drumroll(true);
    let v = null;
    try {
      const j = await AI.askJSON(`Echter Fall: ${c.titel} (${c.jahr}, ${c.ort}). Vorwurf: ${c.fall}
${defName} spielt ${c.rolle}. Spieler im Raum: ${S.order.map(p => P(p).name).join(", ")}.
Protokoll der Verhandlung:
${rd.log.join("\n") || "(kein Verhör)"}
Bewerte als Richter: Wie überzeugend und schlagfertig hat ${defName} die Rolle verteidigt? Welcher Geschworene hat die schärfste, klügste Frage gestellt? Verrate NICHTS über das echte Urteil.
Format: {"kommentar":"2 bis 3 kurze, scharfe Sätze mit Bezug auf konkrete Antworten","verteidigung_note":6,"bester_verhoerer":"Name eines Geschworenen oder null","verhoer_kommentar":"warum, max 12 Wörter"}`, 30000);
      if (!j.kommentar) throw new Error("unvollständig");
      const askerNames = jurors.map(p => P(p).name);
      v = { reason: String(j.kommentar).slice(0, 500), note: Math.max(1, Math.min(10, parseInt(j.verteidigung_note, 10) || 5)),
        best: jurors.find(p => P(p).name === j.bester_verhoerer && askerNames.includes(P(p).name)) || null, bestWhy: String(j.verhoer_kommentar || "").slice(0, 160), ai: true };
    } catch (e) { console.warn("Krimi-Urteil-KI:", e); }
    await sleep(2500);
    drumroll(false);
    if (!v) v = { reason: rnd(["Die Verteidigung war bemüht. Bemüht ist im Zeugnis keine gute Note.", "Das Gericht hat Schlimmeres gehört. Aber nicht oft.", "Ein paar Antworten waren erstaunlich sattelfest. Andere waren reine Fantasie."]), note: 4 + Math.floor(Math.random() * 5), best: null, bestWhy: "", ai: false };

    // Punkte
    const pts = {}; S.order.forEach(p => pts[p] = 0);
    const right = S.order.filter(p => rd.votes[p] && rd.votes[p].o === c.richtig);
    right.forEach(p => pts[p] += 2);
    if (v.best && pts[v.best] != null) pts[v.best] += 2;
    const defPts = Math.round(v.note / 3.4);
    pts[def] += defPts;
    const bribeLine = applyBribes(rd, pts);
    Object.keys(pts).forEach(p => { if (S.players[p]) S.players[p].score += pts[p]; });
    S.lastPts = pts;
    rd.result = { convicted: null, strafe: "", punished: [] };
    S.history.push({ def, fall: c.titel, krimi: true });

    // Bewertung
    setPhase("verdict"); S.bgNow = "schuldig"; setBg("schuldig");
    gavel(3);
    stage().innerHTML = `<div class="kicker">Bewertung der Verhandlung${v.ai ? "" : " (Notfall-Richter)"}</div>
      <div class="defs"><div class="bigfig">${figHTML(P(def), "def")}</div><h2 style="color:var(--gold)">Verteidigung: ${v.note}/10</h2></div>
      <div class="panel"><div class="say">${esc(v.reason)}</div></div>
      <div class="say" style="font-size:clamp(16px,1.4vw,24px)">${esc(defName)} bekommt +${defPts} für die Verteidigung.${v.best ? ` <b style="color:var(--gold)">Bester Verhörer: ${esc(P(v.best).name)}</b> ${esc(v.bestWhy || "")} +2` : ""}</div>`;
    await speak(`${defName}, Ihre Verteidigung bekommt ${v.note} von 10. ${v.reason}${v.best ? ` Bester Verhörer: ${P(v.best).name}. ${v.bestWhy || ""}` : ""}`);
    await wait(1500);

    // Das echte Urteil
    setPhase("truth");
    stage().innerHTML = `<div class="kicker">${esc(c.titel)}</div><h1>Das echte Urteil<span class="dots"></span></h1>`;
    drumroll(true); await sleep(2600); drumroll(false);
    gavel(2); flash(); fanfare();
    const rightNames = right.map(p => P(p).name);
    stage().innerHTML = `<div class="kicker">Das echte Urteil · ${esc(c.titel)}</div>
      <div class="panel"><div class="ev">Antwort ${"ABCD"[c.richtig]}</div><div class="say" style="font-size:clamp(22px,2.2vw,36px)">${esc(c.optionen[c.richtig])}</div></div>
      <div class="say" style="font-size:clamp(17px,1.5vw,26px)">${esc(c.urteil)}</div>
      <div class="say" style="font-size:clamp(16px,1.4vw,24px);color:var(--gold)">${esc(c.nachsatz)}</div>
      <div class="say" style="font-size:clamp(16px,1.4vw,24px)">${rightNames.length ? `Richtig getippt (+2): ${esc(rightNames.join(", "))}` : "Keiner hat richtig getippt."}</div>
      ${bribeLine ? `<div class="say" style="font-size:clamp(15px,1.3vw,22px)">${esc(bribeLine)}</div>` : ""}
      <div class="small">Quelle: ${esc(c.quelle.name)}</div>`;
    await speak(`Das echte Urteil: ${c.urteil} ${c.nachsatz} ${rightNames.length ? "Richtig getippt haben " + rightNames.join(" und ") + "." : "Keiner von euch lag richtig."} ${bribeLine}`);
    await wait(4000);

    setPhase("scores");
    scoreboard(`Zwischenstand nach Fall ${S.round}`, pts);
    await wait(8000);
    persist();
  }

  // Bestechung: kostet 1 Punkt, 50 Prozent Chance auf +3, sonst erwischt und nochmal -2
  function applyBribes(rd, pts) {
    const br = Object.keys(rd.bribes || {}).filter(p => pts[p] != null);
    if (!br.length) return "";
    const ok = [], caught = [];
    br.forEach(p => { pts[p] -= 1; if (Math.random() < 0.5) { pts[p] += 3; ok.push(P(p).name); } else { pts[p] -= 2; caught.push(P(p).name); } });
    return [ok.length ? `Bestechung angenommen: ${ok.join(", ")} kassiert unter dem Tisch plus 2.` : "", caught.length ? `Beim Bestechen erwischt: ${caught.join(", ")}. Minus 3. Schämt euch.` : ""].filter(Boolean).join(" ");
  }
  async function newEvidence(rd) {
    if (false) {
      rd.newClue = rd.c.wendung;
      setPhase("evidence"); flash(); gavel(2); sting();
      stage().innerHTML = banner("Neue Erkenntnis", "Aus der echten Akte") + `<div class="panel"><div class="say">${esc(rd.newClue)}</div></div>`;
      await speak("Neue Erkenntnis aus der Akte. " + rd.newClue);
      await wait(2000); return;
    }
    const truthful = Math.random() < 0.7;
    rd.newClue = (rd.guilty === truthful) ? rd.c.beweis_schuldig : rd.c.beweis_unschuldig;
    setPhase("evidence");
    flash(); gavel(2); sting();
    stage().innerHTML = banner("Einspruch!", "Neues Beweisstück") + `
      <div class="panel"><div class="say">${esc(rd.newClue)}</div></div>
      <div class="say small">Achtung: Nicht jedes Beweisstück ist echt.</div>`;
    setAngry(true);
    await speak("Einspruch! Ein neues Beweisstück ist aufgetaucht. " + rd.newClue + " Aber Vorsicht. Nicht jedes Beweisstück ist echt.");
    setAngry(false);
    await wait(2500);
  }

  function scoreboard(title, pts) {
    const sorted = S.order.slice().sort((a, b) => P(b).score - P(a).score);
    const max = Math.max(1, ...sorted.map(p => P(p).score));
    stage().innerHTML = `<div class="kicker">${esc(title)}</div><h2>${K() ? "Die Ermittler-Rangliste" : "Das Strafregister"}</h2>
      <div class="board">${sorted.map(p => `<div class="bar"><span class="bn"><span class="bh">${P(p).photo ? `<img src="${esc(P(p).photo)}" alt="">` : esc(P(p).name.slice(0, 1).toUpperCase())}</span>${esc(P(p).name)}</span><div><div class="fill" data-w="${Math.max(2, P(p).score / max * 100)}" style="width:0"></div></div><span class="num">${P(p).score}${pts && pts[p] ? `<small style="font-size:18px;color:var(--green)"> +${pts[p]}</small>` : ""}</span></div>`).join("")}</div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll(".fill").forEach(f => f.style.width = f.dataset.w + "%")));
  }

  async function finale() {
    const sorted = S.order.slice().sort((a, b) => P(b).score - P(a).score);
    setPhase("deliberate");
    stage().innerHTML = `<div class="kicker">Das Finale</div><h1>Das Gericht<br>verleiht Titel<span class="dots"></span></h1>`;
    drumroll(true);
    let titles = null, words = "";
    try {
      const j = await AI.askJSON(`Der Spieleabend ist vorbei. Endstand: ${sorted.map(p => `${P(p).name} ${P(p).score} Punkte`).join(", ")}.
Verlauf: ${S.history.map(h => h.krimi ? `${P(h.def).name} spielte den Angeklagten im echten Fall "${h.fall}"` : `${P(h.def).name} war ${h.guilty ? "schuldig" : "unschuldig"} wegen "${h.fall}" und wurde ${h.convicted ? "verurteilt" : "freigesprochen"}`).join(" | ")}
Gib jedem Spieler einen fiesen, lustigen Ehrentitel.${mood()} Format: {"titel":[{"name":"exakt wie oben","titel":"max 5 Wörter","grund":"max 12 Wörter"}],"schlusswort":"2 kurze, fiese Sätze an alle"}`, 25000);
      if (Array.isArray(j.titel)) { titles = j.titel.slice(0, 12).map(t => ({ name: String(t.name || ""), titel: String(t.titel || ""), grund: String(t.grund || "") })); words = String(j.schlusswort || ""); }
    } catch (e) { console.warn("Finale-KI:", e); }
    await sleep(2500);
    drumroll(false);
    if (!titles) { const pool = shuffle(K() ? ["Meisterdetektiv", "Kronzeuge mit Gedächtnislücken", "Pflichtverteidiger ohne Pflichtgefühl", "Hauptverdächtiger auf Lebenszeit", "Aktenfresser", "Justizirrtum auf zwei Beinen", "Kommissar Zufall", "Der Mann mit dem Bauchgefühl"] : C.titel); titles = sorted.map((p, i) => ({ name: P(p).name, titel: pool[i % pool.length], grund: P(p).score + " Punkte" })); words = K() ? "Die Akten sind geschlossen. Das Gericht vertagt sich auf nächstes Jahr." : "Ihr seid alle schuldig. Das Gericht geht jetzt saufen."; }
    S.final = { ranking: sorted.map(p => ({ pid: p, name: P(p).name, score: P(p).score })), titles };
    // Weihnachts-Liga: Punkte über mehrere Abende
    const liga = load("kig_liga", {});
    sorted.forEach((p, i) => { if (P(p).bot) return; const n = P(p).name; const x = liga[n] || { pts: 0, siege: 0, spiele: 0 }; x.pts += P(p).score; x.spiele++; if (i === 0) x.siege++; liga[n] = x; });
    save("kig_liga", liga);
    const ligaTop = Object.entries(liga).sort((a, b) => b[1].pts - a[1].pts).slice(0, 8);
    setPhase("final");
    const top = sorted.slice(0, 3);
    const order = [top[1], top[0], top[2]].filter(Boolean);
    gavel(3); fanfare();
    stage().innerHTML = `<div class="kicker">Urteil des Abends</div><h1>${esc(P(sorted[0]).name)} gewinnt!</h1>
      <div class="podium">${order.map(p => { const rank = sorted.indexOf(p); return `<div class="pl">${mugHTML(P(p))}<div class="blk" style="height:${[100, 70, 50][rank]}px;width:clamp(90px,9vw,150px)">${rank + 1}</div></div>`; }).join("")}</div>
      <div class="titles">${titles.map(t => `<div><b>${esc(t.name)}</b>: ${esc(t.titel)}<div class="small">${esc(t.grund)}</div></div>`).join("")}</div>
      ${ligaTop.length ? `<div class="small"><b style="color:var(--gold)">Weihnachts-Liga gesamt:</b> ${ligaTop.map(([n, x], i) => `${i + 1}. ${esc(n)} ${x.pts} P (${x.siege} Siege)`).join(" · ")}</div>` : ""}
      <div><button id="again">Nochmal spielen</button></div>`;
    document.getElementById("again").onclick = () => { S.round = 0; S.rd = null; S.final = null; S.lastPts = {}; S.phase = "lobby"; skip(); try { speechSynthesis.cancel(); } catch (e) {} refreshStage(); broadcast(); };
    await speak(`Der Sieger des Abends ist ${P(sorted[0]).name}. ${words}`);
  }

  setupScreen();
}

/* =====================================================================
   HANDY
   ===================================================================== */
function phoneMain() {
  const code = String(params.get("r") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
  const bIdx = Math.min(BROKERS.length - 1, Math.max(0, parseInt(params.get("b") || "0", 10) || 0));
  const key = "kig_me_" + code;
  let me = load(key, null) || { pid: "p" + Math.random().toString(36).slice(2, 10), name: "", photo: "", joined: false };
  let st = null, priv = null, client = null, viewKey = "", draft = "", deadline = 0, sel = { g: null, ins: null, o: null }, pending = null, roleOpen = false, akteOpen = false;
  const T = PREFIX + code;
  const saveMe = () => save(key, me);

  function send(msg) { if (client && client.connected) client.publish(T + "/in", JSON.stringify(msg), { qos: 1 }); }
  function confirmed(p) {
    if (!st || p.round !== st.round) return true;
    if (p.t === "stmt") return st.phase !== "statement" || st.stmtDone;
    if (p.t === "q") return st.phase !== "questions" || p.qround !== st.qround || st.qsent.includes(me.pid);
    if (p.t === "reply") return st.phase !== "reply" || p.qround !== st.qround || p.qidx !== st.qidx || st.replyDone;
    if (p.t === "poll") return st.phase !== "poll" || p.qround !== st.qround || st.polled.includes(me.pid);
    if (p.t === "vote") return st.phase !== "vote" || st.voted.includes(me.pid);
    return true;
  }
  setInterval(() => {
    if (!st) return;
    if (me.joined && !st.players.some(p => p.pid === me.pid)) send({ t: "join", pid: me.pid, name: me.name, photo: me.photo, voice: me.voice });
    if (pending) { if (confirmed(pending)) pending = null; else send(pending); }
  }, 3000);
  function submit(msg) { pending = Object.assign({ pid: me.pid, round: st.round, qround: st.qround, qidx: st.qidx }, msg); send(pending); }

  function hdr() {
    let sc = "";
    if (st && st.round && st.players.some(p => p.pid === me.pid)) { const so = st.players.slice().sort((a, b) => b.score - a.score); const i = so.findIndex(p => p.pid === me.pid); sc = ` · Platz ${i + 1} · ${so[i].score} P`; }
    return `<header><span>Richter Gnadenlos</span><span class="who">${esc(me.name || "")}${sc}</span></header>`;
  }
  const myRole = () => (priv && st && priv.round === st.round) ? priv : null;

  function roleCard() {
    const r = myRole(); if (!r) return "";
    let inner = "";
    if (r.krimi) {
      if (r.role === "def") inner = `<h2>Du bist ${r.guilty ? "der ECHTE TÄTER" : "UNSCHULDIG"}</h2><p>Du spielst ${esc(r.rolle)}.</p><p><b>${r.guilty ? "Was wirklich geschah (echt):" : "Deine Version (für das Spiel erfunden):"}</b> ${esc(r.story)}</p>${r.alibi ? `<p><b>Dein Alibi:</b> ${esc(r.alibi)}</p>` : ""}<p>${r.guilty ? "Lüg dich raus. Freispruch: +5 Punkte." : "Überzeug sie von deiner Unschuld. Freispruch: +3 Punkte."} Ein Geschworener ist Insider. Findest du ihn: +2.</p>`;
      else if (r.role === "insider") inner = `<h2>Du bist der INSIDER</h2><p>${esc(r.defName)} ist <b>${r.guilty ? "der ECHTE TÄTER" : "UNSCHULDIG"}</b>.</p><p><b>Aus Sicht von ${esc(r.defName)}:</b> ${esc(r.story)}</p><p>Bring das Gericht zum richtigen Urteil (+2), aber unauffällig.</p>`;
      else inner = `<h2>Dein echtes Aktendetail</h2><p>${esc((r.schnipsel || []).join(" "))}</p><p>Ist ${esc(r.defName)} der echte Täter oder nur verwechselt? Bau das Detail in eine Frage ein. Der echte Täter kennt solche Details, ein Unschuldiger eher nicht. Richtig abgestimmt: +1. Beste Frage: +2.</p>`;
      return `<details class="secret" id="role" ${roleOpen ? "open" : ""}><summary><b>${r.role === "jury" ? "Deine geheime Akte" : "Deine geheime Rolle"}</b> (antippen)</summary>${inner}</details>`;
    }
    if (r.role === "def") inner = `<h2>Du bist ${r.guilty ? "SCHULDIG" : "UNSCHULDIG"}</h2>${r.guilty ? `<p><b>Was wirklich geschah:</b> ${esc(r.story)}</p><p>Lüg, was das Zeug hält. Kommst du frei, gibt es 5 Punkte.</p>` : `<p><b>Dein Alibi:</b> ${esc(r.alibi)}</p><p>Überzeug sie. Freispruch gibt 3 Punkte.</p>`}<p>Ein Geschworener ist Insider und weiß Bescheid. Finde ihn: +2 Punkte.</p>`;
    else if (r.role === "insider") inner = `<h2>Du bist der INSIDER</h2><p>${esc(r.defName)} ist <b>${r.guilty ? "SCHULDIG" : "UNSCHULDIG"}</b>.</p><p>${esc(r.story)}</p><p>Bring das Gericht zum richtigen Urteil (+2), aber unauffällig. Enttarnt ${esc(r.defName)} dich, gibt's nichts.</p>`;
    else inner = `<h2>Du bist Geschworener</h2><p>Finde heraus, ob ${esc(r.defName)} es war. Einer von euch ist der Insider und weiß es.</p><p>Richtig abgestimmt: +1. Bester Verhörer laut Richter: +2.</p>`;
    return `<details class="${r.role === "jury" ? "card" : "secret"}" id="role" ${roleOpen ? "open" : ""}><summary><b>Deine geheime Rolle</b> (antippen)</summary>${inner}</details>`;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function stopMic() { if (rec) { try { rec.stop(); } catch (e) {} rec = null; } }
  function writer(ph, max, btn) {
    return `${SR ? `<button class="full mic" id="mic">Einsprechen</button>` : `<p class="small">Tipp: Mit dem Mikrofon auf deiner Tastatur kannst du einfach sprechen.</p>`}<textarea id="txt" maxlength="${max}" placeholder="${esc(ph)}"></textarea><button class="full" id="sub">${esc(btn)}</button>`;
  }
  // Fallakte: jederzeit aufklappbar
  const caseCard = () => st.fall ? `<details class="card akte" id="akte" ${akteOpen ? "open" : ""}><summary><b>Fallakte</b> (antippen)</summary>
    ${st.titel ? `<h3>${esc(st.titel)}</h3><p class="small">${esc(st.jahr)} · ${esc(st.ort)}</p>` : ""}
    <p>${esc(st.fall)}</p>${st.para ? `<p class="small">${esc(st.para)}</p>` : ""}
    ${(st.indizien || []).length ? `<p><b>Indizien</b></p><ul>${st.indizien.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${st.neu ? `<p><b>${st.krimi ? "Neue Erkenntnis" : "Neues Beweisstück"}:</b> ${esc(st.neu)}</p>` : ""}</details>` : "";

  function render(force) {
    if (!me.joined) { if (viewKey !== "join") { viewKey = "join"; joinView(); } return; }
    if (!st) { app.innerHTML = `<div class="phone">${hdr()}<div class="tvhint">Verbinde mit dem Gerichtssaal…</div></div>`; return; }
    const isDef = st.defs.includes(me.pid);
    const inGame = st.players.some(p => p.pid === me.pid);
    const r = myRole();
    const done = pending && !confirmed(pending) ? "sending" : (st.phase === "vote" && st.voted.includes(me.pid)) || (st.phase === "statement" && st.stmtDone) || (st.phase === "questions" && st.qsent.includes(me.pid)) || (st.phase === "reply" && st.replyDone) || (st.phase === "poll" && st.polled.includes(me.pid));
    const k = [st.phase, st.round, st.qround + "." + st.qidx, done, inGame, r ? r.role : "", st.phase === "lobby" ? st.players.length : ""].join("|");
    if (k === viewKey && !force) return tick();
    if (viewKey.split("|")[0] !== st.phase || viewKey.split("|")[2] !== String(st.qround)) { draft = ""; stopMic(); }
    viewKey = k;
    const meP = st.players.find(p => p.pid === me.pid) || { name: me.name, score: 0 };
    const tn = st.turn || { pids: [], text: "" };
    const mine = tn.pids.includes(me.pid) && !done;
    const STEPS = ["Anklage", "Aussage", "Fragen", "Urteil", "Wahrheit"];
    const bar = inGame && st.phase !== "lobby" ? `<div class="pbar">${st.step >= 0 ? `<div class="psteps">${STEPS.map((x, i) => `<span class="${i === st.step ? "on" : i < st.step ? "past" : ""}">${x}</span>`).join("")}</div>` : ""}
      <div class="pturn ${mine ? "me" : ""}">${mine ? "DU BIST DRAN" : done && tn.pids.includes(me.pid) ? "Erledigt. Warte auf die anderen." : esc(tn.text)}</div></div>` : "";
    const defName = (st.players.find(p => st.defs.includes(p.pid)) || {}).name || "";
    deadline = Date.now() + (st.left || 0);
    let h = `<div class="phone">${hdr()}${bar}`;
    if (!inGame) h += `<div class="tvhint">Checke ein<span class="dots"></span></div>`;
    else if (st.phase === "lobby") h += `<div class="card center"><h2>Du bist drin.</h2><p>${st.players.length} Leute im Saal. Warte, bis der Richter startet.</p></div>${mugHTML({ pid: me.pid, name: me.name, photo: me.photo })}<button class="ghost" id="edit">Name oder Foto ändern</button>`;
    else if (st.phase === "statement") {
      if (isDef && !done) h += `<div class="count" id="cnt"></div><h2>Deine Aussage</h2><p class="small">Erzähl dem Gericht, was an dem Abend wirklich passiert ist. Am besten einsprechen, als stündest du vor Gericht.</p>${writer("Euer Ehren, an diesem Abend war alles ganz anders…", 600, "Aussage abgeben")}${roleCard()}${caseCard()}`;
      else if (isDef) h += `<div class="card center"><h2>Aussage abgegeben.</h2><p>Jetzt bloß nicht nervös gucken.</p></div>${roleCard()}${caseCard()}`;
      else h += `<div class="card"><b>${esc(defName)}</b> macht gerade seine Aussage. Hör gut zu, gleich darfst du ihn grillen.</div>${roleCard()}${caseCard()}`;
    } else if (st.phase === "questions") {
      if (!isDef && !done) h += `<div class="count" id="cnt"></div><h2>Deine Frage an ${esc(defName)}</h2><p class="small">Frage oder Senf dazugeben. Tippen, einsprechen oder Vorschlag antippen.</p>
          ${(st.qopts || []).map((q, i) => `<button class="opt" data-i="${i}">${esc(q)}</button>`).join("")}${writer("Und warum hattest du dann…", 240, "Abschicken")}${roleCard()}${caseCard()}`;
      else if (!isDef) h += `<div class="card center"><h2>Abgeschickt.</h2><p>Mal sehen, wie er sich rausredet.</p></div>${roleCard()}${caseCard()}`;
      else h += `<div class="card center"><h2>Die Geschworenen schreiben Fragen an dich.</h2><p>Mach dich bereit. Gleich musst du antworten.</p></div>${roleCard()}${caseCard()}`;
    } else if (st.phase === "reply") {
      const cq = (st.qlist || [])[st.qidx - 1] || {};
      h += `<div class="charge"><b>Frage ${st.qidx} von ${(st.qlist || []).length} · ${esc(cq.name)}:</b><br>${esc(cq.text)}</div>`;
      if (isDef && !done) h += `<div class="count" id="cnt"></div><h2>Antworte dem Gericht!</h2>${writer("Also, zu dieser Frage…", 600, "Antwort abgeben")}${roleCard()}${caseCard()}`;
      else if (isDef) h += `<div class="card center"><h2>Antwort abgegeben.</h2></div>${roleCard()}${caseCard()}`;
      else h += `<div class="card">${esc(defName)} antwortet gerade<span class="dots"></span></div>${roleCard()}${caseCard()}`;
    } else if (st.phase === "poll") {
      if (!isDef && !done) h += `<div class="count" id="cnt"></div><h2>Reicht dir das?</h2><div class="poll"><button class="pg" data-c="g">SCHULDIG</button><button class="pf" data-c="f">UNSCHULDIG</button><button class="pw ghost" data-c="w">WEITER VERHÖREN</button></div>${roleCard()}${caseCard()}`;
      else if (!isDef) h += `<div class="card center"><h2>Gestimmt.</h2></div>${roleCard()}${caseCard()}`;
      else h += `<div class="card center"><h2>Die Geschworenen beraten, ob sie dich weiter grillen.</h2></div>${roleCard()}${caseCard()}`;
    } else if (st.phase === "vote") {
      if (done) h += `<div class="card center"><h2>Abgestimmt.</h2><p>Der Richter liest gleich das Protokoll.</p></div>`;
      else if (st.krimi && (st.kopts || []).length) h += `<div class="count" id="cnt"></div><h2>Wie ging der echte Fall aus?</h2><p class="small">Richtig getippt: +2 Punkte.</p>${(st.kopts || []).map((x, i) => `<button class="opt" data-o="${i}"><b>${"ABCD"[i]}</b> ${esc(x)}</button>`).join("")}<button class="full" id="vsub" disabled>Tipp abgeben</button>${caseCard()}`;
      else if (isDef) {
        const jur = st.players.filter(p => (st.jurors || []).includes(p.pid));
        h += `<div class="count" id="cnt"></div><h2>Wer ist der Insider?</h2><p class="small">Richtig getippt: +2 Punkte, und er geht leer aus.</p>${jur.map(p => `<button class="opt" data-ins="${esc(p.pid)}">${esc(p.name)}</button>`).join("")}<button class="full" id="vsub" disabled>Tipp abgeben</button>`;
      } else h += `<div class="count" id="cnt"></div><h2>War es ${esc(defName)}?</h2><div class="vote"><button class="g" id="vg">SCHULDIG</button><button class="f" id="vf">UNSCHULDIG</button></div>
          <input id="why" maxlength="140" placeholder="Begründung für den Richter (optional)"><button class="full" id="vsub" disabled>Abstimmen</button>${roleCard()}${caseCard()}`;
    } else if (st.phase === "verdict" && st.krimi && !(st.result && st.result.convicted != null)) {
      h += `<div class="card center">Der Richter bewertet die Verhandlung. Gleich kommt das echte Urteil<span class="dots"></span></div>`;
    } else if (st.phase === "truth" && st.krimi) {
      const v = st.result || {};
      const p = (st.lastPts || {})[me.pid] || 0;
      h += `<div class="tvhint" style="color:${v.truth ? "var(--red)" : "var(--green)"}">${v.truth ? "Er war der ECHTE TÄTER" : "Er war UNSCHULDIG"}</div><div class="card center"><h2>${p > 0 ? "+" : ""}${p} Punkte diese Runde</h2></div><div class="card"><b>Der echte Fall:</b> ${esc(v.urteil || "")}</div>`;
    } else if (st.phase === "verdict") {
      const v = st.result || {};
      h += `<div class="tvhint" style="color:${v.convicted ? "var(--red)" : "var(--green)"}">${v.convicted ? "VERURTEILT" : "FREISPRUCH"}</div><div class="card center">Gleich kommt die Wahrheit<span class="dots"></span></div>`;
    } else if (st.phase === "truth") {
      const v = st.result || {};
      const p = (st.lastPts || {})[me.pid] || 0;
      h += `<div class="tvhint" style="color:${v.truth ? "var(--red)" : "var(--green)"}">Er war ${v.truth ? "SCHULDIG" : "UNSCHULDIG"}</div><div class="card center"><h2>${p > 0 ? "+" : ""}${p} Punkte diese Runde</h2></div>${v.strafe ? `<div class="charge"><b>Strafe:</b> ${esc(v.strafe)}</div>` : ""}`;
    } else if (st.phase === "scores") {
      const sorted = st.players.slice().sort((a, b) => b.score - a.score);
      h += `<div class="card center"><h2>Platz ${sorted.findIndex(p => p.pid === me.pid) + 1} von ${sorted.length}</h2><p>${meP.score} Punkte</p></div>`;
    } else if (st.phase === "final") {
      const f = st.final || { ranking: [], titles: [] };
      const rank = f.ranking.findIndex(p => p.pid === me.pid) + 1;
      const t = f.titles.find(x => x.name === me.name);
      h += `<div class="card center"><h1>Platz ${rank}</h1><p>${meP.score} Punkte</p>${t ? `<h2 style="color:var(--gold)">${esc(t.titel)}</h2><p>${esc(t.grund)}</p>` : ""}</div>`;
    } else {
      if (st.phase === "roles") { roleOpen = true; h += `<div class="tvhint" style="font-size:26px">Lies jetzt heimlich deine geheime Karte.<br><span class="small">Nicht zeigen!</span></div>${roleCard()}${caseCard()}`; }
      else h += `<div class="tvhint">Schau auf den Fernseher.</div>${st.neu && st.phase === "evidence" ? `<div class="card"><b>${st.krimi ? "Neue Erkenntnis" : "Neues Beweisstück"}:</b> ${esc(st.neu)}</div>` : ""}${roleCard()}${caseCard()}`;
    }
    if (inGame && st.round && ["statement", "questions", "reply", "poll"].includes(st.phase) && !(st.objs || []).includes(me.pid)) h += `<button class="full objbtn" id="obj">EINSPRUCH, EUER EHREN! <small>(1x pro Fall, erscheint groß am Fernseher)</small></button>`;
    if (inGame && st.phase === "vote" && !(st.bribes || []).includes(me.pid)) h += `<button class="full ghost" id="bribe">Richter bestechen <small>(kostet 1 Punkt, 50:50 auf +3, sonst nochmal -2)</small></button>`;
    h += `<div class="small center" style="margin-top:auto">Runde ${st.round || "-"} von ${st.total} · ${meP.score} Punkte</div></div>`;
    app.innerHTML = h;
    bind(isDef);
    tick();
  }

  function tick() { const c = document.getElementById("cnt"); if (c) c.textContent = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) + " s"; }
  setInterval(tick, 500);

  function bind(isDef) {
    const ob = document.getElementById("obj");
    if (ob) ob.onclick = () => { const m = { t: "obj", pid: me.pid, round: st.round }; send(m); setTimeout(() => send(m), 1500); ob.disabled = true; ob.textContent = "Einspruch eingelegt!"; if (navigator.vibrate) navigator.vibrate(80); };
    const bb = document.getElementById("bribe");
    if (bb) bb.onclick = () => { const m = { t: "bribe", pid: me.pid, round: st.round }; send(m); setTimeout(() => send(m), 1500); bb.disabled = true; bb.textContent = "Umschlag unter dem Tisch übergeben…"; };
    const ed = document.getElementById("edit"); if (ed) ed.onclick = () => { me.joined = false; viewKey = "join"; joinView(); };
    const role = document.getElementById("role"); if (role) role.ontoggle = () => roleOpen = role.open;
    const ak = document.getElementById("akte"); if (ak) ak.ontoggle = () => akteOpen = ak.open;
    const txt = document.getElementById("txt");
    if (txt) { txt.value = draft; txt.oninput = () => draft = txt.value; }
    document.querySelectorAll(".opt[data-i]").forEach(b => b.onclick = () => { txt.value = draft = b.textContent; txt.focus(); });
    const sub = document.getElementById("sub");
    if (sub) sub.onclick = () => {
      const t = (txt.value || "").trim(); if (!t) { toast("Erst was schreiben oder einsprechen."); return; }
      stopMic();
      const type = st.phase === "statement" ? "stmt" : st.phase === "questions" ? "q" : "reply";
      submit({ t: type, text: t }); draft = "";
      sub.disabled = true; sub.textContent = "Wird übermittelt…";
    };
    const mic = document.getElementById("mic");
    if (mic && txt) mic.onclick = () => {
      if (rec) { stopMic(); mic.classList.remove("on"); mic.textContent = "Einsprechen"; return; }
      try {
        rec = new SR(); rec.lang = "de-DE"; rec.continuous = true; rec.interimResults = true;
        const base = txt.value ? txt.value.trim() + " " : "";
        rec.onresult = e => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; txt.value = draft = base + t; };
        rec.onend = () => { rec = null; mic.classList.remove("on"); mic.textContent = "Einsprechen"; };
        rec.onerror = ev => { toast(ev.error === "not-allowed" ? "Mikro nicht erlaubt. Nimm das Mikro der Tastatur." : "Spracherkennung hakt. Nimm das Mikro der Tastatur."); };
        rec.start(); mic.classList.add("on"); mic.textContent = "Ich höre zu… (antippen zum Stoppen)";
      } catch (e) { rec = null; toast("Geht hier nicht. Nimm das Mikro der Tastatur."); }
    };
    document.querySelectorAll(".poll button").forEach(b => b.onclick = () => { submit({ t: "poll", c: b.dataset.c }); document.querySelectorAll(".poll button").forEach(x => x.disabled = true); b.textContent = "Wird übermittelt…"; });
    const vg = document.getElementById("vg"), vf = document.getElementById("vf"), vs = document.getElementById("vsub");
    const ins = document.querySelectorAll(".opt[data-ins]");
    const kos = document.querySelectorAll(".opt[data-o]");
    if (vs && kos.length) {
      sel = { g: null, ins: null, o: null };
      kos.forEach(o => o.onclick = () => { sel.o = +o.dataset.o; kos.forEach(x => x.classList.toggle("sel", x === o)); vs.disabled = false; });
      vs.onclick = () => { submit({ t: "vote", o: sel.o }); vs.disabled = true; vs.textContent = "Wird übermittelt…"; };
    } else if (vs) {
      sel = { g: null, ins: null };
      const upd = () => {
        if (vg) { vg.classList.toggle("sel", sel.g === true); vf.classList.toggle("sel", sel.g === false); vg.classList.toggle("dim", sel.g === false); vf.classList.toggle("dim", sel.g === true); }
        ins.forEach(o => o.classList.toggle("sel", o.dataset.ins === sel.ins));
        vs.disabled = vg ? sel.g === null : !sel.ins;
      };
      if (vg) { vg.onclick = () => { sel.g = true; upd(); }; vf.onclick = () => { sel.g = false; upd(); }; }
      ins.forEach(o => o.onclick = () => { sel.ins = o.dataset.ins; upd(); });
      vs.onclick = () => { const w = document.getElementById("why"); submit({ t: "vote", g: isDef ? null : sel.g, ins: isDef ? sel.ins : null, why: w ? w.value : "" }); vs.disabled = true; vs.textContent = "Wird übermittelt…"; };
      upd();
    }
  }

  function joinView() {
    app.innerHTML = `<div class="phone">${hdr()}
      <h1>Einchecken im Gerichtssaal</h1>
      <div class="card"><label for="nm"><b>Dein Name</b></label><input id="nm" maxlength="16" autocomplete="off" placeholder="z.B. Dennis"></div>
      <div class="card"><b>Fahndungsfoto</b> <span class="small">(optional, erscheint auf dem Fernseher)</span>
        <div class="photo" style="margin-top:10px"><div id="pv">${mugHTML({ name: me.name || "?", photo: me.photo })}</div>
        <label style="flex:1"><input id="ph" type="file" accept="image/*" capture="user" style="display:none"><span style="display:block;text-align:center;padding:14px;border:2px solid rgba(255,255,255,.35);border-radius:14px;font-weight:800">Selfie machen</span></label></div></div>
      <div class="card"><label for="vc"><b>Deine Stimme im Gerichtssaal</b></label><p class="small" style="margin:4px 0 8px">Damit liest der Fernseher deine Fragen und Antworten vor.</p>
        <div style="display:flex;gap:8px"><select id="vc">${VOICES.map(v => `<option value="${v.id}" ${v.id === (me.voice || "normal") ? "selected" : ""}>${esc(v.label)}</option>`).join("")}</select><button class="ghost" id="vtest" style="white-space:nowrap">Anhören</button></div></div>
      <button class="full" id="go">Einchecken</button>
      <div class="small center">Raum ${esc(code)}</div></div>`;
    const nm = document.getElementById("nm"); nm.value = me.name || "";
    const vc = document.getElementById("vc");
    vc.onchange = () => { me.voice = vc.value; };
    document.getElementById("vtest").onclick = () => {
      try { const pv = voiceOf(vc.value); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance("Euer Ehren, ich war das nicht."); u.lang = "de-DE"; const dv = speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)); if (dv.length) u.voice = dv[pv.v % dv.length]; u.pitch = pv.pitch; u.rate = pv.rate; speechSynthesis.speak(u); } catch (e) { toast("Vorhören geht hier nicht. Auf dem Fernseher klappt es trotzdem."); }
    };
    document.getElementById("ph").onchange = e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const img = new Image(); const url = URL.createObjectURL(f);
      img.onload = () => {
        const s = 200, cv = document.createElement("canvas"); cv.width = cv.height = s;
        const m = Math.min(img.width, img.height);
        cv.getContext("2d").drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s);
        me.photo = cv.toDataURL("image/jpeg", 0.7); URL.revokeObjectURL(url);
        document.getElementById("pv").innerHTML = mugHTML({ name: nm.value || "?", photo: me.photo });
      };
      img.onerror = () => toast("Foto ging nicht, egal.");
      img.src = url;
    };
    document.getElementById("go").onclick = () => {
      const n = nm.value.trim(); if (!n) { toast("Name fehlt."); return; }
      me.name = n.slice(0, 16); me.voice = vc.value; me.joined = true; saveMe();
      try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {}
      send({ t: "join", pid: me.pid, name: me.name, photo: me.photo, voice: me.voice, fresh: true });
      viewKey = ""; render(true);
    };
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { try { if (navigator.wakeLock && me.joined) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {} } });

  render();
  (async function go() {
    try { client = await connect(bIdx); }
    catch (e) { app.innerHTML = `<div class="phone">${hdr()}<div class="tvhint">Keine Verbindung.</div><button class="full" onclick="location.reload()">Nochmal versuchen</button></div>`; return; }
    const sub = () => client.subscribe([T + "/state", T + "/p/" + me.pid], { qos: 1 });
    sub(); client.on("connect", sub);
    client.on("message", (topic, buf) => {
      let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
      if (topic.endsWith("/state")) {
        if (st && st.round !== m.round) roleOpen = false; st = m;
        if (me.joined && (m.kicked || []).includes(me.pid)) { me.joined = false; saveMe(); toast("Du wurdest aus dem Saal entfernt. Neu einchecken?", 4000); }
      } else priv = m;
      render();
    });
    if (me.joined) send({ t: "join", pid: me.pid, name: me.name, photo: me.photo, voice: me.voice });
    send({ t: "hello", pid: me.pid });
  })();
}
})();
