# 🐉 Griffes & Sortilèges — Gestionnaire de sessions D&D

Application web (100 % statique, sans dépendance ni installation) pour créer et gérer des sessions de Donjons & Dragons 5e édition, avec un **mode Maître du Jeu** complet et un **mode Joueur**. Interface inspirée de Roll20 et AideDND, en français.

## Lancement

Aucune compilation : servez simplement le dossier.

```bash
cd D-DTestPerso
python3 -m http.server 4242
# puis ouvrir http://localhost:4242
```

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
| 🗺️ **Cartes** | Éditeur de cartes multi-grilles : murs, eau, terrain difficile, portes, fosses, lave ; peinture au clic-glisser ; **brouillard de guerre** (voile côté MJ, masquage total côté joueur) ; jetons déplaçables avec PV/CA, masquage individuel, tailles multiples ; gestion de plusieurs cartes par campagne |
| 📖 **Bestiaire** | 15 créatures SRD pré-chargées (gobelin → dragon rouge jeune) avec stats, actions et capacités ; création/édition/duplication de monstres personnalisés ; lancement de dés de dégâts ; placement sur carte ou ajout au combat en un clic |
| ⚔️ **Combat** | Tracker d'initiative : ajout depuis bestiaire, jetons ou PJ ; initiative pour tous (d20 + DEX) triée ; rounds et tours ; PV (±1, ±5, champ libre) ; 13 états (à terre, poisonné…) ; **synchronisation PV ↔ jetons ↔ fiches PJ** |
| 👥 **Personnages** | Vue d'ensemble des fiches des joueurs, édition MJ, placement sur la carte |
| 🎲 **Dés & Notes** | Plateau de dés (d4→d100, notation libre `2d6+3`, avantage/désavantage), journal de dés partagé avec les joueurs, notes de session auto-sauvegardées |

## Mode Joueur (`#/player/<campagne>`)

- **Fiche** : 6 caractéristiques avec modificateurs et jets rapides, 18 compétences (maîtrises + bonus de compétence selon le niveau), PV/CA/vitesse, bourse, équipement, traits, notes personnelles
- **Carte** : vue en lecture seule avec brouillard appliqué, ordre d'initiative visible en combat
- **Dés** : plateau complet + attaques rapides (« Toucher » / « Dégâts ») et tests de compétences
- **Sorts & Attaques** : gestion complète, suggestions de sorts SRD

## Données

- Sauvegarde automatique dans le `localStorage` du navigateur (par campagne)
- **Export / import JSON** d'une campagne pour partager ou sauvegarder
- Aucune donnée ne quitte votre machine

## Limites connues

- Le multijoueur en temps réel (plusieurs appareils) nécessiterait un backend ; la version actuelle est pensée pour une table partageant un écran ou un navigateur, avec export/import pour le partage hors-ligne.
