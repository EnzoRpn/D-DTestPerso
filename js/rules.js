/* ===== rules.js — Le moteur de règles v17 « Les Rouages du Destin » =====
   Logique pure et testable : XP & niveaux, dés de vie, agonie (jets
   contre la mort), épuisement, appels aux dés MJ -> joueurs. */
"use strict";

window.GameRules = (() => {
  /* Seuils d'XP par niveau (table PHB, index 0 = niveau 1) */
  const XP_TABLE = [
    0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
    85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
  ];

  /* Épuisement : 6 niveaux + la mort */
  const EXHAUSTION_LEVELS = [
    "Aucun effet",
    "Désavantage à tous les tests de caractéristique",
    "Vitesse réduite de moitié",
    "Désavantage aux attaques et aux sauvegardes, vitesse réduite de moitié",
    "PV max réduits de moitié",
    "Vitesse réduite à 0",
    "Mort",
  ];

  function abName(key) {
    try {
      if (typeof ABILITIES !== "undefined") {
        const a = ABILITIES.find(x => x.key === key);
        if (a) return a.name;
      }
    } catch (e) {}
    return String(key || "").toUpperCase();
  }

  /* Dé de vie selon la classe (listes de data.js) */
  function hitDieFor(cls) {
    try {
      if (typeof CLASSES_D10 !== "undefined" && CLASSES_D10.includes(cls)) return 10;
      if (typeof CLASSES_D8 !== "undefined" && CLASSES_D8.includes(cls)) return 8;
      if (typeof CLASSES_D6 !== "undefined" && CLASSES_D6.includes(cls)) return 6;
    } catch (e) {}
    return 8;
  }

  function profBonus(pc) {
    return 2 + Math.floor((Math.max(1, pc.level || 1) - 1) / 4);
  }

  /* État XP d'un personnage : palier, progression, montée possible */
  function xpState(pc) {
    const level = Math.min(20, Math.max(1, pc.level || 1));
    const floor = XP_TABLE[level - 1];
    const next = level < 20 ? XP_TABLE[level] : null;
    const xp = Math.max(0, pc.xp || 0);
    const canLevel = next !== null && xp >= next;
    const pct = next ? Math.min(100, Math.round(((xp - floor) / (next - floor)) * 100)) : 100;
    return { level, floor, next, xp, canLevel, pct };
  }

  /* Montée de niveau : PV gagnés (moyenne ou jet de dé de vie) + CON */
  function levelHp(mode, hd, conMod) {
    const base = mode === "roll"
      ? (window.Dice ? Dice.rollDie(hd) : Math.ceil(hd / 2))
      : Math.floor(hd / 2) + 1;
    return Math.max(1, base + (conMod || 0));
  }

  /* Agonie : un jet de d20 contre la mort fait avancer le compte */
  function deathStep(kept, death) {
    const d = Object.assign({ s: 0, f: 0, stable: false }, death || {});
    let msg;
    if (kept === 20) { d.s += 2; msg = "20 naturel ! +2 succès"; }
    else if (kept === 1) { d.f += 2; msg = "1 naturel… +2 échecs"; }
    else if (kept >= 10) { d.s += 1; msg = "succès"; }
    else { d.f += 1; msg = "échec"; }
    d.s = Math.min(3, d.s);
    d.f = Math.min(3, d.f);
    if (d.s >= 3) { d.stable = true; msg += " — stabilisé !"; }
    if (d.f >= 3) msg += " — mort";
    return { s: d.s, f: d.f, stable: d.stable, dead: d.f >= 3, msg };
  }

  /* Dégâts reçus à 0 PV : un échec de plus */
  function damageAtZero(death) {
    const d = Object.assign({ s: 0, f: 0, stable: false }, death || {});
    d.f = Math.min(3, d.f + 1);
    return Object.assign(d, { dead: d.f >= 3 });
  }

  /* Des soins remettent la agonie à zéro */
  function healReset() { return { s: 0, f: 0, stable: false }; }

  /* Appels aux dés MJ -> joueurs : libellé et modificateur du personnage */
  function diceCallLabel(call) {
    if (call.type === "skill") return "Jet de " + (call.skill || "compétence");
    if (call.type === "save") return "Sauvegarde de " + abName(call.ability);
    if (call.type === "initiative") return "Initiative";
    return "Jet de d20";
  }

  function diceCallMods(pc, call) {
    try {
      if (call.type === "skill") {
        const sk = (typeof SKILLS !== "undefined" ? SKILLS.find(s => s.name === call.skill) : null) || { ab: "dex" };
        const prof = !!(pc.skills && pc.skills[call.skill]);
        const mod = Dice.abilityMod(pc.abilities[sk.ab]) + (prof ? profBonus(pc) : 0);
        return { label: diceCallLabel(call), mod };
      }
      if (call.type === "save") {
        return { label: diceCallLabel(call), mod: Dice.abilityMod(pc.abilities[call.ability || "dex"]) };
      }
      if (call.type === "initiative") {
        return { label: "Initiative", mod: Dice.abilityMod(pc.abilities.dex) + (+pc.initMisc || 0) };
      }
    } catch (e) {}
    return { label: diceCallLabel(call), mod: 0 };
  }

  return { XP_TABLE, EXHAUSTION_LEVELS, hitDieFor, profBonus, xpState, levelHp, deathStep, damageAtZero, healReset, diceCallLabel, diceCallMods };
})();
