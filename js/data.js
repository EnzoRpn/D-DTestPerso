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
};

/* Décor & obstacles à poser sur la carte (sans PV) */
const MONSTER_PORTRAITS = [
  "m-gobelin", "m-orc", "m-kobold", "m-squelette", "m-zombie", "m-loup", "m-ogre",
  "m-troll", "m-liche", "m-dragon-jeune", "m-araignee", "m-mimique", "m-bandit",
  "m-clerc-ogre", "m-golem",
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

/* Sélecteur d'icône partagé : emojis + icônes SVG locales */
function iconPickerHTML(id, selected) {
  const sel = selected || "👤";
  const emojis = ICONS.map(i => `<option value="${i}" ${i === sel ? "selected" : ""}>${i}</option>`).join("");
  const assets = Object.entries(ASSET_ICONS).map(([k, v]) =>
    `<option value="asset:${k}" ${sel === "asset:" + k ? "selected" : ""}>${esc(k.replace(/-/g, " "))}</option>`).join("");
  return `<select id="${id}">
    <optgroup label="Émojis">${emojis}</optgroup>
    <optgroup label="Icônes du jeu">${assets}</optgroup>
  </select>`;
}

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
