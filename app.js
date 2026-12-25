(() => {
  const D = JSON.parse(document.getElementById("data").textContent);
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const find = (slug) => D.projects.find((p) => p.slug === slug);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the menu shows where you are */
  const spots = $$(".pill nav a[href^='#']").map((a) => [a, $(a.getAttribute("href"))]);
  if (spots.length) { const see = new IntersectionObserver((es) => es.forEach((e) => { const a = spots.find((s) => s[1] === e.target)[0]; e.isIntersecting ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); }), { rootMargin: "-45% 0px -50% 0px" }); spots.forEach((s) => see.observe(s[1])); }

  /* opening: the screens stand up as you scroll */
  const stage = $(".stage");
  if (stage) {
    let wait = false;
    const lift = () => { wait = false; stage.style.setProperty("--p", still ? 1 : Math.min(1, Math.max(0, scrollY / (innerHeight * .55))).toFixed(3)); };
    addEventListener("scroll", () => { if (!wait) { wait = true; requestAnimationFrame(lift); } }, { passive: true }); lift();
  }

  /* which task eats your week */
  const tabs = $$("[role=tab]");
  const pick = (t, focus) => { tabs.forEach((o) => { const on = o === t; o.setAttribute("aria-selected", on); o.tabIndex = on ? 0 : -1; $("#" + o.getAttribute("aria-controls")).hidden = !on; }); if (focus) t.focus(); const box = t.parentElement; if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: t.offsetLeft - 24, behavior: "smooth" }); };
  tabs.forEach((t, i) => { t.addEventListener("click", () => pick(t)); t.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }); });

  /* more projects and their filter */
  const more = $("#more"), rest = $("#rest");
  more?.addEventListener("click", () => { const open = rest.hidden; rest.hidden = !open; more.setAttribute("aria-expanded", open); more.dataset.label ??= more.textContent; more.textContent = open ? "Show fewer projects" : more.dataset.label; if (open) $("button", rest).focus({ preventScroll: true }); else more.scrollIntoView({ block: "center" }); });
  $$("[data-filter]").forEach((b) => b.addEventListener("click", () => { $$("[data-filter]").forEach((x) => x.setAttribute("aria-pressed", x === b)); $$(".card", rest).forEach((c) => (c.hidden = b.dataset.filter !== "all" && c.dataset.group !== b.dataset.filter)); }));

  /* try it: a small, rule-based version of the masking step. Everything stays in this page. */
  const tin = $("#try-in");
  if (tin) {
    const tout = $("#try-out"), back = $("#try-back"); let restored = false;
    const CAP = "[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ'’-]+", STOP = new Set("Please Dear Hello Hi Hey Thanks Thank The This That These Those She He They We You I It My Our Your Her His Their Write Reply Send Call Email Tell Ask Can Could Would Will When What Where Why How Who Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Kind Best Regards Order Invoice And But Or If In On At To For From About With Yes No Not Bonjour Merci Madame Monsieur Mr Mrs Ms Dr".split(" "));
    const RULES = [
      ["EMAIL", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
      ["BANK ACCOUNT", /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g],
      ["CARD", /\b(?:\d[ -]?){15,16}\b/g],
      ["PHONE", /(?:\+|\b0)\d[\d ().-]{6,}\d/g],
      ["ADDRESS", new RegExp(`\\b\\d{1,4}(?: ?(?:bis|ter|[a-z]))?,? (?:${CAP} ){1,3}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Drive|Way|Square|Boulevard)\\b|\\b\\d{1,4},? (?:rue|avenue|boulevard|place|chemin)(?: (?:de la|des|du|de|d'|la|le))? ?${CAP}(?: ${CAP})?`, "g")],
      ["PERSON", new RegExp(`${CAP}(?: ${CAP})+|(?<=\\b(?:to|for|from|with|Dear|Hi|Hello|Mr\\.?|Mrs\\.?|Ms\\.?|Dr\\.?|client|customer|about) )${CAP}`, "g")],
    ];
    const run = () => {
      const text = tin.value, hits = [];
      for (const [k, re] of RULES) for (const m of text.matchAll(re)) {
        let s = m.index, v = m[0];
        if (k === "PERSON") { const w = v.split(" "); while (w.length && STOP.has(w[0])) { s += w[0].length + 1; w.shift(); } while (w.length && STOP.has(w.at(-1))) w.pop(); if (!w.length) continue; v = w.join(" "); }
        if (!hits.some((h) => s < h.s + h.v.length && h.s < s + v.length)) hits.push({ s, v, k });
      }
      hits.sort((a, b) => a.s - b.s); tout.textContent = ""; let at = 0; const seen = {}, count = {};
      for (const h of hits) { tout.append(text.slice(at, h.s)); const id = h.k + h.v.toLowerCase(); seen[id] ??= `${h.k} ${count[h.k] = (count[h.k] ?? 0) + 1}`; const m = document.createElement("mark"); m.textContent = restored ? h.v : seen[id]; if (restored) m.className = "back"; tout.append(m); at = h.s + h.v.length; }
      tout.append(text.slice(at)); if (!text.trim()) tout.textContent = "Nothing yet. Write a sentence with a name in it.";
    };
    tin.addEventListener("input", run); back.addEventListener("click", () => { restored = !restored; back.setAttribute("aria-pressed", restored); back.textContent = restored ? "Cover them again" : "Put the names back"; $(".out .pane-title").textContent = restored ? "You read" : "The AI reads"; run(); }); run();
  }

  /* write an email: no server, the visitor sends it from their own mailbox */
  const box = $("#ask"), form = $("form", box), status = $("#ask-status"), about = form.elements.about;
  about.innerHTML = `<option value="">A new project</option><option value="call">Booking a call</option>` + D.projects.map((p) => `<option value="${p.slug}">${p.title}</option>`).join("");
  const letter = () => {
    const f = form.elements, p = find(f.about.value), who = [f.name.value.trim(), f.company.value.trim()].filter(Boolean).join(", "), need = f.need.value.trim();
    const subject = p ? (p.demo ? `Demo request: ${p.title}` : `Question about: ${p.title}`) : f.about.value === "call" ? "Can we have a call?" : "A project for you";
    const first = p ? (p.demo ? `I saw "${p.title}" (${p.name}) on your site. Could you send me the demo link?` : `I saw "${p.title}" (${p.name}) on your site and would like to know more.`) : f.about.value === "call" ? "I would like to book a call.\n\nTimes that suit me (with my time zone): " : "I have a task I would like to hand over.";
    return { subject, body: `Hello Zakariae,\n\n${first}\n\n${need ? `What takes too much time today: ${need}\n\n` : ""}${who}`.trimEnd() + "\n" };
  };
  const sync = () => {
    const { subject, body } = letter(), s = encodeURIComponent(subject), b = encodeURIComponent(body), p = find(about.value), to = encodeURIComponent(D.email);
    $("#ask-title").textContent = p ? (p.demo ? "Get the demo link" : "Ask about this project") : about.value === "call" ? "Suggest a time" : "Write to me";
    $("#ask-lead").textContent = p?.demo ? "Send this short email and I will reply with the link." : "Two sentences are enough. I read every message myself.";
    $("[data-via=mail]").href = `mailto:${D.email}?subject=${s}&body=${b}`;
    $("[data-via=gmail]").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${s}&body=${b}`;
    $("[data-via=outlook]").href = `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${s}&body=${b}`;
  };
  form.addEventListener("input", sync); form.addEventListener("submit", (e) => e.preventDefault());
  const openAsk = (slug) => { about.value = slug || ""; status.textContent = `It goes straight to ${D.email}.`; sync(); box.showModal(); };
  const copy = async (text, done) => { try { await navigator.clipboard.writeText(text); done(true); } catch { done(false); } };
  $("[data-via=copy]").addEventListener("click", () => { const l = letter(); copy(`To: ${D.email}\nSubject: ${l.subject}\n\n${l.body}`, (ok) => (status.textContent = ok ? "Copied. Paste it into any email." : `Copying is blocked here. Please write to ${D.email}.`)); });
  $("[data-via=mail]").addEventListener("click", () => (status.textContent = "Your email app should open now. If nothing happens, use Gmail, Outlook or Copy text."));

  /* Cal.com calendar, loaded when the visitor gets close to it */
  const cal = $("#cal");
  const openCal = () => {
    if (cal.dataset.open) return; cal.dataset.open = 1;
    const fail = () => { cal.innerHTML = `<p class="cal-wait"><a href="https://cal.com/${D.cal}" target="_blank" rel="noopener">Open my calendar in a new tab</a></p>`; };
    (function (C, A, L) { const p = (a, ar) => a.q.push(ar), d = C.document; C.Cal = C.Cal || function () { const c = C.Cal, ar = arguments; if (!c.loaded) { c.ns = {}; c.q = c.q || []; const s = d.head.appendChild(d.createElement("script")); s.src = A; s.onerror = fail; c.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }, ns = ar[1]; api.q = api.q || []; if (typeof ns === "string") { c.ns[ns] = c.ns[ns] || api; p(c.ns[ns], ar); p(c, ["initNamespace", ns]); } else p(c, ar); return; } p(c, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
    window.Cal("init", { origin: "https://cal.com" });
    window.Cal("inline", { elementOrSelector: "#cal", calLink: D.cal, config: { layout: "month_view", theme: "light" } });
    window.Cal("ui", { theme: "light", cssVarsPerTheme: { light: { "cal-brand": "#2459FF" } }, hideEventTypeDetails: true /* that panel shows the profile photo */ });
    window.Cal("on", { action: "linkReady", callback: () => $(".cal-wait", cal)?.remove() });
  };
  if (cal) new IntersectionObserver((es, o) => es.some((e) => e.isIntersecting) && (openCal(), o.disconnect()), { rootMargin: "900px 0px" }).observe(cal);
  if (cal) { if (location.hash === "#book") openCal(); $$('a[href="#book"]').forEach((l) => l.addEventListener("click", openCal)); }
  if (location.hash.length > 1) { const go = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); go(); addEventListener("load", go); }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-ask],[data-close],[data-copy]");
    if (!t) { if (e.target === box) box.close(); return; }
    if ("ask" in t.dataset) openAsk(t.dataset.ask);
    else if ("close" in t.dataset) t.closest("dialog").close();
    else copy(t.dataset.copy, (ok) => { t.textContent = ok ? "Copied" : "Not allowed"; setTimeout(() => (t.textContent = "Copy"), 2000); });
  });
})();

// Project films: the picture becomes the film on click, and comes back when it ends.
document.querySelectorAll(".play").forEach((a) => a.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const box = a.parentElement, v = document.createElement("video"), t = document.createElement("track");
  Object.assign(v, { controls: true, playsInline: true, src: a.href });
  Object.assign(t, { kind: "captions", label: "English", srclang: "en", src: a.dataset.captions });
  v.setAttribute("aria-label", a.getAttribute("aria-label")); v.append(t);
  const back = () => { if (document.fullscreenElement === v) document.exitFullscreen(); v.remove(); box.classList.remove("playing"); a.focus({ preventScroll: true }); };
  v.addEventListener("ended", () => setTimeout(back, 600)); v.addEventListener("error", () => { back(); location.href = a.href; });
  box.classList.add("playing"); box.append(v); v.focus({ preventScroll: true }); v.play().catch(() => {});
}));
