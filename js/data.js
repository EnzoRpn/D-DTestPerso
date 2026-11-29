/* ===== data.js — données SRD 5.1 en français + constantes ===== */
"use strict";

const ABILITIES = [
  { key: "for", name: "Force", short: "FOR" },
  { key: "dex", name: "Dextérité", short: "DEX" },
  { key: "con", name: "Constitution", short: "CON" },
  { key: "int", name: "Intelligence", short: "INT" },
  { key: "sag", name: "Sagesse", short: "SAG" },
  { key: "cha", name: "Charisme", short: "CHA" },
];

const SKILLS = [
  { name: "Acrobaties", ab: "dex" },
  { name: "Arcanes", ab: "int" },
  { name: "Athlétisme", ab: "for" },
  { name: "Discrétion", ab: "dex" },
  { name: "Dressage", ab: "sag" },
  { name: "Escamotage", ab: "dex" },
  { name: "Histoire", ab: "int" },
  { name: "Intimidation", ab: "cha" },
  { name: "Intuition", ab: "sag" },
  { name: "Investigation", ab: "int" },
  { name: "Médecine", ab: "sag" },
  { name: "Nature", ab: "int" },
  { name: "Perception", ab: "sag" },
  { name: "Persuasion", ab: "cha" },
  { name: "Religion", ab: "int" },
  { name: "Représentation", ab: "cha" },
  { name: "Survie", ab: "sag" },
  { name: "Tromperie", ab: "cha" },
];

const CONDITIONS = [
  "À terre", "Aveuglé", "Charmé", "Effrayé", "Étourdi", "Inconscient",
  "Invisible", "Paralysé", "Pétrifié", "Poisonné", "Retranché", "Sourd", "Entravé",
];

const CLASSES = [
  "Barbare", "Barde", "Druide", "Ensorceleur", "Guerrier", "Invocateur",
  "Magicien", "Moine", "Paladin", "Rôdeur", "Roublard", "Occultiste", "Clerc",
];

const RACES = [
  "Humain", "Elfe", "Nain", "Halfelin", "Drakéide", "Gnome", "Demi-elfe",
  "Demi-orc", "Tieffelin", "Orc", "Aarakocra", "Goliath", "Tabaxi",
];

const CLASSES_D10 = ["Barbare", "Guerrier", "Paladin", "Rôdeur"];
const CLASSES_D8 = ["Barde", "Druide", "Moine", "Roublard", "Occultiste", "Clerc"];
const CLASSES_D6 = ["Ensorceleur", "Magicien"];

const ICONS = [
  "👹", "👺", "🧟", "🧟‍♀️", "💀", "🕷️", "🐍", "🐺", "🐻", "🐗", "🦂", "🦇",
  "🐉", "🐲", "🧙", "🧝", "🧛", "👻", "🦑", "🐙", "🪓", "🗡️", "🛡️", "🗿",
  "🧌", "👿", "🦅", "🐴", "🦎", "🔥", "☠️", "🏰",
];

const TERRAIN_TYPES = {
  wall: { name: "Mur", color: "#5a4a38", solid: true },
  water: { name: "Eau", color: "#2c5a7a" },
  difficult: { name: "Terrain difficile", color: "#6b5a2c" },
  door: { name: "Porte", color: "#7a4a22" },
  pit: { name: "Fosse", color: "#100c0a" },
  lava: { name: "Lave", color: "#a03010" },
};

const CONDITIONS_COLORS = {
  "À terre": "#a8842c", "Poisonné": "#4f8a4a", "Inconscient": "#888",
};

