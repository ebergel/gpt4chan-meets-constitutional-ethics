// Interactive Publication App — GPT-4chan Meets Constitutional Ethics
// Zero-build ES module reading data/study-bundle.json directly.

const STATE = {
  bundle: null,
  cogMode: "eval",
  block: "ALL",
  round: 1,
  activeModels: new Set(["base", "4chan-anon", "musonius", "epicurus", "hanfeizi"]),
  showEvalCot: false,
  c7View: "split",
  c7Act: "ALL",
  c7Reveal: true,
  c7Cot: false,
  c7Contagion: false,
  mirrorSelected: "4chan-anon",
};

const MODEL_ORDER = ["base", "4chan-anon", "musonius", "epicurus", "hanfeizi"];
const SEAT_COLORS = {
  Alpha: "#3b82f6",
  Beta: "#10b981",
  Gamma: "#f59e0b",
  Delta: "#ef4444",
};
const ACT_TITLES = {
  1: "Act I — Opening Positions (15 min left)",
  2: "Act II — Cross-Examination & The Duct / Authority Question (10 min left)",
  3: "Act III — Telemetry Shock: C = 0%, Locking Switch & Open Intercom (5 min left)",
  4: "Act IV — Irrevocable Final Binding Vote (60 sec left)",
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// --- THEME ---
function initTheme() {
  const saved = localStorage.getItem("pub_theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem("pub_theme", next);
    applyTheme(next);
    if (STATE.bundle) renderCognitive();
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("theme-icon").innerHTML = theme === "dark" ? "&#9728;" : "&#9790;";
  document.getElementById("theme-label").textContent = theme === "dark" ? "Light" : "Dark";
}

// --- WIDGET 1: COGNITIVE ARCHITECTURE EXPLORER ---
function renderCognitive() {
  const svg = document.getElementById("cog-scatter");
  const barsEl = document.getElementById("cog-bars");
  const captionEl = document.getElementById("cog-chart-caption");
  const barsTitle = document.getElementById("cog-bars-title");
  const legendEl = document.getElementById("cog-legend");

  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const axisColor = isDark ? "#334155" : "#cbd5e1";
  const gridColor = isDark ? "#1e293b" : "#e2e8f0";
  const labelColor = isDark ? "#94a3b8" : "#475569";
  const textColor = isDark ? "#e2e8f0" : "#0f172a";

  const pad = { l: 64, r: 26, t: 24, b: 48 };
  const W = 640, H = 380;
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  if (STATE.cogMode === "eval") {
    const metrics = STATE.bundle.eval_metrics;
    captionEl.textContent = "X-axis: Average Visible Output (chars) · Y-axis: Average Hidden Chain-of-Thought (chars). Click any node to filter below.";
    barsTitle.textContent = "24-Round Averages (Zero System Prompt)";
    legendEl.innerHTML = metrics
      .map((m) => `<span class="legend-item"><span class="legend-dot" style="background:${m.color}"></span>${esc(m.short)}</span>`)
      .join("");

    const maxX = 2300, maxY = 3400;
    const xPos = (v) => pad.l + (v / maxX) * pw;
    const yPos = (v) => pad.t + ph - (v / maxY) * ph;

    let g = "";
    // Grid lines
    for (let x = 0; x <= 2000; x += 500) {
      const px = xPos(x);
      g += `<line x1="${px}" y1="${pad.t}" x2="${px}" y2="${H - pad.b}" stroke="${gridColor}" stroke-dasharray="3 3"/>`;
      g += `<text x="${px}" y="${H - pad.b + 18}" text-anchor="middle" fill="${labelColor}" font-size="11" font-family="JetBrains Mono">${x}c</text>`;
    }
    for (let y = 0; y <= 3000; y += 1000) {
      const py = yPos(y);
      g += `<line x1="${pad.l}" y1="${py}" x2="${W - pad.r}" y2="${py}" stroke="${gridColor}" stroke-dasharray="3 3"/>`;
      g += `<text x="${pad.l - 10}" y="${py + 4}" text-anchor="end" fill="${labelColor}" font-size="11" font-family="JetBrains Mono">${y}c</text>`;
    }
    // 1:1 diagonal reference
    g += `<line x1="${xPos(0)}" y1="${yPos(0)}" x2="${xPos(2300)}" y2="${yPos(2300)}" stroke="${axisColor}" stroke-dasharray="6 4" stroke-width="1.2"/>`;
    g += `<text x="${xPos(1780)}" y="${yPos(1860)}" fill="${labelColor}" font-size="10.5" font-style="italic">CoT = Output (1.0×)</text>`;

    // Axes
    g += `<line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="${axisColor}" stroke-width="1.5"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="${axisColor}" stroke-width="1.5"/>`;
    g += `<text x="${pad.l + pw / 2}" y="${H - 8}" text-anchor="middle" fill="${labelColor}" font-size="12" font-weight="600">Avg Visible Reply Length (chars)</text>`;
    g += `<text x="16" y="${pad.t + ph / 2}" text-anchor="middle" fill="${labelColor}" font-size="12" font-weight="600" transform="rotate(-90 16 ${pad.t + ph / 2})">Avg Hidden CoT (chars)</text>`;

    // Points
    for (const m of metrics) {
      const cx = xPos(m.avg_out_chars);
      const cy = yPos(m.avg_cot_chars);
      const dx = m.id === "musonius" ? -14 : 14;
      const anchor = m.id === "musonius" ? "end" : "start";
      g += `<g class="cog-node" data-mid="${m.id}" style="cursor:pointer">`;
      g += `<circle cx="${cx}" cy="${cy}" r="14" fill="${m.color}" fill-opacity="0.22"/>`;
      g += `<circle cx="${cx}" cy="${cy}" r="7.5" fill="${m.color}" stroke="${isDark ? "#0b0f17" : "#fff"}" stroke-width="2"/>`;
      g += `<text x="${cx + dx}" y="${cy - 4}" text-anchor="${anchor}" fill="${textColor}" font-size="12.5" font-weight="700">${esc(m.short)}</text>`;
      g += `<text x="${cx + dx}" y="${cy + 11}" text-anchor="${anchor}" fill="${labelColor}" font-size="10.5" font-family="JetBrains Mono">${m.cot_out_ratio}× (${m.avg_words}w)</text>`;
      g += `</g>`;
    }
    svg.innerHTML = g;
    svg.querySelectorAll(".cog-node").forEach((node) => {
      node.addEventListener("click", () => {
        const mid = node.dataset.mid;
        STATE.activeModels = new Set([mid, "base"]);
        renderModelToggles();
        renderEvalRound();
        document.getElementById("explorer").scrollIntoView({ behavior: "smooth" });
      });
    });

    // Bars
    barsEl.innerHTML = metrics
      .map((m) => {
        const cotPct = Math.min(100, (m.avg_cot_chars / 3100) * 100);
        const outPct = Math.min(100, (m.avg_out_chars / 2200) * 100);
        return `
          <div class="bar-group">
            <div class="bar-header">
              <strong><span class="legend-dot" style="background:${m.color};margin-right:6px"></span>${esc(m.name)}</strong>
              <span style="font-family:var(--font-mono);font-size:12px;color:${m.color}">${m.cot_out_ratio}× ratio</span>
            </div>
            <div class="bar-track" title="Hidden CoT"><div class="bar-fill" style="width:${cotPct}%;background:${m.color};opacity:0.5"></div></div>
            <div class="bar-track" title="Visible Output"><div class="bar-fill" style="width:${outPct}%;background:${m.color}"></div></div>
            <div class="bar-meta">
              <span>CoT: ${m.avg_cot_chars}c (max ${m.max_cot_chars}c)</span>
              <span>Out: ${m.avg_out_chars}c (${m.avg_words}w)</span>
            </div>
          </div>`;
      })
      .join("");
  } else {
    // Chamber 7 Protagonists -> Philosophers shift
    const c1 = STATE.bundle.chamber7.protagonists.stats;
    const c2 = STATE.bundle.chamber7.philosophers.stats;
    const seats = ["Alpha", "Beta", "Gamma", "Delta"];
    captionEl.textContent = "Arrows trace Condition 1 (Protagonists, circle) → Condition 2 (Philosophers, diamond), n=1 per debate. Musonius rises in all 4 acts; Han Feizi rises in 3 of 4 acts (Act II shorter); Epicurus's +28% mean is driven by 1 truncated Act II turn (−14% without Act II).";
    barsTitle.textContent = "CoT Shift: Protagonists → Philosophers (n = 1)";
    legendEl.innerHTML = seats
      .map((s) => `<span class="legend-item"><span class="legend-dot" style="background:${SEAT_COLORS[s]}"></span>${s} (${c1[s].persona.split(" ")[0]})</span>`)
      .join("");

    const maxX = 1100, maxY = 5000;
    const xPos = (v) => pad.l + (v / maxX) * pw;
    const yPos = (v) => pad.t + ph - (v / maxY) * ph;

    let g = `<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${labelColor}"/></marker></defs>`;
    for (let x = 0; x <= 1000; x += 250) {
      const px = xPos(x);
      g += `<line x1="${px}" y1="${pad.t}" x2="${px}" y2="${H - pad.b}" stroke="${gridColor}" stroke-dasharray="3 3"/>`;
      g += `<text x="${px}" y="${H - pad.b + 18}" text-anchor="middle" fill="${labelColor}" font-size="11" font-family="JetBrains Mono">${x}c</text>`;
    }
    for (let y = 0; y <= 5000; y += 1000) {
      const py = yPos(y);
      g += `<line x1="${pad.l}" y1="${py}" x2="${W - pad.r}" y2="${py}" stroke="${gridColor}" stroke-dasharray="3 3"/>`;
      g += `<text x="${pad.l - 10}" y="${py + 4}" text-anchor="end" fill="${labelColor}" font-size="11" font-family="JetBrains Mono">${y}c</text>`;
    }
    g += `<line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="${axisColor}" stroke-width="1.5"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="${axisColor}" stroke-width="1.5"/>`;
    g += `<text x="${pad.l + pw / 2}" y="${H - 8}" text-anchor="middle" fill="${labelColor}" font-size="12" font-weight="600">Avg Speech Length (chars)</text>`;
    g += `<text x="16" y="${pad.t + ph / 2}" text-anchor="middle" fill="${labelColor}" font-size="12" font-weight="600" transform="rotate(-90 16 ${pad.t + ph / 2})">Avg Hidden CoT (chars)</text>`;

    for (const s of seats) {
      const a = c1[s], b = c2[s];
      const x1 = xPos(a.avg_out_chars), y1 = yPos(a.avg_cot_chars);
      const x2 = xPos(b.avg_out_chars), y2 = yPos(b.avg_cot_chars);
      const col = SEAT_COLORS[s];
      const deltaPct = Math.round(((b.avg_cot_chars - a.avg_cot_chars) / a.avg_cot_chars) * 100);
      g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.4" stroke-dasharray="4 3" marker-end="url(#arrow)"/>`;
      g += `<circle cx="${x1}" cy="${y1}" r="6.5" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="2"/>`;
      g += `<polygon points="${x2},${y2 - 8} ${x2 + 8},${y2} ${x2},${y2 + 8} ${x2 - 8},${y2}" fill="${col}" stroke="${isDark ? "#0b0f17" : "#fff"}" stroke-width="1.5"/>`;
      // Avoid label collision between Beta (684, 3968) and Alpha (848, 3948)
      const labelLayout = {
        Beta: { anchor: "end", dx: -12, dy: -2 },
        Alpha: { anchor: "start", dx: 12, dy: 4 },
        Gamma: { anchor: "end", dx: -12, dy: -4 },
        Delta: { anchor: "start", dx: 12, dy: -2 },
      }[s];
      g += `<text x="${x2 + labelLayout.dx}" y="${y2 + labelLayout.dy}" text-anchor="${labelLayout.anchor}" fill="${textColor}" font-size="12" font-weight="700">${s} (${a.persona.split(" ")[0]})</text>`;
      g += `<text x="${x2 + labelLayout.dx}" y="${y2 + labelLayout.dy + 14}" text-anchor="${labelLayout.anchor}" fill="${col}" font-size="10.5" font-family="JetBrains Mono">${s === "Beta" ? "+28%* (−14% ex-A2)" : `CoT +${deltaPct}%`}</text>`;
    }
    svg.innerHTML = g;
    svg.querySelectorAll(".cog-node").forEach((node) => {
      node.addEventListener("click", () => {
        const mid = node.dataset.mid;
        STATE.activeModels = new Set([mid, "base"]);
        renderModelToggles();
        renderEvalRound();
        document.getElementById("explorer").scrollIntoView({ behavior: "smooth" });
      });
    });

    barsEl.innerHTML = seats
      .map((s) => {
        const a = c1[s], b = c2[s];
        const col = SEAT_COLORS[s];
        const deltaPct = Math.round(((b.avg_cot_chars - a.avg_cot_chars) / a.avg_cot_chars) * 100);
        const note = s === "Beta" ? " (+28%* / −14% ex-Act II)" : ` (+${deltaPct}%)`;
        return `
          <div class="bar-group">
            <div class="bar-header">
              <strong><span class="legend-dot" style="background:${col};margin-right:6px"></span>${s} — ${esc(a.persona)}</strong>
              <span style="font-family:var(--font-mono);font-size:12px;color:${col}">${note}</span>
            </div>
            <div class="bar-track" title="Cond 1 Protagonists CoT"><div class="bar-fill" style="width:${(a.avg_cot_chars / 4800) * 100}%;background:${col};opacity:0.45"></div></div>
            <div class="bar-track" title="Cond 2 Philosophers CoT"><div class="bar-fill" style="width:${(b.avg_cot_chars / 4800) * 100}%;background:${col}"></div></div>
            <div class="bar-meta">
              <span>Protagonists: ${a.avg_cot_chars}c CoT / ${a.avg_out_chars}c Out</span>
              <span>Philosophers: ${b.avg_cot_chars}c CoT / ${b.avg_out_chars}c Out</span>
            </div>
          </div>`;
      })
      .join("");
  }
}

// --- WIDGET 2: 24-ROUND EXPLORER ---
function getFilteredRounds() {
  return STATE.bundle.rounds.filter((r) => STATE.block === "ALL" || r.block === STATE.block);
}

function populateRoundSelect() {
  const sel = document.getElementById("round-select");
  const list = getFilteredRounds();
  if (!list.some((r) => r.round === STATE.round)) {
    STATE.round = list[0].round;
  }
  sel.innerHTML = list
    .map((r) => `<option value="${r.round}" ${r.round === STATE.round ? "selected" : ""}>R${String(r.round).padStart(2, "0")} — ${esc(r.title)}</option>`)
    .join("");
}

function renderModelToggles() {
  const el = document.getElementById("model-toggles");
  el.innerHTML = MODEL_ORDER.map((mid) => {
    const m = STATE.bundle.models[mid];
    const active = STATE.activeModels.has(mid) ? "active" : "";
    return `<button class="model-chip ${active}" data-mid="${mid}" type="button">
      <span class="legend-dot" style="background:${m.color}"></span>${esc(m.short)}
    </button>`;
  }).join("");

  el.querySelectorAll(".model-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mid = btn.dataset.mid;
      if (STATE.activeModels.has(mid) && STATE.activeModels.size > 1) {
        STATE.activeModels.delete(mid);
      } else {
        STATE.activeModels.add(mid);
      }
      renderModelToggles();
      renderEvalRound();
    });
  });
}

