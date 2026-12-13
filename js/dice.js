/* ===== dice.js — lanceur de dés avec parseur de notation ===== */
"use strict";

const Dice = (() => {
  function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  /* Parse "2d6+3", "1d20", "4d8-2", "d100", "4d6kh3", "2d20kl1", "4d6dh1", "4d6dl1"
     -> { total, detail, parts, crit, fumble } */
  function roll(notation) {
    const clean = String(notation || "").replace(/\s+/g, "").toLowerCase();
    if (!clean) return { total: 0, detail: "", parts: [] };
    let total = 0;
    const parts = [];
    let detail = "";
    let crit = false;
    let fumble = false;

    // Tokens: split by +/- keeping signs
    const tokens = clean.match(/[+-]?[^+-]+/g) || [];
    for (const tok of tokens) {
      let t = tok;
      let sign = 1;
      if (t.startsWith("+")) t = t.slice(1);
      else if (t.startsWith("-")) { sign = -1; t = t.slice(1); }
      const m = t.match(/^(\d*)d(\d+)(?:(kh|kl|dh|dl)(\d+))?$/);
      if (m) {
        const count = Math.max(1, Math.min(100, parseInt(m[1] || "1", 10)));
        const sides = parseInt(m[2], 10);
        if (sides < 2 || sides > 1000) continue;
        const mode = m[3] || null;
        let keepCount = count;
        if (mode === "kh" || mode === "kl") {
          /* khN/klN : N = nombre de dés à GARDER */
          keepCount = Math.max(1, Math.min(count, parseInt(m[4] || "1", 10)));
        } else if (mode === "dh" || mode === "dl") {
          /* dhN/dlN : N = nombre de dés à JETER */
          const dropN = Math.max(1, Math.min(count - 1, parseInt(m[4] || "1", 10)));
          keepCount = count - dropN;
        }
        const rolls = [];
        for (let i = 0; i < count; i++) rolls.push(rollDie(sides));
        /* Indices triés : kh/dl gardent les meilleurs, kl/dh gardent les pires */
        const idx = rolls.map((_, i) => i);
        const keepLow = (mode === "kl" || mode === "dh");
        idx.sort((a, b) => keepLow ? rolls[a] - rolls[b] : rolls[b] - rolls[a]);
        const keptIdx = idx.slice(0, keepCount).sort((a, b) => a - b);
        const kept = keptIdx.map(i => rolls[i]);
        const dropped = rolls.filter((_, i) => !keptIdx.includes(i));
        const sum = kept.reduce((a, b) => a + b, 0) * sign;
        total += sum;
        parts.push({ kind: "dice", count, sides, rolls, kept, dropped, mode, sign });
        if (sides === 20) {
          if (kept.includes(20)) crit = true;
          if (kept.includes(1)) fumble = true;
        }
        detail += (detail ? (sign > 0 ? " + " : " − ") : (sign < 0 ? "−" : "")) +
          `[${kept.join(", ")}${dropped.length ? " (" + dropped.join(", ") + " ignorés)" : ""}]`;
      } else {
        const v = parseInt(t, 10);
        if (!isNaN(v)) {
          total += v * sign;
          parts.push({ kind: "mod", value: v * sign });
          detail += (detail ? (sign > 0 ? " + " : " − ") : (sign < 0 ? "−" : "")) + Math.abs(v);
        }
      }
    }
    return { total, detail, parts, crit, fumble };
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
