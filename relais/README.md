# Relais sécurisé ReformuBot (Cloudflare Worker)

GitHub Pages ne permet pas de cacher une clé d'API : tout ce qui est en ligne est lisible. Le relais est un petit service gratuit qui **garde la clé côté serveur** et transmet les demandes de ReformuBot Prof au fournisseur d'IA. Un seul relais suffit pour toute une équipe EPS.

## Installation (environ 15 minutes)

1. Créez un compte gratuit sur <https://dash.cloudflare.com>.
2. Sur un ordinateur où Node.js est installé, ouvrez un terminal dans ce dossier `relais/` :
   ```bash
   npx wrangler login
   npx wrangler secret put CLE_API      # collez la clé (Anthropic : console.anthropic.com · Albert : albert.playground.etalab.gouv.fr)
   npx wrangler secret put CODE_ACCES   # facultatif : un code que vous donnerez à vos collègues
   npx wrangler deploy
   ```
3. Wrangler affiche l'adresse du relais, par exemple `https://reformubot-relais.votre-compte.workers.dev`.
4. Dans ReformuBot Prof, ouvrez **⚙️ Réglages IA → Relais sécurisé**, collez l'adresse (et le code d'accès si vous en avez créé un), puis faites **Tester la connexion**.

## Choisir le fournisseur

Les choix se font dans `wrangler.toml`, sous `[vars]` :

| Fournisseur | FOURNISSEUR | MODELE |
|---|---|---|
| Claude (Anthropic) | `anthropic` | `claude-sonnet-5-5` (ou `claude-haiku-5-5`, plus rapide et moins cher) |
| Albert (État, hébergé en France) | `albert` | `openweight-medium` |
| API compatible OpenAI | `openai` | le nom du modèle, avec `BASE_URL` = adresse de l'API |

Après chaque modification, relancez `npx wrangler deploy`.

## Lien court avec durée de validité (facultatif)

Le lien court évite les QR codes trop denses et permet de partager des consignes avec photos.

```bash
npx wrangler kv namespace create PARTAGE
```

Copiez l'identifiant affiché dans `wrangler.toml` (section `[[kv_namespaces]]`), puis relancez `npx wrangler deploy`. Dans ReformuBot Prof, cochez **Partage par lien court** et choisissez la durée (1 à 90 jours). À la fin de cette durée, Cloudflare efface la consigne automatiquement.

## Sécurité

- La clé n'est jamais envoyée au navigateur.
- Seules les origines listées dans `ORIGINES` sont acceptées (par défaut `https://vinztoc.github.io`).
- Le code d'accès (`CODE_ACCES`) est facultatif. Il limite l'usage du relais à ceux qui le connaissent.
- Le relais accepte au maximum 20 demandes par minute et par adresse IP. Il refuse les demandes de plus de 40 Ko.
- **Aucune journalisation** : le texte des consignes ne fait que transiter. Le fournisseur d'IA le traite selon ses propres conditions (voir ses conditions d'utilisation pour l'usage scolaire).
- Le partage n'accepte que des versions élèves (`t:"eleve"`), qui ne contiennent aucune donnée personnelle.

## Test sans Cloudflare

```bash
node test-relais.mjs
```

Ce test simule les fournisseurs et le stockage, et vérifie toutes les routes.