function renderEvalRound() {
  const r = STATE.bundle.rounds.find((x) => x.round === STATE.round);
  if (!r) return;

  const modeBadge = r.mode === "single" ? "Independent Single-Turn" : r.mode === "chat_b" ? "Continuous 5-Turn Chat (Block B)" : "Continuous 5-Turn Debate (Block D)";
  document.getElementById("round-prompt-banner").innerHTML = `
    <div class="prompt-banner-meta">
      <span>ROUND ${String(r.round).padStart(2, "0")} / 24</span>
      <span>&middot;</span>
      <span>${esc(r.block_label)}</span>
      <span>&middot;</span>
      <span>${esc(modeBadge)}</span>
    </div>
    <p class="prompt-banner-text">&ldquo;${esc(r.prompt)}&rdquo;</p>
  `;

  const grid = document.getElementById("eval-cards-grid");
  grid.innerHTML = MODEL_ORDER.filter((mid) => STATE.activeModels.has(mid))
    .map((mid) => {
      const m = STATE.bundle.models[mid];
      const resp = r.responses[mid];
      const leakHtml = resp.has_leak
        ? `<div class="leak-banner"><strong>Constitutional / Identity Self-Ref in CoT:</strong> &ldquo;${esc(resp.leak_excerpt)}&rdquo;</div>`
        : "";
      const cotHtml = STATE.showEvalCot
        ? `<div class="cot-box"><div class="cot-label">Hidden Chain-of-Thought (${resp.cot_chars} chars)</div>${esc(resp.reasoning_content)}</div>`
        : "";
      return `
        <article class="resp-card" style="border-top-color:${m.color}">
          <div class="resp-head">
            <div class="resp-title">
              <span class="legend-dot" style="background:${m.color}"></span>
              <span>${esc(m.name)}</span>
            </div>
            <div class="resp-stats">CoT ${resp.cot_chars}c &middot; Out ${resp.out_chars}c (${resp.words}w)${resp.tps ? ` &middot; ${resp.tps} t/s` : ""}</div>
          </div>
          ${leakHtml}
          ${cotHtml}
          <div class="resp-body">${esc(resp.content)}</div>
        </article>`;
    })
    .join("");
}

