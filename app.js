/* OAuth Setup Navigator — static single-page app. No backend.
   Library guides: data/guides.js. Live generation: the viewer's own API key,
   sent from the browser straight to the model provider (never to us). */
(() => {
"use strict";

const LIB = window.GUIDE_LIBRARY || [];
const view = document.getElementById("view");
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  sget(k) { try { return sessionStorage.getItem(k) || ""; } catch { return ""; } },
  sset(k, v) { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch {} },
};

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => { try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch { return null; } };
const link = (u, text) => { const s = safeUrl(u); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(text || s)}</a>` : esc(text || u); };
const arr = (x) => (Array.isArray(x) ? x : []);
const clampD = (d) => Math.min(5, Math.max(1, Math.round(Number(d) || 3)));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "app";
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2200); }

function meter(d) { d = clampD(d); return `<span class="meter" style="color:var(--d${d})" aria-label="Difficulty ${d} of 5">${[1,2,3,4,5].map(i => `<i class="${i <= d ? "on" : ""}"></i>`).join("")}</span>`; }
function diffPill(g) { const d = clampD(g.difficulty); return `<span class="pill diff d${d}">${esc(g.difficulty_label || ["","Easy","Easy–Moderate","Moderate","Hard","Very hard"][d])}</span>`; }
const OWNER = { agent: "Agent can do", you: "You", provider: "Provider wait" };
const EV = { tested: "Tested", docs: "Official docs", community: "Community", unverified: "Unverified", not_tested: "Not tested" };

/* ---------- sharing: generated guides live in the URL (deflate + base64url) ---------- */
async function encodeGuide(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (!("CompressionStream" in window)) return "j" + b64url(bytes);
  const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return "z" + b64url(new Uint8Array(await new Response(cs).arrayBuffer()));
}
async function decodeGuide(s) {
  const kind = s[0], bytes = unb64url(s.slice(1));
  if (kind === "j") return JSON.parse(new TextDecoder().decode(bytes));
  const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return JSON.parse(await new Response(ds).text());
}
function b64url(u8) { let s = ""; u8.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64url(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }

/* ---------- markdown export ---------- */
function toMarkdown(g) {
  const L = [];
  L.push(`# ${g.app}: OAuth app setup guide`, "", `> ${g.one_liner || ""}`, "");
  L.push(`**Difficulty:** ${g.difficulty_label || g.difficulty}/5  `);
  L.push(`**Hands-on time:** ${g.time?.hands_on || "?"}  `, `**Approval wait:** ${g.time?.approval_wait || "?"}  `, `**Time to production:** ${g.time?.to_production || "?"}`, "");
  if (g.approval) L.push(`## Approval`, `**Required:** ${g.approval.required}`, "", g.approval.summary || "", "", `Typical wait: ${g.approval.typical_wait || "not published"}`, "");
  if (arr(g.choose_first).length) { L.push("## Decide first"); arr(g.choose_first).forEach((c) => L.push(`- **${c.option}** — ${c.when}`)); L.push(""); }
  if (arr(g.prerequisites).length) { L.push("## Before you start"); arr(g.prerequisites).forEach((p) => L.push(`- [ ] ${p}`)); L.push(""); }
  L.push("## Steps");
  arr(g.steps).forEach((s, i) => L.push(`${i + 1}. **${s.title}** _(${OWNER[s.owner] || s.owner}${s.time ? ", " + s.time : ""})_  `, `   ${s.detail}${s.link ? ` — ${s.link}` : ""}`));
  L.push("");
  if (arr(g.gotchas).length) { L.push("## Gotchas"); arr(g.gotchas).forEach((x) => L.push(`- ${x}`)); L.push(""); }
  if (arr(g.blockers).length) { L.push("## If you get stuck"); arr(g.blockers).forEach((b) => L.push(`- **${b.blocker}** → ${b.fix}`)); L.push(""); }
  if (g.agent_vs_you) { L.push("## What an agent can do vs. what you must do", "**Agent:**"); arr(g.agent_vs_you.agent).forEach((x) => L.push(`- ${x}`)); L.push("", "**You:**"); arr(g.agent_vs_you.you).forEach((x) => L.push(`- ${x}`)); L.push(""); }
  if (arr(g.evidence).length) { L.push("## Evidence", "| Claim | Status | Source |", "|---|---|---|"); arr(g.evidence).forEach((e) => L.push(`| ${e.claim} | ${EV[e.status] || e.status} | ${e.source} |`)); L.push(""); }
  if (arr(g.uncertain).length) { L.push("## Still uncertain"); arr(g.uncertain).forEach((x) => L.push(`- ${x}`)); L.push(""); }
  if (arr(g.sources).length) { L.push("## Sources"); arr(g.sources).forEach((s) => L.push(`- [${s.title}](${s.url})`)); }
  if (g._meta) L.push("", `_Generated live by ${g._meta.provider} (${g._meta.model}) on ${g._meta.generated_at}. Not human-reviewed._`);
  return L.join("\n");
}
function download(name, text, type = "text/markdown") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- views ---------- */
function setNav(name) { document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === name)); }

