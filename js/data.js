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

/* Abréviations d'états affichées sur les jetons (infobulle = nom complet) */
const COND_SHORT = {
  "À terre": "⬇", "Aveuglé": "⚫", "Charmé": "❤", "Effrayé": "⚡",
  "Étourdi": "🌟", "Inconscient": "💤", "Invisible": "👻", "Paralysé": "❄",
  "Pétrifié": "🗻", "Poisonné": "☠", "Retranché": "🛡", "Sourd": "🙉", "Entravé": "⚓",
};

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
  arbre: { name: "Arbre", color: "#2e5c2a", solid: true },
  rocher: { name: "Rocher", color: "#6f6a60", solid: true },
  escaliers: { name: "Escaliers", color: "#4a4034" },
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
  {
    id: "m-cultiste", name: "Cultiste", cr: "1/8", xp: 25, hp: 9, hitDice: "2d8", ac: 12, speed: "9 m",
    type: "Humanoïde (humain)", size: "M", icon: "🕯️", color: "#8a3a5a",
    abilities: { for: 11, dex: 12, con: 10, int: 10, sag: 10, cha: 13 },
    attacks: [
      { name: "Dague", bonus: "+3", damage: "1d4+1", dmgType: "perforant" }
    ],
    traits: ["Dévot fanatique", "Aveuglé par la foi : avantage contre la peur"],
  },
  {
    id: "m-acolyte", name: "Acolyte", cr: "1/4", xp: 50, hp: 9, hitDice: "2d8", ac: 12, speed: "9 m",
    type: "Humanoïde (humain)", size: "M", icon: "📖", color: "#a08a3a",
    abilities: { for: 10, dex: 10, con: 10, int: 10, sag: 14, cha: 11 },
    attacks: [
      { name: "Massue", bonus: "+2", damage: "1d6", dmgType: "contondant" }
    ],
    traits: ["Incantation (DD 11) : thaumaturgie, soin des blessures (1d8+2), blessure inférieure", "Relie les blessures des fidèles"],
  },
  {
    id: "m-mercenaire", name: "Mercenaire archer", cr: "1/2", xp: 100, hp: 16, hitDice: "3d8+3", ac: 14, speed: "9 m",
    type: "Humanoïde (humain)", size: "M", icon: "🏹", color: "#6a7a5a",
    abilities: { for: 11, dex: 13, con: 12, int: 10, sag: 10, cha: 10 },
    attacks: [
      { name: "Arbalète légère", bonus: "+3", damage: "1d8+1", dmgType: "perforant", note: "portée 24 m" },
      { name: "Dague", bonus: "+1", damage: "1d4", dmgType: "perforant" }
    ],
    traits: ["Perce-armure : ignore la couverture", "Loyauté achetée"],
  },
  {
    id: "m-berserker", name: "Berserker", cr: "2", xp: 450, hp: 67, hitDice: "9d10+18", ac: 13, speed: "9 m",
    type: "Humanoïde (humain)", size: "M", icon: "🪓", color: "#8a4a2a",
    abilities: { for: 16, dex: 12, con: 17, int: 9, sag: 11, cha: 9 },
    attacks: [
      { name: "Hache à deux mains", bonus: "+5", damage: "1d12+3", dmgType: "tranchant" }
    ],
    traits: ["Fureur : dégâts contondants/tranchants/perforants réduits de moitié", "Furie irrépressible"],
  },
  {
    id: "m-chevalier", name: "Chevalier", cr: "3", xp: 700, hp: 52, hitDice: "8d10+8", ac: 18, speed: "9 m",
    type: "Humanoïde (humain)", size: "M", icon: "🛡️", color: "#4a5a8a",
    abilities: { for: 16, dex: 11, con: 14, int: 11, sag: 11, cha: 15 },
    attacks: [
      { name: "Épée longue", bonus: "+5", damage: "1d8+3", dmgType: "tranchant" },
      { name: "Attaque suprême (2 attaques)", bonus: "+5", damage: "2d8+3", dmgType: "tranchant" }
    ],
    traits: ["Parade : +3 CA contre une attaque", "Brave : avantage contre la peur"],
  },
  {
    id: "m-hobgobelin", name: "Hobgobelin", cr: "1/2", xp: 100, hp: 11, hitDice: "2d8+2", ac: 18, speed: "9 m",
    type: "Humanoïde (gobelin)", size: "M", icon: "👺", color: "#a04a2a",
    abilities: { for: 13, dex: 12, con: 12, int: 10, sag: 10, cha: 9 },
    attacks: [
      { name: "Épée longue", bonus: "+3", damage: "1d8+1", dmgType: "tranchant" },
      { name: "Arc long", bonus: "+3", damage: "1d8+1", dmgType: "perforant", note: "portée 45 m" }
    ],
    traits: ["Esprit de légion : +2 CA aux alliés adjacents", "Discipline militaire"],
  },
  {
    id: "m-bugbear", name: "Bugbear", cr: "1", xp: 200, hp: 27, hitDice: "5d8+5", ac: 16, speed: "9 m",
    type: "Humanoïde (gobelin)", size: "M", icon: "👹", color: "#6a5a2a",
    abilities: { for: 15, dex: 14, con: 13, int: 8, sag: 11, cha: 8 },
    attacks: [
      { name: "Gourdin", bonus: "+4", damage: "2d8+2", dmgType: "contondant", note: "surprise : +2d6" },
      { name: "Griffes", bonus: "+4", damage: "2d6+2", dmgType: "tranchant" }
    ],
    traits: ["Embuscade surprenante", "Corpuel : portée +1,5 m"],
  },
  {
    id: "m-gnoll", name: "Gnoll", cr: "1/2", xp: 100, hp: 22, hitDice: "5d8", ac: 15, speed: "9 m",
    type: "Humanoïde (gnoll)", size: "M", icon: "🐕", color: "#8a7a3a",
    abilities: { for: 14, dex: 12, con: 11, int: 6, sag: 10, cha: 7 },
    attacks: [
      { name: "Lance", bonus: "+4", damage: "1d6+2", dmgType: "perforant" },
      { name: "Morsure", bonus: "+4", damage: "1d4+2", dmgType: "perforant" }
    ],
    traits: ["Fureur dévorante quand un ennemi tombe à 0 PV", "Meute hurlante"],
  },
  {
    id: "m-drow", name: "Drow", cr: "1/4", xp: 50, hp: 13, hitDice: "3d8", ac: 15, speed: "9 m",
    type: "Humanoïde (elfe)", size: "M", icon: "🗡️", color: "#5a3a6a",
    abilities: { for: 10, dex: 14, con: 10, int: 11, sag: 12, cha: 12 },
    attacks: [
      { name: "Rapier", bonus: "+3", damage: "1d8+2", dmgType: "perforant" },
      { name: "Arbalète de main", bonus: "+4", damage: "1d6+2", dmgType: "perforant", note: "portée 9 m" }
    ],
    traits: ["Vision dans le noir 36 m", "Sensibilité à la lumière du soleil", "Magie innée : lumières dansantes"],
  },
  {
    id: "m-duergar", name: "Duergar", cr: "1", xp: 200, hp: 26, hitDice: "4d8+8", ac: 16, speed: "7,5 m",
    type: "Humanoïde (nain)", size: "M", icon: "⛏️", color: "#7a6a5a",
    abilities: { for: 14, dex: 11, con: 14, int: 11, sag: 10, cha: 9 },
    attacks: [
      { name: "Guerre", bonus: "+4", damage: "1d8+2", dmgType: "tranchant" },
      { name: "Javelot", bonus: "+4", damage: "1d6+2", dmgType: "perforant", note: "portée 9 m" }
    ],
    traits: ["Agrandissement (1/jour)", "Invisibilité (1/jour)", "Avantage contre les sorts et poison"],
  },
  {
    id: "m-troglodyte", name: "Troglodyte", cr: "1/2", xp: 100, hp: 13, hitDice: "3d8", ac: 14, speed: "9 m",
    type: "Humanoïde (troglodyte)", size: "M", icon: "🧌", color: "#5a7a4a",
    abilities: { for: 14, dex: 10, con: 14, int: 6, sag: 10, cha: 6 },
    attacks: [
      { name: "Griffes", bonus: "+2", damage: "1d4+2", dmgType: "tranchant" },
      { name: "Croc", bonus: "+2", damage: "1d6+2", dmgType: "perforant" }
    ],
    traits: ["Puanteur dégouttante : CON DD 12 ou 1 min de poison", "Camouflage dans les cavernes"],
  },
  {
    id: "m-sahuagin", name: "Sahuagin", cr: "1/2", xp: 100, hp: 22, hitDice: "5d8", ac: 12, speed: "9 m, natation 12 m",
    type: "Humanoïde (sahuagin)", size: "M", icon: "🦈", color: "#2a5a6a",
    abilities: { for: 13, dex: 11, con: 12, int: 12, sag: 13, cha: 9 },
    attacks: [
      { name: "Morsure", bonus: "+3", damage: "1d6+1", dmgType: "perforant" },
      { name: "Griffes", bonus: "+3", damage: "1d4+1", dmgType: "tranchant" }
    ],
    traits: ["Bond prédateur contre une créature à 0 PV", "Frénésie de sang en meute", "Ne respire pas hors de l'eau"],
  },
  {
    id: "m-azer", name: "Azer", cr: "2", xp: 450, hp: 39, hitDice: "6d8+12", ac: 17, speed: "9 m",
    type: "Élémentaire", size: "M", icon: "🔥", color: "#a05a2a",
    abilities: { for: 17, dex: 12, con: 15, int: 12, sag: 13, cha: 10 },
    attacks: [
      { name: "Guerre de forge", bonus: "+4", damage: "1d8+3", dmgType: "tranchant" }
    ],
    traits: ["Corps ardent : 1d4 feu à la saisie", "Immunité feu", "Faiblesse au froid"],
  },
  {
    id: "m-gargouille", name: "Gargouille", cr: "2", xp: 450, hp: 52, hitDice: "7d8+21", ac: 15, speed: "9 m, vol 18 m",
    type: "Élémentaire", size: "M", icon: "🗿", color: "#6a6a5a",
    abilities: { for: 15, dex: 11, con: 16, int: 6, sag: 11, cha: 8 },
    attacks: [
      { name: "Griffes", bonus: "+4", damage: "1d6+2", dmgType: "tranchant", note: "deux griffes par attaque" }
    ],
    traits: ["Apparence statuaire : immobile = indétectable", "Résistance acide, non-magique"],
  },
  {
    id: "m-goule", name: "Goule", cr: "1", xp: 200, hp: 22, hitDice: "5d8", ac: 12, speed: "9 m",
    type: "Mort-vivant", size: "M", icon: "🧟", color: "#5a6a3a",
    abilities: { for: 13, dex: 15, con: 10, int: 7, sag: 10, cha: 6 },
    attacks: [
      { name: "Griffes", bonus: "+2", damage: "2d4+2", dmgType: "tranchant" },
      { name: "Morsure", bonus: "+2", damage: "2d6+2", dmgType: "perforant", note: "humanoïde : paralysie 1 min, CON DD 10" }
    ],
    traits: ["Toucher paralysant (elfes immunisés)", "Affamé de chair"],
  },
  {
    id: "m-ghast", name: "Ghast", cr: "2", xp: 450, hp: 36, hitDice: "8d8", ac: 13, speed: "9 m",
    type: "Mort-vivant", size: "M", icon: "🫧", color: "#4a5a2a",
    abilities: { for: 16, dex: 17, con: 10, int: 11, sag: 10, cha: 8 },
    attacks: [
      { name: "Griffes", bonus: "+4", damage: "2d6+3", dmgType: "tranchant" },
      { name: "Morsure", bonus: "+3", damage: "2d8+3", dmgType: "perforant", note: "paralysie 1 min, CON DD 13" }
    ],
    traits: ["Nuage nauséabond : CON DD 10 ou 1 min de poison", "Toucher paralysant", "Résistance nécrifique"],
  },
  {
    id: "m-momie", name: "Momie", cr: "3", xp: 700, hp: 58, hitDice: "9d8+18", ac: 11, speed: "6 m",
    type: "Mort-vivant", size: "M", icon: "🏺", color: "#a08a5a",
    abilities: { for: 16, dex: 8, con: 16, int: 6, sag: 10, cha: 12 },
    attacks: [
      { name: "Poing momifié", bonus: "+5", damage: "2d8+3", dmgType: "contondant", note: "maladie momie : CON DD 12" }
    ],
    traits: ["Malédiction de la momie", "Vulnérabilité au feu", "Terreur momifiée : WIS DD 12 ou paralisé"],
  },
  {
    id: "m-spectre", name: "Spectre", cr: "1", xp: 200, hp: 22, hitDice: "5d8", ac: 12, speed: "vol 12 m (planure)",
    type: "Mort-vivant", size: "M", icon: "👻", color: "#3a3a5a",
    abilities: { for: 1, dex: 14, con: 11, int: 13, sag: 12, cha: 15 },
    attacks: [
      { name: "Toucher délabrant", bonus: "+4", damage: "1d6+2", dmgType: "nécrotique", note: "PV max réduits d'autant" }
    ],
    traits: ["Incorporel : résistance à tout non-magique", "Vol stationnaire", "Sans corps : ne peut pas porter d'objets"],
  },
  {
    id: "m-wight", name: "Spectre avide", cr: "3", xp: 700, hp: 45, hitDice: "9d8+9", ac: 14, speed: "9 m",
    type: "Mort-vivant", size: "M", icon: "🧛", color: "#2a2a4a",
    abilities: { for: 15, dex: 14, con: 16, int: 10, sag: 13, cha: 15 },
    attacks: [
      { name: "Toucher glacial", bonus: "+4", damage: "3d6+2", dmgType: "nécrotique", note: "PV max réduits d'autant" },
      { name: "Épée longue", bonus: "+4", damage: "1d8+2", dmgType: "tranchant" }
    ],
    traits: ["Drain de vie par le toucher", "Animation des morts (3/jour)", "Résistance à tout non-magique"],
  },
  {
    id: "m-ombre", name: "Ombre", cr: "1/2", xp: 100, hp: 16, hitDice: "3d8+3", ac: 12, speed: "vol 12 m",
    type: "Mort-vivant", size: "M", icon: "🌑", color: "#2a2a2a",
    abilities: { for: 6, dex: 14, con: 13, int: 6, sag: 10, cha: 8 },
    attacks: [
      { name: "Ombre cachée", bonus: "+4", damage: "2d6+2", dmgType: "nécrotique", note: "FOR réduit de 1d4" }
    ],
    traits: ["Amorphes : passe dans les interstices", "Faiblesse à la lumière", "Se cache dans l'ombre"],
  },
  {
    id: "m-serviteur-vampirique", name: "Serviteur vampirique", cr: "1/2", xp: 100, hp: 15, hitDice: "3d8+2", ac: 11, speed: "9 m",
    type: "Mort-vivant", size: "M", icon: "🦇", color: "#4a2a3a",
    abilities: { for: 13, dex: 12, con: 14, int: 3, sag: 9, cha: 4 },
    attacks: [
      { name: "Morsure", bonus: "+3", damage: "1d6+1", dmgType: "perforant", note: "régénère autant de PV" }
    ],
    traits: ["Asservi à son maître vampire", "Incapacité de l'initiative si son maître meurt", "Régénération par la morsure"],
  },
  {
    id: "m-harpie", name: "Harpie", cr: "1", xp: 200, hp: 38, hitDice: "7d8+7", ac: 11, speed: "12 m, vol 12 m",
    type: "Monstruosité", size: "M", icon: "🦅", color: "#8a6a4a",
    abilities: { for: 12, dex: 13, con: 12, int: 7, sag: 12, cha: 13 },
    attacks: [
      { name: "Griffes", bonus: "+3", damage: "2d4+1", dmgType: "tranchant" }
    ],
    traits: ["Chant charmant : WIS DD 11 ou charmé à tout jamais", "Vol planant", "Affamée de chair humaine"],
  },
  {
    id: "m-manticore", name: "Manticore", cr: "3", xp: 700, hp: 68, hitDice: "8d10+24", ac: 17, speed: "9 m, vol 15 m",
    type: "Monstruosité", size: "G", icon: "🦂", color: "#8a5a3a",
    abilities: { for: 16, dex: 13, con: 17, int: 7, sag: 12, cha: 8 },
    attacks: [
      { name: "Morsure", bonus: "+5", damage: "1d8+3", dmgType: "perforant" },
      { name: "Griffes", bonus: "+5", damage: "2d6+3", dmgType: "tranchant" },
      { name: "Éclats de piquants", bonus: "+5", damage: "1d6+3", dmgType: "perforant", note: "jusqu'à 4 piquants, portée 30 m" }
    ],
    traits: ["Queue à piquants", "Sanguinaire : ne fuit jamais", "Envol brutal"],
  },
  {
    id: "m-minotaure", name: "Minotaure", cr: "3", xp: 700, hp: 76, hitDice: "9d10+27", ac: 14, speed: "12 m",
    type: "Monstruosité", size: "G", icon: "🐂", color: "#7a4a2a",
    abilities: { for: 18, dex: 11, con: 16, int: 6, sag: 16, cha: 9 },
    attacks: [
      { name: "Grands pieds", bonus: "+6", damage: "2d8+4", dmgType: "contondant" },
      { name: "Morsure", bonus: "+6", damage: "1d8+4", dmgType: "perforant" }
    ],
    traits: ["Fouet : charge +9 et 2d8+4 supplémentaires", "Labyrinthe inné", "Rage aveugle"],
  },
  {
    id: "m-griffon", name: "Griffon", cr: "2", xp: 450, hp: 59, hitDice: "7d10+21", ac: 12, speed: "9 m, vol 24 m",
    type: "Monstruosité", size: "G", icon: "🦁", color: "#a07a3a",
    abilities: { for: 18, dex: 15, con: 16, int: 2, sag: 13, cha: 8 },
    attacks: [
      { name: "Bec", bonus: "+6", damage: "1d8+4", dmgType: "perforant" },
      { name: "Griffes", bonus: "+6", damage: "2d6+4", dmgType: "tranchant" }
    ],
    traits: ["Piqué : dive +4 et 2d6+4 supplémentaires", "Monture d'exception", "Vision aiguisée"],
  },
  {
    id: "m-pegase", name: "Pégase", cr: "2", xp: 450, hp: 59, hitDice: "7d10+21", ac: 12, speed: "12 m, vol 18 m",
    type: "Céleste", size: "G", icon: "🐎", color: "#d0d0d8",
    abilities: { for: 18, dex: 15, con: 16, int: 10, sag: 15, cha: 13 },
    attacks: [
      { name: "Sabots", bonus: "+6", damage: "2d6+4", dmgType: "contondant" }
    ],
    traits: ["Vol céleste", "Sauvage : WIS DD 14 pour l'approcher", "Bonne fortune : +2 CA contre une seule attaque"],
  },
  {
    id: "m-basilic", name: "Basilic", cr: "3", xp: 700, hp: 52, hitDice: "8d10+8", ac: 15, speed: "6 m",
    type: "Monstruosité", size: "M", icon: "🦎", color: "#3a6a3a",
    abilities: { for: 16, dex: 8, con: 15, int: 2, sag: 8, cha: 7 },
    attacks: [
      { name: "Morsure", bonus: "+4", damage: "2d6+2", dmgType: "perforant", note: "pétrification progressive, CON DD 12" }
    ],
    traits: ["Regard pétrifiant : CON DD 12 ou pétrifié", "Immunité pétrification", "Venin dormant dans les griffes"],
  },
  {
    id: "m-centaure", name: "Centaure", cr: "2", xp: 450, hp: 45, hitDice: "6d10+12", ac: 12, speed: "12 m",
    type: "Monstruosité", size: "G", icon: "🐴", color: "#8a5a2a",
    abilities: { for: 18, dex: 14, con: 14, int: 9, sag: 13, cha: 11 },
    attacks: [
      { name: "Pique", bonus: "+6", damage: "2d8+4", dmgType: "perforant" },
      { name: "Arc long", bonus: "+4", damage: "1d8+2", dmgType: "perforant", note: "portée 45 m" }
    ],
    traits: ["Charge : +4 dégâts si >6 m de course", "Course rapide", "Garde-forestier des bois"],
  },
  {
    id: "m-chimere", name: "Chimère", cr: "6", xp: 2300, hp: 114, hitDice: "12d10+48", ac: 14, speed: "9 m, vol 18 m",
    type: "Monstruosité", size: "G", icon: "🐆", color: "#a04a1a",
    abilities: { for: 19, dex: 11, con: 19, int: 3, sag: 15, cha: 10 },
    attacks: [
      { name: "Morsure", bonus: "+8", damage: "2d8+4", dmgType: "perforant" },
      { name: "Griffes", bonus: "+8", damage: "2d6+4", dmgType: "tranchant", note: "deux griffes par attaque" },
      { name: "Souffle de feu (Recharge 5-6)", bonus: "", damage: "8d6", dmgType: "feu", note: "cône de 15 m, DEX DD 15, demi-dégâts" }
    ],
    traits: ["Tête de bouc crache le feu", "Corps de lion à la griffe redoutable", "Queue de dragon venimeuse"],
  },
  {
    id: "m-cockatrice", name: "Cockatrice", cr: "1/2", xp: 100, hp: 27, hitDice: "5d8+5", ac: 11, speed: "6 m, vol 18 m",
    type: "Monstruosité", size: "P", icon: "🐓", color: "#8a6a2a",
    abilities: { for: 6, dex: 6, con: 14, int: 2, sag: 9, cha: 5 },
    attacks: [
      { name: "Bec", bonus: "+3", damage: "1d4", dmgType: "perforant", note: "pétrification progressive, CON DD 11" }
    ],
    traits: ["Pétrification progressive", "Petit mais mortel", "Nid de pierres vivantes"],
  },
  {
    id: "m-geant-collines", name: "Géant des collines", cr: "5", xp: 1800, hp: 105, hitDice: "10d12+40", ac: 13, speed: "12 m",
    type: "Géant", size: "G", icon: "🪨", color: "#8a7a4a",
    abilities: { for: 21, dex: 8, con: 16, int: 5, sag: 9, cha: 6 },
    attacks: [
      { name: "Gourdin géant", bonus: "+8", damage: "3d8+5", dmgType: "contondant" },
      { name: "Roche", bonus: "+8", damage: "3d10+5", dmgType: "contondant", note: "portée 18 m" }
    ],
    traits: ["Coup balayé : renverse une créature de taille G ou moins", "Vorace : mange tout", "Force colossale"],
  },
  {
    id: "m-geant-feu", name: "Géant du feu", cr: "7", xp: 2900, hp: 138, hitDice: "13d12+52", ac: 14, speed: "12 m",
    type: "Géant", size: "G", icon: "🌋", color: "#a03a1a",
    abilities: { for: 25, dex: 9, con: 21, int: 8, sag: 10, cha: 10 },
    attacks: [
      { name: "Grande épée", bonus: "+9", damage: "4d6+7", dmgType: "tranchant" },
      { name: "Roche enflammée", bonus: "+9", damage: "4d10+7", dmgType: "contondant", note: "portée 18 m" }
    ],
    traits: ["Immunité feu", "Faiblesse au froid", "Discipline de forge", "Connaissance du feu"],
  },
  {
    id: "m-abolethe", name: "Abolethe", cr: "7", xp: 2900, hp: 135, hitDice: "18d8+54", ac: 16, speed: "3 m, natation 12 m",
    type: "Aberration", size: "G", icon: "🐙", color: "#4a2a6a",
    abilities: { for: 21, dex: 15, con: 18, int: 19, sag: 17, cha: 18 },
    attacks: [
      { name: "Tentacules", bonus: "+8", damage: "2d10+5", dmgType: "contondant", note: "saisie : évasion FOR DD 15" },
      { name: "Psi-blast", bonus: "+8", damage: "3d8+5", dmgType: "psychique", note: "INT DD 15, demi-dégâts" }
    ],
    traits: ["Télépathie 30 m", "Rayon d'envoûtement : CHA DD 15 ou charmé", "Amphibie", "Savoir interdit"],
  },
  {
    id: "m-hydre", name: "Hydre", cr: "8", xp: 3900, hp: 172, hitDice: "16d12+64", ac: 15, speed: "12 m, natation 12 m",
    type: "Monstruosité", size: "G", icon: "🐍", color: "#2a6a4a",
    abilities: { for: 20, dex: 12, con: 20, int: 2, sag: 10, cha: 7 },
    attacks: [
      { name: "Morsures multiples", bonus: "+8", damage: "1d10+5", dmgType: "perforant", note: "5 têtes : jusqu'à 5 morsures par tour" }
    ],
    traits: ["Reproduction de têtes : +1d4 têtes par coup porté (max 12)", "Multiple réactions : 5 par round", "Aquatique redoutable"],
  },
  {
    id: "m-loup-geant", name: "Loup géant", cr: "1", xp: 200, hp: 37, hitDice: "5d10+10", ac: 14, speed: "15 m",
    type: "Bête", size: "G", icon: "🐺", color: "#6a6a6a",
    abilities: { for: 17, dex: 15, con: 15, int: 3, sag: 12, cha: 7 },
    attacks: [
      { name: "Morsure", bonus: "+5", damage: "2d6+3", dmgType: "perforant", note: "REN DD 13 ou à terre" }
    ],
    traits: ["Odorat et ouïe aiguisés", "Chasse en meute : avantage si allié adjacent", "Tactique de pack"],
  },
];

