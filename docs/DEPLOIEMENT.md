# Déploiement de ReformuBot v1 sur GitHub Pages

## Organisation des dépôts

| Dépôt | Contenu | Adresse |
|---|---|---|
| `VinzToc/ReformuBot_Prof` | `beta/` = nouvelle appli prof · `relais/` = Worker · `docs/` = documentation · racine = v0.x (inchangée) | https://vinztoc.github.io/ReformuBot_Prof/beta/ |
| `VinzToc/ReformuBot_Eleve` | `beta/` = nouvelle appli élève · racine = v0.x (inchangée) | https://vinztoc.github.io/ReformuBot_Eleve/beta/ |

Pages doit être activé sur la branche `main`, dossier `/ (root)`, dans les deux dépôts : c'est déjà le cas pour la v0.x. Le lien prof → élève se calcule tout seul, en remplaçant `ReformuBot_Prof` par `ReformuBot_Eleve` dans l'adresse. Il fonctionne donc pour `beta/` comme à la racine.

## Mettre à jour la bêta

1. Modifiez les fichiers dans `beta/`.
2. Changez le numéro dans `beta/version.js`. C'est lui qui force les appareils à recharger les fichiers (cache hors ligne).
3. Faites un commit et un push sur `main`. GitHub Pages publie en 1 à 2 minutes.

> Les fichiers `rb-data.js`, `rb-outils.js`, `rb-visuel.js`, `rb-vue.js` et `rb-style.css` doivent rester **identiques** dans les deux dépôts.

## Passer la bêta en version principale (quand elle est validée)

1. Dans chaque dépôt, remplacez le contenu de la racine par celui de `beta/` (gardez `relais/` et `docs/`).
2. Gardez à la racine de l'appli élève `reformubot-core.js`, pour que les anciens QR codes (`#f=`) continuent de s'ouvrir.
3. Mettez à jour `version.js`.
4. Les anciennes fiches du prof (base `ReformuBotProf`) et de l'élève sont **importées automatiquement** au premier lancement.

## Intégration au portail Mes Apps EPS

Les entrées `reformubot` existent déjà dans les deux `apps.json`. Pour faire pointer le portail vers la bêta pendant l'expérimentation, remplacez dans ces fichiers :

| Fichier | Adresse actuelle | Adresse de la bêta |
|---|---|---|
| `Mes_Apps_EPS/apps.json` | `https://vinztoc.github.io/ReformuBot_Prof/` | `https://vinztoc.github.io/ReformuBot_Prof/beta/` |
| `MesAppsEPS_Eleve/apps.json` | `https://vinztoc.github.io/ReformuBot_Eleve/` | `https://vinztoc.github.io/ReformuBot_Eleve/beta/` |

Les données des élèves remontent dans la feuille `reformubot` du classeur MesAppsEPS, avec les colonnes `Date, Heure, Consigne, Partie, Compris, Type`. Aucune colonne ne contient de besoin ou de profil.

## Moteur d'IA

Voir `relais/README.md` (Cloudflare Worker, gratuit). Sans relais, l'appli fonctionne en mode démonstration, ou avec une clé Albert personnelle saisie par chaque enseignant.