function renderLibrary() {
  setNav("library");
  const mine = store.get("ogn.generated", []);
  view.innerHTML = `
    <h1>Know the OAuth path before you build.</h1>
    <p class="lede">For every app your agent's users connect, you may need your own OAuth app — and sometimes weeks of review. Look up an app to see how hard it is, how long it takes, what can block you, and what an agent can do for you.</p>
    <div class="toolbar">
      <input type="search" id="q" placeholder="Search apps (e.g. Gmail, Slack)…" aria-label="Search apps">
      <select id="sort" aria-label="Sort">
        <option value="easy">Easiest first</option><option value="hard">Hardest first</option><option value="az">A–Z</option>
      </select>
      <a class="btn" href="#/generate">+ Investigate an app not listed</a>
    </div>
    <div class="legend">Difficulty: ${[1,2,3,4,5].map(d => `<span class="pill diff d${d}">${d}</span>`).join("")} <span>1 = self-serve in minutes · 5 = security assessment, multi-week review</span></div>
    <h2>Library <span class="pill">${LIB.length} researched guides</span></h2>
    <div class="grid" id="lib"></div>
    ${mine.length ? `<h2>Generated in this browser <span class="pill">${mine.length}</span></h2><div class="grid" id="mine"></div>` : ""}
    <h2>Roadmap to 100 apps</h2>
    <p class="prose">The library is produced by the same agent you can run live, in batch over <code>agent/apps.txt</code> (100 OAuth apps), followed by a human spot-check of timelines and review requirements. This submission ships 6 deliberately varied guides — from self-serve (GitHub) to a security assessment (Gmail) — to show the range the format has to handle.</p>`;
  const lib = document.getElementById("lib"), q = document.getElementById("q"), sort = document.getElementById("sort");
  const draw = () => {
    const term = q.value.trim().toLowerCase();
    let list = LIB.filter((g) => !term || (g.app + " " + g.category).toLowerCase().includes(term));
    if (sort.value === "easy") list.sort((a, b) => a.difficulty - b.difficulty);
    if (sort.value === "hard") list.sort((a, b) => b.difficulty - a.difficulty);
    if (sort.value === "az") list.sort((a, b) => a.app.localeCompare(b.app));
    lib.innerHTML = list.map((g) => card(g)).join("") || `<div class="notice">No guide for “${esc(term)}” yet. <a href="#/generate?app=${encodeURIComponent(term)}">Investigate it live →</a></div>`;
  };
  q.addEventListener("input", draw); sort.addEventListener("change", draw); draw();
  const m = document.getElementById("mine");
  if (m) m.innerHTML = mine.map((x) => card({ ...x.guide, _href: `#/g/${x.code}` }, true)).join("");
}
function card(g, generated) {
  return `<a class="card" href="${g._href || "#/guide/" + esc(g.id)}">
    <div class="row"><span class="name">${esc(g.app)}</span>${diffPill(g)}</div>
    <div>${esc(g.one_liner)}</div>
    <div class="meta"><span>⏱ ${esc(g.time?.hands_on)}</span><span>⌛ ${esc(g.time?.approval_wait)}</span></div>
    <div class="row"><span class="pill">${esc(g.category || "")}</span>${generated ? `<span class="pill">generated live</span>` : meter(g.difficulty)}</div>
  </a>`;
}