/* v22.0 — Bestiaire SRD 5.1 complet (français, CC-BY 4.0) fusionné au bestiaire de base.
   Les 50 créatures faites main sont conservées (icônes/portraits) ; les SRD homonymes
   sont écartés par le dédoublonnage fait au moment de la génération. */
if (typeof window !== "undefined" && Array.isArray(window.SRD_MONSTERS)) {
  const __knownSRD = new Set(PRESET_MONSTERS.map(m => m.name.toLowerCase()));
  window.SRD_MONSTERS.forEach(m => {
    if (!__knownSRD.has(m.name.toLowerCase())) PRESET_MONSTERS.push(m);
  });
}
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

/* ===== Armures SRD 5.1 (français) ===== */
const ARMORS = [
  { id: "rembourree", name: "Armure rembourrée", cat: "Légère", ac: 11, dexMax: null, stealth: true },
  { id: "cuir", name: "Armure de cuir", cat: "Légère", ac: 11, dexMax: null, stealth: false },
  { id: "cuir-cloute", name: "Cuir clouté", cat: "Légère", ac: 12, dexMax: null, stealth: false },
  { id: "peaux", name: "Peaux", cat: "Intermédiaire", ac: 12, dexMax: 2, stealth: false },
  { id: "chemise-mailles", name: "Chemise de mailles", cat: "Intermédiaire", ac: 13, dexMax: 2, stealth: false },
  { id: "cuirasses", name: "Cuirasses", cat: "Intermédiaire", ac: 14, dexMax: 2, stealth: false },
  { id: "demi-plate", name: "Demi-plate", cat: "Intermédiaire", ac: 15, dexMax: 2, stealth: false },
  { id: "fers", name: "Fers", cat: "Lourde", ac: 14, dexMax: 0, stealth: true },
  { id: "cotte-mailles", name: "Cotte de mailles", cat: "Lourde", ac: 16, dexMax: 0, stealth: true, strMin: 13 },
  { id: "harnois", name: "Harnois", cat: "Lourde", ac: 17, dexMax: 0, stealth: true, strMin: 15 },
  { id: "plates", name: "Plates", cat: "Lourde", ac: 18, dexMax: 0, stealth: true, strMin: 15 },
  { id: "bouclier", name: "Bouclier", cat: "Bouclier", ac: 2, dexMax: 0, shield: true },
];

