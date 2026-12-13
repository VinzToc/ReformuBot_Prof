# ReformuBot : guide de l'enseignant

ReformuBot vous aide à rendre une consigne d'EPS accessible à tous vos élèves **sans changer ce qu'ils doivent apprendre**. Vous gardez la main à chaque étape : rien n'arrive aux élèves sans votre relecture.

## En 5 minutes

1. **📚 Bibliothèque** : choisissez une situation et cliquez sur **Utiliser**. Vous pouvez aussi faire **✍️ Créer → Nouvelle consigne** et coller votre propre consigne.
2. **La situation** : vérifiez l'APSA, l'objectif, la consigne, les critères de réussite et **la sécurité**.
3. **Les besoins** : cliquez sur un ou plusieurs besoins. Cochez ou décochez ensuite les adaptations proposées.
   | Besoin | Correspond à |
   |---|---|
   | 💬 Comprendre la langue | dysphasie / TDL |
   | 🧭 Organiser son geste | dyspraxie / TDC |
   | 🌍 Comprendre en français | élève allophone |
   | 🚀 Aller plus loin | élève expert |
   | 👁️ Accéder sans la vue | déficience visuelle |
4. **Les modes** : ReformuBot propose ceux qui conviennent aux besoins choisis (✨ Modes conseillés). Vous pouvez les changer.
5. **✨ Générer**, puis **relisez et modifiez**, cochez **« J'ai relu »** et cliquez sur **📲 Partager**.

## Les besoins sont des points de départ

Un profil n'est pas un diagnostic : deux élèves dyspraxiques n'ont pas les mêmes besoins. Décochez ce qui ne sert pas, combinez plusieurs besoins et ajoutez vos **précisions**, par exemple « l'élève a besoin d'un binôme » ou « nous n'avons que 6 plots ».

**Vous ne saisissez jamais de nom d'élève.** Vous préparez une version de consigne pour un besoin, pas une fiche sur un élève.

## Ce que vous pouvez modifier

| Élément | Ce que vous pouvez faire |
|---|---|
| **Étapes** | Pour chaque étape : le texte, une formulation « dit autrement » (montrée si l'élève appuie sur « Je ne comprends pas »), un exemple, un repère spatial (« à ta gauche, à 3 pas ») et un pictogramme. Vous pouvez aussi ajouter une photo, avec sa description pour les élèves qui ne la voient pas |
| **Mots importants** | Définitions simples, avec pictogramme |
| **Critères, sécurité, conseils, défis** | Une ligne par élément |
| **Questions « Est-ce que j'ai compris ? »** | Choix multiples, réponse courte (écrite ou orale) ou choix d'une image. Indiquez la partie vérifiée et l'explication à donner en cas d'erreur. Si vous n'en mettez pas, l'appli élève en crée à partir des étapes |
| **Schéma** | Joueurs (ronds pour votre équipe, triangles pour les adversaires), ballon, plots, zones, flèches (passe, déplacement, tir, course), sur un terrain aux vraies dimensions. Faites glisser un élément pour le déplacer, cliquez dessus pour renommer. La description en mots se met à jour toute seule et vous pouvez la corriger |
| **Traduction** | Avec l'IA ou à la main. Faites-la relire si possible par un collègue de langues |

Le cadre **« À vérifier »** signale ce que l'IA ou ReformuBot a repéré : information manquante, ambiguïté, sécurité incomplète, schéma corrigé. Lisez-le toujours.

## La sécurité passe avant la simplification

Si la version adaptée perd une consigne de sécurité, ReformuBot remet automatiquement les consignes d'origine et vous prévient. Pour la déficience visuelle, ReformuBot rappelle que **la reformulation ne remplace jamais les aménagements matériels et humains** : guide, balisage sonore, binôme.

## Partager avec les élèves

| Moyen | Utilisation |
|---|---|
| **QR code** | À projeter ou à imprimer. Les élèves le scannent avec l'appareil photo, sans compte |
| **Lien** | Pour l'ENT, Pronote ou un mail |
| **PDF / imprimer** | Fiche papier avec un QR code pour l'écouter |
| **Afficher en classe** | Plein écran sur le vidéoprojecteur ou une tablette |
| **Copier le texte** | Pour le coller ailleurs |
| **Fichier .json** | Avec les photos, à ouvrir dans l'appli élève |

Le lien ne contient que la version élève : pas de besoin, pas de profil, pas de nom.

## Côté élève

L'élève peut :
- **écouter** toute la consigne ou une seule phrase, avec une vitesse réglable ;
- afficher les étapes **une par une** ;
- agrandir le texte et activer le **contraste renforcé** ;
- choisir la **langue** et revenir au français à tout moment ;
- dire **« Je ne comprends pas cette étape »** (l'appli propose alors une autre formulation, puis un exemple, puis l'invite à lever la main) ;
- appuyer sur **« EST-CE QUE J'AI COMPRIS ? »** : deux questions, puis une aide ciblée sur ce qui n'a pas été compris. Ce n'est pas une note.

## 🧪 Tester ReformuBot (25 cas)

L'onglet **Tester** croise 5 situations de référence avec les 5 besoins. Pour chaque cas :
1. générez la version adaptée ;
2. comparez-la avec la consigne de référence ;
3. corrigez-la si besoin ;
4. évaluez-la sur 6 critères : compréhension, fidélité à l'objectif, accessibilité, capacité à agir, autonomie, sécurité.

La synthèse donne les moyennes par besoin et par activité, ainsi que les points faibles. Elle s'exporte en CSV.

## Le moteur d'IA (⚙️ Réglages IA)

| Moteur | Fonctionnement |
|---|---|
| **Démonstration** | Aucune IA. 10 exemples rédigés à l'avance (sprint de 30 m et attaque à 3 contre 2, un par besoin), toujours signalés comme exemples. Vous pouvez aussi tout rédiger vous-même |
| **Relais sécurisé** (recommandé pour une équipe) | La clé de l'IA (Claude, Albert…) reste sur un petit serveur. Voir `relais/README.md` |
| **Albert (clé personnelle)** | L'IA de l'État. Votre clé reste dans votre navigateur |

Avant chaque génération, vous pouvez voir **exactement ce qui sera envoyé** : uniquement la situation pédagogique, jamais de donnée d'élève.

## Sauvegarde

Tout est enregistré sur votre appareil. Pour changer d'ordinateur ou garder une copie, utilisez **🏠 Accueil → 💾 Sauvegarder ma bibliothèque**, puis **📂 Importer** sur l'autre appareil.
