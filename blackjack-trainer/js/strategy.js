/**
 * Felt Edge — Basic strategy for 2 decks, dealer stands on all 17s (S17).
 * Actions: H Hit | S Stand | D Double else Hit | DS Double else Stand | P Split | R Surrender else Hit
 */
window.FeltEdgeStrategy = (() => {
  const DEALER = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"];

  // Rows keyed by player hand label; values aligned to DEALER columns
  const HARD = {
    5:  ["H", "H", "H", "H", "H", "H", "H", "H", "H", "H"],
    6:  ["H", "H", "H", "H", "H", "H", "H", "H", "H", "H"],
    7:  ["H", "H", "H", "H", "H", "H", "H", "H", "H", "H"],
    8:  ["H", "H", "H", "H", "H", "H", "H", "H", "H", "H"],
    9:  ["D", "D", "D", "D", "D", "H", "H", "H", "H", "H"],
    10: ["D", "D", "D", "D", "D", "D", "D", "D", "H", "H"],
    11: ["D", "D", "D", "D", "D", "D", "D", "D", "D", "D"],
    12: ["H", "H", "S", "S", "S", "H", "H", "H", "H", "H"],
    13: ["S", "S", "S", "S", "S", "H", "H", "H", "H", "H"],
    14: ["S", "S", "S", "S", "S", "H", "H", "H", "H", "H"],
    15: ["S", "S", "S", "S", "S", "H", "H", "H", "R", "H"],
    16: ["S", "S", "S", "S", "S", "H", "H", "R", "R", "R"],
    17: ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
    18: ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
    19: ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
    20: ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
    21: ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
  };

  const SOFT = {
    "A,2": ["H", "H", "H", "D", "D", "H", "H", "H", "H", "H"],
    "A,3": ["H", "H", "H", "D", "D", "H", "H", "H", "H", "H"],
    "A,4": ["H", "H", "D", "D", "D", "H", "H", "H", "H", "H"],
    "A,5": ["H", "H", "D", "D", "D", "H", "H", "H", "H", "H"],
    "A,6": ["H", "D", "D", "D", "D", "H", "H", "H", "H", "H"],
    "A,7": ["S", "DS", "DS", "DS", "DS", "S", "S", "H", "H", "H"],
    "A,8": ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
    "A,9": ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
  };

  // 2-deck S17 with double-after-split allowed
  const PAIRS = {
    "A,A": ["P", "P", "P", "P", "P", "P", "P", "P", "P", "P"],
    "2,2": ["P", "P", "P", "P", "P", "P", "H", "H", "H", "H"],
    "3,3": ["P", "P", "P", "P", "P", "P", "H", "H", "H", "H"],
    "4,4": ["H", "H", "H", "P", "P", "H", "H", "H", "H", "H"],
    "5,5": ["D", "D", "D", "D", "D", "D", "D", "D", "H", "H"],
    "6,6": ["P", "P", "P", "P", "P", "H", "H", "H", "H", "H"],
    "7,7": ["P", "P", "P", "P", "P", "P", "H", "H", "H", "H"],
    "8,8": ["P", "P", "P", "P", "P", "P", "P", "P", "P", "P"],
    "9,9": ["P", "P", "P", "P", "P", "S", "P", "P", "S", "S"],
    "10,10": ["S", "S", "S", "S", "S", "S", "S", "S", "S", "S"],
  };

  const ACTION_META = {
    H:  { label: "Hit", short: "H", className: "act-hit", tip: "Take another card" },
    S:  { label: "Stand", short: "S", className: "act-stand", tip: "Keep your total" },
    D:  { label: "Double", short: "D", className: "act-double", tip: "Double down if allowed, otherwise Hit" },
    DS: { label: "Double / Stand", short: "DS", className: "act-ds", tip: "Double if allowed, otherwise Stand" },
    P:  { label: "Split", short: "P", className: "act-split", tip: "Split the pair into two hands" },
    R:  { label: "Surrender", short: "R", className: "act-surrender", tip: "Surrender if allowed, otherwise Hit" },
  };

  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const SUITS = ["♠", "♥", "♦", "♣"];
  const RED = new Set(["♥", "♦"]);

  function dealerIndex(upcard) {
    const u = normalizeRank(upcard);
    return DEALER.indexOf(u === "J" || u === "Q" || u === "K" ? "10" : u);
  }

  function normalizeRank(rank) {
    const r = String(rank).toUpperCase();
    if (r === "J" || r === "Q" || r === "K" || r === "T") return r === "T" ? "10" : r;
    return r;
  }

  function cardValue(rank) {
    const r = normalizeRank(rank);
    if (r === "A") return 11;
    if (["10", "J", "Q", "K"].includes(r)) return 10;
    return Number(r);
  }

  function handTotal(cards) {
    let total = 0;
    let aces = 0;
    for (const c of cards) {
      const v = cardValue(c.rank);
      total += v;
      if (normalizeRank(c.rank) === "A") aces += 1;
    }
    while (total > 21 && aces > 0) {
      total -= 10;
      aces -= 1;
    }
    return { total, soft: aces > 0 && total <= 21 };
  }

  function classifyHand(cards) {
    if (cards.length === 2) {
      const a = normalizeRank(cards[0].rank);
      const b = normalizeRank(cards[1].rank);
      const va = cardValue(a);
      const vb = cardValue(b);
      if (va === vb) {
        const key = a === "A" ? "A,A" : va === 10 ? "10,10" : `${va},${va}`;
        return { type: "pair", key, label: key.replace(",", ",") };
      }
      if (a === "A" || b === "A") {
        const other = a === "A" ? (vb === 10 ? "10" : String(vb === 11 ? "A" : vb)) : (va === 10 ? "10" : String(va));
        // Soft two-card with Ace + non-ace
        const nonAce = a === "A" ? b : a;
        const nv = cardValue(nonAce);
        if (nv !== 11) {
          const softKey = `A,${nv === 10 ? "10" : nv}`;
          // Soft chart only goes A,2–A,9; A,10 is blackjack
          if (nv >= 2 && nv <= 9) {
            return { type: "soft", key: softKey, label: softKey };
          }
        }
      }
    }
    const { total, soft } = handTotal(cards);
    if (soft && total >= 13 && total <= 20 && cards.some((c) => normalizeRank(c.rank) === "A")) {
      // Multi-card soft: map to soft chart by soft total
      const other = total - 11;
      if (other >= 2 && other <= 9) {
        return { type: "soft", key: `A,${other}`, label: `Soft ${total}` };
      }
    }
    const hardKey = Math.min(Math.max(total, 5), 21);
    return { type: "hard", key: String(hardKey), label: `Hard ${total}` };
  }

  function lookup(cards, dealerUp) {
    const di = dealerIndex(dealerUp);
    if (di < 0) throw new Error("Invalid dealer upcard");
    const hand = classifyHand(cards);
    let action;
    if (hand.type === "pair") action = PAIRS[hand.key][di];
    else if (hand.type === "soft") action = SOFT[hand.key][di];
    else action = HARD[hand.key][di];
    return {
      action,
      meta: ACTION_META[action],
      hand,
      dealer: DEALER[di],
    };
  }

  function randomCard(excludeFaces = false) {
    let ranks = RANKS;
    if (excludeFaces) ranks = RANKS.filter((r) => !["J", "Q", "K"].includes(r));
    const rank = ranks[Math.floor(Math.random() * ranks.length)];
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    return {
      rank,
      suit,
      display: rank,
      red: RED.has(suit),
      id: `${rank}${suit}${Math.random().toString(36).slice(2, 7)}`,
    };
  }

  /** Generate a quiz-worthy starting hand (no natural blackjack). */
  function randomScenario(preferType = null) {
    let attempts = 0;
    while (attempts < 80) {
      attempts += 1;
      const dealer = randomCard();
      const c1 = randomCard();
      const c2 = randomCard();
      const cards = [c1, c2];
      const { total } = handTotal(cards);
      if (total === 21) continue; // skip blackjack
      const hand = classifyHand(cards);
      if (preferType && hand.type !== preferType) continue;
      // Skip very trivial always-hit lows occasionally less often
      const result = lookup(cards, dealer.rank);
      return { cards, dealer, result, hand };
    }
    // Fallback
    const cards = [
      { rank: "10", suit: "♠", display: "10", red: false, id: "f1" },
      { rank: "6", suit: "♥", display: "6", red: true, id: "f2" },
    ];
    const dealer = { rank: "10", suit: "♦", display: "10", red: true, id: "fd" };
    return { cards, dealer, result: lookup(cards, dealer.rank), hand: classifyHand(cards) };
  }

  const WHY = {
    "hard-12-2": "Dealer 2–3 often improves; hitting 12 risks busting on tens, but standing loses more EV vs weak unfinished dealer hands—except vs 4–6 where dealer bust rates peak.",
    "dealer-bust": "Dealer upcards 4, 5, and 6 are the richest bust zones. Basic strategy stands on stiff totals (12–16) against them and presses advantage with doubles and splits.",
    "soft-double": "Soft hands cannot bust on one hit. Doubling A,2–A,7 vs weak dealer cards extracts maximum EV from that free safety net.",
    "surrender": "Late surrender on 15 vs 10 and 16 vs 9/10/A dumps the worst EV hands for half a bet—mathematically cleaner than playing them out.",
    "never-split-tens": "20 is already a powerhouse. Splitting tens invents two mediocre hands and gifts the house extra EV.",
    "always-split-aces": "Each Ace becomes its own soft-hand seed. Standing on soft 12 (A+A) is catastrophic compared with two chances at 21.",
    "pair-eights": "16 is the worst total in blackjack. Splitting eights transforms a losing situation into two recoverable starting hands.",
    "house-edge": "Perfect basic strategy vs 2-deck S17 typically cuts the house edge to roughly 0.2–0.4% depending on penetration, DAS, and surrender rules.",
  };

  function explain(scenario) {
    const { hand, result, dealer } = scenario;
    const bits = [];
    bits.push(`With ${hand.label} vs dealer ${result.dealer}, basic strategy says ${result.meta.label}.`);
    if (hand.type === "pair" && hand.key === "8,8") bits.push(WHY["pair-eights"]);
    else if (hand.type === "pair" && hand.key === "A,A") bits.push(WHY["always-split-aces"]);
    else if (hand.type === "pair" && hand.key === "10,10") bits.push(WHY["never-split-tens"]);
    else if (result.action === "R") bits.push(WHY.surrender);
    else if (result.action === "D" || result.action === "DS") bits.push(WHY["soft-double"]);
    else if (["4", "5", "6"].includes(result.dealer) && hand.type === "hard" && Number(hand.key) >= 12 && Number(hand.key) <= 16) {
      bits.push(WHY["dealer-bust"]);
    } else if (hand.type === "hard" && hand.key === "12") {
      bits.push(WHY["hard-12-2"]);
    } else {
      bits.push("Play the chart, not hunches—EV tables already priced every combination.");
    }
    return bits.join(" ");
  }

  return {
    DEALER,
    HARD,
    SOFT,
    PAIRS,
    ACTION_META,
    RANKS,
    SUITS,
    lookup,
    classifyHand,
    handTotal,
    randomCard,
    randomScenario,
    explain,
    cardValue,
    normalizeRank,
    WHY,
  };
})();
