# ReformuBot v1 : documentation technique

> **Une même intention pédagogique, plusieurs façons d'accéder à la consigne.**

Version : 1.0.0-beta.1. Le développement se fait dans les dossiers `beta/` des dépôts `ReformuBot_Prof` et `ReformuBot_Eleve`. La version 0.x reste en ligne à la racine de ces dépôts.

## 1. Architecture

```
GitHub Pages (statique, aucun serveur)                         Cloudflare Worker (facultatif)
┌──────────────────────────────┐   lien / QR / PDF / .json   ┌───────────────────────────────┐
│ ReformuBot_Prof/beta/        │ ─────────────────────────▶  │ ReformuBot_Eleve/beta/        │
│  tableau de bord, création,  │   (version élève seule)     │  lecture, audio, étapes,      │
│  bibliothèque, 25 cas, IA    │                             │  schéma, langues, vérification│
└──────────────┬───────────────┘                             └───────────────┬───────────────┘
               │ POST /reformuler (texte de la situation)                     │ GET /partage/:id
               ▼                                                              │ (lien court)
       relais/worker.js ── clé API (secret) ──▶ Anthropic Claude | Albert | API compatible OpenAI
```

- **Aucune étape de compilation.** Les fichiers sont en HTML, CSS et JavaScript « à la main », comme dans tout l'écosystème Mes Apps EPS.
- **PWA.** Chaque appli a un service worker qui va d'abord sur le réseau, puis sur la copie locale. Les consignes déjà reçues restent consultables hors ligne. Les caches s'appellent `rb2-prof-…` et `rb2-eleve-…`, différents de ceux de la v0.x.
- **Stockage local (IndexedDB)** :
  - Prof : bases `ReformuBotProf2` (consignes et cas de test) et `ReformuBotProf2_situations` (APSA et situations ajoutées).
  - Élève : base `ReformuBotEleve2`.
- **Intégration Mes Apps EPS** : `eps-core.js` v2.7, `eleve-core.js` (élève), `portail-barre.js` et `footer.js`. Ces fichiers sont copiés tels quels depuis les portails.

## 2. Fichiers

| Fichier | Appli | Rôle |
|---|---|---|
| `rb-data.js` | les deux | 5 profils de besoins, 6 modes, 9 langues, types de situation, grille d'évaluation, modèle de données, version élève, migration v0.x |
| `rb-outils.js` | les deux | voix (synthèse du navigateur, lecture phrase par phrase), dictée, IndexedDB, compression des liens, images |
| `rb-visuel.js` | les deux | 35 pictogrammes SVG, schémas sportifs aux dimensions réelles, description en mots, validation des schémas |
| `rb-vue.js` | les deux | affichage de la version élève et « Est-ce que j'ai compris ? » (aussi utilisé pour l'aperçu, la projection et le PDF côté prof) |
| `rb-style.css` | les deux | identité graphique commune |
| `rb-biblio.js` | prof | 40 situations (5 APSA × 8 types), dont les 5 situations de test |
| `rb-ia.js` | prof | moteur de reformulation : fournisseurs, prompt système, contrôles après génération, traduction |
| `rb-demo.js` | prof | 10 exemples rédigés à la main pour le mode démonstration |
| `prof.js` / `eleve.js` | | logique de chaque interface |
| `reformubot-core.js` | élève | ancien chatbot v0.x, gardé pour ouvrir les anciens liens `#f=` |
| `relais/worker.js` | serveur | relais sécurisé (clé API, lien court avec durée de validité) |

## 3. Modèle de données

### Consigne (côté prof)

```js
{ v:2, id, cree, maj, apsa, typeSituation, niveau, titre, objectif,
  consigneInitiale, criteresInitiaux:[], contraintes:[], securiteInitiale:[], precisions,
  profils:['tdl','tdc','allo','expert','dv'], parametres:{tdl:{phrases:true,…}}, variante:'malvoyant'|'aveugle', langue:'ar',
  modes:['simplifier','decomposer','illustrer','traduire','oraliser','enrichir'],
  resultat:{ titre, consigne, etapes:[{texte, simple, exemple, repere, picto}], mots:[{mot, def, picto}],
             criteres:[], conseils:[], securite:[], defis:[],
             questions:[{type:'qcm'|'courte'|'image', question, choix:[{texte, picto}], bonne, attendus:[], cible:'etape:N'|'objectif'|'criteres'|'securite'|'consigne', aide}],
             schema:{terrain, demi?, elements:[…], note}, descriptionSchema,
             traduction:{langue, titre, consigne, etapes:[], mots:[{mot, trad, def}], criteres:[], securite:[], conseils:[], defis:[]},
             adaptations:[], alertes:[] },
  source:'ia'|'demo'|'manuel', sourceDetail, relu, images:{etape0:{src, alt}}, origine, test?, evaluation?:{notes:{…}, commentaire} }
```