const WEAPON_PROPS = {
  "finesse": "Utilise FOR ou DEX, au choix",
  "légère": "Utilisable à deux mains d'attaque, bonus aux jets de Discrétion",
  "lourde": "Pénalité pour les petites créatures",
  "deux mains": "Nécessite les deux mains",
  "polyvalente": "Peut être tenue à deux mains (dé et plus élevé)",
  "allonge": "Portée 3 m de plus en mêlée",
  "charger": "Tirer à la main (une seule munition)",
  "chargement": "Tirer à la main (une seule munition)",
  "munitions": "Nécessite des munitions",
  "lancer": "Peut être lancée à distance",
};

/* ===== Armes SRD 5.1 (français). melee=false -> arme à distance ===== */
const WEAPONS = [
  /* Armes courantes de mêlée */
  { id: "baton", name: "Bâton", cat: "courante", melee: true, damage: "1d6", dmgType: "contondant", props: ["polyvalente (1d8)"] },
  { id: "batte", name: "Batte", cat: "courante", melee: true, damage: "1d4", dmgType: "contondant", props: [] },
  { id: "dague", name: "Dague", cat: "courante", melee: true, damage: "1d4", dmgType: "perforant", props: ["finesse", "lancer"] },
  { id: "gourdin", name: "Gourdin", cat: "courante", melee: true, damage: "1d8", dmgType: "contondant", props: ["deux mains"] },
  { id: "javeline", name: "Javeline", cat: "courante", melee: true, damage: "1d6", dmgType: "perforant", props: ["lancer"] },
  { id: "lance", name: "Lance", cat: "courante", melee: true, damage: "1d6", dmgType: "perforant", props: ["lancer"] },
  { id: "masse-armes", name: "Masse d'armes", cat: "courante", melee: true, damage: "1d6", dmgType: "contondant", props: [] },
  { id: "marteau-leger", name: "Marteau léger", cat: "courante", melee: true, damage: "1d4", dmgType: "contondant", props: ["lancer"] },
  { id: "hachette", name: "Hachette", cat: "courante", melee: true, damage: "1d6", dmgType: "tranchant", props: ["lancer", "légère"] },
  { id: "faucille", name: "Faucille", cat: "courante", melee: true, damage: "1d4", dmgType: "tranchant", props: ["légère"] },
  /* Armes de guerre de mêlée */
  { id: "hache-armes", name: "Hache d'armes", cat: "guerre", melee: true, damage: "1d8", dmgType: "tranchant", props: ["polyvalente (1d10)"] },
  { id: "fleau", name: "Fléau d'armes", cat: "guerre", melee: true, damage: "1d8", dmgType: "contondant", props: [] },
  { id: "glaive", name: "Glaive", cat: "guerre", melee: true, damage: "1d10", dmgType: "tranchant", props: ["lourde", "allonge", "deux mains"] },
  { id: "hallebarde", name: "Hallebarde", cat: "guerre", melee: true, damage: "1d10", dmgType: "tranchant", props: ["lourde", "allonge", "deux mains"] },
  { id: "epee-longue", name: "Épée longue", cat: "guerre", melee: true, damage: "1d8", dmgType: "tranchant", props: ["polyvalente (1d10)"] },
  { id: "masse-lourde", name: "Masse d'armes lourde", cat: "guerre", melee: true, damage: "2d6", dmgType: "contondant", props: ["lourde", "deux mains"] },
  { id: "morgenstern", name: "Morgenstern", cat: "guerre", melee: true, damage: "1d8", dmgType: "contondant", props: [] },
  { id: "pique", name: "Pique", cat: "guerre", melee: true, damage: "1d10", dmgType: "perforant", props: ["lourde", "allonge", "deux mains"] },
  { id: "rapiere", name: "Rapière", cat: "guerre", melee: true, damage: "1d8", dmgType: "perforant", props: ["finesse"] },
  { id: "cimeterre", name: "Cimeterre", cat: "guerre", melee: true, damage: "1d6", dmgType: "tranchant", props: ["finesse", "légère"] },
  { id: "epee-courte", name: "Épée courte", cat: "guerre", melee: true, damage: "1d6", dmgType: "perforant", props: ["finesse", "légère"] },
  { id: "pic-guerre", name: "Pic de guerre", cat: "guerre", melee: true, damage: "1d8", dmgType: "perforant", props: [] },
  { id: "marteau-guerre", name: "Marteau de guerre", cat: "guerre", melee: true, damage: "1d8", dmgType: "contondant", props: ["polyvalente (1d10)"] },
  { id: "fouet", name: "Fouet", cat: "guerre", melee: true, damage: "1d4", dmgType: "tranchant", props: ["finesse", "allonge"] },
  { id: "epee-deux-mains", name: "Épée à deux mains", cat: "guerre", melee: true, damage: "2d6", dmgType: "tranchant", props: ["lourde", "deux mains"] },
  { id: "hache-deux-mains", name: "Hache à deux mains", cat: "guerre", melee: true, damage: "1d12", dmgType: "tranchant", props: ["lourde", "deux mains"] },
  { id: "trident", name: "Trident", cat: "guerre", melee: true, damage: "1d6", dmgType: "perforant", props: ["lancer", "polyvalente (1d8)"] },
  /* Armes de guerre à distance */
  { id: "arc-court", name: "Arc court", cat: "guerre", melee: false, damage: "1d6", dmgType: "perforant", props: ["munitions", "deux mains"], range: "24/96 m" },
  { id: "arc-long", name: "Arc long", cat: "guerre", melee: false, damage: "1d8", dmgType: "perforant", props: ["munitions", "lourde", "deux mains"], range: "45/180 m" },
  { id: "arbalete-poing", name: "Arbalète de poing", cat: "guerre", melee: false, damage: "1d6", dmgType: "perforant", props: ["munitions", "chargement", "deux mains"], range: "9/36 m" },
  { id: "arbalete-legere", name: "Arbalète légère", cat: "guerre", melee: false, damage: "1d8", dmgType: "perforant", props: ["munitions", "chargement", "deux mains"], range: "24/96 m" },
  { id: "arbalete-lourde", name: "Arbalète lourde", cat: "guerre", melee: false, damage: "1d10", dmgType: "perforant", props: ["munitions", "chargement", "lourde", "deux mains"], range: "30/120 m" },
  { id: "dard", name: "Dard", cat: "guerre", melee: false, damage: "1d4", dmgType: "perforant", props: ["finesse", "lancer"], range: "6/18 m" },
  { id: "fronde", name: "Fronde", cat: "guerre", melee: false, damage: "1d4", dmgType: "contondant", props: ["munitions"], range: "9/36 m" },
];

