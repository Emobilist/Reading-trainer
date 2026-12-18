/* Words & Math — iPad-first educational app */
(function () {
  "use strict";

  const C = window.WMCurriculum;
  const Cars = window.WMCars;
  const STORAGE_KEY = "words-and-math-v1";

  const state = {
    progress: loadProgress(),
    screen: "welcome",
    mode: null, // math | letters
    level: null,
    round: null,
    voiceOn: true,
    locked: false,
    viewingCarId: null,
    raceHandle: null,
    practiceRace: false,
    carViewer: null,
    renameMode: "math",
  };

  const els = {};

  function normalizeProgress(raw) {
    const p = Object.assign(C.defaultProgress(), raw || {});
    if (!p.nameMath && p.name) p.nameMath = p.name;
    if (!p.nameLetters && p.name) p.nameLetters = p.name;
    if (!Array.isArray(p.cars)) p.cars = [];
    if (typeof p.nitros !== "number") p.nitros = 0;
    if (!p.carLooks || typeof p.carLooks !== "object") p.carLooks = {};
    if (!Array.isArray(p.stickers)) p.stickers = [];
    if (typeof p.paintsUnlocked !== "number") p.paintsUnlocked = 1;
    // Backfill cars for already-cleared levels
    syncCarsFromStars(p);
    return p;
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return normalizeProgress(null);
      return normalizeProgress(JSON.parse(raw));
    } catch (_) {
      return normalizeProgress(null);
    }
  }

  function trainerName(mode) {
    const p = state.progress;
    if (mode === "math") return p.nameMath || p.name || "Player";
    if (mode === "letters") return p.nameLetters || p.name || "Player";
    return p.nameMath || p.nameLetters || p.name || "Player";
  }

  function displayNames() {
    const m = trainerName("math");
    const l = trainerName("letters");
    if (m === l) return m;
    return m + " · " + l;
  }

  function syncCarsFromStars(p) {
    const owned = new Set();
    // Keep only car IDs that still map to a real level (drops orphans like old demos)
    (p.cars || []).forEach(function (id) {
      if (Cars.carById(id, C.MATH_LEVELS, C.LETTER_LEVELS)) owned.add(id);
    });
    function take(mode, list) {
      list.forEach(function (lvl) {
        if ((p.levelStars[lvl.id] || 0) >= lvl.starsToClear) {
          owned.add(mode + "-" + lvl.id);
        }
      });
    }
    take("math", C.MATH_LEVELS);
    take("letters", C.LETTER_LEVELS);
    // If the chip said they had cars but every ID was invalid, give the first math car back
    if (!owned.size && (p.cars || []).length) {
      if (C.MATH_LEVELS[0]) owned.add("math-" + C.MATH_LEVELS[0].id);
    }
    p.cars = Array.from(owned);
    if (p.selectedCarId && p.cars.indexOf(p.selectedCarId) < 0) p.selectedCarId = p.cars[0] || null;
    if (!p.selectedCarId && p.cars.length) p.selectedCarId = p.cars[0];
  }

  function lookedCar(id) {
    const base = Cars.carById(id, C.MATH_LEVELS, C.LETTER_LEVELS);
    return Cars.applyLook(base, state.progress.carLooks[id]);
  }

  function ownedCarObjects() {
    return state.progress.cars
      .map(function (id) {
        return lookedCar(id);
      })
      .filter(Boolean);
  }

  function allSlots() {
    const slots = [];
    C.MATH_LEVELS.forEach(function (lvl, i) {
      slots.push({ mode: "math", level: lvl, index: i, car: Cars.carForLevel("math", lvl, i) });
    });
    C.LETTER_LEVELS.forEach(function (lvl, i) {
      slots.push({ mode: "letters", level: lvl, index: i, car: Cars.carForLevel("letters", lvl, i) });
    });
    return slots;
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
    if (state.screen === "race" && name !== "race") stopRace();
    state.screen = name;
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.dataset.screen === name));
    updateChrome();
  }

  function updateChrome() {
    const p = state.progress;
    els.starCount.textContent = `★ ${p.totalStars}`;
    els.streakCount.textContent = `🔥 ${p.currentStreak}`;
    if (els.carCount) els.carCount.textContent = `🚗 ${p.cars.length}`;
    if (els.nitroCount) els.nitroCount.textContent = `⚡ ${p.nitros}`;
    const mode = state.screen === "times" ? "math" : state.mode;
    const label = mode ? trainerName(mode) : "";
    if (els.levelsName) els.levelsName.textContent = label || "Player";
    if (els.playName) els.playName.textContent = label || "Player";
    if (els.timesName) els.timesName.textContent = trainerName("math");
    const badges = (p.badges || []).slice(-4);
    els.badgeRow.innerHTML = badges.map((b) => `<span class="badge">${escapeHtml(badgeTitle(b))}</span>`).join("");
  }

  function maybeAwardNitro() {
    const streak = state.progress.currentStreak;
    if (streak > 0 && streak % 10 === 0) {
      state.progress.nitros += 1;
      speak(`Nitro! You have ${state.progress.nitros} nitros.`);
      return true;
    }
    return false;
  }

  function awardCarForLevel(mode, level) {
    const id = mode + "-" + level.id;
    if (state.progress.cars.indexOf(id) >= 0) return null;
    state.progress.cars.push(id);
    if (!state.progress.selectedCarId) state.progress.selectedCarId = id;
    const list = mode === "math" ? C.MATH_LEVELS : C.LETTER_LEVELS;
    const index = list.findIndex(function (l) { return l.id === level.id; });
    return Cars.carForLevel(mode, level, Math.max(0, index));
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
    const mathName = (els.nameMathInput.value || "").trim();
    const lettersName = (els.nameLettersInput.value || "").trim();
    if (!mathName || !lettersName) {
      (mathName ? els.nameLettersInput : els.nameMathInput).focus();
      speak("Please type a Math name and a Letters name.");
      return;
    }
    state.progress.nameMath = mathName.slice(0, 24);
    state.progress.nameLetters = lettersName.slice(0, 24);
    state.progress.name = state.progress.nameMath;
    saveProgress();
    speak(`Welcome, ${state.progress.nameMath} and ${state.progress.nameLetters}! Choose Math Trainer or Letters.`);
    showScreen("hub");
    renderHub();
  }

  function renderHub() {
    els.hubHello.textContent = "Pick a path";
    updateChrome();
  }

  function openMode(mode) {
    state.mode = mode;
    state.progress.lastMode = mode;
    saveProgress();
    showScreen("levels");
    renderLevels();
    const label = mode === "math" ? "Math Trainer" : "Letters";
    speak(`${label}. Pick a level, ${trainerName(mode)}.`);
  }

  function openGarage() {
    stopRace();
    showScreen("garage");
    renderGarage();
    speak("Your car case. Tap a car to see it in 3D.");
  }

  function renderGarage() {
    syncCarsFromStars(state.progress);
    saveProgress();
    const owned = new Set(state.progress.cars);
    const slots = allSlots();
    const ownedSlots = slots.filter(function (s) { return owned.has(s.car.id); });
    const emptySlots = slots.filter(function (s) { return !owned.has(s.car.id); });
    els.garageSub.textContent = `${ownedSlots.length} of ${slots.length} cars · Nitros ${state.progress.nitros}`;
    updateChrome();

    function cellHtml(slot, has) {
      if (!has) {
        return `<div class="case-cell empty" aria-label="Empty slot ${slot.car.index}"><span class="case-empty">${slot.mode === "math" ? "M" : "L"}${slot.index + 1}</span></div>`;
      }
      const selected = state.progress.selectedCarId === slot.car.id ? " selected" : "";
      const shown = lookedCar(slot.car.id) || slot.car;
      return `<button type="button" class="case-cell filled${selected}" data-car="${slot.car.id}" aria-label="${escapeHtml(shown.name)}">${Cars.carMarkup(shown, { size: "sm" })}<span class="case-label">${escapeHtml(shown.name)}</span></button>`;
    }

    let html = "";
    if (ownedSlots.length) {
      html += `<div class="case-section-label">Your cars</div>`;
      html += ownedSlots.map(function (s) { return cellHtml(s, true); }).join("");
    } else {
      html += `<div class="case-section-label">No cars yet — clear a level to win one!</div>`;
    }
    html += `<div class="case-section-label">Still locked</div>`;
    html += emptySlots.map(function (s) { return cellHtml(s, false); }).join("");
    els.setzkasten.innerHTML = html;

    els.setzkasten.querySelectorAll(".case-cell.filled").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openCar3D(btn.dataset.car);
      });
    });
    Cars.paintThumbs(els.setzkasten);
  }

  function fillCarQuartet(car) {
    const q = Cars.carQuartet ? Cars.carQuartet(car) : {
      vmax: car.vmax || 120,
      hp: car.hp || 95,
      weight: car.weight || 1380,
      price: car.price || 15000,
    };
    if (els.carStatVmax) els.carStatVmax.textContent = q.vmax;
    if (els.carStatHp) els.carStatHp.textContent = q.hp;
    if (els.carStatWeight) els.carStatWeight.textContent = q.weight + " kg";
    if (els.carStatPrice) {
      els.carStatPrice.textContent = Cars.formatPrice ? Cars.formatPrice(q.price) : q.price + " €";
    }
    return q;
  }

  function openCar3D(carId) {
    const car = lookedCar(carId);
    if (!car) return;
    state.viewingCarId = carId;
    els.car3dTitle.textContent = car.name;
    const q = fillCarQuartet(car);
    if (state.carViewer) state.carViewer.stop();
    state.carViewer = Cars.createViewer(els.car3dRoot);
    state.carViewer.show(car);
    renderCustomize();
    els.car3dOverlay.classList.add("show");
    speak(
      car.name +
        ". V max " +
        q.vmax +
        ". " +
        q.hp +
        " horsepower. " +
        q.weight +
        " kilograms. Price " +
        q.price +
        " euros."
    );
  }

  function closeCar3D() {
    els.car3dOverlay.classList.remove("show");
    if (state.carViewer) state.carViewer.stop();
  }

  function grantRacePrize() {
    const next = Cars.STICKERS.find(function (s) {
      return state.progress.stickers.indexOf(s.id) < 0;
    });
    if (next) state.progress.stickers.push(next.id);
    state.progress.paintsUnlocked = Math.min(Cars.PAINTS.length, (state.progress.paintsUnlocked || 1) + 1);
    const carId = state.progress.selectedCarId;
    if (carId && next) {
      state.progress.carLooks[carId] = Object.assign({}, state.progress.carLooks[carId], { sticker: next.id });
    }
    speak(next ? "You won a " + next.label + " sticker!" : "New paint colors unlocked!");
  }

  function renderCustomize() {
    if (!els.carCustomize) return;
    const wins = state.progress.racesWon || 0;
    if (wins < 1) {
      els.carCustomize.innerHTML = "<p class=\"car3d-hint\">Win a race to unlock stickers and new paints.</p>";
      return;
    }
    const look = state.progress.carLooks[state.viewingCarId] || {};
    const paints = Cars.PAINTS.slice(0, Math.max(1, state.progress.paintsUnlocked || 1));
    els.carCustomize.innerHTML =
      '<div class="custom-row"><strong>Paint</strong>' +
      paints
        .map(function (p) {
          const on = look.body === p.body ? " selected" : "";
          return '<button type="button" class="paint-dot' + on + '" data-body="' + p.body + '" data-accent="' + p.accent + '" data-cabin="' + p.cabin + '" style="background:' + p.body + '" aria-label="Paint"></button>';
        })
        .join("") +
      "</div><div class=\"custom-row\"><strong>Sticker</strong>" +
      Cars.STICKERS.filter(function (s) {
        return state.progress.stickers.indexOf(s.id) >= 0;
      })
        .map(function (s) {
          const on = look.sticker === s.id ? " selected" : "";
          return '<button type="button" class="sticker-btn' + on + '" data-sticker="' + s.id + '">' + s.glyph + "</button>";
        })
        .join("") +
      "</div>";
    els.carCustomize.querySelectorAll(".paint-dot").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.progress.carLooks[state.viewingCarId] = Object.assign({}, state.progress.carLooks[state.viewingCarId], {
          body: btn.dataset.body,
          accent: btn.dataset.accent,
          cabin: btn.dataset.cabin,
        });
        saveProgress();
        openCar3D(state.viewingCarId);
      });
    });
    els.carCustomize.querySelectorAll(".sticker-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.progress.carLooks[state.viewingCarId] = Object.assign({}, state.progress.carLooks[state.viewingCarId], {
          sticker: btn.dataset.sticker,
        });
        saveProgress();
        openCar3D(state.viewingCarId);
      });
    });
  }

  function openTimes() {
    showScreen("times");
    renderTimes();
    speak("Times table. Tap a square.");
  }

  function timesTone(a, b) {
    if (a === 0 || b === 0) return "zero";
    if (a === b) return "square";
    if (a === 10 || b === 10) return "ten";
    if (a === 5 || b === 5) return "five";
    if (a === 2 || b === 2) return "two";
    return "plain";
  }

  function renderTimes() {
    let html = '<div class="times-cell head">×</div>';
    for (let c = 0; c <= 10; c++) {
      html += '<button type="button" class="times-cell head" data-col="' + c + '">' + c + "</button>";
    }
    for (let r = 0; r <= 10; r++) {
      html += '<button type="button" class="times-cell head" data-row="' + r + '">' + r + "</button>";
      for (let c = 0; c <= 10; c++) {
        html +=
          '<button type="button" class="times-cell fact tone-' + timesTone(r, c) + '" data-a="' + r + '" data-b="' + c + '">' +
          '<span class="times-eq">' + r + " · " + c + "</span>" +
          '<span class="times-prod">' + r * c + "</span></button>";
      }
    }
    els.timesBoard.innerHTML = html;

    function clearMarks() {
      els.timesBoard.querySelectorAll(".fact, .head").forEach(function (el) {
        el.classList.remove("on", "lane");
      });
    }

    function showFact(a, b) {
      clearMarks();
      els.timesBoard.querySelectorAll(".fact").forEach(function (cell) {
        if (+cell.dataset.a === a || +cell.dataset.b === b) cell.classList.add("lane");
      });
      const btn = els.timesBoard.querySelector('.fact[data-a="' + a + '"][data-b="' + b + '"]');
      if (btn) btn.classList.add("on");
      els.timesSub.textContent = a + " × " + b + " = " + a * b;
      speak(a + " times " + b + " is " + a * b);
    }

    els.timesBoard.querySelectorAll(".fact").forEach(function (btn) {
      btn.addEventListener("click", function () {
        showFact(+btn.dataset.a, +btn.dataset.b);
      });
    });
    els.timesBoard.querySelectorAll(".head[data-row]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const a = +btn.dataset.row;
        clearMarks();
        btn.classList.add("on");
        els.timesBoard.querySelectorAll(".fact").forEach(function (cell) {
          if (+cell.dataset.a === a) cell.classList.add("lane");
        });
        els.timesSub.textContent = a + " times table";
        speak(a + " times table");
      });
    });
    els.timesBoard.querySelectorAll(".head[data-col]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const b = +btn.dataset.col;
        clearMarks();
        btn.classList.add("on");
        els.timesBoard.querySelectorAll(".fact").forEach(function (cell) {
          if (+cell.dataset.b === b) cell.classList.add("lane");
        });
        els.timesSub.textContent = "Times " + b;
        speak("Times " + b);
      });
    });
  }

  function requestRaceGyro() {
    // Must run inside the Start-button click (iOS Safari permission gate)
    if (window.WMCarGL && typeof window.WMCarGL.requestMotionPermission === "function") {
      return window.WMCarGL.requestMotionPermission();
    }
    return Promise.resolve(true);
  }

  function bindStartRaceButton(btn) {
    let taps = 0;
    let tapTimer = 0;
    btn.addEventListener("click", function () {
      const canStart = state.practiceRace || state.progress.nitros >= Cars.NITRO_FOR_RACE;
      if (canStart && ownedCarObjects().length) {
        requestRaceGyro().finally(function () {
          beginRace();
        });
        return;
      }
      taps += 1;
      clearTimeout(tapTimer);
      if (taps >= 3) {
        taps = 0;
        openRaceCode();
        return;
      }
      tapTimer = setTimeout(function () {
        taps = 0;
      }, 2500);
    });
  }

  function openRaceCode() {
    $("raceCodeInput").value = "";
    $("raceCodeError").hidden = true;
    $("raceCodeOverlay").classList.add("show");
    $("raceCodeInput").focus();
  }

  function closeRaceCode() {
    $("raceCodeOverlay").classList.remove("show");
  }

  function submitRaceCode() {
    if ($("raceCodeInput").value === "0303") {
      state.practiceRace = true;
      closeRaceCode();
      openRaceLobby();
      return;
    }
    $("raceCodeError").hidden = false;
  }

  function openRaceLobby() {
    stopRace();
    showScreen("race");
    els.raceStage.hidden = true;
    els.raceLobby.hidden = false;
    els.raceDoneBtn.hidden = true;
    const canRace = state.practiceRace || state.progress.nitros >= Cars.NITRO_FOR_RACE;
    const cars = ownedCarObjects();
    els.raceSub.textContent = state.practiceRace
      ? `Practice race · Nitros ${state.progress.nitros}`
      : `Nitros ${state.progress.nitros} / ${Cars.NITRO_FOR_RACE}`;
    if (!cars.length) {
      els.raceGate.textContent = "Clear a level to win your first race car.";
      els.startRaceBtn.disabled = true;
    } else if (!canRace) {
      els.raceGate.textContent = `You need ${Cars.NITRO_FOR_RACE} nitros to race (they get spent when you start). Keep your streak going!`;
      els.startRaceBtn.disabled = false;
    } else {
      els.raceGate.textContent = state.practiceRace
        ? "Practice race. Tilt the iPad to steer. Collect letters, numbers, and nitro!"
        : `Start spends ${Cars.NITRO_FOR_RACE} nitros. Pick a car, then race — earn more with 10-streaks.`;
      els.startRaceBtn.disabled = false;
    }
    els.racePick.innerHTML = cars
      .map(function (car) {
        const on = state.progress.selectedCarId === car.id ? " selected" : "";
        return `<button type="button" class="race-car-pick${on}" data-car="${car.id}">${Cars.carMarkup(car, { size: "sm" })}<span>${escapeHtml(car.name)}</span></button>`;
      })
      .join("");
    els.racePick.querySelectorAll(".race-car-pick").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.progress.selectedCarId = btn.dataset.car;
        saveProgress();
        openRaceLobby();
      });
    });
    Cars.paintThumbs(els.racePick);
  }

  function stopRace() {
    if (state.raceHandle) {
      state.raceHandle.stop();
      state.raceHandle = null;
    }
  }

  function beginRace() {
    if (!state.practiceRace && state.progress.nitros < Cars.NITRO_FOR_RACE) {
      openRaceLobby();
      return;
    }
    const car = lookedCar(state.progress.selectedCarId) || ownedCarObjects()[0];
    if (!car) {
      openRaceLobby();
      return;
    }
    // Real races spend nitros up front — you must earn more via streaks/levels to race again
    let spentNitros = 0;
    if (!state.practiceRace) {
      state.progress.nitros = Math.max(0, state.progress.nitros - Cars.NITRO_FOR_RACE);
      spentNitros = Cars.NITRO_FOR_RACE;
      saveProgress();
      updateChrome();
    }
    state.progress.selectedCarId = car.id;
    els.raceLobby.hidden = true;
    els.raceStage.hidden = false;
    els.raceDoneBtn.hidden = true;
    stopRace();
    // Wait for layout after unhide — critical on iPhone/iPad Safari
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (state.screen !== "race" || els.raceStage.hidden) return;
        stopRace();
        state.raceHandle = Cars.startRace(els.raceCanvas, car, function (result) {
          state.progress.racesPlayed += 1;
          const letters = result.letters || 0;
          const numbers = result.numbers || 0;
          const nitrosPicked = result.nitrosPicked || 0;
          if (letters + numbers > 0) {
            state.progress.totalStars += letters + numbers;
          }
          // Track ⚡ pickups only refill boosts during the race — they do not refill the nitro bank
          if (result.place === 1) {
            state.progress.racesWon += 1;
            grantRacePrize();
          }
          saveProgress();
          updateChrome();
          els.raceDoneBtn.hidden = false;
          const lootBits = [];
          if (letters) lootBits.push(letters + " letters");
          if (numbers) lootBits.push(numbers + " numbers");
          if (spentNitros) lootBits.push("spent " + spentNitros + " nitros");
          if (nitrosPicked) lootBits.push(nitrosPicked + " race boosts grabbed");
          speak(result.title + (lootBits.length ? ". " + lootBits.join(". ") : ""));
        });
        if (state.raceHandle && state.raceHandle.resize) {
          setTimeout(function () { state.raceHandle && state.raceHandle.resize(); }, 80);
          setTimeout(function () { state.raceHandle && state.raceHandle.resize(); }, 300);
        }
      });
    });
    speak(
      spentNitros
        ? "Race! " + spentNitros + " nitros spent. Tilt or use the arrows. Grab letters and numbers."
        : "Race! Tilt your iPad to steer, or use the arrows. Grab letters, numbers, and nitro."
    );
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
      const gotNitro = maybeAwardNitro();
      const praise = C.pick(C.PRAISE);
      els.feedback.textContent = gotNitro ? praise + " Nitro!" : praise;
      els.feedback.className = "feedback good";
      const tip =
        q.mnemonic && (state.level.world === "mul" || state.round.triesOnCurrent > 1)
          ? " " + q.mnemonic
          : q.mnemonic && Math.random() < 0.35
            ? " " + q.mnemonic
            : "";
      speak(praise + tip);
      saveProgress();
      updateChrome();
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
    let newCar = null;
    if (justCleared) {
      newCar = awardCarForLevel(state.mode, state.level);
      saveProgress();
      updateChrome();
    }
    const kid = trainerName(state.mode);
    els.modalTitle.textContent =
      earned >= 3
        ? `Superstar, ${kid}!`
        : earned >= 2
          ? `Great round, ${kid}!`
          : earned >= 1
            ? `Nice try, ${kid}!`
            : `Keep going, ${kid}!`;
    els.modalBody.textContent = `You got ${state.round.correct} of ${state.round.total}. Stars this round: ${"★".repeat(earned) || "none yet"}.${
      justCleared
        ? " Level cleared — next world unlocked!"
        : gained
          ? " Progress saved toward clearing this level."
          : " Play again to earn more stars."
    }${newCar ? ` New race car: ${newCar.name}!` : ""}`;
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
    } else if (go === "garage") {
      openGarage();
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

  function openRename(mode) {
    state.renameMode = mode === "letters" ? "letters" : "math";
    const isMath = state.renameMode === "math";
    els.renameTitle.textContent = isMath ? "Math name" : "Words name";
    els.renameHint.textContent = isMath
      ? "Only Math Trainer uses this name."
      : "Only Words uses this name.";
    els.renameMathField.hidden = !isMath;
    els.renameLettersField.hidden = isMath;
    els.renameMathInput.value = trainerName("math");
    els.renameLettersInput.value = trainerName("letters");
    els.renameOverlay.classList.add("show");
    setTimeout(() => (isMath ? els.renameMathInput : els.renameLettersInput).focus(), 50);
  }

  function saveRename() {
    const mode = state.renameMode === "letters" ? "letters" : "math";
    const input = mode === "math" ? els.renameMathInput : els.renameLettersInput;
    const name = (input.value || "").trim();
    if (!name) {
      input.focus();
      speak("Please type a name.");
      return;
    }
    if (mode === "math") state.progress.nameMath = name.slice(0, 24);
    else state.progress.nameLetters = name.slice(0, 24);
    state.progress.name = state.progress.nameMath || state.progress.nameLetters;
    saveProgress();
    els.renameOverlay.classList.remove("show");
    if (els.nameMathInput) els.nameMathInput.value = state.progress.nameMath;
    if (els.nameLettersInput) els.nameLettersInput.value = state.progress.nameLetters;
    updateChrome();
    speak(`Okay! Your name is ${name}.`);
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
    els.nameMathInput = $("nameMathInput");
    els.nameLettersInput = $("nameLettersInput");
    els.startBtn = $("startBtn");
    els.starCount = $("starCount");
    els.streakCount = $("streakCount");
    els.carCount = $("carCount");
    els.nitroCount = $("nitroCount");
    els.levelsName = $("levelsName");
    els.playName = $("playName");
    els.timesName = $("timesName");
    els.renameTitle = $("renameTitle");
    els.renameHint = $("renameHint");
    els.renameMathField = $("renameMathField");
    els.renameLettersField = $("renameLettersField");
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
    els.renameMathInput = $("renameMathInput");
    els.renameLettersInput = $("renameLettersInput");
    els.statsFx = $("statsFx");
    els.fxFlames = $("fxFlames");
    els.fxEmoji = $("fxEmoji");
    els.fxLabel = $("fxLabel");
    els.fxCount = $("fxCount");
    els.fxBurst = $("fxBurst");
    els.garageSub = $("garageSub");
    els.setzkasten = $("setzkasten");
    els.raceSub = $("raceSub");
    els.raceLobby = $("raceLobby");
    els.raceGate = $("raceGate");
    els.racePick = $("racePick");
    els.startRaceBtn = $("startRaceBtn");
    els.raceStage = $("raceStage");
    els.raceCanvas = $("raceCanvas");
    els.raceDoneBtn = $("raceDoneBtn");
    els.car3dOverlay = $("car3dOverlay");
    els.car3dTitle = $("car3dTitle");
    els.carStatVmax = $("carStatVmax");
    els.carStatHp = $("carStatHp");
    els.carStatWeight = $("carStatWeight");
    els.carStatPrice = $("carStatPrice");
    els.car3dRoot = $("car3dRoot");
    els.carCustomize = $("carCustomize");
    els.timesBoard = $("timesBoard");
    els.timesSub = $("timesSub");

    els.startBtn.addEventListener("click", startApp);
    els.nameMathInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") els.nameLettersInput.focus();
    });
    els.nameLettersInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") startApp();
    });
    $("levelsNameBtn").addEventListener("click", () => openRename(state.mode));
    $("playNameBtn").addEventListener("click", () => openRename(state.mode));
    $("timesNameBtn").addEventListener("click", () => openRename("math"));
    $("renameSave").addEventListener("click", saveRename);
    $("renameCancel").addEventListener("click", () => els.renameOverlay.classList.remove("show"));
    els.renameMathInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") els.renameLettersInput.focus();
    });
    els.renameLettersInput.addEventListener("keydown", (e) => {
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
    els.carCount.addEventListener("click", () => {
      pulseChipGlow(els.carCount);
      openGarage();
    });
    els.nitroCount.addEventListener("click", () => {
      pulseChipGlow(els.nitroCount);
      openRaceLobby();
    });
    els.statsFx.addEventListener("click", () => els.statsFx.classList.remove("show"));
    $("mathModeBtn").addEventListener("click", () => openMode("math"));
    $("lettersModeBtn").addEventListener("click", () => openMode("letters"));
    $("garageBtn").addEventListener("click", openGarage);
    $("raceBtn").addEventListener("click", openRaceLobby);
    $("timesBtn").addEventListener("click", openTimes);
    $("backHubFromTimes").addEventListener("click", () => {
      showScreen("hub");
      renderHub();
    });
    $("backHubFromGarage").addEventListener("click", () => {
      showScreen("hub");
      renderHub();
    });
    $("garageRaceBtn").addEventListener("click", openRaceLobby);
    $("raceCodeOk").addEventListener("click", submitRaceCode);
    $("raceCodeCancel").addEventListener("click", closeRaceCode);
    $("raceCodeInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter") submitRaceCode();
    });
    $("backHubFromRace").addEventListener("click", () => {
      stopRace();
      showScreen("hub");
      renderHub();
    });
    bindStartRaceButton(els.startRaceBtn);
    function blockRaceBtnSelect(btn) {
      // Long-press on iOS otherwise selects the label (◀ / Nitro)
      btn.addEventListener("selectstart", (e) => e.preventDefault());
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    function bindSteerBtn(btn, dir) {
      if (!btn) return;
      blockRaceBtnSelect(btn);
      const down = (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.classList.add("is-held");
        if (btn.setPointerCapture && e.pointerId != null) {
          try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        }
        if (state.raceHandle) state.raceHandle.setSteer(dir);
      };
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove("is-held");
        if (state.raceHandle) state.raceHandle.setSteer(0);
      };
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("lostpointercapture", up);
      // iOS Safari sometimes drops pointerup — also clear on touchend
      btn.addEventListener("touchend", up, { passive: false });
      btn.addEventListener("touchcancel", up, { passive: false });
    }
    bindSteerBtn($("raceLeftBtn"), -1);
    bindSteerBtn($("raceRightBtn"), 1);
    blockRaceBtnSelect($("raceBoostBtn"));
    $("raceBoostBtn").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (state.raceHandle) state.raceHandle.pulseBoost();
    });
    function openRaceSettings() {
      const s =
        window.WMCarGL && window.WMCarGL.loadRaceSettings
          ? window.WMCarGL.loadRaceSettings()
          : { steerMode: "both", sensitivity: 1, deadzone: 0.08, soundVol: 0.85, quality: "auto" };
      $("raceSteerMode").value = s.steerMode || "both";
      $("raceSens").value = String(Math.round((s.sensitivity || 1) * 100));
      $("raceDeadzone").value = String(Math.round((s.deadzone || 0.08) * 100));
      $("raceSoundVol").value = String(Math.round((s.soundVol != null ? s.soundVol : 0.85) * 100));
      $("raceQuality").value = s.quality || "auto";
      $("raceSettingsOverlay").classList.add("show");
    }
    function closeRaceSettings() {
      $("raceSettingsOverlay").classList.remove("show");
    }
    function saveRaceSettingsFromUi() {
      const next = {
        steerMode: $("raceSteerMode").value,
        sensitivity: Number($("raceSens").value) / 100,
        deadzone: Number($("raceDeadzone").value) / 100,
        soundVol: Number($("raceSoundVol").value) / 100,
        quality: $("raceQuality").value,
      };
      if (window.WMCarGL && window.WMCarGL.saveRaceSettings) window.WMCarGL.saveRaceSettings(next);
      closeRaceSettings();
      speak("Race settings saved.");
    }
    const raceSettingsBtn = $("raceSettingsBtn");
    if (raceSettingsBtn) raceSettingsBtn.addEventListener("click", openRaceSettings);
    const raceSettingsSave = $("raceSettingsSave");
    if (raceSettingsSave) raceSettingsSave.addEventListener("click", saveRaceSettingsFromUi);
    const raceSettingsCancel = $("raceSettingsCancel");
    if (raceSettingsCancel) raceSettingsCancel.addEventListener("click", closeRaceSettings);
    const raceCalibrateBtn = $("raceCalibrateBtn");
    if (raceCalibrateBtn) {
      raceCalibrateBtn.addEventListener("click", () => {
        ensureMotionPermission().then(() => {
          if (state.raceHandle && state.raceHandle.resetTiltCalibration) {
            state.raceHandle.resetTiltCalibration();
          }
          speak("Gyro recalibrated. Hold the device still.");
        });
      });
    }
    els.raceDoneBtn.addEventListener("click", () => {
      stopRace();
      openRaceLobby();
    });
    $("car3dCloseBtn").addEventListener("click", closeCar3D);
    els.car3dOverlay.addEventListener("click", (e) => {
      if (e.target === els.car3dOverlay) closeCar3D();
    });
    $("car3dSelectBtn").addEventListener("click", () => {
      if (state.viewingCarId) {
        state.progress.selectedCarId = state.viewingCarId;
        saveProgress();
        speak("Car ready for racing.");
      }
      closeCar3D();
      if (state.screen === "garage") renderGarage();
    });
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
    const hardReloadBtn = $("hardReloadBtn");
    if (hardReloadBtn) hardReloadBtn.addEventListener("click", hardReloadApp);
    const versionTag = $("appVersion");
    if (versionTag) {
      versionTag.setAttribute("role", "button");
      versionTag.tabIndex = 0;
      versionTag.title = "Tap to hard reload the newest version";
      versionTag.addEventListener("click", hardReloadApp);
      versionTag.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          hardReloadApp();
        }
      });
    }
    $("modalAgain").addEventListener("click", () => closeModal("again"));
    $("modalLevels").addEventListener("click", () => closeModal("levels"));
    $("modalHub").addEventListener("click", () => closeModal("hub"));

    if (state.progress.nameMath || state.progress.nameLetters || state.progress.name) {
      els.nameMathInput.value = trainerName("math");
      els.nameLettersInput.value = trainerName("letters");
      showScreen("hub");
      renderHub();
    } else {
      showScreen("welcome");
      speak("Welcome to Words and Math. Type a Math name and a Letters name.");
    }

    try {
      const params = new URLSearchParams(location.search);
      const wantPractice =
        params.get("practice") === "1" ||
        params.get("race") === "1" ||
        params.get("testrace") === "1";
      // Direct test links jump into the 3D race (no nitro gate / lobby wait)
      const autoStart =
        params.get("race") === "1" ||
        params.get("testrace") === "1" ||
        params.get("practice") === "1" ||
        params.get("autostart") === "1";
      // ?lobby=1 keeps the car picker when you still want to choose a car
      const stayInLobby = params.get("lobby") === "1";
      if (wantPractice) {
        state.practiceRace = true;
        if (!state.progress.nameMath) {
          state.progress.nameMath = "Tester";
          state.progress.nameLetters = "Tester";
        }
        if (!state.progress.cars.length && C.MATH_LEVELS[0]) {
          const id = "math-" + C.MATH_LEVELS[0].id;
          state.progress.cars.push(id);
          state.progress.selectedCarId = id;
        }
        // Prefer a real car model if the player already owns one
        if (!state.progress.selectedCarId && state.progress.cars.length) {
          state.progress.selectedCarId = state.progress.cars[0];
        }
        saveProgress();
        updateChrome();
        showScreen("race");
        openRaceLobby();
        if (autoStart && !stayInLobby) {
          // Skip lobby — jump straight into the 3D race for testing
          setTimeout(function () {
            requestRaceGyro().finally(function () {
              beginRace();
            });
          }, 120);
        }
      }
    } catch (e) {}
  }

  function hardReloadApp() {
    const go = function () {
      const url = new URL(location.href);
      url.searchParams.set("v", String(Date.now()));
      location.replace(url.toString());
    };
    const tasks = [];
    if ("serviceWorker" in navigator) {
      tasks.push(
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }).catch(function () {})
      );
    }
    if (window.caches && caches.keys) {
      tasks.push(
        caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k); }));
        }).catch(function () {})
      );
    }
    Promise.all(tasks).then(go).catch(go);
  }

  document.addEventListener("DOMContentLoaded", bind);
  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = function () {};
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").then(function (reg) {
      reg.update();
    }).catch(function () {});
  }

  window.WMHardReload = hardReloadApp;

  // Expose for the testing bot in-browser
  window.WMApp = {
    state,
    startLevel,
    answer,
    beginRace,
    openRaceLobby,
    generateMathQuestion: C.generateMathQuestion,
    generateLetterQuestion: C.generateLetterQuestion,
    MATH_LEVELS: C.MATH_LEVELS,
    LETTER_LEVELS: C.LETTER_LEVELS,
  };
})();
