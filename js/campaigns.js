/* ===== campaigns.js v12 — campagnes prêtes à jouer (contenu original inspiré du SRD 5.1) =====
   Chaque modèle génère une campagne complète : cartes avec salles/couloirs muraillés,
   portes, monstres, zones de rencontre, chronique d'accroche et notes MJ. */
"use strict";

window.CAMPAIGN_TEMPLATES = [
  {
    id: "colline-ombrée",
    name: "Le Donjon de la Colline Ombreuse",
    tagline: "Des gobelins ont établi un repaire dans un ancien poste de garde. Un one-shot parfait pour débuter.",
    levels: "1 à 2",
    cover: "🗺️",
    notes: "Accroche : la mule des marchands est revenue seule, sellée de flèches. Le comte promet 50 po par raidisseur.\n\nScène 1 — L'entrée : deux gobelins montent la garde ; un jet de Discrétion permet la surprise.\nScène 2 — Le chenil : les loups aboient et alertent le donjon si le combat dure plus de 2 rounds.\nScène 3 — Le chef Brakus : il propose un marché (libérer les prisonniers contre la marche libre) ; négociation possible.\nTrésor : coffre verrouillé (Crochetage CD 13) — 120 po, une potion de soins, un poignard avec une rune gravée.\nSortie de secours : la porte secrète derrière le trône mène à la forêt (case escaliers).",
    maps: [
      {
        name: "Entrée du donjon", theme: "donjon", weather: "jour", bg: "crypte",
        cols: 20, rows: 14,
        rooms: [
          { x: 1, y: 1, w: 8, h: 6, name: "Cour" },
          { x: 11, y: 1, w: 8, h: 6, name: "Salle de garde" },
          { x: 5, y: 9, w: 10, h: 4, name: "Grand hall" },
        ],
        doors: [
          { x: 9, y: 3 }, { x: 11, y: 3 },
          { x: 9, y: 10 }, { x: 11, y: 10 },
        ],
        monsters: [
          { id: "m-gobelin", n: 2, x: 13, y: 2 },
          { id: "m-loup", n: 1, x: 15, y: 4 },
          { id: "m-orc", n: 1, x: 8, y: 11 },
        ],
        npcs: [
          { name: "Prisonnier", x: 6, y: 10, icon: "🧓", text: "Merci ! Brakus garde la clé du coffre sur lui…" },
        ],
        zones: [
          { name: "Alerte du chenil", x: 1, y: 1, w: 8, h: 6, monsters: [{ id: "m-gobelin", n: 2 }] },
        ],
      },
      {
        name: "Salle du trésor", theme: "donjon", weather: "nuit", bg: "palais",
        cols: 18, rows: 12,
        rooms: [
          { x: 1, y: 1, w: 16, h: 4, name: "Couloir des piliers" },
          { x: 4, y: 7, w: 10, h: 4, name: "Salle du trône" },
        ],
        doors: [
          { x: 8, y: 4 }, { x: 9, y: 7 },
        ],
        monsters: [
          { id: "m-bandit", n: 2, x: 3, y: 2 },
          { id: "m-mimique", n: 1, x: 9, y: 8 },
          { id: "m-bugbear", n: 1, x: 12, y: 9 },
        ],
        npcs: [],
        zones: [],
      },
    ],
    chronicle: [
      { icon: "📖", text: "La pluie cessait à peine quand le groupe atteignit la colline ombreuse. Une porte de fer, à demi ouverte, béait au flanc de la roche." },
      { icon: "🎯", text: "Objectifs : libérer les prisonniers, récupérer la marchandise volée, et découvrir ce que cherchent les gobelins dans ces ruines." },
    ],
  },
  {
    id: "mine-des-murmures",
    name: "La Mine des Murmures",
    tagline: "La mine d'argent de Fondfer s'est tue. Des kobolds dans les galeries… et quelque chose de bien pire au fond.",
    levels: "2 à 3",
    cover: "⛏️",
    notes: "Accroche : le dernier chariot est revenu plein d'un minerai noir qui murmure la nuit.\n\nScène 1 — Les galeries : les kobolds piègent les couloirs (jets de Perception CD 12).\nScène 2 — La galerie effondrée : creuser demande 10 minutes (2 rounds de bruit → rencontre).\nScène 3 — Le sanctuaire : les cultistes vénèrent une relique d'ombre — la détruire (20 PV, CA 17) arrête les murmures.\nDanger : la lave de la faille inflige 2d6 par tour de contact.\nTrésor : la relique fond en 300 po de poussière d'argent + parchemin de « bouclier ».",
    maps: [
      {
        name: "Galeries supérieures", theme: "caverne", weather: "nuit", bg: "canyon",
        cols: 22, rows: 14,
        rooms: [
          { x: 1, y: 1, w: 6, h: 5, name: "Puits d'entrée" },
          { x: 9, y: 1, w: 12, h: 5, name: "Galerie Est" },
          { x: 3, y: 8, w: 8, h: 5, name: "Carrefour" },
          { x: 14, y: 8, w: 7, h: 5, name: "Sanctuaire" },
        ],
        doors: [
          { x: 6, y: 3 }, { x: 9, y: 3 },
          { x: 6, y: 10 }, { x: 13, y: 10 }, { x: 14, y: 10 },
        ],
        monsters: [
          { id: "m-kobold", n: 3, x: 12, y: 2 },
          { id: "m-araignee", n: 1, x: 5, y: 10 },
          { id: "m-cultiste", n: 2, x: 17, y: 10 },
        ],
        npcs: [
          { name: "Mineur fugitif", x: 2, y: 2, icon: "👷", text: "Ne descendez pas à la faille… les murs y parlent !" },
        ],
        zones: [
          { name: "Entraide des pièges", x: 3, y: 8, w: 8, h: 5, monsters: [{ id: "m-kobold", n: 3 }] },
        ],
      },
      {
        name: "La faille de lave", theme: "caverne", weather: "nuit", bg: "marais",
        cols: 18, rows: 12,
        rooms: [
          { x: 1, y: 1, w: 16, h: 4, name: "Corniche" },
          { x: 2, y: 7, w: 14, h: 4, name: "Berge de basalte" },
        ],
        doors: [{ x: 9, y: 4 }, { x: 9, y: 7 }],
        lava: [
          { x: 4, y: 5, w: 10, h: 2 },
        ],
        monsters: [
          { id: "m-azer", n: 1, x: 8, y: 8 },
          { id: "m-golem", n: 1, x: 13, y: 9 },
        ],
        npcs: [],
        zones: [],
      },
    ],
    chronicle: [
      { icon: "📖", text: "Le vent descending dans le puits portait une odeur de soufre — et, tout au fond, un chuchotement régulier comme un cœur malade." },
      { icon: "🎯", text: "Objectifs : retrouver l'équipe de mineurs disparue, identifier la source des murmures, sécuriser la mine pour Fondfer." },
    ],
  },
  {
    id: "ruines-de-valbrume",
    name: "Les Ruines de Valbrume",
    tagline: "Une cité noyée sous la brume depuis cent ans. Ses morts n'ont jamais accepté de l'être.",
    levels: "3 à 5",
    cover: "🏰",
    notes: "Accroche : à chaque pleine lune, les lanternes de Valbrume se rallument et la brume avance sur les villages voisins.\n\nScène 1 — Le camp des mercenaires : eux aussi cherchent le trésor — rivaux ou alliés temporaires.\nScène 2 — La place du marché : goules à la nuit tombée ; l'agneau d'or sur la fontaine apaise les morts (Histoire CD 13).\nScène 3 — La cathédrale : la liche Vesperine garde le Cœur de Brume. Le détruire dissipe la brume ; le voler la contrôle… jusqu'au prochain réveil.\nPendant la nuit : les jets de Perception ont un désavantage hors des zones éclairées.\nTrésor : le cercueil de Vesperine (1 500 po, baguette des rayons brûlants).",
    maps: [
      {
        name: "Approche de la cité", theme: "plaine", weather: "crepuscule", bg: "ruines",
        cols: 22, rows: 14,
        rooms: [
          { x: 1, y: 9, w: 7, h: 4, name: "Camp des mercenaires" },
          { x: 14, y: 9, w: 7, h: 4, name: "Ruines du moulin" },
        ],
        doors: [],
        monsters: [
          { id: "m-mercenaire", n: 2, x: 3, y: 10 },
          { id: "m-loup", n: 2, x: 17, y: 11 },
          { id: "m-harpie", n: 1, x: 11, y: 5 },
        ],
        npcs: [
          { name: "Capitaine Dravik", x: 2, y: 10, icon: "🎖️", text: "La cité se réveille au crépuscule. Campez derrière les pierres blanches, pas ailleurs." },
        ],
        zones: [
          { name: "Chasse crépusculaire", x: 8, y: 2, w: 8, h: 6, monsters: [{ id: "m-goule", n: 2 }] },
        ],
      },
      {
        name: "Cathédrale de Brume", theme: "donjon", weather: "nuit", bg: "temple",
        cols: 18, rows: 14,
        rooms: [
          { x: 6, y: 1, w: 6, h: 5, name: "Nef" },
          { x: 1, y: 8, w: 6, h: 5, name: "Ossuaire" },
          { x: 11, y: 8, w: 6, h: 5, name: "Sanctuaire" },
        ],
        doors: [
          { x: 8, y: 6 }, { x: 9, y: 6 },
          { x: 4, y: 7 }, { x: 13, y: 7 },
        ],
        monsters: [
          { id: "m-squelette", n: 4, x: 8, y: 3 },
          { id: "m-spectre", n: 1, x: 3, y: 10 },
          { id: "m-liche", n: 1, x: 14, y: 10 },
        ],
        npcs: [],
        zones: [],
      },
    ],
    chronicle: [
      { icon: "📖", text: "Les lanternes s'allumèrent d'elles-mêmes, une à une, au rythme d'une marche lente. Quelque part dans la brume, une cloche compta douze coups." },
      { icon: "🎯", text: "Objectifs : atteindre la cathédrale avant minuit, percer le secret du Cœur de Brume, choisir : détruire… ou régner." },
    ],
  },
  {
    id: "dragon-dore",
    name: "Meurtre à la Taverne du Dragon Doré",
    tagline: "Une enquête urbaine : un marchand empoisonné, six suspects, une seule nuit pour démêler la vérité.",
    levels: "Tous niveaux",
    cover: "🍺",
    notes: "Un one-shot d'enquête sans combat obligatoire — idéal pour une table de monde nouveau ou une soirée calme.\n\nLes suspects : Barzig le nain (créancier), Maîtresse Vell (guérisseuse), Tomas le valet, Dame Isela (rivale commerciale), Frère Anselm (collecteur d'impôts), Lise la cantatrice.\n\nIndices : la coupe empoisonnée (Médecine CD 12 → poison d'araignée), le griffonnage de Tomas (Investigation CD 13 → dette de jeu), la bague de Dame Isela dans l'aquarium (Perception CD 15).\n\nLe coupable : Frère Anselm — l'impôt devait financer son départ. Confronté (Persuasion ou Intimidation CD 15), il avoue ; sinon la garde l'arrête au petit matin.\n\nSi les joueurs s'en prennent au poisson : c'est un mimique. Évidemment.",
    maps: [
      {
        name: "Taverne du Dragon Doré", theme: "donjon", weather: "nuit", bg: "taverne",
        cols: 18, rows: 12,
        rooms: [
          { x: 1, y: 1, w: 10, h: 7, name: "Salle commune" },
          { x: 13, y: 1, w: 4, h: 4, name: "Cuisine" },
          { x: 13, y: 7, w: 4, h: 4, name: "Chambre 3" },
        ],
        doors: [
          { x: 11, y: 2 }, { x: 13, y: 2 },
          { x: 11, y: 8 }, { x: 13, y: 8 },
        ],
        monsters: [
          { id: "m-mimique", n: 1, x: 15, y: 2 },
        ],
        npcs: [
          { name: "Barzig le nain", x: 3, y: 3, icon: "🍺", text: "Il me devait 200 po ! Mais je le disais à tout le monde, ça n'a rien d'un secret." },
          { name: "Maîtresse Vell", x: 6, y: 5, icon: "🧪", text: "Je lui ai préparé une tisane… parfaitement innocente. Vérifiez donc." },
          { name: "Tomas le valet", x: 9, y: 2, icon: "🧹", text: "J'ai apporté la coupe, mais je jure que personne ne l'a touchée ! (nerveux)" },
          { name: "Dame Isela", x: 8, y: 6, icon: "💍", text: "Le marchand ? Un amateur. La ville m'appartient, pas à lui." },
          { name: "Frère Anselm", x: 5, y: 8, icon: "⛪", text: "L'Église ne négocie pas avec les débiteurs. Ni avec les morts." },
        ],
        npcsNote: "Utilisez l'outil PNJ du MJ pour les replacer si besoin.",
        zones: [],
      },
    ],
    chronicle: [
      { icon: "📖", text: "Minuit. La foule contournée le corps du marchand Orlan Boisvert, étalé près de la cheminée, une coupe de vin renversée à la main." },
      { icon: "🎯", text: "Objectif : découvrir qui a empoisonné Orlan avant l'aube — la garde arrêtera le premier suspect désigné." },
    ],
  },
];

