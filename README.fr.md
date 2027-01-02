<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/hero-dark.svg">
    <img alt="Chandelier — light up Illustrator for AI agents" src="docs/assets/brand/hero-light.svg" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-0F1B2D"></a>
  <a href="https://www.npmjs.com/package/chandelier-mcp"><img alt="npm" src="https://img.shields.io/npm/v/chandelier-mcp?color=0F1B2D"></a>
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0F1B2D">
  <img alt="Adobe Illustrator 2025+" src="https://img.shields.io/badge/Illustrator-2025%2B-0F1B2D">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-0F1B2D">
  <a href="https://glama.ai/mcp/servers/acidka/chandelier"><img alt="Chandelier MCP server on Glama" src="https://glama.ai/mcp/servers/acidka/chandelier/badges/score.svg"></a>
  <a href="https://mcpservers.org/servers/acidka/chandelier"><img alt="Listed on mcpservers.org" src="https://mcpservers.org/badge.svg"></a>
  <a href="https://ko-fi.com/acidka"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <b>Français</b>
</p>

<p align="center">
  <a href="#quick-start"><b>Démarrage rapide</b></a> ·
  <a href="#features"><b>Fonctionnalités</b></a> ·
  <a href="#what-you-can-ask"><b>Que demander</b></a> ·
  <a href="#chandelier-panel"><b>Panneau Chandelier</b></a> ·
  <a href="#how-it-works"><b>Fonctionnement</b></a> ·
  <a href="#status"><b>État</b></a>
</p>

> Traduction du [README](README.md) anglais ; en cas de différence, la version anglaise fait foi. La documentation du
> projet est en anglais.

