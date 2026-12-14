# 🐉 Griffes & Sortilèges — Gestionnaire de sessions D&D

Application web (100 % statique, sans dépendance ni installation) pour créer et gérer des sessions de Donjons & Dragons 5e édition, avec un **mode Maître du Jeu** complet et un **mode Joueur**. Interface inspirée de Roll20 et AideDND, en français.

## Lancement

Aucune compilation : servez simplement le dossier.

```bash
cd D-DTestPerso
python3 -m http.server 4242
# puis ouvrir http://localhost:4242
```

### Multijoueur multi-appareils (optionnel, v6.0)

Pour partager les campagnes en direct entre plusieurs appareils (MJ sur un PC, joueurs sur téléphone/tablette), utilisez le serveur Node fourni (zéro dépendance) :

```bash
cd D-DTestPerso
node server.js 4242
# MJ   : http://localhost:4242/#/dm/<campagne>
# Autres appareils sur le même Wi-Fi : http://<ip-du-pc>:4242
```

Chaque sauvegarde est diffusée en temps réel (SSE) et mise en miroir dans `data-sessions.json`. Sans ce serveur, tout fonctionne comme avant (localStorage local).

## Installer avec CasaOS / Docker (recommandé)

L'application peut tourner en permanence sur votre machine via Docker, et s'intégrer à **CasaOS** comme n'importe quelle autre app. Les données (campagnes SQLite + images/musiques téléversées) sont alors stockées **sur le disque** dans le dossier `data/` et survivent aux redémarrages.

### Méthode A — en ligne de commande

1. Récupérer le dépôt :

```bash
cd ~
git clone -b main https://github.com/EnzoRpn/D-DTestPerso.git DnD7
cd DnD7
```

2. Construire et lancer le conteneur (port **4242**) :

```bash
docker compose up -d --build
```

3. Ouvrir `http://<ip-de-votre-pc>:4242` (sur le PC lui-même : `http://localhost:4242`).

Les données sont persistées dans `~/DnD7/data/` (base SQLite + `uploads/`). **Pour tout sauvegarder, copiez simplement ce dossier.**

4. Mettre à jour vers une nouvelle version :

```bash
cd ~/DnD7
git pull origin main
docker compose up -d --build
```

Les données existantes sont conservées (elles vivent dans `data/`, hors du conteneur).

### Méthode B — via l'interface CasaOS

1. Ouvrir CasaOS → **Apps** (Applications) → bouton **＋** en haut à droite → **Custom Install** (Installation personnalisée).
2. Choisir l'onglet **Docker Compose** (pas « Image ») et coller le contenu du fichier [`docker-compose.yml`](docker-compose.yml) du dépôt.
3. Facultatif : dans l'onglet « Paramètres », vérifier le port (`4242`) et le dossier de données (`./data`).
4. Cliquer sur **Install / Deploy**. L'app « Griffes & Sortilèges » apparaît dans le tableau de bord CasaOS et démarre automatiquement à chaque démarrage du PC.
5. Cliquer sur l'icône de l'app dans CasaOS pour l'ouvrir sur le port 4242.

> Le conteneur utilise `node:24-alpine` et l'API native `node:sqlite` : aucune dépendance à installer, l'image fait quelques dizaines de Mo.

### Sans Docker (Node seul)

```bash
node server.js 4242
```

La base SQLite et les fichiers téléversés sont alors créés dans le dossier de l'application (variable d'environnement `DATA_DIR` pour choisir un autre emplacement).

Si le port 4242 est déjà occupé, deux options :

```bash
# Choisir un autre port libre, par exemple :
python3 -m http.server 4243

# Ou laisser Python choisir automatiquement un port libre :
python3 -m http.server 0
# → le port choisi s'affiche, ex : Serving HTTP on 0.0.0.0 port 41237
```

> Sous Windows, `py -m http.server 4242` fonctionne aussi.

(Ouvrir directement `index.html` dans un navigateur fonctionne aussi.)

## Mode Maître du Jeu (`#/dm/<campagne>`)

