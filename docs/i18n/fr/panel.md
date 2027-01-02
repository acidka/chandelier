# Panneau Chandelier

[← README](../../../README.fr.md) · [Version anglaise](../../panel.md)

Un panneau dans Illustrator pour que vous et l'agent travailliez côte à côte sur le même document. macOS ; sous
Windows, il faut Illustrator x64.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="Le panneau Chandelier dans Illustrator, trois onglets : le chat avec l’agent, les conversations précédentes et l’état de la connexion" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **Chat** — écrivez à l'agent depuis Illustrator. Si quelque chose est sélectionné, « mets ça en rouge » désigne la
  sélection : l'agent reçoit les identifiants des objets avec votre message et modifie exactement ceux-là. Il répond
  dans le panneau.
- **Images jointes** — cliquez sur le bouton d’image ou collez une capture d’écran dans le champ de message. Vous pouvez la vérifier avant l’envoi et la retrouver dans l’historique.
- **Codex** — installez Codex CLI puis sélectionnez Codex dans l’onglet État du panneau pour démarrer le pont local. Chaque message du panneau lance une tâche Codex avec la sélection active et l’image jointe. [Configuration](../../panel-plan.md#codex-bridge).
- **Autres agents** — tout client MCP peut répondre aux messages du panneau par une boucle sur l’outil `events` ; exemples en JavaScript et Python. [Votre propre pont vers le panneau](../../panel-bridge.md).
- **Conversations / langue** — démarrez une autre conversation avec `+` ou reprenez-en une dans **Sessions**. Le panneau parle les neuf langues de ce README : par défaut celle d’Illustrator, à changer dans **État**.
- **Événements** — l'agent voit ce que vous sélectionnez, quel document est au premier plan et quand vous enregistrez,
  et peut vous attendre.
- **Réveil** — avec les [channels](https://code.claude.com/docs/en/channels) de Claude Code, un message dans le panneau
  réveille une session inactive.

**[Installation et réglages](../../panel.md#set-up)** (en anglais).