/* ===== Calculs automatiques SRD ===== */
function profBonusFor(pc) {
  return 2 + Math.floor(((pc.level || 1) - 1) / 4);
}

/* Bonus d'attaque et dégâts d'une arme SRD pour un personnage.
   Mêlée -> FOR ; à distance -> DEX ; finesse -> max(FOR, DEX). */
function weaponAttack(pc, w) {
  const ab = pc.abilities || {};
  const props = w.props || [];
  const strM = Dice.abilityMod(ab.for);
  const dexM = Dice.abilityMod(ab.dex);
  let mod = w.melee === false ? dexM : strM;
  if (props.includes("finesse")) mod = Math.max(strM, dexM);
  const bonus = profBonusFor(pc) + mod;
  const usesMod = w.melee !== false || props.includes("lancer");
  const damage = usesMod && mod !== 0 ? w.damage + Dice.fmtMod(mod) : w.damage;
  return { bonus: Dice.fmtMod(bonus), damage };
}

/* CA d'après l'équipement SRD : base + DEX (plafonnée) + bouclier. */
function armorAC(pc) {
  const dexM = Dice.abilityMod((pc.abilities || {}).dex);
  const armor = pc.armor ? ARMORS.find(a => a.id === pc.armor && !a.shield) : null;
  const shield = pc.shield ? 2 : 0;
  if (!armor) return 10 + dexM + shield;
  if (armor.dexMax === 0) return armor.ac + shield;
  return armor.ac + Math.min(dexM, armor.dexMax == null ? 99 : armor.dexMax) + shield;
}