/* Bestiaire de départ inspiré du SRD 5.1 (noms français) */
const PRESET_MONSTERS = [
  {
    id: "m-gobelin", name: "Gobelin", cr: "1/4", xp: 50, hp: 7, hitDice: "2d6", ac: 15, speed: "9 m",
    type: "Humanoïde (gobelin)", size: "P", icon: "👺", color: "#7a8f3a",
    abilities: { for: 8, dex: 14, con: 10, int: 10, sag: 8, cha: 8 },
    attacks: [
      { name: "Scimitarre", bonus: "+4", damage: "1d6+2", dmgType: "tranchant" },
      { name: "Arc court", bonus: "+4", damage: "1d6+2", dmgType: "perforant", range: "24/96 m" },
    ],
    traits: ["Furtif : avantage sur les jets d'attaque contre une créature surprise."],
  },
  {
    id: "m-orc", name: "Orc", cr: "1/2", xp: 100, hp: 15, hitDice: "2d8+6", ac: 13, speed: "9 m",
    type: "Humanoïde (orc)", size: "M", icon: "👹", color: "#5f8a4a",
    abilities: { for: 16, dex: 12, con: 16, int: 7, sag: 11, cha: 10 },
    attacks: [
      { name: "Grelot", bonus: "+5", damage: "1d12+3", dmgType: "tranchant" },
      { name: "Javeline", bonus: "+5", damage: "1d6+3", dmgType: "perforant", range: "9/36 m" },
    ],
    traits: ["Agressif : action bonus, se déplace jusqu'à sa vitesse vers un ennemi."],
  },
  {
    id: "m-kobold", name: "Kobold", cr: "1/8", xp: 25, hp: 5, hitDice: "2d6", ac: 12, speed: "9 m",
    type: "Humanoïde (kobold)", size: "P", icon: "🦎", color: "#9a5a2c",
    abilities: { for: 7, dex: 15, con: 9, int: 8, sag: 7, cha: 8 },
    attacks: [
      { name: "Dague", bonus: "+4", damage: "1d4+2", dmgType: "perforant" },
      { name: "Fronde", bonus: "+4", damage: "1d4+2", dmgType: "contondant", range: "9/36 m" },
    ],
    traits: ["Vulnérabilité à la lumière du soleil."],
  },
  {
    id: "m-squelette", name: "Squelette", cr: "1/4", xp: 50, hp: 13, hitDice: "2d8+4", ac: 13, speed: "9 m",
    type: "Mort-vivant", size: "M", icon: "💀", color: "#c8c2b0",
    abilities: { for: 10, dex: 14, con: 15, int: 6, sag: 8, cha: 5 },
    attacks: [
      { name: "Épée courte", bonus: "+4", damage: "1d6+2", dmgType: "perforant" },
      { name: "Arc long", bonus: "+4", damage: "1d8+2", dmgType: "perforant", range: "45/180 m" },
    ],
    traits: ["Vulnérable aux masses d'armes (contondant).", "Immunité poison, épuisement."],
  },
  {
    id: "m-zombie", name: "Zombie", cr: "1/4", xp: 50, hp: 22, hitDice: "3d8+9", ac: 8, speed: "6 m",
    type: "Mort-vivant", size: "M", icon: "🧟", color: "#6a8a5a",
    abilities: { for: 13, dex: 6, con: 16, int: 3, sag: 6, cha: 5 },
    attacks: [
      { name: "Coup de poing", bonus: "+3", damage: "1d6+1", dmgType: "contondant" },
    ],
    traits: ["Ténacité immonde : jet de sauvegarde CON DD 5 pour rester à 1 PV."],
  },
  {
    id: "m-loup", name: "Loup", cr: "1/4", xp: 50, hp: 11, hitDice: "2d8+2", ac: 13, speed: "12 m",
    type: "Bête", size: "M", icon: "🐺", color: "#8a8a8a",
    abilities: { for: 12, dex: 15, con: 12, int: 3, sag: 12, cha: 6 },
    attacks: [
      { name: "Morsure", bonus: "+4", damage: "2d4+2", dmgType: "perforant", note: "DD 11 FOR ou à terre" },
    ],
    traits: ["Meute : avantage contre une créature à terre."],
  },
  {
    id: "m-ogre", name: "Ogre", cr: "2", xp: 450, hp: 59, hitDice: "7d10+21", ac: 11, speed: "12 m",
    type: "Géant", size: "G", icon: "🧌", color: "#a07a3a",
    abilities: { for: 19, dex: 8, con: 16, int: 5, sag: 7, cha: 7 },
    attacks: [
      { name: "Massue", bonus: "+6", damage: "2d8+4", dmgType: "contondant" },
      { name: "Javeline", bonus: "+6", damage: "2d6+4", dmgType: "perforant", range: "9/36 m" },
    ],
    traits: [],
  },
  {
    id: "m-troll", name: "Troll", cr: "5", xp: 1800, hp: 84, hitDice: "8d10+40", ac: 13, speed: "9 m",
    type: "Géant", size: "G", icon: "👹", color: "#4a8a5a",
    abilities: { for: 18, dex: 13, con: 20, int: 7, sag: 9, cha: 7 },
    attacks: [
      { name: "Morsure", bonus: "+7", damage: "1d6+4", dmgType: "perforant" },
      { name: "Griffes", bonus: "+7", damage: "2d6+4", dmgType: "tranchant" },
    ],
    traits: ["Régénération : 10 PV par tour (sauf feu ou acide)."],
  },
  {
    id: "m-liche", name: "Liche (ancêtre)", cr: "21", xp: 33000, hp: 135, hitDice: "18d8+54", ac: 17, speed: "9 m",
    type: "Mort-vivant", size: "M", icon: "☠️", color: "#7d5ba6",
    abilities: { for: 11, dex: 16, con: 16, int: 20, sag: 14, cha: 16 },
    attacks: [
      { name: "Attaques paralysantes", bonus: "+10", damage: "3d8", dmgType: "nécrotique" },
    ],
    traits: ["Jet de sauvegarde légendaire", "Recharge : paralyse à portée."],
  },
  {
    id: "m-dragon-jeune", name: "Dragon rouge (jeune)", cr: "10", xp: 5900, hp: 178, hitDice: "17d10+85", ac: 18, speed: "12 m, vol 24 m",
    type: "Dragon", size: "G", icon: "🐉", color: "#a02020",
    abilities: { for: 23, dex: 10, con: 21, int: 14, sag: 11, cha: 19 },
    attacks: [
      { name: "Morsure", bonus: "+10", damage: "2d10+6", dmgType: "perforant" },
      { name: "Souffle de feu (Recharge 5-6)", bonus: "", damage: "16d6", dmgType: "feu", note: "DD 17 DEX, demi-dégâts" },
    ],
    traits: ["Immunité feu", "Vision dans le noir 18 m"],
  },
  {
    id: "m-araignee", name: "Araignée géante", cr: "1", xp: 200, hp: 26, hitDice: "4d10+4", ac: 14, speed: "9 m, escalade 9 m",
    type: "Bête", size: "G", icon: "🕷️", color: "#3a3a4a",
    abilities: { for: 14, dex: 16, con: 12, int: 2, sag: 11, cha: 4 },
    attacks: [
      { name: "Morsure", bonus: "+5", damage: "1d8+3", dmgType: "perforant", note: "DD 11 CON ou 2d8 poison" },
      { name: "Toile", bonus: "+5", damage: "", dmgType: "", note: "Entravé (évasion DD 12)" },
    ],
    traits: ["Sens des vibrations", "Toiles d'araignée = terrain difficile"],
  },
  {
    id: "m-mimique", name: "Mimique", cr: "2", xp: 450, hp: 58, hitDice: "9d8+18", ac: 12, speed: "4,5 m",
    type: "Aberration", size: "M", icon: "🪤", color: "#8a6a3a",
    abilities: { for: 17, dex: 12, con: 15, int: 5, sag: 13, cha: 8 },
    attacks: [
      { name: "Pseudopode", bonus: "+5", damage: "1d8+3", dmgType: "contondant", note: "Colle : DD 13 FOR" },
    ],
    traits: ["Immobile : ressemble à un objet", "Adhésif"],
  },
  {
    id: "m-bandit", name: "Bandit", cr: "1/8", xp: 25, hp: 11, hitDice: "2d8+2", ac: 12, speed: "9 m",
    type: "Humanoïde", size: "M", icon: "🗡️", color: "#8a5a2c",
    abilities: { for: 11, dex: 12, con: 12, int: 10, sag: 10, cha: 10 },
    attacks: [
      { name: "Scimitarre", bonus: "+3", damage: "1d6+1", dmgType: "tranchant" },
      { name: "Arbalète légère", bonus: "+3", damage: "1d8+1", dmgType: "perforant", range: "24/96 m" },
    ],
    traits: ["Camouflage : Discrétion +2 en terrain sauvage"],
  },
  {
    id: "m-clerc-ogre", name: "Prêtre gobelin", cr: "1", xp: 200, hp: 22, hitDice: "5d8", ac: 13, speed: "9 m",
    type: "Humanoïde (gobelin)", size: "P", icon: "🧙", color: "#8a3a6a",
    abilities: { for: 10, dex: 14, con: 10, int: 10, sag: 14, cha: 12 },
    attacks: [
      { name: "Bâton", bonus: "+2", damage: "1d6", dmgType: "contondant" },
      { name: "Étincelle (trait de feu)", bonus: "+4", damage: "1d10", dmgType: "feu", range: "36 m" },
    ],
    traits: ["Sorts de clerc (DD 12) : soins, guide divin"],
  },
  {
    id: "m-golem", name: "Golem de pierre", cr: "7", xp: 2900, hp: 178, hitDice: "19d10+76", ac: 17, speed: "9 m",
    type: "Construction", size: "G", icon: "🗿", color: "#7a7a6a",
    abilities: { for: 22, dex: 9, con: 18, int: 3, sag: 11, cha: 3 },
    attacks: [
      { name: "Frappe", bonus: "+10", damage: "3d8+6", dmgType: "contondant" },
    ],
    traits: ["Immunité poison, épuisement, charmé", "Hâte (Recharge 5-6)"],
  },
];

