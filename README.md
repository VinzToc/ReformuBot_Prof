# ReformuBot — première ébauche (v0.1)

Un seul dépôt GitHub Pages (`VinzToc/ReformuBot`), deux applis :

| Dossier | URL | Rôle |
|---|---|---|
| `Prof/` | https://vinztoc.github.io/ReformuBot/Prof/ | Préparer les fiches consignes, les tester, les partager (QR / lien / .json), lire les retours élèves |
| `Eleve/` | https://vinztoc.github.io/ReformuBot/Eleve/ | Le chatbot élève : reformule la consigne par niveaux, à l'écrit, à l'oral et en image |

Le lien et le QR de partage pointent automatiquement vers `../Eleve/`, à côté de l'appli prof : aucune adresse à modifier. La page d'accueil du dépôt (`index.html`) mène aux deux applis.

## Fichiers
- `reformubot-core.js` (identique dans les deux) : moteur du chatbot, voix, dictée, compression des images, encodage du lien.
- `eps-core.js` v2.7 (copie du portail), `eleve-core.js` v1.1 (appli élève), `footer.js`, `qrcode.js` (appli prof).
- Identifiant d'application : `reformubot` (feuille « reformubot » du classeur MesAppsEPS).

## Lignes à ajouter
`apps.json` de MesAppsEPS_Prof :
```json
{"id":"reformubot","nom":"ReformuBot Prof","desc":"Préparer des reformulations de vos consignes (texte simple, étapes, exemple, image) pour le chatbot élève ReformuBot, et voir ce que les élèves n'ont pas compris","url":"https://vinztoc.github.io/ReformuBot/Prof/","icon":"icons/icon-192-ReformuBot-Prof.png","emoji":"💬","couleur":"#2f9bff,#ff8a1f","categorie":"Outils","auteur":"Vincent TOCQUIN"},
```
`apps.json` de MesAppsEPS_Eleve :
```json
{"id":"reformubot","nom":"ReformuBot","desc":"Tu n'as pas compris la consigne ? Le chatbot te la redit autrement, à l'oral et en image","url":"https://vinztoc.github.io/ReformuBot/Eleve/","icon":"icons/icon-192-ReformuBot.png","emoji":"💬","couleur":"#c8ff2e,#ff7a14","categorie":"Outils"},
```
(les deux icônes sont dans `icons/` à la racine de ce dépôt : à copier dans le dossier `icons/` de chaque portail)

## Données enregistrées (élève identifié uniquement)
Une ligne par demande : `Date, Heure, Consigne, Passage, Niveau (0-4), Aide, Compris (oui/non/?), Question` (question écrite ou dictée, 200 caractères max).
L'élève exporte son .xlsx → le prof l'importe dans ReformuBot Prof (onglet Retours) ou dans le portail : rattachement Nom + Prénom + Classe.

## Mise en ligne
Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`. L'appli est ensuite à https://vinztoc.github.io/ReformuBot/