/* ===== Icônes SVG gratuites (game-icons.net, licence CC BY 3.0) =====
   Clé -> nom de fichier dans assets/icons/ */
const ASSET_ICONS = {
  "epees-croisees": "epees-croisees", "epee": "epee", "hache": "hache", "arc": "arc",
  "bouclier": "bouclier", "casque": "casque", "dragon": "dragon", "gobelin": "gobelin",
  "orc": "orc", "loup": "loup", "araignee": "araignee", "squelette": "squelette",
  "troll": "troll", "magicien": "magicien", "sorciere": "sorciere", "ombre": "ombre",
  "chateau": "chateau", "tour": "tour", "coffre": "coffre", "cle": "cle",
  "potion": "potion", "sort": "sort", "sortilege": "sortilege", "feu-camp": "feu-camp",
  "arbre": "arbre", "rocher": "rocher", "tonneau": "tonneau", "colonne": "colonne",
  "statue": "statue", "herbes": "herbes", "buisson": "buisson", "caisse": "caisse",
  "de": "de", "table": "table",
  "chandelier": "chandelier", "lit": "lit", "autel": "autel", "puits": "puits",
  "echelle": "echelle", "tapis": "tapis", "armure": "armure", "banniere": "banniere",
};

/* Décor & obstacles à poser sur la carte (sans PV) */
const MONSTER_PORTRAITS = [
  "m-gobelin",
  "m-orc",
  "m-kobold",
  "m-squelette",
  "m-zombie",
  "m-loup",
  "m-ogre",
  "m-troll",
  "m-liche",
  "m-dragon-jeune",
  "m-araignee",
  "m-mimique",
  "m-bandit",
  "m-clerc-ogre",
  "m-golem",
  "m-cultiste",
  "m-acolyte",
  "m-mercenaire",
  "m-berserker",
  "m-chevalier",
  "m-hobgobelin",
  "m-bugbear",
  "m-gnoll",
  "m-drow",
  "m-duergar",
  "m-troglodyte",
  "m-sahuagin",
  "m-azer",
  "m-gargouille",
  "m-goule",
  "m-ghast",
  "m-momie",
  "m-spectre",
  "m-wight",
  "m-ombre",
  "m-serviteur-vampirique",
  "m-harpie",
  "m-manticore",
  "m-minotaure",
  "m-griffon",
  "m-pegase",
  "m-basilic",
  "m-centaure",
  "m-chimere",
  "m-cockatrice",
  "m-geant-collines",
  "m-geant-feu",
  "m-abolethe",
  "m-hydre",
  "m-loup-geant",
];

