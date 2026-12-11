/**
 * Words & Math — shared curriculum (browser + Node bot)
 * Math: ~6yo (Grade 1–2). Letters: ~4yo.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.WMCurriculum = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MATH_LEVELS = [
    {
      id: "count-20",
      title: "Number Friends",
      subtitle: "Count and spot numbers 1–20",
      world: "numbers",
      starsToClear: 3,
      questionsPerRound: 6,
      pedagogy: "Number recognition and one-to-one counting before operations.",
      trick: {
        title: "Finger Count Hook",
        speak: "Use your fingers. Each finger is one friend. Count them out loud.",
        tip: "Touch each finger as you say the number — your body remembers with your brain.",
      },
    },
    {
      id: "tens-100",
      title: "Tens Towers",
      subtitle: "Numbers to 100 with tens",
      world: "numbers",
      starsToClear: 3,
      questionsPerRound: 6,
      pedagogy: "Base-10 structure: tens + ones make big numbers feel small.",
      trick: {
        title: "Train Cars Trick",
        speak: "Think of tens as train cars. Forty-two is four cars and two lonely seats.",
        tip: "40 = 4 tens. 42 = 4 tens + 2 ones. Say the tens first, then the ones.",
      },
    },
    {
      id: "add-10",
      title: "Sum Buddies",
      subtitle: "Add within 10",
      world: "add",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Fluency within 10 frees working memory for bigger ideas.",
      trick: {
        title: "Make a Ten Bridge",
        speak: "If you almost hit ten, build a bridge to ten, then add what is left.",
        tip: "8 + 3 → take 2 from the 3 to make 10, then +1 = 11. Here we stay within 10.",
      },
    },
    {
      id: "add-20",
      title: "Crossing Ten",
      subtitle: "Add within 20",
      world: "add",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Crossing ten is the key Grade 1 leap.",
      trick: {
        title: "Rainbow Doubles",
        speak: "Doubles are rainbow friends. Six plus six is a dozen eggs.",
        tip: "Memorize doubles: 6+6=12, 7+7=14, 8+8=16, 9+9=18. Near-doubles are one hop away.",
      },
    },
    {
      id: "sub-10",
      title: "Take-Away Trail",
      subtitle: "Subtract within 10",
      world: "sub",
      starsToClear: 3,
      questionsPerRound: 6,
      pedagogy: "Subtraction as take-away and as the inverse of addition.",
      trick: {
        title: "Count-Up Rescue",
        speak: "Stuck on take-away? Count up from the small number to the big one.",
        tip: "9 − 6: start at 6, hop 7, 8, 9 — three hops, so the answer is 3.",
      },
    },
    {
      id: "sub-20",
      title: "Back from Twenty",
      subtitle: "Subtract within 20",
      world: "sub",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Relate subtraction facts to known addition facts.",
      trick: {
        title: "Fact Family House",
        speak: "Addition and subtraction live in the same house. If 8 plus 5 is 13, then 13 minus 5 is 8.",
        tip: "Every trio {a, b, a+b} makes four sentences. Learn one, unlock four.",
      },
    },
    {
      id: "skip-count",
      title: "Skip Hop",
      subtitle: "Count by 2s, 5s, and 10s",
      world: "mul-prep",
      starsToClear: 3,
      questionsPerRound: 6,
      pedagogy: "Skip counting is multiplication readiness.",
      trick: {
        title: "Beat the Drum",
        speak: "Clap a beat. Twos are soft, fives are strong, tens are boom.",
        tip: "2, 4, 6, 8… like pairs of shoes. 5, 10, 15… like a hand. 10, 20, 30… like dimes.",
      },
    },
    {
      id: "mul-small",
      title: "Little Times",
      subtitle: "Small 1×1 — tables 1 to 5",
      world: "mul",
      starsToClear: 5,
      questionsPerRound: 8,
      pedagogy: "Kleines Einmaleins starts with easy factors and turnaround facts.",
      trick: {
        title: "Turnaround Trick",
        speak: "Three times four is the same as four times three. Flip it if the other way is easier.",
        tip: "×1 keeps the number. ×2 is a double. ×5 ends in 0 or 5. Master these first.",
      },
    },
    {
      id: "mul-big",
      title: "Big Times",
      subtitle: "Big 1×1 — tables 6 to 10",
      world: "mul",
      starsToClear: 5,
      questionsPerRound: 7,
      pedagogy: "Großes Einmaleins: harder facts with mnemonic anchors and easy warm-ups.",
      trick: {
        title: "Nine Finger Magic + Six Ate",
        speak: "Warm up with times one, two, five, and ten. For times nine, fold that finger — left is tens, right is ones. Remember: six times eight, six ate, forty-eight.",
        tip: "Start easy (×1, ×2, ×5, ×10). Hard ones: 6×8=48 (six ate), 9× finger fold, 7×8=56 (49+7).",
      },
    },
    {
      id: "mixed-boss",
      title: "Star Summit",
      subtitle: "Mixed review boss level",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 10,
      pedagogy: "Interleaved practice strengthens long-term recall.",
      trick: {
        title: "Coach Breath",
        speak: "Take one slow breath. Read the problem twice. Then answer like a champion.",
        tip: "Boss levels mix old skills on purpose — that is how memories stick.",
      },
    },
    // —— World 2: deeper Grade 1–2 stretch (10 new levels) ——
    {
      id: "compare-order",
      title: "Bigger / Smaller",
      subtitle: "Compare and order numbers",
      world: "numbers",
      starsToClear: 3,
      questionsPerRound: 7,
      pedagogy: "Comparison language and ordering cement place value.",
      trick: {
        title: "Alligator Mouth",
        speak: "The hungry alligator always eats the bigger number. Point its mouth toward the feast.",
        tip: "Compare tens first. If tens tie, check the ones.",
      },
    },
    {
      id: "triple-add",
      title: "Three Friends",
      subtitle: "Add three numbers within 20",
      world: "add",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Associativity: group friendly pairs first.",
      trick: {
        title: "Friendly Pair First",
        speak: "Look for a pair that makes ten, add those first, then add the last friend.",
        tip: "4 + 6 + 3 → make 10, then +3 = 13.",
      },
    },
    {
      id: "missing-number",
      title: "Mystery Box",
      subtitle: "Find the missing number",
      world: "add",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Unknown addend builds equation sense and inverse thinking.",
      trick: {
        title: "Balance Scale",
        speak: "Both sides must balance. If one side is twelve, the other side must also make twelve.",
        tip: "□ + 5 = 12 → count up from 5 to 12, or think 12 − 5.",
      },
    },
    {
      id: "sub-bridge",
      title: "Bridge Back",
      subtitle: "Subtract across ten",
      world: "sub",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Crossing ten downward is the twin of make-a-ten.",
      trick: {
        title: "Hop to Ten, Then Hop Again",
        speak: "Subtract down to ten first, then take away what is left.",
        tip: "13 − 5: hop 3 to reach 10, then hop 2 more → 8.",
      },
    },
    {
      id: "bonds-20",
      title: "Bond Builders",
      subtitle: "Number bonds to 20",
      world: "add",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Automatic bonds free working memory for multi-step work.",
      trick: {
        title: "Mirror to Twenty",
        speak: "Twenty is two full hands of tens. What partner makes twenty with your number?",
        tip: "8 + ? = 20 → think 8 + 2 = 10, then need 10 more → 12.",
      },
    },
    {
      id: "mul-mix",
      title: "Times Mixer",
      subtitle: "Full 1×1 mixed practice",
      world: "mul",
      starsToClear: 5,
      questionsPerRound: 8,
      pedagogy: "Interleaved multiplication strengthens retrieval over blocked drill.",
      trick: {
        title: "Toolbox Recall",
        speak: "Pull out your tricks: doubles, fives, nines fingers, and six-ate forty-eight.",
        tip: "Hard fact? Flip it, or build from a neighbor fact you know.",
      },
    },
    {
      id: "fair-share",
      title: "Fair Shares",
      subtitle: "Division as sharing equally",
      world: "div",
      starsToClear: 4,
      questionsPerRound: 7,
      pedagogy: "Division as equal groups / inverse of multiplication.",
      trick: {
        title: "Cookies on Plates",
        speak: "Division shares cookies onto plates. How many on each plate?",
        tip: "12 ÷ 3: think how many groups of 3 fit in 12, or 3 × ? = 12.",
      },
    },
    {
      id: "half-double",
      title: "Half & Double",
      subtitle: "Halves and doubles bridge",
      world: "mul",
      starsToClear: 3,
      questionsPerRound: 7,
      pedagogy: "Halving/doubling links ×2 and ÷2 fluently.",
      trick: {
        title: "Mirror Twin",
        speak: "Double is a mirror twin. Half is folding the number in two equal pieces.",
        tip: "Double 7 = 14. Half of 14 = 7. They unlock each other.",
      },
    },
    {
      id: "story-sums",
      title: "Story Sums",
      subtitle: "Tiny word problems",
      world: "story",
      starsToClear: 4,
      questionsPerRound: 6,
      pedagogy: "Apply operations in everyday language with picture support.",
      trick: {
        title: "Find the Action Word",
        speak: "Listen for the action: get more means add, give away means subtract, share means divide.",
        tip: "Picture the story first, then pick the number sentence.",
      },
    },
    {
      id: "galaxy-boss",
      title: "Galaxy Boss",
      subtitle: "Ultimate mixed challenge",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 10,
      pedagogy: "Spaced, interleaved mastery check across the whole path.",
      trick: {
        title: "Champion Checklist",
        speak: "Read twice. Spot the operation. Use a Merktrick. Check if the answer makes sense.",
        tip: "You have every tool from Number Friends to Fair Shares — pick one and go.",
      },
    },
  ];

  const LETTER_LEVELS = [
    {
      id: "abc-say",
      title: "Letter Parade",
      subtitle: "Meet A–Z by sound and name",
      starsToClear: 2,
      questionsPerRound: 5,
      choiceCount: 3,
      ageNote: "4yo: large targets, uppercase first, short rounds, 3 choices.",
      tip: "Say the letter name, then its sound: A says /a/ like apple.",
    },
    {
      id: "abc-find",
      title: "Find the Letter",
      subtitle: "Spot the letter you hear",
      starsToClear: 3,
      questionsPerRound: 5,
      choiceCount: 3,
      ageNote: "Recognition before production — listen and tap.",
      tip: "Listen once, look at the big letters, then tap the match.",
    },
    {
      id: "abc-case",
      title: "Big & Little",
      subtitle: "Match uppercase and lowercase",
      starsToClear: 3,
      questionsPerRound: 5,
      choiceCount: 3,
      ageNote: "Pair forms without requiring writing fine-motor yet.",
      tip: "Aa are twins in different coats. Bb too!",
    },
    {
      id: "words-2",
      title: "Tiny Words",
      subtitle: "2-letter words",
      starsToClear: 2,
      questionsPerRound: 4,
      choiceCount: 3,
      ageNote: "Short wins: me, go, up — confidence first for age 4.",
      tip: "Blend slowly: /m/…/ē/… me!",
    },
    {
      id: "words-3",
      title: "Three-Letter Friends",
      subtitle: "Simple CVC words",
      starsToClear: 3,
      questionsPerRound: 5,
      choiceCount: 4,
      ageNote: "CVC with pictures — right stretch for many four-year-olds.",
      tip: "Tap each sound, then say the whole word fast.",
    },
    {
      id: "words-4",
      title: "Word Party",
      subtitle: "Easy 4-letter words",
      starsToClear: 3,
      questionsPerRound: 4,
      choiceCount: 4,
      ageNote: "Picture + voice scaffold; celebrate every win.",
      tip: "Look at the picture, hear the word, find the matching word.",
    },
  ];

  const FIRST_WORDS = {
    2: [
      { word: "me", speak: "me", hint: "point to yourself", emoji: "😊" },
      { word: "go", speak: "go", hint: "green light", emoji: "🟢" },
      { word: "up", speak: "up", hint: "balloon rising", emoji: "🎈" },
      { word: "in", speak: "in", hint: "inside a box", emoji: "📦" },
      { word: "on", speak: "on", hint: "cat on a mat", emoji: "🐈" },
      { word: "we", speak: "we", hint: "two friends", emoji: "👫" },
      { word: "no", speak: "no", hint: "shake head", emoji: "🙅" },
      { word: "to", speak: "to", hint: "arrow pointing", emoji: "➡️" },
    ],
    3: [
      { word: "cat", speak: "cat", hint: "meow", emoji: "🐱" },
      { word: "dog", speak: "dog", hint: "woof", emoji: "🐶" },
      { word: "sun", speak: "sun", hint: "bright sky", emoji: "☀️" },
      { word: "hat", speak: "hat", hint: "on your head", emoji: "🎩" },
      { word: "cup", speak: "cup", hint: "drink", emoji: "☕" },
      { word: "bus", speak: "bus", hint: "big wheels", emoji: "🚌" },
      { word: "pig", speak: "pig", hint: "oink", emoji: "🐷" },
      { word: "bed", speak: "bed", hint: "sleep", emoji: "🛏️" },
      { word: "red", speak: "red", hint: "color", emoji: "🟥" },
      { word: "mom", speak: "mom", hint: "family", emoji: "👩" },
      { word: "dad", speak: "dad", hint: "family", emoji: "👨" },
      { word: "map", speak: "map", hint: "find the way", emoji: "🗺️" },
    ],
    4: [
      { word: "book", speak: "book", hint: "pages to read", emoji: "📚" },
      { word: "fish", speak: "fish", hint: "swims", emoji: "🐟" },
      { word: "tree", speak: "tree", hint: "tall and green", emoji: "🌳" },
      { word: "ball", speak: "ball", hint: "bounce", emoji: "⚽" },
      { word: "moon", speak: "moon", hint: "night sky", emoji: "🌙" },
      { word: "duck", speak: "duck", hint: "quack", emoji: "🦆" },
      { word: "frog", speak: "frog", hint: "hop", emoji: "🐸" },
      { word: "star", speak: "star", hint: "twinkle", emoji: "⭐" },
    ],
  };

  const LETTER_SOUNDS = {
    A: "ay",
    B: "bee",
    C: "see",
    D: "dee",
    E: "ee",
    F: "eff",
    G: "jee",
    H: "aych",
    I: "eye",
    J: "jay",
    K: "kay",
    L: "ell",
    M: "em",
    N: "en",
    O: "oh",
    P: "pee",
    Q: "cue",
    R: "ar",
    S: "ess",
    T: "tee",
    U: "you",
    V: "vee",
    W: "double you",
    X: "ex",
    Y: "why",
    Z: "zee",
  };

  /** Phonics anchors: spoken cue + picture shown with the letter */
  const LETTER_EXAMPLES = {
    A: { word: "apple", emoji: "🍎", speak: "a as in apple" },
    B: { word: "ball", emoji: "⚽", speak: "b as in ball" },
    C: { word: "cat", emoji: "🐱", speak: "c as in cat" },
    D: { word: "dog", emoji: "🐶", speak: "d as in dog" },
    E: { word: "egg", emoji: "🥚", speak: "e as in egg" },
    F: { word: "fish", emoji: "🐟", speak: "f as in fish" },
    G: { word: "goat", emoji: "🐐", speak: "g as in goat" },
    H: { word: "hat", emoji: "🎩", speak: "h as in hat" },
    I: { word: "igloo", emoji: "🏠", speak: "i as in igloo" },
    J: { word: "jam", emoji: "🫙", speak: "j as in jam" },
    K: { word: "kite", emoji: "🪁", speak: "k as in kite" },
    L: { word: "leaf", emoji: "🍃", speak: "l as in leaf" },
    M: { word: "moon", emoji: "🌙", speak: "m as in moon" },
    N: { word: "nest", emoji: "🪺", speak: "n as in nest" },
    O: { word: "octopus", emoji: "🐙", speak: "o as in octopus" },
    P: { word: "pig", emoji: "🐷", speak: "p as in pig" },
    Q: { word: "queen", emoji: "👑", speak: "q as in queen" },
    R: { word: "rain", emoji: "🌧️", speak: "r as in rain" },
    S: { word: "sun", emoji: "☀️", speak: "s as in sun" },
    T: { word: "tree", emoji: "🌳", speak: "t as in tree" },
    U: { word: "umbrella", emoji: "☂️", speak: "u as in umbrella" },
    V: { word: "van", emoji: "🚐", speak: "v as in van" },
    W: { word: "water", emoji: "💧", speak: "w as in water" },
    X: { word: "fox", emoji: "🦊", speak: "x as in fox" },
    Y: { word: "yellow", emoji: "💛", speak: "y as in yellow" },
    Z: { word: "zebra", emoji: "🦓", speak: "z as in zebra" },
  };

  const LETTER_PHONICS = Object.fromEntries(
    Object.entries(LETTER_EXAMPLES).map(([k, v]) => [k, v.speak])
  );

  const BADGES = [
    { id: "first-star", title: "First Star", need: { stars: 1 } },
    { id: "number-scout", title: "Number Scout", need: { level: "tens-100" } },
    { id: "sum-hero", title: "Sum Hero", need: { level: "add-20" } },
    { id: "times-explorer", title: "Times Explorer", need: { level: "mul-small" } },
    { id: "times-champion", title: "Times Champion", need: { level: "mul-big" } },
    { id: "star-summit", title: "Star Summit", need: { level: "mixed-boss" } },
    { id: "bond-builder", title: "Bond Builder", need: { level: "bonds-20" } },
    { id: "fair-sharer", title: "Fair Sharer", need: { level: "fair-share" } },
    { id: "story-solver", title: "Story Solver", need: { level: "story-sums" } },
    { id: "galaxy-champ", title: "Galaxy Champ", need: { level: "galaxy-boss" } },
    { id: "letter-buddy", title: "Letter Buddy", need: { level: "abc-say" } },
    { id: "word-sprout", title: "Word Sprout", need: { level: "words-3" } },
    { id: "streak-3", title: "On a Roll", need: { streak: 3 } },
    { id: "streak-5", title: "Hot Streak", need: { streak: 5 } },
  ];

  const PRAISE = [
    "Nice work!",
    "You did it!",
    "Brilliant!",
    "Super star!",
    "Yes! Keep going!",
    "That was sharp!",
    "Proud of you!",
    "Awesome focus!",
  ];

  const ENCOURAGE = [
    "Almost — try again!",
    "Good try. One more look.",
    "Close! You've got this.",
    "Take a breath and try once more.",
  ];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function uniqueChoices(correct, pool, count) {
    const set = new Set([correct]);
    const options = pool.filter((x) => x !== correct);
    while (set.size < count && options.length) {
      const i = Math.floor(Math.random() * options.length);
      set.add(options.splice(i, 1)[0]);
    }
    let guard = 0;
    while (set.size < count && guard < 80) {
      guard++;
      if (typeof correct === "number") {
        const candidate = guard % 2 === 0 ? correct + Math.ceil(guard / 2) : Math.max(0, correct - Math.ceil(guard / 2));
        set.add(candidate);
      } else {
        set.add(String(correct) + String.fromCharCode(97 + (guard % 26)));
      }
    }
    const list = shuffle([...set]);
    // Always keep correct; trim/pad to exact count
    const kept = [correct].concat(list.filter((x) => x !== correct)).slice(0, count);
    while (kept.length < count) {
      kept.push(typeof correct === "number" ? correct + kept.length + 11 : String(correct) + kept.length);
    }
    return shuffle(kept);
  }

  function numberPool(max) {
    const pool = [];
    for (let i = 1; i <= Math.max(max, 20); i++) pool.push(i);
    return pool;
  }

  function makeNumberQuestion(max) {
    const mode = max <= 20 ? pick(["show", "after", "before", "between"]) : pick(["show", "after", "tens", "ones"]);
    const pool = numberPool(max);

    if (mode === "after") {
      const n = randInt(1, max - 1);
      const answer = n + 1;
      return {
        type: "number",
        prompt: `What comes after ${n}?`,
        speak: `What number comes right after ${n}?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        display: String(answer),
      };
    }
    if (mode === "before") {
      const n = randInt(2, max);
      const answer = n - 1;
      return {
        type: "number",
        prompt: `What comes before ${n}?`,
        speak: `What number comes right before ${n}?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        display: String(answer),
      };
    }
    if (mode === "between") {
      const n = randInt(2, max - 1);
      return {
        type: "number",
        prompt: `Which number is between ${n - 1} and ${n + 1}?`,
        speak: `Which number is between ${n - 1} and ${n + 1}?`,
        answer: n,
        choices: uniqueChoices(n, pool, 4),
        display: String(n),
      };
    }
    if (mode === "tens") {
      const tens = randInt(1, Math.floor(max / 10)) * 10;
      return {
        type: "number",
        prompt: `How many tens in ${tens}?`,
        speak: `The number ${tens} has how many tens?`,
        answer: tens / 10,
        choices: uniqueChoices(tens / 10, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4),
        display: String(tens),
      };
    }
    if (mode === "ones") {
      const tens = randInt(1, Math.floor((max - 1) / 10)) * 10;
      const ones = randInt(1, 9);
      const n = Math.min(max, tens + ones);
      const realOnes = n % 10;
      return {
        type: "number",
        prompt: `How many ones in ${n}?`,
        speak: `${n}. How many ones?`,
        answer: realOnes,
        choices: uniqueChoices(realOnes, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 4),
        display: String(n),
      };
    }
    // compare mode for stretch
    if (max > 20 && Math.random() < 0.35) {
      let x = randInt(10, max);
      let y = randInt(10, max);
      if (x === y) y = Math.min(max, x + randInt(1, 9));
      const answer = Math.max(x, y);
      return {
        type: "number",
        prompt: `Which is bigger: ${x} or ${y}?`,
        speak: `Which number is bigger, ${x} or ${y}?`,
        answer,
        choices: uniqueChoices(answer, [x, y, Math.min(x, y) - 1, Math.max(x, y) + 1].filter((n) => n >= 0), 4),
        display: String(answer),
      };
    }

    const n = randInt(1, max);
    return {
      type: "number",
      prompt: `Which number is ${n}?`,
      speak: `Tap the number ${n}.`,
      answer: n,
      choices: uniqueChoices(n, pool, 4),
      display: String(n),
    };
  }

  function makeAddQuestion(maxSum) {
    let a;
    let b;
    const style = pick(["standard", "doubles", "near", "missing"]);
    if (style === "doubles" && maxSum >= 12) {
      a = randInt(2, Math.min(9, Math.floor(maxSum / 2)));
      b = a;
    } else if (style === "near" && maxSum >= 12) {
      a = randInt(2, Math.min(9, Math.floor(maxSum / 2)));
      b = a + pick([-1, 1]);
      if (a + b > maxSum || b < 1) b = a;
    } else {
      a = randInt(1, Math.min(9, maxSum - 1));
      b = randInt(1, maxSum - a);
    }
    const answer = a + b;
    const pool = [];
    for (let i = 0; i <= maxSum + 2; i++) pool.push(i);

    if (style === "missing" && answer <= maxSum) {
      return {
        type: "add",
        prompt: `${a} + ☐ = ${answer}`,
        speak: `${a} plus what equals ${answer}?`,
        answer: b,
        choices: uniqueChoices(b, pool, 4),
        a,
        b,
        mnemonic: b === a ? "Rainbow double!" : a + b > 10 ? "Bridge to ten, then add the rest." : "",
      };
    }

    return {
      type: "add",
      prompt: `${a} + ${b} = ?`,
      speak: `What is ${a} plus ${b}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      b,
      mnemonic: a === b ? `Double ${a} is ${answer}.` : answer > 10 ? "Try the make-a-ten bridge." : "",
    };
  }

  function makeSubQuestion(max) {
    const a = randInt(2, max);
    const b = randInt(1, a);
    const answer = a - b;
    const pool = [];
    for (let i = 0; i <= max; i++) pool.push(i);
    return {
      type: "sub",
      prompt: `${a} − ${b} = ?`,
      speak: `What is ${a} minus ${b}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      b,
    };
  }

  function makeSkipQuestion() {
    const kind = pick([2, 5, 10]);
    const style = pick(["next", "next", "middle", "how-many"]);
    const pool = [];
    for (let i = kind; i <= kind * 12; i += kind) pool.push(i);
    pool.push(kind * 13, kind + 1);

    if (style === "middle") {
      const steps = randInt(3, kind === 10 ? 7 : 8);
      const answer = kind * steps;
      const before = kind * (steps - 1);
      const after = kind * (steps + 1);
      return {
        type: "skip",
        prompt: `Count by ${kind}s: ${before}, ☐, ${after}`,
        speak: `Counting by ${kind}s. What number belongs between ${before} and ${after}?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        kind,
      };
    }
    if (style === "how-many") {
      const hops = randInt(2, 6);
      const answer = kind * hops;
      return {
        type: "skip",
        prompt: `${hops} hops of ${kind} = ?`,
        speak: `Start at zero. Take ${hops} hops of ${kind}. Where do you land?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        kind,
      };
    }

    const steps = randInt(2, kind === 10 ? 8 : 10);
    const answer = kind * steps;
    const seq = [];
    for (let i = 1; i < steps; i++) seq.push(kind * i);
    return {
      type: "skip",
      prompt: `Count by ${kind}s: ${seq.join(", ")}, ?`,
      speak: `Count by ${kind}s. After ${seq.join(", ")}, what comes next?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      kind,
    };
  }

  function makeMulQuestion(minF, maxF) {
    const a = randInt(minF, maxF);
    // Warm-up bias: more easy partners early in small tables
    let b;
    if (maxF <= 5) {
      b = pick([1, 2, 2, 3, 3, 4, 5, 5, 6, 7, 8, 10]);
    } else {
      // Big tables: ~60% anchor facts so kids succeed while learning hard ones
      b = pick([1, 1, 2, 2, 2, 5, 5, 5, 10, 10, 10, 3, 4, 6, 7, 8, 9]);
    }
    const answer = a * b;
    const pool = [
      answer,
      a * Math.max(1, b - 1),
      a * Math.min(10, b + 1),
      Math.max(1, a - 1) * b,
      (a + 1) * b,
      a + b,
      a * b + a,
      a * b - (a || 1),
      b * Math.max(1, a - 1),
    ].filter((n) => n >= 0 && n !== answer);
    return {
      type: "mul",
      prompt: `${a} × ${b} = ?`,
      speak: `What is ${a} times ${b}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      b,
      mnemonic: mulMnemonic(a, b, answer),
    };
  }

  function mulMnemonic(a, b, answer) {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (lo === 1) return "Times 1 keeps the number the same.";
    if (lo === 2) return "Times 2 is just a double.";
    if (lo === 5) return "Times 5: count by fives, or half of times 10.";
    if (lo === 9) return "Nine finger magic: fold the nth finger — tens on the left, ones on the right.";
    if (lo === 10) return "Times 10: add a zero.";
    if ((lo === 6 && hi === 8) || (a === 6 && b === 8) || (a === 8 && b === 6))
      return "Eselbrücke: six times eight — six ate, forty-eight!";
    if (lo === 7 && hi === 8) return "Think 7×7=49, then one more 7 → 56.";
    if (lo === 8 && hi === 8) return "8×8: think octagon pairs — sixty-four.";
    if (lo === 6 && hi === 6) return "6×6: half a dozen times half a dozen — 36.";
    if (lo === 3 && hi === 7) return "3×7: three weeks of days — 21.";
    return `Turnaround: ${a}×${b} is the same as ${b}×${a} = ${answer}.`;
  }

  function makeBossQuestion() {
    return pick([
      () => makeAddQuestion(20),
      () => makeSubQuestion(20),
      () => makeMulQuestion(2, 5),
      () => makeMulQuestion(6, 9),
      () => makeSkipQuestion(),
      () => makeNumberQuestion(100),
    ])();
  }

  function makeCompareQuestion() {
    const style = pick(["bigger", "smaller", "order"]);
    if (style === "order") {
      const a = randInt(10, 90);
      const b = randInt(10, 90);
      const c = randInt(10, 90);
      const sorted = [a, b, c].slice().sort((x, y) => x - y);
      const answer = sorted[1];
      return {
        type: "compare",
        prompt: `Which is the middle number: ${a}, ${b}, ${c}?`,
        speak: `Of ${a}, ${b}, and ${c}, which number is in the middle when you order them?`,
        answer,
        choices: uniqueChoices(answer, [a, b, c, sorted[0] - 1].filter((n) => n >= 0), 4),
        mnemonic: "Line them up small to big, then pick the middle.",
      };
    }
    let x = randInt(10, 99);
    let y = randInt(10, 99);
    if (x === y) y = Math.min(99, x + randInt(1, 9));
    const answer = style === "bigger" ? Math.max(x, y) : Math.min(x, y);
    return {
      type: "compare",
      prompt: style === "bigger" ? `Which is bigger: ${x} or ${y}?` : `Which is smaller: ${x} or ${y}?`,
      speak:
        style === "bigger"
          ? `Which number is bigger, ${x} or ${y}?`
          : `Which number is smaller, ${x} or ${y}?`,
      answer,
      choices: uniqueChoices(answer, [x, y, Math.abs(x - y), x + 1, y - 1].filter((n) => n >= 0), 4),
      mnemonic: "Alligator eats the bigger number. Tens first, then ones.",
    };
  }

  function makeTripleAddQuestion() {
    let a = randInt(1, 9);
    let b = randInt(1, 9);
    let c = randInt(1, 9);
    while (a + b + c > 20) {
      a = randInt(1, 8);
      b = randInt(1, 8);
      c = randInt(1, Math.max(1, 20 - a - b));
    }
    const answer = a + b + c;
    const pool = [];
    for (let i = Math.max(0, answer - 4); i <= answer + 4; i++) pool.push(i);
    return {
      type: "triple",
      prompt: `${a} + ${b} + ${c} = ?`,
      speak: `What is ${a} plus ${b} plus ${c}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      b,
      c,
      mnemonic: "Find a friendly pair that makes ten, then add the last number.",
    };
  }

  function makeMissingNumberQuestion() {
    const style = pick(["add", "sub", "add"]);
    if (style === "sub") {
      const whole = randInt(8, 20);
      const part = randInt(1, whole - 1);
      const answer = whole - part;
      const pool = [];
      for (let i = 0; i <= 20; i++) pool.push(i);
      return {
        type: "missing",
        prompt: `${whole} − ☐ = ${part}`,
        speak: `${whole} minus what equals ${part}?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        a: whole,
        b: part,
        mnemonic: "Balance the scale — or count up from the small number.",
      };
    }
    const a = randInt(1, 12);
    const b = randInt(1, Math.min(12, 20 - a));
    const sum = a + b;
    const hideLeft = Math.random() < 0.5;
    const answer = hideLeft ? a : b;
    const pool = [];
    for (let i = 0; i <= 20; i++) pool.push(i);
    return {
      type: "missing",
      prompt: hideLeft ? `☐ + ${b} = ${sum}` : `${a} + ☐ = ${sum}`,
      speak: hideLeft
        ? `What plus ${b} equals ${sum}?`
        : `${a} plus what equals ${sum}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      b,
      mnemonic: "Think of the fact family, or count up to the total.",
    };
  }

  function makeSubBridgeQuestion() {
    // Force crossing ten: minuend 11–19, subtrahend larger than ones digit
    const ones = randInt(1, 8);
    const a = 10 + ones;
    const b = randInt(ones + 1, Math.min(9, ones + 6));
    const answer = a - b;
    const pool = [];
    for (let i = 0; i <= 20; i++) pool.push(i);
    return {
      type: "sub",
      prompt: `${a} − ${b} = ?`,
      speak: `What is ${a} minus ${b}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      b,
      mnemonic: `Hop to ten first: ${a} − ${ones} = 10, then take away ${b - ones} more.`,
    };
  }

  function makeBond20Question() {
    const a = randInt(1, 19);
    const answer = 20 - a;
    const style = pick(["partner", "equation"]);
    const pool = [];
    for (let i = 1; i <= 20; i++) pool.push(i);
    if (style === "partner") {
      return {
        type: "bond",
        prompt: `What pairs with ${a} to make 20?`,
        speak: `What number pairs with ${a} to make twenty?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        a,
        mnemonic: "Mirror to twenty: make a ten, then add the other ten.",
      };
    }
    return {
      type: "bond",
      prompt: `${a} + ☐ = 20`,
      speak: `${a} plus what equals twenty?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a,
      mnemonic: `Bond: ${a} + ${answer} = 20.`,
    };
  }

  function makeDivQuestion() {
    const divisor = pick([2, 2, 3, 4, 5, 5, 10]);
    const quotient = randInt(2, divisor === 10 ? 5 : 8);
    const dividend = divisor * quotient;
    const pool = [quotient, quotient + 1, Math.max(1, quotient - 1), divisor, dividend];
    return {
      type: "div",
      prompt: `${dividend} ÷ ${divisor} = ?`,
      speak: `Share ${dividend} into ${divisor} equal groups. How many in each group?`,
      answer: quotient,
      choices: uniqueChoices(quotient, pool, 4),
      a: dividend,
      b: divisor,
      mnemonic: `Think ${divisor} × ? = ${dividend}. Cookies on plates!`,
      emoji: "🍪",
      pictureLabel: "fair share",
    };
  }

  function makeHalfDoubleQuestion() {
    if (Math.random() < 0.5) {
      const n = randInt(2, 12);
      const answer = n * 2;
      const pool = [answer, n, answer + 2, answer - 2, n + 2];
      return {
        type: "double",
        prompt: `Double ${n}`,
        speak: `What is double ${n}?`,
        answer,
        choices: uniqueChoices(answer, pool, 4),
        a: n,
        mnemonic: `Double is ×2. Mirror twin of ${n} is ${answer}.`,
      };
    }
    const answer = randInt(2, 12);
    const n = answer * 2;
    const pool = [answer, n, answer + 1, Math.max(1, answer - 1), n / 2 + 2];
    return {
      type: "half",
      prompt: `Half of ${n}`,
      speak: `What is half of ${n}?`,
      answer,
      choices: uniqueChoices(answer, pool, 4),
      a: n,
      mnemonic: `Half folds ${n} into two equal parts of ${answer}.`,
    };
  }

  function makeStoryQuestion() {
    const stories = [
      () => {
        const a = randInt(3, 9);
        const b = randInt(2, 8);
        const answer = a + b;
        return {
          prompt: `🎈 ${a} balloons, get ${b} more. How many now?`,
          speak: `You have ${a} balloons and get ${b} more. How many balloons now?`,
          answer,
          emoji: "🎈",
          mnemonic: "Get more means add.",
          op: "add",
          a,
          b,
        };
      },
      () => {
        const a = randInt(8, 16);
        const b = randInt(2, 7);
        const answer = a - b;
        return {
          prompt: `🍪 ${a} cookies, eat ${b}. How many left?`,
          speak: `There are ${a} cookies. You eat ${b}. How many are left?`,
          answer,
          emoji: "🍪",
          mnemonic: "Give away or eat means subtract.",
          op: "sub",
          a,
          b,
        };
      },
      () => {
        const groups = pick([2, 3, 4, 5]);
        const each = randInt(2, 5);
        const answer = groups * each;
        return {
          prompt: `🚲 ${groups} bikes, ${each} pedals each. Total?`,
          speak: `${groups} bikes with ${each} pedals each. How many pedals in all?`,
          answer,
          emoji: "🚲",
          mnemonic: "Equal groups means multiply.",
          op: "mul",
          a: groups,
          b: each,
        };
      },
      () => {
        const divisor = pick([2, 3, 4, 5]);
        const quotient = randInt(2, 6);
        const total = divisor * quotient;
        return {
          prompt: `🍎 ${total} apples shared by ${divisor}. Each gets?`,
          speak: `${total} apples shared equally by ${divisor} kids. How many does each get?`,
          answer: quotient,
          emoji: "🍎",
          mnemonic: "Share equally means divide.",
          op: "div",
          a: total,
          b: divisor,
        };
      },
    ];
    const s = pick(stories)();
    const pool = [s.answer, s.answer + 1, Math.max(0, s.answer - 1), (s.a || 0) + (s.b || 0), Math.abs((s.a || 1) - (s.b || 0))];
    return {
      type: "story",
      prompt: s.prompt,
      speak: s.speak,
      answer: s.answer,
      choices: uniqueChoices(s.answer, pool, 4),
      emoji: s.emoji,
      pictureLabel: "story",
      mnemonic: s.mnemonic,
      a: s.a,
      b: s.b,
    };
  }

  function makeGalaxyBossQuestion() {
    return pick([
      () => makeAddQuestion(20),
      () => makeSubQuestion(20),
      () => makeSubBridgeQuestion(),
      () => makeTripleAddQuestion(),
      () => makeMissingNumberQuestion(),
      () => makeBond20Question(),
      () => makeMulQuestion(2, 10),
      () => makeDivQuestion(),
      () => makeHalfDoubleQuestion(),
      () => makeCompareQuestion(),
      () => makeStoryQuestion(),
      () => makeSkipQuestion(),
    ])();
  }

  function generateMathQuestion(levelId) {
    switch (levelId) {
      case "count-20":
        return makeNumberQuestion(20);
      case "tens-100":
        return makeNumberQuestion(100);
      case "add-10":
        return makeAddQuestion(10);
      case "add-20":
        return makeAddQuestion(20);
      case "sub-10":
        return makeSubQuestion(10);
      case "sub-20":
        return makeSubQuestion(20);
      case "skip-count":
        return makeSkipQuestion();
      case "mul-small":
        return makeMulQuestion(1, 5);
      case "mul-big":
        return makeMulQuestion(6, 10);
      case "mixed-boss":
        return makeBossQuestion();
      case "compare-order":
        return makeCompareQuestion();
      case "triple-add":
        return makeTripleAddQuestion();
      case "missing-number":
        return makeMissingNumberQuestion();
      case "sub-bridge":
        return makeSubBridgeQuestion();
      case "bonds-20":
        return makeBond20Question();
      case "mul-mix":
        return makeMulQuestion(2, 10);
      case "fair-share":
        return makeDivQuestion();
      case "half-double":
        return makeHalfDoubleQuestion();
      case "story-sums":
        return makeStoryQuestion();
      case "galaxy-boss":
        return makeGalaxyBossQuestion();
      default:
        return makeAddQuestion(10);
    }
  }

  function alphabet() {
    return "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  }

  function letterChoiceCount(levelId) {
    const lvl = LETTER_LEVELS.find((l) => l.id === levelId);
    return (lvl && lvl.choiceCount) || 4;
  }

  function generateLetterQuestion(levelId) {
    const letters = alphabet();
    const nChoices = letterChoiceCount(levelId);
    // Prefer letters A–M early for 4yo familiarity in first two levels
    const early = letters.slice(0, 13);
    const letterBag = levelId === "abc-say" || levelId === "abc-find" ? pick(early.concat(letters)) : pick(letters);

    if (levelId === "abc-say") {
      const L = letterBag;
      const ex = LETTER_EXAMPLES[L];
      return {
        type: "letter-say",
        prompt: `Tap the letter ${L}`,
        speak: `Find the letter ${LETTER_SOUNDS[L]}. ${ex.speak}.`,
        answer: L,
        choices: uniqueChoices(L, letters, nChoices),
        big: true,
        emoji: ex.emoji,
        pictureLabel: `${L} — ${ex.word}`,
        hint: ex.speak,
      };
    }
    if (levelId === "abc-find") {
      const L = letterBag;
      const ex = LETTER_EXAMPLES[L];
      return {
        type: "letter-find",
        prompt: "Which letter do you hear?",
        speak: `Look at the picture. ${ex.speak}. Tap that letter.`,
        answer: L,
        choices: uniqueChoices(L, letters, nChoices),
        big: true,
        emoji: ex.emoji,
        pictureLabel: ex.word,
        hint: ex.speak,
      };
    }
    if (levelId === "abc-case") {
      const L = pick(letters);
      const ex = LETTER_EXAMPLES[L];
      return {
        type: "letter-case",
        prompt: `Find the little letter for ${L}`,
        speak: `This is big ${LETTER_SOUNDS[L]}, ${ex.speak}. Tap little ${LETTER_SOUNDS[L]}.`,
        answer: L.toLowerCase(),
        displayUpper: L,
        choices: uniqueChoices(L.toLowerCase(), letters.map((x) => x.toLowerCase()), nChoices),
        big: true,
        emoji: ex.emoji,
        pictureLabel: `${L}${L.toLowerCase()} — ${ex.word}`,
        hint: ex.speak,
      };
    }
    if (levelId === "words-2" || levelId === "words-3" || levelId === "words-4") {
      const len = levelId === "words-2" ? 2 : levelId === "words-3" ? 3 : 4;
      const item = pick(FIRST_WORDS[len]);
      const distractors = FIRST_WORDS[len].map((w) => w.word).filter((w) => w !== item.word);
      return {
        type: "word",
        prompt: "Which word matches the picture?",
        speak: `Look at the picture. Find the word ${item.speak}.`,
        answer: item.word,
        emoji: item.emoji,
        pictureLabel: "",
        hint: item.hint,
        choices: uniqueChoices(item.word, distractors.concat(item.word), nChoices),
        big: false,
      };
    }
    return generateLetterQuestion("abc-say");
  }

  function levelIndex(id, list) {
    return list.findIndex((l) => l.id === id);
  }

  function isLevelUnlocked(progress, levelId, list) {
    const idx = levelIndex(levelId, list);
    if (idx <= 0) return true;
    const prev = list[idx - 1];
    const stars = (progress.levelStars && progress.levelStars[prev.id]) || 0;
    return stars >= prev.starsToClear;
  }

  function defaultProgress() {
    return {
      name: "",
      totalStars: 0,
      bestStreak: 0,
      currentStreak: 0,
      badges: [],
      levelStars: {},
      roundsPlayed: 0,
      correctTotal: 0,
      attemptsTotal: 0,
      lastMode: null,
    };
  }

  return {
    MATH_LEVELS,
    LETTER_LEVELS,
    FIRST_WORDS,
    LETTER_SOUNDS,
    LETTER_EXAMPLES,
    LETTER_PHONICS,
    BADGES,
    PRAISE,
    ENCOURAGE,
    randInt,
    pick,
    shuffle,
    uniqueChoices,
    generateMathQuestion,
    generateLetterQuestion,
    mulMnemonic,
    isLevelUnlocked,
    defaultProgress,
    alphabet,
  };
});