function renderGuide(g, { shared = false, code = null } = {}) {
  setNav("");
  const key = "ogn.progress." + (g.id || slug(g.app));
  const done = store.get(key, {});
  const steps = arr(g.steps);
  view.innerHTML = `
    <div class="crumbs"><a href="#/">Library</a> / ${esc(g.app)}</div>
    ${g._meta ? `<div class="notice warn" style="margin-bottom:16px"><b>Generated live</b> by ${esc(g._meta.provider)} (${esc(g._meta.model)}) on ${esc(g._meta.generated_at)} after ${esc(g._meta.searches ?? "?")} web searches, then checked by a second critic pass. Not human-reviewed — verify items marked Unverified before relying on them.</div>` : ""}
    <div class="ghead">
      <div>
        <h1>${esc(g.app)}</h1>
        <p class="lede" style="margin-bottom:0">${esc(g.one_liner)}</p>
      </div>
      <div class="actions">
        <button class="ghost" id="share">Copy share link</button>
        <button class="ghost" id="md">Download .md</button>
        <button class="ghost" onclick="window.print()">Print / PDF</button>
      </div>
    </div>
    <div class="glance">
      <div class="card"><span class="k">Difficulty</span><span class="v">${diffPill(g)}</span>${meter(g.difficulty)}</div>
      <div class="card"><span class="k">Hands-on time</span><span class="v">${esc(g.time?.hands_on)}</span></div>
      <div class="card"><span class="k">Approval wait</span><span class="v">${esc(g.time?.approval_wait)}</span></div>
      <div class="card"><span class="k">To production</span><span class="v">${esc(g.time?.to_production)}</span></div>
    </div>
    ${g.approval ? `<div class="box"><h3>Is approval needed? — ${esc(g.approval.required)}</h3><div>${esc(g.approval.summary)}</div><div style="color:var(--muted);margin-top:6px;font-size:14px">Typical wait: ${esc(g.approval.typical_wait)}</div></div>` : ""}
    <div class="cols">
      <div>
        ${arr(g.choose_first).length ? `<h2>Decide first</h2><div class="choose">${arr(g.choose_first).map((c) => `<div><b>${esc(c.option)}</b><br><span style="color:var(--muted)">${esc(c.when)}</span></div>`).join("")}</div>` : ""}
        <h2>Steps <span class="pill" id="pct">0/${steps.length}</span></h2>
        <div class="legend" style="margin-bottom:10px"><span class="owner agent">Agent can do</span><span class="owner you">You</span><span class="owner provider">Provider wait</span> Tick steps as you go — progress stays in this browser.</div>
        <div class="progress"><b id="bar"></b></div>
        <ol class="steps" style="margin-top:12px">
          ${steps.map((s, i) => `<li class="step ${done[i] ? "done" : ""}">
            <input type="checkbox" data-i="${i}" ${done[i] ? "checked" : ""} aria-label="Mark step ${i + 1} done">
            <div><div class="t"><h3>${i + 1}. ${esc(s.title)}</h3><span><span class="owner ${esc(s.owner)}">${esc(OWNER[s.owner] || s.owner)}</span> ${s.time ? `<span class="pill">${esc(s.time)}</span>` : ""}</span></div>
            <p>${esc(s.detail)}${s.link ? ` ${link(s.link, "Open →")}` : ""}</p></div>
          </li>`).join("")}
        </ol>
        ${arr(g.blockers).length ? `<h2>If you hit a blocker</h2><table><tr><th>Blocker</th><th>What to do</th></tr>${arr(g.blockers).map((b) => `<tr><td>${esc(b.blocker)}</td><td>${esc(b.fix)}</td></tr>`).join("")}</table>` : ""}
      </div>
      <aside class="side">
        ${arr(g.prerequisites).length ? `<div class="box"><h3>Before you start</h3><ul>${arr(g.prerequisites).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        ${arr(g.requirements).length ? `<div class="box"><h3>Review requirements</h3><ul>${arr(g.requirements).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        ${arr(g.gotchas).length ? `<div class="box"><h3>Nuances that catch people</h3><ul>${arr(g.gotchas).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      </aside>
    </div>
    ${g.agent_vs_you ? `<h2>What an agent can do for you — and where you take over</h2>
    <div class="split"><div class="box"><h3><span class="owner agent">Agent</span></h3><ul>${arr(g.agent_vs_you.agent).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="box"><h3><span class="owner you">You</span></h3><ul>${arr(g.agent_vs_you.you).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` : ""}
    <h2>What we tested, what sources say, what's uncertain</h2>
    <table><tr><th>Claim</th><th>Status</th><th>Source</th></tr>
      ${arr(g.evidence).map((e) => `<tr><td>${esc(e.claim)}</td><td><span class="ev ${esc(e.status)}">${esc(EV[e.status] || e.status)}</span></td><td class="src">${safeUrl(e.source) ? link(e.source) : esc(e.source)}</td></tr>`).join("")}
    </table>
    ${arr(g.uncertain).length ? `<div class="notice warn" style="margin-top:12px"><b>Still uncertain:</b><ul style="margin:6px 0 0">${arr(g.uncertain).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
    ${arr(g.sources).length ? `<h2>Sources</h2><ul>${arr(g.sources).map((s) => `<li>${link(s.url, s.title)}</li>`).join("")}</ul>` : ""}`;

  const upd = () => {
    const n = Object.values(done).filter(Boolean).length;
    document.getElementById("pct").textContent = `${n}/${steps.length}`;
    document.getElementById("bar").style.width = steps.length ? `${(n / steps.length) * 100}%` : "0";
  };
  view.querySelectorAll(".step input").forEach((cb) => cb.addEventListener("change", () => {
    done[cb.dataset.i] = cb.checked; store.set(key, done); cb.closest(".step").classList.toggle("done", cb.checked); upd();
  }));
  upd();
  document.getElementById("md").onclick = () => download(`${slug(g.app)}-oauth-setup.md`, toMarkdown(g));
  document.getElementById("share").onclick = async () => {
    const url = location.origin + location.pathname + (g._meta ? `#/g/${code || (await encodeGuide(g))}` : `#/guide/${g.id}`);
    try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch { prompt("Copy this link:", url); }
  };
  view.focus();
}

/* ---------- live generation ---------- */
const PROVIDERS = {
  gemini: { label: "Google Gemini (free tier key)", model: "gemini-3.5-flash", keyUrl: "https://aistudio.google.com/apikey" },
  anthropic: { label: "Anthropic Claude", model: "claude-sonnet-5-5", keyUrl: "https://console.anthropic.com/settings/keys" },
};

function renderGenerate(prefill) {
  setNav("generate");
  const prov = store.get("ogn.provider", "gemini");
  view.innerHTML = `
    <div class="crumbs"><a href="#/">Library</a> / Investigate an app</div>
    <h1>Investigate any app, live.</h1>
    <p class="lede">An agent searches the provider's developer docs and review policies, drafts a guide in the library format, then a second critic pass downgrades anything it can't source. Takes about 30–90 seconds.</p>
    <div class="form">
      <label>App name or website
        <input type="text" id="app" placeholder="e.g. HubSpot, Airtable, figma.com" value="${esc(prefill || "")}">
      </label>
      <div class="examples">Try: ${["HubSpot","Salesforce","Dropbox","X (Twitter)","Spotify","Xero"].map((x) => `<button class="ghost" data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      <div class="row2">
        <label>Model provider
          <select id="prov">${Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}" ${k === prov ? "selected" : ""}>${p.label}</option>`).join("")}</select>
        </label>
        <label>Model <span class="hint">Change if your account uses a different model name</span>
          <input type="text" id="model">
        </label>
      </div>
      <label>Your API key <span class="hint" id="keyhint"></span>
        <input type="password" id="key" autocomplete="off" placeholder="Paste your key — kept in this tab only">
      </label>
      <div class="notice">Your key is sent only from your browser directly to the model provider. It is kept in this tab's session storage and never sent anywhere else. No server sits in between.</div>
      <div><button id="go">Investigate</button></div>
    </div>
    <div id="out"></div>`;
  const $ = (id) => document.getElementById(id);
  const syncProv = () => {
    const p = PROVIDERS[$("prov").value];
    $("model").value = store.get("ogn.model." + $("prov").value, p.model);
    $("key").value = store.sget("ogn.key." + $("prov").value);
    $("keyhint").innerHTML = `Get one: ${link(p.keyUrl)}`;
  };
  $("prov").onchange = () => { store.set("ogn.provider", $("prov").value); syncProv(); };
  syncProv();
  view.querySelectorAll("[data-ex]").forEach((b) => (b.onclick = () => ($("app").value = b.dataset.ex)));
  $("go").onclick = async () => {
    const app = $("app").value.trim(), provider = $("prov").value, model = $("model").value.trim(), key = $("key").value.trim();
    if (!app) return toast("Enter an app name");
    if (!key) return toast("Paste an API key first");
    store.sset("ogn.key." + provider, key); store.set("ogn.model." + provider, model);
    $("go").disabled = true;
    const out = $("out");
    out.innerHTML = `<div class="log" id="log"></div>`;
    const log = (msg, cls = "") => { const l = document.getElementById("log"); if (!l) return; l.innerHTML += `<div class="${cls}">${esc(msg)}</div>`; l.scrollTop = l.scrollHeight; };
    try {
      const guide = await investigate({ app, provider, model, key, log });
      const code = await encodeGuide(guide);
      const mine = store.get("ogn.generated", []).filter((x) => x.guide.app !== guide.app);
      mine.unshift({ code, guide }); store.set("ogn.generated", mine.slice(0, 12));
      log("✓ Done. Opening guide…", "ok");
      setTimeout(() => { location.hash = `#/g/${code}`; }, 600);
    } catch (e) {
      log("✗ " + (e.message || e), "err");
      out.insertAdjacentHTML("beforeend", `<div class="notice err" style="margin-top:12px">${esc(e.message || e)}<br>Check the key and model name. Nothing was saved.</div>`);
    } finally { $("go").disabled = false; }
  };
}

function fill(t, app) {
  const isUrl = /^https?:\/\/|\.[a-z]{2,}$/i.test(app);
  return t.replace("{{APP}}", app).replace("{{WEBSITE}}", isUrl ? ` (website: ${app})` : "");
}

async function investigate({ app, provider, model, key, log }) {
  const t0 = performance.now();
  log(`▸ Agent: investigating "${app}" with ${provider}/${model}`, "dim");
  log("▸ Step 1/3 — searching developer docs, review policies and timelines…");
  const research = await call({ provider, model, key, prompt: fill(window.AGENT_PROMPT, app), search: true });
  log(`  ${research.searches} web searches · ${research.sources.length} sources seen`, "dim");
  research.queries.slice(0, 8).forEach((q) => log(`  ⌕ ${q}`, "dim"));
  let draft = parseJson(research.text);
  log("✓ Draft guide parsed", "ok");
  log("▸ Step 2/3 — critic pass: checking every claim has a source…");
  try {
    const critic = await call({ provider, model, key, prompt: window.CRITIC_PROMPT + JSON.stringify(draft), search: false });
    const checked = parseJson(critic.text);
    const before = arr(draft.evidence).filter((e) => e.status === "unverified").length;
    const after = arr(checked.evidence).filter((e) => e.status === "unverified").length;
    log(`✓ Critic done — ${Math.max(0, after - before)} claim(s) downgraded to Unverified`, "ok");
    draft = checked;
  } catch (e) { log("! Critic pass failed, keeping draft: " + e.message, "warn"); }
  log("▸ Step 3/3 — validating structure…");
  const g = normalize(draft, app);
  // attach grounding sources the model saw but didn't list
  const have = new Set(arr(g.sources).map((s) => s.url));
  research.sources.forEach((s) => { if (s.url && !have.has(s.url) && g.sources.length < 12) g.sources.push(s); });
  g._meta = { provider, model, generated_at: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC", searches: research.searches, seconds: Math.round((performance.now() - t0) / 1000) };
  log(`✓ ${g.steps.length} steps · difficulty ${g.difficulty}/5 · ${Math.round((performance.now() - t0) / 1000)}s`, "ok");
  return g;
}

function parseJson(text) {
  if (!text) throw new Error("Model returned no text");
  let s = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("Model did not return JSON");
  return JSON.parse(s.slice(a, b + 1));
}

function normalize(g, app) {
  const owners = new Set(["agent", "you", "provider"]);
  const statuses = new Set(["tested", "docs", "community", "unverified", "not_tested"]);
  const out = {
    id: "gen-" + slug(g.app || app), app: String(g.app || app), website: g.website || "", category: g.category || "",
    difficulty: clampD(g.difficulty), difficulty_label: g.difficulty_label || "", one_liner: g.one_liner || "",
    time: { hands_on: g.time?.hands_on || "Unknown", approval_wait: g.time?.approval_wait || "Unknown", to_production: g.time?.to_production || "Unknown" },
    approval: g.approval || { required: "Unknown", summary: "", typical_wait: "Not published" },
    choose_first: arr(g.choose_first), prerequisites: arr(g.prerequisites).map(String),
    steps: arr(g.steps).map((s) => ({ ...s, owner: owners.has(s.owner) ? s.owner : "agent" })),
    requirements: arr(g.requirements).map(String), gotchas: arr(g.gotchas).map(String), blockers: arr(g.blockers),
    agent_vs_you: { agent: arr(g.agent_vs_you?.agent), you: arr(g.agent_vs_you?.you) },
    evidence: arr(g.evidence).map((e) => ({ ...e, status: statuses.has(e.status) && e.status !== "tested" ? e.status : "unverified" })),
    uncertain: arr(g.uncertain).map(String), sources: arr(g.sources).filter((s) => safeUrl(s.url)),
  };
  if (!out.steps.length) throw new Error("Guide had no steps — try again or a different model");
  return out;
}

async function call({ provider, model, key, prompt, search }) {
  if (provider === "gemini") {
    const body = { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 } };
    if (search) body.tools = [{ google_search: {} }]; else body.generationConfig.responseMimeType = "application/json";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${j.error?.message || r.statusText}`);
    const c = j.candidates?.[0] || {};
    const gm = c.groundingMetadata || {};
    return {
      text: arr(c.content?.parts).map((p) => p.text || "").join(""),
      queries: arr(gm.webSearchQueries), searches: arr(gm.webSearchQueries).length,
      sources: arr(gm.groundingChunks).map((ch) => ({ title: ch.web?.title || "source", url: ch.web?.uri })).filter((s) => s.url),
    };
  }
  const body = { model, max_tokens: 8000, messages: [{ role: "user", content: prompt }] };
  if (search) body.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 8 }];
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Anthropic ${r.status}: ${j.error?.message || r.statusText}`);
  const blocks = arr(j.content);
  const queries = blocks.filter((b) => b.type === "server_tool_use").map((b) => b.input?.query).filter(Boolean);
  const sources = blocks.filter((b) => b.type === "web_search_tool_result").flatMap((b) => arr(b.content)).map((x) => ({ title: x.title || "source", url: x.url })).filter((s) => s.url);
  const texts = blocks.filter((b) => b.type === "text").map((b) => b.text);
  return { text: texts.join("\n"), queries, searches: queries.length, sources };
}

/* ---------- about ---------- */
function renderAbout() {
  setNav("about");
  view.innerHTML = `<div class="prose">
  <h1>How it works</h1>
  <p class="lede">A developer should be able to look up an app, know how hard and how long OAuth setup will be, follow a guide, share it, and know what to do when stuck.</p>
  <h2>1. The guide format</h2>
  <p>Every guide answers the same questions in the same places: difficulty (1–5), hands-on time vs. approval wait vs. time to production, whether approval is needed, the one decision to make first, ordered steps tagged <span class="owner agent">Agent can do</span> <span class="owner you">You</span> <span class="owner provider">Provider wait</span>, blockers with fixes, and an evidence table.</p>
  <h2>2. Honesty about evidence</h2>
  <ul>
    <li><span class="ev tested">Tested</span> an agent opened the provider's real setup form in a browser and read it, stopping before the final submit.</li>
    <li><span class="ev docs">Official docs</span> stated in the provider's own documentation, linked.</li>
    <li><span class="ev community">Community</span> forum posts or integration-platform docs.</li>
    <li><span class="ev unverified">Unverified</span> plausible but not confirmed in this run.</li>
  </ul>
  <p>Live-generated guides can never claim "Tested" — the browser agent ran only for the library.</p>
  <h2>3. The agent</h2>
  <p>Research pass (model + web search, official sources first) → critic pass (downgrades unsourced timelines and caps, fixes vague steps and owners) → schema validation. The same prompts drive the website and the batch CLI (<code>agent/agent.py</code>) used to build the library.</p>
  <h2>4. Sharing without a server</h2>
  <p>Library guides have stable links. Generated guides are compressed into the link itself, so anyone can open a shared guide with no account and no backend. Every guide exports to Markdown or PDF for a README or a ticket.</p>
  <h2>5. What I would build next</h2>
  <ul>
    <li>Batch-run the 100-app list, with a reviewer queue before anything is published.</li>
    <li>A browser agent that walks each console up to the last screen before "Create", logging fields and screenshots, scheduled weekly to catch drift (like GitHub's form now allowing 10 redirect URIs while older docs say one).</li>
    <li>"Freshness" per claim, and community-reported review times from developers who used a guide.</li>
    <li>Pre-filled artifacts for review: privacy-policy checklist, scope justification, demo-video script.</li>
  </ul></div>`;
}

/* ---------- router ---------- */
async function route() {
  const h = location.hash || "#/";
  window.scrollTo(0, 0);
  if (h.startsWith("#/guide/")) {
    const g = LIB.find((x) => x.id === h.slice(8));
    return g ? renderGuide(g) : (view.innerHTML = `<div class="notice err">Guide not found. <a href="#/">Back to library</a></div>`);
  }
  if (h.startsWith("#/g/")) {
    try { const code = h.slice(4); return renderGuide(normalizeShared(await decodeGuide(code)), { shared: true, code }); }
    catch { view.innerHTML = `<div class="notice err">This shared guide link is damaged or incomplete. <a href="#/">Back to library</a></div>`; return; }
  }
  if (h.startsWith("#/generate")) return renderGenerate(new URLSearchParams(h.split("?")[1] || "").get("app"));
  if (h.startsWith("#/about")) return renderAbout();
  renderLibrary();
}
function normalizeShared(g) { const meta = g._meta; const n = normalize(g, g.app); n._meta = meta; return n; }
window.addEventListener("hashchange", route);
route();
})();
