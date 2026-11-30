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

- Sauvegarde automatique dans le `localStorage` du navigateur (par campagne)
- **Export / import JSON** d'une campagne pour partager ou sauvegarder
- Aucune donnée ne quitte votre machine

## Assets

Les icônes SVG du dossier `assets/icons/` proviennent de [game-icons.net](https://game-icons.net/) sous licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) — voir `assets/icons/LICENSE.md`. Les textures de terrain sont générées procéduralement (aucune image externe requise).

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

Un badge de version (**v6.0**) est affiché en haut à droite de l'application. S'il n'apparaît pas ou affiche une ancienne version, vous exécutez une copie périmée : faites **Ctrl+F5** (vide le cache), ou mettez à jour le dépôt (`git pull origin main`). La console du navigateur (F12) affiche aussi la version au chargement.

## Limites connues

- Sans le serveur Node (`node server.js`), les données restent locales à chaque navigateur (export/import JSON pour partager hors-ligne).
- La synchronisation temps réel est en « dernier écrit, premier servi » : évitez que deux personnes modifient exactement le même élément en même temps.
- Les comptes sont locaux au navigateur (les données « par compte » partagent le même `localStorage` sur une machine donnée).
