// Mia, the assistant in the corner. She loads nothing until someone clicks. Her answers: mia/sentences.mjs, her brain: mia/worker.js
(() => {
  const tag = document.currentScript, ROOT = tag.dataset.root, BRAIN = tag.dataset.brain, PAGE = tag.dataset.page || null, CAL = tag.dataset.cal;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const svg = (d, s = 20, w = 2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = { mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', send: '<path d="M12 19V5M6 11l6-6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', on: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>' };
  const bars = '<span class="mia-bars"><i></i><i></i><i></i><i></i></span>';

  const fab = el("button", "mia-fab"); fab.type = "button"; fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "mia"); fab.innerHTML = `${bars}<span>Ask Mia</span>`;
  document.body.append(fab);
  let box, talk, field, state, micBtn, A, open = false, muted = false, turn = 0, handsFree = false, sound, rec;
  const past = [], used = []; // the talk so far, and every sentence she already said

  function build() {
    box = el("section", "mia"); box.id = "mia"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Mia, Zak's AI assistant");
    box.innerHTML = `<header>${bars}<div><b>Mia</b><small>Zak's AI assistant</small></div><button type="button" data-m="mute" aria-label="Turn Mia's voice off">${svg(I.on)}</button><button type="button" data-m="close" aria-label="Close">${svg(I.x, 20, 2.2)}</button></header>
      <div class="mia-talk" aria-live="polite"></div>
      <form><div class="mia-field"><input type="text" maxlength="300" placeholder="Type a question" aria-label="Type a question" autocomplete="off" enterkeyhint="send"><div class="mia-wave" aria-hidden="true">${"<i></i>".repeat(30)}</div></div><button type="submit" class="mia-send" aria-label="Send" hidden>${svg(I.send, 20, 2.4)}</button><button type="button" class="mia-mic" data-m="mic" aria-label="Talk to Mia">${svg(I.mic)}</button></form>
      <p class="mia-fine">Mia is an AI. Cloudflare turns your question into an answer, and this site does not save it.</p>`;
    document.body.append(box);
    talk = box.querySelector(".mia-talk"); field = box.querySelector("input"); state = box.querySelector("small"); micBtn = box.querySelector(".mia-mic");
    box.addEventListener("click", (e) => { const m = e.target.closest("[data-m]")?.dataset.m; if (m == "close") toggle(false); else if (m == "mute") mute(); else if (m == "mic") rec ? stopMic(true) : listen(true); });
    box.addEventListener("keydown", (e) => { if (e.key == "Escape") toggle(false); });
    field.addEventListener("input", () => { const t = !!field.value.trim(); box.querySelector(".mia-send").hidden = !t; micBtn.hidden = t; });
    box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const q = field.value.trim(); if (!q) return; field.value = ""; field.dispatchEvent(new Event("input")); handsFree = false; stopMic(false); bubble("you", q); think({ text: q }, q); });
  }
  const set = (mode, text) => { box.dataset.mode = mode; state.textContent = text; };
  const idle = () => set("idle", "Zak's AI assistant");
  function bubble(who, text) { const b = el("p", "mia-" + who, text); talk.append(b); down(); return b; }
  const down = () => { talk.scrollTop = talk.scrollHeight; };

  async function toggle(on) {
    if (on == open) return; open = on;
    if (!box) build();
    fab.setAttribute("aria-expanded", String(on)); box.classList.toggle("open", on); document.documentElement.classList.toggle("mia-open", on);
    if (!on) { turn++; handsFree = false; hush(); stopMic(false); idle(); return fab.focus(); }
    if (matchMedia("(hover: hover)").matches) field.focus();
    if (!A) {
      idle();
      try { A = await fetch(`${ROOT}mia/answers.json?v=${tag.dataset.v}`).then((r) => r.json()); } catch { bubble("mia", "Something did not load. Please write to Zak instead."); return; }
      if (!open) return;
      await play(["hello_1", "hello_6"], []);
      chips(["What does Zak build?", "Can I have a Mia too?", "What does it cost?", "Why Zak?"]);
    }
  }
  function chips(list) {
    talk.querySelectorAll(".mia-chips").forEach((c) => c.remove());
    const c = el("div", "mia-chips");
    for (const label of list) { const b = el("button", "", label); b.type = "button"; b.onclick = () => { stopMic(false); handsFree = false; bubble("you", label); think({ text: label }, label); }; c.append(b); }
    talk.append(c); down();
  }
  function actions(about) {
    const list = [...new Set(about.flatMap((t) => A.buttons[t] || []))].sort((a, b) => (b == "book") - (a == "book")).slice(0, 3); if (!list.length) return;
    const c = el("div", "mia-acts");
    for (const a of list) {
      const [k, slug] = a.split(":");
      if (k == "see" && slug == PAGE) continue;
      const b = k == "ask" ? el("button", "", slug ? "Ask about it" : "Write to Zak") : el("a", k == "book" ? "main" : "", { book: "Book a call", see: "See the project", work: "See the projects" }[k]);
      if (k == "ask") { b.type = "button"; b.dataset.ask = slug || ""; } // the site's own email window opens
      else if (k == "book") { b.href = `https://cal.com/${CAL}`; b.target = "_blank"; b.rel = "noopener"; }
      else b.href = k == "see" ? `${ROOT}work/${slug}/index.html` : `${ROOT}index.html#work`;
      if (k != "book") b.addEventListener("click", () => { if (k == "work" && !PAGE) toggle(false); });
      c.append(b);
    }
    talk.append(c); down();
  }

  /* speaking: her recorded voice, the words appear while she says them */
  function hush() { if (sound) { sound.pause(); sound = null; } }
  function mute() { muted = !muted; const b = box.querySelector("[data-m=mute]"); b.innerHTML = svg(muted ? I.off : I.on); b.setAttribute("aria-label", muted ? "Turn Mia's voice on" : "Turn Mia's voice off"); if (sound) sound.muted = muted; }
  const clip = (id) => { const a = new Audio(`${ROOT}mia/voice/${id}.mp3?v=${A.lines[id].h}`); a.preload = "auto"; a.muted = muted; return a; };
  // more: a promise for the rest of the answer, which is still being chosen while she says the first sentence
  async function play(ids, about, more) {
    const n = ++turn; hush();
    const clips = [], b = bubble("mia", ""), s = el("span"), rest = el("span", "mia-later"); b.append(s, rest);
    let flat = [], shown = 0, before = 0, silent = false;
    const show = (k) => { shown = k; s.textContent = flat.slice(0, k).join(" "); rest.textContent = (k && k < flat.length ? " " : "") + flat.slice(k).join(" "); };
    const over = () => n != turn && (show(flat.length), true);
    const add = (l) => {
      for (const id of l.filter((i) => A.lines[i])) { used.push(id); const a = clip(id); a.w = A.lines[id].t.split(" "); a.d = A.lines[id].s; clips.push(a); }
      flat = clips.flatMap((a) => a.w); show(n == turn ? shown : flat.length); down();
    };
    add(ids);
    more = more?.then((d) => { more = null; if (d) { add(d.ids); about = d.topics || about; } });
    for (let i = 0; i < clips.length || more; i++) {
      if (i >= clips.length) { await more; if (over()) return; if (i >= clips.length) break; }
      const a = clips[i]; a.muted = muted; sound = a;
      if (!silent) try { await a.play(); } catch { silent = true; }
      if (over()) { a.pause(); return; }
      if (silent) { before += a.w.length; show(before); continue; }
      set("speaking", "Speaking");
      await new Promise((done) => { const step = () => { if (n != turn || a.ended || a.error || a.paused) return done(); show(before + Math.min(a.w.length, Math.ceil((a.currentTime + .12) / (a.duration || a.d) * a.w.length))); setTimeout(step, 50); }; step(); });
      if (over()) return;
      before += a.w.length; show(before);
      if (i < clips.length - 1 || more) await new Promise((k) => setTimeout(k, 170)); // a short breath
      if (over()) return;
    }
    sound = null; actions(about); idle();
    if (handsFree && open) setTimeout(() => n == turn && open && handsFree && listen(false), 250);
  }

  /* thinking */
  async function think(q, shown) {
    const n = ++turn; hush(); set("thinking", "Thinking"); talk.querySelectorAll(".mia-chips").forEach((c) => c.remove());
    const wait = el("p", "mia-mia mia-dots"); wait.innerHTML = "<i></i><i></i><i></i>"; talk.append(wait); down();
    let heard = "", started = false, finish = () => {};
    const start = (d) => {
      started = true; wait.remove(); if (n != turn) return;
      if (d.topics?.[0] == "unclear" && handsFree && !heard) { handsFree = false; return idle(); } // silence: she stops listening
      const said = { q: heard, ids: [...d.ids] }; if (d.topics?.[0] != "unclear") past.push(said);
      play(d.ids, d.topics || [], d.end ? null : new Promise((ok) => { finish = (m) => { if (m) said.ids.push(...m.ids); ok(m); }; }));
    };
    try {
      const r = await fetch(BRAIN, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...q, past: past.slice(-3), used, page: PAGE }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error((await r.json()).error);
      const read = r.body.getReader(), dec = new TextDecoder(); let buf = "", ended = false;
      while (!ended) { // one line for what she heard, one for her opening, one for the rest
        const { value, done } = await read.read(); if (value) buf += dec.decode(value, { stream: true });
        for (let k; (k = buf.indexOf("\n")) >= 0; buf = buf.slice(k + 1)) {
          const d = JSON.parse(buf.slice(0, k)); if (d.error) throw new Error(d.error);
          if ("text" in d) { heard = d.text; if (!shown && heard && n == turn) { bubble("you", heard[0].toUpperCase() + heard.slice(1)); talk.append(wait); down(); } }
          if (d.ids) { if (started) finish(d); else start(d); }
          ended ||= !!d.end;
        }
        if (done && !ended) throw new Error("cut off");
      }
    } catch (e) {
      if (started) return finish(null); // she already said something useful, so she stops there
      wait.remove(); if (n != turn) return; handsFree = false;
      bubble("mia", e.message == "slow down" ? "That was a lot of questions! Please give me a minute." : "I can't think right now, sorry. You can write to Zak or book a call."); A && actions(["contact"]); idle();
    }
  }

  /* listening: starts after a click, stops by itself after a short silence */
  async function listen(clicked) {
    if (rec) return;
    if (clicked) { handsFree = true; turn++; hush(); }
    const n = turn; let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch { handsFree = false; bubble("mia", "I can't hear you: the microphone is blocked. You can type instead."); field.focus(); return idle(); }
    if (n != turn || !open) return stream.getTracks().forEach((t) => t.stop());
    const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), parts = [];
    const code = 'registerProcessor("mia",class extends AudioWorkletProcessor{process(i){if(i[0][0])this.port.postMessage(i[0][0].slice());return true}})', url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    if (n != turn || !open) { stream.getTracks().forEach((t) => t.stop()); return ctx.close(); }
    const node = new AudioWorkletNode(ctx, "mia"), wave = [...box.querySelectorAll(".mia-wave i")], ms = 128 / ctx.sampleRate * 1000;
    let floor = .006, talking = 0, still = 0, all = 0, quiet = 0, sum = 0, k = 0, begun = false; const hist = Array(wave.length).fill(0);
    rec = { stream, ctx, parts, node, begun: () => begun };
    set("listening", "Listening"); micBtn.innerHTML = svg(I.stop); micBtn.setAttribute("aria-label", "Stop and send");
    node.port.onmessage = ({ data }) => {
      if (!rec) return;
      let e = 0; for (const v of data) e += v * v; const v = Math.sqrt(e / data.length); parts.push(data); sum += v; if (begun) all += ms; else quiet += ms;
      if (++k % 16 == 0) { hist.shift(); hist.push(Math.min(1, sum / 16 * 9)); sum = 0; wave.forEach((w, i) => (w.style.height = 4 + 26 * hist[i] + "px")); }
      const limit = Math.max(.012, floor * 3);
      if (v > limit) { talking += ms; still = 0; } else { floor = floor * .995 + v * .005; still += ms; if (!begun) talking = Math.max(0, talking - ms / 3); }
      if (talking > 180) begun = true;
      if (!begun && parts.length * ms > 700) parts.shift(); // keeps the first sound of the first word
      if (begun && still > 1000 || all > 20000) stopMic(true); else if (!begun && quiet > 9000) { handsFree = false; stopMic(false); idle(); }
    };
    src.connect(node);
  }
  function stopMic(send) {
    if (!rec) return; const { stream, ctx, parts, node, begun } = rec, rate = ctx.sampleRate; rec = null;
    node.port.onmessage = null; node.disconnect(); stream.getTracks().forEach((t) => t.stop()); ctx.close();
    micBtn.innerHTML = svg(I.mic); micBtn.setAttribute("aria-label", "Talk to Mia");
    if (!send) return;
    if (!begun()) { handsFree = false; return idle(); }
    const x = new Float32Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { x.set(p, o); o += p.length; }
    think({ audio: wav(x, rate) });
  }
  function wav(x, rate) { // 16 kHz, 16 bit, one channel, as text
    let top = .01; for (const v of x) top = Math.max(top, Math.abs(v)); const g = Math.min(12, .8 / top); // a quiet microphone is made louder
    const q = rate / 16000, n = Math.floor(x.length / q), b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { let v = 0, c = 0; for (let j = Math.floor(i * q); j < (i + 1) * q && j < x.length; j++) { v += x[j]; c++; } b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, g * v / (c || 1))) * 32767, true); }
    const u = new Uint8Array(b.buffer); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(t);
  }
  fab.addEventListener("click", () => toggle(true));
})();