| Onglet | Fonctions |
|---|---|
| 🗺️ **Cartes** | Éditeur de cartes multi-grilles : **murs reliés en 3D, eau avec écume de rive, lave, portes détaillées, fosses, terrain difficile, arbres 🌳, rochers 🪨, escaliers 🪜** ; peinture au clic-glisser avec **pinceau réglable (1 case, 3×3, 5×5), clic droit = effacer, annulation Ctrl+Z** ; **placement répétable des jetons avec aperçu fantôme** (suivant la souris, Échap pour quitter) ; **règle de distance 📏** (cases / mètres / pieds) ; **5 thèmes visuels** (donjon, plaine, caverne, désert, neige) avec textures détaillées par thème (dalles & fissures, touffes d'herbe & fleurs, aspérités & cristaux, dunes, paillettes de neige) et vignette d'ambiance ; **brouillard de guerre** (voile côté MJ, masquage total côté joueur) ; **outil ping 📍** pour signaler un point ; **décor & obstacles** (arbres, rochers, coffres, tonneaux…) ; jetons déplaçables avec PV/CA, masquage individuel, tailles multiples ; **PV affichés au-dessus des jetons** (PJ par défaut, monstres/PNJ au choix du MJ, globalement ou jeton par jeton) ; gestion de plusieurs cartes par campagne |
| 📖 **Bestiaire** | 15 créatures SRD pré-chargées (gobelin → dragon rouge jeune) avec stats, actions et capacités ; création/édition/duplication de monstres personnalisés ; lancement de dés de dégâts ; placement sur carte ou ajout au combat en un clic |
| ⚔️ **Combat** | Tracker d'initiative : ajout depuis bestiaire, jetons ou PJ ; initiative pour tous (d20 + DEX) triée ; rounds et tours ; PV (±1, ±5, champ libre) ; 13 états (à terre, poisonné…) ; **synchronisation PV ↔ jetons ↔ fiches PJ** |
| 👥 **Personnages** | Vue d'ensemble des fiches des joueurs, édition MJ, placement sur la carte |
| 🎲 **Dés & Notes** | Plateau de dés (d4→d100, notation libre `2d6+3`, avantage/désavantage), journal de dés partagé avec les joueurs, notes de session auto-sauvegardées |

## Mode Joueur (`#/player/<campagne>`)

- **Fiche** : 6 caractéristiques avec modificateurs et jets rapides, 18 compétences (maîtrises + bonus de compétence selon le niveau), PV/CA/vitesse, bourse, équipement, traits, notes personnelles
- **Équipement SRD 5.1** : choix d'armure (11 armures) et de bouclier avec **CA calculée automatiquement** (plafond de DEX, armures lourdes) ; **34 armes SRD** ajoutées en un clic avec **bonus d'attaque et dégâts calculés selon les règles** (FOR en mêlée, DEX à distance, finesse = max(FOR, DEX), bonus de maîtrise selon le niveau), exportables vers les attaques rapides
- **Carte** : vue en lecture seule avec brouillard appliqué, ordre d'initiative visible en combat, **ping 📍** pour signaler un point au groupe, PV visibles au-dessus de son jeton
- **Dés** : plateau complet + attaques rapides (« Toucher » / « Dégâts ») et tests de compétences
- **Sorts & Attaques** : gestion complète, suggestions de sorts SRD

## Comptes utilisateurs

- Création de compte (pseudo + mot de passe) depuis la barre du haut, **connexion/déconnexion**
- Les mots de passe sont **hachés avec SHA-256 et un sel aléatoire** (Web Crypto) — jamais stockés en clair
- Les campagnes créées sont marquées du nom de leur propriétaire

## Données

- **Avec le serveur Node / Docker** : campagnes dans une base **SQLite** (`data/sessions.db`, ou JSON de secours) et fichiers téléversés (images, musiques) sur le **disque** dans `data/uploads/` — tout tient dans le dossier `data/`, facile à sauvegarder.
- **Sans serveur** : sauvegarde automatique dans le `localStorage` du navigateur (par campagne) ; les images personnalisées sont stockées en dataURL (limitées à ~1,5 Mo).
- **Export / import JSON** d'une campagne pour partager ou sauvegarder
- Aucune donnée ne quitte votre machine (le serveur ne parle qu'à votre réseau local).

## Assets

Les icônes SVG du dossier `assets/icons/` proviennent de [game-icons.net](https://game-icons.net/) sous licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) — voir `assets/icons/LICENSE.md`. Les textures de terrain sont générées procéduralement (aucune image externe requise).

## Nouveautés v7.0 — serveur robuste, Docker/CasaOS, immersion

| # | Fonctionnalité | Où la trouver |
|---|---|---|
| 1 | **Base de données SQLite** côté serveur (`node:sqlite`, zéro dépendance) avec migration automatique de l'ancien JSON ; fallback JSON si indisponible | Automatique avec `node server.js` ou Docker (dossier `data/`) |
| 2 | **Images et musiques stockées sur le disque** (`data/uploads/`) au lieu de gros JSON : téléversement via le serveur, servi en `/uploads/`, whitelist d'extensions, 20 Mo max | Inspecteur de jeton → 🖼️ Image ; Handouts ; Bibliothèque musicale |
| 3 | **Synchronisation par diff** : seules les campagnes réellement modifiées circulent entre appareils (hash par campagne) — réseau et CPU réduits, idéal pour les longues sessions | Automatique dès que le serveur est utilisé |
| 4 | **Ligne de vue & éclairage dynamique** : murs et portes bloquent la vision, halo de lumière autour de chaque PJ, zones hors de vue assombries (bouton 💡 « Éclairage ») | Barre de la carte MJ → 💡 ; les joueurs voient l'éclairage si activé |
| 5 | **Chat intégré** MJ ⇄ joueurs (messages conservés dans la campagne, 200 derniers) | Onglet 🎲 Dés & Notes côté MJ ; onglet 💬 Table côté joueur |
| 6 | **États automatiques** : Entravé/Paralysé bloquent le déplacement du jeton, Aveuglé réduit la vision, 0 PV = jeton grisé ☠️ + entrée au chronique ; puces d'états dans l'inspecteur | Tracker de combat → états ; l'effet s'applique tout seul sur la carte |
| 7 | **Import de personnage JSON** (format tolérant : D&D Beyond, AideDND, exports maison) | Côté MJ : bouton « Importer » (onglet 👥) ; côté joueur : bouton « Importer un JSON » |
| 8 | **Handouts partagés** : documents (texte, image, carte) poussés aux joueurs avec notification sonore et popup | Onglet MJ 📜 Handouts ; onglet joueur 📋 Table |
| 9 | **Chronique de campagne** : journal automatique (rencontres, trésors, morts, combat) + entrées manuelles, 200 dernières | Onglet MJ ⏳ Chronique |
| 10 | **Playlist musicale téléversée** (mp3/ogg/wav/m4a) : MJ diffuse, joueurs écoutent en un clic (respect des règles d'autoplay des navigateurs) | Onglet MJ 🎵 Musique ; carte « Écouter » côté joueur |
| 11 | **Statistiques de table** : dés lancés, critiques et échecs par personne | Onglet MJ 🎲 Dés & Notes → panneau 📊 Stats |
| 12 | **Performances longues sessions** : rafraîchissement incrémental des terrains, mise à jour ciblée du DOM des jetons, déplacement au `requestAnimationFrame` | Automatique (aucun réglage) |
| 13 | **Installation Docker / CasaOS** en un `docker compose up -d --build` | Voir « Installer avec CasaOS / Docker » ci-dessus |

## Nouveautés v8.0 — son & direction artistique

| # | Amélioration | Détail |
|---|---|---|
| 1 | **Ambiances sonores réelles** (fichiers WAV de ~50 s en boucle, seamless) : feu de torche qui crépite (donjon), gouttes d'eau en écho (caverne), brise et oiseaux (plaine), vent de sable (désert), blizzard (neige), pluie (météo pluie), pluie + tonnerre (météo orage) | La couche météo se superpose automatiquement au thème de la carte ; fallback sur le drone synthétisé si le fichier ne charge pas |
| 2 | **Volume d'ambiance réglable** | Curseur dans la barre du haut (mémorisé) |
| 3 | **Portraits de monstres HD 512×512** (15 créatures, style emblème médiéval) | Bestiaire, fiches et jetons photo |
| 4 | **Textures de sol 512×512** plus fines (dalles/cracks, herbes/fleurs, rochers/cristaux, dunes/stries, neige/sparkles) | Les 5 thèmes de carte |
| 5 | **Nouvelle bannière d'accueil** (table du MJ, bougies, parchemin, dés) | Page d'accueil |
| 6 | **Direction artistique « Grand Grimoire »** : typographie small-caps, titres dorés en dégradé, panneaux à liseré intérieur, boutons or en relief, onglets segmentés, modales ornées, bulles de chat, frise de chronique, journal de dés stylé, scrollbars et toasts à thème | Partout |

## Nouveautés v23.0 — « Combat de niveau Foundry »

Dix mécaniques de combat issues des meilleurs VTT (Foundry, Roll20) :

| # | Mécanique | Où |
|---|---|---|
| 1 | **Ciblage + dégâts automatiques** : désignez une cible par combattant (menu 🎯) ; l'attaque est jetée contre sa CA, les dégâts sont infligés automatiquement (critique = dés doublés, échec = 0) | Tracker d'initiative |
| 2 | **Concentration (MJ)** : bouton 🌀 « sort maintenu » ; chaque dégât subi déclenche une sauvegarde CON (DD max(10 ; dégâts/2)), échec = concentration perdue et consignée | Ligne de combattant |
| 3 | **Actions légendaires** : compteur ⭐ 0/3 par combattant (+/−), rechargé automatiquement à chaque round | Ligne de combattant |
| 4 | **Recharge (5-6)** : les attaques « Recharge 5-6 » tirent un d6 après usage ; ≥ 5 = réutilisable, sinon indisponible jusqu'au round suivant (bouton marqué ⏳) | Macros d'attaque |
| 5 | **Initiative groupée** : bouton 🧬 — tous les monstres identiques partagent la même initiative (un seul jet par type) | Barre du tracker |
| 6 | **Défaite automatique** : une créature à 0 PV est marquée ☠️ Défaite (ligne grisée), relevée si soignée | Tracker |
| 7 | **Retarder son tour** : bouton ⏳ sur le combattant actif — repoussé en fin d'ordre, le tour passe au suivant | Ligne de combattant |
| 8 | **PV temporaires** : bouton 🛡️ — absorbent les dégâts en premier, expirent au repos long | Ligne de combattant |
| 9 | **Jeton actif surligné** : le jeton du combattant dont c'est le tour pulse en or sur la carte | Carte |
| 10 | **Dégâts de zone** : bouton ⚡ Zone — dés de dégâts, type, sauvegarde (DEX/CON…) et DD ; réussite = demi-dégâts ; concentrés et défaites gérés automatiquement | Barre du tracker |

## Nouveautés v22.0 — « Bestiaire infini »

Le bestiaire passe de 50 à **217 créatures**, entièrement en français :

- **167 monstres SRD 5.1** importés depuis la traduction française officielle sous licence CC-BY 4.0 ([5e-CC-Fr](https://github.com/5e-CC-Fr/5e-CC-Fr.github.io)) : Dragon rouge adulte, Liche, Gorgone, Efreet, Homoncule, et des centaines d'autres — statblocks complets (CA, PV, dés de vie, caractéristiques, attaques avec portées, traits, immunités).
- **Attaques de statblock jouables** : chaque attaque importée est jetable depuis l'inspecteur en combat (bonus, dés de dégâts, type de dégâts) via les macros existantes.
- **Filtres de bestiaire** : recherche par nom + filtre par **type** (Dragon, Mort-vivant, Élémentaire…), filtre par **facteur de puissance max**, tri par FP ou alphabétique, compteur « N créatures (sur M au total) ».
- **Fusion automatique** : les 50 monstres manuels d'origine restent présents ; les SRD sont ajoutés sans doublon. Total : 217 créatures au bestiaire.

> **Crédit / licence** : Les données de monstres proviennent du *System Reference Document 5.1* (« SRD 5.1 ») de Wizards of the Coast, via la traduction française **5e-CC-Fr**, sous licence **Creative Commons Attribution 4.0 (CC-BY 4.0)**. Toute redistribution de cette application doit conserver cette attribution.

> *Limite assumée : quelques créatures du SRD 5.1 complet (Succube, Slaad…) ne figurent pas dans la source française utilisée ; le bestiaire peut être enrichi manuellement depuis l'interface.*

## Nouveautés v21.1 — « Fonds de carte photo »

Tous les visuels de carte passent en **vraies textures photographiques top-down 2K** (ambientCG, CC0) :

- **5 thèmes de sol** (Donjon, Plaine, Caverne, Désert, Neige) : dalles de pierre, herbe, roche, sable et neige en photos seamless 2048×2048, à l'échelle des cases (une répétition = 4 à 6 cases, indépendante du zoom).
- **16 fonds de scène** (Taverne, Crypte, Temple, Port, Montagne, Forêt, Village, Marché, Marais, Canyon, Palais, Ruines, Église, Désert, Île, Donjon profond) : photos de sol 2048×1536 au ratio exact des cartes, étalonnées par scène (taverne à la lueur des bougies, canyon rougeoyant, crypte aux ténèbres profondes…).
- Rendu mémoire maîtrisé : ~9 Mo d'assets ajoutés, décodage RAM maîtrisé (~16 Mo par texture au pire) — sans impact sur les machines modestes.

Voir `assets/textures/CREDITS.md` pour le détail des matériaux.

## Nouveautés v21.0 — Codex Aureus

Refonte graphique complète : l'interface quitte les textures dessinées pour de **vrais matériaux photographiques** (téléchargés depuis des bibliothèques CC0 : Poly Haven, ambientCG, archives NASA).

| Matériau | Source (CC0 / domaine public) | Utilisation |
|---|---|---|
| Cuir tanné sombre | Poly Haven — brown_leather | Fond de l'interface, panneaux, topbar, boutons, toasts |
| Velours bordeaux | Poly Haven — velour_velvet | Mode Table (fond plein écran) |
| Pierre de château | Poly Haven — castle_brick_01 | Cadre de la carte (avec inlay doré) |
| Parchemin vieilli | ambientCG — Paper005 (toné) | Carte de titre d'annonce de session, théâtre des dés |
| Bois de table | ambientCG — WoodFloor064 | Réserves texture (surfaces boisées) |
| Feuille d'or | ambientCG — Metal048A (toné or) | Titres h1/h2, nom de l'appli, boutons primaires |
| Ciel étoilé / Voie lactée | NASA — photo ISS (domaine public) | Écran d'ouverture et bannière d'accueil |
| EB Garamond | Google Fonts (@fontsource) | Prose, états vides, sous-titres, cartouche des dés |

- **Théâtre des dés sur parchemin** : le résultat du jet s'affiche désormais sur un vrai parchemin à l'encre foncée — lisible de l'autre bout de la table, critique en cire rouge.
- **Carte de titre en parchemin** : l'annonce de session arrive comme une carte d'invitation avec sceau de cire.
- **Accessibilité vérifiée** : audit du rendu réel (Chromium) — 0 défaut de contraste WCAG AA, 0 élément sans nom accessible, 0 débordement horizontal à 320 px.

## Documentation

**[Télécharger le tutoriel complet (PDF, 20 pages)](docs/TUTORIEL-Griffes-et-Sortileges-v14.pdf)** — guide détaillé côté Maître du Jeu et côté joueurs : installation, mises à jour, accès distant (Cloudflare), création de personnage, atelier de carte, combat, musiques & ambiances, dépannage.

## Nouveautés v20.0 — La Table Vivante

Pensée pour un écran posé au milieu de la table : l'appli devient vivante et lisible d'en face.

| Fonction | Détail |
|---|---|
| Mode Table 🖥️ | Bouton « Table » dans l'onglet Carte (MJ) : la carte passe plein cadre, la barre du haut et les panneaux latéraux s'effacent, et un bandeau HUD affiche l'ordre d'initiative avec le tour courant qui pulse — conçu pour être lu depuis l'autre bout de la table. Échap ou ✕ pour revenir. |
| Scènes d'ambiance 🎭 | Le MJ choisit une scène (Braises de taverne, Brume d'aube, Pluie battante, Neige, Poussière arcanique, Lucioles, Orage lointain, Cendres & braise) : particules animées + teinte d'ambiance sur TOUTES les bornes de la table, synchronisées en temps réel avec la campagne. Canvas léger, en pause quand l'onglet est masqué, coupé si « réduire les animations » est actif. |
| Théâtre des dés 🎲 | Chaque jet s'affiche en gros : dé d20 qui déroule ses faces, résultat géant, nom du lanceur. Critique = halo doré + onde de choc + fanfare, échec critique = glas. Lisible et audible par toute la table. |
| Table vivante | Soulignement doré des onglets qui respire, reflet qui balaie les boutons primaires, bordures de panneaux qui s'échauffent au survol, tour d'initiative qui pulse, lueur de braise sous la bannière. Le tout subtil : l'ambiance suit la scène choisie par le MJ. |

## Nouveautés v19.0 — Refonte visuelle « Le Codex »

| Fonction | Détail |
|---|---|
| Direction artistique « Le Codex » | Adieu le verre dépoli violet : obsidienne chaude désaturée, panneaux sombres mat, bordures fines, un seul accent or/laiton réservé aux éléments interactifs — inspiré des meilleures interfaces de jeux actuelles (Baldur's Gate 3, Diablo IV : sobriété, lisibilité d'abord, saturation réservée aux CTA). |
| Typographie moderne | Inter (400/500/600/700) pour toute l'interface, Cinzel réservé aux titres — hiérarchie claire et rendu net à toutes les tailles. |
| Textures minérales | Fond de charbon chaud tuilable, cuir sombre pour les panneaux, bannière d'accueil crépuscule — générées procéduralement, légères (quelques Ko), hors ligne. |
| Onglets à soulignement | Style « underline » sobre : l'onglet actif porte un filet doré, plus de pilules en verre criardes. |
| Boutons et focus | Boutons primaires or mat avec encre sombre, focus visible or sur tous les contrôles, cibles tactiles ≥ 24 px, scrollbars fines. |
| Épuration | Aurores, feux follets et fond étoilé supprimés ; splash dépouillé et élégant ; thème v16 retiré du dépôt. |
| QA mesurée | Contraste WCAG 2.2 AA vérifié au rendu réel (5 pages, 2 largeurs), reflow 320 px sans débordement, noms accessibles contrôlés, captures d'écran revues à chaque étape. |

## Nouveautés v18.0 — L'Atelier du Destin

| Fonction | Détail |
|---|---|
| Sorts en 1 clic | Bouton 🎲 sur chaque sort : dépense un emplacement, jette l'attaque (modificateur d'incantation + maîtrise) ou impose la sauvegarde (DD = 8 + maîtrise + caractéristique magique), applique les dégâts (doublés sur critique). |
| Concentration | Sorts concentrés suivis automatiquement : la concentration est testée (CON, DD 10) quand le personnage subit des dégâts et se brise en cas d'échec. |
| Conditions automatisées | Les 13 états officiels ont des effets réels : Poisonné/À terre = désavantage aux attaques et tests, Invisible = avantage, À terre/Paralysé/Entravé = vitesse à 0, sauvegardes de DEX pénalisées… appliqués aux attaques du MJ, aux jets des joueurs et aux appels aux dés. |
| Générateur de donjon | Bouton 🏰 dans les outils de carte : génère 1 à 3 étages (salles, couloirs, portes ouvrables, escaliers), y place des créatures SRD adaptées au niveau du groupe et des coffres au trésor. |
| Inventaire | Carte 🎒 sur la fiche : objets (quantité, poids, valeur, objet magique ✨), poids et valeur totaux, ajout/retrait en un clic, entrée dans la chronique. |
| Statistiques de campagne | Onglet Dés MJ : jets totaux, taux de critiques et d'échecs critiques par joueur, morts, repos, XP accordés, donjons générés et appels aux dés. |

## Nouveautés v17.0 — Gameplay : Les Rouages du Destin

| Fonction | Détail |
|---|---|
| Moteur de dés v2 | Notations avancées `4d6kh3` (garde les meilleurs), `kl` (pires), `dh`/`dl` (jette les meilleurs/pires), détection automatique des critiques (nat 20) et échecs critiques (nat 1) dans le journal des dés. |
| Agonie & mort | À 0 PV : carte « Entre la vie et la mort » avec jets contre la mort (d20 ≥ 10 = succès, nat 20 = +2, nat 1 = −2), compteurs 🟢 succès / 🔴 échecs, stabilisation, mort définitive. Dégâts à 0 PV = 1 échec de plus. |
| MJ au secours | Onglet Combat : bandeau « Personnages à terre » avec statut en direct, **Stabiliser** (test de Médecine CD 10 par le MJ) et **Relever** d'urgence. |
| Appel aux dés | Le MJ lance un « Appel aux dés » (sauvegarde, compétence, initiative ou d20 brut, DD optionnel, avantage/désavantage) : une bannière dorée apparaît sur la fiche de **chaque joueur**, qui lance son propre d20 (modificateurs appliqués automatiquement) — les résultats remontent compilés dans le panneau du MJ (réussite/échec, NAT 20, NAT 1). |
| XP & niveaux | Table d'XP PHB complète (20 niveaux), barre de progression sur la fiche, bouton « Monter de niveau » avec dé de vie (moyenne ou jet) + CON, bouton MJ « Accorder l'XP » dans le composeur de rencontre (répartition équitable automatique). |
| Épuisement | 6 niveaux d'épuisement avec effets officiels en info-bulle, +/− en un clic, −1 au repos long. |
| Inspiration | Bouton ✨ sur la fiche : avantage sur un jet, à la discrétion du MJ. |

## Nouveautés v16.0 — Refonte : Le Sanctum Nocturne

Une refonte visuelle complète : l'application quitte la vieille taverne pour un sanctuaire arcanique nocturne. Mêmes fonctionnalités, nouvelle âme.

| Domaine | Changement |
|---|---|
| Ambiance | Ciel de nébuleuse étoilée, aurores arcaniques violettes et cyanes animées, feux follets dorés qui s'élèvent dans la page |
| Surfaces | Panneaux et fenêtres en verre dépoli (glassmorphism) aux lueurs violettes ; dock de verre flottant pour la barre supérieure |
| Typographie | Titres en **Cinzel Decorative** (dégradé d'or lunaire), textes en **Spectral** — signature visuelle entièrement renouvelée |
| Écran d'ouverture | Portail nocturne : cercle de runes gravées en rotation lente derrière le dragon, feux follets arcaniques, barre de chargement aurore |
| Bannière d'accueil | Nouvelle illustration nocturne (château sous la lune, montagnes, brume) |
| Table de jeu | Carte encadrée d'obsidienne étoilée, thème **Donjon** redessiné en pierre froide, accents violets (sélection, outils, zoom) |
| Détails | Sélection de texte violette, barres de défilement thémées, couronnes lumineuses au focus, liens et pastilles de conditions en violet de mage |
| Accessibilité conservée | Contrastes AA revérifiés, focus visible, Échap dans les fenêtres, `prefers-reduced-motion` coupe aurores et feux follets |

## Nouveautés v15.1 — Passe design & accessibilité

| Amélioration | Détail |
|---|---|
| Accessibilité clavier | Fermeture de toutes les fenêtres avec **Échap**, focus donné au bouton *Annuler* à l'ouverture puis restitué à la fermeture, dialogues annoncés aux lecteurs d'écran (`role="dialog"`, `aria-modal`) |
| Confort mobile | Re-passage complet à 320 px : barre supérieure qui se replie, onglets rangés sur plusieurs lignes, marges et grilles resserrées — plus de défilement horizontal |
| Cibles tactiles | Emplacements de sorts cliquables élargis (zone tactile ≥ 24 px), boutons compacts rehaussés — conformes WCAG 2.5.8 |
| Finitions | Sélection de texte dorée, titres équilibrés, barres de défilement thémées sous Firefox, couronne dorée au focus des fenêtres |

## Nouveautés v15.0 — Le Grimoire & l'Atelier du MJ

| Fonction | Description | Où |
|---|---|---|
| 📖 **Grimoire SRD (170 sorts)** | Bibliothèque complète niveau 0→9 : recherche instantanée, filtres par classe et par niveau, fiche détaillée (temps, portée, composantes, durée, classes, description) | Bouton **📖 Grimoire** (joueur : onglet Sorts & Attaques — MJ : onglet Dés & Notes) |
| ✨ **Emplacements de sorts** | Suivi automatique selon la classe et le niveau (PHB) : lancers complets, demi-lanceurs (Paladin, Rôdeur), magie du Pacte (Occultiste) ; un clic dépense/restaure ; repos long = tout, repos court = Occultiste | Fiche joueur, carte « Emplacements de sorts » |
| 🎲 **Générateurs du MJ** | PNJ nommés (25 prénoms × 15 surnoms × 12 traits), 16 rumeurs de taverne, 12 complications de scène, 12 objets intrigants, trésor adapté au niveau du groupe (tables DMG) — chaque tirage peut être ajouté à la chronique en un clic | Onglet Dés & Notes, panneau « Générateurs du MJ » |
| 🌙 **Repos synchronisés** | Le repos long du MJ restaure désormais aussi les emplacements de sorts de tous les PJ | Onglet Dés & Notes → 🌙 Repos long |

## Nouveautés v14.0 — Vraie table de jeu, zoom, illustrations & ambiance complète

| # | Amélioration | Où |
|---|---|---|
| 1 | **Zoom / dézoom de la carte** (+ / − / reset, 22 → 56 px par case) et **grandes cartes 96×72 cases** (au lieu de 80×60) | Carte MJ & joueur |
| 2 | **Cadre de table en bois** autour de la carte, fond bois texturé et panneaux parchemin | Partout |
| 3 | **Icônes gravées** (SVG game-icons) dans tous les onglets MJ et joueur | Onglets |
| 4 | **Écran titre animé** (bougies scintillantes, dragon, barre de chargement) et **carte de campagne** à l'entrée d'une table | Splash + tables |
| 5 | **Polices décoratives** : Cinzel (titres) et IM Fell English (récits, italique) | Partout |
| 6 | **Cartes visuelles races & classes** à la création de personnage (grilles cliquables au lieu des menus déroulants) | Assistant de création |
| 7 | **Illustration du monstre** dans l'inspecteur de jeton MJ | Inspecteur |
| 8 | **Aura PV bas** : anneau rouge pulsant sur les jetons ≤ 30 % de PV | Carte MJ & joueur |
| 9 | **+4 musiques longues** : Taverne, Poursuite, Cérémonie, Mélancolie (10 pistes au total) | Onglet Musique |
| 10 | **+4 ambiances** : Village, Temple, Marais, Feu de camp (9 ambiances) + noms français affichés | Inspecteur |
| 11 | **+4 effets sonores** : cor de guerre, cloche, parchemin, pas de géant | Panneau sons MJ |
| 12 | **Préchargement intelligent** des assets (portraits, textures, musique de combat) au démarrage | PWA |

## Nouveautés v13.0 — HD, animations, outils MJ avancés & confort de jeu

| # | Amélioration | Où |
|---|---|---|
| 1 | **Fonds de carte HD 2048×1280** (16 décors) + 4 nouveaux environnements : Église, Désert, Île, Donjon profond | Sélecteur de fond (MJ) |
| 2 | **Portraits HD pour les 50 monstres** du bestiaire (jetons illustrés) | Tous les monstres |
| 3 | **8 nouvelles icônes de mobilier/décor** : chandelier, lit, autel, puits, échelle, tapis, armure, bannière | Bibliothèque d'assets |
| 4 | **Animations de jetons** : anneau doré pulsant au tour en cours, tremblement à chaque dégât, apparition en douceur | Carte MJ & joueur |
| 5 | **Musiques de fond** : +2 morceaux (Exploration, Boss) avec enchaînement automatique — le combat lance la musique de combat, la fin lance le repos | Onglet Musique MJ |
| 6 | **Duplication** : cartes, jetons et zones dupliquées en un clic (⎘) | Atelier de carte |
| 7 | **Modèles de rencontre** : sauvegardez vos groupes de combattants et rechargez-les en un clic | Onglet Combat |
| 8 | **Pseudonymes (alias)** : nom affiché aux joueurs différent du nom réel (« Gobelin inconnu ») | Inspecteur de jeton |
| 9 | **Suivi des effets à longue durée** : compteur de rounds par effet, décompté automatiquement au changement de round | Fiche joueur + combat |
| 10 | **CA éditable en direct** dans l'initiative ; fiches modifiables sans quitter le tracker | Onglet Combat |
| 11 | **Inventaire avec poids** : quantités, poids unitaire, capacité FOR × 7,5 kg, alerte « Trop lourd ! » | Fiche joueur |
| 12 | **Repos court / long** : dès la fiche, récupération de PV conforme SRD (1d8/niveau, puis tout) | Fiche joueur |
| 13 | **Notes du groupe** : notes partagées MJ + joueurs, visibles par toute la table | Onglet Table + MJ |
| 14 | **Bannière « Nouvelle version disponible »** : détection automatique de mise à jour avec bouton Recharger | PWA (service worker) |
| 15 | **Sauvegarde/restauration complète en un clic** : export/import JSON de toutes les données | Onglet Joueurs MJ |

## Nouveautés v12.0 — invitations, campagnes prêtes & actions de combat

| Fonction | Détail |
|---|---|
| 🔗 Invitations | Bouton « Inviter » dans l'atelier de carte (MJ) : lien copiable + code de campagne ; bloc « Rejoindre par code » sur l'accueil (recherche serveur automatique) |
| 🧝 Placement du jeton joueur | Si le jeton du joueur n'est pas sur la carte, une bannière propose « Placer mon jeton » (case libre la plus proche du centre) |
| ⚔️ Attaque du joueur | En combat, à son tour, le joueur voit les monstres adjacents et attaque avec l'arme de sa fiche : d20 + bonus vs CA, coup critique (×2), dégâts appliqués au jeton et au combattant, journal + dés 3D + sons |
| 🏃 Dash | Une fois par tour : déplacement doublé (coût remis à chaque tour, badge « Dash utilisé ») |
| 🌿 Terrain difficile | Chaque case « 🌿 Terrain difficile » coûte 2 cases de déplacement en combat |
| 📜 4 campagnes prêtes à jouer | Le Donjon de la Colline Ombreuse (niv 1-2), La Mine des Murmures (niv 2-3), Les Ruines de Valbrume (niv 3-5), Meurtre à la Taverne du Dragon Doré — cartes murées + portes, monstres placés, PNJ avec répliques, zones de rencontre, notes de scénario |

## Nouveautés v11.0 — déplacements structurés & tours de combat

| # | Amélioration | Où |
|---|---|---|
| 1 | **Exploration : déplacement libre** — le joueur clique une case adjacente libre et son jeton s'y déplace (murs et portes fermées bloquent, cases occupées refusées) | Vue carte joueur |
| 2 | **Combat : déplacement limité par la vitesse** — budget de cases calculé depuis la Vitesse de la fiche (9 m = 6 cases), affiché en permanence | Vue carte joueur |
| 3 | **Validation en deux clics + flèche de chemin** — premier clic sur une case adjacente = aperçu (flèche dorée pointillée), clics suivants prolongent le chemin, second clic sur la dernière case = validation ; clic sur son jeton = annulation | Vue carte joueur |
| 4 | **Tours stricts** — hors de son tour, un joueur ne peut pas déplacer son jeton (message d'attente) ; bandeau « 🎯 À vous de jouer / ⏳ Au tour de… » avec budget restant | Combat |
| 5 | **Ordre des tours modifiable par le MJ** — boutons ▲▼ sur chaque combattant du tracker (le pointeur de tour suit le combattant déplacé) | Onglet Combat MJ |
| 6 | **Budget réinitialisé automatiquement** à chaque nouveau tour et au lancement du combat ; badge 🏃 restant/total sur le combattant actif | Tracker MJ |

## Nouveautés v10.1 — atelier de carte refondu

| # | Amélioration | Où |
|---|---|---|
| 1 | **Barre d'outils en groupes** (Outils / Terrain / Brouillard / Réglages / Jetons / Personnage) : boutons-icônes compacts avec infobulles descriptives, séparateurs, état actif doré lumineux | Éditeur de carte MJ |
| 2 | **Indicateur d'outil courant** : le nom de l'outil actif s'affiche toujours dans la barre (plus de doute sur ce qui est sélectionné) | Éditeur de carte MJ |
| 3 | **Réglages de carte en champ-pills** : Thème / Météo / Fond et les options PV & éclairage regroupés dans des capsules élégantes | Éditeur de carte MJ |
| 4 | **Barre de table joueur harmonisée** : Ping / Vocal / Recentrer regroupés dans le même style de capsules | Vue carte joueur |
| 5 | **Modales à défilement rétabli** : les grandes modales (wizard de création, etc.) défilent à nouveau verticalement | Toutes les modales |

## Nouveautés v10.0 — table vivante, immersion & installation comme une appli

| Palier | Amélioration | Détail |
|---|---|---|
| 1 | Portes ouvrables | Clic sur une porte : le MJ l'ouvre/la ferme, les joueurs aussi (jeton à côté). Porte ouverte = la vue passe et le groupe traverse |
| 1 | États sur les jetons | Les conditions (À terre, Poisonné, Paralysé…) s'affichent en pastilles colorées directement sur les jetons, MJ et joueurs |
| 1 | Pings améliorés | Double onde animée, **couleur dédiée par joueur**, notification + son chez les autres quand un ping arrive |
| 2 | Dés 3D animés | Chaque lancer (MJ ou joueur) fait apparaître un dé qui tourne puis révèle le total — doré (critique) ou rouge (échec critique) |
| 2 | Sauvegardes | Six jets de sauvegarde FOR → CHA depuis le plateau de dés du joueur, partagés au journal du MJ |
| 2 | Ambiances spatiales | Le MJ peut **lier une ambiance à un jeton** (feu de camp, fountain…) : chaque joueur l'entend selon la distance de son personnage |
| 2 | Vocal de table 🎙️ (expérimental) | Audio pair-à-pair intégré (WebRTC, signalisation par votre serveur) : bouton dans la table, coupure micro, aucune inscription externe |
| 3 | Zones de rencontre | Outil 🎯 Zone : tracez un rectangle, choisissez un monstre — dès qu'un PJ entre, créatures placées + ajoutées au combat + rugissement ; réarmables |
| 3 | Journal de campagne | La chronique du MJ est lisible par les joueurs (onglet Table, lecture seule) |
| 3 | Handouts plein écran | Bouton ⛶ sur les documents partagés pour afficher l'image en plein écran |
| 3 | PWA hors-ligne | L'appli s'installe comme une vraie application (« Installer » dans le navigateur) et reste utilisable même si le réseau coupe |

## Nouveautés v9.1 — sélecteur d'icônes visuel, portraits & fonds personnalisés

| Amélioration | Détail |
|---|---|
| Sélecteur d'icônes visuel | Fini les doublons émoji/texte : grille de vignettes cliquables (icônes SVG du jeu + émojis restants), surlignage du choix — dans les jetons personnalisés, les monstres, les PNJ et les fiches de héros |
| Portraits de personnages | Chaque joueur peut téléverser un portrait (recadré en carré) depuis l'assistant de création ou la fiche — visible sur le jeton et dans les listes |
| Fonds de carte personnalisés | Nouvelle option « 🖼️ Mon image… » dans le sélecteur de Fond : téléversez n'importe quelle image (plan, illustration, scénario) comme fond de carte, visible côté MJ et joueurs (stockée sur le serveur quand il est actif, sinon dans le navigateur) |
| Icônes de listes en images | Portraits et icônes SVG affichés en vignettes rondes dans le bestiaire, le tracker d'initiative, les listes de PJ/PNJ et l'ordre d'initiative joueur |
| Import JSON renforcé | Les icônes personnalisées (portrait, SVG) survivent à l'import d'un personnage |

## Nouveautés v9.0 — audio, visuel & outils de table

| # | Amélioration | Détail |
|---|---|---|
| 1 | **Bruitages d'actions** (synthèse Web Audio, zéro fichier) : rugissement, frappe d'épée, boule de feu, pas qui approchent, porte qui grince, pièces d'or… | Panneau MJ 🔊 Bruitages (onglet 🎵) ; rugissement automatique quand un monstre est placé sur la carte |
| 2 | **Musiques thématiques intégrées** : combat (tambours), tension (traquenard), victoire (fanfare), repos (feu de camp) — boucles WAV de ~45 s | Onglet MJ 🎵 → « Bibliothèque intégrée » ; diffusées aux joueurs comme un morceau importé |
| 3 | **Enchaînement automatique + fondu enchaîné** : à la fin d'une piste, la suivante démarre (combat → victoire → repos…) avec un crossfade doux | Case « Enchaîner automatiquement » (mémorisée par campagne) ; volume réglable côté joueur 🔈 |
| 4 | **Ambiances nuit & crépuscule** : grillons (nuit), vent doux et oiseaux clairsemés (crépuscule) | Sélecteur Météo : 🌙 Nuit et 🌇 Crépuscule jouent désormais leur propre nappe sonore |
| 5 | **Fonds de carte illustrés** : 12 scènes peintes (taverne, crypte, temple, port, montagne, forêt, village, marché, marais, canyon, palais, ruines) affichées sous la grille | Sélecteur « Fond » dans la barre d'outils carte — visible côté MJ et côté joueurs |
| 6 | **Jetons animés** : apparition en pop, glissement fluide (transition 0,18 s), aura pulsante pour les PJ, désactivée pendant le drag et si « animations réduites » | Automatique |
| 7 | **Bestiaire étendu à 50 monstres** (35 nouvelles fiches SRD avec portraits 512×512) : cultiste, acolyte, chevalier, bugbear, drow, duergar, azer, gargouille, goule, ghast, momie, spectre, spectre avide, ombre, serviteur vampirique, harpie, manticore, minotaure, griffon, pégase, basilic, centaure, chimère, cockatrice, géants, abolethe, hydre… | Onglet 📚 Bestiaire |
| 8 | **Composeur de rencontre** : choix des créatures, budget XP calculé avec les seuils du DMG et multiplicateur par nombre, difficulté colorée (triviale → mortelle), placement aléatoire sur la carte ou ajout au combat en un clic | Onglet ⚔️ Combat |
| 9 | **PNJ & commerçants** : fiches avec or, inventaire cliquable et notes ; bouton 🎁 Donner qui met l'objet dans l'équipement d'un PJ (chroniqué) | Onglet 👥 Personnages |
| 10 | **Calendrier de campagne** : jour + heure, phase du jour (aube/jour/crépuscule/nuit), repos court, repos long (+8 h qui soigne tout le groupe) | Onglet MJ 🎲 ; date affichée côté joueurs (onglet 📋 Table) |
| 11 | **Macros d'attaque en un clic** : depuis le tracker d'initiative, chaque monstre expose ses attaques (jet d'attaque + dégâts automatiques, critique/échec détecté, chroniqué) | Lignes du tracker ⚔️ Combat |

## Poids de l'application

L'application de base pèse **environ 15 Mo** (code ~0,7 Mo, portraits HD ~0,8 Mo, ambiances ~11 Mo, icônes/textures/bannière ~1 Mo). Vos données personnelles (images et musiques téléversées) vont dans `data/uploads/` en dehors de l'application : avec **2 à 3 Go** alloués, vous pouvez stocker **des centaines d'heures de musique et des milliers d'images** — c'est largement suffisant, même pour des années de sessions.

## Nouveautés v6.0 — les 13 fonctionnalités

| # | Fonctionnalité | Où la trouver |
|---|---|---|
| 1 | **Sons de dés, critique, échec, pings + ambiance sonore par thème** (Web Audio, zéro fichier) | Bouton 🔊 dans la barre du haut (couper/rétablir) ; sons automatiques aux lancers et pings |
| 2 | **Animations de combat : dégâts flottants + flash/secousse du jeton** | Inspecteur (−1, −5, champ Dégâts) et tracker de combat : chaque PV perdu s'affiche en rouge au-dessus du jeton |
| 3 | **Assistant de création de personnage en 4 étapes + 3 héros pré-tirés** (Guerrier nain, Mage elfe, Roublard humain) | Mode Joueur → « Créer mon personnage » ; aussi côté MJ (👥 Personnages) |
| 4 | **Export PDF de la fiche** | Onglet Fiche → bouton 🖨️ Imprimer / PDF (choisir « Enregistrer au format PDF ») |
| 5 | **Sélection multiple au rectangle** (déplacement de groupe, dégâts de groupe) | Outil 🖐️ Select : clic-glisser sur le vide pour dessiner un rectangle ; panneau « Sélection multiple » à droite |
| 6 | **Gabarits de sorts** : cercles 3/6/9 m, cônes, lignes | Outil 🎯 Gabarit + sélecteur de forme au-dessus de la carte ; le gabarit reste affiché, Échap le masque |
| 7 | **Rencontres aléatoires** adaptées au niveau du groupe | Bouton 🎲 Rencontre au-dessus de la carte (créatures placées loin des PJ) |
| 8 | **Trésors & butin** (tables inspirées du DMG) | Bouton 💰 Trésor → tirage → coffre posable ; badge ✨ sur le jeton ; les joueurs cliquent dessus pour ramasser |
| 9 | **Musique d'ambiance par thème** de carte (drone synthétisé) | Automatique à l'ouverture d'une carte ; bouton 🔊 pour couper |
| 10 | **Météo & heure** : jour, crépuscule, nuit, pluie, orage (éclairs), neige | Sélecteur 🌦️ au-dessus de la carte (teinte + effets côté MJ **et** joueurs) |
| 11 | **Serveur Node multi-appareils** (SSE, zéro dépendance) | `node server.js 4242` — voir « Lancement » ; indicateur 📱 dans le pied de page |
| 12 | **Sauvegardes horodatées automatiques** (toutes les 12 h, 8 conservées) + restauration | Accueil → panneau 💾 Sauvegardes (sauvegarde manuelle, restauration, suppression) |
| 13 | **Images de jetons personnalisées** (upload, recadrage carré auto) | Inspecteur de jeton → 🖼️ Image ; ou ➕ Jeton personnalisé → champ Image |

## Illustrations générées (v5.0)

- **15 portraits de monstres** peints (gobelin, orc, kobold, squelette, zombie, loup, ogre, troll, liche, dragon jeune, araignée, mimique, bandit, clerc ogre, golem) : vignettes dans le bestiaire, grand portrait dans la fiche, et **jeton photo sur la carte** au placement. Générés par IA, libres d'usage.
- **5 textures de sol par thème** (donjon, plaine, caverne, désert, neige) appliquées en motif répété sous la grille ; fallback procédural si l'image n'est pas chargée.
- **Mode plein écran** : bouton ⛶ dans la barre de la carte (côté MJ) pour afficher la table en plein écran ; Échap pour sortir.

## Interface & design

- **Bannière d'accueil illustrée** (visuel généré par IA, table de MJ vue de dessus) avec titre doré en dégradé, animations d'entrée douces et chips de fonctionnalités.
- **Direction artistique fantasy** : panneaux au liseré doré, boutons en relief avec états de survol, jetons avec halo lumineux (sélection pulsante), initiative qui « respire », journal de dés animé, modales avec flou d'arrière-plan et zoom d'entrée, toasts glissants, barres de défilement et sélection de texte à thème.
- **Accessibilité** : focus visible au clavier, respect de `prefers-reduced-motion` (toutes les animations sont désactivées si l'utilisateur le demande), libellés ARIA sur les boutons icônes.
- **Aide intégrée** : bouton ❓ dans la barre du haut (raccourcis clavier et rappels).
- Favicon dragon, pied de page avec crédits.

## Vérifier sa version

Un badge de version (**v23.0**) est affiché en haut à droite de l'application. S'il n'apparaît pas ou affiche une ancienne version, vous exécutez une copie périmée : faites **Ctrl+F5** (vide le cache), ou mettez à jour le dépôt (`git pull origin main`). La console du navigateur (F12) affiche aussi la version au chargement.

## Limites connues

- Sans le serveur Node (`node server.js`), les données restent locales à chaque navigateur (export/import JSON pour partager hors-ligne).
- La synchronisation temps réel est en « dernier écrit, premier servi » : évitez que deux personnes modifient exactement le même élément en même temps.
- Les comptes sont locaux au navigateur (les données « par compte » partagent le même `localStorage` sur une machine donnée).
