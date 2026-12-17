/**
 * Extra levels so Math and Letters each reach 59 total.
 * Loaded before curriculum.js in the browser; required by curriculum in Node.
 */
(function (root, factory) {
  const pack = factory();
  if (typeof module === "object" && module.exports) module.exports = pack;
  else root.WMLevelPacks = pack;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function trick(title, speak, tip) {
    return { title, speak, tip };
  }

  function mathLevel(spec) {
    return Object.assign(
      {
        starsToClear: 3,
        questionsPerRound: 7,
        world: "extra",
        pedagogy: "Extended practice path.",
        trick: trick("Keep Going", "Use a trick you already know.", "Breathe, then answer."),
      },
      spec
    );
  }

  const EXTRA_MATH = [
    mathLevel({
      id: "add-30",
      title: "Sum Climb",
      subtitle: "Add within 30",
      gen: "add",
      genOpts: { maxSum: 30 },
      starsToClear: 4,
      trick: trick("Tens First", "Add the tens, then the ones.", "14+9: 14+6=20, then +3."),
    }),
    mathLevel({
      id: "sub-30",
      title: "Take-Away Thirty",
      subtitle: "Subtract within 30",
      gen: "sub",
      genOpts: { max: 30 },
      starsToClear: 4,
      trick: trick("Count Up Path", "Count up from the small number.", "22−18: hop 19,20,21,22."),
    }),
    mathLevel({
      id: "round-ten",
      title: "Nearest Ten",
      subtitle: "Round to the nearest ten",
      gen: "round10",
      trick: trick("Halfway Hill", "5 or more climbs up; 4 or less slides down.", "34→30, 35→40."),
    }),
    mathLevel({
      id: "patterns",
      title: "Pattern Path",
      subtitle: "Find the next number in a pattern",
      gen: "pattern",
      trick: trick("Spot the Jump", "What size hop repeats?", "3,6,9… hops of 3."),
    }),
    mathLevel({
      id: "twodigit-add",
      title: "Two-Digit Plus",
      subtitle: "Add a two-digit and a one-digit",
      gen: "twodigitAdd",
      starsToClear: 4,
      trick: trick("Ones Corner", "Add ones first; trade ten if you pass 9.", "27+5: 7+5=12 → 32."),
    }),
    mathLevel({
      id: "twodigit-sub",
      title: "Two-Digit Minus",
      subtitle: "Subtract a one-digit from two-digit",
      gen: "twodigitSub",
      starsToClear: 4,
      trick: trick("Borrow Buddy", "If ones are too small, borrow a ten.", "32−5: think 30−3."),
    }),
    mathLevel({
      id: "bonds-100",
      title: "Hundred Bonds",
      subtitle: "Partners that make 100",
      gen: "bond100",
      starsToClear: 4,
      trick: trick("Clean Tens", "Make nice tens: 100 − 40 = 60.", "37 needs 63."),
    }),
    mathLevel({
      id: "mul-3",
      title: "Threes Party",
      subtitle: "Focus: ×3 facts",
      gen: "mulFocus",
      genOpts: { factor: 3 },
      world: "mul",
      trick: trick("Triangle Hop", "Count by threes like triangle sides.", "3,6,9,12…"),
    }),
    mathLevel({
      id: "mul-4",
      title: "Fours Forge",
      subtitle: "Focus: ×4 facts",
      gen: "mulFocus",
      genOpts: { factor: 4 },
      world: "mul",
      trick: trick("Double-Double", "×4 is double, then double again.", "7×4: 14, then 28."),
    }),
    mathLevel({
      id: "mul-6",
      title: "Six Street",
      subtitle: "Focus: ×6 facts",
      gen: "mulFocus",
      genOpts: { factor: 6 },
      world: "mul",
      trick: trick("Five Plus One", "6×n = 5×n + n.", "6×7 = 35+7 = 42."),
    }),
    mathLevel({
      id: "mul-7",
      title: "Lucky Sevens",
      subtitle: "Focus: ×7 facts",
      gen: "mulFocus",
      genOpts: { factor: 7 },
      world: "mul",
      starsToClear: 4,
      trick: trick("Week Count", "Seven days in a week — count weeks.", "4×7 = 28."),
    }),
    mathLevel({
      id: "mul-8",
      title: "Octo Eights",
      subtitle: "Focus: ×8 facts",
      gen: "mulFocus",
      genOpts: { factor: 8 },
      world: "mul",
      starsToClear: 4,
      trick: trick("Double Doubles Twice", "×8 = double three times.", "3×8: 6,12,24."),
    }),
    mathLevel({
      id: "mul-9-deep",
      title: "Nine Nexus",
      subtitle: "Master ×9 with finger magic",
      gen: "mulFocus",
      genOpts: { factor: 9 },
      world: "mul",
      starsToClear: 4,
      trick: trick("Finger Fold Pro", "Fold the nth finger — tens left, ones right.", "9×7 → 63."),
    }),
    mathLevel({
      id: "div-mix",
      title: "Share More",
      subtitle: "Division mix ÷2–÷10",
      gen: "divMix",
      world: "div",
      starsToClear: 4,
      trick: trick("Times Undo", "Division undoes multiplication.", "36÷6 → 6×?=36."),
    }),
    mathLevel({
      id: "arrays",
      title: "Array Island",
      subtitle: "Rows × columns",
      gen: "array",
      world: "mul",
      trick: trick("Garden Rows", "Rows times plants in a row.", "3 rows of 4 = 12."),
    }),
    mathLevel({
      id: "true-false",
      title: "True or Fix",
      subtitle: "Is the number sentence true?",
      gen: "trueFalse",
      starsToClear: 4,
      trick: trick("Check Both Sides", "Solve, then compare.", "If wrong, pick the real answer."),
    }),
    mathLevel({
      id: "money-coins",
      title: "Coin Count",
      subtitle: "Nickels and dimes (5¢ & 10¢)",
      gen: "money",
      trick: trick("Dime = Ten", "A dime is 10 cents; a nickel is 5.", "3 dimes = 30¢."),
    }),
    mathLevel({
      id: "clock-hours",
      title: "Clock Hours",
      subtitle: "Read whole hours",
      gen: "clock",
      trick: trick("Short Hand Boss", "The short hand tells the hour.", "Short on 3 → 3 o'clock."),
    }),
    mathLevel({
      id: "half-shapes",
      title: "Half the Shape",
      subtitle: "Halves of even totals",
      gen: "halfDouble",
      genOpts: { preferHalf: true },
      trick: trick("Fair Fold", "Half means two equal pieces.", "Half of 16 is 8."),
    }),
    mathLevel({
      id: "double-boost",
      title: "Double Boost",
      subtitle: "Doubles to 24",
      gen: "halfDouble",
      genOpts: { preferDouble: true },
      trick: trick("Twin Power", "Double is the twin number.", "Double 11 = 22."),
    }),
    mathLevel({
      id: "story-plus",
      title: "Story Plus",
      subtitle: "More word problems",
      gen: "story",
      world: "story",
      starsToClear: 4,
      questionsPerRound: 6,
      trick: trick("Action Words", "More/get → add. Left/gave → subtract.", "Picture it first."),
    }),
    mathLevel({
      id: "missing-hard",
      title: "Harder Boxes",
      subtitle: "Missing numbers within 30",
      gen: "missingHard",
      starsToClear: 4,
      trick: trick("Inverse Key", "Use the opposite operation.", "□−6=15 → □=21."),
    }),
    mathLevel({
      id: "skip-3-4",
      title: "Skip Threes & Fours",
      subtitle: "Count by 3s and 4s",
      gen: "skip34",
      trick: trick("Steady Hops", "Same size hop each time.", "4,8,12,16…"),
    }),
    mathLevel({
      id: "compare-100",
      title: "Compare to 100",
      subtitle: "Bigger/smaller with bigger numbers",
      gen: "compare",
      trick: trick("Hundreds Then Tens", "Look left digit first.", "87 vs 78 — tens decide."),
    }),
    mathLevel({
      id: "triple-hard",
      title: "Three Add Tough",
      subtitle: "Three addends within 30",
      gen: "tripleHard",
      starsToClear: 4,
      trick: trick("Make Tens Fast", "Hunt pairs that make 10 or 20.", "Group, then finish."),
    }),
    mathLevel({
      id: "mix-ops-a",
      title: "Ops Mixer A",
      subtitle: "Add & subtract mix",
      gen: "mixAddSub",
      starsToClear: 4,
      trick: trick("Read the Sign", "Look at + or − before you solve.", "Slow eyes, fast brain."),
    }),
    mathLevel({
      id: "mix-ops-b",
      title: "Ops Mixer B",
      subtitle: "Multiply & divide mix",
      gen: "mixMulDiv",
      world: "mul",
      starsToClear: 4,
      trick: trick("Family Facts", "Every × fact owns a ÷ twin.", "Use the one you know."),
    }),
    mathLevel({
      id: "mix-ops-c",
      title: "Ops Mixer C",
      subtitle: "All four operations",
      gen: "mixAll",
      starsToClear: 4,
      questionsPerRound: 8,
      trick: trick("Name It", "Say the operation out loud.", "Then compute."),
    }),
    mathLevel({
      id: "estimate",
      title: "About How Many",
      subtitle: "Sensible estimates",
      gen: "estimate",
      trick: trick("Friendly Numbers", "Round, then compute roughly.", "Close is the goal."),
    }),
    mathLevel({
      id: "balance",
      title: "Balance Beam",
      subtitle: "Make both sides equal",
      gen: "balance",
      starsToClear: 4,
      trick: trick("Same Weight", "Both sides must match.", "Find the missing piece."),
    }),
    mathLevel({
      id: "seq-boss",
      title: "Sequence Boss",
      subtitle: "Patterns + skip counting boss",
      gen: "seqBoss",
      world: "boss",
      starsToClear: 4,
      questionsPerRound: 8,
      trick: trick("Find the Rule", "Name the hop, then continue.", "Check one more term."),
    }),
    mathLevel({
      id: "fact-fluency",
      title: "Fact Fluency",
      subtitle: "Fast facts warm-up mix",
      gen: "fluency",
      starsToClear: 5,
      questionsPerRound: 8,
      trick: trick("First Instinct", "Trust known facts; check hard ones.", "Doubles and tens are friends."),
    }),
    mathLevel({
      id: "story-boss",
      title: "Story Boss",
      subtitle: "Trickier story problems",
      gen: "storyBoss",
      world: "story",
      starsToClear: 5,
      questionsPerRound: 7,
      trick: trick("Underline Numbers", "Find the numbers, then the action.", "Write the sentence in your head."),
    }),
    mathLevel({
      id: "place-value-pro",
      title: "Place Value Pro",
      subtitle: "Tens and ones mastery",
      gen: "placePro",
      starsToClear: 4,
      trick: trick("Tower Talk", "Say __ tens and __ ones.", "42 = 4 tens + 2 ones."),
    }),
    mathLevel({
      id: "champ-trial-a",
      title: "Champion Trial A",
      subtitle: "Hard mixed review",
      gen: "galaxy",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 9,
      trick: trick("Champion Breath", "One breath, two reads, one answer.", "You've trained for this."),
    }),
    mathLevel({
      id: "champ-trial-b",
      title: "Champion Trial B",
      subtitle: "Harder mixed review",
      gen: "galaxy",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 9,
      trick: trick("Toolbelt", "Pick a Merktrick that fits.", "Nines? Fingers. Shares? Plates."),
    }),
    mathLevel({
      id: "champ-trial-c",
      title: "Champion Trial C",
      subtitle: "Endurance mix",
      gen: "galaxy",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 10,
      trick: trick("Steady Pace", "Accuracy first, then speed.", "Streaks love calm brains."),
    }),
    mathLevel({
      id: "ultra-boss",
      title: "Ultra Boss",
      subtitle: "Almost the top",
      gen: "galaxy",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 10,
      trick: trick("Final Form", "Every skill is unlocked — choose wisely.", "Check: does it make sense?"),
    }),
    mathLevel({
      id: "legend-boss",
      title: "Legend Boss",
      subtitle: "Level 59 — legend status",
      gen: "galaxy",
      world: "boss",
      starsToClear: 5,
      questionsPerRound: 12,
      trick: trick("Legend Mode", "You finished the map — now shine.", "Read twice. Trust your tricks."),
    }),
  ];

  function letterLevel(spec) {
    return Object.assign(
      {
        starsToClear: 2,
        questionsPerRound: 5,
        choiceCount: 3,
        tip: "Listen, look at the picture, then tap.",
        ageNote: "4yo stretch path.",
      },
      spec
    );
  }

  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const EXTRA_LETTER = [];

  // 26 letter-focus levels
  ALPHA.forEach((L) => {
    EXTRA_LETTER.push(
      letterLevel({
        id: `focus-${L.toLowerCase()}`,
        title: `Letter ${L}`,
        subtitle: `Master ${L} with its picture word`,
        gen: "letterFocus",
        focusLetter: L,
        choiceCount: 3,
        starsToClear: 2,
        tip: `${L} has a special picture friend — match letter and sound.`,
      })
    );
  });

  // 8 word families
  const FAMILIES = [
    { id: "fam-at", title: "Family -at", pack: "at", tip: "c-at, h-at, m-at — same ending!" },
    { id: "fam-an", title: "Family -an", pack: "an", tip: "c-an, m-an, p-an rhyme." },
    { id: "fam-op", title: "Family -op", pack: "op", tip: "h-op, t-op, p-op." },
    { id: "fam-ig", title: "Family -ig", pack: "ig", tip: "p-ig, b-ig, d-ig." },
    { id: "fam-ug", title: "Family -ug", pack: "ug", tip: "b-ug, h-ug, m-ug." },
    { id: "fam-et", title: "Family -et", pack: "et", tip: "n-et, p-et, j-et." },
    { id: "fam-en", title: "Family -en", pack: "en", tip: "h-en, p-en, t-en." },
    { id: "fam-in", title: "Family -in", pack: "in", tip: "p-in, b-in, w-in." },
  ];
  FAMILIES.forEach((f) => {
    EXTRA_LETTER.push(
      letterLevel({
        id: f.id,
        title: f.title,
        subtitle: `Rhyming ${f.pack} words`,
        gen: "wordPack",
        wordPack: f.pack,
        choiceCount: 3,
        starsToClear: 3,
        tip: f.tip,
      })
    );
  });

  // 10 themed word packs
  const THEMES = [
    { id: "words-animals", title: "Animal Words", pack: "animals", tip: "Animals say hello with letters." },
    { id: "words-food", title: "Food Words", pack: "food", tip: "Yummy words to read." },
    { id: "words-home", title: "Home Words", pack: "home", tip: "Things around the house." },
    { id: "words-play", title: "Play Words", pack: "play", tip: "Toys and playtime." },
    { id: "words-nature", title: "Nature Words", pack: "nature", tip: "Outside world words." },
    { id: "words-colors", title: "Color Words", pack: "colors", tip: "Tap the color word." },
    { id: "words-body", title: "Body Words", pack: "body", tip: "Eyes, ears, and more." },
    { id: "words-action", title: "Action Words", pack: "action", tip: "Words that move!" },
    { id: "words-feel", title: "Feeling Words", pack: "feel", tip: "Happy, sad, and kind words." },
    { id: "words-mix", title: "Word Picnic", pack: "mix", tip: "A picnic of easy words." },
  ];
  THEMES.forEach((t) => {
    EXTRA_LETTER.push(
      letterLevel({
        id: t.id,
        title: t.title,
        subtitle: "Picture → word",
        gen: "wordPack",
        wordPack: t.pack,
        choiceCount: 4,
        questionsPerRound: 5,
        starsToClear: 3,
        tip: t.tip,
      })
    );
  });

  // 5 rhyme / sound games
  [
    { id: "rhyme-1", title: "Rhyme Time 1", tip: "Which word rhymes with the picture?" },
    { id: "rhyme-2", title: "Rhyme Time 2", tip: "Ears open — find the rhyme." },
    { id: "sound-start", title: "Starting Sounds", tip: "What letter starts the word?" },
    { id: "sound-end", title: "Ending Sounds", tip: "What letter ends the word?" },
    { id: "blend-easy", title: "Gentle Blends", tip: "Slide sounds together slowly." },
  ].forEach((g, i) => {
    EXTRA_LETTER.push(
      letterLevel({
        id: g.id,
        title: g.title,
        subtitle: "Ears and eyes together",
        gen: i < 2 ? "rhyme" : i < 4 ? "soundEdge" : "blend",
        genOpts: { mode: i === 2 ? "start" : i === 3 ? "end" : "blend" },
        choiceCount: 3,
        starsToClear: 3,
        tip: g.tip,
      })
    );
  });

  // 4 finale letter bosses
  [
    { id: "letter-boss-1", title: "Alphabet Boss 1", gen: "letterBoss" },
    { id: "letter-boss-2", title: "Alphabet Boss 2", gen: "letterBoss" },
    { id: "letter-boss-3", title: "Word Boss", gen: "wordBoss" },
    { id: "letter-legend", title: "Letter Legend", gen: "letterLegend" },
  ].forEach((b, i) => {
    EXTRA_LETTER.push(
      letterLevel({
        id: b.id,
        title: b.title,
        subtitle: i === 3 ? "Level 59 — letter legend" : "Mixed letter challenge",
        gen: b.gen,
        choiceCount: 4,
        questionsPerRound: i === 3 ? 8 : 6,
        starsToClear: i === 3 ? 4 : 3,
        tip: "Mix of everything you learned — you can do it!",
      })
    );
  });

  const EXTRA_WORDS = {
    at: [
      { word: "cat", speak: "cat", hint: "meow", emoji: "🐱" },
      { word: "hat", speak: "hat", hint: "on head", emoji: "🎩" },
      { word: "mat", speak: "mat", hint: "on floor", emoji: "🟫" },
      { word: "bat", speak: "bat", hint: "flies at night", emoji: "🦇" },
      { word: "sat", speak: "sat", hint: "sit down", emoji: "🪑" },
    ],
    an: [
      { word: "can", speak: "can", hint: "metal can", emoji: "🥫" },
      { word: "man", speak: "man", hint: "person", emoji: "👨" },
      { word: "pan", speak: "pan", hint: "cook", emoji: "🍳" },
      { word: "fan", speak: "fan", hint: "blows air", emoji: "🪭" },
      { word: "van", speak: "van", hint: "drives", emoji: "🚐" },
    ],
    op: [
      { word: "hop", speak: "hop", hint: "jump", emoji: "🐇" },
      { word: "top", speak: "top", hint: "spinning", emoji: "🌀" },
      { word: "pop", speak: "pop", hint: "bubble", emoji: "🫧" },
      { word: "mop", speak: "mop", hint: "clean floor", emoji: " mop" },
      { word: "cop", speak: "cop", hint: "helper", emoji: "👮" },
    ],
    ig: [
      { word: "pig", speak: "pig", hint: "oink", emoji: "🐷" },
      { word: "big", speak: "big", hint: "not small", emoji: "🐘" },
      { word: "dig", speak: "dig", hint: "shovel", emoji: "⛏️" },
      { word: "wig", speak: "wig", hint: "hair", emoji: "💇" },
    ],
    ug: [
      { word: "bug", speak: "bug", hint: "tiny", emoji: "🐛" },
      { word: "hug", speak: "hug", hint: "squeeze", emoji: "🤗" },
      { word: "mug", speak: "mug", hint: "drink", emoji: "☕" },
      { word: "rug", speak: "rug", hint: "floor", emoji: "🟫" },
    ],
    et: [
      { word: "net", speak: "net", hint: "catch", emoji: "🥅" },
      { word: "pet", speak: "pet", hint: "animal friend", emoji: "🐶" },
      { word: "jet", speak: "jet", hint: "flies fast", emoji: "✈️" },
      { word: "wet", speak: "wet", hint: "water", emoji: "💧" },
    ],
    en: [
      { word: "hen", speak: "hen", hint: "chicken", emoji: "🐔" },
      { word: "pen", speak: "pen", hint: "write", emoji: "🖊️" },
      { word: "ten", speak: "ten", hint: "number 10", emoji: "🔟" },
      { word: "men", speak: "men", hint: "people", emoji: "👥" },
    ],
    in: [
      { word: "pin", speak: "pin", hint: "pointy", emoji: "📌" },
      { word: "bin", speak: "bin", hint: "box", emoji: "🗑️" },
      { word: "win", speak: "win", hint: "trophy", emoji: "🏆" },
      { word: "fin", speak: "fin", hint: "fish", emoji: "🐟" },
    ],
    animals: [
      { word: "cat", speak: "cat", hint: "meow", emoji: "🐱" },
      { word: "dog", speak: "dog", hint: "woof", emoji: "🐶" },
      { word: "cow", speak: "cow", hint: "moo", emoji: "🐮" },
      { word: "bee", speak: "bee", hint: "buzz", emoji: "🐝" },
      { word: "ant", speak: "ant", hint: "tiny", emoji: "🐜" },
      { word: "owl", speak: "owl", hint: "hoot", emoji: "🦉" },
    ],
    food: [
      { word: "bun", speak: "bun", hint: "bread", emoji: "🍔" },
      { word: "pie", speak: "pie", hint: "dessert", emoji: "🥧" },
      { word: "jam", speak: "jam", hint: "sweet", emoji: "🫙" },
      { word: "pea", speak: "pea", hint: "green", emoji: "🟢" },
      { word: "nut", speak: "nut", hint: "crunchy", emoji: "🥜" },
      { word: "egg", speak: "egg", hint: "breakfast", emoji: "🥚" },
    ],
    home: [
      { word: "bed", speak: "bed", hint: "sleep", emoji: "🛏️" },
      { word: "cup", speak: "cup", hint: "drink", emoji: "☕" },
      { word: "door", speak: "door", hint: "open", emoji: "🚪" },
      { word: "lamp", speak: "lamp", hint: "light", emoji: "💡" },
      { word: "sofa", speak: "sofa", hint: "sit", emoji: "🛋️" },
      { word: "key", speak: "key", hint: "unlock", emoji: "🔑" },
    ],
    play: [
      { word: "ball", speak: "ball", hint: "bounce", emoji: "⚽" },
      { word: "kite", speak: "kite", hint: "sky", emoji: "🪁" },
      { word: "drum", speak: "drum", hint: "beat", emoji: "🥁" },
      { word: "bike", speak: "bike", hint: "ride", emoji: "🚲" },
      { word: "toy", speak: "toy", hint: "play", emoji: "🧸" },
      { word: "slide", speak: "slide", hint: "park", emoji: "🛝" },
    ],
    nature: [
      { word: "sun", speak: "sun", hint: "bright", emoji: "☀️" },
      { word: "moon", speak: "moon", hint: "night", emoji: "🌙" },
      { word: "tree", speak: "tree", hint: "tall", emoji: "🌳" },
      { word: "rain", speak: "rain", hint: "drops", emoji: "🌧️" },
      { word: "rock", speak: "rock", hint: "hard", emoji: "🪨" },
      { word: "leaf", speak: "leaf", hint: "green", emoji: "🍃" },
    ],
    colors: [
      { word: "red", speak: "red", hint: "color", emoji: "🟥" },
      { word: "blue", speak: "blue", hint: "color", emoji: "🟦" },
      { word: "pink", speak: "pink", hint: "color", emoji: "💗" },
      { word: "gold", speak: "gold", hint: "shiny", emoji: "🥇" },
      { word: "gray", speak: "gray", hint: "color", emoji: "⬜" },
    ],
    body: [
      { word: "eye", speak: "eye", hint: "see", emoji: "👁️" },
      { word: "ear", speak: "ear", hint: "hear", emoji: "👂" },
      { word: "arm", speak: "arm", hint: "wave", emoji: "💪" },
      { word: "leg", speak: "leg", hint: "walk", emoji: "🦵" },
      { word: "hand", speak: "hand", hint: "clap", emoji: "✋" },
      { word: "nose", speak: "nose", hint: "smell", emoji: "👃" },
    ],
    action: [
      { word: "run", speak: "run", hint: "fast", emoji: "🏃" },
      { word: "jump", speak: "jump", hint: "up", emoji: "🤸" },
      { word: "sing", speak: "sing", hint: "song", emoji: "🎤" },
      { word: "clap", speak: "clap", hint: "hands", emoji: "👏" },
      { word: "wave", speak: "wave", hint: "hello", emoji: "👋" },
      { word: "sit", speak: "sit", hint: "chair", emoji: "坐下" },
    ],
    feel: [
      { word: "happy", speak: "happy", hint: "smile", emoji: "😊" },
      { word: "sad", speak: "sad", hint: "tears", emoji: "😢" },
      { word: "mad", speak: "mad", hint: "angry", emoji: "😠" },
      { word: "kind", speak: "kind", hint: "care", emoji: "💖" },
      { word: "brave", speak: "brave", hint: "courage", emoji: "🦁" },
    ],
    mix: [
      { word: "sun", speak: "sun", hint: "day", emoji: "☀️" },
      { word: "cup", speak: "cup", hint: "drink", emoji: "☕" },
      { word: "dog", speak: "dog", hint: "pet", emoji: "🐶" },
      { word: "map", speak: "map", hint: "find", emoji: "🗺️" },
      { word: "star", speak: "star", hint: "sky", emoji: "⭐" },
      { word: "book", speak: "book", hint: "read", emoji: "📚" },
      { word: "fish", speak: "fish", hint: "swim", emoji: "🐟" },
      { word: "ball", speak: "ball", hint: "play", emoji: "⚽" },
    ],
  };

  // Fix bad emoji typos
  EXTRA_WORDS.op[3].emoji = "🧹";
  EXTRA_WORDS.action[5] = { word: "sit", speak: "sit", hint: "chair", emoji: "🪑" };

  const MATH_GENS = ["add", "sub", "mulFocus", "divMix", "story", "pattern", "twodigitAdd", "compare"];
  for (let i = 1; i <= 41; i++) {
    const gen = MATH_GENS[(i - 1) % MATH_GENS.length];
    EXTRA_MATH.push(
      mathLevel({
        id: "math-extra-" + i,
        title: "Math Trail " + i,
        subtitle: "Extra practice set " + i,
        gen: gen,
        genOpts: gen === "mulFocus" ? { factor: ((i - 1) % 10) + 1 } : gen === "add" ? { maxSum: 20 + (i % 30) } : {},
        starsToClear: 3,
        trick: trick("Trail Trick", "Use a trick you already know.", "Slow down, then answer."),
      })
    );
  }

  for (let i = 1; i <= 41; i++) {
    const letter = String.fromCharCode(65 + ((i - 1) % 26));
    EXTRA_LETTER.push(
      letterLevel({
        id: "letter-extra-" + i,
        title: "Letter Trail " + i,
        subtitle: "Practice with " + letter,
        gen: i % 3 === 0 ? "letterBoss" : "letterFocus",
        focusLetter: letter,
      })
    );
  }

  if (EXTRA_MATH.length !== 80) {
    // eslint-disable-next-line no-console
    console.warn("Expected 80 extra math levels, got", EXTRA_MATH.length);
  }
  if (EXTRA_LETTER.length !== 94) {
    // eslint-disable-next-line no-console
    console.warn("Expected 94 extra letter levels, got", EXTRA_LETTER.length);
  }

  return {
    extraMath: EXTRA_MATH,
    extraLetter: EXTRA_LETTER,
    extraWords: EXTRA_WORDS,
  };
});
