/**
 * Six-year-old player bot — plays Math Trainer flows and scores the experience.
 * Run: node bot-test.mjs
 */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const C = require("./curriculum.js");

const REPORT = {
  rounds: [],
  bugs: [],
  clarity: [],
  difficulty: [],
  engagement: [],
  suggestions: [],
};

function kidThinks(question, skill) {
  // Simulates a 6yo: stronger on small numbers/doubles; shaky on crossing ten & hard mul
  const a = question.a;
  const b = question.b;
  const answer = question.answer;
  let pCorrect = 0.55;

  if (question.type === "number") {
    if (/tens|ones|bigger|between|before|after/i.test(question.prompt || "")) {
      pCorrect = /tens|ones|bigger/i.test(question.prompt) ? 0.7 : 0.78;
    } else {
      pCorrect = answer <= 20 ? 0.92 : answer <= 50 ? 0.8 : 0.68;
    }
  } else if (question.type === "add") {
    if (answer <= 10) pCorrect = 0.88;
    else if (a === b) pCorrect = 0.85; // doubles
    else if (answer <= 20) pCorrect = 0.62;
  } else if (question.type === "sub") {
    pCorrect = answer <= 10 ? 0.75 : 0.55;
  } else if (question.type === "skip") {
    pCorrect = question.kind === 10 ? 0.9 : question.kind === 5 ? 0.78 : 0.7;
  } else if (question.type === "mul") {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (lo <= 2 || lo === 5 || lo === 10) pCorrect = 0.82;
    else if (lo <= 5) pCorrect = 0.6;
    else if (lo === 9) pCorrect = 0.45; // needs the finger trick taught
    else pCorrect = 0.38;
  } else if (question.type === "triple") {
    pCorrect = answer <= 15 ? 0.7 : 0.55;
  } else if (question.type === "missing" || question.type === "bond") {
    pCorrect = 0.58;
  } else if (question.type === "div") {
    pCorrect = question.b === 2 || question.b === 5 || question.b === 10 ? 0.72 : 0.5;
  } else if (question.type === "double") {
    pCorrect = 0.8;
  } else if (question.type === "half") {
    pCorrect = 0.68;
  } else if (question.type === "compare") {
    pCorrect = 0.75;
  } else if (question.type === "story") {
    pCorrect = 0.6;
  }

  // Skill grows a little with exposure
  pCorrect = Math.min(0.95, pCorrect + skill * 0.04);

  // Sometimes mis-tap adjacent choice even when "knows"
  const knows = Math.random() < pCorrect;
  if (knows) return answer;

  // Prefer near-miss distractors
  const wrongs = question.choices.filter((c) => c !== answer);
  wrongs.sort((x, y) => Math.abs(x - answer) - Math.abs(y - answer));
  return wrongs[0] ?? question.choices[0];
}

function checkQuestionQuality(q, level) {
  const issues = [];
  if (!q.prompt || !q.speak) issues.push("Missing prompt/speak text");
  if (!Array.isArray(q.choices) || q.choices.length < 3 || q.choices.length > 4) {
    issues.push(`Bad choice count (${q.choices && q.choices.length})`);
  }
  if (!q.choices.includes(q.answer)) issues.push("Answer not in choices");
  const uniq = new Set(q.choices.map(String));
  if (uniq.size !== q.choices.length) issues.push("Duplicate choices");
  if (q.type === "add") {
    const valid = q.answer === q.a + q.b || q.answer === q.b || q.answer === q.a;
    if (!valid) issues.push("Add math wrong");
  }
  if (q.type === "triple" && q.answer !== q.a + q.b + q.c) issues.push("Triple add math wrong");
  if (q.type === "sub" && q.answer !== q.a - q.b) issues.push("Sub math wrong");
  if (q.type === "mul" && q.answer !== q.a * q.b) issues.push("Mul math wrong");
  if (q.type === "div" && q.a / q.b !== q.answer) issues.push("Div math wrong");
  if (q.type === "bond" && q.a + q.answer !== 20 && q.a + q.answer !== 100) {
    issues.push("Bond math wrong");
  }
  if ((level.id.startsWith("mul") || level.id === "mul-mix") && !q.mnemonic) {
    issues.push("Mul missing mnemonic hook");
  }
  const maxPrompt = q.type === "story" ? 110 : 95;
  if (q.prompt.length > maxPrompt) issues.push("Prompt too long for 6yo glance");
  if (q.choices && q.choices.length < 3) issues.push("Too few choices");
  return issues;
}

