# ReformuBot — première ébauche (v0.1)

Deux dépôts GitHub Pages sur le compte VinzToc :

| Dossier | Dépôt / URL | Rôle |
|---|---|---|
| `ReformuBot_Prof/` | https://vinztoc.github.io/ReformuBot_Prof/ | Préparer les fiches consignes, les tester, les partager (QR / lien / .json), lire les retours élèves |
| `ReformuBot_Eleve/` | https://vinztoc.github.io/ReformuBot_Eleve/ | Le chatbot élève : reformule la consigne par niveaux, à l'écrit, à l'oral et en image |

Si l'URL de l'appli élève change, modifier `URL_ELEVE` en haut du script de `index.html` (dépôt ReformuBot_Prof).

## Fichiers
- `reformubot-core.js` (identique dans les deux) : moteur du chatbot, voix, dictée, compression des images, encodage du lien.
- `eps-core.js` v2.7 (copie du portail), `eleve-core.js` v1.1 (appli élève), `footer.js`, `qrcode.js` (appli prof).
- Identifiant d'application : `reformubot` (feuille « reformubot » du classeur MesAppsEPS).

## Assistant IA Albert (appli prof uniquement, v0.2)
- Bouton **🤖 Assistant IA** : coller la clé créée sur https://albert.playground.etalab.gouv.fr/ (ProConnect → API Keys), choisir le modèle (`openweight-medium` par défaut), tester la connexion.
- La clé est stockée dans le navigateur du prof uniquement (localStorage, ou sessionStorage si « Mémoriser » est décoché). Elle n'est jamais dans le code ni dans les fiches partagées.
- Dans l'éditeur : **✨ Générer les aides de tous les passages**, **✨ Albert** sur chaque passage, **✨ Proposer des mots** (glossaire) et **✨ Proposer des questions** (FAQ). Les champs remplis par Albert sont marqués « ✨ à relire » jusqu'à ce que le prof les modifie.
- Seul le texte de la consigne (titre, activité, niveau, passages) est envoyé à Albert. Aucune donnée élève. L'appli élève reste sans IA.
- Code : `albert.js`. Adresse de l'API modifiable dans « Réglages avancés » (pour un relais si l'API refuse les appels depuis le navigateur).

## Lignes à ajouter
`apps.json` de MesAppsEPS_Prof :
```json
{"id":"reformubot","nom":"ReformuBot Prof","desc":"Préparer des reformulations de vos consignes (texte simple, étapes, exemple, image) pour le chatbot élève ReformuBot, et voir ce que les élèves n'ont pas compris","url":"https://vinztoc.github.io/ReformuBot_Prof/","icon":"icons/icon-192-ReformuBot-Prof.png","emoji":"💬","couleur":"#2f9bff,#ff8a1f","categorie":"Outils","auteur":"Vincent TOCQUIN"},
```
`apps.json` de MesAppsEPS_Eleve :
```json
{"id":"reformubot","nom":"ReformuBot","desc":"Tu n'as pas compris la consigne ? Le chatbot te la redit autrement, à l'oral et en image","url":"https://vinztoc.github.io/ReformuBot_Eleve/","icon":"icons/icon-192-ReformuBot.png","emoji":"💬","couleur":"#c8ff2e,#ff7a14","categorie":"Outils"},
```
(copier `icons/icon-192.png` de chaque dépôt dans le dossier `icons/` du portail sous ces noms)

## Données enregistrées (élève identifié uniquement)
Une ligne par demande : `Date, Heure, Consigne, Passage, Niveau (0-4), Aide, Compris (oui/non/?), Question` (question écrite ou dictée, 200 caractères max).
L'élève exporte son .xlsx → le prof l'importe dans ReformuBot Prof (onglet Retours) ou dans le portail : rattachement Nom + Prénom + Classe.

## Mise en ligne
Dans chacun des deux dépôts : Settings → Pages → « Deploy from a branch », branche `main`, dossier `/ (root)`.

---

## 🆕 ReformuBot v1 (bêta) : https://vinztoc.github.io/ReformuBot_Prof/beta/

Nouvelle version en test, à côté de la v0.x (inchangée) :
- 5 besoins d'accessibilité (langue, organisation du geste, allophone, expert, déficience visuelle) et 6 modes (simplifier, décomposer, illustrer, traduire, oraliser, enrichir)
- moteur IA configurable (relais sécurisé Claude / Albert, clé Albert personnelle, ou démonstration)
- bibliothèque de 40 situations (5 APSA × 8 types), banc d'essai des 25 cas avec grille d'évaluation
- partage par QR code, lien, lien court, PDF, affichage en classe ; appli élève avec « Est-ce que j'ai compris ? »

Documentation : [`docs/GUIDE_ENSEIGNANT.md`](docs/GUIDE_ENSEIGNANT.md) · [`docs/DOCUMENTATION_TECHNIQUE.md`](docs/DOCUMENTATION_TECHNIQUE.md) · [`docs/DEPLOIEMENT.md`](docs/DEPLOIEMENT.md) · relais : [`relais/README.md`](relais/README.md)
