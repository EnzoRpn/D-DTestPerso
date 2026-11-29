/* ===== dice.js — lanceur de dés avec parseur de notation ===== */
"use strict";

const Dice = (() => {
  function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  /* Parse "2d6+3", "1d20", "4d8-2", "d100" -> { total, detail, parts } */
  function roll(notation) {
    const clean = String(notation || "").replace(/\s+/g, "").toLowerCase();
    if (!clean) return { total: 0, detail: "", parts: [] };
    let total = 0;
    const parts = [];
    let detail = "";
    let sign = 1;
    let num = "";
    let rest = clean;

    // Tokens: split by +/- keeping signs
    const tokens = clean.match(/[+-]?[^+-]+/g) || [];
    for (const tok of tokens) {
      let t = tok;
      sign = 1;
      if (t.startsWith("+")) t = t.slice(1);
      else if (t.startsWith("-")) { sign = -1; t = t.slice(1); }
      const m = t.match(/^(\d*)d(\d+)$/);
      if (m) {
        const count = parseInt(m[1] || "1", 10);
        const sides = parseInt(m[2], 10);
        if (count < 1 || count > 100 || sides < 2 || sides > 1000) continue;
        const rolls = [];
        for (let i = 0; i < count; i++) rolls.push(rollDie(sides));
        const sum = rolls.reduce((a, b) => a + b, 0) * sign;
        total += sum;
        parts.push({ kind: "dice", count, sides, rolls, sign });
        detail += (detail ? (sign > 0 ? " + " : " − ") : (sign < 0 ? "−" : "")) + `[${rolls.join(", ")}]`;
      } else {
        const v = parseInt(t, 10);
        if (!isNaN(v)) {
          total += v * sign;
          parts.push({ kind: "mod", value: v * sign });
          detail += (detail ? (sign > 0 ? " + " : " − ") : (sign < 0 ? "−" : "")) + Math.abs(v);
        }
      }
    }
    return { total, detail, parts };
  }

  /* Jet de d20 avec avantage/désavantage */
  function d20(mode) {
    const a = rollDie(20);
    if (mode === "avantage" || mode === "desavantage") {
      const b = rollDie(20);
      const kept = mode === "avantage" ? Math.max(a, b) : Math.min(a, b);
      return { kept, dropped: mode === "avantage" ? Math.min(a, b) : Math.max(a, b), rolls: [a, b] };
    }
    return { kept: a, dropped: null, rolls: [a] };
  }

  function abilityMod(score) {
    return Math.floor((Number(score || 10) - 10) / 2);
  }

  function fmtMod(m) { return m >= 0 ? `+${m}` : `${m}`; }

  return { roll, rollDie, d20, abilityMod, fmtMod };
})();