function scoreClarity(level, sampleQs) {
  let score = 8;
  const notes = [];
  if (!level.trick && level.world !== "letters") {
    // math levels should have tricks except we put tip on letters
  }
  if (level.trick) {
    if (level.trick.tip.length < 20) {
      score -= 1;
      notes.push("Trick tip too thin");
    }
    if (level.trick.speak.length > 160) {
      score -= 1;
      notes.push("Spoken trick a bit long for attention span");
    }
    notes.push(`Trick OK: ${level.trick.title}`);
  } else {
    score -= 2;
    notes.push("No Merktrick on math level");
  }
  const longPrompts = sampleQs.filter((q) => q.speak && q.speak.length > 120).length;
  if (longPrompts > sampleQs.length / 2) {
    score -= 1;
    notes.push("Many spoken prompts are long");
  }
  const avgChoices = sampleQs.reduce((s, q) => s + (q.choices?.length || 0), 0) / sampleQs.length;
  if (avgChoices === 4) notes.push("4-choice format is clear for tapping");
  return { score: Math.max(1, score), notes };
}

function scoreDifficulty(levelId, results) {
  const rate = results.correct / results.total;
  let score = 7;
  const notes = [];
  // Target band ~55–85% for a motivated 6yo on first pass
  if (rate < 0.4) {
    score = 3;
    notes.push(`Too hard (${Math.round(rate * 100)}% correct) — flatten curve or teach trick earlier`);
  } else if (rate < 0.55) {
    score = 5;
    notes.push(`Challenging (${Math.round(rate * 100)}%) — OK if trick is visible`);
  } else if (rate <= 0.85) {
    score = 9;
    notes.push(`Sweet spot (${Math.round(rate * 100)}%)`);
  } else {
    score = 6;
    notes.push(`Too easy (${Math.round(rate * 100)}%) — needs stretch items`);
  }
  if (levelId === "mul-big" && rate < 0.5) {
    notes.push("Big times needs stronger scaffolding / warm-up facts");
  }
  return { score, notes, rate };
}

function scoreEngagement(level, results) {
  let score = 7;
  const notes = [];
  if (level.questionsPerRound > 10) {
    score -= 2;
    notes.push("Round too long for 6yo stamina");
  } else if (level.questionsPerRound >= 6 && level.questionsPerRound <= 8) {
    score += 1;
    notes.push("Round length feels right");
  }
  if (level.trick) {
    score += 1;
    notes.push("Mnemonic gives a 'secret power' feeling");
  }
  if (results.correct === results.total) notes.push("Perfect round — celebrate big");
  if (results.failsOnFirstTry > results.total * 0.6) {
    score -= 1;
    notes.push("Many first-try fails — risk of frustration");
  }
  return { score: Math.min(10, Math.max(1, score)), notes };
}

function playLevel(level, skill) {
  const results = {
    levelId: level.id,
    correct: 0,
    firstTryCorrect: 0,
    total: level.questionsPerRound,
    failsOnFirstTry: 0,
    bugs: [],
  };
  const sample = [];

  for (let i = 0; i < level.questionsPerRound; i++) {
    const q = C.generateMathQuestion(level.id);
    sample.push(q);
    const issues = checkQuestionQuality(q, level);
    issues.forEach((iss) => {
      results.bugs.push(`${level.id}: ${iss}`);
      REPORT.bugs.push(`${level.id} Q${i + 1}: ${iss}`);
    });

    let tryCount = 0;
    let gotIt = false;
    while (tryCount < 2 && !gotIt) {
      tryCount++;
      const pick = kidThinks(q, skill);
      if (pick === q.answer) {
        gotIt = true;
        results.correct++;
        if (tryCount === 1) results.firstTryCorrect++;
      } else if (tryCount === 1) {
        results.failsOnFirstTry++;
      }
    }
    // after 2 fails, bot "sees" the answer (same as app teach path)
  }

  // Difficulty uses first-try accuracy (truer 6yo feel)
  const firstTryResults = {
    correct: results.firstTryCorrect,
    total: results.total,
  };
  const clarity = scoreClarity(level, sample);
  const difficulty = scoreDifficulty(level.id, firstTryResults);
  const engagement = scoreEngagement(level, results);

  REPORT.clarity.push({ level: level.id, ...clarity });
  REPORT.difficulty.push({ level: level.id, ...difficulty });
  REPORT.engagement.push({ level: level.id, ...engagement });
  REPORT.rounds.push(results);

  return { results, clarity, difficulty, engagement };
}

function checkProgression() {
  const p = C.defaultProgress();
  // Simulate earning stars in order
  for (const lvl of C.MATH_LEVELS) {
    if (!C.isLevelUnlocked(p, lvl.id, C.MATH_LEVELS)) {
      REPORT.bugs.push(`Progression lock bug or gap before ${lvl.id}`);
    }
    p.levelStars[lvl.id] = lvl.starsToClear;
  }
  const letterP = C.defaultProgress();
  if (!C.isLevelUnlocked(letterP, C.LETTER_LEVELS[0].id, C.LETTER_LEVELS)) {
    REPORT.bugs.push("Letters first level locked");
  }
  if (C.isLevelUnlocked(letterP, C.LETTER_LEVELS[1].id, C.LETTER_LEVELS)) {
    REPORT.bugs.push("Letters second level unlocked too early");
  }
  letterP.levelStars[C.LETTER_LEVELS[0].id] = C.LETTER_LEVELS[0].starsToClear;
  if (!C.isLevelUnlocked(letterP, C.LETTER_LEVELS[1].id, C.LETTER_LEVELS)) {
    REPORT.bugs.push("Letters second level failed to unlock after clearing first");
  }
  for (let i = 1; i < C.LETTER_LEVELS.length; i++) {
    letterP.levelStars[C.LETTER_LEVELS[i - 1].id] = C.LETTER_LEVELS[i - 1].starsToClear;
    if (!C.isLevelUnlocked(letterP, C.LETTER_LEVELS[i].id, C.LETTER_LEVELS)) {
      REPORT.bugs.push(`Letters ${C.LETTER_LEVELS[i].id} failed to unlock in chain`);
    }
  }
}

