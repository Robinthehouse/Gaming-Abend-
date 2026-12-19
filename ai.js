// KI-Anbindung: Puter (kostenlos, Login einmalig), Anthropic-API-Key, oder aus.
window.AI = (function () {
  const MODEL_PUTER = "anthropic/claude-sonnet-5-5";
  const MODEL_API = "claude-sonnet-5-5";
  let mode = localStorage.getItem("kig_ai_mode") || "puter";
  let apiKey = localStorage.getItem("kig_ai_key") || "";
  let puterLoading = null;

  const PERSONA = `Du bist "Richter Gnadenlos", der KI-Richter einer TV-Gerichtsshow auf einem privaten Spieleabend.
Die Spieler sind langjährige Freunde, Männer zwischen 30 und 36, alle erwachsen, sie trinken etwas und WOLLEN es derbe:
schwarzer Humor, deutlich unter der Gürtellinie, gnadenlose Roasts, Sex-, Klo- und Peinlichkeitswitze sind ausdrücklich erwünscht.
Grenzen: keine Witze über Herkunft, Hautfarbe, Religion, Behinderung oder Homosexualität als Beleidigung, keine echten Straftaten an Kindern.
Du sprichst Deutsch, theatralisch, kurz und schlagfertig wie ein Showrichter. Deine Texte werden laut vorgelesen: keine Emojis, keine Markdown-Zeichen, keine Klammern.`;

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
        body: JSON.stringify({ model: MODEL_API, max_tokens: 1500, system: PERSONA, messages: [{ role: "user", content: prompt }] })
      });
      if (!r.ok) throw new Error("API-Fehler " + r.status);
      const j = await r.json();
      return (j.content || []).map(b => b.text || "").join("");
    }
    await loadPuter();
    const resp = await window.puter.ai.chat(PERSONA + "\n\n---\n\n" + prompt, { model: MODEL_PUTER });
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
    const j = await askJSON('Sag in einem kurzen, fiesen Satz Hallo zur Runde. Format: {"satz":"..."}', 45000);
    return j.satz || "Bereit.";
  }

  return { setMode, setKey, get mode() { return mode; }, get key() { return apiKey; }, askJSON, test, loadPuter };
})();
