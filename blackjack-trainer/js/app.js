(() => {
  const S = window.FeltEdgeStrategy;
  const STORAGE_KEY = "felt-edge-stats-v1";

  const state = {
    view: "home",
    scenario: null,
    answered: false,
    chartKind: "hard",
    stats: loadStats(),
  };

  const els = {
    views: [...document.querySelectorAll(".view")],
    navButtons: [...document.querySelectorAll(".nav-pills [data-view]")],
    goButtons: [...document.querySelectorAll("[data-go]")],
    dealerCards: document.getElementById("dealer-cards"),
    playerCards: document.getElementById("player-cards"),
    dealerMeta: document.getElementById("dealer-meta"),
    playerMeta: document.getElementById("player-meta"),
    feedback: document.getElementById("feedback"),
    actionButtons: [...document.querySelectorAll(".action-pad [data-action]")],
    btnNext: document.getElementById("btn-next"),
    btnReset: document.getElementById("btn-reset-stats"),
    focusSelect: document.getElementById("focus-select"),
    statStreak: document.getElementById("stat-streak"),
    statCorrect: document.getElementById("stat-correct"),
    statAttempts: document.getElementById("stat-attempts"),
    statAccuracy: document.getElementById("stat-accuracy"),
    chartTabs: [...document.querySelectorAll(".chart-tabs [data-chart]")],
    strategyTable: document.getElementById("strategy-table"),
    chartInspector: document.getElementById("chart-inspector"),
    edgeMeter: document.getElementById("edge-meter"),
  };

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { streak: 0, bestStreak: 0, correct: 0, attempts: 0 };
      return { streak: 0, bestStreak: 0, correct: 0, attempts: 0, ...JSON.parse(raw) };
    } catch {
      return { streak: 0, bestStreak: 0, correct: 0, attempts: 0 };
    }
  }

  function saveStats() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.stats));
  }

  function setView(name) {
    state.view = name;
    els.views.forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
    els.navButtons.forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    if (name === "practice" && !state.scenario) dealHand();
    if (name === "academy") {
      requestAnimationFrame(() => els.edgeMeter?.classList.add("animate"));
    }
    if (name === "chart") renderChart();
  }

  function cardEl(card, delay = 0) {
    const div = document.createElement("div");
    div.className = `card deal-in${card.red ? " red" : ""}`;
    div.style.animationDelay = `${delay}ms`;
    div.setAttribute("aria-label", `${card.rank} of ${suitName(card.suit)}`);
    div.innerHTML = `
      <div class="corner tl"><span>${card.display || card.rank}</span><span>${card.suit}</span></div>
      <div class="suit-center">${card.suit}</div>
      <div class="corner br"><span>${card.display || card.rank}</span><span>${card.suit}</span></div>
    `;
    return div;
  }

  function suitName(suit) {
    return { "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" }[suit] || suit;
  }

  function renderStats() {
    const { streak, correct, attempts } = state.stats;
    els.statStreak.textContent = String(streak);
    els.statCorrect.textContent = String(correct);
    els.statAttempts.textContent = String(attempts);
    els.statAccuracy.textContent = attempts
      ? `${Math.round((correct / attempts) * 100)}%`
      : "—";
  }

  function dealHand() {
    const focus = els.focusSelect.value;
    const prefer = focus === "any" ? null : focus;
    state.scenario = S.randomScenario(prefer);
    state.answered = false;

    const { cards, dealer, hand } = state.scenario;
    els.dealerCards.replaceChildren(cardEl(dealer, 40));
    els.playerCards.replaceChildren(...cards.map((c, i) => cardEl(c, 120 + i * 90)));
    els.dealerMeta.textContent = `Showing ${S.normalizeRank(dealer.rank) === "J" || S.normalizeRank(dealer.rank) === "Q" || S.normalizeRank(dealer.rank) === "K" ? "10-value" : dealer.rank}`;
    const tot = S.handTotal(cards);
    els.playerMeta.textContent = `${hand.label} · total ${tot.total}${tot.soft ? " (soft)" : ""}`;
    els.feedback.className = "feedback";
    els.feedback.textContent = "What’s the basic-strategy play?";
    els.actionButtons.forEach((b) => {
      b.disabled = false;
      b.classList.remove("correct-flash", "wrong-flash");
    });
  }

  function normalizeGuess(action, correctAction) {
    // Allow D for DS situations when user picks Double; S for DS when they pick Stand is wrong until answered—teach DS via Double button accepting D or mapping
    if (correctAction === "DS" && action === "D") return "DS";
    if (correctAction === "D" && action === "D") return "D";
    return action;
  }

  function onGuess(action) {
    if (!state.scenario || state.answered) return;
    const correct = state.scenario.result.action;
    const guess = normalizeGuess(action, correct);
    const ok = guess === correct || (correct === "DS" && action === "D");
    // Also accept S when correct is S; for DS accept only D (prefer double) OR we accept both D and S with note
    let success = false;
    if (correct === "DS") {
      success = action === "D" || action === "S";
    } else if (correct === "D") {
      success = action === "D";
    } else if (correct === "R") {
      success = action === "R";
    } else {
      success = action === correct;
    }

    // Stricter teaching: DS should prefer Double; count Stand as partial miss
    if (correct === "DS") {
      success = action === "D";
      if (action === "S") {
        success = false;
      }
    }

    state.answered = true;
    state.stats.attempts += 1;
    if (success) {
      state.stats.correct += 1;
      state.stats.streak += 1;
      state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.streak);
    } else {
      state.stats.streak = 0;
    }
    saveStats();
    renderStats();

    const btn = els.actionButtons.find((b) => b.dataset.action === action);
    const correctBtn = els.actionButtons.find((b) => {
      if (correct === "DS") return b.dataset.action === "D";
      return b.dataset.action === correct;
    });
    if (btn) btn.classList.add(success ? "correct-flash" : "wrong-flash");
    if (!success && correctBtn) correctBtn.classList.add("correct-flash");
    els.actionButtons.forEach((b) => { b.disabled = true; });

    const meta = state.scenario.result.meta;
    const explain = S.explain(state.scenario);
    if (success) {
      els.feedback.className = "feedback good";
      els.feedback.textContent = `Correct — ${meta.label}. ${explain}`;
    } else {
      els.feedback.className = "feedback bad";
      const hint = correct === "DS" ? "Double if allowed, otherwise Stand" : meta.label;
      els.feedback.textContent = `Not quite. Chart says ${hint}. ${explain}`;
    }
    els.feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderChart() {
    const kind = state.chartKind;
    let matrix;
    let rowKeys;
    if (kind === "hard") {
      matrix = S.HARD;
      rowKeys = Object.keys(matrix).filter((k) => Number(k) <= 17 || Number(k) === 17);
      // show 5-17
      rowKeys = ["5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17"];
    } else if (kind === "soft") {
      matrix = S.SOFT;
      rowKeys = Object.keys(matrix);
    } else {
      matrix = S.PAIRS;
      rowKeys = Object.keys(matrix);
    }

    const thead = `<thead><tr><th>${kind === "hard" ? "Hard" : kind === "soft" ? "Soft" : "Pair"}</th>${S.DEALER.map((d) => `<th>${d}</th>`).join("")}</tr></thead>`;
    const body = rowKeys.map((key) => {
      const cells = matrix[key].map((act, i) => {
        const meta = S.ACTION_META[act];
        return `<td class="${meta.className}" data-row="${key}" data-col="${S.DEALER[i]}" data-act="${act}" title="${meta.label}">${meta.short}</td>`;
      }).join("");
      const label = kind === "hard" ? key : key;
      return `<tr data-row="${key}"><th scope="row">${label}</th>${cells}</tr>`;
    }).join("");

    els.strategyTable.innerHTML = thead + `<tbody>${body}</tbody>`;
  }

  function inspectCell(td) {
    if (!td || !td.dataset.act) return;
    const act = td.dataset.act;
    const meta = S.ACTION_META[act];
    const row = td.dataset.row;
    const col = td.dataset.col;
    els.strategyTable.querySelectorAll(".hl, .hl-row").forEach((n) => n.classList.remove("hl", "hl-row"));
    td.classList.add("hl");
    td.parentElement?.classList.add("hl-row");

    let context = "";
    if (state.chartKind === "hard") {
      context = `Hard ${row} versus dealer ${col}.`;
    } else if (state.chartKind === "soft") {
      context = `Soft hand ${row} versus dealer ${col}.`;
    } else {
      context = `Pair ${row} versus dealer ${col}.`;
    }

    els.chartInspector.innerHTML = `<strong>${meta.label}</strong> (${meta.short}) — ${context} ${meta.tip}.`;
  }

  // Events
  els.navButtons.forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  els.goButtons.forEach((b) => b.addEventListener("click", () => setView(b.dataset.go)));
  els.actionButtons.forEach((b) => b.addEventListener("click", () => onGuess(b.dataset.action)));
  els.btnNext.addEventListener("click", dealHand);
  els.btnReset.addEventListener("click", () => {
    state.stats = { streak: 0, bestStreak: 0, correct: 0, attempts: 0 };
    saveStats();
    renderStats();
    els.feedback.className = "feedback";
    els.feedback.textContent = "Stats cleared. Fresh shoe energy.";
  });
  els.focusSelect.addEventListener("change", dealHand);
  els.chartTabs.forEach((b) => {
    b.addEventListener("click", () => {
      state.chartKind = b.dataset.chart;
      els.chartTabs.forEach((t) => {
        t.classList.toggle("active", t === b);
        t.setAttribute("aria-selected", t === b ? "true" : "false");
      });
      renderChart();
      els.chartInspector.textContent = "Tap any cell to inspect the recommended play.";
    });
  });
  els.strategyTable.addEventListener("click", (e) => {
    const td = e.target.closest("td");
    inspectCell(td);
  });

  document.addEventListener("keydown", (e) => {
    if (state.view !== "practice" || state.answered) {
      if (state.view === "practice" && (e.key === "n" || e.key === "N" || e.key === "Enter") && state.answered) {
        dealHand();
      }
      return;
    }
    const map = { h: "H", s: "S", d: "D", p: "P", r: "R" };
    const key = e.key.toLowerCase();
    if (map[key]) {
      e.preventDefault();
      onGuess(map[key]);
    }
  });

  // Boot
  renderStats();
  renderChart();
  setView("home");
})();