function pedagogyAudit() {
  const order = C.MATH_LEVELS.map((l) => l.id);
  const expected = [
    "count-20",
    "tens-100",
    "add-10",
    "add-20",
    "sub-10",
    "sub-20",
    "skip-count",
    "mul-small",
    "mul-big",
    "mixed-boss",
    "compare-order",
    "triple-add",
    "missing-number",
    "sub-bridge",
    "bonds-20",
    "mul-mix",
    "fair-share",
    "half-double",
    "story-sums",
    "galaxy-boss",
  ];
  if (order.slice(0, expected.length).join() !== expected.join()) {
    REPORT.bugs.push("Math level order diverges from pedagogy path (core 20)");
  } else {
    REPORT.suggestions.push("Core pedagogy OK; extended path to 59 levels");
  }
  if (C.MATH_LEVELS.length !== 100) REPORT.bugs.push(`Expected 100 math levels, got ${C.MATH_LEVELS.length}`);
  if (C.LETTER_LEVELS.length !== 100) REPORT.bugs.push(`Expected 100 letter levels, got ${C.LETTER_LEVELS.length}`);

  const tricks = C.MATH_LEVELS.filter((l) => l.trick).map((l) => l.trick.title);
  if (tricks.length < 8) REPORT.suggestions.push("Add more Merktricks to early levels");

  // Letters age fit for 4yo
  if (C.LETTER_LEVELS.some((l) => /3-year|toddler/i.test(JSON.stringify(l)))) {
    REPORT.bugs.push("Letters copy still references 3-year-old");
  }
  const firstWords = [...C.FIRST_WORDS[2], ...C.FIRST_WORDS[3], ...C.FIRST_WORDS[4]];
  if (firstWords.some((w) => w.word.length > 4)) REPORT.bugs.push("Word longer than 4 letters in first-words set");
}

function average(arr, key) {
  return arr.reduce((s, x) => s + x[key], 0) / (arr.length || 1);
}

function run(iterations = 3) {
  checkProgression();
  pedagogyAudit();

  for (let iter = 0; iter < iterations; iter++) {
    let skill = iter * 0.5;
    for (const level of C.MATH_LEVELS) {
      playLevel(level, skill);
      skill += 0.15;
    }
  }

  // Aggregate
  const summary = {
    iterations,
    levels: C.MATH_LEVELS.length,
    bugCount: [...new Set(REPORT.bugs)].length,
    avgClarity: Number(average(REPORT.clarity, "score").toFixed(2)),
    avgDifficultyFit: Number(average(REPORT.difficulty, "score").toFixed(2)),
    avgEngagement: Number(average(REPORT.engagement, "score").toFixed(2)),
    hardest: REPORT.difficulty.slice().sort((a, b) => a.rate - b.rate)[0],
    easiest: REPORT.difficulty.slice().sort((a, b) => b.rate - a.rate)[0],
    uniqueBugs: [...new Set(REPORT.bugs)],
    clarityNotes: REPORT.clarity,
    difficultyNotes: REPORT.difficulty.filter((_, i) => i < C.MATH_LEVELS.length),
    engagementNotes: REPORT.engagement.filter((_, i) => i < C.MATH_LEVELS.length),
    suggestions: REPORT.suggestions,
  };

  // Convergence heuristic
  // Also require no level with average first-try rate below 35% across iterations
  const byLevel = {};
  REPORT.difficulty.forEach((d) => {
    if (!byLevel[d.level]) byLevel[d.level] = [];
    byLevel[d.level].push(d.rate);
  });
  summary.avgRateByLevel = Object.fromEntries(
    Object.entries(byLevel).map(([k, rates]) => [k, Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2))])
  );
  const tooHardLevels = Object.entries(summary.avgRateByLevel).filter(([, r]) => r < 0.35);

  const solid =
    summary.bugCount === 0 &&
    summary.avgClarity >= 7 &&
    summary.avgDifficultyFit >= 6 &&
    summary.avgEngagement >= 7 &&
    tooHardLevels.length === 0;
  summary.tooHardLevels = tooHardLevels.map(([k, r]) => ({ level: k, avgRate: r }));

  summary.converged = solid;
  summary.verdict = solid
    ? "CONVERGED — ready to show"
    : "NEEDS_WORK — iterate on flagged items";

  return summary;
}

const summary = run(4);
console.log(JSON.stringify(summary, null, 2));