function hasMonsterPortrait(id) {
  return MONSTER_PORTRAITS.includes(id);
}

const ASSET_PROPS = [
  { id: "arbre", name: "Arbre", icon: "arbre", size: 1, color: "#2e5c2a" },
  { id: "buisson", name: "Buisson", icon: "buisson", size: 0.7, color: "#3a6a34" },
  { id: "herbes", name: "Hautes herbes", icon: "herbes", size: 0.5, color: "#4a7a3a" },
  { id: "rocher", name: "Rocher", icon: "rocher", size: 1, color: "#6f6a60" },
  { id: "colonne", name: "Colonne", icon: "colonne", size: 1, color: "#8f8a7c" },
  { id: "statue", name: "Statue", icon: "statue", size: 1, color: "#7c7c8f" },
  { id: "coffre", name: "Coffre", icon: "coffre", size: 0.7, color: "#7a5a24" },
  { id: "tonneau", name: "Tonneau", icon: "tonneau", size: 0.7, color: "#8a5a2c" },
  { id: "caisse", name: "Caisse", icon: "caisse", size: 0.7, color: "#8a6a3a" },
  { id: "table", name: "Table", icon: "table", size: 1, color: "#6a4a2a" },
  { id: "feu-camp", name: "Feu de camp", icon: "feu-camp", size: 0.7, color: "#a05010" },
  { id: "os", name: "Pile d'os", icon: "squelette", size: 1, color: "#c8c2b0" },
  { id: "chandelier", name: "Chandelier", icon: "chandelier", size: 1, color: "#b09040" },
  { id: "lit", name: "Lit", icon: "lit", size: 1, color: "#7a5a44" },
  { id: "autel", name: "Autel", icon: "autel", size: 1, color: "#b8b0a0" },
  { id: "puits", name: "Puits", icon: "puits", size: 1, color: "#7c7468" },
  { id: "echelle", name: "Échelle", icon: "echelle", size: 1, color: "#8a6a3a" },
  { id: "tapis", name: "Tapis d'orient", icon: "tapis", size: 2, color: "#8a3040" },
  { id: "armure", name: "Armure sur présentoir", icon: "armure", size: 1, color: "#9aa2b0" },
  { id: "banniere", name: "Bannière", icon: "banniere", size: 1, color: "#7a3a8a" },
];