### Version élève (ce qui est partagé)

`RBD.versionEleve(c)` renvoie `{v:2, t:'eleve', id, apsa, titre, objectif, consigne, etapes, mots, criteres, conseils, securite, defis, questions, schema, descriptionSchema, traductions:{code:{…}}, images, affichage, date}`.

Elle ne contient **ni les profils, ni les paramètres, ni les adaptations, ni les alertes, ni les précisions de l'enseignant**. Les besoins ne sont transmis que sous forme de **réglages d'affichage**, par exemple `{vitesse:0.75, etapeParEtape:true, taille:2, contraste:true, schemaMasque:true, securiteDabord:true, langue:'en'}`.

### Schéma

Les coordonnées sont **en mètres** (x dans la longueur, y dans la largeur). Les terrains sont aux dimensions réelles :

| Terrain | Dimensions | Repères |
|---|---|---|
| Handball | 40 × 20 m | zones de 6 m et lignes de 9 m |
| Badminton | 13,4 × 6,1 m | |
| Volley | 18 × 9 m | lignes d'attaque à 3 m |
| Piste | 40 × 6 m | 5 couloirs, départ à x=5, 30 m |
| Praticable | 12 × 12 m | |

Éléments possibles : `joueurA` (rond), `joueurB` (triangle), `ballon`, `plot`, `zone`, `texte`, `fleche` (nature : `deplacement` en pointillés, `passe` en trait fin, `tir` en trait épais, `course` en tirets).

Un schéma qui vient de l'IA passe par `RBV.validerSchema` : les éléments inconnus ou hors du terrain sont retirés, et l'enseignant est averti. `RBV.decrire` produit une description avec des repères spatiaux, utilisée par les lecteurs d'écran, la lecture audio et la variante « élève aveugle ».

## 4. Moteur de reformulation (`rb-ia.js`)

- **Fournisseurs**
  - `relais` (recommandé) : `POST {url}/reformuler` avec `{systeme, messages, max_tokens}` et l'en-tête `X-RB-Code` si un code d'accès est configuré.
  - `albert` : clé personnelle gardée dans le navigateur de l'enseignant (localStorage ou sessionStorage), jamais dans le code.
  - `demo` : exemples prédéfinis uniquement. Une combinaison sans exemple renvoie une erreur explicite : **aucune génération n'est simulée**.