**Chandelier** est un serveur [MCP](https://modelcontextprotocol.io) qui donne aux agents d'IA (Claude Code, Claude Desktop, Cursor, Codex…)
des mains et des yeux dans **Adobe Illustrator**. Ils créent des documents prêts pour l'impression, les modifient,
regardent le résultat, le corrigent et l'exportent. Grâce à une connexion persistante, un appel coûte **~5 ms au lieu de
~330 ms**, et une page entière tient en **un seul appel**.

<p align="center">
  <img alt="Démo : Claude crée dans Illustrator, via Chandelier, un calendrier mural 2027 de 12 pages, le vérifie, corrige la couleur des titres et exporte un PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* se dit *люстра* (lustre) en ukrainien, et « люстра » est le surnom qu'ont les designers ukrainiens pour Illustrator.

<a id="features"></a>
## Fonctionnalités

<table>
  <tr>
    <td width="50%"><b>⚡ Rapide</b><br>~5 ms par appel, jusqu’à 1 000 étapes dans un <code>batch</code></td>
    <td width="50%"><b>👀 Il regarde son travail</b><br>Affiche la page, la compare à votre référence et liste chaque différence</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ Prêt pour l’impression</b><br>CMJN, vrai fond perdu, tons directs, recouvrement, PDF/X-4 et un <code>preflight</code> minutieux</td>
    <td width="50%"><b>📐 34 imprimés</b><br>Cartes, brochures, plis, bannières, autocollants découpés : bien préparés en un appel</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 De l’image au vecteur</b><br><code>scene</code> transforme une image en formes nettes et modifiables avec nuances globales</td>
    <td width="50%"><b>🏭 Production en série</b><br>Un fichier par ligne du CSV, la même modification sur tout un dossier, les couleurs de la marque</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 Scripts complets</b><br>ExtendScript avec bibliothèque d’aide et recettes prêtes quand les outils ne suffisent pas</td>
    <td width="50%"><b>🛟 Sûr par conception</b><br>Ne touche pas aux documents qu’on ne lui a pas demandé de modifier ; nettoie après un appel échoué</td>
  </tr>
</table>

**[Toutes les fonctionnalités →](docs/i18n/fr/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>Mêmes travaux, nouveaux agents Claude, 2026-11-22. <a href="docs/i18n/fr/features.md#why">Les chiffres</a> · <a href="docs/research/benchmarks.md">toutes les exécutions et réserves</a></sub></p>

<a id="quick-start"></a>
## Démarrage rapide

**Prérequis :** macOS ou Windows 11, Adobe Illustrator 2025 ou plus récent lancé ; Node.js 22.15 ou plus récent pour tout sauf Claude Desktop.

**Claude Code — plugin (recommandé) :** le serveur MCP, une skill Illustrator et les commandes `/ai-preview` et
`/ai-preflight`.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop :** téléchargez `chandelier-<version>.mcpb` depuis les [releases](https://github.com/acidka/chandelier/releases)
et ouvrez-le (ou **Settings → Extensions → Install extension**). Il embarque ses dépendances et tourne sur le Node
intégré de Claude Desktop.

**Cursor et VS Code — en un clic :** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**N'importe quel client MCP — serveur seul :**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

Sous Windows, utilisez `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]` : Windows n'a que `npx.cmd`.
Le plugin et le paquet Claude Desktop s'en chargent eux-mêmes.

**Vérifier que ça marche** (Illustrator ouvert) : `npx -y chandelier-mcp try` crée en quelques secondes une petite
carte de test dans un nouveau document et le laisse ouvert (`--launch` lance d’abord Illustrator).

**[Guide d’installation](docs/setup.md)** (en anglais) : autorisations, Windows, Codex et autres agents, la skill Illustrator, liste d’outils réduite, journaux, dépannage, compilation depuis les sources.

<a id="what-you-can-ask"></a>
## Que demander

> Recrée l'affiche de `poster.png` en document CMJN A3 modifiable avec 3 mm de fond perdu, avec des nuances globales et
> des styles de paragraphe, et exporte un PDF/X-4.

> Fais un calendrier mural 2027 : 12 pages A4 à l'italienne, semaine commençant le lundi, numéros de semaine ISO,
> week-ends en rouge.

> Vérifie le document ouvert avant impression, corrige toutes les erreurs et dis-moi ce que tu as changé.

> Crée un certificat pour chaque ligne de `attendees.csv` et exporte un PDF par personne, à son nom.

<a id="chandelier-panel"></a>
## Panneau Chandelier

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="Le panneau Chandelier dans Illustrator, trois onglets : le chat avec l’agent, les conversations précédentes et l’état de la connexion" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Discutez avec l’agent sans quitter Illustrator. Sélectionnez quelque chose, écrivez « mets ça en rouge », et il modifie exactement cela. Joignez des captures d’écran, gardez une conversation par document et travaillez avec Claude Code, Codex ou votre propre agent, en neuf langues. macOS, et Windows avec Illustrator x64.

**[L’installer et voir tout ce qu’il fait →](docs/i18n/fr/panel.md)**

<a id="tools"></a>
## Outils

**36 outils** (37 avec le panneau), de `create_text` à `preflight` ; chaque outil qui modifie un document peut aussi être une étape de `batch`.

[La liste par groupe](docs/i18n/fr/features.md#tools) · [API reference avec exemples](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## Fonctionnement

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Chaque appel d'outil devient un Apple event (macOS) ou un appel COM (Windows) qui exécute une commande du runtime ; le
runtime se recharge tout seul quand Illustrator redémarre. En mode panneau, les mêmes commandes passent par le panneau
(~1,6 ms par appel), et le panneau transmet au serveur ce que vous sélectionnez et écrivez. Architecture et choix :
[plan](docs/plan.md).

<a id="status"></a>
## État

**0.13.0** (2027-01-01) pour macOS et Windows : npm, MCP Registry, plugins Claude Code et Cursor, paquet Claude Desktop.

[Nouveautés](CHANGELOG.md) · [Feuille de route](docs/roadmap.md) · [Toute la documentation](docs/README.md) · [Contribuer](CONTRIBUTING.md) (en anglais)

<a id="support"></a>
## Soutenir

Chandelier est gratuit et open source, développé sur mon temps libre. S'il vous fait gagner du temps dans Illustrator,
vous pouvez m'offrir un café sur Ko-fi :

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

Merci à [ChiayenGu](https://github.com/ChiayenGu) pour la refonte du panneau, les conversations, les images jointes et le pont vers Codex ([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4)), et à [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) pour ses retours d’une chaîne de production ([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5)).

<a id="licence"></a>
## Licence

Code : [MIT](LICENSE). Le logo et les images d'en-tête ne sont pas couverts par la licence MIT : voir
[brand](docs/brand.md#licence). Adobe et Illustrator sont des marques d'Adobe Inc. ; ce projet n'est ni affilié à
Adobe ni approuvé par Adobe.