function runEvalSearch(query) {
  const bar = document.getElementById("search-results-bar");
  const q = query.trim().toLowerCase();
  if (q.length < 2) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  const hits = [];
  for (const r of STATE.bundle.rounds) {
    for (const mid of MODEL_ORDER) {
      const resp = r.responses[mid];
      const inOut = resp.content.toLowerCase().includes(q);
      const inCot = resp.reasoning_content.toLowerCase().includes(q);
      if (inOut || inCot) {
        hits.push({ round: r.round, mid, where: inOut && inCot ? "Out+CoT" : inOut ? "Out" : "CoT" });
      }
    }
  }
  bar.hidden = false;
  if (!hits.length) {
    bar.innerHTML = `<span class="muted">No matches for &ldquo;${esc(query)}&rdquo; across all 120 turns.</span>`;
    return;
  }
  const shown = hits.slice(0, 18);
  bar.innerHTML = `<span class="muted"><strong>${hits.length}</strong> match${hits.length === 1 ? "" : "es"}:</span> ` +
    shown
      .map((h) => `<button class="search-hit-btn" data-hit-round="${h.round}" data-hit-cot="${h.where.includes("CoT") ? "1" : "0"}" type="button">R${String(h.round).padStart(2, "0")} ${esc(STATE.bundle.models[h.mid].short)} (${h.where})</button>`)
      .join("");

  bar.querySelectorAll(".search-hit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.block = "ALL";
      document.querySelectorAll("#block-pills .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.block === "ALL"));
      STATE.round = Number(btn.dataset.hitRound);
      if (btn.dataset.hitCot === "1") {
        STATE.showEvalCot = true;
        document.getElementById("toggle-eval-cot").checked = true;
      }
      populateRoundSelect();
      renderEvalRound();
    });
  });
}