/* ===== Tables de trésor simplifiées (inspirées du DMG 5e) ===== */
function rollTreasure(cr) {
  const v = String(cr == null ? "1" : cr);
  const crNum = v.includes("/") ? (parseFloat(v) / parseFloat(v.split("/")[1])) : (parseFloat(v) || 1);
  const d100 = Dice.rollDie(100);
  let coins = "", items = [];
  if (crNum <= 1) {
    const po = Dice.roll("2d6").total;
    coins = `${Dice.roll("2d6").total * 10} pc, ${po} po`;
    if (d100 > 60) items.push(["potion de soins", "dague ciselée", "idole d'argent (25 po)", "bourse de 25 po"][Dice.rollDie(4) - 1]);
  } else if (crNum <= 4) {
    coins = `${Dice.roll("2d6").total * 10} po, ${Dice.roll("1d6").total * 10} pa`;
    if (d100 > 40) items.push(["potion de soins supérieure", "coffret de gemmes (50 po)", "anneau d'argent gravé (25 po)", "costume fin (25 po)", "potion de respiration aquatique"][Dice.rollDie(5) - 1]);
    if (d100 > 85) items.push(["parchemin de sort (niveau 2)", "potion d'invisibilité", "armure de cuir +1"][Dice.rollDie(3) - 1]);
  } else if (crNum <= 10) {
    coins = `${Dice.roll("4d6").total * 25} po, ${Dice.roll("1d6").total * 10} pp`;
    if (d100 > 30) items.push(["gemme de valeur (250 po)", "bijou d'orfèvrerie (250 po)", "potion de résistance", "flèches +1 (x3)", "cavalier d'échets en ivoire (500 po)"][Dice.rollDie(5) - 1]);
    if (d100 > 70) items.push(["parchemin de sort (niveau 3)", "épée courte +1", "cape des mites", "sacoche sans fond"][Dice.rollDie(4) - 1]);
  } else {
    coins = `${Dice.roll("4d6").total * 100} po, ${Dice.roll("2d6").total * 10} pp`;
    if (d100 > 20) items.push(["gemme précieuse (1000 po)", "statuette d'or massif (750 po)", "bague de protection +1", "potion de guérison supérieure"][Dice.rollDie(4) - 1]);
    if (d100 > 60) items.push(["épée flamboyante", "armure de mithril", "orbe de lecture magique", "bâton de foudre"][Dice.rollDie(4) - 1]);
  }
  if (!items.length) items.push("rien d'autre que des pièces — le coffre est presque vide");
  return { coins, items };
}