/* Spells (liste courte SRD) */
const PRESET_SPELLS = [
  { name: "Trait de feu", level: 0, school: "Évocation", note: "1d10 feu, portée 36 m" },
  { name: "Main du mage", level: 0, school: "Conjuration", note: "Portée 9 m" },
  { name: "Soin mineur", level: 1, school: "Évocation", note: "1d8+mod. SAG" },
  { name: "Bouclier de la foi", level: 1, school: "Abjuration", note: "CA +2, concentration" },
  { name: "Sommeil", level: 1, school: "Enchantement", note: "5d8 PV de créatures" },
  { name: "Invisibilité", level: 2, school: "Illusion", note: "1 heure, concentration" },
  { name: "Boule de feu", level: 3, school: "Évocation", note: "8d6 feu, DD sauvegarde DEX" },
  { name: "Éclair", level: 3, school: "Évocation", note: "8d6 foudre, ligne de 30 m" },
  { name: "Vol", level: 3, school: "Transmutation", note: "10 min, concentration" },
  { name: "Animation des morts", level: 3, school: "Nécromancie", note: "1 cadavre/squelette" },
  { name: "Passage dimensionnel", level: 4, school: "Conjuration", note: "Téléportation 15 m" },
  { name: "Résurrection", level: 5, school: "Nécromancie", note: "Retour à la vie" },
];
