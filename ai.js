// KI-Anbindung: Puter (kostenlos, Login einmalig), Anthropic-API-Key, oder aus.
window.AI = (function () {
  const MODEL_PUTER = "anthropic/claude-sonnet-5-5";
  const MODEL_API = "claude-sonnet-5-5";
  let mode = localStorage.getItem("kig_ai_mode") || "puter";
  let apiKey = localStorage.getItem("kig_ai_key") || "";
  let puterLoading = null;
  let puterDead = false, puterFails = 0;

  const PERSONA = `Du bist "Richter Gnadenlos", der KI-Richter einer TV-Gerichtsshow auf einem privaten Spieleabend.
Die Spieler sind langjährige Freunde, Männer zwischen 30 und 36, alle erwachsen, sie trinken etwas und WOLLEN es derbe:
schwarzer Humor, deutlich unter der Gürtellinie, gnadenlose Roasts, Sex-, Klo- und Peinlichkeitswitze sind ausdrücklich erwünscht.
Grenzen: keine Witze über Herkunft, Hautfarbe, Religion, Behinderung oder Homosexualität als Beleidigung, keine echten Straftaten an Kindern.
Du sprichst Deutsch, theatralisch, kurz und schlagfertig wie ein Showrichter. Deine Texte werden laut vorgelesen: keine Emojis, keine Markdown-Zeichen, keine Klammern.`;

  const PERSONA_KRIMI = `Du bist "Richter Gnadenlos" im KRIMI-MODUS einer Gerichtsshow auf einem privaten Spieleabend unter erwachsenen Geschwistern und Freunden.
Verhandelt werden ECHTE, skurrile Kriminalfälle. Ein Spieler spielt den echten Angeklagten, die anderen verhören ihn.
Ton: ernst, scharf, präzise wie ein strenger Vorsitzender Richter in einer True-Crime-Doku. Trockener schwarzer Humor ist erlaubt, aber sparsam. Keine Sex- oder Klowitze.
WICHTIG: Verrate niemals den echten Ausgang oder das echte Urteil des Falls, auch wenn du den Fall kennst. Die Spieler sollen ihn erraten.
Du sprichst Deutsch, kurz und klar. Deine Texte werden laut vorgelesen: keine Emojis, keine Markdown-Zeichen, keine Klammern.`;
  let style = "witz";
  const persona = () => style === "krimi" ? PERSONA_KRIMI : PERSONA;

  function setMode(m) { mode = m; localStorage.setItem("kig_ai_mode", m); }
  function setKey(k) { apiKey = k.trim(); localStorage.setItem("kig_ai_key", apiKey); }

  function loadPuter() {
    if (window.puter) return Promise.resolve();
    if (puterLoading) return puterLoading;
    puterLoading = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://js.puter.com/v2/";
      s.onload = () => res();
      s.onerror = () => { puterLoading = null; rej(new Error("Puter nicht erreichbar")); };
      document.head.appendChild(s);
    });
    return puterLoading;
  }

  function withTimeout(p, ms) {
    return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("KI-Timeout")), ms))]);
  }

  async function rawAsk(prompt) {
    if (mode === "off") throw new Error("KI aus");
    if (mode === "key") {
      if (!apiKey) throw new Error("Kein API-Key");
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({ model: MODEL_API, max_tokens: 1500, system: persona(), messages: [{ role: "user", content: prompt }] })
      });
      if (!r.ok) throw new Error("API-Fehler " + r.status);
      const j = await r.json();
      return (j.content || []).map(b => b.text || "").join("");
    }
    if (puterDead) throw new Error("Puter-Guthaben leer");
    await loadPuter();
    let resp;
    try {
      resp = await withTimeout(window.puter.ai.chat(persona() + "\n\n---\n\n" + prompt, { model: MODEL_PUTER }), 40000);
      puterFails = 0;
    } catch (e) {
      const msg = JSON.stringify(e && (e.message || e.error || e)) || "";
      puterFails++;
      if (/fund|balance|insufficient|credit|upgrade|limit/i.test(msg) || puterFails >= 2) puterDead = true;
      throw e;
    }
    const c = resp && resp.message ? resp.message.content : resp;
    if (typeof c === "string") return c;
    if (Array.isArray(c)) return c.map(b => (typeof b === "string" ? b : b.text || "")).join("");
    return String(resp);
  }

  function parseJSON(txt) {
    const a = txt.indexOf("{"), b = txt.lastIndexOf("}");
    if (a < 0 || b < a) throw new Error("Kein JSON");
    return JSON.parse(txt.slice(a, b + 1));
  }

  async function askJSON(prompt, ms) {
    const txt = await withTimeout(rawAsk(prompt + "\n\nAntworte AUSSCHLIESSLICH mit gültigem JSON, ohne Text davor oder danach."), ms || 35000);
    return parseJSON(txt);
  }

  async function test() {
    puterDead = false; puterFails = 0;
    const j = await askJSON('Sag in einem kurzen, fiesen Satz Hallo zur Runde. Format: {"satz":"..."}', 45000);
    return j.satz || "Bereit.";
  }

  function setModeReset(m) { puterDead = false; puterFails = 0; setMode(m); }
  return { setStyle: v => { style = v === "krimi" ? "krimi" : "witz"; }, setMode: setModeReset, get puterDead() { return puterDead; }, setKey, get mode() { return mode; }, get key() { return apiKey; }, askJSON, test, loadPuter };
})();