/* Emojis déjà couverts par une icône SVG du jeu (pas de doublon dans le sélecteur) */
const EMOJI_COVERED = [
  "\ud83d\udc79", "\ud83d\udc7a", "\ud83d\udc80", "\u2620\ufe0f", "\ud83d\udd77\ufe0f", "\ud83d\udc3a", "\ud83e\uddcc",
  "\ud83e\uddd9", "\ud83d\udc7b", "\ud83e\udd91", "\ud83d\udde1\ufe0f", "\ud83d\udee1\ufe0f", "\ud83c\udff0",
  "\ud83d\udc09", "\ud83d\udc32", "\ud83d\uddff",
];

/* Sélecteur d'icône visuel : grille de vignettes (icônes SVG du jeu + emojis restants).
   Aucun doublon : les concepts déjà proposés en SVG n'apparaissent plus en emoji.
   Le choix est porté par un <input type="hidden" id="..."> lisible via .value. */
function iconPickerHTML(id, selected) {
  const sel = selected || "\ud83d\udc64";
  const assets = Object.entries(ASSET_ICONS).map(([k, v]) =>
    `<button type="button" class="ipick${sel === "asset:" + k ? " sel" : ""}" data-val="asset:${k}" title="${esc(k.replace(/-/g, " "))}"><img src="assets/icons/${esc(v)}.svg" alt="${esc(k)}"></button>`).join("");
  const emojis = ICONS.filter(i => !EMOJI_COVERED.includes(i)).map(i =>
    `<button type="button" class="ipick${i === sel ? " sel" : ""}" data-val="${i}" title="Émoji">${i}</button>`).join("");
  return `<input type="hidden" id="${id}" value="${esc(sel)}">
    <div class="icon-picker" data-for="${esc(id)}">${assets}${emojis}</div>`;
}

/* Icône de liste : emoji tel quel, sinon image recadrée ronde (portrait, SVG, image perso) */
function listIconHTML(tk, fallback) {
  const ic = String((tk && tk.icon) || "");
  if (ic.startsWith("img:")) return `<span class="list-icon"><img src="${esc(ic.slice(4))}" alt=""></span>`;
  if (ic.startsWith("portrait:") && hasMonsterPortrait(ic.slice(9)))
    return `<span class="list-icon"><img src="assets/monsters/${esc(ic.slice(9))}.jpg" alt=""></span>`;
  if (ic.startsWith("asset:")) {
    const f = ASSET_ICONS[ic.slice(6)];
    if (f) return `<span class="list-icon"><img src="assets/icons/${esc(f)}.svg" alt=""></span>`;
  }
  return `<span class="list-icon">${esc(ic || fallback || "\ud83d\udc64")}</span>`;
}

/* Version texte d'une icône (selects, titres) : emoji seul, sinon repli */
function iconGlyph(icon, fallback) {
  const ic = String(icon || "");
  if (ic.startsWith("img:") || ic.startsWith("asset:") || ic.startsWith("portrait:")) return fallback || "";
  return ic;
}

/* Lit un fichier image et renvoie un dataURL JPEG redimensionné.
   opts.square (+ opts.size) = portrait carré ; sinon opts.max = plus grand côté. */
function imageFileToDataURL(file, opts, done) {
  const o = opts || {};
  const fr = new FileReader();
  fr.onerror = () => { if (done) done(null); };
  fr.onload = () => {
    const img = new Image();
    img.onerror = () => { if (done) done(null); };
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (o.square) {
          const side = Math.min(img.width, img.height);
          canvas.width = canvas.height = o.size || 256;
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
        } else {
          const s = Math.min(1, (o.max || 1920) / Math.max(img.width, img.height));
          canvas.width = Math.round(img.width * s); canvas.height = Math.round(img.height * s);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        if (done) done(canvas.toDataURL("image/jpeg", o.square ? 0.85 : 0.82));
      } catch (err) { if (done) done(null); }
    };
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

/* Délégation unique : un clic sur une vignette met à jour l'input caché du sélecteur */
document.addEventListener("click", e => {
  const btn = e.target && e.target.closest ? e.target.closest(".icon-picker .ipick") : null;
  if (!btn) return;
  const wrap = btn.closest(".icon-picker");
  const input = wrap && document.getElementById(wrap.dataset.for);
  if (!input) return;
  input.value = btn.dataset.val;
  wrap.querySelectorAll(".ipick.sel").forEach(b => b.classList.remove("sel"));
  btn.classList.add("sel");
});

/* Rendu du contenu d'un jeton : emoji, image personnalisée, portrait de monstre ou icône SVG locale */
function tokenIconHTML(tk) {
  const ic = String(tk.icon || "");
  if (ic.startsWith("img:")) {
    return `<img class="token-img token-portrait" src="${ic.slice(4)}" alt="">`;
  }
  if (ic.startsWith("portrait:")) {
    const id = ic.slice(9);
    if (hasMonsterPortrait(id)) {
      return `<img class="token-img token-portrait" src="assets/monsters/${esc(id)}.jpg" alt="${esc(id)}">`;
    }
  }
  if (ic.startsWith("asset:")) {
    const key = ic.slice(6);
    const file = ASSET_ICONS[key];
    if (file) return `<img class="token-img" src="assets/icons/${esc(file)}.svg" alt="${esc(key)}">`;
  }
  return `<span>${esc(tk.icon || "👤")}</span>`;
}

function speedToCells(speed) {
  const m = String(speed || "9 m").match(/([\d.]+)/);
  const meters = m ? parseFloat(m[1]) : 9;
  return Math.max(1, Math.round(meters / 1.5));
}