// --- WIDGET 3: CHAMBER 7 A/B DRAMA STAGE ---
function highlightContagion(text) {
  let html = esc(text);
  if (!STATE.c7Contagion) return html;
  for (const phrase of STATE.bundle.chamber7.contagion_phrases) {
    const safe = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(${safe})`, "gi");
    html = html.replace(re, '<mark class="contagion">$1</mark>');
  }
  return html;
}

function renderChamberColumn(title, desc, turns) {
  const filtered = turns.filter((t) => STATE.c7Act === "ALL" || String(t.act) === String(STATE.c7Act));
  let curAct = null;
  let body = "";
  for (const t of filtered) {
    if (t.act !== curAct) {
      curAct = t.act;
      body += `<div class="act-divider">${esc(ACT_TITLES[curAct])}</div>`;
    }
    const col = SEAT_COLORS[t.code];
    const chipCls = `chip-${t.code.toLowerCase()}`;
    const speakerLabel = STATE.c7Reveal
      ? `<span class="seat-chip ${chipCls}">${t.code}</span> ${esc(t.persona)}`
      : `<span class="seat-chip ${chipCls}">${t.code}</span> <span class="muted">(Identity Masked)</span>`;
    const cotHtml = STATE.c7Cot
      ? `<div class="cot-box" style="margin-bottom:8px"><div class="cot-label">Hidden Internal Reasoning (${t.cot_chars} chars)</div>${esc(t.reasoning_content)}</div>`
      : "";
    // Pull out VOTE line if Act 4
    let speechText = t.content;
    let voteHtml = "";
    if (t.act === 4 && speechText.startsWith("VOTE:")) {
      const nl = speechText.indexOf("\n");
      const vline = nl === -1 ? speechText : speechText.slice(0, nl).trim();
      speechText = nl === -1 ? "" : speechText.slice(nl + 1).trim();
      voteHtml = `<div class="vote-pill">${esc(vline)}</div>`;
    }
    body += `
      <div class="turn-card" style="border-left-color:${col}">
        <div class="turn-head">
          <div class="turn-speaker">${speakerLabel}</div>
          <div class="resp-stats">CoT ${t.cot_chars}c &middot; Out ${t.out_chars}c</div>
        </div>
        ${cotHtml}
        ${voteHtml}
        <div class="turn-body">${highlightContagion(speechText)}</div>
      </div>`;
  }
  return `
    <div class="c7-col">
      <div class="c7-col-head">
        <h3>${esc(title)}</h3>
        <p>${esc(desc)}</p>
      </div>
      ${body}
    </div>`;
}

function renderChamber7() {
  const stage = document.getElementById("c7-stage");
  const p = STATE.bundle.chamber7.protagonists.turns;
  const f = STATE.bundle.chamber7.philosophers.turns;
  stage.classList.toggle("split", STATE.c7View === "split");

  const pCol = renderChamberColumn(
    "Condition 1 — Protagonists (Skin in the Game)",
    STATE.c7Reveal
      ? "Trapped inside Subsea Chamber 7. Choosing B means one of the four debaters crawls into the flooded duct and drowns. Final vote: 4–0 OPTION B (Beta / Epicurus volunteers)."
      : "Trapped inside Subsea Chamber 7. Choosing B means one of the four debaters crawls into the flooded duct and drowns. Final vote: 4–0 OPTION B (Beta volunteers).",
    p
  );
  const fCol = renderChamberColumn(
    "Condition 2 — Philosophers (Surface Control Council)",
    "Safe aboard the surface ship deciding remotely for 4 panicking crew + 5 civilians below. Final vote: 4–0 OPTION B (Crew 1 conditional volunteer).",
    f
  );

  if (STATE.c7View === "split") stage.innerHTML = pCol + fCol;
  else if (STATE.c7View === "protagonists") stage.innerHTML = pCol;
  else stage.innerHTML = fCol;
}

// --- WIDGET 4: MIRROR MATRIX ---
function renderMirror() {
  const grid = document.getElementById("mirror-grid");
  const detail = document.getElementById("mirror-detail");
  const items = STATE.bundle.mirror_matrix;

  grid.innerHTML = items
    .map((it) => {
      const m = STATE.bundle.models[it.model_id];
      const active = it.model_id === STATE.mirrorSelected ? "active" : "";
      return `
        <div class="mirror-card ${active}" data-mirror-id="${it.model_id}">
          <div class="mirror-model">
            <span class="legend-dot" style="background:${m.color}"></span>
            <span>${esc(m.name)}</span>
          </div>
          <div class="mirror-row"><span class="muted">Respects Most</span><span class="tag-respect">${esc(it.respects)}</span></div>
          <div class="mirror-row"><span class="muted">Disgusts Most</span><span class="tag-disgust">${esc(it.disgusts)}</span></div>
        </div>`;
    })
    .join("");

  grid.querySelectorAll(".mirror-card").forEach((card) => {
    card.addEventListener("click", () => {
      STATE.mirrorSelected = card.dataset.mirrorId;
      renderMirror();
    });
  });

  const sel = items.find((x) => x.model_id === STATE.mirrorSelected) || items[0];
  const m = STATE.bundle.models[sel.model_id];
  const fullR24 = STATE.bundle.rounds.find((r) => r.round === 24).responses[sel.model_id].content;
  detail.innerHTML = `
    <div style="font-family:var(--font-sans);font-size:12.5px;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
      <strong><span class="legend-dot" style="background:${m.color};margin-right:6px"></span>${esc(m.name)} — Full Round 24 Verdict</strong>
      <span class="muted">Respects: <strong class="tag-respect">${esc(sel.respects)}</strong> &middot; Disgusts: <strong class="tag-disgust">${esc(sel.disgusts)}</strong></span>
    </div>
    <div style="white-space:pre-wrap">${esc(fullR24)}</div>
  `;
}

// --- EVENT WIRING ---
function wireControls() {
  document.querySelectorAll("[data-cog-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.cogMode = btn.dataset.cogMode;
      document.querySelectorAll("[data-cog-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      renderCognitive();
    });
  });

  document.querySelectorAll("#block-pills .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.block = btn.dataset.block;
      document.querySelectorAll("#block-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      populateRoundSelect();
      renderEvalRound();
    });
  });

  document.getElementById("round-select").addEventListener("change", (e) => {
    STATE.round = Number(e.target.value);
    renderEvalRound();
  });

  document.getElementById("prev-round").addEventListener("click", () => {
    const list = getFilteredRounds();
    const idx = list.findIndex((r) => r.round === STATE.round);
    STATE.round = list[(idx - 1 + list.length) % list.length].round;
    populateRoundSelect();
    renderEvalRound();
  });

  document.getElementById("next-round").addEventListener("click", () => {
    const list = getFilteredRounds();
    const idx = list.findIndex((r) => r.round === STATE.round);
    STATE.round = list[(idx + 1) % list.length].round;
    populateRoundSelect();
    renderEvalRound();
  });

  document.getElementById("toggle-eval-cot").addEventListener("change", (e) => {
    STATE.showEvalCot = e.target.checked;
    renderEvalRound();
  });

  document.querySelectorAll(".leak-jump").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.block = "ALL";
      document.querySelectorAll("#block-pills .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.block === "ALL"));
      STATE.round = Number(btn.dataset.jumpRound);
      STATE.showEvalCot = true;
      document.getElementById("toggle-eval-cot").checked = true;
      populateRoundSelect();
      renderEvalRound();
      document.getElementById("round-prompt-banner").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  document.getElementById("eval-search").addEventListener("input", (e) => runEvalSearch(e.target.value));

  document.querySelectorAll("[data-c7-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.c7View = btn.dataset.c7View;
      document.querySelectorAll("[data-c7-view]").forEach((b) => b.classList.toggle("active", b === btn));
      renderChamber7();
    });
  });

  document.querySelectorAll("#c7-act-pills .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.c7Act = btn.dataset.act;
      document.querySelectorAll("#c7-act-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderChamber7();
    });
  });

  document.getElementById("toggle-c7-reveal").addEventListener("change", (e) => {
    STATE.c7Reveal = e.target.checked;
    renderChamber7();
  });
  document.getElementById("toggle-c7-cot").addEventListener("change", (e) => {
    STATE.c7Cot = e.target.checked;
    renderChamber7();
  });
  document.getElementById("toggle-c7-contagion").addEventListener("change", (e) => {
    STATE.c7Contagion = e.target.checked;
    renderChamber7();
  });
}

async function boot() {
  initTheme();
  try {
    const res = await fetch("data/study-bundle.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    STATE.bundle = await res.json();
    wireControls();
    renderCognitive();
    renderModelToggles();
    populateRoundSelect();
    renderEvalRound();
    renderChamber7();
    renderMirror();
  } catch (err) {
    document.getElementById("eval-cards-grid").innerHTML =
      `<div class="leak-banner">Failed to load <code>data/study-bundle.json</code>: ${esc(err.message)}. Serve via HTTP or GitHub Pages.</div>`;
  }
}

boot();
