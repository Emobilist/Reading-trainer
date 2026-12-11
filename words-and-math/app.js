/* Words & Math — iPad-first educational app */
(function () {
  "use strict";

  const C = window.WMCurriculum;
  const STORAGE_KEY = "words-and-math-v1";

  const state = {
    progress: loadProgress(),
    screen: "welcome",
    mode: null, // math | letters
    level: null,
    round: null,
    voiceOn: true,
    locked: false,
  };

  const els = {};

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return C.defaultProgress();
      return Object.assign(C.defaultProgress(), JSON.parse(raw));
    } catch (_) {
      return C.defaultProgress();
    }
  }

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
  }

  function $(id) {
    return document.getElementById(id);
  }

  function speak(text, opts) {
    if (!state.voiceOn || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.rate = opts && opts.slow ? 0.88 : 0.98;
      u.pitch = opts && opts.high ? 1.15 : 1.02;
      u.lang = "en-US";
      const voices = window.speechSynthesis.getVoices();
      const prefer =
        voices.find((v) => /en(-|_)US/i.test(v.lang) && /female|samantha|karen|google US/i.test(v.name)) ||
        voices.find((v) => /en(-|_)US/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (prefer) u.voice = prefer;
      window.speechSynthesis.speak(u);
    } catch (_) {
      /* speech optional */
    }
  }

  function showScreen(name) {
    state.screen = name;
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.dataset.screen === name));
    updateChrome();
  }

  function updateChrome() {
    const p = state.progress;
    els.starCount.textContent = `★ ${p.totalStars}`;
    els.streakCount.textContent = `🔥 ${p.currentStreak}`;
    els.playerName.textContent = p.name ? p.name : "Player";
    const badges = (p.badges || []).slice(-4);
    els.badgeRow.innerHTML = badges.map((b) => `<span class="badge">${escapeHtml(badgeTitle(b))}</span>`).join("");
  }

  function badgeTitle(id) {
    const b = C.BADGES.find((x) => x.id === id);
    return b ? b.title : id;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function grantBadges() {
    const p = state.progress;
    C.BADGES.forEach((b) => {
      if (p.badges.includes(b.id)) return;
      let ok = false;
      if (b.need.stars && p.totalStars >= b.need.stars) ok = true;
      if (b.need.streak && p.bestStreak >= b.need.streak) ok = true;
      if (b.need.level && (p.levelStars[b.need.level] || 0) >= 1) ok = true;
      if (ok) p.badges.push(b.id);
    });
  }

  function startApp() {
    const name = (els.nameInput.value || "").trim();
    if (!name) {
      els.nameInput.focus();
      speak("Please type your name.");
      return;
    }
    state.progress.name = name.slice(0, 24);
    saveProgress();
    speak(`Welcome, ${state.progress.name}! Choose Math Trainer or Letters.`);
    showScreen("hub");
    renderHub();
  }

  function renderHub() {
    els.hubHello.textContent = `Hi ${state.progress.name}!`;
    updateChrome();
  }

  function openMode(mode) {
    state.mode = mode;
    state.progress.lastMode = mode;
    saveProgress();
    showScreen("levels");
    renderLevels();
    const label = mode === "math" ? "Math Trainer" : "Letters";
    speak(`${label}. Pick a level, ${state.progress.name}.`);
  }

  function renderLevels() {
    const list = state.mode === "math" ? C.MATH_LEVELS : C.LETTER_LEVELS;
    els.levelsTitle.textContent = state.mode === "math" ? "Math path" : "Letters path";
    els.levelsSub.textContent =
      state.mode === "math"
        ? "20 levels — from numbers to times tables, stories, and Galaxy Boss."
        : "Built for four-year-olds: big letters, sounds, then tiny words.";

    els.levelList.innerHTML = list
      .map((lvl, i) => {
        const unlocked = C.isLevelUnlocked(state.progress, lvl.id, list);
        const stars = state.progress.levelStars[lvl.id] || 0;
        const starStr = "★".repeat(Math.min(stars, lvl.starsToClear)) + "☆".repeat(Math.max(0, lvl.starsToClear - stars));
        return `
          <button class="level-item ${unlocked ? "unlocked" : "locked"}" data-level="${lvl.id}" ${unlocked ? "" : "disabled"} aria-label="${escapeHtml(lvl.title)}">
            <span class="level-num">${i + 1}</span>
            <span>
              <h3>${escapeHtml(lvl.title)}</h3>
              <p>${escapeHtml(lvl.subtitle)}</p>
            </span>
            <span class="stars">${unlocked ? starStr : "🔒"}</span>
          </button>`;
      })
      .join("");

    els.levelList.querySelectorAll(".level-item.unlocked").forEach((btn) => {
      btn.addEventListener("click", () => startLevel(btn.dataset.level));
    });
  }

  function startLevel(levelId) {
    const list = state.mode === "math" ? C.MATH_LEVELS : C.LETTER_LEVELS;
    const level = list.find((l) => l.id === levelId);
    if (!level) return;
    state.level = level;
    state.round = {
      index: 0,
      correct: 0,
      total: level.questionsPerRound,
      triesOnCurrent: 0,
      questions: [],
    };
    for (let i = 0; i < level.questionsPerRound; i++) {
      state.round.questions.push(
        state.mode === "math" ? C.generateMathQuestion(level.id) : C.generateLetterQuestion(level.id)
      );
    }
    showScreen("play");
    document.getElementById("playShell").classList.toggle("letters-soft", state.mode === "letters");
    renderTrick();
    renderQuestion();
    if (level.trick) {
      speak(`${level.title}. Merktrick: ${level.trick.speak}`);
    } else {
      speak(`${level.title}. ${level.tip || ""}`);
    }
  }

  function renderTrick() {
    const level = state.level;
    if (level.trick) {
      els.trickCard.hidden = false;
      els.trickTitle.textContent = `🧠 ${level.trick.title}`;
      els.trickBody.textContent = level.trick.tip;
    } else {
      els.trickCard.hidden = false;
      els.trickTitle.textContent = "💡 Tip";
      els.trickBody.textContent = level.tip || "Listen, look, then tap.";
    }
  }

  function renderQuestion() {
    state.locked = false;
    const q = state.round.questions[state.round.index];
    const pct = Math.round((state.round.index / state.round.total) * 100);
    els.progressBar.style.width = `${pct}%`;
    els.qPrompt.textContent = q.prompt;
    els.qHint.textContent = q.mnemonic || q.hint || (state.level.trick ? state.level.trick.title : "");
    const heroEmoji = q.emoji || "";
    const heroLabel = q.pictureLabel || "";
    if (heroEmoji || heroLabel) {
      els.qEmoji.textContent = heroEmoji || (q.displayUpper ? q.displayUpper : "");
      els.qPictureLabel.textContent = heroLabel;
      els.qPicture.removeAttribute("hidden");
      els.qPicture.setAttribute("aria-hidden", "false");
    } else if (q.displayUpper) {
      els.qEmoji.textContent = q.displayUpper;
      els.qPictureLabel.textContent = "";
      els.qPicture.removeAttribute("hidden");
      els.qPicture.setAttribute("aria-hidden", "false");
    } else {
      els.qPicture.setAttribute("hidden", "");
      els.qPicture.setAttribute("aria-hidden", "true");
      els.qEmoji.textContent = "";
      els.qPictureLabel.textContent = "";
    }
    els.feedback.textContent = "";
    els.feedback.className = "feedback";

    els.choices.innerHTML = "";
    q.choices.forEach((choice, i) => {
      const btn = document.createElement("button");
      const icon = q.choiceIcons && q.choiceIcons[i];
      btn.className = "choice" + (q.big ? " big" : "") + (icon ? " has-icon" : "");
      if (icon) {
        btn.innerHTML = `<span class="choice-icon" aria-hidden="true">${icon}</span><span>${escapeHtml(String(choice))}</span>`;
      } else {
        btn.textContent = String(choice);
      }
      btn.addEventListener("click", () => answer(choice, btn));
      els.choices.appendChild(btn);
    });

    speak(q.speak, { slow: state.mode === "letters", high: state.mode === "letters" });
  }

  function answer(choice, btn) {
    if (state.locked) return;
    const q = state.round.questions[state.round.index];
    state.progress.attemptsTotal += 1;
    state.round.triesOnCurrent += 1;

    const ok = String(choice) === String(q.answer);
    if (ok) {
      state.locked = true;
      btn.classList.add("correct");
      state.round.correct += 1;
      state.progress.correctTotal += 1;
      state.progress.currentStreak += 1;
      state.progress.bestStreak = Math.max(state.progress.bestStreak, state.progress.currentStreak);
      const praise = C.pick(C.PRAISE);
      els.feedback.textContent = praise;
      els.feedback.className = "feedback good";
      const tip =
        q.mnemonic && (state.level.world === "mul" || state.round.triesOnCurrent > 1)
          ? " " + q.mnemonic
          : q.mnemonic && Math.random() < 0.35
            ? " " + q.mnemonic
            : "";
      speak(praise + tip);
      setTimeout(nextQuestion, state.mode === "letters" ? 1100 : 900);
    } else {
      state.progress.currentStreak = 0;
      btn.classList.add("wrong");
      const msg = C.pick(C.ENCOURAGE);
      els.feedback.textContent = msg;
      els.feedback.className = "feedback bad";
      speak(msg);
      if (state.round.triesOnCurrent >= 2) {
        state.locked = true;
        highlightCorrect(q.answer);
        const teach = q.mnemonic ? q.mnemonic : `The answer is ${q.answer}.`;
        setTimeout(() => {
          speak(teach);
          setTimeout(nextQuestion, 1100);
        }, 500);
      }
      saveProgress();
      updateChrome();
    }
  }

  function highlightCorrect(answer) {
    [...els.choices.children].forEach((b) => {
      if (String(b.textContent) === String(answer)) b.classList.add("correct");
    });
  }

  function nextQuestion() {
    state.round.index += 1;
    if (state.round.index >= state.round.total) {
      finishRound();
      return;
    }
    renderQuestion();
  }

  function finishRound() {
    state.progress.roundsPlayed += 1;
    const ratio = state.round.correct / state.round.total;
    let earned = 0;
    if (ratio >= 0.9) earned = 3;
    else if (ratio >= 0.7) earned = 2;
    else if (ratio >= 0.5) earned = 1;

    const id = state.level.id;
    const prev = state.progress.levelStars[id] || 0;
    const progressGain = ratio >= 0.5 ? Math.max(earned, 1) : earned;
    state.progress.levelStars[id] = Math.min(state.level.starsToClear, prev + progressGain);
    const gained = Math.max(0, state.progress.levelStars[id] - prev);
    state.progress.totalStars += earned;

    grantBadges();
    saveProgress();
    updateChrome();
    els.progressBar.style.width = "100%";

    const cleared = state.progress.levelStars[id] >= state.level.starsToClear;
    const justCleared = cleared && prev < state.level.starsToClear;
    els.modalTitle.textContent =
      earned >= 3
        ? `Superstar, ${state.progress.name}!`
        : earned >= 2
          ? `Great round, ${state.progress.name}!`
          : earned >= 1
            ? `Nice try, ${state.progress.name}!`
            : `Keep going, ${state.progress.name}!`;
    els.modalBody.textContent = `You got ${state.round.correct} of ${state.round.total}. Stars this round: ${"★".repeat(earned) || "none yet"}.${
      justCleared
        ? " Level cleared — next world unlocked!"
        : gained
          ? " Progress saved toward clearing this level."
          : " Play again to earn more stars."
    }`;
    els.overlay.classList.add("show");
    speak(els.modalTitle.textContent + " " + els.modalBody.textContent);
  }

  function closeModal(go) {
    els.overlay.classList.remove("show");
    if (go === "again") {
      startLevel(state.level.id);
    } else if (go === "levels") {
      showScreen("levels");
      renderLevels();
    } else {
      showScreen("hub");
      renderHub();
    }
  }

  function toggleVoice() {
    state.voiceOn = !state.voiceOn;
    els.voiceBtn.classList.toggle("active", state.voiceOn);
    els.voiceBtn.setAttribute("aria-pressed", String(state.voiceOn));
    if (state.voiceOn) speak("Voice on.");
    else if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function bind() {
    els.nameInput = $("nameInput");
    els.startBtn = $("startBtn");
    els.starCount = $("starCount");
    els.streakCount = $("streakCount");
    els.playerName = $("playerName");
    els.badgeRow = $("badgeRow");
    els.hubHello = $("hubHello");
    els.levelsTitle = $("levelsTitle");
    els.levelsSub = $("levelsSub");
    els.levelList = $("levelList");
    els.trickCard = $("trickCard");
    els.trickTitle = $("trickTitle");
    els.trickBody = $("trickBody");
    els.progressBar = $("progressBar");
    els.qPrompt = $("qPrompt");
    els.qHint = $("qHint");
    els.qPicture = $("qPicture");
    els.qEmoji = $("qEmoji");
    els.qPictureLabel = $("qPictureLabel");
    els.choices = $("choices");
    els.feedback = $("feedback");
    els.overlay = $("overlay");
    els.modalTitle = $("modalTitle");
    els.modalBody = $("modalBody");
    els.voiceBtn = $("voiceBtn");

    els.startBtn.addEventListener("click", startApp);
    els.nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") startApp();
    });
    $("mathModeBtn").addEventListener("click", () => openMode("math"));
    $("lettersModeBtn").addEventListener("click", () => openMode("letters"));
    $("backHubBtn").addEventListener("click", () => {
      showScreen("hub");
      renderHub();
    });
    $("backLevelsBtn").addEventListener("click", () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      showScreen("levels");
      renderLevels();
    });
    $("replaySpeakBtn").addEventListener("click", () => {
      const q = state.round && state.round.questions[state.round.index];
      if (q) speak(q.speak, { slow: state.mode === "letters", high: state.mode === "letters" });
    });
    $("voiceBtn").addEventListener("click", toggleVoice);
    $("modalAgain").addEventListener("click", () => closeModal("again"));
    $("modalLevels").addEventListener("click", () => closeModal("levels"));
    $("modalHub").addEventListener("click", () => closeModal("hub"));

    if (state.progress.name) {
      els.nameInput.value = state.progress.name;
      showScreen("hub");
      renderHub();
    } else {
      showScreen("welcome");
      speak("Welcome to Words and Math. Type your name to begin.");
    }
  }

  document.addEventListener("DOMContentLoaded", bind);
  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = function () {};
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  }

  // Expose for the testing bot in-browser
  window.WMApp = {
    state,
    startLevel,
    answer,
    generateMathQuestion: C.generateMathQuestion,
    generateLetterQuestion: C.generateLetterQuestion,
    MATH_LEVELS: C.MATH_LEVELS,
    LETTER_LEVELS: C.LETTER_LEVELS,
  };
})();
