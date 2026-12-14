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
        ? `${C.MATH_LEVELS.length} levels — numbers to Galaxy Boss and beyond.`
        : `${C.LETTER_LEVELS.length} levels — letters, pictures, words, and bosses for age 4.`;

    els.levelList.innerHTML = list
      .map((lvl, i) => {
        const unlocked = C.isLevelUnlocked(state.progress, lvl.id, list);
        const stars = state.progress.levelStars[lvl.id] || 0;
        const starStr = "★".repeat(Math.min(stars, lvl.starsToClear)) + "☆".repeat(Math.max(0, lvl.starsToClear - stars));
        const label = `${lvl.title}. ${lvl.subtitle}`;
        return `
          <button class="level-item ${unlocked ? "unlocked" : "locked"}" data-level="${lvl.id}" ${unlocked ? "" : "disabled"} title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">
            <span class="level-num">${i + 1}</span>
            <span class="level-copy">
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

  let audioCtx = null;
  function getAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, start, dur, type, gainVal) {
    const ctx = getAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.18, ctx.currentTime + start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + dur + 0.02);
  }

  function playStatsFanfare(kind) {
    // Ascending celebration + crackle “whoosh”
    const base = kind === "streak" ? 220 : 330;
    playTone(base, 0, 0.15, "square", 0.12);
    playTone(base * 1.25, 0.12, 0.15, "square", 0.14);
    playTone(base * 1.5, 0.24, 0.18, "triangle", 0.16);
    playTone(base * 2, 0.38, 0.28, "sawtooth", 0.1);
    playTone(base * 2.5, 0.55, 0.35, "triangle", 0.12);
    // Noise-ish sparkles via short high beeps
    for (let i = 0; i < 8; i++) {
      playTone(800 + i * 90 + Math.random() * 120, 0.2 + i * 0.07, 0.08, "sine", 0.05);
    }
  }

  function openRename() {
    els.renameInput.value = state.progress.name || "";
    els.renameOverlay.classList.add("show");
    setTimeout(() => els.renameInput.focus(), 50);
  }

  function saveRename() {
    const name = (els.renameInput.value || "").trim();
    if (!name) {
      els.renameInput.focus();
      speak("Please type a name.");
      return;
    }
    state.progress.name = name.slice(0, 24);
    saveProgress();
    els.renameOverlay.classList.remove("show");
    if (els.nameInput) els.nameInput.value = state.progress.name;
    updateChrome();
    renderHub();
    speak(`Okay! Your name is ${state.progress.name}.`);
  }

  function pulseChipGlow(btn) {
    if (!btn) return;
    btn.classList.remove("is-glow");
    // Retrigger CSS animation even on rapid taps
    void btn.offsetWidth;
    btn.classList.add("is-glow");
    const clear = () => {
      btn.classList.remove("is-glow");
      btn.removeEventListener("animationend", clear);
    };
    btn.addEventListener("animationend", clear);
  }

  function showStatsFx(kind) {
    const p = state.progress;
    const isStars = kind === "stars";
    const target = isStars ? p.totalStars : p.currentStreak;
    const bestNote = !isStars && p.bestStreak ? ` Best: ${p.bestStreak}` : "";
    els.fxEmoji.textContent = isStars ? "⭐" : "🔥";
    els.fxLabel.textContent = isStars ? "Total Stars" : "Hot Streak";
    els.fxCount.textContent = "0";
    els.fxFlames.innerHTML = "";
    els.fxBurst.innerHTML = "";
    els.statsFx.classList.add("show");
    playStatsFanfare(kind);
    speak(isStars ? `You have ${target} stars!` : `Streak ${target}!${bestNote}`);

    // Flame particles
    for (let i = 0; i < 14; i++) {
      const f = document.createElement("span");
      f.className = "fx-flame";
      f.textContent = isStars ? pickFireEmoji(true) : pickFireEmoji(false);
      f.style.left = `${8 + Math.random() * 84}%`;
      f.style.animationDelay = `${Math.random() * 0.5}s`;
      els.fxFlames.appendChild(f);
    }
    // Burst sparks
    for (let i = 0; i < 16; i++) {
      const s = document.createElement("span");
      const angle = (Math.PI * 2 * i) / 16;
      s.style.setProperty("--dx", `${Math.cos(angle) * (80 + Math.random() * 70)}px`);
      s.style.setProperty("--dy", `${Math.sin(angle) * (60 + Math.random() * 80)}px`);
      s.textContent = isStars ? "✦" : "🔥";
      els.fxBurst.appendChild(s);
    }

    const duration = Math.min(1600, 400 + target * 40);
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      els.fxCount.textContent = String(Math.round(eased * target));
      if (t < 1) requestAnimationFrame(tick);
      else {
        els.fxCount.textContent = String(target);
        setTimeout(() => els.statsFx.classList.remove("show"), 1100);
      }
    }
    requestAnimationFrame(tick);
  }

  function pickFireEmoji(stars) {
    return stars ? pick(["⭐", "✨", "🌟", "💫"]) : pick(["🔥", "💥", "⚡", "🧡"]);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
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
    els.renameOverlay = $("renameOverlay");
    els.renameInput = $("renameInput");
    els.statsFx = $("statsFx");
    els.fxFlames = $("fxFlames");
    els.fxEmoji = $("fxEmoji");
    els.fxLabel = $("fxLabel");
    els.fxCount = $("fxCount");
    els.fxBurst = $("fxBurst");

    els.startBtn.addEventListener("click", startApp);
    els.nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") startApp();
    });
    $("playerNameBtn").addEventListener("click", openRename);
    $("renameSave").addEventListener("click", saveRename);
    $("renameCancel").addEventListener("click", () => els.renameOverlay.classList.remove("show"));
    els.renameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") saveRename();
    });
    els.starCount.addEventListener("click", () => {
      pulseChipGlow(els.starCount);
      showStatsFx("stars");
    });
    els.streakCount.addEventListener("click", () => {
      pulseChipGlow(els.streakCount);
      showStatsFx("streak");
    });
    els.statsFx.addEventListener("click", () => els.statsFx.classList.remove("show"));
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