- **Prompt système** : le texte du cahier des charges (§7), suivi d'une consigne de format (tutoiement, JSON seul). Il est visible dans ⚙️ Réglages IA.
- **Message envoyé** : `RBIA.demande(c)` contient la situation, les besoins décrits de façon générale (avec les paramètres cochés), les modes et la langue. L'enseignant voit exactement ce contenu (« Voir exactement ce qui sera envoyé ») avant l'envoi.
- **Contrôles après génération** (`RBIA.controler`) :
  - si la réponse n'est pas un JSON lisible, une seconde demande est faite ;
  - si les consignes de sécurité disparaissent, **les consignes d'origine sont remises** et une alerte s'affiche ;
  - une alerte s'affiche aussi si la version adaptée contient moins de consignes de sécurité que l'originale ;
  - les critères de réussite d'origine sont repris si la réponse n'en contient pas ;
  - le schéma est validé ;
  - la traduction est vérifiée (présente, même nombre d'étapes) ;
  - les questions qui visent une étape inexistante sont retirées ;
  - les pictogrammes inconnus sont ignorés.
- **Ajouter un fournisseur** : ajoutez une branche dans `appelIA` (relais) ou une fonction `IA.appelX` dans `rb-ia.js`. Le format de réponse attendu est toujours `{texte}`.

## 5. Vérification de compréhension (`rb-vue.js`)

- Les questions viennent de l'enseignant ou de l'IA (après relecture). Elles sont complétées par des questions automatiques : « Que dois-tu faire en premier ? », la même question avec des images, « Comment sais-tu que tu as réussi ? », l'étape suivante, l'objectif.
- On pose 2 questions par tour, de types variés : choix multiples, réponse écrite courte, réponse orale (dictée), choix d'une image.
- Une réponse courte est jugée juste si elle contient au moins un mot attendu (les mots sont comparés après normalisation et réduction à leur racine). Si l'enseignant n'a pas donné de mots attendus, il faut au moins 2 mots significatifs du passage visé.
- Le bilan sépare « Tu as compris » de « Regardons ensemble… ». Seule la partie qui pose problème est montrée à nouveau : explication, étape, puis « dit autrement », « par exemple » et repère. « Réessayer » pose de nouvelles questions sur les parties à revoir.
- Les mots utilisés sont « bien compris » et « à revoir ensemble » : il n'y a **ni score, ni note**.

## 6. Partage

| Moyen | Contenu | Remarques |
|---|---|---|
| Lien et QR code | `#c=` suivi de la version élève (JSON, sans les champs vides, compressé en deflate-raw puis encodé en base64url) | Au-delà de 2 900 caractères, les photos sont retirées du lien. Les schémas restent, car ils sont décrits par des données |
| Lien court (relais avec KV) | `#p=<id>&r=<relais>` | La durée de validité se règle de 1 à 90 jours, puis le lien expire automatiquement (KV `expirationTtl`) |
| PDF | Impression de la version élève (mise en page dédiée), avec le QR code si le lien tient dedans | |
| Fichier `.json` | Version élève avec les photos | |
| Projection | Plein écran, texte agrandi | |
| Copie du texte | Texte brut | |

## 7. Accessibilité (objectif : WCAG 2.2 AA)

- Navigation complète au clavier : lien d'évitement, focus visible (contour jaune de 4 px), Échap pour fermer les fenêtres et la projection, focus gardé à l'intérieur des fenêtres.
- Libellés ARIA, `aria-live` sur les réponses et le bilan, `role="img"` avec un libellé descriptif sur les schémas, `lang` et `dir="rtl"` sur les traductions.
- Taille du texte en 3 niveaux, contraste renforcé (noir, blanc et jaune), cibles tactiles de 44 px minimum.
- **Aucune information n'est donnée par la seule couleur** : les équipes ont des formes différentes, les flèches des traits différents, et les réponses sont marquées par des icônes et du texte.
- Lecture audio par la synthèse vocale du navigateur, sans envoi de données. Vitesse réglable, réécoute phrase par phrase, lecture étape par étape.
- Contrôle automatique axe-core : aucune violation (hors repères du pied de page commun, qui appartiennent au portail) sur les 6 vues prof, la vue élève, la vérification et le mode contraste.

## 8. Confidentialité (RGPD)

- Pas de compte élève. Pas de nom obligatoire : l'identification dans l'appli élève est facultative et sert seulement au fichier à remettre au professeur.
- Les besoins ne sont jamais associés à un nom. La version partagée ne contient aucun profil.
- Rien n'est transféré automatiquement. Les retours des élèves passent par un fichier `.xlsx` que l'élève remet lui-même.
- L'IA ne reçoit que le texte de la situation, et l'enseignant en est informé à chaque génération. L'appli élève n'utilise pas d'IA.
- Le relais ne journalise rien. Il limite les appels (20 par minute et par adresse IP), refuse les autres origines (CORS) et peut demander un code d'accès.
- Pas de publicité, pas de traceur.

## 9. Tests réalisés (Phase 5)

Les tests ont été faits avec Playwright et Chromium sans interface, en simulant l'IA par interception réseau.

- Parcours prof : bibliothèque, création, besoins, génération (démonstration puis IA simulée), édition, aperçu, partage, PDF, lien court.
- IA simulée avec une réponse volontairement défectueuse (JSON entouré de texte, sécurité absente, joueur hors du terrain, question vers une étape inexistante, pictogramme inconnu). Toutes les corrections et alertes attendues ont été vérifiées.
- Banc d'essai : génération par lot (10 cas en démonstration, 15 signalés sans exemple), évaluation sur 6 critères, synthèse, export CSV.
- Élève : lien `#c=`, lien court `#p=`, ancien lien `#f=` (chatbot v0.x), traduction et retour au français, étapes une par une, « Je ne comprends pas cette étape », vérification avec mauvaises puis bonnes réponses au clavier, journal facultatif, export `.xlsx`, import dans le prof (onglet Retours).
- Relais : santé, code d'accès, origine refusée, Anthropic, Albert, partage avec durée maximale, lecture publique, refus d'une version qui n'est pas une version élève, absence de clé (`relais/test-relais.mjs`, avec Node 22).
- Écrans de 390, 768 et 1280 px : aucun débordement horizontal.

**Non testé** : un appel réel à Claude ou à Albert (pas de clé disponible pendant le développement), les lecteurs d'écran NVDA, VoiceOver et TalkBack, Safari iOS, et l'installation PWA sur un appareil.
