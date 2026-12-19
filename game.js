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

function mugHTML(p, cls) {
  const ph = p && p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc((p && p.name || "?").slice(0, 1).toUpperCase());
  return `<div class="mug ${cls || ""}" data-pid="${esc(p && p.pid)}"><div class="ph">${ph}</div><div class="nm">${esc(p && p.name)}</div>${p && p.score != null && cls !== "big" ? `<div class="sc">${p.score} Pkt</div>` : ""}</div>`;
}

if (params.has("r")) phoneMain(); else hostMain();

/* =====================================================================
   HOST (Fernseher / Laptop)
   ===================================================================== */
function hostMain() {
  let S = load("kig_host", null);
  let client = null, skipFn = null, live = null, liveTimer = null, voice = null;
  const persist = () => save("kig_host", S);

  function newState() {
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    let code = ""; for (let i = 0; i < 4; i++) code += L[Math.floor(Math.random() * L.length)];
    return { code, b: 0, phase: "lobby", round: 0, total: 4, players: {}, order: [], rd: null, used: [], nextDef: null, charges: [], history: [], voice: true, voiceName: "", lastPts: {}, final: null };
  }
  if (!S || !S.code) S = newState();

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
  function drumroll(on) {
    try {
      if (!on) { if (roll) { roll.g.gain.setTargetAtTime(0, actx().currentTime, 0.05); roll.s.stop(actx().currentTime + 0.3); roll = null; } return; }
      if (roll) return;
      const c = actx(); const s = c.createBufferSource(); s.buffer = noise(c, 2); s.loop = true;
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 180; f.Q.value = 0.7;
      const g = c.createGain(); g.gain.value = 0.0;
      const lfo = c.createOscillator(); lfo.frequency.value = 17; const lg = c.createGain(); lg.gain.value = 0.35;
      lfo.connect(lg).connect(g.gain); lfo.start();
      s.connect(f).connect(g).connect(c.destination); s.start();
      roll = { s, g };
    } catch (e) {}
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
  function speak(text) {
    text = String(text || "").replace(/[*_#"„“]/g, "");
    if (!S.voice || !window.speechSynthesis) { setTalking(true); return wait(readMs(text)).then(() => setTalking(false)); }
    return new Promise(res => {
      speechSynthesis.cancel();
      const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
      let i = 0, finished = false, safety;
      const fin = () => { if (finished) return; finished = true; clearTimeout(safety); try { speechSynthesis.cancel(); } catch (e) {} setTalking(false); if (skipFn === fin) skipFn = null; res(); };
      skipFn = fin;
      safety = setTimeout(fin, readMs(text) * 1.6 + 6000);
      setTalking(true);
      const next = () => {
        if (finished) return;
        if (i >= parts.length) return fin();
        const p = parts[i++].trim(); if (!p) return next();
        const u = new SpeechSynthesisUtterance(p);
        u.lang = "de-DE"; if (voice) u.voice = voice; u.rate = 1.02; u.pitch = 0.8;
        u.onend = () => setTimeout(next, 120); u.onerror = () => setTimeout(next, 50);
        speechSynthesis.speak(u);
      };
      next();
    });
  }
  function skip() { if (skipFn) skipFn(); }

  /* ---------- Netzwerk ---------- */
  const T = () => PREFIX + S.code;
  function publicState() {
    const rd = S.rd || {};
    const o = {
      v: 1, phase: S.phase, round: S.round, total: S.total, code: S.code,
      players: S.order.map(pid => ({ pid, name: S.players[pid].name, score: S.players[pid].score })),
      defs: rd.defs || [], charge: rd.charge || "", twist: rd.twist || "", twistName: rd.twist ? C.twists[rd.twist].name : "",
      submitted: Object.keys(rd.texts || {}), voted: Object.keys(rd.votes || {}),
      left: live && live.end ? Math.max(0, live.end - Date.now()) : 0,
      lastPts: S.lastPts || {}
    };
    if (S.phase === "vote") o.options = (rd.statements || []).map(s => ({ sid: s.sid, text: s.text }));
    if (rd.verdict && ["verdict", "reveal", "scores"].includes(S.phase)) o.verdict = { guilty: rd.verdict.guilty, strafe: rd.verdict.strafe };
    if (S.phase === "final" && S.final) o.final = S.final;
    return o;
  }
  let pubT = null;
  function broadcast() { clearTimeout(pubT); pubT = setTimeout(() => { if (client) client.publish(T() + "/state", JSON.stringify(publicState()), { qos: 1, retain: true }); persist(); }, 60); }
  function sendPrivate(pid, data) { if (client) client.publish(T() + "/p/" + pid, JSON.stringify(data), { qos: 1, retain: true }); }

  function onMsg(topic, buf) {
    let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
    if (!m || typeof m.pid !== "string") return;
    const pid = m.pid.slice(0, 40);
    if (m.t === "join") {
      const name = String(m.name || "").trim().slice(0, 16) || "Namenlos";
      const p = S.players[pid];
      if (p) { p.name = name; if (m.photo) p.photo = m.photo; }
      else { if (S.order.length >= 12) return; S.players[pid] = { pid, name, photo: typeof m.photo === "string" && m.photo.startsWith("data:image/") && m.photo.length < 120000 ? m.photo : "", score: 0 }; S.order.push(pid); blip(); }
      refreshStage(); broadcast();
    } else if (m.t === "text" && S.phase === "write" && S.rd && m.round === S.round && S.players[pid]) {
      S.rd.texts[pid] = String(m.text || "").trim().slice(0, 400) || "...";
      blip(); updateLive(); broadcast();
    } else if (m.t === "vote" && S.phase === "vote" && S.rd && m.round === S.round && S.players[pid]) {
      S.rd.votes[pid] = { g: typeof m.g === "boolean" ? m.g : null, best: typeof m.best === "string" ? m.best : null };
      blip(); updateLive(); broadcast();
    } else if (m.t === "hello") broadcast();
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
    app.innerHTML = `<div class="setup">
      <h1 style="font-size:56px">Richter Gnadenlos</h1>
      <div class="small">Die KI-Gerichtsshow. Diese Seite gehört auf den Fernseher. Die Handys scannen gleich den QR-Code.</div>
      <div class="row"><label for="aimode">KI-Richter</label>
        <select id="aimode">
          <option value="puter">Claude über Puter (kostenlos, einmal anmelden)</option>
          <option value="key">Claude mit eigenem Anthropic-API-Key</option>
          <option value="off">Ohne KI (eingebauter Notfall-Richter)</option>
        </select></div>
      <div class="row" id="keyrow"><label for="apikey">Anthropic-API-Key</label><input id="apikey" type="password" autocomplete="off" placeholder="sk-ant-..."></div>
      <div class="row"><button id="aitest" class="ghost">KI testen (Anmeldung bei Puter erscheint hier)</button><div id="aires" class="small"></div></div>
      <div class="row"><label for="voicesel">Stimme des Richters</label>
        <select id="voicesel"><option value="">Automatisch</option>${vs.map(v => `<option ${v.name === S.voiceName ? "selected" : ""}>${esc(v.name)}</option>`).join("")}<option value="__off">Stumm (nur Text)</option></select>
        <button id="voicetest" class="ghost">Stimme anhören</button></div>
      <div class="row"><label for="rounds">Runden</label><select id="rounds">${[3, 4, 5, 6].map(n => `<option ${n === S.total ? "selected" : ""}>${n}</option>`).join("")}</select><div class="small">4 Runden sind etwa 15 bis 20 Minuten.</div></div>
      <button id="open" style="font-size:22px;min-height:64px">${running ? "Spiel fortsetzen" : "Gerichtssaal öffnen"}</button>
      ${running ? `<button id="reset" class="ghost">Neues Spiel (alles löschen)</button>` : ""}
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
    const rs = document.getElementById("reset");
    if (rs) rs.onclick = () => { S = newState(); persist(); setupScreen(); };
    document.getElementById("open").onclick = async () => {
      actx();
      if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }
      if (AI.mode === "puter") AI.loadPuter().catch(() => {});
      const btn = document.getElementById("open"); btn.disabled = true; btn.textContent = "Verbinde…";
      try {
        client = await connectAny();
      } catch (e) { btn.disabled = false; btn.textContent = "Nochmal versuchen"; toast("Keine Verbindung zum Nachrichtendienst. Internet prüfen.", 5000); return; }
      client.subscribe(T() + "/in", { qos: 1 });
      client.on("message", onMsg);
      client.on("connect", () => { client.subscribe(T() + "/in", { qos: 1 }); broadcast(); });
      buildTV();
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
    <ellipse cx="200" cy="205" rx="88" ry="102" fill="url(#sk)"/>
    <g fill="#f4f0e6" stroke="#cfc6b4" stroke-width="3">${[118, 146, 174, 200, 226, 254, 282].map((x, i) => `<circle cx="${x}" cy="${118 - Math.sin(i / 6 * Math.PI) * 22}" r="26"/>`).join("")}<circle cx="114" cy="150" r="22"/><circle cx="286" cy="150" r="22"/></g>
    <circle cx="150" cy="238" r="16" fill="#ff5a6a" opacity=".35"/><circle cx="250" cy="238" r="16" fill="#ff5a6a" opacity=".35"/>
    <g class="eye"><ellipse cx="166" cy="198" rx="17" ry="13" fill="#fff"/><circle cx="169" cy="200" r="7.5" fill="#1c0306"/></g>
    <g class="eye"><ellipse cx="234" cy="198" rx="17" ry="13" fill="#fff"/><circle cx="231" cy="200" r="7.5" fill="#1c0306"/></g>
    <path d="M146 206 q20 14 40 0 M214 206 q20 14 40 0" fill="none" stroke="#222" stroke-width="3"/>
    <path d="M186 206 h28" stroke="#222" stroke-width="3"/>
    <rect class="brow l" x="146" y="170" width="42" height="10" rx="5" fill="#6b5a48"/>
    <rect class="brow r" x="212" y="170" width="42" height="10" rx="5" fill="#6b5a48"/>
    <path d="M200 205 q-14 30 -4 36 q6 4 14 0" fill="none" stroke="#b86a48" stroke-width="4" stroke-linecap="round"/>
    <ellipse class="mouth" cx="200" cy="268" rx="28" ry="11" fill="#5a0a14"/>
    <g class="gavel"><rect x="318" y="300" width="14" height="120" rx="6" fill="#8a5326" transform="rotate(-25 325 400)"/>
      <rect x="282" y="270" width="96" height="44" rx="10" fill="#5a3010" stroke="#3a1c08" stroke-width="3" transform="rotate(-25 325 400)"/>
      <circle cx="330" cy="405" r="22" fill="#ffd2b0"/></g>
  </svg>`;
  function buildTV() {
    app.innerHTML = `<div class="tv">
      <div class="topbar"><span>Richter Gnadenlos · Die KI-Gerichtsshow</span><span id="rinfo"></span><span>Code <span class="code">${esc(S.code)}</span></span></div>
      <div class="bench"><div class="judge">${JUDGE}</div><div class="desk"><div class="plate">RICHTER GNADENLOS</div></div></div>
      <div class="stage" id="stage"></div>
    </div>
    <div class="ctrl"><button id="bskip">Weiter</button><button id="bsnd">${S.voice ? "Stimme an" : "Stimme aus"}</button><button id="bfs">Vollbild</button></div>`;
    document.getElementById("bskip").onclick = skip;
    document.getElementById("bsnd").onclick = e => { S.voice = !S.voice; e.target.textContent = S.voice ? "Stimme an" : "Stimme aus"; if (!S.voice) speechSynthesis.cancel(); persist(); };
    document.getElementById("bfs").onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
  }
  document.addEventListener("keydown", e => { if (!document.getElementById("stage")) return; if (["Space", "Enter", "ArrowRight"].includes(e.code)) { if (document.activeElement && document.activeElement.tagName === "BUTTON" && e.code !== "ArrowRight") return; e.preventDefault(); skip(); } });

  const stage = () => document.getElementById("stage");
  const P = pid => S.players[pid] || { pid, name: "?", score: 0 };
  const names = pids => pids.map(p => P(p).name).join(" und ");
  function joinURL() { return location.origin + location.pathname + "?r=" + S.code + "&b=" + S.b + (OVERRIDE ? "&broker=" + encodeURIComponent(OVERRIDE) : ""); }

  function refreshStage() {
    const st = stage(); if (!st) return;
    const ri = document.getElementById("rinfo"); if (ri) ri.textContent = S.round ? `Runde ${S.round} von ${S.total}` : "";
    if (S.phase === "lobby") {
      let qr = "";
      try { const q = qrcode(0, "M"); q.addData(joinURL()); q.make(); qr = `<img src="${q.createDataURL(8, 0)}" alt="QR-Code">`; } catch (e) { qr = "QR fehlt"; }
      const n = S.order.length;
      st.innerHTML = `<div class="kicker">Alle Angeklagten bitte einchecken</div>
        <h1>Handy raus.<br>QR scannen.</h1>
        <div class="lobby"><div><div class="qr">${qr}</div><div class="url">${esc(joinURL())}</div></div>
        <div><div class="lineup">${S.order.map(pid => mugHTML(P(pid))).join("") || `<div class="say">Noch niemand da. Feiglinge.</div>`}</div></div></div>
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button id="bstart" ${n < 3 ? "disabled" : ""} style="font-size:22px">Verhandlung starten (${n} Spieler)</button>
        <button id="bbot" class="ghost">Testspieler hinzufügen</button><span class="small">${n < 3 ? "Mindestens 3 Spieler" : ""}</span></div>`;
      document.getElementById("bstart").onclick = () => runGame();
      document.getElementById("bbot").onclick = addBot;
    }
  }

  function addBot() {
    const nm = rnd(["Kevin", "Dennis", "Marco", "Sascha", "Timo", "Jens", "Basti", "Olli"]) + " (Bot)";
    const pid = "bot" + Math.random().toString(36).slice(2, 7);
    S.players[pid] = { pid, name: nm, photo: "", score: 0, bot: true }; S.order.push(pid); refreshStage(); broadcast();
  }
  function botAct() {
    const rd = S.rd; if (!rd) return;
    S.order.filter(pid => S.players[pid].bot).forEach(pid => {
      setTimeout(() => {
        if (S.phase === "write" && rd === S.rd && !rd.texts[pid]) {
          rd.texts[pid] = rd.defs.includes(pid) ? rnd(["Ich war das nicht, ich war auf Klo. Sechs Stunden.", "Euer Ehren, das war mein böser Zwilling.", "Ich bekenne mich schuldig, aber nur aus Langeweile."]) : rnd(["Ich hab alles gesehen, er hat dabei gestöhnt.", "Er hat mir danach 5 Euro gegeben, damit ich schweige.", "Ich kenne ihn seit 20 Jahren, das ist noch harmlos.", "Seine Mutter hat es mir erzählt. Im Bett."]);
          updateLive(); broadcast();
        } else if (S.phase === "vote" && rd === S.rd && !rd.votes[pid]) {
          const opts = rd.statements.filter(s => s.pid !== pid);
          rd.votes[pid] = { g: rd.defs.includes(pid) ? null : Math.random() < 0.6, best: opts.length ? rnd(opts).sid : null };
          updateLive(); broadcast();
        }
      }, 2000 + Math.random() * 6000);
    });
  }

  function setPhase(ph) { S.phase = ph; broadcast(); }
  function startLive(sec, doneFn) { live = { end: Date.now() + sec * 1000, doneFn }; }
  function updateLive() {
    const tm = document.getElementById("tmr");
    if (tm && live) { const s = Math.ceil(Math.max(0, live.end - Date.now()) / 1000); tm.textContent = s; tm.classList.toggle("low", s <= 10); }
    const rd = S.rd; if (!rd) return;
    document.querySelectorAll("#stage .lineup .mug").forEach(el => {
      const pid = el.dataset.pid; const ok = S.phase === "write" ? !!rd.texts[pid] : S.phase === "vote" ? !!rd.votes[pid] : false;
      el.classList.toggle("done", ok); el.classList.toggle("wait", !ok);
    });
  }
  function waitPhase(sec, allDone) {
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
        if (s <= 5 && s !== lastTick && s > 0) { lastTick = s; blip(); }
        if (left <= 0 || allDone()) setTimeout(done, allDone() ? 900 : 0);
      }, 250);
    });
  }

  /* ---------- KI-Teile mit Fallback ---------- */
  function fill(t, defs) {
    const others = S.order.filter(p => !defs.includes(p));
    return t.replace(/\{A\}/g, names(defs)).replace(/\{B\}/g, () => others.length ? P(rnd(others)).name : "der Nachbar");
  }
  async function makeCharge(defs) {
    const ex = shuffle(C.anklagen).slice(0, 4).map(a => "- " + fill(a, defs)).join("\n");
    try {
      const j = await AI.askJSON(`Spieler im Raum: ${S.order.map(p => P(p).name).join(", ")}.
Angeklagt ${defs.length > 1 ? "sind gemeinsam" : "ist"}: ${names(defs)}.
Erfinde eine NEUE absurde, schwarzhumorige, versaute Anklage in 1 bis 2 Sätzen, maximal 40 Wörter. Du darfst einen anderen Spieler aus dem Raum als Opfer oder Mittäter einbauen.
Stil wie diese Beispiele, aber nicht kopieren:
${ex}
Bisherige Anklagen heute, nicht wiederholen: ${S.charges.join(" | ") || "keine"}
Format: {"anklage":"...","paragraph":"erfundener Paragraph, z.B. § 69 Partystrafgesetzbuch"}`, 18000);
      if (j.anklage && String(j.anklage).length > 15) return { charge: String(j.anklage).slice(0, 320), para: String(j.paragraph || rnd(C.paragraphen)).slice(0, 80), ai: true };
    } catch (e) { console.warn("Anklage-KI:", e); }
    const unused = C.anklagen.filter(a => !S.charges.includes(fill(a, defs)));
    return { charge: fill(rnd(unused.length ? unused : C.anklagen), defs), para: rnd(C.paragraphen), ai: false };
  }

  async function makeVerdict(rd) {
    const votesG = Object.values(rd.votes).filter(v => v.g === true).length;
    const votesF = Object.values(rd.votes).filter(v => v.g === false).length;
    const stmts = rd.statements.map(s => `${s.sid}: "${s.text}"`).join("\n") || "(keine Zeugenaussagen)";
    const defs = rd.defs.map(d => `Verteidigung von ${P(d).name}: "${rd.texts[d] || "schweigt"}"`).join("\n");
    try {
      const j = await AI.askJSON(`Fall: ${rd.charge}
Angeklagt: ${names(rd.defs)}
Spieler im Raum: ${S.order.map(p => P(p).name).join(", ")}
Twist dieser Runde: ${C.twists[rd.twist].name}.${rd.twist === "laune" ? " Du bist extrem schlecht gelaunt und urteilst besonders hart und gemein." : ""}
Zeugenaussagen, anonym mit ID:
${stmts}
${defs}
Abstimmung der Jury: ${votesG} schuldig, ${votesF} unschuldig.
Aufgabe: Bewerte Witz, Dreistigkeit und Überzeugungskraft. Du entscheidest selbst, die Jury ist nur ein Hinweis. Eine brillante Verteidigung kann einen Freispruch holen, eine schwache macht alles schlimmer. Beziehe dich in der Begründung auf konkrete Aussagen.
Format:
{"schuldig":true,"begruendung":"2 bis 3 kurze, gnadenlos fiese Sätze, die den Angeklagten roasten","strafe":"absurde, peinliche Strafe für ${names(rd.defs)}, sofort im Wohnzimmer umsetzbar, max 25 Wörter, Trinken höchstens als Option","beste_aussage":"ID der witzigsten Zeugenaussage","kommentare":{"A":"Kommentar zur Aussage, max 12 Wörter"},"meineid":null}
Für meineid: die ID einer Aussage, die so dreist gelogen ist, dass ihr Verfasser selbst angeklagt wird, sonst null. Nicht dieselbe wie beste_aussage. Gib für jede ID einen Kommentar.`, 32000);
      if (typeof j.schuldig !== "boolean" || !j.begruendung) throw new Error("unvollständig");
      const ids = rd.statements.map(s => s.sid);
      return {
        guilty: j.schuldig, reason: String(j.begruendung).slice(0, 500), strafe: String(j.strafe || fill(rnd(C.strafen), rd.defs)).slice(0, 240),
        best: ids.includes(j.beste_aussage) ? j.beste_aussage : null,
        comments: j.kommentare && typeof j.kommentare === "object" ? j.kommentare : {},
        meineid: ids.includes(j.meineid) && j.meineid !== j.beste_aussage ? j.meineid : null, ai: true
      };
    } catch (e) { console.warn("Urteil-KI:", e); }
    let guilty = votesG > votesF || (votesG === votesF && (rd.twist === "laune" || Math.random() < 0.5));
    const comments = {}; const pool = shuffle(C.kommentare); rd.statements.forEach((s, i) => comments[s.sid] = pool[i % pool.length]);
    return { guilty, reason: rnd(guilty ? C.schuldig : C.freispruch), strafe: fill(rnd(C.strafen), rd.defs), best: null, comments, meineid: null, ai: false };
  }

  /* ---------- Spielablauf ---------- */
  let running = false;
  async function runGame() {
    if (running) return; running = true;
    if (S.round === 0) {
      S.order.forEach(p => S.players[p].score = 0); S.used = []; S.charges = []; S.history = [];
      setPhase("intro");
      stage().innerHTML = `<div class="kicker">Die Verhandlung beginnt</div><h1>Ruhe<br>im Saal!</h1><div class="lineup">${S.order.map(p => mugHTML(P(p))).join("")}</div>`;
      gavel(3); sting(); setAngry(true);
      await wait(900);
      await speak(C.intro);
      setAngry(false);
    }
    while (S.round < S.total) { await playRound(); }
    await finale();
    running = false;
  }

  function chooseDefs(last) {
    const ids = S.order.slice();
    if (last && ids.length >= 4) {
      const sorted = shuffle(ids).sort((a, b) => P(b).score - P(a).score);
      return { defs: sorted.slice(0, 2), twist: "sammelklage" };
    }
    let twist = S.round === 1 ? "normal" : rnd(["bestochen", "doppelt", "laune", "bestochen", "normal"]);
    let d = null;
    if (S.nextDef && ids.includes(S.nextDef)) d = S.nextDef;
    else {
      const fresh = ids.filter(p => !S.used.includes(p));
      const lastDefs = S.history.length ? S.history[S.history.length - 1].defs : [];
      d = rnd(fresh.length ? fresh : ids.filter(p => !lastDefs.includes(p)).length ? ids.filter(p => !lastDefs.includes(p)) : ids);
    }
    return { defs: [d], twist };
  }

  async function playRound() {
    S.round++;
    const last = S.round === S.total;
    let { defs, twist } = chooseDefs(last);
    S.nextDef = null;
    defs.forEach(d => S.used.push(d));
    const witnesses = S.order.filter(p => !defs.includes(p));
    let bribed = null;
    if (twist === "bestochen") { if (witnesses.length >= 2) bribed = rnd(witnesses); else twist = "normal"; }

    // Aufruf
    S.rd = { r: S.round, defs, twist, bribed, charge: "", para: "", texts: {}, votes: {}, statements: [], verdict: null };
    setPhase("call");
    document.getElementById("rinfo").textContent = `Runde ${S.round} von ${S.total}`;
    stage().innerHTML = `<div class="kicker">Runde ${S.round} von ${S.total}</div><h1>Der nächste Fall<br>wird aufgerufen<span class="dots"></span></h1>`;
    drumroll(true);
    const [ch] = await Promise.all([makeCharge(defs), sleep(2500)]);
    drumroll(false);
    S.rd.charge = ch.charge; S.rd.para = ch.para; S.charges.push(ch.charge);

    // Anklage
    setPhase("charge");
    document.body.insertAdjacentHTML("beforeend", `<div class="flash"></div>`); setTimeout(() => document.querySelector(".flash")?.remove(), 600);
    gavel(2); sting();
    stage().innerHTML = `<div class="kicker">Anklage gemäß ${esc(S.rd.para)}</div>
      <div class="defs">${defs.map(d => mugHTML(P(d), "big")).join("")}<h1 style="color:var(--gold)">ANGE&shy;KLAGT</h1></div>
      <div class="panel"><div class="say">${esc(S.rd.charge)}</div></div>
      ${twist !== "normal" ? `<div><span class="twist">${esc(C.twists[twist].name)}</span> <span class="say" style="font-size:clamp(16px,1.5vw,24px)">${esc(C.twists[twist].text)}</span></div>` : ""}`;
    await speak(`Angeklagt ${defs.length > 1 ? "sind" : "ist"} ${names(defs)}. ${S.rd.charge}`);
    if (twist !== "normal") { setAngry(true); await speak(C.twists[twist].name + "! " + C.twists[twist].text); setAngry(false); }

    // Schreiben
    S.order.forEach(p => sendPrivate(p, { round: S.round, bribed: p === bribed }));
    setPhase("write");
    const wsec = 90;
    stage().innerHTML = `<div class="kicker">Zeugen: belastet ${esc(names(defs))}. Angeklagte: verteidigt euch.</div>
      <div style="display:flex;gap:30px;align-items:center"><div class="timer" id="tmr">${wsec}</div><h2>Schreibt jetzt<br>auf euren Handys!</h2></div>
      <div class="panel"><div class="say" style="font-size:clamp(18px,1.6vw,28px)">${esc(S.rd.charge)}</div></div>
      <div class="lineup">${S.order.map(p => mugHTML(P(p), "wait")).join("")}</div>`;
    broadcast(); botAct();
    await waitPhase(wsec, () => S.order.every(p => S.rd.texts[p]));

    // Verhandlung
    const rd = S.rd;
    rd.statements = shuffle(witnesses.filter(p => rd.texts[p])).map((p, i) => ({ sid: "ABCDEFGHIJKL"[i], pid: p, text: rd.texts[p] }));
    setPhase("hearing");
    gavel(1);
    stage().innerHTML = `<div class="kicker">Die Beweisaufnahme</div><h1>Die Zeugen<br>haben das Wort.</h1>`;
    await speak(rd.statements.length ? "Die Beweisaufnahme. Wir hören die Zeugen." : "Kein einziger Zeuge hat etwas gesagt. Feiglinge, alle miteinander.");
    for (const s of rd.statements) {
      stage().innerHTML = `<div class="kicker">Zeugenaussage gegen ${esc(names(defs))}</div><div class="ev" style="color:var(--gold);font-size:clamp(30px,3vw,52px)">Beweisstück ${s.sid}</div>
        <div class="panel"><div class="say">${esc(s.text)}</div></div>`;
      await speak(`Beweisstück ${s.sid}. ${s.text}`);
      await wait(900);
    }
    for (const d of defs) {
      setAngry(true);
      stage().innerHTML = `<div class="kicker">Das letzte Wort</div><div class="defs">${mugHTML(P(d), "big")}<h2>Die Verteidigung</h2></div>
        <div class="panel"><div class="say">${esc(rd.texts[d] || "Der Angeklagte schweigt. Das Gericht wertet das als Geständnis.")}</div></div>`;
      await speak(`${P(d).name} sagt zu seiner Verteidigung: ${rd.texts[d] || "nichts. Der Angeklagte schweigt."}`);
      setAngry(false);
      await wait(700);
    }

    // Abstimmung
    setPhase("vote");
    const vsec = 45;
    stage().innerHTML = `<div class="kicker">Die Jury stimmt ab</div>
      <div style="display:flex;gap:30px;align-items:center"><div class="timer" id="tmr">${vsec}</div><h2>Schuldig oder nicht?<br>Und welche Aussage war die beste?</h2></div>
      <div class="lineup">${S.order.map(p => mugHTML(P(p), "wait")).join("")}</div>`;
    broadcast(); botAct();
    speak("Die Jury stimmt jetzt ab. Schuldig oder unschuldig. Und welche Aussage war die beste.");
    await waitPhase(vsec, () => S.order.every(p => rd.votes[p]));

    // Beratung
    setPhase("deliberate");
    stage().innerHTML = `<div class="kicker">Die Jury hat gesprochen</div><h1>Der Richter<br>berät sich<span class="dots"></span></h1><div class="say">Er bewertet jede einzelne Aussage. Gnadenlos.</div>`;
    drumroll(true);
    const [v] = await Promise.all([makeVerdict(rd), sleep(4000)]);
    drumroll(false);
    rd.verdict = v;

    // Punkte
    const mult = rd.twist === "doppelt" ? 2 : 1;
    const pts = {}; S.order.forEach(p => pts[p] = 0);
    const voteCount = {}; Object.values(rd.votes).forEach(x => { if (x.best) voteCount[x.best] = (voteCount[x.best] || 0) + 1; });
    if (!v.best && rd.statements.length) {
      const max = Math.max(0, ...Object.values(voteCount));
      const top = rd.statements.filter(s => (voteCount[s.sid] || 0) === max && max > 0);
      v.best = top.length ? rnd(top).sid : null;
    }
    rd.statements.forEach(s => { pts[s.pid] += (voteCount[s.sid] || 0); if (s.sid === v.best) pts[s.pid] += 3; if (s.sid === v.meineid) pts[s.pid] -= 2; });
    Object.entries(rd.votes).forEach(([p, x]) => { if (x.g === v.guilty && pts[p] != null) pts[p] += 1; });
    if (!v.guilty) defs.forEach(d => pts[d] += 3);
    if (bribed && !v.guilty) pts[bribed] += 3;
    Object.keys(pts).forEach(p => { pts[p] *= mult; if (S.players[p]) S.players[p].score += pts[p]; });
    S.lastPts = pts;
    const mein = v.meineid ? rd.statements.find(s => s.sid === v.meineid) : null;
    if (mein && S.round < S.total) S.nextDef = mein.pid;
    S.history.push({ defs, charge: rd.charge, guilty: v.guilty, best: v.best ? P(rd.statements.find(s => s.sid === v.best).pid).name : null });

    // Urteil
    setPhase("verdict");
    gavel(3);
    setTimeout(() => (v.guilty ? wahwah : fanfare)(), 500);
    document.body.insertAdjacentHTML("beforeend", `<div class="flash"></div>`); setTimeout(() => document.querySelector(".flash")?.remove(), 600);
    stage().innerHTML = `<div class="kicker">Im Namen des Volkes${v.ai ? "" : " (Notfall-Richter)"}</div>
      <div class="defs">${defs.map(d => mugHTML(P(d), "big")).join("")}<div class="stamp ${v.guilty ? "g" : "f"}">${v.guilty ? "SCHULDIG" : "FREI&shy;SPRUCH"}</div></div>
      <div class="say">${esc(v.reason)}</div>
      ${v.guilty ? `<div class="strafe"><div class="kicker">Die Strafe</div><div class="say">${esc(v.strafe)}</div></div>` : ""}`;
    if (v.guilty) setAngry(true);
    await wait(1200);
    await speak(`${names(defs)}. Das Gericht befindet ${defs.length > 1 ? "euch" : "dich"} ${v.guilty ? "schuldig" : "für nicht schuldig"}. ${v.reason}${v.guilty ? " Die Strafe: " + v.strafe : ""}`);
    setAngry(false);
    await wait(2500);

    // Auflösung
    setPhase("reveal");
    const bestS = rd.statements.find(s => s.sid === v.best);
    stage().innerHTML = `<div class="kicker">Wer hat was gesagt?${mult > 1 ? " Doppelte Punkte!" : ""}</div>
      <div class="reveal">${rd.statements.map((s, i) => `<div class="rv" style="animation-delay:${i * 0.25}s">${mugHTML(P(s.pid))}<div><div class="t"><b>${esc(s.sid)} · ${esc(P(s.pid).name)}${s.sid === v.best ? " · BESTE AUSSAGE" : ""}${s.sid === v.meineid ? " · MEINEID" : ""}${s.pid === bribed ? " · BESTOCHEN" : ""}</b> ${esc(s.text)}</div><div class="c">${esc((v.comments && v.comments[s.sid]) || "")}</div></div><div class="p ${pts[s.pid] < 0 ? "neg" : ""}">${pts[s.pid] > 0 ? "+" : ""}${pts[s.pid]}</div></div>`).join("")}
      ${defs.map(d => `<div class="rv">${mugHTML(P(d))}<div><div class="t"><b>Angeklagt · ${esc(P(d).name)}</b> ${v.guilty ? "verurteilt" : "freigesprochen"}</div></div><div class="p">${pts[d] > 0 ? "+" : ""}${pts[d]}</div></div>`).join("")}</div>`;
    let rtxt = bestS ? `Die beste Aussage kam von ${P(bestS.pid).name}. ${(v.comments && v.comments[bestS.sid]) || ""}` : "";
    if (bribed) rtxt += ` Und bestochen war ${P(bribed).name}. ${!v.guilty ? "Das Geld hat sich gelohnt." : "Rausgeschmissenes Geld."}`;
    if (mein) rtxt += ` ${P(mein.pid).name}, das war Meineid. Minus zwei Punkte${S.nextDef ? " und du bist als Nächstes dran" : ""}.`;
    if (rtxt) await speak(rtxt);
    await wait(6000);

    // Tabelle
    setPhase("scores");
    scoreboard(`Zwischenstand nach Runde ${S.round}`);
    await wait(7000);
    persist();
  }

  function scoreboard(title) {
    const sorted = S.order.slice().sort((a, b) => P(b).score - P(a).score);
    const max = Math.max(1, ...sorted.map(p => P(p).score));
    stage().innerHTML = `<div class="kicker">${esc(title)}</div><h2>Das Strafregister</h2>
      <div class="board">${sorted.map(p => `<div class="bar"><span>${esc(P(p).name)}</span><div><div class="fill" data-w="${Math.max(2, P(p).score / max * 100)}" style="width:0"></div></div><span class="num">${P(p).score}</span></div>`).join("")}</div>`;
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
Verlauf: ${S.history.map(h => `${names(h.defs)} wegen "${h.charge}" ${h.guilty ? "verurteilt" : "freigesprochen"}${h.best ? ", beste Aussage von " + h.best : ""}`).join(" | ")}
Gib jedem Spieler einen fiesen, lustigen Ehrentitel. Format: {"titel":[{"name":"exakt wie oben","titel":"max 5 Wörter","grund":"max 12 Wörter"}],"schlusswort":"2 kurze, fiese Sätze an alle"}`, 25000);
      if (Array.isArray(j.titel)) { titles = j.titel.slice(0, 12).map(t => ({ name: String(t.name || ""), titel: String(t.titel || ""), grund: String(t.grund || "") })); words = String(j.schlusswort || ""); }
    } catch (e) { console.warn("Finale-KI:", e); }
    await sleep(2500);
    drumroll(false);
    if (!titles) { const pool = shuffle(C.titel); titles = sorted.map((p, i) => ({ name: P(p).name, titel: i === 0 ? "Der Kronzeuge" : pool[i % pool.length], grund: P(p).score + " Punkte" })); words = "Ihr seid alle schuldig. Das Gericht geht jetzt saufen."; }
    S.final = { ranking: sorted.map(p => ({ pid: p, name: P(p).name, score: P(p).score })), titles };
    setPhase("final");
    const top = sorted.slice(0, 3);
    const hts = [70, 100, 50];
    const order = [top[1], top[0], top[2]].filter(Boolean);
    gavel(3); fanfare();
    stage().innerHTML = `<div class="kicker">Urteil des Abends</div><h1>${esc(P(sorted[0]).name)} gewinnt!</h1>
      <div class="podium">${order.map(p => { const rank = sorted.indexOf(p); return `<div class="pl">${mugHTML(P(p))}<div class="blk" style="height:${hts[rank === 0 ? 1 : rank === 1 ? 0 : 2]}px;width:clamp(90px,9vw,150px)">${rank + 1}</div></div>`; }).join("")}</div>
      <div class="titles">${titles.map(t => `<div><b>${esc(t.name)}</b>: ${esc(t.titel)}<div class="small">${esc(t.grund)}</div></div>`).join("")}</div>
      <div><button id="again">Nochmal spielen</button></div>`;
    document.getElementById("again").onclick = () => { S.round = 0; S.rd = null; S.final = null; S.lastPts = {}; S.phase = "lobby"; S.nextDef = null; skip(); speechSynthesis.cancel(); refreshStage(); broadcast(); };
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
  let st = null, priv = null, client = null, viewKey = "", draft = "", deadline = 0, voteSel = { g: null, best: null }, pending = null;
  const T = PREFIX + code;
  const saveMe = () => save(key, me);

  function send(msg) { if (client && client.connected) client.publish(T + "/in", JSON.stringify(msg), { qos: 1 }); }
  // Wiederholt senden, bis der Host es bestätigt
  setInterval(() => {
    if (!st) return;
    if (me.joined && !st.players.some(p => p.pid === me.pid)) send({ t: "join", pid: me.pid, name: me.name, photo: me.photo });
    if (pending && pending.round === st.round) {
      const ok = pending.t === "text" ? st.submitted.includes(me.pid) : st.voted.includes(me.pid);
      if (!ok && ((pending.t === "text" && st.phase === "write") || (pending.t === "vote" && st.phase === "vote"))) send(pending); else if (ok) pending = null;
    }
  }, 3000);

  function hdr() { return `<header><span>Richter Gnadenlos</span><span class="who">${esc(me.name || "")}</span></header>`; }

  function render(force) {
    if (!me.joined) { if (viewKey !== "join") { viewKey = "join"; joinView(); } return; }
    if (!st) { app.innerHTML = `<div class="phone">${hdr()}<div class="tvhint">Verbinde mit dem Gerichtssaal…</div></div>`; return; }
    const isDef = st.defs.includes(me.pid);
    const inGame = st.players.some(p => p.pid === me.pid);
    const done = st.phase === "write" ? st.submitted.includes(me.pid) : st.phase === "vote" ? st.voted.includes(me.pid) : false;
    const k = [st.phase, st.round, done, inGame, priv && priv.round === st.round && priv.bribed, st.phase === "lobby" ? st.players.length : ""].join("|");
    if (k === viewKey && !force) return tick();
    viewKey = k;
    const meP = st.players.find(p => p.pid === me.pid) || { name: me.name, score: 0 };
    const defNames = st.players.filter(p => st.defs.includes(p.pid)).map(p => p.name).join(" und ");
    let h = `<div class="phone">${hdr()}`;
    if (!inGame) h += `<div class="tvhint">Checke ein<span class="dots"></span></div>`;
    else if (st.phase === "lobby") h += `<div class="card center"><h2>Du bist drin.</h2><p>${st.players.length} Angeklagte im Saal. Warte, bis der Richter startet.</p></div>${mugHTML({ pid: me.pid, name: me.name, photo: me.photo })}<button class="ghost" id="edit">Name oder Foto ändern</button>`;
    else if (st.phase === "write") {
      deadline = Date.now() + (st.left || 0);
      if (done) h += `<div class="card center"><h2>Abgegeben.</h2><p>Lehn dich zurück und schau unschuldig.</p></div>`;
      else {
        h += `<div class="count" id="cnt"></div><div class="charge">${esc(st.charge)}</div>`;
        if (priv && priv.round === st.round && priv.bribed) h += `<div class="secret">GEHEIM: Du wurdest bestochen! Schreib eine Aussage, die ${esc(defNames)} unauffällig entlastet. Wird er freigesprochen, kassierst du 3 Punkte. Verrate dich nicht.</div>`;
        h += isDef ? `<h2>Verteidige dich!</h2><p class="small">Du bist angeklagt. Rede dich raus, beschuldige andere, lüg. Die KI bewertet das.</p>`
          : `<h2>Deine Zeugenaussage</h2><p class="small">Was hast du gesehen? Je fieser und detaillierter, desto mehr Punkte. Bleibt anonym bis zum Urteil.</p>`;
        h += `<textarea id="txt" maxlength="400" placeholder="${isDef ? "Euer Ehren, ich kann alles erklären…" : "Ich war dabei, als " + esc(defNames) + "…"}"></textarea><button class="full" id="sub">Abgeben</button>`;
      }
    } else if (st.phase === "vote") {
      deadline = Date.now() + (st.left || 0);
      if (done) h += `<div class="card center"><h2>Stimme abgegeben.</h2><p>Gleich spricht der Richter.</p></div>`;
      else {
        const opts = (st.options || []).filter(o => o.text !== (me.lastText || ""));
        h += `<div class="count" id="cnt"></div>`;
        if (!isDef) h += `<h2>Ist ${esc(defNames)} schuldig?</h2><div class="vote"><button class="g" id="vg">SCHULDIG</button><button class="f" id="vf">UNSCHULDIG</button></div>`;
        else h += `<div class="card">Du bist angeklagt und darfst nicht über dich abstimmen. Aber über die beste Aussage.</div>`;
        if (opts.length) h += `<h2>Beste Aussage?</h2>${opts.map(o => `<button class="opt" data-sid="${esc(o.sid)}"><b>${esc(o.sid)}:</b> ${esc(o.text)}</button>`).join("")}`;
        h += `<button class="full" id="vsub" disabled>Abstimmen</button>`;
      }
    } else if (st.phase === "verdict" || st.phase === "reveal") {
      const v = st.verdict || {};
      h += `<div class="tvhint" style="color:${v.guilty ? "var(--red)" : "var(--green)"}">${v.guilty ? "SCHULDIG" : "FREISPRUCH"}</div>${v.guilty && v.strafe ? `<div class="charge">${esc(v.strafe)}</div>` : ""}`;
      if (st.phase === "reveal") { const p = (st.lastPts || {})[me.pid] || 0; h += `<div class="card center"><h2>${p > 0 ? "+" : ""}${p} Punkte diese Runde</h2></div>`; }
    } else if (st.phase === "scores") {
      const sorted = st.players.slice().sort((a, b) => b.score - a.score);
      h += `<div class="card center"><h2>Platz ${sorted.findIndex(p => p.pid === me.pid) + 1} von ${sorted.length}</h2><p>${meP.score} Punkte</p></div>`;
    } else if (st.phase === "final") {
      const f = st.final || { ranking: [], titles: [] };
      const rank = f.ranking.findIndex(p => p.pid === me.pid) + 1;
      const t = f.titles.find(x => x.name === me.name);
      h += `<div class="card center"><h1>Platz ${rank}</h1><p>${meP.score} Punkte</p>${t ? `<h2 style="color:var(--gold)">${esc(t.titel)}</h2><p>${esc(t.grund)}</p>` : ""}</div>`;
    } else {
      h += `<div class="tvhint">Schau auf den Fernseher.</div>${isDef && st.phase === "charge" ? `<div class="secret">Du bist angeklagt!</div><div class="charge">${esc(st.charge)}</div>` : ""}`;
    }
    h += `<div class="small center" style="margin-top:auto">Runde ${st.round || "-"} von ${st.total} · ${meP.score} Punkte</div></div>`;
    app.innerHTML = h;
    bind(isDef);
    tick();
  }

  function tick() {
    const c = document.getElementById("cnt");
    if (c) c.textContent = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) + " s";
  }
  setInterval(tick, 500);

  function bind(isDef) {
    const ed = document.getElementById("edit"); if (ed) ed.onclick = () => { me.joined = false; viewKey = "join"; joinView(); };
    const txt = document.getElementById("txt");
    if (txt) { txt.value = draft; txt.oninput = () => draft = txt.value; }
    const sub = document.getElementById("sub");
    if (sub) sub.onclick = () => {
      const t = (txt.value || "").trim(); if (!t) { toast("Schreib wenigstens irgendwas."); return; }
      me.lastText = t.slice(0, 400); saveMe();
      pending = { t: "text", pid: me.pid, round: st.round, text: t }; send(pending); draft = "";
      sub.disabled = true; sub.textContent = "Wird übermittelt…";
    };
    const vg = document.getElementById("vg"), vf = document.getElementById("vf"), vs = document.getElementById("vsub");
    const opts = document.querySelectorAll(".opt");
    const upd = () => {
      if (vg) { vg.classList.toggle("sel", voteSel.g === true); vf.classList.toggle("sel", voteSel.g === false); vg.classList.toggle("dim", voteSel.g === false); vf.classList.toggle("dim", voteSel.g === true); }
      opts.forEach(o => o.classList.toggle("sel", o.dataset.sid === voteSel.best));
      if (vs) vs.disabled = (vg && voteSel.g === null) || (opts.length && !voteSel.best) || (!vg && !opts.length);
    };
    if (vs) {
      voteSel = { g: null, best: null };
      if (vg) { vg.onclick = () => { voteSel.g = true; upd(); }; vf.onclick = () => { voteSel.g = false; upd(); }; }
      opts.forEach(o => o.onclick = () => { voteSel.best = o.dataset.sid; upd(); });
      vs.onclick = () => { pending = { t: "vote", pid: me.pid, round: st.round, g: isDef ? null : voteSel.g, best: voteSel.best }; send(pending); vs.disabled = true; vs.textContent = "Wird übermittelt…"; };
      upd();
    }
  }

  function joinView() {
    app.innerHTML = `<div class="phone">${hdr()}
      <h1>Einchecken im Gerichtssaal</h1>
      <div class="card"><label for="nm"><b>Dein Name</b></label><input id="nm" maxlength="16" autocomplete="off" placeholder="z.B. Dennis"></div>
      <div class="card"><b>Fahndungsfoto</b> <span class="small">(optional, erscheint auf dem Fernseher)</span>
        <div class="photo" style="margin-top:10px"><div id="pv">${mugHTML({ name: me.name || "?", photo: me.photo })}</div>
        <label class="ghost" style="flex:1"><input id="ph" type="file" accept="image/*" capture="user" style="display:none"><span style="display:block;text-align:center;padding:14px;border:2px solid rgba(255,255,255,.35);border-radius:14px;font-weight:800">Selfie machen</span></label></div></div>
      <button class="full" id="go">Einchecken</button>
      <div class="small center">Raum ${esc(code)}</div></div>`;
    const nm = document.getElementById("nm"); nm.value = me.name || "";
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
    document.getElementById("go").onclick = async () => {
      const n = nm.value.trim(); if (!n) { toast("Name fehlt."); return; }
      me.name = n.slice(0, 16); me.joined = true; saveMe();
      try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {}
      send({ t: "join", pid: me.pid, name: me.name, photo: me.photo });
      viewKey = ""; render(true);
    };
  }

  document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible") { try { if (navigator.wakeLock && me.joined) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {} } });

  render();
  (async function go() {
    try { client = await connect(bIdx); }
    catch (e) { app.innerHTML = `<div class="phone">${hdr()}<div class="tvhint">Keine Verbindung.</div><button class="full" onclick="location.reload()">Nochmal versuchen</button></div>`; return; }
    const sub = () => client.subscribe([T + "/state", T + "/p/" + me.pid], { qos: 1 });
    sub(); client.on("connect", sub);
    client.on("message", (topic, buf) => {
      let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
      if (topic.endsWith("/state")) { if (st && st.phase !== m.phase) { voteSel = { g: null, best: null }; if (m.phase === "write") draft = ""; } st = m; }
      else priv = m;
      render();
    });
    if (me.joined) send({ t: "join", pid: me.pid, name: me.name, photo: me.photo });
    send({ t: "hello", pid: me.pid });
  })();
}
})();
