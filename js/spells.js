/* ===== spells.js v15 — Grimoire SRD 5.1 (français) + emplacements de sorts =====
   Bibliothèque partagée MJ / joueurs :
   - SpellLibrary.SPELLS  : ~170 sorts SRD (n, l, s, t, r, c, d, k, x)
   - SpellLibrary.slotsFor(classe, niveau) : table d'emplacements
   - SpellLibrary.openGrimoire(cb) : navigateur avec recherche et filtres
   Champs : n=nom, l=niveau, s=école, t=temps d'incantation, r=portée,
   c=composantes, d=durée, k=classes, x=description. */
"use strict";

const SpellLibrary = (() => {
  const SCHOOLS = ["Abjuration", "Conjuration", "Divination", "Enchantement", "Évocation", "Illusion", "Nécromancie", "Transmutation"];

  const SPELLS = [
    /* ---------- Tour de magie (niveau 0) ---------- */
    { n: "Trait de feu", l: 0, s: "Évocation", t: "1 action", r: "36 m", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Un rayon de feu frappe la cible : 1d10 dégâts de feu (augmente au niveau 5, 11 et 17)." },
    { n: "Rayon de givre", l: 0, s: "Évocation", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "1d8 dégâts de froid ; la vitesse de la cible est réduite de 3 m jusqu'à son prochain tour." },
    { n: "Trait d'acide", l: 0, s: "Évocation", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur", "Druide"], x: "Jet d'acide : 1d6 dégâts d'acide sur une créature, ou deux créatures adjacentes." },
    { n: "Toucher glacé", l: 0, s: "Nécromancie", t: "1 action", r: "Toucher", c: "V, S", d: "1 round", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Une main spectralle : 1d8 dégâts de froid ; la cible a un désavantage sur sa prochaine attaque." },
    { n: "Frappe funeste", l: 0, s: "Nécromancie", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Clerc", "Magicien", "Ensorceleur", "Occultiste"], x: "Un carillon lugubre : 1d8 dégâts nécrotiques (1d12 si la cible a moins de la moitié de ses PV)." },
    { n: "Frappe tonnante", l: 0, s: "Évocation", t: "1 action", r: "3 m", c: "V", d: "Instantanée", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Éclat sonore : 1d6 dégâts tonitruants aux créatures proches (sauvegarde de FOR)." },
    { n: "Flamme sacrée", l: 0, s: "Évocation", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Clerc"], x: "Flamme radieuse : 1d8 dégâts radiants sur sauvegarde de DEX — ignorée si la cible a une couverture." },
    { n: "Guide divin", l: 0, s: "Divination", t: "1 action bonus", r: "Toucher", c: "V, S", d: "Concentration, 1 min", k: ["Clerc", "Druide"], x: "La cible gagne 1d4 à ajouter à un jet d'attaque ou de sauvegarde de son choix." },
    { n: "Résistance", l: 0, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S", d: "Concentration, 1 min", k: ["Clerc", "Druide", "Magicien", "Ensorceleur"], x: "La cible gagne 1d4 à ajouter à un jet de sauvegarde de son choix." },
    { n: "Lumière", l: 0, s: "Évocation", t: "1 action", r: "Toucher", c: "V, M", d: "1 heure", k: ["Barde", "Clerc", "Ensorceleur", "Magicien"], x: "Un objet brille d'une lumière vive dans un rayon de 6 m et d'une lumière faible sur 6 m de plus." },
    { n: "Main du mage", l: 0, s: "Conjuration", t: "1 action", r: "9 m", c: "V, S, M", d: "1 minute", k: ["Barde", "Ensorceleur", "Magicien", "Occultiste"], x: "Une main spectrale manipule des objets jusqu'à 5 kg, ouvre des portes, récupère des objets." },
    { n: "Prestidigitation", l: 0, s: "Transmutation", t: "1 action", r: "3 m", c: "V, S", d: "1 heure", k: ["Barde", "Ensorceleur", "Magicien", "Occultiste"], x: "Petits tours magiques : étincelles, sons, saveurs, souffle, nettoyage, objets illusoires." },
    { n: "Illusion mineure", l: 0, s: "Illusion", t: "1 action", r: "9 m", c: "S, M", d: "1 minute", k: ["Barde", "Ensorceleur", "Magicien", "Occultiste"], x: "Un son ou une image illusoire de la taille d'un cube de 1,5 m." },
    { n: "Réparation", l: 0, s: "Transmutation", t: "1 minute", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Clerc", "Druide", "Ensorceleur", "Magicien"], x: "Répare une déchirure, une brisure ou une fissure d'un objet (pas les objets magiques)." },
    { n: "Message", l: 0, s: "Transmutation", t: "1 action", r: "36 m", c: "V, S, M", d: "1 round", k: ["Barde", "Ensorceleur", "Magicien"], x: "Un message chuchoté à une créature connue, qui peut répondre brièvement." },
    { n: "Ami", l: 0, s: "Enchantement", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 min", k: ["Barde", "Ensorceleur", "Magicien", "Occultiste"], x: "Avantage sur les tests de CHA contre un humanoïde ; il devient hostile à la fin du sort." },
    { n: "Frappe précise", l: 0, s: "Divination", t: "1 action", r: "9 m", c: "S", d: "Concentration, 1 round", k: ["Barde", "Ensorceleur", "Magicien", "Occultiste"], x: "Avantage sur la prochaine attaque contre la cible avant la fin de votre prochain tour." },
    { n: "Moquerie cruelle", l: 0, s: "Enchantement", t: "1 action", r: "18 m", c: "V", d: "Instantanée", k: ["Barde"], x: "Des mots blessants : 1d4 dégâts psychiques et désavantage sur la prochaine attaque de la cible." },
    { n: "Thaumaturgie", l: 0, s: "Transmutation", t: "1 action", r: "9 m", c: "V", d: "1 minute", k: ["Clerc"], x: "Manifestations surnaturelles : voix tonitruante, flammes colorées, tremblement, sons, claquements." },
    { n: "Druidisme", l: 0, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S", d: "1 minute", k: ["Druide"], x: "Effets naturels : prédire la météo, faire bourgeonner une fleur, rallumer des braises, crépitement de feuilles." },
    { n: "Forme de l'eau", l: 0, s: "Transmutation", t: "1 action", r: "9 m", c: "S, M", d: "1 heure ou instantanée", k: ["Druide", "Magicien"], x: "Manipule l'eau simple : déplacement, sculpture, solidification, éclaboussure." },
    { n: "Contrôle des flammes", l: 0, s: "Transmutation", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Druide", "Magicien"], x: "Contrôle un feu non magique : propagation, extinction, coloration, éclaircissement." },
    { n: "Feu de camp", l: 0, s: "Conjuration", t: "1 action", r: "18 m", c: "V, S", d: "Concentration, 1 min", k: ["Druide", "Ensorceleur", "Magicien"], x: "Un feu de camp de 30 cm : 1d8 dégâts de feu aux créatures qui finissent leur tour dessus." },
    { n: "Rafale", l: 0, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S", d: "Instantanée", k: ["Druide", "Magicien"], x: "Une rafale d'air : pousse des objets, éteint des flammes, claque ou ouvre une porte non verrouillée." },

    /* ---------- Niveau 1 ---------- */
    { n: "Aide", l: 1, s: "Évocation", t: "1 action", r: "9 m", c: "V, S, M", d: "8 heures", k: ["Clerc", "Paladin"], x: "Trois créatures gagnent +5 PV maximum et actuels (15 PV au niveau supérieur)." },
    { n: "Alarme", l: 1, s: "Abjuration", t: "1 minute", r: "9 m", c: "V, S, M", d: "8 heures", k: ["Magicien", "Rôdeur"], x: "Une zone de 6 m déclenche un signal sonore ou mental quand une créature y entre." },
    { n: "Armure du mage", l: 1, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "8 heures", k: ["Magicien", "Ensorceleur"], x: "Protège une créature sans armure : CA de 13 + modificateur de DEX." },
    { n: "Bénédiction", l: 1, s: "Enchantement", t: "1 action", r: "9 m", c: "V, S, M", d: "Concentration, 1 min", k: ["Clerc", "Paladin"], x: "Trois créatures gagnent 1d4 à ajouter à leurs jets d'attaque et de sauvegarde." },
    { n: "Blessure par contact", l: 1, s: "Nécromancie", t: "1 action", r: "Toucher", c: "V, S", d: "Instantanée", k: ["Clerc", "Paladin"], x: "Une attaque au contact chargée d'énergie négative : 3d10 dégâts nécrotiques." },
    { n: "Bond", l: 1, s: "Transmutation", t: "1 action bonus", r: "Toucher", c: "V, S", d: "1 minute", k: ["Druide", "Magicien", "Rôdeur"], x: "La distance de saut de la cible est triée." },
    { n: "Bouclier", l: 1, s: "Abjuration", t: "1 réaction", r: "Personnelle", c: "V, S", d: "1 round", k: ["Magicien", "Ensorceleur"], x: "CA +5 jusqu'au prochain tour et immunité au projectile magique." },
    { n: "Bouclier de la foi", l: 1, s: "Abjuration", t: "1 action bonus", r: "18 m", c: "V, S, M", d: "Concentration, 10 min", k: ["Clerc", "Paladin"], x: "La cible gagne un bonus de +2 à la CA." },
    { n: "Charme-personne", l: 1, s: "Enchantement", t: "1 action", r: "9 m", c: "V, S", d: "1 heure", k: ["Barde", "Clerc", "Druide", "Magicien", "Ensorceleur", "Occultiste", "Rôdeur"], x: "Un humanoïde vous considère comme un ami bienveillant (sauvegarde de SAG) ; il a l'avantage si on l'attaque." },
    { n: "Châtiment divin", l: 1, s: "Évocation", t: "1 action bonus", r: "Personnelle", c: "V", d: "Concentration, 1 min", k: ["Clerc", "Paladin"], x: "Vos armes brillent : +1d4 dégâts radiants à chaque attaque." },
    { n: "Chute douce", l: 1, s: "Transmutation", t: "1 réaction", r: "18 m", c: "V, M", d: "1 minute", k: ["Barde", "Magicien", "Ensorceleur"], x: "Jusqu'à cinq créatures tombent lentement : aucun dégât de chute." },
    { n: "Commandement", l: 1, s: "Enchantement", t: "1 action", r: "18 m", c: "V", d: "1 round", k: ["Clerc", "Paladin"], x: "La cible obéit à un ordre d'un mot : approche, tombe, fuis, recule, halte." },
    { n: "Compréhension des langues", l: 1, s: "Divination", t: "1 action", r: "Personnelle", c: "V, S, M", d: "1 heure", k: ["Barde", "Clerc", "Ensorceleur", "Magicien", "Occultiste"], x: "Vous comprenez toute langue parlée et tout texte écrit." },
    { n: "Créer ou détruire de l'eau", l: 1, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S, M", d: "Instantanée", k: ["Clerc", "Druide", "Magicien", "Ensorceleur"], x: "Crée 40 litres d'eau potable ou fait disparaître la même quantité (pluie au niveau supérieur)." },
    { n: "Détection de la magie", l: 1, s: "Divination", t: "1 action", r: "Personnelle", c: "V, S", d: "Concentration, 10 min", k: ["Barde", "Clerc", "Druide", "Ensorceleur", "Magicien", "Paladin", "Rôdeur", "Occultiste"], x: "Vous ressens la magie proche ; à concentration, vous voyez des auras faibles et identifiez les écoles." },
    { n: "Détection du bien et du mal", l: 1, s: "Divination", t: "1 action", r: "Personnelle", c: "V, S", d: "Concentration, 10 min", k: ["Clerc", "Paladin"], x: "Vous sentez les aberrations, célestes, fiélons, morts-vivants et lieux enchantés proches." },
    { n: "Détection des pensées", l: 1, s: "Divination", t: "1 action", r: "Personnelle", c: "V, S, M", d: "Concentration, 1 min", k: ["Magicien", "Occultiste"], x: "Vous lisez les pensées de surface des créatures dans 9 m (sauvegarde de SAG)." },
    { n: "Déguisement", l: 1, s: "Illusion", t: "1 action", r: "Personnelle", c: "V, S", d: "1 heure", k: ["Barde", "Ensorceleur", "Magicien", "Occultiste", "Rôdeur"], x: "Change votre apparence (vêtements, taille, visage) — pas vos accessoires." },
    { n: "Entrave", l: 1, s: "Enchantement", t: "1 action bonus", r: "Personnelle", c: "V", d: "Concentration, 1 min", k: ["Rôdeur"], x: "Votre prochaine attaque enchevêtre la cible : 1d6 perforant et vitesse réduite à 0." },
    { n: "Feu gras", l: 1, s: "Évocation", t: "1 action", r: "18 m", c: "V", d: "Concentration, 1 min", k: ["Barde", "Druide", "Magicien", "Ensorceleur"], x: "Contour violet : les créatures dedans sont mises en évidence (avantage contre elles)." },
    { n: "Héroïsme", l: 1, s: "Enchantement", t: "1 action", r: "Toucher", c: "V, S", d: "Concentration, 1 min", k: ["Barde", "Magicien", "Ensorceleur"], x: "Immunité à l'état effrayé et PV temporaires égaux au modificateur d'INC de la cible à chaque tour." },
    { n: "Identification", l: 1, s: "Divination", t: "1 minute", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Magicien", "Ensorceleur"], x: "Identifie un objet magique, ses propriétés et les sorts qu'il porte." },
    { n: "Mains brûlantes", l: 1, s: "Évocation", t: "1 action", r: "Personnelle (cône 4,5 m)", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Cône de flammes : 3d6 dégâts de feu (sauvegarde de DEX, moitié)." },
    { n: "Mot de guérison", l: 1, s: "Évocation", t: "1 action bonus", r: "18 m", c: "V", d: "Instantanée", k: ["Barde", "Clerc", "Druide"], x: "Soigne à distance : 1d4 + modificateur d'INC — peut ranimer à 1 PV." },
    { n: "Onde de choc", l: 1, s: "Évocation", t: "1 action", r: "Personnelle (cube 4,5 m)", c: "V, S", d: "Instantanée", k: ["Barde", "Druide", "Magicien", "Ensorceleur"], x: "Onde tonnante : 2d8 dégâts tonitruants + poussée de 3 m (sauvegarde de FOR)." },
    { n: "Projectile magique", l: 1, s: "Évocation", t: "1 action", r: "36 m", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Trois dards d'énergie inesquivables : 1d4+1 dégâts de force chacun (plus de dards au niveau supérieur)." },
    { n: "Protection contre le mal et le bien", l: 1, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 10 min", k: ["Clerc", "Druide", "Magicien", "Ensorceleur", "Paladin", "Occultiste"], x: "La cible est protégée des aberrations, célestes, élémentaires, fiélons et morts-vivants (désavantage, immunité à la possession et à la mise en charme)." },
    { n: "Purifier la nourriture et l'eau", l: 1, s: "Transmutation", t: "1 action", r: "3 m", c: "V, S", d: "Instantanée", k: ["Clerc", "Druide", "Paladin"], x: "Rend comestibles et exempts de poison nourriture et eau dans un rayon de 1,5 m." },
    { n: "Rayon affaiblissant", l: 1, s: "Nécromancie", t: "1 action", r: "9 m", c: "V, S", d: "Concentration, 1 round", k: ["Magicien", "Ensorceleur"], x: "Attaque de sort : 2d4 dégâts nécrotiques et tests de FOR avec désavantage." },
    { n: "Rayon de maladie", l: 1, s: "Nécromancie", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Attaque de sort : 2d8 dégâts de poison ; la cible est empoisonnée jusqu'à la fin de son prochain tour." },
    { n: "Repli expéditif", l: 1, s: "Conjuration", t: "1 action", r: "Personnelle", c: "V, S", d: "Concentration, 10 min", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "L'action Dash vous est disponible à chaque tour de la durée." },
    { n: "Sanctuaire", l: 1, s: "Abjuration", t: "1 action bonus", r: "9 m", c: "V, S, M", d: "1 minute", k: ["Clerc"], x: "Les ennemis doivent réussir un test de SAG pour cibler la créature protégée." },
    { n: "Serviteur invisible", l: 1, s: "Conjuration", t: "1 action", r: "18 m", c: "V, S, M", d: "1 heure", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Un esprit invisible accomplira des tâches simples (port 5 kg, un objet à la fois)." },
    { n: "Soin des blessures", l: 1, s: "Évocation", t: "1 action", r: "Toucher", c: "V, S", d: "Instantanée", k: ["Barde", "Clerc", "Druide", "Paladin", "Rôdeur"], x: "Soigne 1d8 + modificateur d'INC PV (augmente d'1d8 par niveau lancé au-dessus)." },
    { n: "Sommeil", l: 1, s: "Enchantement", t: "1 action", r: "27 m", c: "V, S, M", d: "1 minute", k: ["Barde", "Magicien", "Ensorceleur"], x: "5d8 PV de créatures s'endorment, les plus faibles d'abord (agitation les réveille)." },
    { n: "Trait foudroyant", l: 1, s: "Évocation", t: "1 action", r: "9 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Un arc de foudre : 2d12 dégâts de foudre au premier tour, puis 1d12 à chaque tour si vous maintenez l'action." },
    { n: "Verrou magique", l: 1, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "Jusqu'à dissipation", k: ["Magicien", "Ensorceleur"], x: "Verrouille portes, fenêtres et coffres (DD de crochetage 15 + modificateur d'INC)." },

    /* ---------- Niveau 2 ---------- */
    { n: "Agrandissement/Réduction", l: 2, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S, M", d: "Concentration, 1 min", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Double la taille d'une créature (avantage FOR, dégâts 1d supérieur) ou la réduit de moitié (désavantage FOR, dégâts 1d inférieur)." },
    { n: "Splendeur de l'aigle", l: 2, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Barde", "Magicien", "Ensorceleur"], x: "La cible gagne un avantage sur les tests de CHA et 2 PV temporaires par niveau." },
    { n: "Aveuglement/Sourdité", l: 2, s: "Nécromancie", t: "1 action", r: "Toucher", c: "V", d: "1 minute", k: ["Barde", "Clerc", "Magicien", "Ensorceleur"], x: "Rend une créature aveugle ou sourde (nouvelle sauvegarde à chaque fin de tour)." },
    { n: "Brume", l: 2, s: "Conjuration", t: "1 action", r: "36 m", c: "V, S", d: "Concentration, 1 heure", k: ["Druide", "Magicien", "Ensorceleur", "Rôdeur"], x: "Brouillard sphérique de 6 m qui masque toute vision (obscurité et cécité)." },
    { n: "Crochets magiques", l: 2, s: "Transmutation", t: "1 action", r: "18 m", c: "V", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Ouvre serrures, chaînes, verrous et barrières non magiques (bruit grave audible à 90 m)." },
    { n: "Détection de l'invisibilité", l: 2, s: "Divination", t: "1 action", r: "Personnelle", c: "V, S, M", d: "1 heure", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Vous voyez les créatures et objets invisibles, ainsi que dans le plan Éthéré." },
    { n: "Emprise sur personne", l: 2, s: "Enchantement", t: "1 action", r: "18 m", c: "V, S", d: "Concentration, 1 minute", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Immobilise un humanoïde (sauvegarde de SAG) ; paralytique s'il rate de 5 ou plus." },
    { n: "Force de l'ours", l: 2, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Barde", "Clerc", "Druide", "Paladin"], x: "La cible gagne un avantage sur les tests de FOR, son score passe à 19 si plus faible, et double sa capacité de charge." },
    { n: "Grâce du chat", l: 2, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Rôdeur"], x: "La cible gagne un avantage sur les tests de DEX, son score passe à 19 si plus faible." },
    { n: "Image majeure", l: 2, s: "Illusion", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 10 min", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Illusion visuelle, sonore, olfactive et thermique jusqu'à un cube de 6 m." },
    { n: "Invisibilité", l: 2, s: "Illusion", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste", "Rôdeur"], x: "La cible devient invisible : les attaquants ont un désavantage et elle ne peut être ciblée à vue." },
    { n: "Localiser un objet", l: 2, s: "Divination", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 10 min", k: ["Barde", "Clerc", "Druide", "Magicien", "Paladin", "Rôdeur"], x: "Vous sentez la direction de l'objet familier le plus proche dans 300 m." },
    { n: "Monture", l: 2, s: "Conjuration", t: "1 minute", r: "9 m", c: "V, S", d: "Instantanée", k: ["Paladin"], x: "Invoque une monture céleste ou fiélonne fidèle (cheval, chameau, élan…)." },
    { n: "Obscurité", l: 2, s: "Évocation", t: "1 action", r: "18 m", c: "V, M", d: "Concentration, 10 min", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Sphère d'obscurité magique de 4,5 m — même la vision dans le noir ne la traverse pas." },
    { n: "Passer sans trace", l: 2, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Druide", "Rôdeur"], x: "Le groupe laisse aucune trace et a un avantage en discrétion (+10)." },
    { n: "Pattes d'araignée", l: 2, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "1 heure", k: ["Magicien", "Ensorceleur", "Occultiste", "Rôdeur"], x: "La cible grimpe et se déplace sur les surfaces verticales et au plafond." },
    { n: "Peau d'écorce", l: 2, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Druide", "Rôdeur"], x: "La CA de la cible ne peut descendre sous 16." },
    { n: "Projection d'image", l: 2, s: "Illusion", t: "1 action", r: "Personnelle", c: "V, S", d: "1 minute", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Trois doubles illusoires : chaque attaque contre vous a une chance sur trois de viser un double." },
    { n: "Restauration partielle", l: 2, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S", d: "Instantanée", k: ["Barde", "Clerc", "Druide", "Paladin", "Rôdeur"], x: "Guérit une maladie ou un des états : aveuglé, assourdi, empoisonné, paralysé." },
    { n: "Silence", l: 2, s: "Illusion", t: "1 action", r: "36 m", c: "V, S", d: "Concentration, 10 min", k: ["Barde", "Clerc", "Rôdeur"], x: "Sphère de 6 m où aucun son n'existe : verbaux impossibles, sourdité totale." },
    { n: "Suggestion", l: 2, s: "Enchantement", t: "1 action", r: "9 m", c: "V, M", d: "Concentration, 8 heures", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "La cible poursuit une suggestion raisonnable (sauvegarde de SAG)." },
    { n: "Vision dans le noir", l: 2, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "8 heures", k: ["Druide", "Magicien", "Ensorceleur", "Rôdeur"], x: "La cible voit dans l'obscurité jusqu'à 18 m (teintes de gris)." },
    { n: "Zone de vérité", l: 2, s: "Enchantement", t: "1 action", r: "18 m", c: "V, S", d: "10 minutes", k: ["Barde", "Clerc", "Paladin"], x: "Dans la sphère de 4,5 m, une créature ne peut pas mentir (sauvegarde de CHA pour résister)." },

    /* ---------- Niveau 3 ---------- */
    { n: "Animation des morts", l: 3, s: "Nécromancie", t: "1 minute", r: "3 m", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Anime un squelette ou un zombi obéissant (4 morts-vivants au niveau supérieur)." },
    { n: "Armes spirituelles", l: 3, s: "Évocation", t: "1 action bonus", r: "18 m", c: "V, S", d: "Concentration, 1 minute", k: ["Clerc", "Paladin"], x: "Une arme spectrale flotte et attaque pour 1d8 + INC dégâts (action bonus chaque tour)." },
    { n: "Boule de feu", l: 3, s: "Évocation", t: "1 action", r: "45 m", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Explosion sphérique de 6 m : 8d6 dégâts de feu (sauvegarde de DEX, moitié). +1d6 par niveau supérieur." },
    { n: "Clairvoyance", l: 3, s: "Divination", t: "10 minutes", r: "1,5 km", c: "V, S, M", d: "Concentration, 10 min", k: ["Barde", "Clerc", "Magicien", "Ensorceleur", "Occultiste"], x: "Crée une vue ou une oreille invisible dans un lieu connu ou visible." },
    { n: "Contresort", l: 3, s: "Abjuration", t: "1 réaction", r: "18 m", c: "S", d: "Instantanée", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Interrompt un sort en cours d'incantation (test d'INC contre DD 10 + niveau du sort)." },
    { n: "Croissance épineuse", l: 3, s: "Transmutation", t: "1 action", r: "45 m", c: "V, S", d: "Concentration, 10 minutes", k: ["Druide", "Rôdeur"], x: "Zone de 6 m couverte d'épines : 2d4 dégâts perforants par 1,5 m parcouru, vision masquée." },
    { n: "Dispersion de la magie", l: 3, s: "Abjuration", t: "1 action", r: "36 m", c: "V, S", d: "Instantanée", k: ["Barde", "Clerc", "Druide", "Magicien", "Paladin", "Ensorceleur", "Occultiste"], x: "Termine les sorts de niveau 3 ou inférieur sur une cible (test au-delà)." },
    { n: "Éclair", l: 3, s: "Évocation", t: "1 action", r: "Personnelle (ligne 30 m)", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Une ligne d'éclair : 8d6 dégâts de foudre (sauvegarde de DEX, moitié)." },
    { n: "Envoyer un message", l: 3, s: "Divination", t: "1 action", r: "Illimitée", c: "V, S, M", d: "1 round", k: ["Barde", "Clerc", "Magicien", "Ensorceleur", "Occultiste"], x: "Message de 25 mots à une créature connue sur le même plan, avec réponse possible." },
    { n: "Esprit gardiens", l: 3, s: "Conjuration", t: "1 action", r: "Personnelle (rayon 4,5 m)", c: "V, S, M", d: "Concentration, 10 min", k: ["Clerc", "Paladin"], x: "Des esprits flottent autour de vous : 3d8 dégâts radiants ou nécrotiques aux ennemis dans 4,5 m." },
    { n: "Lumière du jour", l: 3, s: "Évocation", t: "1 action", r: "18 m", c: "V, S", d: "1 heure", k: ["Clerc", "Druide", "Paladin", "Rôdeur", "Magicien", "Ensorceleur"], x: "Lumière vive dans un rayon de 18 m, faible sur 18 m de plus (met fin à l'obscurité magique de niveau inférieur)." },
    { n: "Marche sur l'eau", l: 3, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S, M", d: "1 heure", k: ["Clerc", "Druide", "Paladin", "Rôdeur", "Magicien", "Ensorceleur"], x: "Jusqu'à dix créatures se déplacent sur tout liquide comme sur une surface solide." },
    { n: "Nuage nauséabond", l: 3, s: "Conjuration", t: "1 action", r: "27 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Magicien", "Ensorceleur", "Occultiste", "Barde"], x: "Nuage verdâtre de 6 m : les créatures sont empoisonnées et vomitives (sauvegarde de CON)." },
    { n: "Protection contre l'énergie", l: 3, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S", d: "Concentration, 1 heure", k: ["Clerc", "Druide", "Rôdeur", "Magicien", "Ensorceleur", "Occultiste"], x: "Résistance à un type de dégâts (acide, froid, feu, foudre, tonnerre)." },
    { n: "Rapidité", l: 3, s: "Transmutation", t: "1 action", r: "27 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "La cible : vitesse doublée, +2 CA, avantage en DEX, action supplémentaire (un seul tour)." },
    { n: "Ralentissement", l: 3, s: "Transmutation", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Jusqu'à six créatures : vitesse de moitié, −2 CA et DEX, une action par tour (sauvegarde de SAG)." },
    { n: "Respiration aquatique", l: 3, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S, M", d: "24 heures", k: ["Druide", "Rôdeur", "Magicien", "Ensorceleur"], x: "Jusqu'à dix créatures peuvent respirer sous l'eau." },
    { n: "Terreur", l: 3, s: "Illusion", t: "1 action", r: "Personnelle (cône 9 m)", c: "V, S", d: "Concentration, 1 minute", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Les créatures dans le cône s'enfuient en panique (sauvegarde de SAG)." },
    { n: "Vol", l: 3, s: "Transmutation", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Magicien", "Ensorceleur", "Occultiste", "Barde"], x: "La cible gagne une vitesse de vol de 18 m." },
    { n: "Croissance végétale", l: 3, s: "Transmutation", t: "1 action ou 8 heures", r: "45 m", c: "V, S", d: "Instantanée", k: ["Barde", "Druide", "Rôdeur"], x: "Enrichit un demi-acre de cultures, ou fait pousser une végétation dense dans 30 m." },

    /* ---------- Niveau 4 ---------- */
    { n: "Bannissement", l: 4, s: "Abjuration", t: "1 action", r: "18 m", c: "V, S", d: "Concentration, 1 minute", k: ["Clerc", "Paladin", "Magicien", "Ensorceleur", "Occultiste", "Barde"], x: "Bannit une créature dans un demi-plan inoffensif (sauvegarde de CHA) ; retour à la fin." },
    { n: "Confusion", l: 4, s: "Enchantement", t: "1 action", r: "27 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Les créatures dans la sphère se conduisent de façon aléatoire (agresser, errer, hésiter)." },
    { n: "Contrôle de l'eau", l: 4, s: "Transmutation", t: "1 action", r: "90 m", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Clerc", "Druide", "Magicien", "Ensorceleur"], x: "Montée des eaux, redirection de courant, tourbillon ou inondation." },
    { n: "Divination", l: 4, s: "Divination", t: "1 action", r: "Personnelle", c: "V, S, M", d: "Instantanée", k: ["Clerc", "Paladin"], x: "Un motif ou une entité répond à une question véridique sur un événement à venir." },
    { n: "Éveil", l: 4, s: "Transmutation", t: "8 heures", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Druide"], x: "Une bête gagne l'intelligence 10, la parole et deux langues ; une plante est animée." },
    { n: "Fantasmagorie", l: 4, s: "Illusion", t: "1 action", r: "27 m", c: "V, S", d: "Concentration, 1 minute", k: ["Magicien", "Occultiste"], x: "La cible voit un cauchemar : 4d10 dégâts psychiques par tour si elle rate sa sauvegarde de SAG." },
    { n: "Grande invisibilité", l: 4, s: "Illusion", t: "1 action", r: "Toucher", c: "V, S", d: "Concentration, 1 minute", k: ["Barde", "Magicien", "Ensorceleur"], x: "La cible devient invisible sans avoir besoin de concentration." },
    { n: "Liberté de mouvement", l: 4, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "1 heure", k: ["Barde", "Clerc", "Druide", "Rôdeur"], x: "Immunité aux effets qui entravent, paralysent ou restreignent le déplacement." },
    { n: "Mur de feu", l: 4, s: "Évocation", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Mur de flammes : 5d8 dégâts de feu aux créatures qui le traversent ou commencent leur tour dedans." },
    { n: "Mur de force", l: 4, s: "Évocation", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Magicien"], x: "Une barrière invisible et indestructible (mur, dôme, sphère ou sol)." },
    { n: "Mur de pierre", l: 4, s: "Évocation", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Crée un mur de pierre de 15 cm d'épaisseur, jusqu'à 6 panneaux de 3 m." },
    { n: "Nuage mortel", l: 4, s: "Conjuration", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Nuage jaunâtre de 6 m : 8d8 dégâts de poison (sauvegarde de CON, moitié)." },
    { n: "Passage dimensionnel", l: 4, s: "Conjuration", t: "1 action", r: "15 m", c: "V", d: "Instantanée", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Téléportation instantanée jusqu'à 15 m, même à travers une paroi mince." },
    { n: "Peau de pierre", l: 4, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "Concentration, 1 heure", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Rôdeur", "Occultiste"], x: "La cible résiste : dégâts d'armes non magiques réduits de moitié (3d8 si M coûteuse)." },
    { n: "Polymorphe", l: 4, s: "Transmutation", t: "1 action", r: "18 m", c: "V, S, M", d: "Concentration, 1 heure", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Transforme une créature en bête de FP 0 ou moins (sauvegarde de SAG)." },

    /* ---------- Niveau 5 ---------- */
    { n: "Animation d'objets", l: 5, s: "Transmutation", t: "1 action", r: "36 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Anime jusqu'à dix objets non portés qui obéissent à vos ordres." },
    { n: "Apparence", l: 5, s: "Illusion", t: "1 action", r: "9 m", c: "V, S", d: "8 heures", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Change l'apparence de chaque créature choisie dans un rayon de 9 m." },
    { n: "Cône de froid", l: 5, s: "Évocation", t: "1 action", r: "Personnelle (cône 18 m)", c: "V, S, M", d: "Instantanée", k: ["Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Un souffle glacial : 8d8 dégâts de froid (sauvegarde de CON, moitié)." },
    { n: "Communion", l: 5, s: "Divination", t: "1 minute", r: "Personnelle", c: "V, S, M", d: "1 minute", k: ["Clerc", "Paladin"], x: "Contact avec votre divinité : jusqu'à trois questions oui/non véridiques." },
    { n: "Conjuration d'élémentaire", l: 5, s: "Conjuration", t: "1 minute", r: "18 m", c: "V, S, M", d: "Concentration, 1 heure", k: ["Druide", "Magicien", "Ensorceleur"], x: "Invoque un élémentaire (air, terre, feu ou eau) obéissant." },
    { n: "Création", l: 5, s: "Illusion", t: "1 minute", r: "9 m", c: "V, S, M", d: "Spéciale", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Crée de la matière inanimée végétale, minérale ou métallique." },
    { n: "Emprise sur monstre", l: 5, s: "Enchantement", t: "1 action", r: "27 m", c: "V, S", d: "Concentration, 1 minute", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Immobilise toute créature (sauvegarde de SAG) ; paralytique si échec de 5 ou plus." },
    { n: "Fléau d'insectes", l: 5, s: "Conjuration", t: "1 action", r: "90 m", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Clerc", "Druide"], x: "Nuée de 24 m de côté : 4d10 dégâts perforants par tour, vision masquée." },
    { n: "Guérison de masse", l: 5, s: "Évocation", t: "1 action", r: "18 m", c: "V, S", d: "Instantanée", k: ["Barde", "Clerc", "Druide"], x: "Jusqu'à six créatures guérissent de 3d8 + INC PV chacune." },
    { n: "Modifier la mémoire", l: 5, s: "Enchantement", t: "1 action", r: "9 m", c: "V, S", d: "Concentration, 1 minute", k: ["Barde", "Occultiste"], x: "Resculpte le souvenir des 24 dernières heures d'une créature." },
    { n: "Passe-muraille", l: 5, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S, M", d: "1 minute", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Un passage de 2 m traverse les murs et surfaces (jusqu'à 6 m d'épaisseur)." },
    { n: "Ranimer les morts", l: 5, s: "Nécromancie", t: "1 heure", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Clerc", "Paladin"], x: "Rend la vie à une créature morte depuis moins de 10 jours (malédiction de retour possible)." },
    { n: "Régénération", l: 5, s: "Transmutation", t: "1 minute", r: "Toucher", c: "V, S, M", d: "1 heure", k: ["Barde", "Clerc", "Druide"], x: "La cible récupère 4d8+15 PV et repousse un membre perdu ; se réveille à 1 PV." },
    { n: "Réincarnation", l: 5, s: "Nécromancie", t: "1 heure", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Druide"], x: "Ramène la créature à la vie dans un nouveau corps (race aléatoire)." },
    { n: "Répulsion", l: 5, s: "Abjuration", t: "1 action", r: "Personnelle (rayon 18 m)", c: "V, S", d: "Concentration, 1 minute", k: ["Magicien", "Ensorceleur"], x: "Un champ vous protège : les créatures ne peuvent s'approcher qu'en réussissant un test de FOR." },
    { n: "Restauration supérieure", l: 5, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Clerc", "Druide"], x: "Met fin à un épuisement, une charme, une pétrification ou une malédiction." },
    { n: "Télékinésie", l: 5, s: "Transmutation", t: "1 action", r: "18 m", c: "V, S", d: "Concentration, 10 minutes", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Déplace une créature ou un objet de 500 kg par la pensée, chaque tour." },
    { n: "Vision à distance", l: 5, s: "Divination", t: "10 minutes", r: "Personnelle", c: "V, S, M", d: "Concentration, 10 minutes", k: ["Barde", "Clerc", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Vous voyez et entendez autour d'une créature connue (elle peut remarquer la divination)." },

    /* ---------- Niveau 6 ---------- */
    { n: "Chaîne d'éclairs", l: 6, s: "Évocation", t: "1 action", r: "45 m", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Éclair principal 10d8 foudre, puis deux arcs vers des cibles proches (3d8 chacune)." },
    { n: "Cercle de mort", l: 6, s: "Nécromancie", t: "1 action", r: "45 m", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Une sphère de négativité : 8d6 dégâts nécrotiques aux créatures dans 18 m." },
    { n: "Création de morts-vivants", l: 6, s: "Nécromancie", t: "1 minute", r: "3 m", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Crée des goules (ou squelettes, zombies, momies au niveau supérieur) sous vos ordres." },
    { n: "Désintégration", l: 6, s: "Transmutation", t: "1 action", r: "18 m", c: "V, S, M", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Attaque de sort : 10d6+40 dégâts de force — la créature réduite à 0 PV devient poussière." },
    { n: "Guérison suprême", l: 6, s: "Évocation", t: "1 action", r: "Toucher", c: "V, S", d: "Instantanée", k: ["Barde", "Clerc", "Druide"], x: "La cible récupère 70 PV et se libère de l'aveuglement, de la surdité et des maladies." },
    { n: "Interdiction", l: 6, s: "Abjuration", t: "1 heure", r: "Toucher", c: "V, S, M", d: "1 jour", k: ["Clerc", "Paladin"], x: "Délimite une zone interdite aux morts-vivants, fiélons, célestes et élémentaires." },
    { n: "Lien planaire", l: 6, s: "Abjuration", t: "1 heure", r: "18 m", c: "V, S, M", d: "24 heures", k: ["Barde", "Clerc", "Magicien", "Ensorceleur", "Occultiste"], x: "Lie un élémentaire, un fiélon ou un céleste : il doit obéir à vos ordres." },
    { n: "Projection d'image programmée", l: 6, s: "Illusion", t: "1 action", r: "36 m", c: "V, S, M", d: "Jusqu'à dissipation", k: ["Magicien", "Ensorceleur"], x: "Illusion complexe qui se déclenche quand une condition est remplie." },
    { n: "Rayon de soleil", l: 6, s: "Évocation", t: "1 action", r: "Personnelle (ligne 18 m)", c: "V, S, M", d: "Concentration, 1 minute", k: ["Druide", "Magicien", "Ensorceleur"], x: "Un rayon brûlant : 8d8 dégâts radiants (sauvegarde de CON, moitié) et aveuglement." },
    { n: "Résurrection", l: 6, s: "Nécromancie", t: "1 heure", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Clerc", "Paladin"], x: "Ramène à la vie une créature morte depuis moins d'un siècle (−4 à tous les tests jusqu'au repos)." },
    { n: "Transport par plantes", l: 6, s: "Conjuration", t: "1 action", r: "3 m", c: "V, S", d: "1 round", k: ["Druide"], x: "Entrez dans un arbre et ressortez d'un arbre jumeau, jusqu'à 500 m." },
    { n: "Vision vraie", l: 6, s: "Divination", t: "1 action", r: "Toucher", c: "V, S, M", d: "1 heure", k: ["Barde", "Clerc", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "La cible voit les choses telles qu'elles sont : invisibilité, illusions, forme originelle, éthéré." },

    /* ---------- Niveau 7 ---------- */
    { n: "Cercle de téléportation", l: 7, s: "Conjuration", t: "1 minute", r: "3 m", c: "V, M", d: "1 round", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Crée un cercle permanent vers une destination connue pour le groupe." },
    { n: "Inversion de la gravité", l: 7, s: "Transmutation", t: "1 action", r: "30 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Les créatures dans un rayon de 12 m tombent vers le ciel." },
    { n: "Passage planaire", l: 7, s: "Conjuration", t: "1 action", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Clerc", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Vous et jusqu'à huit alliés voyagez vers un autre plan de l'existence." },
    { n: "Simulacre", l: 7, s: "Illusion", t: "12 heures", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Magicien"], x: "Crée un double de glace semi-fonctionnel d'une créature, capable de ne lancer qu'un sort." },
    { n: "Tempête de feu", l: 7, s: "Évocation", t: "1 action", r: "45 m", c: "V, S", d: "Instantanée", k: ["Clerc", "Druide"], x: "Sept colonnes de flammes de 3 m : 7d10 dégâts de feu chacune (sauvegarde de DEX, moitié)." },
    { n: "Téléportation", l: 7, s: "Conjuration", t: "1 action", r: "3 m", c: "V", d: "Instantanée", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Téléporte jusqu'à huit créatures vers une destination connue (précision variable)." },

    /* ---------- Niveau 8 ---------- */
    { n: "Clone", l: 8, s: "Nécromancie", t: "1 heure", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Magicien"], x: "Cultive un clone : si vous mourez, votre esprit y est transféré." },
    { n: "Contrôle du climat", l: 8, s: "Transmutation", t: "10 minutes", r: "Personnelle", c: "V, S, M", d: "Concentration, 8 heures", k: ["Clerc", "Druide"], x: "Change la météo dans un rayon de 8 km : pluie, brouillard, neige, chaleur, vent." },
    { n: "Demi-plan", l: 8, s: "Conjuration", t: "1 action", r: "18 m", c: "S", d: "1 heure", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Crée une porte vers une pièce d'archive de 9 m dans un plan de la brume." },
    { n: "Esprit vide", l: 8, s: "Abjuration", t: "1 action", r: "Toucher", c: "V, S", d: "24 heures", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Immunité aux dégâts psychiques, à la divination et à la mise en charme." },
    { n: "Formes animales", l: 8, s: "Transmutation", t: "1 action", r: "9 m", c: "V, S", d: "24 heures", k: ["Barde", "Druide"], x: "Jusqu'à huit créatures se transforment en bêtes de CR ≤ 1 (ou ≤ 2 pour le druide)." },
    { n: "Incarcération", l: 8, s: "Abjuration", t: "1 action", r: "18 m", c: "V, S, M", d: "Jusqu'à dissipation", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Emprisonne une créature sous la terre, dans une gemme, une chaîne, une cage ou un sommeil." },
    { n: "Mot de pouvoir étourdir", l: 8, s: "Enchantement", t: "1 action", r: "18 m", c: "V", d: "Instantanée", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Une créature de 150 PV ou moins est étourdie jusqu'à la fin de votre prochain tour." },
    { n: "Tsunami", l: 8, s: "Conjuration", t: "1 minute", r: "Vue", c: "V, S", d: "Concentration, 6 rounds", k: ["Druide"], x: "Une vague de 90 m de large déferle : 6d10 dégâts contondants et renversement." },

    /* ---------- Niveau 9 ---------- */
    { n: "Arrêt du temps", l: 9, s: "Transmutation", t: "1 action", r: "Personnelle", c: "V", d: "Instantanée", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Le temps s'arrête pour 1d4+1 tours : vous agissez librement, les autres sont figés." },
    { n: "Météores", l: 9, s: "Évocation", t: "1 action", r: "1,5 km", c: "V, S", d: "Instantanée", k: ["Magicien", "Ensorceleur"], x: "Quatre météores de 12 m : 20d6 feu + 20d6 contondant chacun (sauvegarde de DEX)." },
    { n: "Mot de pouvoir tuer", l: 9, s: "Enchantement", t: "1 action", r: "18 m", c: "V", d: "Instantanée", k: ["Barde", "Magicien", "Ensorceleur", "Occultiste"], x: "Une créature de 100 PV ou moins meurt instantanément." },
    { n: "Portail", l: 9, s: "Conjuration", t: "1 action", r: "18 m", c: "V, S, M", d: "Concentration, 1 minute", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Un portail circulaire de 3 m vers un lieu ou un plan, nommable ou pensé." },
    { n: "Pressentiment", l: 9, s: "Divination", t: "1 minute", r: "Personnelle", c: "V, M", d: "8 heures", k: ["Barde", "Druide", "Magicien", "Ensorceleur", "Occultiste"], x: "Vous percevez les attaques à venir : quasi-immunité (jamais surpris, avantage général)." },
    { n: "Souhait", l: 9, s: "Conjuration", t: "1 action", r: "Personnelle", c: "V", d: "Instantanée", k: ["Magicien", "Ensorceleur", "Occultiste"], x: "Le sort le plus puissant : duplique n'importe quel sort de niveau 8 ou moins, ou modifie la réalité (avec des conséquences)." },
    { n: "Véritable résurrection", l: 9, s: "Nécromancie", t: "1 heure", r: "Toucher", c: "V, S, M", d: "Instantanée", k: ["Barde", "Clerc", "Paladin"], x: "Ramène à la vie même des cendres : aucun mal de résurrection, mais dépense de 9e niveau." },
  ];

  /* Tables d'emplacements de sorts (PHB 5e) */
  const FULL_SLOTS = {
    1: [2], 2: [3], 3: [4, 2], 4: [4, 3], 5: [4, 3, 2], 6: [4, 3, 3], 7: [4, 3, 3, 1],
    8: [4, 3, 3, 2], 9: [4, 3, 3, 3, 1], 10: [4, 3, 3, 3, 2], 11: [4, 3, 3, 3, 2, 1],
    12: [4, 3, 3, 3, 2, 1], 13: [4, 3, 3, 3, 2, 1, 1], 14: [4, 3, 3, 3, 2, 1, 1],
    15: [4, 3, 3, 3, 2, 1, 1, 1], 16: [4, 3, 3, 3, 2, 1, 1, 1],
    17: [4, 3, 3, 3, 2, 1, 1, 1, 1], 18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
    19: [4, 3, 3, 3, 3, 2, 1, 1, 1], 20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
  };
  const FULL_CASTERS = ["Barde", "Clerc", "Druide", "Ensorceleur", "Magicien"];
  const HALF_CASTERS = ["Paladin", "Rôdeur"];

  function casterType(cls) {
    if (FULL_CASTERS.includes(cls)) return "full";
    if (HALF_CASTERS.includes(cls)) return "half";
    if (cls === "Occultiste") return "pact";
    return null;
  }

  /* Retourne [{level, max}, …] pour la classe et le niveau donnés */
  function slotsFor(cls, level) {
    const type = casterType(cls);
    level = Math.max(1, Math.min(20, +level || 1));
    if (type === "full") return (FULL_SLOTS[level] || []).map((max, i) => ({ level: i + 1, max }));
    if (type === "half") {
      const row = FULL_SLOTS[Math.min(20, Math.ceil(level / 2))] || [];
      return row.map((max, i) => ({ level: i + 1, max }));
    }
    if (type === "pact") {
      const count = level < 2 ? 1 : level < 11 ? 2 : level < 17 ? 3 : 4;
      return [{ level: Math.min(5, Math.ceil(level / 2)), max: count }];
    }
    return [];
  }

  /* Recherche : q (nom/description), opts {cls, level} */
  function search(q, opts) {
    const o = opts || {};
    const needle = String(q || "").trim().toLowerCase();
    return SPELLS.filter(sp => {
      if (o.cls && !sp.k.includes(o.cls)) return false;
      if (o.level !== null && o.level !== undefined && o.level !== "" && sp.l !== +o.level) return false;
      if (needle && !(sp.n.toLowerCase().includes(needle) || sp.x.toLowerCase().includes(needle))) return false;
      return true;
    });
  }

  const LEVEL_LABELS = ["Tour de magie", "Niv 1", "Niv 2", "Niv 3", "Niv 4", "Niv 5", "Niv 6", "Niv 7", "Niv 8", "Niv 9"];

  /* Navigateur partagé MJ / joueur — cb(sp) optionnel (bouton « Ajouter ») */
  function openGrimoire(cb) {
    if (typeof openModal !== "function" || typeof esc !== "function") return;
    const classes = ["Barde", "Clerc", "Druide", "Ensorceleur", "Magicien", "Occultiste", "Paladin", "Rôdeur"];
    const backdrop = openModal("📖 Grimoire — " + SPELLS.length + " sorts SRD", `
      <div class="row" style="flex-wrap:wrap;gap:.4rem;margin-bottom:.6rem">
        <input id="grim-q" placeholder="🔍 Rechercher un sort…" style="flex:1;min-width:140px">
        <select id="grim-cls" style="width:auto"><option value="">Toutes les classes</option>${classes.map(c => `<option>${c}</option>`).join("")}</select>
        <select id="grim-lvl" style="width:auto"><option value="">Tous les niveaux</option>${LEVEL_LABELS.map((lb, i) => `<option value="${i}">${lb}</option>`).join("")}</select>
      </div>
      <div id="grim-list" class="scroll-y" style="max-height:340px"></div>
    `);
    const modal = backdrop.querySelector(".modal");
    const list = modal.querySelector("#grim-list");
    const q = modal.querySelector("#grim-q");
    const cls = modal.querySelector("#grim-cls");
    const lvl = modal.querySelector("#grim-lvl");
    function showDetail(sp) {
      if (!sp) return;
      openModal(sp.n, `
        <div class="tiny" style="line-height:1.7">
          <p><strong>Niveau :</strong> ${LEVEL_LABELS[sp.l]} · <strong>École :</strong> ${esc(sp.s)}</p>
          <p><strong>Incantation :</strong> ${esc(sp.t)} · <strong>Portée :</strong> ${esc(sp.r)} · <strong>Composantes :</strong> ${esc(sp.c)}</p>
          <p><strong>Durée :</strong> ${esc(sp.d)}</p>
          <p><strong>Classes :</strong> ${sp.k.join(", ")}</p>
          <hr><p>${esc(sp.x)}</p>
        </div>`, (m) => {
        if (cb && !m.querySelector("#grim-add")) {
          const ok = document.createElement("button");
          ok.className = "primary"; ok.id = "grim-add"; ok.textContent = "Ajouter";
          ok.addEventListener("click", () => { cb(sp); const bd = m.closest(".modal-backdrop"); if (bd && bd.__gsClose) bd.__gsClose(); else if (bd) bd.remove(); });
          m.querySelector(".modal-actions").prepend(ok);
        }
      });
    }
    function renderList() {
      const res = search(q.value, { cls: cls.value, level: lvl.value });
      list.innerHTML = res.length
        ? res.map(sp => `
            <div class="list-item" data-grim="${esc(sp.n)}">
              <div class="grow" data-grim-open="${esc(sp.n)}" style="cursor:pointer"><strong>${esc(sp.n)}</strong>
                <span class="badge purple">${LEVEL_LABELS[sp.l]}</span>
                <span class="tiny muted">${esc(sp.s)} · ${esc(sp.t)} · ${esc(sp.r)} · ${esc(sp.d)}</span>
                <div class="tiny muted">${sp.k.join(", ")}</div></div>
              <button class="small ghost icon" data-grim-info="${esc(sp.n)}" title="Détails">👁️</button>
            </div>`).join("")
        : `<div class="empty">Aucun sort ne correspond.</div>`;
      list.querySelectorAll("[data-grim-info]").forEach(b =>
        b.addEventListener("click", () => showDetail(SPELLS.find(s => s.n === b.dataset.grimInfo))));
      list.querySelectorAll("[data-grim-open]").forEach(g =>
        g.addEventListener("click", () => showDetail(SPELLS.find(s => s.n === g.dataset.grimOpen))));
    }
    q.addEventListener("input", renderList);
    cls.addEventListener("change", renderList);
    lvl.addEventListener("change", renderList);
    renderList();
  }

  return { SPELLS, SCHOOLS, LEVEL_LABELS, slotsFor, casterType, search, openGrimoire };
})();

window.SpellLibrary = SpellLibrary;