window.Campaigns = (() => {
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function fillWalls(terrain, rooms, cols, rows, doors) {
    for (const r of rooms) {
      for (let x = r.x - 1; x <= r.x + r.w; x++) {
        for (const y of [r.y - 1, r.y + r.h]) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          terrain[x + "," + y] = "wall";
        }
      }
      for (const y of range(r.y - 1, r.y + r.h)) {
        for (const x of [r.x - 1, r.x + r.w]) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          terrain[x + "," + y] = "wall";
        }
      }
    }
    for (const d of doors || []) terrain[d.x + "," + d.y] = "door";
  }
  function range(a, b) { const out = []; for (let i = a; i <= b; i++) out.push(i); return out; }

  function build(tpl, done) {
    const s = Store.createSession(tpl.name);
    s.notes = tpl.notes || "";
    s.chronicle = (tpl.chronicle || []).map(c => ({ t: Date.now(), icon: c.icon, text: c.text }));
    s.maps = [];
    for (const md of tpl.maps) {
      const m = Store.createMapObject(md.name, md.cols, md.rows);
      m.theme = md.theme || "donjon";
      m.weather = md.weather || "jour";
      m.bg = md.bg || "";
      m.terrain = {};
      fillWalls(m.terrain, md.rooms || [], md.cols, md.rows, md.doors);
      for (const lv of md.lava || []) {
        for (let x = lv.x; x < lv.x + lv.w; x++)
          for (let y = lv.y; y < lv.y + lv.h; y++)
            m.terrain[x + "," + y] = "lava";
      }
      m.zones = (md.zones || []).map(z => ({
        id: Store.uid("zn"), x: z.x, y: z.y, w: z.w, h: z.h, fired: false,
        name: z.name || "Rencontre", monsters: clone(z.monsters || []),
      }));
      for (const mv of md.monsters || []) {
        const mon = (typeof PRESET_MONSTERS !== "undefined" ? PRESET_MONSTERS : []).find(x => x.id === mv.id);
        for (let i = 0; i < (mv.n || 1); i++) {
          s.tokens.push({
            id: Store.uid("tok"), mapId: m.id, x: mv.x, y: mv.y,
            name: (mv.n || 1) > 1 ? mon.name + " " + (i + 1) : mon.name,
            kind: "monster", hp: mon.hp, maxHp: mon.hp, ac: mon.ac,
            icon: mon.icon, color: mon.color, size: mon.size === "G" ? 2 : mon.size === "TG" ? 3 : 1,
            monsterId: mon.id, characterId: null, conditions: [],
            showHp: false, prop: false, loot: null, hidden: false,
          });
        }
      }
      for (const nv of md.npcs || []) {
        s.tokens.push({
          id: Store.uid("tok"), mapId: m.id, x: nv.x, y: nv.y,
          name: nv.name, kind: "npc", hp: 4, maxHp: 4, ac: 10,
          icon: nv.icon || "🧑", color: "#8a7a5a", size: 1, monsterId: null,
          characterId: null, conditions: [], showHp: false, prop: true,
          loot: null, hidden: false, notes: nv.text || "",
        });
      }
      s.maps.push(m);
    }
    s.activeMapId = s.maps[0].id;
    Store.save();
    if (done) done(s);
    return s;
  }

  return { list: () => CAMPAIGN_TEMPLATES, build, clone };
})();
