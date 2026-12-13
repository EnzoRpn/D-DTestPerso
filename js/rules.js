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

  /* ===== v18 — Conditions officielles : effets mécaniques ===== */
  const CONDITION_EFFECTS = {
    "À terre": { attackDis: true, attacksAgainstAdv: true, dexSaveDis: true, speedMul: 0 },
    "Aveuglé": { attackDis: true, attacksAgainstAdv: true },
    "Charmé": {},
    "Effrayé": { attackDis: true, checkDis: true },
    "Étourdi": { attackDis: true, saveDis: true, incap: true },
    "Inconscient": { attackDis: true, attacksAgainstAdv: true, dexSaveDis: true, incap: true },
    "Invisible": { attackAdv: true, attacksAgainstDis: true },
    "Paralysé": { attacksAgainstAdv: true, incap: true, speedMul: 0 },
    "Pétrifié": { attacksAgainstAdv: true, incap: true, speedMul: 0 },
    "Poisonné": { attackDis: true, checkDis: true },
    "Retranché": { dexSaveAdv: true },
    "Sourd": {},
    "Entravé": { attackDis: true, dexSaveDis: true, speedMul: 0 },
  };

  function condFx(conds) {
    const fx = { attack: null, attacksAgainst: null, dexSave: null, speedMul: 1, incap: false, checkDis: false, saveDis: false };
    (conds || []).forEach(c => {
      const e = CONDITION_EFFECTS[c];
      if (!e) return;
      if (e.attackAdv) fx.attack = "adv";
      else if (e.attackDis && fx.attack !== "adv") fx.attack = "dis";
      if (e.attacksAgainstAdv) fx.attacksAgainst = "adv";
      else if (e.attacksAgainstDis && fx.attacksAgainst !== "adv") fx.attacksAgainst = "dis";
      if (e.dexSaveAdv) fx.dexSave = "adv";
      else if (e.dexSaveDis && fx.dexSave !== "adv") fx.dexSave = "dis";
      if (e.speedMul != null) fx.speedMul = Math.min(fx.speedMul, e.speedMul);
      if (e.incap) fx.incap = true;
      if (e.checkDis) fx.checkDis = true;
      if (e.saveDis) fx.saveDis = true;
    });
    if (fx.incap) { fx.attack = "dis"; fx.saveDis = true; }
    return fx;
  }

  /* ===== v18 — Lancement de sorts : analyse des sorts SRD ===== */
  /* Déduit la mécanique depuis la description française (x) et la durée (d). */
  function parseSpell(desc, duration) {
    const x = String(desc || "");
    const dm = x.match(/(\d+d\d+(?:\s*[+\-]\s*\d+)?)/i);
    const dice = dm ? dm[1].replace(/\s+/g, "") : null;
    const sm = x.match(/sauvegarde de (FOR|DEX|CON|INT|SAG|CHA)/i);
    const saveAb = sm ? sm[1].toLowerCase() : null;
    const isAttack = /attaque (au contact|à distance|magique)/i.test(x);
    const heal = !!dice && /(points de vie|PV actuels|soigne|récupère)/i.test(x) && !/dégâts/i.test(x.split(dm ? dm[0] : "\u0000")[0] || "");
    const concentration = /concentration/i.test(String(duration || "") + " " + x);
    let kind = "support";
    if (saveAb) kind = "save";
    else if (isAttack) kind = "attack";
    else if (dice && heal) kind = "heal";
    else if (dice) kind = "auto";
    return { kind, dice, saveAb, heal, concentration };
  }

  /* Modificateur d'incantation : la meilleure caractéristique magique (INT/SAG/CHA) */
  function spellAbilityMod(pc) {
    const d = typeof Dice !== "undefined" ? Dice : (window.Dice || null);
    const mods = ["int", "sag", "cha"].map(k => (d ? d.abilityMod((pc.abilities || {})[k]) : 0));
    return Math.max.apply(null, mods.concat([0]));
  }
  function spellAttackBonus(pc) { return spellAbilityMod(pc) + profBonus(pc); }
  function spellSaveDC(pc) { return 8 + profBonus(pc) + spellAbilityMod(pc); }

  /* Appels aux dés MJ -> joueurs : libellé et modificateur du personnage */
  function diceCallLabel(call) {
    if (call.type === "skill") return "Jet de " + (call.skill || "compétence");
    if (call.type === "save") return "Sauvegarde de " + abName(call.ability);
    if (call.type === "initiative") return "Initiative";
    return "Jet de d20";
  }

  function diceCallMods(pc, call) {
    const base = diceCallModsBase(pc, call);
    const fx = condFx(pc.conditions || []);
    let forced = null;
    if (call.type === "save" && call.ability === "dex") forced = fx.dexSave;
    else if (call.type === "initiative") forced = fx.saveDis ? "dis" : null;
    else if (call.type === "save" || call.type === "skill" || call.type === "d20") forced = (fx.saveDis || fx.checkDis) ? "dis" : null;
    if (forced === "dis" && base.mode !== "avantage") base.mode = "desavantage";
    else if (forced === "adv") base.mode = "avantage";
    else base.mode = base.mode || (call.mode || "normal");
    return base;
  }

  function diceCallModsBase(pc, call) {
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

  return { XP_TABLE, EXHAUSTION_LEVELS, hitDieFor, profBonus, xpState, levelHp, deathStep, damageAtZero, healReset, diceCallLabel, diceCallMods, CONDITION_EFFECTS, condFx, parseSpell, spellAbilityMod, spellAttackBonus, spellSaveDC };
})();
